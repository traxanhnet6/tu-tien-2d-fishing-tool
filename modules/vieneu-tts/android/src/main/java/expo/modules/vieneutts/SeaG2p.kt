package expo.modules.vieneutts

// Bọc JNI cho sea-g2p (Rust C ABI): normalize + G2P tiếng Việt giống hệt bản desktop.
class SeaG2p(dictPath: String) {
  private var handle: Long = nativeOpen(dictPath)

  init {
    if (handle == 0L) {
      throw IllegalStateException("Không mở được từ điển sea-g2p: " + (nativeLastError() ?: "lỗi không rõ"))
    }
  }

  fun phonemize(text: String, puncNorm: Boolean): String =
    nativePhonemize(handle, text, puncNorm)
      ?: throw IllegalStateException("sea-g2p phonemize lỗi: " + (nativeLastError() ?: ""))

  fun normalize(text: String, puncNorm: Boolean): String =
    nativeNormalize(handle, text, puncNorm)
      ?: throw IllegalStateException("sea-g2p normalize lỗi: " + (nativeLastError() ?: ""))

  fun close() {
    if (handle != 0L) { nativeClose(handle); handle = 0 }
  }

  private external fun nativeOpen(dictPath: String): Long
  private external fun nativeClose(handle: Long)
  private external fun nativePhonemize(handle: Long, text: String, puncNorm: Boolean): String?
  private external fun nativeNormalize(handle: Long, text: String, puncNorm: Boolean): String?
  private external fun nativeLastError(): String?

  companion object {
    init {
      System.loadLibrary("sea_g2p_rs")
      System.loadLibrary("vieneu_jni")
    }

    @JvmStatic
    external fun nativePuncNorm(text: String): String?

    fun puncNorm(text: String): String = nativePuncNorm(text) ?: text
  }
}
