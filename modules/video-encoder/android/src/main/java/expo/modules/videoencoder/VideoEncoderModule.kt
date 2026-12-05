package expo.modules.videoencoder

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.max

// Mã hoá chuỗi khung JPEG + các đoạn WAV thành MP4 (H.264 + AAC) bằng MediaCodec/MediaMuxer.
// Chạy hoàn toàn offline trên máy. Khung hình đặt tên f000000.jpg, f000001.jpg... trong framesDir.
class VideoEncoderModule : Module() {

  override fun definition() = ModuleDefinition {
    Name("VideoEncoder")

    AsyncFunction("encode") { framesDir: String, fps: Int, width: Int, height: Int,
                              segmentsJson: String, outPath: String, promise: Promise ->
      Thread {
        try {
          val out = File(outPath)
          out.parentFile?.mkdirs()
          val frames = File(framesDir).listFiles { f -> f.name.endsWith(".jpg") }?.sortedBy { it.name }
            ?: emptyList()
          if (frames.isEmpty()) {
            promise.reject("NO_FRAMES", "Không có khung hình", null); return@Thread
          }
          val segments = mutableListOf<Pair<String, Long>>()
          if (segmentsJson.isNotBlank()) {
            val arr = JSONArray(segmentsJson)
            for (i in 0 until arr.length()) {
              val o = arr.getJSONObject(i)
              segments.add(o.getString("path") to o.getLong("startMs"))
            }
          }
          val pcm = buildTimelinePcm(segments, frames.size * 1000L / fps)
          encodeMp4(frames, fps, width, height, pcm, out)
          promise.resolve(mapOf("path" to out.absolutePath, "sizeBytes" to out.length()))
        } catch (e: Exception) {
          promise.reject("ENCODE_ERR", e.message ?: "Lỗi mã hoá", e)
        }
      }.start()
    }
  }

  // Đọc WAV PCM 16-bit mono, đặt vào dòng thời gian theo startMs, chèn im lặng ở khoảng trống.
  private data class Pcm(val data: ShortArray, val sampleRate: Int)

  private fun readWav(file: File): Pcm? {
    val bytes = file.readBytes()
    if (bytes.size < 44) return null
    // Tìm chunk "data"
    var offset = 12
    var sampleRate = 22050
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
    val totalSamples = dataLen / 2
    val mono = ShortArray(totalSamples / max(1, channels))
    val buf = ByteBuffer.wrap(bytes, dataStart, minOf(dataLen, bytes.size - dataStart))
      .order(ByteOrder.LITTLE_ENDIAN)
    var i = 0
    while (buf.remaining() >= 2 * max(1, channels) && i < mono.size) {
      var sum = 0
      for (c in 0 until max(1, channels)) sum += buf.short.toInt()
      mono[i++] = (sum / max(1, channels)).toShort()
    }
    return Pcm(mono.copyOf(i), sampleRate)
  }

  private fun buildTimelinePcm(segments: List<Pair<String, Long>>, totalMs: Long): Pcm? {
    if (segments.isEmpty()) return null
    var rate = 22050
    val parts = segments.mapNotNull { (path, startMs) ->
      readWav(File(path))?.also { rate = it.sampleRate }?.let { it to startMs }
    }
    if (parts.isEmpty()) return null
    val totalSamples = (totalMs * rate / 1000).toInt()
    val timeline = ShortArray(max(totalSamples, 1))
    for ((pcm, startMs) in parts) {
      val start = (startMs * rate / 1000).toInt()
      for (i in pcm.data.indices) {
        val idx = start + i
        if (idx in timeline.indices) timeline[idx] = pcm.data[i]
      }
    }
    return Pcm(timeline, rate)
  }

