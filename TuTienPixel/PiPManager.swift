import UIKit
import AVFoundation
import AVKit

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
