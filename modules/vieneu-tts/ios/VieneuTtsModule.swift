import ExpoModulesCore
import Foundation

// Giọng VieNeu v3 Nano chạy offline trên máy: sea-g2p (Rust) phonemize +
// ONNX Runtime tổng hợp. Model tải thêm trong app (không đóng gói vào IPA).
public class VieneuTtsModule: Module {
  private var engine: VieneuEngine?
  private var g2p: SeaG2p?
  private let lock = NSLock()
  private let queue = DispatchQueue(label: "vieneu-tts", qos: .userInitiated)

  public func definition() -> ModuleDefinition {
    Name("VieneuTts")

    AsyncFunction("init") { (modelDir: String, dictPath: String, promise: Promise) in
      self.queue.async {
        do {
          self.lock.lock()
          self.g2p = try SeaG2p(dictPath: dictPath)
          self.engine = try VieneuEngine(modelDir: modelDir)
          let voices = self.engine?.voiceIds ?? []
          self.lock.unlock()
          promise.resolve(["ok": true, "voices": voices])
        } catch {
          self.lock.unlock()
          promise.reject("VIENEU_INIT", "Không khởi tạo được VieNeu: \(error)")
        }
      }
    }

    AsyncFunction("isReady") { (promise: Promise) in
      promise.resolve(self.engine != nil && self.g2p != nil)
    }

    AsyncFunction("normalize") { (text: String, puncNorm: Bool, promise: Promise) in
      self.queue.async {
        do {
          guard let g = self.g2p else { throw SeaG2pError.message("Chưa init VieNeu") }
          self.lock.lock()
          let out = try g.normalize(text, puncNorm: puncNorm)
          self.lock.unlock()
          promise.resolve(out)
        } catch {
          self.lock.unlock()
          promise.reject("VIENEU_NORM", "normalize lỗi: \(error)")
        }
      }
    }

    AsyncFunction("phonemize") { (text: String, puncNorm: Bool, promise: Promise) in
      self.queue.async {
        do {
          guard let g = self.g2p else { throw SeaG2pError.message("Chưa init VieNeu") }
          self.lock.lock()
          let out = try g.phonemize(text, puncNorm: puncNorm)
          self.lock.unlock()
          promise.resolve(out)
        } catch {
          self.lock.unlock()
          promise.reject("VIENEU_G2P", "phonemize lỗi: \(error)")
        }
      }
    }

    AsyncFunction("puncNorm") { (text: String, promise: Promise) in
      promise.resolve(SeaG2p.puncNorm(text))
    }

    AsyncFunction("synthesizeChunk") { (phonemes: String, voiceId: String, outPath: String,
                                        steps: Int, cfg: Double, sway: Double, promise: Promise) in
      self.queue.async {
        do {
          guard let eng = self.engine else { throw SeaG2pError.message("Chưa init VieNeu") }
          self.lock.lock()
          let wav = try eng.inferChunk(phonemes: phonemes, voiceId: voiceId, steps: steps, cfg: cfg, sway: sway)
          self.lock.unlock()
          try WavIO.writeWav(path: outPath, samples: wav, sampleRate: VieneuEngine.sampleRate)
          promise.resolve([
            "path": outPath,
            "durationSec": Double(wav.count) / Double(VieneuEngine.sampleRate),
            "sampleRate": VieneuEngine.sampleRate,
          ])
        } catch {
          self.lock.unlock()
          promise.reject("VIENEU_SYNTH", "Tổng hợp lỗi: \(error)")
        }
      }
    }

    AsyncFunction("joinWavs") { (pathsJson: String, silencesMsJson: String, outPath: String, promise: Promise) in
      self.queue.async {
        do {
          let paths = (try JSONSerialization.jsonObject(with: Data(pathsJson.utf8)) as? [String]) ?? []
          let sils = (try JSONSerialization.jsonObject(with: Data(silencesMsJson.utf8)) as? [NSNumber]) ?? []
          var chunks: [[Float]] = []
          var sr = VieneuEngine.sampleRate
          for (i, p) in paths.enumerated() {
            guard let (pcm, rate) = WavIO.readWav(path: p) else {
              throw SeaG2pError.message("Không đọc được WAV chunk \(i)")
            }
            sr = rate
            chunks.append(pcm)
          }
          let silencesS = sils.map { $0.doubleValue / 1000.0 }
          let joined = WavIO.joinChunks(chunks, sr: sr, silencesS: silencesS)
          try WavIO.writeWav(path: outPath, samples: joined, sampleRate: sr)
          promise.resolve([
            "path": outPath,
            "durationSec": Double(joined.count) / Double(sr),
            "sampleRate": sr,
          ])
        } catch {
          promise.reject("VIENEU_JOIN", "Ghép WAV lỗi: \(error)")
        }
      }
    }

    AsyncFunction("release") { (promise: Promise) in
      self.lock.lock()
      self.engine = nil
      self.g2p?.close()
      self.g2p = nil
      self.lock.unlock()
      promise.resolve(true)
    }

    OnDestroy {
      self.lock.lock()
      self.engine = nil
      self.g2p?.close()
      self.g2p = nil
      self.lock.unlock()
    }
  }
}
