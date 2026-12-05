package expo.modules.vieneutts

import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import java.io.File

// Giọng VieNeu v3 Nano chạy offline trên máy: sea-g2p (Rust) phonemize +
// ONNX Runtime tổng hợp. Model tải thêm trong app (không đóng gói vào APK).
class VieneuTtsModule : Module() {
  private var engine: VieneuEngine? = null
  private var g2p: SeaG2p? = null
  private val lock = Any()

  override fun definition() = ModuleDefinition {
    Name("VieneuTts")

    AsyncFunction("init") { modelDir: String, dictPath: String, promise: Promise ->
      Thread {
        try {
          synchronized(lock) {
            engine?.close(); g2p?.close()
            val ctx = appContext.reactContext ?: throw IllegalStateException("Không có context")
            g2p = SeaG2p(dictPath)
            engine = VieneuEngine(ctx, modelDir)
          }
          promise.resolve(mapOf("ok" to true, "voices" to (engine?.voiceIds ?: emptyList<String>())))
        } catch (e: Exception) {
          promise.reject("VIENEU_INIT", e.message ?: "Không khởi tạo được VieNeu", e)
        }
      }.start()
    }

    AsyncFunction("isReady") { promise: Promise ->
      promise.resolve(engine != null && g2p != null)
    }

    AsyncFunction("normalize") { text: String, puncNorm: Boolean, promise: Promise ->
      Thread {
        try {
          val g = g2p ?: throw IllegalStateException("Chưa init VieNeu")
          promise.resolve(synchronized(lock) { g.normalize(text, puncNorm) })
        } catch (e: Exception) { promise.reject("VIENEU_NORM", e.message ?: "normalize lỗi", e) }
      }.start()
    }

    AsyncFunction("phonemize") { text: String, puncNorm: Boolean, promise: Promise ->
      Thread {
        try {
          val g = g2p ?: throw IllegalStateException("Chưa init VieNeu")
          promise.resolve(synchronized(lock) { g.phonemize(text, puncNorm) })
        } catch (e: Exception) { promise.reject("VIENEU_G2P", e.message ?: "phonemize lỗi", e) }
      }.start()
    }

    AsyncFunction("puncNorm") { text: String, promise: Promise ->
      try { promise.resolve(SeaG2p.puncNorm(text)) }
      catch (e: Exception) { promise.reject("VIENEU_PUNC", e.message ?: "puncNorm lỗi", e) }
    }

    // Tổng hợp MỘT chunk phoneme -> WAV 24kHz (đã trim/fade mép).
    AsyncFunction("synthesizeChunk") { phonemes: String, voiceId: String, outPath: String,
                                       steps: Int, cfg: Double, sway: Double, promise: Promise ->
      Thread {
        try {
          val eng = engine ?: throw IllegalStateException("Chưa init VieNeu")
          val wav = synchronized(lock) { eng.inferChunk(phonemes, voiceId, steps, cfg, sway) }
          val out = File(outPath)
          WavIO.writeWav(out, wav, VieneuEngine.SAMPLE_RATE)
          promise.resolve(mapOf(
            "path" to out.absolutePath,
            "durationSec" to wav.size.toDouble() / VieneuEngine.SAMPLE_RATE,
            "sampleRate" to VieneuEngine.SAMPLE_RATE
          ))
        } catch (e: Exception) { promise.reject("VIENEU_SYNTH", e.message ?: "Tổng hợp lỗi", e) }
      }.start()
    }

    // Ghép các WAV chunk với khoảng nghỉ tối thiểu (ms) giữa các chunk.
    AsyncFunction("joinWavs") { pathsJson: String, silencesMsJson: String, outPath: String, promise: Promise ->
      Thread {
        try {
          val paths = JSONArray(pathsJson)
          val sils = JSONArray(silencesMsJson)
          val chunks = mutableListOf<FloatArray>()
          var sr = VieneuEngine.SAMPLE_RATE
          for (i in 0 until paths.length()) {
            val (pcm, rate) = WavIO.readWav(File(paths.getString(i)))
              ?: throw IllegalStateException("Không đọc được WAV chunk $i")
            sr = rate
            chunks.add(pcm)
          }
          val silencesS = (0 until sils.length()).map { sils.getDouble(it) / 1000.0 }
          val joined = WavIO.joinChunks(chunks, sr, silencesS)
          val out = File(outPath)
          WavIO.writeWav(out, joined, sr)
          promise.resolve(mapOf(
            "path" to out.absolutePath,
            "durationSec" to joined.size.toDouble() / sr,
            "sampleRate" to sr
          ))
        } catch (e: Exception) { promise.reject("VIENEU_JOIN", e.message ?: "Ghép WAV lỗi", e) }
      }.start()
    }

    AsyncFunction("release") { promise: Promise ->
      synchronized(lock) {
        engine?.close(); engine = null
        g2p?.close(); g2p = null
      }
      promise.resolve(true)
    }

    OnDestroy {
      synchronized(lock) {
        engine?.close(); engine = null
        g2p?.close(); g2p = null
      }
    }
  }
}
