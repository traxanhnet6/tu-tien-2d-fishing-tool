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
    private var checkStartedAt: Date?
    private var retryScheduled = false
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

    /// So phiên bản dạng số từng khúc: trả >0 nếu a mới hơn b.
    static func compareVersion(_ a: String, _ b: String) -> Int {
        let pa = a.split(separator: ".").map { Int($0) ?? 0 }
        let pb = b.split(separator: ".").map { Int($0) ?? 0 }
        for i in 0..<max(pa.count, pb.count) {
            let x = i < pa.count ? pa[i] : 0
            let y = i < pb.count ? pb[i] : 0
            if x != y { return x > y ? 1 : -1 }
        }
        return 0
    }

    private func loadLocal() {
        var cachedJS: String?
        var cachedVer = "?"
        if let js = try? String(contentsOf: cachedToolURL, encoding: .utf8), !js.isEmpty {
            cachedJS = js
            // v5: tin @version thật trong JS hơn tệp version riêng — nếu hai
            // tệp lệch nhau (ghi dở), phép so với server vẫn đúng và tự chữa.
            cachedVer = Self.parseVersion(js)
                ?? (try? String(contentsOf: cachedVersionURL, encoding: .utf8))?
                    .trimmingCharacters(in: .whitespacesAndNewlines)
                ?? "?"
        }
        var bundledJS: String?
        var bundledVer = "?"
        if let url = Bundle.main.url(forResource: "tool-fallback.user", withExtension: "js"),
           let js = try? String(contentsOf: url, encoding: .utf8) {
            bundledJS = js
            bundledVer = Self.parseVersion(js) ?? "?"
        }
        // v31: bản nhúng trong app mới hơn bản đã lưu thì dùng bản nhúng ngay
        // (máy kẹt tool cũ 2.1.82 cài IPA mới là lên 2.1.89 luôn, không chờ mạng).
        if let b = bundledJS, cachedJS == nil || Self.compareVersion(bundledVer, cachedVer) > 0 {
            toolJS = b
            toolVersion = bundledVer
        } else if let c = cachedJS {
            toolJS = c
            toolVersion = cachedVer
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
    private func finishCheck(_ completion: ((Bool) -> Void)?, _ applied: Bool) {
        DispatchQueue.main.async {
            self.checkInFlight = false
            self.checkStartedAt = nil
            completion?(applied)
        }
    }

    /// v31: kiểm thất bại thì tự thử lại sau 15s (1 lần hẹn, không dồn).
    private func scheduleRetry() {
        DispatchQueue.main.async {
            guard !self.retryScheduled else { return }
            self.retryScheduled = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 15) { [weak self] in
                self?.retryScheduled = false
                self?.checkForUpdate(force: true)
            }
        }
    }

    func checkForUpdate(force: Bool = false, completion: ((Bool) -> Void)? = nil) {
        // v31: watchdog — lượt kiểm treo quá 90s (mạng chết giữa chừng) thì
        // coi như hỏng, cho lượt mới chạy thay vì kẹt checkInFlight mãi.
        if checkInFlight, let started = checkStartedAt,
           Date().timeIntervalSince(started) > 90 {
            checkInFlight = false
            checkStartedAt = nil
        }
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
        checkStartedAt = Date()
        // v31: cache-buster chống CDN raw.githubusercontent giữ bản cũ.
        let bust = "?t=\(Int(Date().timeIntervalSince1970))"
        let versionURL = URL(string: Self.serverBase + "version.txt" + bust)!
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
                // Kiểm thất bại: KHÔNG ghi dấu throttle → thử lại sau 15s.
                self.scheduleRetry()
                self.finishCheck(completion, false)
                return
            }
            if Self.compareVersion(remote, self.toolVersion) <= 0 {
                // Đã là bản mới nhất (hoặc server cũ hơn): ghi dấu throttle.
                DispatchQueue.main.async { self.markCheckSucceeded() }
                self.finishCheck(completion, false)
                return
            }
            self.downloadTool(remoteVersion: remote, completion: completion)
        }.resume()
    }

    private func downloadTool(remoteVersion: String, completion: ((Bool) -> Void)?) {
        let bust = "?t=\(Int(Date().timeIntervalSince1970))"
        let toolURL = URL(string: Self.serverBase + "tutienpixel-tool.user.js" + bust)!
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
                self.scheduleRetry()
                self.finishCheck(completion, false)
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
                    self.checkStartedAt = nil
                    self.onToolUpdated?()
                    completion?(true)
                }
            }
        }.resume()
    }
}
