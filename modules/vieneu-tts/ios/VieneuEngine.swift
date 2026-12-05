import Foundation
#if canImport(onnxruntime_objc)
import onnxruntime_objc
#else
import OnnxRuntimeBindings
#endif

// Engine VieNeu v3 Nano (ONNX) — cổng từ vieneu/v3nano.py (giống bản Kotlin).
final class VieneuEngine {
  static let sampleRate = 24000
  static let spkDim = 192
  static let styleLen = 50 * 256
  static let maxChunkSeconds = 15.0
  static let minFrames = 2

  private let env: ORTEnv
  private let sText: ORTSession
  private let sDur: ORTSession
  private let sVe: ORTSession
  private let sDec: ORTSession

  private let nullSpk: [Float]
  private let nullStyle: [Float]
  private let nullCtx: [Float]
  private let nullCtxLen: Int
  private let vocab: [String: Int]
  private let bosId: Int
  private let eosId: Int
  private let padId: Int
  private let emotionTags: [String: String]
  private let fps: Double
  private var voices: [String: [Float]] = [:]
  var voiceIds: [String] { Array(voices.keys) }

  init(modelDir: String) throws {
    env = try ORTEnv(loggingLevel: .warning)
    let opts = try ORTSessionOptions()
    try opts.setGraphOptimizationLevel(.all)
    let cores = ProcessInfo.processInfo.activeProcessorCount
    try opts.setIntraOpNumThreads(Int32(min(max(cores / 2, 1), 8)))
    let dir = URL(fileURLWithPath: modelDir)
    sText = try ORTSession(env: env, modelPath: dir.appendingPathComponent("text_encoder.onnx").path, sessionOptions: opts)
    sDur = try ORTSession(env: env, modelPath: dir.appendingPathComponent("duration_predictor.onnx").path, sessionOptions: opts)
    sVe = try ORTSession(env: env, modelPath: dir.appendingPathComponent("vector_estimator.onnx").path, sessionOptions: opts)
    sDec = try ORTSession(env: env, modelPath: dir.appendingPathComponent("codec_decoder.onnx").path, sessionOptions: opts)

    func bundleData(_ name: String, _ ext: String) throws -> Data {
      // Resources ship in the VieneuTts resource bundle (see podspec);
      // fall back to the main bundle for safety.
      let bundles: [Bundle] = [
        Bundle.main.url(forResource: "VieneuTts", withExtension: "bundle").flatMap { Bundle(url: $0) },
        Bundle.main,
      ].compactMap { $0 }
      for b in bundles {
        if let url = b.url(forResource: name, withExtension: ext) {
          return try Data(contentsOf: url)
        }
      }
      throw SeaG2pError.message("Thiếu tài nguyên \(name).\(ext) trong app")
    }
    func floats(_ data: Data) -> [Float] {
      var out = [Float](repeating: 0, count: data.count / 4)
      _ = out.withUnsafeMutableBytes { dst in data.copyBytes(to: dst) }
      return out
    }

    let constArr = floats(try bundleData("constants", "bin"))
    nullSpk = Array(constArr[0..<Self.spkDim])
    nullStyle = Array(constArr[Self.spkDim..<(Self.spkDim + Self.styleLen)])

    let vocabData = try bundleData("vocab", "json")
    let vocabJson = try JSONSerialization.jsonObject(with: vocabData) as? [String: Any] ?? [:]
    var vm: [String: Int] = [:]
    for (k, v) in (vocabJson["vocab"] as? [String: Any] ?? [:]) {
      if let n = v as? NSNumber { vm[k] = n.intValue }
    }
    vocab = vm
    bosId = (vocabJson["bosId"] as? NSNumber)?.intValue ?? 1
    eosId = (vocabJson["eosId"] as? NSNumber)?.intValue ?? 2
    padId = (vocabJson["padId"] as? NSNumber)?.intValue ?? 0
    var em: [String: String] = [:]
    for (k, v) in (vocabJson["emotionTags"] as? [String: Any] ?? [:]) {
      if let s = v as? String { em[k] = s }
    }
    emotionTags = em
    fps = (vocabJson["flowFps"] as? NSNumber)?.doubleValue ?? (24000.0 / 256 / 6)

    let manData = try bundleData("manifest", "json")
    let man = try JSONSerialization.jsonObject(with: manData) as? [String: Any] ?? [:]
    for v in (man["voices"] as? [[String: Any]] ?? []) {
      guard let id = v["id"] as? String, let file = v["file"] as? String else { continue }
      let base = (file as NSString).deletingPathExtension
      let ext = (file as NSString).pathExtension
      voices[id] = floats(try bundleData(base, ext))
    }

    // ctx rỗng tính một lần.
    let nullIds: [Int64] = [Int64(bosId), Int64(eosId)]
    nullCtxLen = nullIds.count
    nullCtx = try Self.runTextEncoder(session: sText, ids: nullIds, style: nullStyle)
  }

