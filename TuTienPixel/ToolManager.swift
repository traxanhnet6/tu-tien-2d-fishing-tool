import Foundation
import UIKit

/// Tải + tự cập nhật tool Tu Tiên Pixel từ server tool (raw.githubusercontent.com).
/// Bản dự phòng nhúng trong app: tool-fallback.user.js.
///
/// v5 — chuẩn như APK v27 / PC v4:
/// - Nhịp kiểm 60s khi app tiền cảnh + kiểm ngay khi mở app + kiểm lại khi
///   quay về tiền cảnh (didBecomeActive).
/// - Dấu throttle (UserDefaults) chỉ ghi sau kiểm THÀNH CÔNG (tải được
///   version.txt); kiểm thất bại không ghi → nhịp sau thử lại. Nút bấm tay
///   = force, bỏ qua throttle.
/// - Kiểm chứng `@version` trong JS tải về khớp version.txt mới áp; lệch
///   thì không áp, không ghi dấu (server đang đẩy dở thì nhịp sau tải lại).
/// - Lúc mở app suy phiên bản từ `@version` thật trong JS đã lưu, không tin
///   mù tệp tool-version.txt (lệch tệp version là nguyên nhân kẹt bản cũ).
final class ToolManager {
    static let shared = ToolManager()

    static let serverBase = "https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/"

    private(set) var toolJS: String = ""
    private(set) var toolVersion: String = "?"
    var onToolUpdated: (() -> Void)?

    private var timer: Timer?
    private var checkInFlight = false
    private let queue = DispatchQueue(label: "ttpx.toolmanager")
    private let throttleInterval: TimeInterval = 60
    private let lastCheckKey = "ttpx.toolLastCheck"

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
        // Kiểm lại mỗi khi app quay về tiền cảnh (timer không chạy lúc nền;
        // throttle 60s chặn kiểm dồn dập khi chuyển app qua lại).
        NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification,
            object: nil, queue: .main) { [weak self] _ in
            self?.checkForUpdate(force: false)
        }
    }

    private func loadLocal() {
        if let js = try? String(contentsOf: cachedToolURL, encoding: .utf8), !js.isEmpty {
            toolJS = js
            // v5: tin @version thật trong JS hơn tệp version riêng — nếu hai
            // tệp lệch nhau (ghi dở), phép so với server vẫn đúng và tự chữa.
            toolVersion = Self.parseVersion(js)
                ?? (try? String(contentsOf: cachedVersionURL, encoding: .utf8))?
                    .trimmingCharacters(in: .whitespacesAndNewlines)
                ?? "?"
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

    private var lastSuccessfulCheck: Date? {
        let t = UserDefaults.standard.double(forKey: lastCheckKey)
        return t > 0 ? Date(timeIntervalSince1970: t) : nil
    }

    private func markCheckSucceeded() {
        UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: lastCheckKey)
    }

    func startAutoUpdate() {
        checkForUpdate(force: true)
        timer?.invalidate()
        // v5: nhịp 60s như APK/PC (v3/v4 để 300s tiết kiệm pin nên tool mới
        // lên server bị trễ tới 5 phút). Chỉ kiểm khi app tiền cảnh.
        timer = Timer.scheduledTimer(withTimeInterval: throttleInterval, repeats: true) { [weak self] _ in
            guard UIApplication.shared.applicationState == .active else { return }
            self?.checkForUpdate(force: false)
        }
    }

    /// Kiểm tra + áp bản tool mới nếu có. `force` = bấm tay: bỏ qua throttle.
    /// completion(true) chỉ khi đã áp bản mới.
    func checkForUpdate(force: Bool = false, completion: ((Bool) -> Void)? = nil) {
        if checkInFlight {
            DispatchQueue.main.async { completion?(false) }
            return
        }
        if !force, let last = lastSuccessfulCheck,
           Date().timeIntervalSince(last) < throttleInterval {
            DispatchQueue.main.async { completion?(false) }
            return
        }
        checkInFlight = true
        let versionURL = URL(string: Self.serverBase + "version.txt")!
        var req = URLRequest(url: versionURL)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 20
        URLSession.shared.dataTask(with: req) { [weak self] data, response, _ in
            guard let self = self else { return }
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard status == 200,
                  let data = data,
                  let remote = String(data: data, encoding: .utf8)?
                    .trimmingCharacters(in: .whitespacesAndNewlines),
                  !remote.isEmpty else {
                // Kiểm thất bại: KHÔNG ghi dấu throttle → nhịp sau thử lại.
                DispatchQueue.main.async {
                    self.checkInFlight = false
                    completion?(false)
                }
                return
            }
            if remote == self.toolVersion {
                // Đã là bản mới nhất: kiểm thành công → ghi dấu throttle.
                DispatchQueue.main.async {
                    self.markCheckSucceeded()
                    self.checkInFlight = false
                    completion?(false)
                }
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
        URLSession.shared.dataTask(with: req) { [weak self] data, response, _ in
            guard let self = self else { return }
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            // v5: chỉ áp khi @version trong JS khớp version.txt (chuẩn
            // APK/PC) — lệch nghĩa là tải dở hoặc server đang đẩy bản mới.
            guard status == 200,
                  let data = data,
                  let js = String(data: data, encoding: .utf8),
                  js.count > 100_000,
                  Self.parseVersion(js) == remoteVersion else {
                DispatchQueue.main.async {
                    self.checkInFlight = false
                    completion?(false)
                }
                return
            }
            self.queue.async {
                try? js.write(to: self.cachedToolURL, atomically: true, encoding: .utf8)
                try? remoteVersion.write(to: self.cachedVersionURL, atomically: true, encoding: .utf8)
                DispatchQueue.main.async {
                    self.toolJS = js
                    self.toolVersion = remoteVersion
                    self.markCheckSucceeded()
                    self.checkInFlight = false
                    self.onToolUpdated?()
                    completion?(true)
                }
            }
        }.resume()
    }
}
