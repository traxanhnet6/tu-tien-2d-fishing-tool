import AVFoundation
import CoreVideo
import ExpoModulesCore
import Foundation
import UIKit

enum VideoEncoderError: Error {
  case message(String)
}

// Mã hoá chuỗi khung JPEG + các đoạn WAV thành MP4 (H.264 + AAC) bằng AVAssetWriter.
// API giống bản Android: encode(framesDir, fps, width, height, segmentsJson, outPath).
public class VideoEncoderModule: Module {
  private let queue = DispatchQueue(label: "video-encoder", qos: .userInitiated)

  public func definition() -> ModuleDefinition {
    Name("VideoEncoder")

    AsyncFunction("encode") { (framesDir: String, fps: Int, width: Int, height: Int,
                               segmentsJson: String, outPath: String, promise: Promise) in
      self.queue.async {
        do {
          let size = try Self.encodeMp4(
            framesDir: framesDir, fps: fps, width: width, height: height,
            segmentsJson: segmentsJson, outPath: outPath)
          promise.resolve(["path": outPath, "sizeBytes": size])
        } catch {
          promise.reject("ENCODE_ERR", "Lỗi mã hoá: \(error)")
        }
      }
    }
  }

  // ── WAV timeline (giống bản Android) ─────────────────────────────────────
  private static func readWav(path: String) -> (pcm: [Int16], rate: Int)? {
    guard let bytes = try? Data(contentsOf: URL(fileURLWithPath: path)), bytes.count >= 44 else { return nil }
    func u32le(_ off: Int) -> Int {
      Int(bytes[off]) | (Int(bytes[off + 1]) << 8) | (Int(bytes[off + 2]) << 16) | (Int(bytes[off + 3]) << 24)
    }
    func u16le(_ off: Int) -> Int { Int(bytes[off]) | (Int(bytes[off + 1]) << 8) }
    var offset = 12
    var rate = 22050
    var channels = 1
    var dataStart = -1
    var dataLen = 0
    while offset + 8 <= bytes.count {
      let id = String(bytes: bytes[offset..<(offset + 4)], encoding: .ascii) ?? ""
      let size = u32le(offset + 4)
      if id == "fmt " {
        channels = u16le(offset + 10)
        rate = u32le(offset + 12)
      } else if id == "data" {
        dataStart = offset + 8
        dataLen = size
        break
      }
      offset += 8 + size + (size % 2)
    }
    guard dataStart >= 0 else { return nil }
    let ch = max(1, channels)
    let total = min(dataLen, bytes.count - dataStart) / 2 / ch
    var mono = [Int16](repeating: 0, count: total)
    for i in 0..<total {
      var sum = 0
      for c in 0..<ch {
        sum += Int(Int16(bitPattern: UInt16(u16le(dataStart + (i * ch + c) * 2))))
      }
      mono[i] = Int16(sum / ch)
    }
    return (mono, rate)
  }

  // Bộ mã hoá AAC của iOS chỉ chấp nhận bitrate trong khoảng hẹp theo sample rate:
  // 22.05/24 kHz mono tối đa ~80 kbps, đặt 96 kbps sẽ bị AVAssetWriter từ chối
  // (-11861 Cannot Encode Media). Vì vậy mọi âm thanh đều resample về 44.1 kHz
  // (mono 64–128 kbps được chấp nhận) trước khi mã hoá.
  private static let targetRate = 44100

  // Resample PCM mono 16-bit bằng nội suy tuyến tính (đủ tốt cho giọng đọc).
  private static func resample(_ pcm: [Int16], fromRate: Int, toRate: Int) -> [Int16] {
    if fromRate == toRate || pcm.isEmpty || fromRate <= 0 { return pcm }
    let ratio = Double(fromRate) / Double(toRate)
    let outCount = max(1, Int(Double(pcm.count) / ratio))
    var out = [Int16](repeating: 0, count: outCount)
    let last = pcm.count - 1
    for i in 0..<outCount {
      let pos = Double(i) * ratio
      let idx = min(Int(pos), last)
      let frac = pos - Double(idx)
      let a = Double(pcm[idx])
      let b = Double(pcm[min(idx + 1, last)])
      out[i] = Int16(a + (b - a) * frac)
    }
    return out
  }