  private static func tensor(_ data: [Float], _ shape: [Int]) throws -> ORTValue {
    let md = NSMutableData(bytes: data, length: data.count * 4)
    return try ORTValue(tensorData: md, elementType: .float, shape: shape.map { NSNumber(value: $0) })
  }

  private static func runTextEncoder(session: ORTSession, ids: [Int64], style: [Float]) throws -> [Float] {
    let idsData = NSMutableData(bytes: ids, length: ids.count * 8)
    let idsT = try ORTValue(tensorData: idsData, elementType: .int64, shape: [1, NSNumber(value: ids.count)])
    let styleT = try tensor(style, [1, 50, 256])
    let out = try session.run(withInputs: ["ids": idsT, "style": styleT], outputNames: ["ctx"], runOptions: nil)
    guard let v = out["ctx"] else { throw SeaG2pError.message("text_encoder thiếu output ctx") }
    let md = try v.tensorData()
    var res = [Float](repeating: 0, count: md.length / 4)
    _ = res.withUnsafeMutableBytes { dst in (md as Data).copyBytes(to: dst) }
    return res
  }

  func encodePhones(_ phones: String) -> [Int64] {
    var s = phones
    for (tag, ch) in emotionTags { s = s.replacingOccurrences(of: tag, with: ch) }
    var ids: [Int64] = [Int64(bosId)]
    for ch in s {
      if let id = vocab[String(ch)] { ids.append(Int64(id)) }
    }
    ids.append(Int64(eosId))
    return ids
  }

  // ctx_mask is a float tensor (0.0/1.0) in pack v2 graphs: the ORT
  // Objective-C API has no Bool element type; graphs cast to bool inside.
  private func maskTensor(_ mask: [Bool]) throws -> ORTValue {
    let floats: [Float] = mask.map { $0 ? 1 : 0 }
    return try Self.tensor(floats, [1, mask.count])
  }

  private func runDuration(ctx: [Float], ctxLen: Int, mask: [Bool], spk: [Float]) throws -> Double {
    let out = try sDur.run(
      withInputs: [
        "ctx": try Self.tensor(ctx, [1, ctxLen, 256]),
        "ctx_mask": try maskTensor(mask),
        "spk": try Self.tensor(spk, [1, Self.spkDim]),
      ],
      outputNames: ["log_seconds"], runOptions: nil)
    guard let v = out["log_seconds"] else { throw SeaG2pError.message("duration thiếu output") }
    let md = try v.tensorData()
    var res = [Float](repeating: 0, count: md.length / 4)
    _ = res.withUnsafeMutableBytes { dst in (md as Data).copyBytes(to: dst) }
    return Double(res.first ?? 0)
  }

  private func runVe(x: [Float], t: Float, ctx: [Float], ctxLen: Int, mask: [Bool],
                     spk: [Float], style: [Float], frames: Int) throws -> [Float] {
    let out = try sVe.run(
      withInputs: [
        "x": try Self.tensor(x, [1, 144, frames]),
        "t": try Self.tensor([t], [1]),
        "ctx": try Self.tensor(ctx, [1, ctxLen, 256]),
        "ctx_mask": try maskTensor(mask),
        "spk": try Self.tensor(spk, [1, Self.spkDim]),
        "style": try Self.tensor(style, [1, 50, 256]),
      ],
      outputNames: ["v"], runOptions: nil)
    guard let v = out["v"] else { throw SeaG2pError.message("vector_estimator thiếu output") }
    let md = try v.tensorData()
    var res = [Float](repeating: 0, count: md.length / 4)
    _ = res.withUnsafeMutableBytes { dst in (md as Data).copyBytes(to: dst) }
    return res
  }