  private fun encodeMp4(frames: List<File>, fps: Int, width: Int, height: Int, pcm: Pcm?, out: File) {
    val muxer = MediaMuxer(out.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)

    // --- Video encoder (H.264, byte-buffer YUV420) ---
    val vFormat = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, width, height).apply {
      setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
      setInteger(MediaFormat.KEY_BIT_RATE, 4_000_000)
      setInteger(MediaFormat.KEY_FRAME_RATE, fps)
      setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 2)
    }
    val vEnc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
    vEnc.configure(vFormat, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
    vEnc.start()

    // --- Audio encoder (AAC) nếu có PCM ---
    var aEnc: MediaCodec? = null
    if (pcm != null) {
      val aFormat = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, pcm.sampleRate, 1).apply {
        setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
        setInteger(MediaFormat.KEY_BIT_RATE, 96_000)
        setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16384)
      }
      aEnc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
      aEnc.configure(aFormat, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      aEnc.start()
    }

    var vTrack = -1
    var aTrack = -1
    var muxerStarted = false
    val bufferInfo = MediaCodec.BufferInfo()

    fun tryStartMuxer() {
      if (!muxerStarted && vTrack >= 0 && (aEnc == null || aTrack >= 0)) {
        muxer.start(); muxerStarted = true
      }
    }

    fun drain(enc: MediaCodec, isVideo: Boolean, endOfStream: Boolean) {
      while (true) {
        val idx = enc.dequeueOutputBuffer(bufferInfo, if (endOfStream) 10_000 else 0)
        when {
          idx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> {
            val fmt = enc.outputFormat
            if (isVideo) vTrack = muxer.addTrack(fmt) else aTrack = muxer.addTrack(fmt)
            tryStartMuxer()
          }
          idx >= 0 -> {
            val buf = enc.getOutputBuffer(idx)
            if (buf != null && bufferInfo.size > 0 && muxerStarted) {
              if (bufferInfo.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
                buf.position(bufferInfo.offset)
                buf.limit(bufferInfo.offset + bufferInfo.size)
                muxer.writeSampleData(if (isVideo) vTrack else aTrack, buf, bufferInfo)
              }
            }
            val eos = bufferInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
            enc.releaseOutputBuffer(idx, false)
            if (eos) return
            if (!endOfStream) return
          }
          else -> return
        }
      }
    }

    // Nạp khung hình
    val frameDurUs = 1_000_000L / fps
    for ((i, f) in frames.withIndex()) {
      val bmp = BitmapFactory.decodeFile(f.absolutePath) ?: continue
      val scaled = if (bmp.width != width || bmp.height != height)
        Bitmap.createScaledBitmap(bmp, width, height, true) else bmp
      val inIdx = vEnc.dequeueInputBuffer(10_000)
      if (inIdx >= 0) {
        val inBuf = vEnc.getInputBuffer(inIdx)!!
        inBuf.clear()
        val img = vEnc.getInputImage(inIdx)
        if (img != null) {
          fillYuv420(img, scaled)
        } else {
          inBuf.put(bitmapToNv12(scaled, width, height))
        }
        vEnc.queueInputBuffer(inIdx, 0, inBuf.capacity(), i * frameDurUs, 0)
      }
      if (scaled !== bmp) scaled.recycle()
      bmp.recycle()
      drain(vEnc, true, false)
    }
    // EOS video
    run {
      val inIdx = vEnc.dequeueInputBuffer(10_000)
      if (inIdx >= 0) vEnc.queueInputBuffer(inIdx, 0, 0, frames.size * frameDurUs,
        MediaCodec.BUFFER_FLAG_END_OF_STREAM)
    }

    // Nạp audio
    if (aEnc != null && pcm != null) {
      val chunkSamples = 1024
      var pos = 0
      var ptsUs = 0L
      val bytesPerChunk = chunkSamples * 2
      while (pos < pcm.data.size) {
        val inIdx = aEnc.dequeueInputBuffer(10_000)
        if (inIdx >= 0) {
          val inBuf = aEnc.getInputBuffer(inIdx)!!
          inBuf.clear()
          inBuf.order(ByteOrder.LITTLE_ENDIAN)
          val n = minOf(chunkSamples, pcm.data.size - pos)
          for (k in 0 until n) inBuf.putShort(pcm.data[pos + k])
          pos += n
          aEnc.queueInputBuffer(inIdx, 0, n * 2, ptsUs, 0)
          ptsUs += n * 1_000_000L / pcm.sampleRate
        }
        drain(aEnc, false, false)
      }
      val inIdx = aEnc.dequeueInputBuffer(10_000)
      if (inIdx >= 0) aEnc.queueInputBuffer(inIdx, 0, 0, ptsUs, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
    }

    // Xả hết
    drain(vEnc, true, true)
    if (aEnc != null) drain(aEnc, false, true)

    vEnc.stop(); vEnc.release()
    aEnc?.stop(); aEnc?.release()
    if (muxerStarted) muxer.stop()
    muxer.release()
  }

  private fun fillYuv420(image: android.media.Image, bmp: Bitmap) {
    val w = bmp.width; val h = bmp.height
    val pixels = IntArray(w * h)
    bmp.getPixels(pixels, 0, w, 0, 0, w, h)
    val planes = image.planes
    val yPlane = planes[0]; val uPlane = planes[1]; val vPlane = planes[2]
    val yBuf = yPlane.buffer; val uBuf = uPlane.buffer; val vBuf = vPlane.buffer
    val yRow = yPlane.rowStride; val uRow = uPlane.rowStride; val vRow = vPlane.rowStride
    val uPix = uPlane.pixelStride; val vPix = vPlane.pixelStride
    for (row in 0 until h) {
      for (col in 0 until w) {
        val p = pixels[row * w + col]
        val r = (p shr 16) and 0xFF; val g = (p shr 8) and 0xFF; val b = p and 0xFF
        val y = ((66 * r + 129 * g + 25 * b + 128) shr 8) + 16
        yBuf.put(row * yRow + col, y.coerceIn(0, 255).toByte())
        if (row % 2 == 0 && col % 2 == 0) {
          val u = ((-38 * r - 74 * g + 112 * b + 128) shr 8) + 128
          val v = ((112 * r - 94 * g - 18 * b + 128) shr 8) + 128
          uBuf.put((row / 2) * uRow + (col / 2) * uPix, u.coerceIn(0, 255).toByte())
          vBuf.put((row / 2) * vRow + (col / 2) * vPix, v.coerceIn(0, 255).toByte())
        }
      }
    }
  }

  private fun bitmapToNv12(bmp: Bitmap, w: Int, h: Int): ByteArray {
    val pixels = IntArray(w * h)
    bmp.getPixels(pixels, 0, w, 0, 0, w, h)
    val out = ByteArray(w * h * 3 / 2)
    var yIdx = 0
    var uvIdx = w * h
    for (row in 0 until h) {
      for (col in 0 until w) {
        val p = pixels[row * w + col]
        val r = (p shr 16) and 0xFF; val g = (p shr 8) and 0xFF; val b = p and 0xFF
        out[yIdx++] = (((66 * r + 129 * g + 25 * b + 128) shr 8) + 16).coerceIn(0, 255).toByte()
        if (row % 2 == 0 && col % 2 == 0) {
          out[uvIdx++] = (((-38 * r - 74 * g + 112 * b + 128) shr 8) + 128).coerceIn(0, 255).toByte()
          out[uvIdx++] = (((112 * r - 94 * g - 18 * b + 128) shr 8) + 128).coerceIn(0, 255).toByte()
        }
      }
    }
    return out
  }
}
