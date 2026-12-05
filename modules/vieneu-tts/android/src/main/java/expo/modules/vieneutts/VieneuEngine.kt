package expo.modules.vieneutts

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.Context
import org.json.JSONObject
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Random
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.PI
import kotlin.math.roundToInt
import kotlin.math.sqrt

// Engine VieNeu v3 Nano (ONNX) — cổng trung thực từ vieneu/v3nano.py
// (OnnxV3NanoEngine.infer): text_encoder -> duration_predictor -> vòng Euler
// flow-matching qua vector_estimator (có CFG) -> codec_decoder -> trim_and_fade.
class VieneuEngine(private val context: Context, modelDir: String) {
  companion object {
    const val SAMPLE_RATE = 24000
    const val SPK_DIM = 192
    const val STYLE_LEN = 50 * 256
    const val MAX_CHUNK_SECONDS = 15.0
    const val MIN_FRAMES = 2
  }

  private val env: OrtEnvironment = OrtEnvironment.getEnvironment()
  private val sText: OrtSession
  private val sDur: OrtSession
  private val sVe: OrtSession
  private val sDec: OrtSession

  private val nullSpk: FloatArray
  private val nullStyle: FloatArray
  private val nullCtx: FloatArray
  private val nullCtxLen: Int
  private val vocab: Map<String, Int>
  private val bosId: Int
  private val eosId: Int
  private val padId: Int
  private val emotionTags: Map<String, String>
  private val fps: Double

  private val voices = mutableMapOf<String, FloatArray>() // id -> [spk(192) + style(50*256)]
  val voiceIds: List<String> get() = voices.keys.toList()

  init {
    val opts = OrtSession.SessionOptions()
    opts.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT)
    val cores = Runtime.getRuntime().availableProcessors()
    opts.setIntraOpNumThreads(min(max(cores / 2, 1), 8))
    opts.setInterOpNumThreads(1)
    val dir = File(modelDir)
    sText = env.createSession(File(dir, "text_encoder.onnx").absolutePath, opts)
    sDur = env.createSession(File(dir, "duration_predictor.onnx").absolutePath, opts)
    sVe = env.createSession(File(dir, "vector_estimator.onnx").absolutePath, opts)
    sDec = env.createSession(File(dir, "codec_decoder.onnx").absolutePath, opts)

    // constants.bin: [null_spk(192) + null_style(50*256)] float32 LE (cùng định dạng tệp giọng)
    val constBytes = context.assets.open("constants.bin").readBytes()
    val constArr = FloatArray(constBytes.size / 4)
    ByteBuffer.wrap(constBytes).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer().get(constArr)
    nullSpk = constArr.copyOfRange(0, SPK_DIM)
    nullStyle = constArr.copyOfRange(SPK_DIM, SPK_DIM + STYLE_LEN)

    val vocabJson = JSONObject(context.assets.open("vocab.json").readBytes().toString(Charsets.UTF_8))
    val vObj = vocabJson.getJSONObject("vocab")
    val vm = mutableMapOf<String, Int>()
    val keys = vObj.keys()
    while (keys.hasNext()) { val k = keys.next(); vm[k] = vObj.getInt(k) }
    vocab = vm
    bosId = vocabJson.getInt("bosId")
    eosId = vocabJson.getInt("eosId")
    padId = vocabJson.getInt("padId")
    val eObj = vocabJson.optJSONObject("emotionTags")
    val em = mutableMapOf<String, String>()
    if (eObj != null) {
      val ek = eObj.keys()
      while (ek.hasNext()) { val k = ek.next(); em[k] = eObj.getString(k) }
    }
    emotionTags = em
    fps = vocabJson.optDouble("flowFps", 24000.0 / 256 / 6)

