import UIKit
import AVFoundation
import AVKit
import CoreLocation

/// PiP giữ nền (v3): phát video đen lặng lặp vô hạn qua AVPlayerLayer 1x1 +
/// AVPictureInPictureController để iOS giữ app sống khi ra nền (kèm
/// UIBackgroundModes audio + AVAudioSession .playback).
///
/// GIỚI HẠN (nói rõ): PiP giữ tiến trình app sống, nhưng iOS/WebKit vẫn có
/// thể treo/throttle WKWebView khi ngoài màn hình (nhất là requestAnimationFrame
/// của trang không hiển thị). Game chạy nền thật tới đâu phải kiểm chứng trên
/// máy thật của Bui — không hứa chạy nền hoàn toàn.
final class PiPManager: NSObject, AVPictureInPictureControllerDelegate {
    static let shared = PiPManager()

    private var player: AVQueuePlayer?
    private var playerLayer: AVPlayerLayer?
    private var looper: AVPlayerLooper?
    private var pipController: AVPictureInPictureController?
    private var hostView: UIView?

    /// Công tắc PiP do người dùng bật/tắt trong app (nhớ qua các lần mở app).
    private(set) var isEnabled: Bool {
        get { UserDefaults.standard.bool(forKey: "ttpx.pipEnabled") }
        set { UserDefaults.standard.set(newValue, forKey: "ttpx.pipEnabled") }
    }
    var isPiPActive: Bool { pipController?.isPictureInPictureActive ?? false }
    var onStateChanged: (() -> Void)?

    /// Gắn lớp video 1x1 vào view chính (phải nằm trong cây view thì PiP mới chạy).
    func attach(to view: UIView) {
        guard hostView == nil else { return }
        guard AVPictureInPictureController.isPictureInPictureSupported() else { return }
        guard let url = Bundle.main.url(forResource: "pip-blank", withExtension: "mp4") else { return }

        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
        try? AVAudioSession.sharedInstance().setActive(true)

        let item = AVPlayerItem(url: url)
        let queuePlayer = AVQueuePlayer(playerItem: item)
        looper = AVPlayerLooper(player: queuePlayer, templateItem: item)
        player = queuePlayer

        let host = UIView(frame: CGRect(x: 0, y: 0, width: 1, height: 1))
        host.isUserInteractionEnabled = false
        host.alpha = 0.01
        let layer = AVPlayerLayer(player: queuePlayer)
        layer.frame = host.bounds
        layer.videoGravity = .resize
        host.layer.addSublayer(layer)
        view.addSubview(host)
        hostView = host
        playerLayer = layer

        pipController = AVPictureInPictureController(playerLayer: layer)
        pipController?.delegate = self
        // Ra nền khi video đang phát → iOS tự đưa vào PiP.
        pipController?.canStartPictureInPictureAutomaticallyFromInline = true

        NotificationCenter.default.addObserver(
            self, selector: #selector(appWillResignActive),
            name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(
            self, selector: #selector(appDidBecomeActive),
            name: UIApplication.didBecomeActiveNotification, object: nil)

        if isEnabled { player?.play() }
    }

    func setEnabled(_ enabled: Bool) {
        isEnabled = enabled
        if enabled {
            player?.play()
            startPiP()
        } else {
            stopPiP()
            player?.pause()
        }
        onStateChanged?()
    }

    func startPiP() {
        guard isEnabled, let pip = pipController, !pip.isPictureInPictureActive else { return }
        player?.play()
        // PiP cần player đang phát + lớp video trong cây view; chờ 1 nhịp cho chắc.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in
            guard let self = self, self.isEnabled,
                  let pip = self.pipController, !pip.isPictureInPictureActive else { return }
            pip.startPictureInPicture()
        }
    }

    func stopPiP() {
        if let pip = pipController, pip.isPictureInPictureActive {
            pip.stopPictureInPicture()
        }
    }

    @objc private func appWillResignActive() {
        // Dự phòng: tự-inline không kịp thì chủ động bật PiP khi sắp ra nền.
        startPiP()
    }

    @objc private func appDidBecomeActive() {
        stopPiP()
    }

    // MARK: - AVPictureInPictureControllerDelegate

    func pictureInPictureControllerDidStartPictureInPicture(_ pictureInPictureController: AVPictureInPictureController) {
        onStateChanged?()
    }

    func pictureInPictureControllerDidStopPictureInPicture(_ pictureInPictureController: AVPictureInPictureController) {
        onStateChanged?()
    }

    func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController,
                                    restoreUserInterfaceForPictureInPictureStopWithCompletionHandler completionHandler: @escaping (Bool) -> Void) {
        completionHandler(true)
    }
}


/// Giữ nền bằng âm thanh im lặng (v9, lệnh Bui 23:47 ngày 2026-11-29:
/// "nghĩ cách dù tắt màn hình vẫn chạy được"). Phát vòng lặp một buffer
/// toàn số 0 qua AVAudioEngine + AVAudioSession .playback (app đã khai
/// UIBackgroundModes audio) để iOS giữ tiến trình app sống khi tắt màn
/// hình/ra nền, kèm nhịp tim 25s chạm vào JS từng ô cho tool.
///
/// GIỚI HẠN THẬT (nói rõ, không hứa chạy nền hoàn toàn): giữ được tiến
/// trình sống không đồng nghĩa game vẽ tiếp — iOS/WebKit vẫn có thể đóng
/// băng vẽ canvas/requestAnimationFrame của WKWebView khi tắt màn hình,
/// timer JS bị throttle, và iOS vẫn có thể treo webview ngoài màn hình
/// tùy phiên bản máy. Đây là cố gắng tối đa trong giới hạn iOS cho phép;
/// chạy nền thật tới đâu phải kiểm trên iPhone thật của Bui. Âm thanh im
/// lặng chạy liên tục cũng tốn pin hơn bình thường.
final class KeepAliveManager {
    static let shared = KeepAliveManager()

