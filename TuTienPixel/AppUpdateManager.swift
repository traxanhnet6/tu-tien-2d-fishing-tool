import Foundation
import UIKit

/// Kiểm tra bản mới của app qua server (v6 — lệnh Bui 12:53 ngày 2026-11-29).
///
/// Server: tệp `ios-app.json` trên cùng host với server tool
/// (raw.githubusercontent.com/.../tutienpixel/ios-app.json), dạng:
///   {"version":"1.5","build":6,"url":"https://...","notes":"..."}
/// App so `build` với CFBundleVersion của mình; server build lớn hơn thì
/// báo có bản mới + nút mở link tải. Giới hạn iOS: app cài ngoài App Store
/// không tự cài IPA được — Bui tải về rồi cài bằng ESign/AltStore như cũ.
final class AppUpdateManager {
    static let shared = AppUpdateManager()

    enum CheckResult {
        case upToDate
        case available(version: String, url: String, notes: String)
        case failed
    }

    private let infoURL = URL(string: "https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/ios-app.json")!
    private let notifiedKey = "ttpx.updateNotifiedBuild"
    private let throttle: TimeInterval = 6 * 3600
    private var lastCheckAt: Date?
    private var checking = false

    private init() {
        // Quay về tiền cảnh thì kiểm lại (có throttle 6 giờ trong phiên).
        NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification,
            object: nil, queue: .main) { [weak self] _ in
            self?.checkForUpdate(force: false)
        }
    }

    var currentBuild: Int {
        Int(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "") ?? 0
    }

    var currentVersion: String {
        Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "?"
    }

    /// Kiểm tra bản mới. Không truyền completion (đường tự động) thì có bản
    /// mới sẽ tự hiện thông báo (mỗi build chỉ báo 1 lần). Có completion
    /// (nút bấm tay) thì trả kết quả cho nơi gọi tự hiện.
    func checkForUpdate(force: Bool, completion: ((CheckResult) -> Void)? = nil) {
        if checking {
            completion?(.failed)
            return
        }
        if !force, let last = lastCheckAt, Date().timeIntervalSince(last) < throttle {
            completion?(.upToDate)
            return
        }
        checking = true
        var req = URLRequest(url: infoURL)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 20
        URLSession.shared.dataTask(with: req) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.checking = false
                self.lastCheckAt = Date()
                let status = (response as? HTTPURLResponse)?.statusCode ?? 0
                guard status == 200, let data = data,
                      let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
                      let build = obj["build"] as? Int else {
                    completion?(.failed)
                    return
                }
                guard build > self.currentBuild else {
                    completion?(.upToDate)
                    return
                }
                let version = obj["version"] as? String ?? "?"
                let url = obj["url"] as? String ?? ""
                let notes = obj["notes"] as? String ?? ""
                if let completion = completion {
                    completion(.available(version: version, url: url, notes: notes))
                } else {
                    // Đường tự động: mỗi build mới chỉ báo 1 lần.
                    let notified = UserDefaults.standard.integer(forKey: self.notifiedKey)
                    guard notified < build else { return }
                    UserDefaults.standard.set(build, forKey: self.notifiedKey)
                    self.presentUpdateAlert(version: version, urlString: url, notes: notes)
                }
            }
        }.resume()
    }

    func presentUpdateAlert(version: String, urlString: String, notes: String) {
        guard let presenter = Self.topViewController() else { return }
        var msg = "Đã có bản mới v\(version) (bản hiện tại v\(currentVersion))."
        if !notes.isEmpty { msg += "\n" + notes }
        msg += "\nBấm \"Tải bản mới\" để mở link tải, rồi cài bằng ESign/AltStore như cũ."
        let alert = UIAlertController(title: "Có bản mới", message: msg, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Tải bản mới", style: .default) { _ in
            if let url = URL(string: urlString) { UIApplication.shared.open(url) }
        })
        alert.addAction(UIAlertAction(title: "Để sau", style: .cancel))
        presenter.present(alert, animated: true)
    }

    static func topViewController() -> UIViewController? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        let window = scenes.first(where: { $0.activationState == .foregroundActive })?.windows.first(where: { $0.isKeyWindow })
            ?? scenes.first?.windows.first
        var top = window?.rootViewController
        while let presented = top?.presentedViewController { top = presented }
        return top
    }
}
