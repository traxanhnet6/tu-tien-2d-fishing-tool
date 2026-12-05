import Foundation

// Đọc/ghi WAV PCM 16-bit mono + cắt/fade mép + ghép chunk — cổng từ
// vieneu_utils/core_utils.py (giống bản Kotlin WavIO).
enum WavIO {
  static let edgeThreshDb = -45.0
  static let edgeKeepS = 0.04
  static let edgeFadeS = 0.015

  static func writeWav(path: String, samples: [Float], sampleRate: Int) throws {
    var data = Data()
    let dataLen = samples.count * 2
    func u32(_ v: UInt32) { var x = v.littleEndian; data.append(Data(bytes: &x, count: 4)) }
    func u16(_ v: UInt16) { var x = v.littleEndian; data.append(Data(bytes: &x, count: 2)) }
    data.append("RIFF".data(using: .ascii)!)
    u32(UInt32(36 + dataLen))
    data.append("WAVE".data(using: .ascii)!)
    data.append("fmt ".data(using: .ascii)!)
    u32(16); u16(1); u16(1)
    u32(UInt32(sampleRate)); u32(UInt32(sampleRate * 2)); u16(2); u16(16)
    data.append("data".data(using: .ascii)!)
    u32(UInt32(dataLen))
    for s in samples {
      let v = Int16(max(-1, min(1, s)) * 32767)
      u16(UInt16(bitPattern: v))
    }
    let url = URL(fileURLWithPath: path)
    try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    try data.write(to: url)
  }

  static func readWav(path: String) -> (samples: [Float], sampleRate: Int)? {
    guard let bytes = try? Data(contentsOf: URL(fileURLWithPath: path)), bytes.count >= 44 else { return nil }
    func u32le(_ off: Int) -> Int {
      Int(bytes[off]) | (Int(bytes[off + 1]) << 8) | (Int(bytes[off + 2]) << 16) | (Int(bytes[off + 3]) << 24)
    }
    func u16le(_ off: Int) -> Int { Int(bytes[off]) | (Int(bytes[off + 1]) << 8) }
    var offset = 12
    var sampleRate = 24000
    var channels = 1
    var dataStart = -1
    var dataLen = 0
    while offset + 8 <= bytes.count {
      let id = String(bytes: bytes[offset..<(offset + 4)], encoding: .ascii) ?? ""
      let size = u32le(offset + 4)
      if id == "fmt " {
        channels = u16le(offset + 10)
        sampleRate = u32le(offset + 12)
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
    var out = [Float](repeating: 0, count: total)
    for i in 0..<total {
      var sum = 0
      for c in 0..<ch {
        let off = dataStart + (i * ch + c) * 2
        sum += Int(Int16(bitPattern: UInt16(u16le(off))))
      }
      out[i] = Float(sum / ch) / 32768.0
    }
    return (out, sampleRate)
  }

  static func edgeSilence(_ wav: [Float], sr: Int) -> (lead: Int, tail: Int) {
    let nSamp = wav.count
    let win = max(1, Int(0.01 * Double(sr)))
    let nWin = nSamp / win
    if nWin == 0 { return (nSamp, 0) }
    let thresh = pow(10.0, edgeThreshDb / 20.0)
    var first = -1
    var last = -1
    for w in 0..<nWin {
      var sum = 0.0
      let base = w * win
      for k in 0..<win { sum += Double(abs(wav[base + k])) }
      if sum / Double(win) > thresh {
        if first < 0 { first = w }
        last = w
      }
    }
    if first < 0 { return (nSamp, 0) }
    return (first * win, nSamp - (last + 1) * win)
  }

  static func trimAndFade(_ wav: [Float], sr: Int) -> [Float] {
    if wav.isEmpty { return wav }
    let (lead, tail) = edgeSilence(wav, sr: sr)
    let keep = Int(edgeKeepS * Double(sr))
    let a = max(0, lead - keep)
    let b = wav.count - max(0, tail - keep)
    if b <= a { return [] }
    var out = Array(wav[a..<b])
    let n = min(Int(edgeFadeS * Double(sr)), out.count / 2)
    if n > 0 {
      for i in 0..<n {
        let r = Float(0.5 - 0.5 * cos(Double.pi * Double(i) / Double(max(1, n - 1))))
        out[i] *= r
        out[out.count - 1 - i] *= r
      }
    }
    return out
  }

  static func pausePadSamples(prev: [Float], next: [Float], sr: Int, pauseS: Double) -> Int {
    var (leadPrev, tail) = edgeSilence(prev, sr: sr)
    if leadPrev == prev.count { tail = prev.count }
    let (lead, _) = edgeSilence(next, sr: sr)
    _ = leadPrev
    return max(0, Int(pauseS * Double(sr)) - tail - lead)
  }

  static func joinChunks(_ chunks: [[Float]], sr: Int, silencesS: [Double]) -> [Float] {
    if chunks.isEmpty { return [] }
    var out = chunks[0]
    for i in 1..<chunks.count {
      let pauseS = i - 1 < silencesS.count ? silencesS[i - 1] : 0.0
      let pad = pausePadSamples(prev: chunks[i - 1], next: chunks[i], sr: sr, pauseS: pauseS)
      if pad > 0 { out.append(contentsOf: [Float](repeating: 0, count: pad)) }
      out.append(contentsOf: chunks[i])
    }
    return out
  }
}
