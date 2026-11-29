import Foundation
import UIKit

/// Tải + tự cập nhật tool Tu Tiên Pixel từ server tool (raw.githubusercontent.com).
/// Bản dự phòng nhúng trong app: tool-fallback.user.js.
final class ToolManager {
    static let shared = ToolManager()

    static let serverBase = "https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/"

    private(set) var toolJS: String = ""
    private(set) var toolVersion: String = "?"
    var onToolUpdated: (() -> Void)?

    private var timer: Timer?
    private let queue = DispatchQueue(label: "ttpx.toolmanager")

    private var cachedToolURL: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("tutienpixel-tool.user.js")
    }
    private var cachedVersionURL: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("tool-version.txt")
    }

    private init() {
        loadLocal()
    }

    private func loadLocal() {
        if let js = try? String(contentsOf: cachedToolURL, encoding: .utf8), !js.isEmpty {
            toolJS = js
            toolVersion = (try? String(contentsOf: cachedVersionURL, encoding: .utf8))?
                .trimmingCharacters(in: .whitespacesAndNewlines) ?? "?"
        } else if let url = Bundle.main.url(forResource: "tool-fallback.user", withExtension: "js"),
                  let js = try? String(contentsOf: url, encoding: .utf8) {
            toolJS = js
            toolVersion = Self.parseVersion(js) ?? "?"
        }
    }

    static func parseVersion(_ js: String) -> String? {
        for line in js.components(separatedBy: "\n").prefix(40) {
            if line.contains("@version") {
                let parts = line.components(separatedBy: .whitespaces).filter { !$0.isEmpty }
                if let v = parts.last { return v }
            }
        }
        return nil
    }

    func startAutoUpdate() {
        checkForUpdate()
        timer?.invalidate()
        // v3 tiết kiệm pin: kiểm tra cập nhật mỗi 300s thay vì 60s, và bỏ qua
        // khi app không ở tiền cảnh (nút "Cập nhật tool" vẫn kiểm ngay).
        timer = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in
            guard UIApplication.shared.applicationState == .active else { return }
            self?.checkForUpdate()
        }
    }

    func checkForUpdate(completion: ((Bool) -> Void)? = nil) {
        let versionURL = URL(string: Self.serverBase + "version.txt")!
        var req = URLRequest(url: versionURL)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 20
        URLSession.shared.dataTask(with: req) { [weak self] data, _, _ in
            guard let self = self,
                  let data = data,
                  let remote = String(data: data, encoding: .utf8)?
                    .trimmingCharacters(in: .whitespacesAndNewlines),
                  !remote.isEmpty else {
                DispatchQueue.main.async { completion?(false) }
                return
            }
            if remote == self.toolVersion {
                DispatchQueue.main.async { completion?(false) }
                return
            }
            self.downloadTool(remoteVersion: remote, completion: completion)
        }.resume()
    }

    private func downloadTool(remoteVersion: String, completion: ((Bool) -> Void)?) {
        let toolURL = URL(string: Self.serverBase + "tutienpixel-tool.user.js")!
        var req = URLRequest(url: toolURL)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 60
        URLSession.shared.dataTask(with: req) { [weak self] data, _, _ in
            guard let self = self,
                  let data = data,
                  let js = String(data: data, encoding: .utf8),
                  js.count > 100_000 else {
                DispatchQueue.main.async { completion?(false) }
                return
            }
            self.queue.async {
                try? js.write(to: self.cachedToolURL, atomically: true, encoding: .utf8)
                try? remoteVersion.write(to: self.cachedVersionURL, atomically: true, encoding: .utf8)
                DispatchQueue.main.async {
                    self.toolJS = js
                    self.toolVersion = remoteVersion
                    self.onToolUpdated?()
                    completion?(true)
                }
            }
        }.resume()
    }
}
