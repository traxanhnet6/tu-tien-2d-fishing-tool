import ExpoModulesCore
import MediaPipeTasksVision
import UIKit

// Boc MediaPipe Hand Landmarker + Face Landmarker (Tasks SDK, che do IMAGE).
// Model hand_landmarker.task + face_landmarker.task dong goi kem module nay (resources).
public class PalmLandmarkerModule: Module {
  private var landmarker: HandLandmarker?
  private var faceLandmarker: FaceLandmarker?

  public func definition() -> ModuleDefinition {
    Name("PalmLandmarker")

    AsyncFunction("detect") { (path: String) -> [String: Any] in
      let lm = try self.getLandmarker()
      let cleanPath = path.replacingOccurrences(of: "file://", with: "")
      guard let uiImage = UIImage(contentsOfFile: cleanPath) else {
        throw NSError(
          domain: "PalmLandmarker", code: 1,
          userInfo: [NSLocalizedDescriptionKey: "Khong doc duoc anh: \(path)"]
        )
      }
      let mpImage = try MPImage(uiImage: uiImage)
      let result = try lm.detect(image: mpImage)

      guard let first = result.landmarks.first, !first.isEmpty else {
        return [
          "found": false,
          "handedness": NSNull(),
          "score": 0.0,
          "landmarks": [[String: Double]]()
        ]
      }

      let category = result.handedness.first?.first
      return [
        "found": true,
        "handedness": category?.categoryName ?? NSNull(),
        "score": Double(category?.score ?? 0),
        "landmarks": first.map { ["x": Double($0.x), "y": Double($0.y), "z": Double($0.z)] }
      ]
    }

    AsyncFunction("detectFace") { (path: String) -> [String: Any] in
      let fl = try self.getFaceLandmarker()
      let cleanPath = path.replacingOccurrences(of: "file://", with: "")
      guard let uiImage = UIImage(contentsOfFile: cleanPath) else {
        throw NSError(
          domain: "PalmLandmarker", code: 1,
          userInfo: [NSLocalizedDescriptionKey: "Khong doc duoc anh: \(path)"]
        )
      }
      let mpImage = try MPImage(uiImage: uiImage)
      let result = try fl.detect(image: mpImage)

      guard let first = result.faceLandmarks.first, !first.isEmpty else {
        return [
          "found": false,
          "landmarks": [[String: Double]]()
        ]
      }

      return [
        "found": true,
        "landmarks": first.map { ["x": Double($0.x), "y": Double($0.y), "z": Double($0.z)] }
      ]
    }
  }

  private func getLandmarker() throws -> HandLandmarker {
    if let landmarker {
      return landmarker
    }
    guard let modelPath = Self.modelPath() else {
      throw NSError(
        domain: "PalmLandmarker", code: 2,
        userInfo: [NSLocalizedDescriptionKey: "Khong tim thay hand_landmarker.task trong app"]
      )
    }
    let options = HandLandmarkerOptions()
    options.baseOptions.modelAssetPath = modelPath
    // Ep delegate CPU: delegate GPU (Metal) mac dinh tren iOS loi AllocateTensors
    // voi hand_landmarker.task tren may that (loi Bui bao 2026-12-05).
    options.baseOptions.delegate = .CPU
    options.runningMode = .image
    options.numHands = 1
    options.minHandDetectionConfidence = 0.3
    options.minHandPresenceConfidence = 0.3
    let created = try HandLandmarker(options: options)
    landmarker = created
    return created
  }

  private func getFaceLandmarker() throws -> FaceLandmarker {
    if let faceLandmarker {
      return faceLandmarker
    }
    guard let modelPath = Self.modelPath(ten: "face_landmarker") else {
      throw NSError(
        domain: "PalmLandmarker", code: 3,
        userInfo: [NSLocalizedDescriptionKey: "Khong tim thay face_landmarker.task trong app"]
      )
    }
    let options = FaceLandmarkerOptions()
    options.baseOptions.modelAssetPath = modelPath
    options.baseOptions.delegate = .CPU
    options.runningMode = .image
    options.numFaces = 1
    options.minFaceDetectionConfidence = 0.5
    options.minFacePresenceConfidence = 0.5
    let created = try FaceLandmarker(options: options)
    faceLandmarker = created
    return created
  }

  private static func modelPath(ten: String = "hand_landmarker") -> String? {
    if let p = Bundle.main.path(forResource: ten, ofType: "task") {
      return p
    }
    let moduleBundle = Bundle(for: PalmLandmarkerModule.self)
    if let p = moduleBundle.path(forResource: ten, ofType: "task") {
      return p
    }
    if let url = Bundle.main.url(forResource: "PalmLandmarker", withExtension: "bundle"),
       let resourceBundle = Bundle(url: url) {
      return resourceBundle.path(forResource: ten, ofType: "task")
    }
    return nil
  }
}
