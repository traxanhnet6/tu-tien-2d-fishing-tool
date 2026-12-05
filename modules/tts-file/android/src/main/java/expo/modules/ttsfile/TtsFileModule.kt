package expo.modules.ttsfile

import android.content.Context
import android.media.MediaMetadataRetriever
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.Locale
import java.util.concurrent.atomic.AtomicBoolean

// Đọc văn bản thành tệp WAV bằng giọng TTS hệ thống của máy (chạy offline nếu máy đã tải giọng).
// VieNeu quá nặng để đóng gói vào APK điện thoại nên dùng TTS hệ thống; giọng tiếng Việt
// cần máy đã cài gói giọng vi-VN (Google TTS tải sẵn trong Cài đặt > Ngôn ngữ).
class TtsFileModule : Module() {
  private var tts: TextToSpeech? = null
  private val ready = AtomicBoolean(false)

  private fun ensureTts(context: Context, onReady: (Boolean) -> Unit) {
    if (tts != null && ready.get()) { onReady(true); return }
    tts = TextToSpeech(context) { status ->
      if (status == TextToSpeech.SUCCESS) {
        val vi = Locale("vi", "VN")
        val res = tts?.setLanguage(vi)
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
          tts?.setLanguage(Locale.getDefault())
        }
        ready.set(true)
        onReady(true)
      } else {
        onReady(false)
      }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("TtsFile")

    AsyncFunction("hasVietnameseVoice") { promise: Promise ->
      val ctx = appContext.reactContext ?: run { promise.resolve(false); return@AsyncFunction }
      ensureTts(ctx) { ok ->
        if (!ok) { promise.resolve(false); return@ensureTts }
        val res = tts?.isLanguageAvailable(Locale("vi", "VN")) ?: TextToSpeech.LANG_NOT_SUPPORTED
        promise.resolve(res >= TextToSpeech.LANG_AVAILABLE)
      }
    }

    AsyncFunction("synthesize") { text: String, outPath: String, rate: Double, promise: Promise ->
      val ctx = appContext.reactContext ?: run { promise.reject("NO_CTX", "Không có context", null); return@AsyncFunction }
      ensureTts(ctx) { ok ->
        if (!ok) { promise.reject("TTS_INIT", "Không khởi tạo được TTS", null); return@ensureTts }
        val engine = tts ?: run { promise.reject("TTS_INIT", "TTS null", null); return@ensureTts }
        engine.setSpeechRate(rate.toFloat())
        val outFile = File(outPath)
        outFile.parentFile?.mkdirs()
        val id = "utt_" + System.nanoTime()
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
          override fun onStart(utteranceId: String?) {}
          override fun onDone(utteranceId: String?) {
            if (utteranceId != id) return
            var durSec = 0.0
            var sampleRate = 22050
            try {
              val mmr = MediaMetadataRetriever()
              mmr.setDataSource(outFile.absolutePath)
              val ms = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
              durSec = ms / 1000.0
              mmr.release()
            } catch (e: Exception) { /* bỏ qua, JS ước lượng theo độ dài tệp */ }
            try {
              // Đọc sample rate từ header WAV (offset 24, little-endian)
              val bytes = outFile.readBytes()
              if (bytes.size > 28) {
                sampleRate = (bytes[24].toInt() and 0xFF) or ((bytes[25].toInt() and 0xFF) shl 8) or
                  ((bytes[26].toInt() and 0xFF) shl 16) or ((bytes[27].toInt() and 0xFF) shl 24)
              }
            } catch (e: Exception) { }
            promise.resolve(mapOf(
              "path" to outFile.absolutePath,
              "durationSec" to durSec,
              "sampleRate" to sampleRate
            ))
          }
          @Deprecated("Deprecated in Java")
          override fun onError(utteranceId: String?) {
            if (utteranceId == id) promise.reject("TTS_ERR", "TTS lỗi khi tổng hợp", null)
          }
          override fun onError(utteranceId: String?, errorCode: Int) {
            if (utteranceId == id) promise.reject("TTS_ERR", "TTS lỗi mã $errorCode", null)
          }
        })
        val params = Bundle()
        val r = engine.synthesizeToFile(text, params, outFile, id)
        if (r != TextToSpeech.SUCCESS) {
          promise.reject("TTS_ERR", "synthesizeToFile trả $r", null)
        }
      }
    }

    OnDestroy {
      tts?.stop()
      tts?.shutdown()
      tts = null
      ready.set(false)
    }
  }
}