  private func runDecoder(x: [Float], frames: Int) throws -> [Float] {
    let out = try sDec.run(
      withInputs: ["x": try Self.tensor(x, [1, 144, frames])],
      outputNames: ["wav"], runOptions: nil)
    guard let v = out["wav"] else { throw SeaG2pError.message("codec_decoder thiếu output") }
    let md = try v.tensorData()
    var res = [Float](repeating: 0, count: md.length / 4)
    _ = res.withUnsafeMutableBytes { dst in (md as Data).copyBytes(to: dst) }
    return res
  }

  private func gaussian(count: Int, seed: UInt64) -> [Float] {
    // LCG + Box-Muller (không cần khớp numpy, chỉ cần nhiễu chuẩn).
    var state = seed &* 6364136223846793005 &+ 1442695040888963407
    func nextU() -> Double {
      state = state &* 6364136223846793005 &+ 1442695040888963407
      return Double(state >> 11) / Double(1 << 53)
    }
    var out = [Float](repeating: 0, count: count)
    var i = 0
    while i < count {
      var u1 = nextU()
      if u1 < 1e-12 { u1 = 1e-12 }
      let u2 = nextU()
      let r = sqrt(-2.0 * log(u1))
      let a = 2.0 * Double.pi * u2
      out[i] = Float(r * cos(a)); i += 1
      if i < count { out[i] = Float(r * sin(a)); i += 1 }
    }
    return out
  }

  func inferChunk(phonemes: String, voiceId: String, steps: Int = 8, cfg: Double = 3.0,
                  sway: Double = -1.0, speed: Double = 1.0, seed: UInt64 = 42) throws -> [Float] {
    guard let voice = voices[voiceId] else { throw SeaG2pError.message("Không có giọng: \(voiceId)") }
    let spk = Array(voice[0..<Self.spkDim])
    let style = Array(voice[Self.spkDim..<(Self.spkDim + Self.styleLen)])
    let ids = encodePhones(phonemes)
    let mask = ids.map { $0 != Int64(padId) }
    let ctx = try Self.runTextEncoder(session: sText, ids: ids, style: style)
    let logS = try runDuration(ctx: ctx, ctxLen: ids.count, mask: mask, spk: spk)
    let secs = min(exp(logS) / max(speed, 1e-3), Self.maxChunkSeconds)
    let frames = max(Self.minFrames, Int((secs * fps).rounded()))
    var x = gaussian(count: 144 * frames, seed: seed)
    let n = max(1, steps)
    var tg = [Double](repeating: 0, count: n + 1)
    for k in 0...n {
      let u = Double(k) / Double(n)
      tg[k] = u + sway * (cos(Double.pi / 2 * u) - 1 + u)
    }
    let nullMask = [Bool](repeating: true, count: nullCtxLen)
    for i in 0..<n {
      let t = Float(tg[i])
      var v = try runVe(x: x, t: t, ctx: ctx, ctxLen: ids.count, mask: mask, spk: spk, style: style, frames: frames)
      if cfg > 0 {
        let vu = try runVe(x: x, t: t, ctx: nullCtx, ctxLen: nullCtxLen, mask: nullMask, spk: nullSpk, style: nullStyle, frames: frames)
        for k in v.indices { v[k] = Float(Double(vu[k]) + cfg * (Double(v[k]) - Double(vu[k]))) }
      }
      let dt = Float(tg[i + 1] - tg[i])
      for k in x.indices { x[k] += dt * v[k] }
    }
    var wav = try runDecoder(x: x, frames: frames)
    for k in wav.indices { wav[k] = max(-1, min(1, wav[k])) }
    return WavIO.trimAndFade(wav, sr: Self.sampleRate)
  }
}
