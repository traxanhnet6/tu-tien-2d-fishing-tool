import AVFoundation
import ExpoModulesCore
import Foundation

// Đọc văn bản thành tệp WAV bằng giọng hệ thống iOS (AVSpeechSynthesizer).
// Giọng tiếng Việt cần máy đã tải giọng vi-VN trong Cài đặt > Trợ năng > Nội dung đọc.
public class TtsFileModule: Module {
  private let synthesizer = AVSpeechSynthesizer()

  public func definition() -> ModuleDefinition {
    Name("TtsFile")

    AsyncFunction("hasVietnameseVoice") { (promise: Promise) in
      let ok = AVSpeechSynthesisVoice.speechVoices().contains { $0.language.hasPrefix("vi") }
      promise.resolve(ok)
    }

    AsyncFunction("synthesize") { (text: String, outPath: String, rate: Double, promise: Promise) in
      let utterance = AVSpeechUtterance(string: text)
      utterance.voice = AVSpeechSynthesisVoice(language: "vi-VN")
        ?? AVSpeechSynthesisVoice.speechVoices().first { $0.language.hasPrefix("vi") }
      utterance.rate = AVSpeechUtteranceDefaultSpeechRate * Float(rate)

      let url = URL(fileURLWithPath: outPath)
      try? FileManager.default.createDirectory(
        at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
      try? FileManager.default.removeItem(at: url)

      var audioFile: AVAudioFile?
      var format: AVAudioFormat?
      var totalFrames: AVAudioFrameCount = 0
      var failed: String?

      self.synthesizer.write(utterance) { buffer in
        guard let pcm = buffer as? AVAudioPCMBuffer else { return }
        if pcm.frameLength == 0 {
          // Kết thúc
          let dur = format != nil ? Double(totalFrames) / (format?.sampleRate ?? 22050) : 0
          if let f = failed {
            promise.reject("TTS_ERR", f)
          } else {
            promise.resolve([
              "path": outPath,
              "durationSec": dur,
              "sampleRate": Int(format?.sampleRate ?? 22050),
            ])
          }
          return
        }
        do {
          if audioFile == nil {
            format = pcm.format
            let settings: [String: Any] = [
              AVFormatIDKey: kAudioFormatLinearPCM,
              AVSampleRateKey: pcm.format.sampleRate,
              AVNumberOfChannelsKey: 1,
              AVLinearPCMBitDepthKey: 16,
              AVLinearPCMIsFloatKey: false,
              AVLinearPCMIsBigEndianKey: false,
            ]
            audioFile = try AVAudioFile(forWriting: url, settings: settings)
          }
          // Ghi mono: nếu buffer stereo thì lấy kênh 0.
          if pcm.format.channelCount > 1, let ch = pcm.floatChannelData {
            let mono = AVAudioPCMBuffer(
              pcmFormat: AVAudioFormat(
                commonFormat: .pcmFormatFloat32, sampleRate: pcm.format.sampleRate,
                channels: 1, interleaved: false)!,
              frameCapacity: pcm.frameLength)!
            mono.frameLength = pcm.frameLength
            memcpy(mono.floatChannelData![0], ch[0], Int(pcm.frameLength) * 4)
            try audioFile?.write(from: mono)
          } else {
            try audioFile?.write(from: pcm)
          }
          totalFrames += pcm.frameLength
        } catch {
          failed = "Ghi WAV lỗi: \(error)"
        }
      }
    }
  }
}
