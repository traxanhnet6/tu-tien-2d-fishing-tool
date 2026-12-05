import Foundation

// Khai báo C ABI của sea-g2p (Rust, static lib libsea_g2p_rs.a dựng trong CI).
@_silgen_name("sea_g2p_open")
func sea_g2p_open(_ dictPath: UnsafePointer<CChar>) -> UnsafeMutableRawPointer?

@_silgen_name("sea_g2p_close")
func sea_g2p_close(_ handle: UnsafeMutableRawPointer?)

@_silgen_name("sea_g2p_string_free")
func sea_g2p_string_free(_ text: UnsafeMutablePointer<CChar>?)

@_silgen_name("sea_g2p_phonemize")
func sea_g2p_phonemize(_ handle: UnsafeMutableRawPointer?, _ text: UnsafePointer<CChar>, _ puncNorm: Int32) -> UnsafeMutablePointer<CChar>?

@_silgen_name("sea_g2p_normalize")
func sea_g2p_normalize(_ handle: UnsafeMutableRawPointer?, _ text: UnsafePointer<CChar>, _ puncNorm: Int32) -> UnsafeMutablePointer<CChar>?

@_silgen_name("sea_g2p_punc_norm")
func sea_g2p_punc_norm(_ text: UnsafePointer<CChar>) -> UnsafeMutablePointer<CChar>?

@_silgen_name("sea_g2p_last_error")
func sea_g2p_last_error() -> UnsafePointer<CChar>?

enum SeaG2pError: Error {
  case message(String)
}

final class SeaG2p {
  private var handle: UnsafeMutableRawPointer?

  init(dictPath: String) throws {
    handle = dictPath.withCString { sea_g2p_open($0) }
    if handle == nil {
      throw SeaG2pError.message("Không mở được từ điển sea-g2p: \(Self.lastError())")
    }
  }

  deinit { close() }

  func close() {
    if let h = handle { sea_g2p_close(h); handle = nil }
  }

  private static func lastError() -> String {
    if let e = sea_g2p_last_error() { return String(cString: e) }
    return "lỗi không rõ"
  }

  private func takeString(_ ptr: UnsafeMutablePointer<CChar>?) throws -> String {
    guard let p = ptr else { throw SeaG2pError.message(Self.lastError()) }
    let s = String(cString: p)
    sea_g2p_string_free(p)
    return s
  }

  func phonemize(_ text: String, puncNorm: Bool) throws -> String {
    guard let h = handle else { throw SeaG2pError.message("sea-g2p chưa mở") }
    return try text.withCString { try takeString(sea_g2p_phonemize(h, $0, puncNorm ? 1 : 0)) }
  }

  func normalize(_ text: String, puncNorm: Bool) throws -> String {
    guard let h = handle else { throw SeaG2pError.message("sea-g2p chưa mở") }
    return try text.withCString { try takeString(sea_g2p_normalize(h, $0, puncNorm ? 1 : 0)) }
  }

  static func puncNorm(_ text: String) -> String {
    let out = text.withCString { sea_g2p_punc_norm($0) }
    guard let p = out else { return text }
    let s = String(cString: p)
    sea_g2p_string_free(p)
    return s
  }
}