  private static func buildTimeline(segments: [(String, Int64)], totalMs: Int64) -> (pcm: [Int16], rate: Int)? {
    if segments.isEmpty { return nil }
    let rate = targetRate
    var parts: [([Int16], Int64)] = []
    for (path, startMs) in segments {
      if let r = readWav(path: path) {
        parts.append((resample(r.pcm, fromRate: r.rate, toRate: rate), startMs))
      }
    }
    if parts.isEmpty { return nil }
    let totalSamples = Int(totalMs * Int64(rate) / 1000)
    var timeline = [Int16](repeating: 0, count: max(totalSamples, 1))
    for (pcm, startMs) in parts {
      let start = Int(startMs * Int64(rate) / 1000)
      for i in pcm.indices {
        let idx = start + i
        if idx >= 0 && idx < timeline.count { timeline[idx] = pcm[i] }
      }
    }
    return (timeline, rate)
  }

  // ── Encode ────────────────────────────────────────────────────────────────
  private static func encodeMp4(framesDir: String, fps: Int, width: Int, height: Int,
                                segmentsJson: String, outPath: String) throws -> Int {
    let fm = FileManager.default
    let files = (try fm.contentsOfDirectory(atPath: framesDir))
      .filter { $0.hasSuffix(".jpg") }
      .sorted()
      .map { (framesDir as NSString).appendingPathComponent($0) }
    guard !files.isEmpty else { throw VideoEncoderError.message("Không có khung hình") }

    var segments: [(String, Int64)] = []
    if !segmentsJson.isEmpty,
       let arr = try JSONSerialization.jsonObject(with: Data(segmentsJson.utf8)) as? [[String: Any]] {
      for o in arr {
        if let p = o["path"] as? String, let ms = o["startMs"] as? NSNumber {
          segments.append((p, ms.int64Value))
        }
      }
    }
    let totalMs = Int64(files.count) * 1000 / Int64(fps)
    let timeline = buildTimeline(segments: segments, totalMs: totalMs)

    let outUrl = URL(fileURLWithPath: outPath)
    try fm.createDirectory(at: outUrl.deletingLastPathComponent(), withIntermediateDirectories: true)
    try? fm.removeItem(at: outUrl)

    let writer = try AVAssetWriter(outputURL: outUrl, fileType: .mp4)

    // H.264 cần kích thước chẵn (4:2:0); làm tròn xuống số chẵn cho chắc.
    let vw = max(2, width - (width % 2))
    let vh = max(2, height - (height % 2))

    let videoSettings: [String: Any] = [
      AVVideoCodecKey: AVVideoCodecType.h264,
      AVVideoWidthKey: vw,
      AVVideoHeightKey: vh,
      AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 4_000_000,
        AVVideoMaxKeyFrameIntervalKey: fps * 2,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
      ],
    ]
    guard writer.canApply(outputSettings: videoSettings, forMediaType: .video) else {
      throw VideoEncoderError.message("Thông số video không được hỗ trợ: \(vw)x\(vh) H.264")
    }
    let videoInput = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
    videoInput.expectsMediaDataInRealTime = false
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(
      assetWriterInput: videoInput,
      sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: vw,
        kCVPixelBufferHeightKey as String: vh,
      ])
    writer.add(videoInput)

    var audioInput: AVAssetWriterInput?
    if let tl = timeline {
      let audioSettings: [String: Any] = [
        AVFormatIDKey: kAudioFormatMPEG4AAC,
        AVSampleRateKey: tl.rate,
        AVNumberOfChannelsKey: 1,
        AVEncoderBitRateKey: 96_000,
      ]
      guard writer.canApply(outputSettings: audioSettings, forMediaType: .audio) else {
        throw VideoEncoderError.message("Thông số âm thanh không được hỗ trợ: AAC \(tl.rate) Hz mono")
      }
      let ai = AVAssetWriterInput(mediaType: .audio, outputSettings: audioSettings)
      ai.expectsMediaDataInRealTime = false
      writer.add(ai)
      audioInput = ai
    }

    guard writer.startWriting() else {
      throw VideoEncoderError.message("AVAssetWriter không bắt đầu được: \(String(describing: writer.error))")
    }
    writer.startSession(atSourceTime: .zero)

    // Nạp video + audio đan xen theo thời gian.
    var frameIdx = 0
    var audioPos = 0
    let audioChunk = 1024
    let frameDur = CMTime(value: 1, timescale: CMTimeScale(fps))
    var videoDone = false
    var audioDone = timeline == nil

    while !videoDone || !audioDone {
      var progressed = false
      if !videoDone && videoInput.isReadyForMoreMediaData {
        if frameIdx < files.count {
          if let pb = makePixelBuffer(path: files[frameIdx], width: vw, height: vh, pool: adaptor.pixelBufferPool) {
            let t = CMTimeMultiply(frameDur, multiplier: Int32(frameIdx))
            adaptor.append(pb, withPresentationTime: t)
          }
          frameIdx += 1
          progressed = true
        } else {
          videoInput.markAsFinished()
          videoDone = true
        }
      }
      if !audioDone, let ai = audioInput, let tl = timeline, ai.isReadyForMoreMediaData {
        if audioPos < tl.pcm.count {
          let n = min(audioChunk, tl.pcm.count - audioPos)
          if let sb = makeAudioBuffer(pcm: tl.pcm, offset: audioPos, count: n, rate: tl.rate) {
            ai.append(sb)
          }
          audioPos += n
          progressed = true
        } else {
          ai.markAsFinished()
          audioDone = true
        }
      }
      if !progressed { Thread.sleep(forTimeInterval: 0.005) }
    }

    let sem = DispatchSemaphore(value: 0)
    writer.finishWriting { sem.signal() }
    sem.wait()
    if writer.status != .completed {
      throw VideoEncoderError.message("AVAssetWriter lỗi: \(String(describing: writer.error))")
    }
    let attrs = try fm.attributesOfItem(atPath: outPath)
    return (attrs[.size] as? NSNumber)?.intValue ?? 0
  }

  private static func makePixelBuffer(path: String, width: Int, height: Int, pool: CVPixelBufferPool?) -> CVPixelBuffer? {
    guard let img = UIImage(contentsOfFile: path), let cg = img.cgImage else { return nil }
    var pb: CVPixelBuffer?
    if let pool = pool {
      CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pb)
    }
    if pb == nil {
      CVPixelBufferCreate(
        nil, width, height, kCVPixelFormatType_32BGRA,
        [kCVPixelBufferCGImageCompatibilityKey as String: true,
         kCVPixelBufferCGBitmapContextCompatibilityKey as String: true] as CFDictionary, &pb)
    }
    guard let buffer = pb else { return nil }
    CVPixelBufferLockBaseAddress(buffer, [])
    defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
    guard let ctx = CGContext(
      data: CVPixelBufferGetBaseAddress(buffer),
      width: width, height: height, bitsPerComponent: 8,
      bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
      space: CGColorSpaceCreateDeviceRGB(),
      bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
    ) else { return nil }
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: width, height: height))
    return buffer
  }

  private static func makeAudioBuffer(pcm: [Int16], offset: Int, count: Int, rate: Int) -> CMSampleBuffer? {
    var formatDesc: CMAudioFormatDescription?
    var asbd = AudioStreamBasicDescription(
      mSampleRate: Double(rate), mFormatID: kAudioFormatLinearPCM,
      mFormatFlags: kAudioFormatFlagIsSignedInteger | kAudioFormatFlagIsPacked,
      mBytesPerPacket: 2, mFramesPerPacket: 1, mBytesPerFrame: 2,
      mChannelsPerFrame: 1, mBitsPerChannel: 16, mReserved: 0)
    guard CMAudioFormatDescriptionCreate(
      allocator: nil, asbd: &asbd, layoutSize: 0, layout: nil,
      magicCookieSize: 0, magicCookie: nil, extensions: nil,
      formatDescriptionOut: &formatDesc) == noErr, let desc = formatDesc else { return nil }

    var blockBuffer: CMBlockBuffer?
    let byteCount = count * 2
    guard CMBlockBufferCreateWithMemoryBlock(
      allocator: nil, memoryBlock: nil, blockLength: byteCount,
      blockAllocator: nil, customBlockSource: nil, offsetToData: 0,
      dataLength: byteCount, flags: 0, blockBufferOut: &blockBuffer) == noErr,
      let bb = blockBuffer else { return nil }
    let bytes = pcm[offset..<(offset + count)].withUnsafeBytes { Data($0) }
    let status = bytes.withUnsafeBytes { raw in
      CMBlockBufferReplaceDataBytes(with: raw.baseAddress!, blockBuffer: bb, offsetIntoDestination: 0, dataLength: byteCount)
    }
    guard status == noErr else { return nil }

    var sampleBuffer: CMSampleBuffer?
    var timing = CMSampleTimingInfo(
      duration: CMTime(value: 1, timescale: CMTimeScale(rate)),
      presentationTimeStamp: CMTime(value: CMTimeValue(offset), timescale: CMTimeScale(rate)),
      decodeTimeStamp: .invalid)
    var sampleSize = 2
    guard CMSampleBufferCreate(
      allocator: nil, dataBuffer: bb, dataReady: true,
      makeDataReadyCallback: nil, refcon: nil, formatDescription: desc,
      sampleCount: count, sampleTimingEntryCount: 1, sampleTimingArray: &timing,
      sampleSizeEntryCount: 1, sampleSizeArray: &sampleSize,
      sampleBufferOut: &sampleBuffer) == noErr else { return nil }
    return sampleBuffer
  }
}