    private var engine: AVAudioEngine?
    private var playerNode: AVAudioPlayerNode?
    private var heartbeatTimer: Timer?
    var onHeartbeat: (() -> Void)?

    /// Mặc định BẬT (chưa từng đặt thì coi như bật) — Bui muốn tắt màn hình
    /// vẫn chạy; tắt được bằng nút "Giữ nền" trên thanh trên.
    private(set) var isEnabled: Bool {
        get {
            if UserDefaults.standard.object(forKey: "ttpx.keepAliveEnabled") == nil { return true }
            return UserDefaults.standard.bool(forKey: "ttpx.keepAliveEnabled")
        }
        set { UserDefaults.standard.set(newValue, forKey: "ttpx.keepAliveEnabled") }
    }

    private init() {
        NotificationCenter.default.addObserver(
            self, selector: #selector(audioInterrupted(_:)),
            name: AVAudioSession.interruptionNotification, object: nil)
    }

    func startIfEnabled() {
        if isEnabled { start() }
    }

    func setEnabled(_ enabled: Bool) {
        isEnabled = enabled
        if enabled { start() } else { stop() }
    }

    func start() {
        guard engine == nil else { return }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
        } catch {
            return
        }
        let eng = AVAudioEngine()
        let node = AVAudioPlayerNode()
        eng.attach(node)
        let format = AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 1)!
        eng.connect(node, to: eng.mainMixerNode, format: format)
        // Buffer 1 giây toàn số 0 (im lặng tuyệt đối), phát lặp vô hạn.
        let frames = AVAudioFrameCount(44100)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames) else { return }
        buffer.frameLength = frames
        // Ép toàn bộ mẫu = 0 cho chắc im lặng tuyệt đối.
        if let channel = buffer.floatChannelData?[0] {
            channel.initialize(repeating: 0, count: Int(frames))
        }
        node.scheduleBuffer(buffer, at: nil, options: .loops, completionHandler: nil)
        do {
            try eng.start()
            node.play()
        } catch {
            return
        }
        engine = eng
        playerNode = node
        heartbeatTimer?.invalidate()
        heartbeatTimer = Timer.scheduledTimer(withTimeInterval: 25, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            // Engine bị hệ thống dừng (ngắt quãng...) thì khởi lại.
            if let eng = self.engine, !eng.isRunning {
                try? eng.start()
                self.playerNode?.play()
            }
            self.onHeartbeat?()
        }
    }

    func stop() {
        heartbeatTimer?.invalidate()
        heartbeatTimer = nil
        playerNode?.stop()
        engine?.stop()
        playerNode = nil
        engine = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    @objc private func audioInterrupted(_ note: Notification) {
        guard isEnabled,
              let info = note.userInfo,
              let typeRaw = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              AVAudioSession.InterruptionType(rawValue: typeRaw) == .ended else { return }
        // Hết ngắt quãng (cuộc gọi...) → phát lại để giữ nền tiếp.
        try? AVAudioSession.sharedInstance().setActive(true)
        if let eng = engine, !eng.isRunning {
            try? eng.start()
            playerNode?.play()
        }
    }
}


/// Giữ nền bằng vị trí (v9, lệnh Bui 23:50 ngày 2026-11-29): bật cập nhật
/// vị trí nền (UIBackgroundModes location + quyền "Luôn luôn") để iOS giữ
/// tiến trình app sống khi tắt màn hình/ra nền. Dùng độ chính xác thấp
/// nhất + lọc khoảng cách lớn để tốn pin ít nhất có thể.
///
/// GIỚI HẠN THẬT: tốn pin (GPS/mạng), cần Bui cấp quyền vị trí "Luôn
/// luôn" trong app (iOS hỏi 2 bước); giữ được tiến trình sống nhưng iOS
/// vẫn có thể đóng băng vẽ canvas/rAF của WKWebView khi tắt màn hình —
/// may rủi như âm thanh im lặng, không bảo đảm game vẽ tiếp.
final class LocationKeepAlive: NSObject, CLLocationManagerDelegate {
    static let shared = LocationKeepAlive()

    private let manager = CLLocationManager()

    private(set) var isEnabled: Bool {
        get { UserDefaults.standard.bool(forKey: "ttpx.locationKeepAlive") }
        set { UserDefaults.standard.set(newValue, forKey: "ttpx.locationKeepAlive") }
    }

    private override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyThreeKilometers
        manager.distanceFilter = 1000
        manager.pausesLocationUpdatesAutomatically = false
    }

    func startIfEnabled() {
        if isEnabled { start() }
    }

    func setEnabled(_ enabled: Bool) {
        isEnabled = enabled
        if enabled { start() } else { manager.stopUpdatingLocation() }
    }

    private func start() {
        // Cần quyền "Luôn luôn" mới nhận vị trí ở nền; iOS sẽ hỏi 2 bước
        // (Khi dùng app → Luôn luôn) trong app khi Bui bật nút này.
        manager.requestAlwaysAuthorization()
        manager.allowsBackgroundLocationUpdates = true
        manager.startUpdatingLocation()
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        // Không dùng tọa độ — chỉ cần iOS giữ tiến trình sống.
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // Lỗi vị trí (chưa cấp quyền...) thì thôi, không làm gì thêm.
    }
}
