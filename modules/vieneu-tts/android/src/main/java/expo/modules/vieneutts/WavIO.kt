package expo.modules.vieneutts

import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.PI
import kotlin.math.pow

// Đọc/ghi WAV PCM 16-bit mono + cắt/fade mép + ghép chunk — cổng từ
// vieneu_utils/core_utils.py (edge_silence, trim_and_fade, pause_pad_samples,
// join_audio_chunks đường silence_ps).
object WavIO {
  const val EDGE_THRESH_DB = -45.0
  const val EDGE_KEEP_S = 0.04
  const val EDGE_FADE_S = 0.015

  fun writeWav(file: File, samples: FloatArray, sampleRate: Int) {
    file.parentFile?.mkdirs()
    val dataLen = samples.size * 2
    val buf = ByteBuffer.allocate(44 + dataLen).order(ByteOrder.LITTLE_ENDIAN)
    buf.put("RIFF".toByteArray(Charsets.US_ASCII))
    buf.putInt(36 + dataLen)
    buf.put("WAVE".toByteArray(Charsets.US_ASCII))
    buf.put("fmt ".toByteArray(Charsets.US_ASCII))
    buf.putInt(16)
    buf.putShort(1) // PCM
    buf.putShort(1) // mono
    buf.putInt(sampleRate)
    buf.putInt(sampleRate * 2)
    buf.putShort(2)
    buf.putShort(16)
    buf.put("data".toByteArray(Charsets.US_ASCII))
    buf.putInt(dataLen)
    for (s in samples) {
      val v = (s.coerceIn(-1f, 1f) * 32767f).toInt()
      buf.putShort(v.toShort())
    }
    file.writeBytes(buf.array())
  }

  fun readWav(file: File): Pair<FloatArray, Int>? {
    val bytes = file.readBytes()
    if (bytes.size < 44) return null
    var offset = 12
    var sampleRate = 24000
    var channels = 1
    var dataStart = -1
    var dataLen = 0
    while (offset + 8 <= bytes.size) {
      val id = String(bytes, offset, 4)
      val size = ByteBuffer.wrap(bytes, offset + 4, 4).order(ByteOrder.LITTLE_ENDIAN).int
      if (id == "fmt ") {
        channels = ByteBuffer.wrap(bytes, offset + 10, 2).order(ByteOrder.LITTLE_ENDIAN).short.toInt()
        sampleRate = ByteBuffer.wrap(bytes, offset + 12, 4).order(ByteOrder.LITTLE_ENDIAN).int
      } else if (id == "data") {
        dataStart = offset + 8
        dataLen = size
        break
      }
      offset += 8 + size + (size % 2)
    }
    if (dataStart < 0) return null
    val ch = max(1, channels)
    val total = minOf(dataLen, bytes.size - dataStart) / 2 / ch
    val out = FloatArray(total)
    val buf = ByteBuffer.wrap(bytes, dataStart, minOf(dataLen, bytes.size - dataStart)).order(ByteOrder.LITTLE_ENDIAN)
    for (i in 0 until total) {
      var sum = 0
      for (c in 0 until ch) sum += buf.short.toInt()
      out[i] = (sum / ch) / 32768f
    }
    return out to sampleRate
  }

  // (lead, tail): số mẫu im lặng ở đầu/cuối theo envelope mean|x| cửa sổ 10ms.
  fun edgeSilence(wav: FloatArray, sr: Int, threshDb: Double = EDGE_THRESH_DB, winS: Double = 0.01): Pair<Int, Int> {
    val nSamp = wav.size
    val win = max(1, (winS * sr).toInt())
    val nWin = nSamp / win
    if (nWin == 0) return nSamp to 0
    val thresh = 10.0.pow(threshDb / 20.0)
    var first = -1
    var last = -1
    for (w in 0 until nWin) {
      var sum = 0.0
      val base = w * win
      for (k in 0 until win) sum += kotlin.math.abs(wav[base + k]).toDouble()
      if (sum / win > thresh) {
        if (first < 0) first = w
        last = w
      }
    }
    if (first < 0) return nSamp to 0
    return (first * win) to (nSamp - (last + 1) * win)
  }

  fun trimAndFade(wav: FloatArray, sr: Int): FloatArray {
    if (wav.isEmpty()) return wav
    val (lead, tail) = edgeSilence(wav, sr)
    val keep = (EDGE_KEEP_S * sr).toInt()
    val a = max(0, lead - keep)
    val b = wav.size - max(0, tail - keep)
    if (b <= a) return FloatArray(0)
    val out = wav.copyOfRange(a, b)
    val n = min((EDGE_FADE_S * sr).toInt(), out.size / 2)
    if (n > 0) {
      for (i in 0 until n) {
        val r = (0.5 - 0.5 * cos(PI * i / (n - 1).coerceAtLeast(1))).toFloat()
        out[i] *= r
        out[out.size - 1 - i] *= r
      }
    }
    return out
  }

  fun pausePadSamples(prevWav: FloatArray, nextWav: FloatArray, sr: Int, pauseS: Double): Int {
    var (leadPrev, tail) = edgeSilence(prevWav, sr)
    if (leadPrev == prevWav.size) tail = prevWav.size
    val (lead, _) = edgeSilence(nextWav, sr)
    return max(0, (pauseS * sr).toInt() - tail - lead)
  }

  // Ghép chunk với khoảng nghỉ tối thiểu theo ranh giới (đường silence_ps của Python).
  fun joinChunks(chunks: List<FloatArray>, sr: Int, silencesS: List<Double>): FloatArray {
    if (chunks.isEmpty()) return FloatArray(0)
    val parts = mutableListOf<FloatArray>()
    parts.add(chunks[0])
    var total = chunks[0].size
    for (i in 1 until chunks.size) {
      val pauseS = if (i - 1 < silencesS.size) silencesS[i - 1] else 0.0
      val pad = pausePadSamples(chunks[i - 1], chunks[i], sr, pauseS)
      if (pad > 0) { parts.add(FloatArray(pad)); total += pad }
      parts.add(chunks[i]); total += chunks[i].size
    }
    val out = FloatArray(total)
    var pos = 0
    for (p in parts) { p.copyInto(out, pos); pos += p.size }
    return out
  }
}
