package expo.modules.palmlandmarker

import android.graphics.BitmapFactory
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarker
import com.google.mediapipe.tasks.vision.handlandmarker.HandLandmarker
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

// Boc MediaPipe Hand Landmarker + Face Landmarker (Tasks SDK, che do IMAGE).
// Model hand_landmarker.task + face_landmarker.task nam trong assets cua module nay.
class PalmLandmarkerModule : Module() {
  private var landmarker: HandLandmarker? = null
  private var faceLandmarker: FaceLandmarker? = null

  override fun definition() = ModuleDefinition {
    Name("PalmLandmarker")

    OnDestroy {
      landmarker?.close()
      landmarker = null
      faceLandmarker?.close()
      faceLandmarker = null
    }

    AsyncFunction("detect") { path: String ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Chua co React context de nap model MediaPipe")

      val lm = landmarker ?: run {
        val baseOptions = BaseOptions.builder()
          .setModelAssetPath("hand_landmarker.task")
          .build()
        val options = HandLandmarker.HandLandmarkerOptions.builder()
          .setBaseOptions(baseOptions)
          .setRunningMode(RunningMode.IMAGE)
          .setNumHands(1)
          .setMinHandDetectionConfidence(0.3f)
          .setMinHandPresenceConfidence(0.3f)
          .build()
        HandLandmarker.createFromOptions(context, options).also { landmarker = it }
      }

      val file = File(path.removePrefix("file://"))
      val bitmap = BitmapFactory.decodeFile(file.absolutePath)
        ?: throw IllegalArgumentException("Khong doc duoc anh: $path")

      val mpImage = BitmapImageBuilder(bitmap).build()
      val result = lm.detect(mpImage)
      val allLandmarks = result.landmarks()

      if (allLandmarks.isEmpty() || allLandmarks[0].isEmpty()) {
        return@AsyncFunction mapOf<String, Any?>(
          "found" to false,
          "handedness" to null,
          "score" to 0.0,
          "landmarks" to emptyList<Map<String, Double>>()
        )
      }

      val handednessList = result.handedness()
      val category =
        if (handednessList.isNotEmpty() && handednessList[0].isNotEmpty()) handednessList[0][0] else null

      mapOf<String, Any?>(
        "found" to true,
        "handedness" to category?.categoryName(),
        "score" to (category?.score()?.toDouble() ?: 0.0),
        "landmarks" to allLandmarks[0].map { p ->
          mapOf(
            "x" to p.x().toDouble(),
            "y" to p.y().toDouble(),
            "z" to p.z().toDouble()
          )
        }
      )
    }

    AsyncFunction("detectFace") { path: String ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Chua co React context de nap model MediaPipe")

      val fl = faceLandmarker ?: run {
        val baseOptions = BaseOptions.builder()
          .setModelAssetPath("face_landmarker.task")
          .build()
        val options = FaceLandmarker.FaceLandmarkerOptions.builder()
          .setBaseOptions(baseOptions)
          // App khong dung blendshapes + ma tran bien doi: tat ca hai dau ra nay.
          // Tep face_blendshapes.tflite cung da loai khoi goi face_landmarker.task
          // de subgraph blendshapes khong duoc dung (xem ban iOS de biet co che).
          .setOutputFaceBlendshapes(false)
          .setOutputFacialTransformationMatrixes(false)
          .setRunningMode(RunningMode.IMAGE)
          .setNumFaces(1)
          .setMinFaceDetectionConfidence(0.5f)
          .setMinFacePresenceConfidence(0.5f)
          .build()
        FaceLandmarker.createFromOptions(context, options).also { faceLandmarker = it }
      }

      val file = File(path.removePrefix("file://"))
      val bitmap = BitmapFactory.decodeFile(file.absolutePath)
        ?: throw IllegalArgumentException("Khong doc duoc anh: $path")

      val mpImage = BitmapImageBuilder(bitmap).build()
      val result = fl.detect(mpImage)
      val allFaces = result.faceLandmarks()

      if (allFaces.isEmpty() || allFaces[0].isEmpty()) {
        return@AsyncFunction mapOf<String, Any?>(
          "found" to false,
          "landmarks" to emptyList<Map<String, Double>>()
        )
      }

      mapOf<String, Any?>(
        "found" to true,
        "landmarks" to allFaces[0].map { p ->
          mapOf(
            "x" to p.x().toDouble(),
            "y" to p.y().toDouble(),
            "z" to p.z().toDouble()
          )
        }
      )
    }
  }
}