    // Giọng: assets/voices/manifest.json + <id>.bin
    val man = JSONObject(context.assets.open("voices/manifest.json").readBytes().toString(Charsets.UTF_8))
    val arr = man.getJSONArray("voices")
    for (i in 0 until arr.length()) {
      val v = arr.getJSONObject(i)
      val id = v.getString("id")
      val bytes = context.assets.open("voices/" + v.getString("file")).readBytes()
      val fa = FloatArray(bytes.size / 4)
      ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer().get(fa)
      voices[id] = fa
    }

    // ctx rỗng (không điều kiện) tính một lần — không phụ thuộc giọng.
    val nullIds = longArrayOf(bosId.toLong(), eosId.toLong())
    nullCtxLen = nullIds.size
    nullCtx = runTextEncoder(nullIds, nullStyle)
  }

  private fun floatTensor(data: FloatArray, shape: LongArray): OnnxTensor {
    val bb = ByteBuffer.allocateDirect(data.size * 4).order(ByteOrder.nativeOrder())
    bb.asFloatBuffer().put(data)
    return OnnxTensor.createTensor(env, bb.asFloatBuffer(), shape)
  }

  // ctx_mask is a float tensor (0.0/1.0) in pack v2 graphs: the ORT
  // Objective-C API (iOS) has no Bool element type; graphs cast to bool
  // inside. Android uses the same float mask for one shared pack.
  private fun maskTensor(data: BooleanArray, shape: LongArray): OnnxTensor {
    val floats = FloatArray(data.size) { if (data[it]) 1f else 0f }
    return floatTensor(floats, shape)
  }

  private fun runTextEncoder(ids: LongArray, style: FloatArray): FloatArray {
    val bb = ByteBuffer.allocateDirect(ids.size * 8).order(ByteOrder.nativeOrder())
    bb.asLongBuffer().put(ids)
    val idsT = OnnxTensor.createTensor(env, bb.asLongBuffer(), longArrayOf(1, ids.size.toLong()))
    val styleT = floatTensor(style, longArrayOf(1, 50, 256))
    val out = sText.run(mapOf("ids" to idsT, "style" to styleT))
    val buf = (out[0] as OnnxTensor).floatBuffer
    val res = FloatArray(buf.remaining())
    buf.get(res)
    out.close(); idsT.close(); styleT.close()
    return res
  }

  // Chuỗi phoneme (có thể chứa <|emotion_k|>) -> ids [bos ... eos]; ký tự ngoài vocab bị bỏ.
  fun encodePhones(phones: String): LongArray {
    var s = phones
    for ((tag, ch) in emotionTags) s = s.replace(tag, ch)
    val ids = mutableListOf<Long>()
    ids.add(bosId.toLong())
    var i = 0
    while (i < s.length) {
      val cp = s.codePointAt(i)
      val chStr = String(Character.toChars(cp))
      val id = vocab[chStr]
      if (id != null) ids.add(id.toLong())
      i += Character.charCount(cp)
    }
    ids.add(eosId.toLong())
    return ids.toLongArray()
  }

  private fun runDuration(ctx: FloatArray, ctxLen: Int, mask: BooleanArray, spk: FloatArray): Double {
    val ctxT = floatTensor(ctx, longArrayOf(1, ctxLen.toLong(), 256))
    val maskT = maskTensor(mask, longArrayOf(1, ctxLen.toLong()))
    val spkT = floatTensor(spk, longArrayOf(1, SPK_DIM.toLong()))
    val out = sDur.run(mapOf("ctx" to ctxT, "ctx_mask" to maskT, "spk" to spkT))
    val v = (out[0] as OnnxTensor).floatBuffer.get(0).toDouble()
    out.close(); ctxT.close(); maskT.close(); spkT.close()
    return v
  }

  private fun runVe(x: FloatArray, t: Float, ctx: FloatArray, ctxLen: Int, mask: BooleanArray,
                    spk: FloatArray, style: FloatArray, frames: Int): FloatArray {
    val xT = floatTensor(x, longArrayOf(1, 144, frames.toLong()))
    val tT = floatTensor(floatArrayOf(t), longArrayOf(1))
    val ctxT = floatTensor(ctx, longArrayOf(1, ctxLen.toLong(), 256))
    val maskT = maskTensor(mask, longArrayOf(1, ctxLen.toLong()))
    val spkT = floatTensor(spk, longArrayOf(1, SPK_DIM.toLong()))
    val styleT = floatTensor(style, longArrayOf(1, 50, 256))
    val out = sVe.run(mapOf("x" to xT, "t" to tT, "ctx" to ctxT, "ctx_mask" to maskT, "spk" to spkT, "style" to styleT))
    val buf = (out[0] as OnnxTensor).floatBuffer
    val res = FloatArray(buf.remaining())
    buf.get(res)
    out.close(); xT.close(); tT.close(); ctxT.close(); maskT.close(); spkT.close(); styleT.close()
    return res
  }

  private fun runDecoder(x: FloatArray, frames: Int): FloatArray {
    val xT = floatTensor(x, longArrayOf(1, 144, frames.toLong()))
    val out = sDec.run(mapOf("x" to xT))
    val buf = (out[0] as OnnxTensor).floatBuffer
    val res = FloatArray(buf.remaining())
    buf.get(res)
    out.close(); xT.close()
    return res
  }

  private fun gaussian(rng: Random, n: Int): FloatArray {
    // Box-Muller
    val out = FloatArray(n)
    var i = 0
    while (i < n) {
      var u1 = rng.nextDouble()
      if (u1 < 1e-12) u1 = 1e-12
      val u2 = rng.nextDouble()
      val r = sqrt(-2.0 * kotlin.math.ln(u1))
      val a = 2.0 * PI * u2
      out[i++] = (r * cos(a)).toFloat()
      if (i < n) out[i++] = (r * kotlin.math.sin(a)).toFloat()
    }
    return out
  }

  // Một chunk phoneme -> waveform float32 @24kHz (đã trim_and_fade).
  fun inferChunk(phonemes: String, voiceId: String, steps: Int = 8, cfg: Double = 3.0,
                 sway: Double = -1.0, speed: Double = 1.0, seed: Long = 42): FloatArray {
    val voice = voices[voiceId] ?: throw IllegalArgumentException("Không có giọng: $voiceId")
    val spk = voice.copyOfRange(0, SPK_DIM)
    val style = voice.copyOfRange(SPK_DIM, SPK_DIM + STYLE_LEN)
    val ids = encodePhones(phonemes)
    val mask = BooleanArray(ids.size) { ids[it] != padId.toLong() }
    val ctx = runTextEncoder(ids, style)
    val logS = runDuration(ctx, ids.size, mask, spk)
    val secs = min(exp(logS) / max(speed, 1e-3), MAX_CHUNK_SECONDS)
    val frames = max(MIN_FRAMES, (secs * fps).roundToInt())
    val rng = Random(seed)
    var x = gaussian(rng, 144 * frames)
    val n = max(1, steps)
    val tg = DoubleArray(n + 1) { k ->
      val u = k.toDouble() / n
      u + sway * (cos(PI / 2 * u) - 1 + u)
    }
    val nullMask = BooleanArray(nullCtxLen) { true }
    for (i in 0 until n) {
      val t = tg[i].toFloat()
      var v = runVe(x, t, ctx, ids.size, mask, spk, style, frames)
      if (cfg > 0) {
        val vu = runVe(x, t, nullCtx, nullCtxLen, nullMask, nullSpk, nullStyle, frames)
        for (k in v.indices) v[k] = (vu[k] + cfg * (v[k] - vu[k])).toFloat()
      }
      val dt = (tg[i + 1] - tg[i]).toFloat()
      for (k in x.indices) x[k] += dt * v[k]
    }
    val wav = runDecoder(x, frames)
    for (k in wav.indices) wav[k] = wav[k].coerceIn(-1f, 1f)
    return WavIO.trimAndFade(wav, SAMPLE_RATE)
  }

  fun close() {
    sText.close(); sDur.close(); sVe.close(); sDec.close()
  }
}
