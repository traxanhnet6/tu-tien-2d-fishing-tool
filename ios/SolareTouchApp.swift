// Solare Touch 2.2.0 (build 4) — tu noi qua tunnel HTTPS, khong can Tailscale tren dien thoai — iOS 16+, UIKit 1 file, dung bang swiftc truc tiep.
// Framework can link: UIKit Foundation AVFoundation AVKit Vision Speech
// LocalAuthentication UserNotifications GameController Photos
// UniformTypeIdentifiers CoreMedia CoreVideo CoreGraphics QuartzCore
import UIKit
import AVFoundation
import AVKit
import Vision
import Speech
import LocalAuthentication
import UserNotifications
import GameController
import Photos
import UniformTypeIdentifiers
import CoreMedia
import CoreVideo

struct Profile: Codable {
    var name: String
    var host: String
    var port: Int
    var token: String
    var scheme: String? = nil
    var base: String {
        let sch = scheme ?? (port == 443 ? "https" : "http")
        return port == 443 && sch == "https" ? "\(sch)://\(host)" : "\(sch)://\(host):\(port)"
    }
}
// Kenh tim dia chi tunnel hien tai: may chu dang URL trycloudflare moi nhat
// len topic nay, app doc khi mo / khi mat ket noi roi tu noi thang HTTPS,
// dien thoai khong can app Tailscale nua.
let TUNNEL_TOPIC = "solare-touch-6020f30c80504b6d78cc"
struct CustomKey: Codable {
    var name: String
    var key: String
}
struct MenuItem {
    var title: String
    var style: UIAlertAction.Style = .default
    var action: () -> Void
}

// MARK: - MJPEG stream
final class StreamClient: NSObject, URLSessionDataDelegate {
    var onFrame: ((UIImage) -> Void)?
    var onStatus: ((String) -> Void)?
    private var task: URLSessionDataTask?
    private var buffer = Data()
    private lazy var session: URLSession = {
        let c = URLSessionConfiguration.default
        c.timeoutIntervalForRequest = 15
        c.requestCachePolicy = .reloadIgnoringLocalCacheData
        return URLSession(configuration: c, delegate: self, delegateQueue: nil)
    }()
    func start(url: URL, token: String) {
        stop(); buffer.removeAll()
        var req = URLRequest(url: url)
        req.setValue(token, forHTTPHeaderField: "X-Token")
        task = session.dataTask(with: req); task?.resume()
    }
    func stop() { task?.cancel(); task = nil }
    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        buffer.append(data)
        while true {
            guard let s = buffer.range(of: Data([0xFF, 0xD8])) else {
                if buffer.count > 2_000_000 { buffer.removeAll() }; break
            }
            guard let e = buffer.range(of: Data([0xFF, 0xD9]), in: s.upperBound..<buffer.endIndex) else {
                if s.lowerBound > 0 { buffer.removeSubrange(0..<s.lowerBound) }; break
            }
            let frame = buffer.subdata(in: s.lowerBound..<e.upperBound)
            buffer.removeSubrange(0..<e.upperBound)
            if let img = UIImage(data: frame) {
                DispatchQueue.main.async { self.onFrame?(img) }
            }
        }
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        if let error = error, (error as NSError).code != NSURLErrorCancelled {
            DispatchQueue.main.async { self.onStatus?("Mất kết nối: \(error.localizedDescription)") }
        }
    }
}

// MARK: - Text viewer (log / files / stats)
final class TextVC: UIViewController {
    var text = ""
    var titleText = ""
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let tv = UITextView(frame: view.bounds)
        tv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        tv.isEditable = false
        tv.font = .monospacedSystemFont(ofSize: 12, weight: .regular)
        tv.text = (titleText.isEmpty ? "" : titleText + "\n\n") + text
        view.addSubview(tv)
        let b = UIButton(type: .system)
        b.setTitle("Đóng", for: .normal)
        b.frame = CGRect(x: view.bounds.width - 80, y: 44, width: 70, height: 36)
        b.autoresizingMask = [.flexibleLeftMargin]
        b.backgroundColor = UIColor.systemBlue.withAlphaComponent(0.15)
        b.layer.cornerRadius = 8
        b.addTarget(self, action: #selector(close), for: .touchUpInside)
        view.addSubview(b)
    }
    @objc func close() { dismiss(animated: true) }
}


// MARK: - Hermes chat inside the app (answers come from Hermes on the selected machine)
final class HermesChatVC: UIViewController, UITextFieldDelegate {
    var profile: Profile!
    var onLog: ((String) -> Void)?
    private let transcript = UITextView()
    private let input = UITextField()
    private let sendBtn = UIButton(type: .system)
    private let status = UILabel()
    private var messages: [[String: Any]] = []
    private var sending = false
    private var pollTimer: Timer?
    private var pollDeadline = Date.distantPast
    private var keyboardHeight: CGFloat = 0

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let title = UILabel()
        title.text = "💬 Hermes — \(profile.name)"
        title.font = .boldSystemFont(ofSize: 19)
        title.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(title)

        let close = UIButton(type: .system)
        close.setTitle("Đóng", for: .normal)
        close.titleLabel?.font = .boldSystemFont(ofSize: 16)
        close.addTarget(self, action: #selector(closeChat), for: .touchUpInside)
        close.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(close)

        let clear = UIButton(type: .system)
        clear.setTitle("Xoá", for: .normal)
        clear.addTarget(self, action: #selector(clearChat), for: .touchUpInside)
        clear.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(clear)

        status.text = "Hermes trả lời ngay trong app"
        status.font = .systemFont(ofSize: 13)
        status.textColor = .secondaryLabel
        status.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(status)

        transcript.isEditable = false
        transcript.font = .systemFont(ofSize: 16)
        transcript.backgroundColor = .secondarySystemBackground
        transcript.layer.cornerRadius = 12
        transcript.textContainerInset = UIEdgeInsets(top: 12, left: 10, bottom: 12, right: 10)
        transcript.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(transcript)

        let quick = UIStackView()
        quick.axis = .horizontal
        quick.spacing = 6
        quick.distribution = .fillEqually
        quick.translatesAutoresizingMaskIntoConstraints = false
        for (label, prompt) in [
            ("6 khung", "Trạng thái 6 khung hiện tại thế nào?"),
            ("Farm rùa", "Tổ đội farm rùa đang thế nào, traxanhnet được mấy con rồi?"),
            ("Máy Solare", "Máy Solare hiện tại CPU/RAM/đĩa thế nào?")
        ] {
            let b = UIButton(type: .system)
            b.setTitle(label, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 13, weight: .semibold)
            b.backgroundColor = UIColor.systemBlue.withAlphaComponent(0.14)
            b.layer.cornerRadius = 8
            b.accessibilityIdentifier = prompt
            b.addTarget(self, action: #selector(quickPrompt(_:)), for: .touchUpInside)
            quick.addArrangedSubview(b)
        }
        view.addSubview(quick)

        input.placeholder = "Nhắn Hermes…"
        input.borderStyle = .roundedRect
        input.font = .systemFont(ofSize: 16)
        input.returnKeyType = .send
        input.delegate = self
        input.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(input)

        sendBtn.setTitle("Gửi", for: .normal)
        sendBtn.titleLabel?.font = .boldSystemFont(ofSize: 16)
        sendBtn.backgroundColor = .systemBlue
        sendBtn.setTitleColor(.white, for: .normal)
        sendBtn.layer.cornerRadius = 9
        sendBtn.addTarget(self, action: #selector(sendTapped), for: .touchUpInside)
        sendBtn.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(sendBtn)

        NSLayoutConstraint.activate([
            title.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 14),
            title.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 10),
            close.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -12),
            close.centerYAnchor.constraint(equalTo: title.centerYAnchor),
            clear.trailingAnchor.constraint(equalTo: close.leadingAnchor, constant: -12),
            clear.centerYAnchor.constraint(equalTo: title.centerYAnchor),
            status.leadingAnchor.constraint(equalTo: title.leadingAnchor),
            status.topAnchor.constraint(equalTo: title.bottomAnchor, constant: 3),
            transcript.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12),
            transcript.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -12),
            transcript.topAnchor.constraint(equalTo: status.bottomAnchor, constant: 10),
            quick.leadingAnchor.constraint(equalTo: transcript.leadingAnchor),
            quick.trailingAnchor.constraint(equalTo: transcript.trailingAnchor),
            quick.topAnchor.constraint(equalTo: transcript.bottomAnchor, constant: 8),
            quick.heightAnchor.constraint(equalToConstant: 34),
            input.leadingAnchor.constraint(equalTo: transcript.leadingAnchor),
            input.topAnchor.constraint(equalTo: quick.bottomAnchor, constant: 8),
            input.heightAnchor.constraint(equalToConstant: 44),
            sendBtn.leadingAnchor.constraint(equalTo: input.trailingAnchor, constant: 8),
            sendBtn.trailingAnchor.constraint(equalTo: transcript.trailingAnchor),
            sendBtn.centerYAnchor.constraint(equalTo: input.centerYAnchor),
            sendBtn.widthAnchor.constraint(equalToConstant: 72),
            sendBtn.heightAnchor.constraint(equalToConstant: 44),
            input.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor, constant: -10)
        ])
        NotificationCenter.default.addObserver(self, selector: #selector(keyboardChanged(_:)),
            name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        loadCached()
        render()
        fetchHistory()
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { self.input.becomeFirstResponder() }
    }

    deinit {
        pollTimer?.invalidate()
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func keyboardChanged(_ note: Notification) {
        // keyboardLayoutGuide handles the input row; this just keeps newest text visible.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { self.scrollToBottom() }
    }
    @objc private func closeChat() { dismiss(animated: true) }
    @objc private func quickPrompt(_ sender: UIButton) {
        guard let prompt = sender.accessibilityIdentifier else { return }
        input.text = prompt
        sendTapped()
    }
    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        sendTapped()
        return false
    }

    private var cacheKey: String { "hermesChat-\(profile.host)-\(profile.port)" }
    private func loadCached() {
        if let data = UserDefaults.standard.data(forKey: cacheKey),
           let obj = try? JSONSerialization.jsonObject(with: data),
           let arr = obj as? [[String: Any]] {
            messages = arr
        }
    }
    private func saveCached() {
        if let data = try? JSONSerialization.data(withJSONObject: Array(messages.suffix(100))) {
            UserDefaults.standard.set(data, forKey: cacheKey)
        }
    }
    private func render() {
        if messages.isEmpty {
            transcript.text = "Hermes trên máy \(profile.name) sẵn sàng.\n\nAnh nhắn ở dưới, Hermes trả lời ngay tại đây."
        } else {
            transcript.text = messages.map { msg in
                let who = (msg["role"] as? String) == "user" ? "Anh" : "Hermes"
                return "\(who): \(msg["text"] as? String ?? "")"
            }.joined(separator: "\n\n")
        }
        scrollToBottom()
    }
    private func scrollToBottom() {
        guard !transcript.text.isEmpty else { return }
        let range = NSRange(location: max(0, transcript.text.count - 1), length: 1)
        transcript.scrollRangeToVisible(range)
    }
    private func setSending(_ value: Bool, text: String) {
        sending = value
        sendBtn.isEnabled = !value
        sendBtn.alpha = value ? 0.45 : 1
        status.text = text
    }

    private func request(_ path: String, method: String = "GET",
                         json: [String: Any]? = nil, timeout: TimeInterval = 10,
                         done: @escaping ([String: Any]?, Int) -> Void) {
        guard let url = URL(string: "\(profile.base)\(path)") else {
            done(nil, 0); return
        }
        var req = URLRequest(url: url)
        req.httpMethod = method
        req.timeoutInterval = timeout
        req.setValue(profile.token, forHTTPHeaderField: "X-Token")
        if let json = json {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try? JSONSerialization.data(withJSONObject: json)
        }
        URLSession.shared.dataTask(with: req) { data, resp, _ in
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            var obj: [String: Any]?
            if let data = data {
                obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            }
            DispatchQueue.main.async { done(obj, code) }
        }.resume()
    }

    private func fetchHistory() {
        request("/hermes/history?limit=50") { obj, code in
            if code == 200, let arr = obj?["messages"] as? [[String: Any]] {
                if !self.sending {
                    self.messages = arr
                    self.saveCached()
                    self.render()
                }
                let available = obj?["available"] as? Bool ?? true
                self.status.text = available ? "Hermes trả lời ngay trong app" : "Máy này chưa có Hermes"
            } else if self.messages.isEmpty {
                self.status.text = "Chưa nối được Hermes (HTTP \(code)) — kiểm tra Tailscale/máy chủ"
            }
        }
    }

    @objc private func clearChat() {
        guard !sending else { return }
        let a = UIAlertController(title: "Xoá lịch sử chat Hermes?",
                                  message: "Chỉ xoá lịch sử trong app/máy chủ, không ảnh hưởng game.",
                                  preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel))
        a.addAction(UIAlertAction(title: "Xoá", style: .destructive) { _ in
            self.request("/hermes/clear", method: "POST", json: [:]) { _, _ in
                self.messages = []
                self.saveCached()
                self.render()
                self.status.text = "Đã xoá lịch sử chat"
            }
        })
        present(a, animated: true)
    }

    @objc private func sendTapped() {
        guard !sending else { return }
        let text = (input.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        input.text = ""
        messages.append(["role": "user", "text": text, "ts": Int(Date().timeIntervalSince1970)])
        saveCached()
        render()
        setSending(true, text: "Hermes đang trả lời…")
        onLog?("Chat Hermes trong app: \(String(text.prefix(80)))")
        request("/hermes/chat", method: "POST", json: ["message": text], timeout: 12) { obj, code in
            guard code == 202, let jobId = obj?["id"] as? String else {
                let err = obj?["err"] as? String ?? "HTTP \(code)"
                self.appendAssistant("Chưa gửi được tới Hermes trên máy: \(err). Anh kiểm tra Tailscale rồi nhắn lại nhé.")
                self.setSending(false, text: "Chưa gửi được — thử lại")
                return
            }
            self.pollDeadline = Date().addingTimeInterval(125)
            self.poll(jobId)
        }
    }

    private func appendAssistant(_ text: String) {
        messages.append(["role": "assistant", "text": text, "ts": Int(Date().timeIntervalSince1970)])
        if messages.count > 100 { messages.removeFirst(messages.count - 100) }
        saveCached()
        render()
        UINotificationFeedbackGenerator().notificationOccurred(.success)
    }

    private func poll(_ jobId: String) {
        pollTimer?.invalidate()
        request("/hermes/status?id=\(jobId)", timeout: 10) { obj, code in
            if code == 200, let state = obj?["status"] as? String {
                if state == "done" || state == "error" {
                    let reply = obj?["reply"] as? String ?? "Hermes chưa trả lời được, anh nhắn lại giúp em."
                    self.appendAssistant(reply)
                    let sec = (obj?["elapsedSec"] as? NSNumber)?.doubleValue
                    self.setSending(false, text: sec != nil ? "Hermes đã trả lời (\(String(format: "%.0f", sec!)) giây)" : "Hermes đã trả lời")
                    self.onLog?("Hermes trả lời trong app (\(state))")
                    return
                }
                self.status.text = state == "queued" ? "Hermes đang xếp hàng trả lời…" : "Hermes đang trả lời…"
            }
            if Date() > self.pollDeadline {
                self.appendAssistant("Hermes trả lời lâu quá, anh nhắn lại giúp em nhé.")
                self.setSending(false, text: "Quá thời gian chờ")
                return
            }
            self.pollTimer = Timer.scheduledTimer(withTimeInterval: 1.5, repeats: false) { [weak self] _ in
                self?.poll(jobId)
            }
        }
    }
}

final class ViewController: UIViewController, UITextFieldDelegate {
    let SW = 1920.0, SH = 1440.0
    enum Mode: String { case normal, view, trackpad, dragLock }
    var profiles: [Profile] = []
    var current = 0
    var crop = CGRect(x: 0, y: 0, width: 1920, height: 1440)
    var qualityIdx = 1
    var frameIdx = -1 // -1 = luoi/toan man, 0...5 = khung 1...6, -2 = zoom tuy y
    let qualities = [(out: 1024, fps: 12, q: 12, label: "Nhẹ"), (out: 1280, fps: 12, q: 12, label: "Vừa"), (out: 1600, fps: 10, q: 8, label: "Nét")]
    var mode: Mode = .normal
    var rightMode = false, middleMode = false
    var gameOn = false, moveButtons = false, toolbarHidden = false
    var autoQuality = true, hapticsOn = true, darkBar = true
    var lockLandscape = false, faceIDOn = false, bossAlertOn = false, dblClickMode = false
    var customKeys: [CustomKey] = [CustomKey(name: "H", key: "h"), CustomKey(name: "J", key: "j"),
                                   CustomKey(name: "Esc", key: "Escape"), CustomKey(name: "F5", key: "F5")]
    let stream = StreamClient()
    let imageView = UIImageView()
    let status = UILabel()
    let hiddenField = UITextField()
    var bottomBar: UIStackView!
    var customBar: UIStackView!
    var barButtons: [UIButton] = []
    var customButtons: [UIButton] = []
    var qualityBtn: UIButton!, rightBtn: UIButton!, gameBtn: UIButton!
    let cursorDot = UIView()
    var frameCount = 0, lastFps = 0
    var fpsTimer: Timer?, statsTimer: Timer?, bossTimer: Timer?
    var reconnectWork: DispatchWorkItem?
    var lastFrame: UIImage?
    var pingMs = -1
    var statsText = ""
    var appLog: [String] = []
    var lastQualityDrop = Date.distantPast
    var batteryApplied = false
    var lastDisconnectNotify = Date.distantPast
    // touch state
    var touchStart: CGPoint = .zero
    var lastTouchPoint: CGPoint = .zero
    var touchStartTime = Date()
    var mouseDown = false, dragLocked = false, pencilDown = false
    var longPressTimer: Timer?
    var longFired = false
    var pinchStartCrop = CGRect.zero
    var pinchCenter: CGPoint = .zero
    var twoFingerStart: CGPoint = .zero
    var twoFingerMoved = false
    var lastTwoY: CGFloat = 0
    var trackpadMoved = false
    var cursorScreen = CGPoint(x: 960, y: 720)
    // move throttle 30ms, gop khung moi nhat
    var pendingMove: [String: Any]?
    var moveTimer: Timer?
    let inputQueue = DispatchQueue(label: "solare-touch.input")
    var lastDiscovery = Date.distantPast
    var lastInputFailToast = Date.distantPast
    // macro
    var macroRecording = false
    var macroEvents: [[String: Any]] = []
    var lastMacroTime = Date()
    // game overlay
    var overlayViews: [UIView] = []
    var joystickBase: UIView!, joystickKnob: UIView!
    var skillButtons: [UIButton] = []
    var joystickKeys: Set<String> = []
    var padKeys: Set<String> = []
    var lastBoundsSize = CGSize.zero
    // recording
    var recording = false
    var writer: AVAssetWriter?
    var writerInput: AVAssetWriterInput?
    var writerAdaptor: AVAssetWriterInputPixelBufferAdaptor?
    var recordURL: URL?
    var recordStart = Date()
    var lastRecordPTS = CMTime.zero
    // PiP
    var pipPreview: UIView!
    var pipLayer = AVSampleBufferDisplayLayer()
    var pipController: AVPictureInPictureController?
    var pipOn = false
    var pipStart = Date()
    // speech
    var speechEngine: AVAudioEngine?
    var speechRequest: SFSpeechAudioBufferRecognitionRequest?
    var speechTask: SFSpeechRecognitionTask?
    var speechText = ""
    var speechOn = false
    // lock
    var lockCover: UIView!
    var authenticating = false

    var profile: Profile { profiles[current] }
    override var canBecomeFirstResponder: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        return lockLandscape ? .landscape : .allButUpsideDown
    }

    func logMsg(_ s: String) {
        let f = DateFormatter(); f.dateFormat = "HH:mm:ss"
        appLog.append("[\(f.string(from: Date()))] \(s)")
        if appLog.count > 300 { appLog.removeFirst(appLog.count - 300) }
    }
    func buzz(_ style: UIImpactFeedbackGenerator.FeedbackStyle = .light) {
        if hapticsOn { UIImpactFeedbackGenerator(style: style).impactOccurred() }
    }
    func toast(_ s: String) { status.text = s; logMsg(s) }
    func onOff(_ b: Bool) -> String { b ? "✅ Bật" : "⬜ Tắt" }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        loadProfiles(); loadSettings()
        UIDevice.current.isBatteryMonitoringEnabled = true
        imageView.contentMode = .scaleAspectFit
        imageView.isUserInteractionEnabled = true
        imageView.frame = view.bounds
        imageView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(imageView)

        // thanh nut duoi (gon)
        bottomBar = UIStackView(); bottomBar.axis = .horizontal; bottomBar.spacing = 4
        bottomBar.distribution = .fillEqually; bottomBar.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(bottomBar)
        // hang 4 nut tuy chinh
        customBar = UIStackView(); customBar.axis = .horizontal; customBar.spacing = 4
        customBar.distribution = .fillEqually; customBar.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(customBar)
        NSLayoutConstraint.activate([
            bottomBar.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 6),
            bottomBar.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -6),
            bottomBar.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -6),
            bottomBar.heightAnchor.constraint(equalToConstant: 40),
            customBar.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 6),
            customBar.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -6),
            customBar.bottomAnchor.constraint(equalTo: bottomBar.topAnchor, constant: -4),
            customBar.heightAnchor.constraint(equalToConstant: 30)
        ])
        func mkBtn(_ title: String, _ sel: Selector) -> UIButton {
            let b = UIButton(type: .system)
            b.setTitle(title, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 12, weight: .semibold)
            b.titleLabel?.adjustsFontSizeToFitWidth = true
            b.titleLabel?.minimumScaleFactor = 0.6
            b.layer.cornerRadius = 8
            b.addTarget(self, action: sel, for: .touchUpInside)
            barButtons.append(b)
            return b
        }
        bottomBar.addArrangedSubview(mkBtn("🖥 Máy", #selector(showProfiles)))
        bottomBar.addArrangedSubview(mkBtn("⌨️ Phím", #selector(showKeyboard)))
        rightBtn = mkBtn("🖱 Phải", #selector(toggleRight)); bottomBar.addArrangedSubview(rightBtn)
        bottomBar.addArrangedSubview(mkBtn("⬆️", #selector(wheelUp)))
        bottomBar.addArrangedSubview(mkBtn("⬇️", #selector(wheelDown)))
        bottomBar.addArrangedSubview(mkBtn("🔍 Toàn", #selector(resetZoom)))
        qualityBtn = mkBtn("⚡ \(qualities[qualityIdx].label)", #selector(cycleQuality))
        bottomBar.addArrangedSubview(qualityBtn)
        gameBtn = mkBtn("🎮 Game", #selector(toggleGame)); bottomBar.addArrangedSubview(gameBtn)
        bottomBar.addArrangedSubview(mkBtn("☰ Thêm", #selector(showMore)))
        bottomBar.addArrangedSubview(mkBtn("↻", #selector(reconnect)))
        for i in 0..<4 {
            let b = UIButton(type: .system)
            b.tag = i
            b.titleLabel?.font = .systemFont(ofSize: 12, weight: .semibold)
            b.layer.cornerRadius = 8
            b.addTarget(self, action: #selector(customKeyTap(_:)), for: .touchUpInside)
            customButtons.append(b); barButtons.append(b)
            customBar.addArrangedSubview(b)
        }
        updateCustomButtons()

        status.textColor = .white; status.font = .systemFont(ofSize: 12)
        status.numberOfLines = 2
        status.backgroundColor = UIColor.black.withAlphaComponent(0.5)
        status.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(status)
        NSLayoutConstraint.activate([
            status.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 4),
            status.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 8),
            status.trailingAnchor.constraint(lessThanOrEqualTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -8)
        ])
        hiddenField.delegate = self
        hiddenField.autocorrectionType = .no; hiddenField.autocapitalizationType = .none
        hiddenField.frame = CGRect(x: -100, y: -100, width: 50, height: 30)
        view.addSubview(hiddenField)

        cursorDot.backgroundColor = .systemYellow
        cursorDot.layer.cornerRadius = 6
        cursorDot.layer.borderColor = UIColor.black.cgColor; cursorDot.layer.borderWidth = 1
        cursorDot.frame = CGRect(x: 0, y: 0, width: 12, height: 12)
        cursorDot.isUserInteractionEnabled = false; cursorDot.isHidden = true
        view.addSubview(cursorDot)

        buildGameOverlay()
        buildPiPPreview()
        buildLockCover()

        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(onPinch(_:)))
        for g in [pinch] as [UIGestureRecognizer] {
            g.cancelsTouchesInView = false; g.delaysTouchesBegan = false; g.delaysTouchesEnded = false
        }
        imageView.addGestureRecognizer(pinch)
        let dtap = UITapGestureRecognizer(target: self, action: #selector(onDoubleTap(_:)))
        dtap.numberOfTapsRequired = 2; imageView.addGestureRecognizer(dtap)
        let ttap = UITapGestureRecognizer(target: self, action: #selector(onTwoTap(_:)))
        ttap.numberOfTouchesRequired = 2; imageView.addGestureRecognizer(ttap)
        let threeTap = UITapGestureRecognizer(target: self, action: #selector(onThreeTap(_:)))
        threeTap.numberOfTouchesRequired = 3; imageView.addGestureRecognizer(threeTap)
        let threeSwipe = UISwipeGestureRecognizer(target: self, action: #selector(onThreeSwipeDown(_:)))
        threeSwipe.direction = .down; threeSwipe.numberOfTouchesRequired = 3
        imageView.addGestureRecognizer(threeSwipe)
        // chuot Bluetooth / trackpad: hover = di chuot (khong click)
        let hover = UIHoverGestureRecognizer(target: self, action: #selector(onHover(_:)))
        for g in imageView.gestureRecognizers ?? [] {
            g.cancelsTouchesInView = false; g.delaysTouchesBegan = false; g.delaysTouchesEnded = false
        }
        hover.cancelsTouchesInView = false; hover.delaysTouchesBegan = false; hover.delaysTouchesEnded = false
        imageView.addGestureRecognizer(hover)

        stream.onFrame = { [weak self] img in
            guard let self = self else { return }
            self.imageView.image = img; self.lastFrame = img; self.frameCount += 1
            if self.recording { self.appendRecordFrame(img) }
            if self.pipOn { self.feedPiP(img) }
        }
        stream.onStatus = { [weak self] s in
            guard let self = self else { return }
            self.status.text = s; self.logMsg(s)
            self.buzz(.heavy)
            if Date().timeIntervalSince(self.lastDisconnectNotify) > 60 {
                self.lastDisconnectNotify = Date()
                self.notify(title: "Solare Touch mất kết nối", body: s + " — đang tự nối lại")
            }
            self.scheduleReconnect()
        }
        fpsTimer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            self.lastFps = self.frameCount / 2; self.frameCount = 0
            var line = "\(self.profile.name) • \(self.lastFps) fps • zoom \(String(format: "%.1f", 1920 / self.crop.width))x"
            if self.pingMs >= 0 { line += " • ping \(self.pingMs)ms" }
            if self.mode != .normal { line += " • \(self.modeName())" }
            if self.recording { line += " • 🔴 REC" }
            self.status.text = self.statsText.isEmpty ? line : line + "\n" + self.statsText
            self.checkAutoQuality(); self.checkBattery()
        }
        statsTimer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in
            self?.fetchPing(); self?.fetchStats(quiet: true)
        }
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
        setupGamepad()
        NotificationCenter.default.addObserver(self, selector: #selector(appBackground),
                                               name: UIApplication.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(appActive),
                                               name: UIApplication.didBecomeActiveNotification, object: nil)
        applyTheme(); applyToolbar(); applyOverlay(); updateCursorDot()
        if bossAlertOn { startBossTimer() }
        logMsg("Mo app 2.2.0, may \(profile.name)")
        discoverTunnel { self.connect(); self.fetchPing(); self.fetchStats(quiet: true) }
        if faceIDOn { showLock(); DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.authenticate() } }
    }
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if !hiddenField.isFirstResponder { becomeFirstResponder() }
    }
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        if view.bounds.size != lastBoundsSize {
            lastBoundsSize = view.bounds.size
            layoutOverlay(); updateCursorDot()
        }
    }
    func modeName() -> String {
        switch mode {
        case .normal: return "Màn cảm ứng"; case .view: return "Chỉ xem"
        case .trackpad: return "Trackpad"; case .dragLock: return "Khóa kéo"
        }
    }

    // MARK: settings persistence
    func loadSettings() {
        let d = UserDefaults.standard
        qualityIdx = min(max(d.integer(forKey: "qualityIdx"), 0), qualities.count - 1)
        if d.object(forKey: "frameIdx") != nil { frameIdx = d.integer(forKey: "frameIdx") }
        // Khong khoi phuc mode Chi xem/Trackpad/Khoa keo qua lan mo app:
        // mode luu ben lam cham man hinh "chet" im lang (su co 31/12).
        mode = .normal
        func boolDef(_ k: String, _ def: Bool) -> Bool { d.object(forKey: k) == nil ? def : d.bool(forKey: k) }
        autoQuality = boolDef("autoQuality", true); hapticsOn = boolDef("hapticsOn", true)
        darkBar = boolDef("darkBar", true)
        lockLandscape = d.bool(forKey: "lockLandscape"); faceIDOn = d.bool(forKey: "faceIDOn")
        bossAlertOn = d.bool(forKey: "bossAlertOn"); dblClickMode = d.bool(forKey: "dblClickMode")
        gameOn = d.bool(forKey: "gameOn"); toolbarHidden = d.bool(forKey: "toolbarHidden")
        if let c = d.dictionary(forKey: "crop") as? [String: Double],
           let x = c["x"], let y = c["y"], let w = c["w"], let h = c["h"], w >= 100, h >= 100 {
            crop = CGRect(x: x, y: y, width: w, height: h)
        } else if frameIdx >= 0 && frameIdx <= 5 {
            crop = frameRect(frameIdx)
        }
        if let data = d.data(forKey: "customKeys"),
           let ck = try? JSONDecoder().decode([CustomKey].self, from: data), ck.count == 4 {
            customKeys = ck
        }
        if let data = d.data(forKey: "macro"),
           let arr = (try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]] {
            macroEvents = arr
        }
        cursorScreen = CGPoint(x: crop.midX, y: crop.midY)
    }
    func saveSettings() {
        let d = UserDefaults.standard
        d.set(qualityIdx, forKey: "qualityIdx"); d.set(frameIdx, forKey: "frameIdx")
        d.set(mode.rawValue, forKey: "mode")
        d.set(autoQuality, forKey: "autoQuality"); d.set(hapticsOn, forKey: "hapticsOn")
        d.set(darkBar, forKey: "darkBar"); d.set(lockLandscape, forKey: "lockLandscape")
        d.set(faceIDOn, forKey: "faceIDOn"); d.set(bossAlertOn, forKey: "bossAlertOn")
        d.set(dblClickMode, forKey: "dblClickMode"); d.set(gameOn, forKey: "gameOn")
        d.set(toolbarHidden, forKey: "toolbarHidden")
        d.set(["x": Double(crop.minX), "y": Double(crop.minY),
               "w": Double(crop.width), "h": Double(crop.height)], forKey: "crop")
        if let data = try? JSONEncoder().encode(customKeys) { d.set(data, forKey: "customKeys") }
    }
    func frameRect(_ i: Int) -> CGRect {
        // luoi MultiView 3 cot x 2 hang, moi khung 640x720 tren man 1920x1440
        return CGRect(x: Double(i % 3) * 640, y: Double(i / 3) * 720, width: 640, height: 720)
    }
    func applyTheme() {
        for b in barButtons {
            b.backgroundColor = darkBar ? UIColor.black.withAlphaComponent(0.55)
                                        : UIColor.white.withAlphaComponent(0.85)
            b.setTitleColor(darkBar ? .white : .black, for: .normal)
        }
        rightBtn.backgroundColor = rightMode ? UIColor.systemOrange.withAlphaComponent(0.85) : rightBtn.backgroundColor
        gameBtn.backgroundColor = gameOn ? UIColor.systemGreen.withAlphaComponent(0.8) : gameBtn.backgroundColor
    }
    func applyToolbar() {
        bottomBar.isHidden = toolbarHidden; customBar.isHidden = toolbarHidden
        status.isHidden = toolbarHidden
    }
    func updateCustomButtons() {
        for (i, b) in customButtons.enumerated() { b.setTitle(customKeys[i].name, for: .normal) }
    }

    // MARK: profiles
    func loadProfiles() {
        if let d = UserDefaults.standard.data(forKey: "profiles"),
           let p = try? JSONDecoder().decode([Profile].self, from: d), !p.isEmpty {
            profiles = p
        } else {
            profiles = [Profile(name: "Solare", host: "varied-moreover-troops-glen.trycloudflare.com", port: 443, token: "gmn8h824", scheme: "https")]
        }
        current = min(max(UserDefaults.standard.integer(forKey: "current"), 0), profiles.count - 1)
        // lich su may: may noi gan nhat len dau danh sach
        if current != 0 {
            let p = profiles.remove(at: current); profiles.insert(p, at: 0); current = 0
        }
    }
    func saveProfiles() {
        if let d = try? JSONEncoder().encode(profiles) {
            UserDefaults.standard.set(d, forKey: "profiles")
        }
        UserDefaults.standard.set(current, forKey: "current")
    }
    func selectProfile(_ i: Int) {
        let p = profiles.remove(at: i); profiles.insert(p, at: 0); current = 0
        saveProfiles(); resetZoom(); connect(); fetchStats(quiet: true)
        logMsg("Chuyen may \(p.name)")
    }
    @objc func showProfiles() {
        var items: [MenuItem] = []
        for (i, p) in profiles.enumerated() {
            items.append(MenuItem(title: "\(i == current ? "● " : "")\(p.name) — \(p.host):\(p.port)") { self.selectProfile(i) })
        }
        items.append(MenuItem(title: "➕ Thêm máy mới") { self.editProfile(nil) })
        items.append(MenuItem(title: "✏️ Sửa máy hiện tại") { self.editProfile(self.current) })
        if profiles.count > 1 {
            items.append(MenuItem(title: "🗑 Xoá máy hiện tại", style: .destructive) {
                self.profiles.remove(at: self.current); self.current = 0
                self.saveProfiles(); self.connect()
            })
        }
        sheet("Máy PC / VPS (máy dùng gần nhất ở đầu)", items)
    }
    func editProfile(_ idx: Int?) {
        let p = idx != nil ? profiles[idx!] : Profile(name: "", host: "", port: 6081, token: "")
        let a = UIAlertController(title: idx == nil ? "Thêm máy" : "Sửa máy",
                                  message: "Máy Linux/VPS chạy Solare Touch server, cùng mạng Tailscale", preferredStyle: .alert)
        a.addTextField { $0.placeholder = "Tên máy"; $0.text = p.name }
        a.addTextField { $0.placeholder = "IP Tailscale (100.x.x.x)"; $0.text = p.host; $0.keyboardType = .decimalPad }
        a.addTextField { $0.placeholder = "Cổng"; $0.text = String(p.port); $0.keyboardType = .numberPad }
        a.addTextField { $0.placeholder = "Mật khẩu"; $0.text = p.token }
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel))
        a.addAction(UIAlertAction(title: "Lưu & nối", style: .default) { _ in
            let np = Profile(name: a.textFields?[0].text?.isEmpty == false ? a.textFields![0].text! : "Máy",
                             host: a.textFields?[1].text ?? "",
                             port: Int(a.textFields?[2].text ?? "6081") ?? 6081,
                             token: a.textFields?[3].text ?? "")
            if let idx = idx { self.profiles[idx] = np; self.selectProfile(idx) }
            else { self.profiles.append(np); self.selectProfile(self.profiles.count - 1) }
        })
        present(a, animated: true)
    }

    // MARK: generic sheet / alert helpers
    func sheet(_ title: String, _ items: [MenuItem]) {
        let s = UIAlertController(title: title, message: nil, preferredStyle: .actionSheet)
        for it in items {
            s.addAction(UIAlertAction(title: it.title, style: it.style) { _ in it.action() })
        }
        s.addAction(UIAlertAction(title: "Đóng", style: .cancel))
        s.popoverPresentationController?.sourceView = view
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(s, animated: true)
    }
    func alert(_ title: String, _ msg: String) {
        let a = UIAlertController(title: title, message: msg, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default))
        present(a, animated: true)
    }
    func showText(_ title: String, _ text: String) {
        let vc = TextVC(); vc.titleText = title; vc.text = text
        vc.modalPresentationStyle = .fullScreen
        present(vc, animated: true)
    }
    func shareItems(_ items: [Any]) {
        let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
        vc.popoverPresentationController?.sourceView = view
        vc.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(vc, animated: true)
    }
    func notify(title: String, body: String) {
        let c = UNMutableNotificationContent(); c.title = title; c.body = body; c.sound = .default
        let req = UNNotificationRequest(identifier: UUID().uuidString, content: c,
                                        trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false))
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
    }

    // MARK: connection
    func connect() {
        let q = qualities[qualityIdx]
        let s = "\(profile.base)/stream?x=\(Int(crop.minX))&y=\(Int(crop.minY))&w=\(Int(crop.width))&h=\(Int(crop.height))&out=\(q.out)&fps=\(q.fps)&q=\(q.q)"
        guard let url = URL(string: s) else { return }
        status.text = "Đang nối \(profile.name)…"
        stream.start(url: url, token: profile.token)
        saveSettings()
    }
    // Tu noi khong can Tailscale: doc URL tunnel moi nhat may chu da dang,
    // cap nhat profile Solare (HTTPS 443) roi moi ket noi.
    func discoverTunnel(done: @escaping () -> Void) {
        if Date().timeIntervalSince(lastDiscovery) < 45 { done(); return }
        lastDiscovery = Date()
        guard let url = URL(string: "https://ntfy.sh/\(TUNNEL_TOPIC)/json?poll=1&since=12h") else { done(); return }
        var req = URLRequest(url: url); req.timeoutInterval = 8
        URLSession.shared.dataTask(with: req) { data, _, _ in
            var host: String?
            if let data = data, let text = String(data: data, encoding: .utf8) {
                for line in text.split(separator: "\n").reversed() {
                    if let d = line.data(using: .utf8),
                       let obj = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any],
                       let msg = obj["message"] as? String,
                       let u = URL(string: msg.trimmingCharacters(in: .whitespacesAndNewlines)),
                       let h = u.host, h.hasSuffix(".trycloudflare.com") {
                        host = h; break
                    }
                }
            }
            DispatchQueue.main.async {
                if let host = host {
                    if let i = self.profiles.firstIndex(where: { $0.name == "Solare" }) {
                        if self.profiles[i].host != host || self.profiles[i].port != 443 {
                            self.profiles[i].host = host; self.profiles[i].port = 443
                            self.profiles[i].scheme = "https"
                            if i != 0 { let p = self.profiles.remove(at: i); self.profiles.insert(p, at: 0) }
                            self.current = 0; self.saveProfiles()
                            self.logMsg("Tu noi tunnel \(host)")
                        }
                    } else {
                        self.profiles.insert(Profile(name: "Solare", host: host, port: 443,
                                                     token: "gmn8h824", scheme: "https"), at: 0)
                        self.current = 0; self.saveProfiles()
                    }
                }
                done()
            }
        }.resume()
    }
    func scheduleReconnect() {
        reconnectWork?.cancel()
        let w = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            self.discoverTunnel { self.connect() }
        }
        reconnectWork = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 2, execute: w)
    }
    @objc func reconnect() { buzz(); connect(); fetchPing(); fetchStats(quiet: true) }
    @objc func resetZoom() {
        frameIdx = -1
        crop = CGRect(x: 0, y: 0, width: SW, height: SH)
        cursorScreen = CGPoint(x: SW / 2, y: SH / 2); updateCursorDot()
        connect()
    }
    func setFrame(_ i: Int) {
        frameIdx = i
        crop = i >= 0 ? frameRect(i) : CGRect(x: 0, y: 0, width: SW, height: SH)
        cursorScreen = CGPoint(x: crop.midX, y: crop.midY); updateCursorDot()
        toast(i >= 0 ? "Khung \(i + 1)" : "Lưới 6 / toàn màn hình")
        connect()
    }
    @objc func cycleQuality() {
        qualityIdx = (qualityIdx + 1) % qualities.count
        qualityBtn.setTitle("⚡ \(qualities[qualityIdx].label)", for: .normal)
        connect()
    }
    func setQuality(_ i: Int, reason: String) {
        guard i != qualityIdx, i >= 0, i < qualities.count else { return }
        qualityIdx = i; lastQualityDrop = Date()
        qualityBtn.setTitle("⚡ \(qualities[qualityIdx].label)", for: .normal)
        logMsg("Chat luong -> \(qualities[i].label) (\(reason))")
        connect()
    }
    @objc func toggleRight() {
        rightMode.toggle(); if rightMode { middleMode = false }
        applyTheme(); toast(rightMode ? "Chạm = chuột phải" : "Chạm = chuột trái")
    }
    @objc func wheelUp() { send(["type": "wheel", "x": crop.midX, "y": crop.midY, "delta": 3]) }
    @objc func wheelDown() { send(["type": "wheel", "x": crop.midX, "y": crop.midY, "delta": -3]) }
    func activeButton() -> Int { middleMode ? 2 : (rightMode ? 3 : 1) }

    // MARK: HTTP API (X-Token)
    func api(_ path: String, method: String = "GET", json: [String: Any]? = nil, raw: Data? = nil,
             prof: Profile? = nil, timeout: TimeInterval = 8, done: ((Data?, Int) -> Void)? = nil) {
        let p = prof ?? profile
        guard let url = URL(string: "\(p.base)\(path)") else { done?(nil, 0); return }
        var req = URLRequest(url: url)
        req.httpMethod = method; req.timeoutInterval = timeout
        req.setValue(p.token, forHTTPHeaderField: "X-Token")
        if let json = json {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try? JSONSerialization.data(withJSONObject: json)
        } else if let raw = raw {
            req.setValue("application/octet-stream", forHTTPHeaderField: "Content-Type")
            req.httpBody = raw
        }
        URLSession.shared.dataTask(with: req) { data, resp, _ in
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            DispatchQueue.main.async { done?(data, code) }
        }.resume()
    }
    func parseJSON(_ data: Data?) -> Any? {
        guard let data = data else { return nil }
        return try? JSONSerialization.jsonObject(with: data)
    }
    func textFromResponse(_ data: Data?) -> String {
        guard let data = data else { return "" }
        if let obj = parseJSON(data) as? [String: Any] {
            for k in ["text", "log", "content", "result", "message"] {
                if let v = obj[k] as? String { return v }
            }
            if let lines = obj["lines"] as? [String] { return lines.joined(separator: "\n") }
            if let d = try? JSONSerialization.data(withJSONObject: obj, options: [.prettyPrinted]),
               let s = String(data: d, encoding: .utf8) { return s }
        }
        return String(data: data, encoding: .utf8) ?? ""
    }

    // MARK: input sending (throttle move 30ms, macro record, view-only block)
    func send(_ ev: [String: Any]) {
        if mode == .view { return }
        if ["move", "touchmove"].contains(ev["type"] as? String ?? "") {
            pendingMove = ev
            if moveTimer == nil {
                moveTimer = Timer.scheduledTimer(withTimeInterval: 0.03, repeats: false) { [weak self] _ in
                    self?.moveTimer = nil; self?.flushMove()
                }
            }
            return
        }
        flushMove()
        rawSend(ev, to: profile)
    }
    func flushMove() {
        if let ev = pendingMove { pendingMove = nil; rawSend(ev, to: profile) }
    }
    func rawSend(_ ev: [String: Any], to p: Profile) {
        if macroRecording, p.host == profile.host, (ev["type"] as? String) != "macro" {
            let now = Date()
            let delay = Int(now.timeIntervalSince(lastMacroTime) * 1000)
            lastMacroTime = now
            macroEvents.append(["delayMs": max(0, delay), "event": ev])
        }
        // Gui tuan tu dung thu tu cham (down -> move -> up), cho may chu
        // tra loi moi gui tiep; loi thi bao ngay thay vi im lang.
        inputQueue.async { [weak self] in
            guard let self = self, let url = URL(string: "\(p.base)/input") else { return }
            var req = URLRequest(url: url)
            req.httpMethod = "POST"; req.timeoutInterval = 4
            req.setValue(p.token, forHTTPHeaderField: "X-Token")
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try? JSONSerialization.data(withJSONObject: ev)
            let sem = DispatchSemaphore(value: 0)
            var code = 0
            URLSession.shared.dataTask(with: req) { _, resp, _ in
                code = (resp as? HTTPURLResponse)?.statusCode ?? 0
                sem.signal()
            }.resume()
            _ = sem.wait(timeout: .now() + 4.5)
            if code != 200 {
                DispatchQueue.main.async {
                    if Date().timeIntervalSince(self.lastInputFailToast) > 8 {
                        self.lastInputFailToast = Date()
                        self.toast("Chạm chưa tới máy (mã \(code)) — đang tự nối lại…")
                        self.buzz(.heavy); self.scheduleReconnect()
                    }
                }
            }
        }
    }
    func sendToAll(_ ev: [String: Any]) {
        if mode == .view { toast("Đang Chỉ xem — tắt để phát lệnh"); return }
        for p in profiles { rawSend(ev, to: p) }
        toast("Đã phát lệnh tới \(profiles.count) máy"); buzz(.medium)
    }
    func keyDown(_ k: String) { send(["type": "keydown", "key": k]) }
    func keyUp(_ k: String) { send(["type": "keyup", "key": k]) }
    func tapKey(_ k: String) {
        if k.contains("+") {
            send(["type": "combo", "keys": k.split(separator: "+").map { String($0) }])
        } else {
            send(["type": "key", "key": k])
        }
    }
    func combo(_ keys: [String]) { send(["type": "combo", "keys": keys]) }
    @objc func customKeyTap(_ b: UIButton) {
        buzz(); tapKey(customKeys[b.tag].key)
    }

    // MARK: coordinate mapping
    func displayRect() -> CGRect {
        let b = imageView.bounds
        let scale = min(b.width / crop.width, b.height / crop.height)
        let w = crop.width * scale, h = crop.height * scale
        return CGRect(x: (b.width - w) / 2, y: (b.height - h) / 2, width: w, height: h)
    }
    func toScreen(_ p: CGPoint) -> CGPoint {
        let r = displayRect()
        let fx = (p.x - r.minX) / r.width, fy = (p.y - r.minY) / r.height
        return CGPoint(x: crop.minX + fx * crop.width, y: crop.minY + fy * crop.height)
    }
    func toView(_ s: CGPoint) -> CGPoint {
        let r = displayRect()
        return CGPoint(x: r.minX + (s.x - crop.minX) / crop.width * r.width,
                       y: r.minY + (s.y - crop.minY) / crop.height * r.height)
    }
    func updateCursorDot() {
        cursorDot.isHidden = mode != .trackpad || toolbarHidden
        let p = toView(cursorScreen)
        cursorDot.center = p
        view.bringSubviewToFront(cursorDot)
    }

    // MARK: Linux touchscreen (direct absolute touch)
    func showTouchRipple(at point: CGPoint) {
        let ripple = UIView(frame: CGRect(x: point.x - 22, y: point.y - 22, width: 44, height: 44))
        ripple.layer.cornerRadius = 22
        ripple.layer.borderWidth = 2
        ripple.layer.borderColor = UIColor.systemCyan.withAlphaComponent(0.95).cgColor
        ripple.backgroundColor = UIColor.systemCyan.withAlphaComponent(0.18)
        ripple.isUserInteractionEnabled = false
        view.addSubview(ripple)
        UIView.animate(withDuration: 0.38, animations: {
            ripple.transform = CGAffineTransform(scaleX: 1.55, y: 1.55)
            ripple.alpha = 0
        }) { _ in ripple.removeFromSuperview() }
    }
    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let all = event?.allTouches, let t = touches.first else { return }
        if all.count == 2 {
            if mouseDown { send(["type": "up", "x": toScreen(touchStart).x, "y": toScreen(touchStart).y, "button": 1]); mouseDown = false }
            longPressTimer?.invalidate()
            let pts = all.map { $0.location(in: imageView) }
            twoFingerStart = CGPoint(x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2)
            lastTwoY = twoFingerStart.y; twoFingerMoved = false
            return
        }
        if all.count > 2 { return }
        touchStart = t.location(in: imageView)
        lastTouchPoint = touchStart
        touchStartTime = Date(); longFired = false
        let s = toScreen(touchStart)
        if t.type == .pencil {
            // Apple Pencil: di chuot chinh xac, khong click khi keo nhe (chi an manh moi click)
            pencilDown = false
            send(["type": "move", "x": s.x, "y": s.y])
            return
        }
        if mode == .view {
            toast("Đang Chỉ xem — vào ☰ Thêm > Màn cảm ứng để chạm điều khiển"); buzz(.medium); return
        }
        if mode == .trackpad { trackpadMoved = false; return }
        if mode == .dragLock {
            if dragLocked {
                send(["type": "up", "x": s.x, "y": s.y, "button": activeButton()])
                dragLocked = false; toast("Đã thả chuột")
            } else {
                send(["type": "down", "x": s.x, "y": s.y, "button": activeButton()])
                dragLocked = true; toast("Đang giữ chuột — chạm nữa để thả")
            }
            buzz(); return
        }
        showTouchRipple(at: touchStart)
        send(["type": "touchdown", "x": s.x, "y": s.y, "button": activeButton()])
        mouseDown = true
        longPressTimer?.invalidate()
        if activeButton() == 1 {
            longPressTimer = Timer.scheduledTimer(withTimeInterval: 0.55, repeats: false) { [weak self] _ in
                guard let self = self, self.mouseDown else { return }
                let s = self.toScreen(self.touchStart)
                self.send(["type": "touchup", "x": s.x, "y": s.y, "button": 1])
                self.send(["type": "touchtap", "x": s.x, "y": s.y, "button": 3])
                self.mouseDown = false; self.longFired = true
                self.buzz(.medium)
            }
        }
    }
    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let all = event?.allTouches else { return }
        if all.count == 2 {
            let pts = all.map { $0.location(in: imageView) }
            let mid = CGPoint(x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2)
            if hypot(mid.x - twoFingerStart.x, mid.y - twoFingerStart.y) > 12 { twoFingerMoved = true }
            if crop.width < SW {
                let r = displayRect()
                let dx = (mid.x - twoFingerStart.x) / r.width * crop.width
                let dy = (mid.y - twoFingerStart.y) / r.height * crop.height
                var c = crop
                c.origin.x = max(0, min(SW - c.width, c.origin.x - dx))
                c.origin.y = max(0, min(SH - c.height, c.origin.y - dy))
                if abs(dx) > 30 || abs(dy) > 30 { crop = c; frameIdx = -2; twoFingerStart = mid; connect() }
            } else if mode != .view {
                let dy = mid.y - lastTwoY
                if abs(dy) > 24 {
                    let s = toScreen(mid)
                    send(["type": "wheel", "x": s.x, "y": s.y, "delta": dy > 0 ? -2 : 2])
                    lastTwoY = mid.y
                }
            }
            return
        }
        guard let t = touches.first else { return }
        let p = t.location(in: imageView)
        if t.type == .pencil {
            let s = toScreen(p)
            send(["type": "move", "x": s.x, "y": s.y])
            if t.maximumPossibleForce > 0, t.force / t.maximumPossibleForce > 0.65, !pencilDown {
                send(["type": "down", "x": s.x, "y": s.y, "button": 1]); pencilDown = true; buzz()
            }
            return
        }
        if mode == .trackpad {
            let r = displayRect()
            let scale = crop.width / max(r.width, 1) * 1.6
            cursorScreen.x = max(0, min(SW, cursorScreen.x + (p.x - lastTouchPoint.x) * scale))
            cursorScreen.y = max(0, min(SH, cursorScreen.y + (p.y - lastTouchPoint.y) * scale))
            if hypot(p.x - touchStart.x, p.y - touchStart.y) > 10 { trackpadMoved = true }
            lastTouchPoint = p
            send(["type": "move", "x": cursorScreen.x, "y": cursorScreen.y])
            updateCursorDot()
            return
        }
        if mode == .dragLock {
            if dragLocked { let s = toScreen(p); send(["type": "move", "x": s.x, "y": s.y]) }
            return
        }
        guard mouseDown else { return }
        if hypot(p.x - touchStart.x, p.y - touchStart.y) > 8 { longPressTimer?.invalidate() }
        let s = toScreen(p)
        send(["type": "touchmove", "x": s.x, "y": s.y])
    }
    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
        longPressTimer?.invalidate()
        guard let t = touches.first else { return }
        let s = toScreen(t.location(in: imageView))
        if t.type == .pencil {
            if pencilDown { send(["type": "up", "x": s.x, "y": s.y, "button": 1]); pencilDown = false }
            return
        }
        if mode == .trackpad {
            if !trackpadMoved, Date().timeIntervalSince(touchStartTime) < 0.4 {
                send(["type": "click", "x": cursorScreen.x, "y": cursorScreen.y, "button": activeButton()])
                buzz()
            }
            return
        }
        if mode == .dragLock || mode == .view { return }
        guard mouseDown else { return }
        send(["type": "touchup", "x": s.x, "y": s.y, "button": activeButton()])
        mouseDown = false
    }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
        touchesEnded(touches, with: event)
    }
    @objc func onHover(_ g: UIHoverGestureRecognizer) {
        // chuot Bluetooth / trackpad roi: hover di chuyen con tro, click den qua touch .indirectPointer
        if mode == .view { return }
        let s = toScreen(g.location(in: imageView))
        if mode == .trackpad { cursorScreen = s; updateCursorDot() }
        send(["type": "move", "x": s.x, "y": s.y])
    }
    @objc func onPinch(_ g: UIPinchGestureRecognizer) {
        if g.state == .began {
            pinchStartCrop = crop
            pinchCenter = toScreen(g.location(in: imageView))
            if mouseDown { send(["type": "up", "x": pinchCenter.x, "y": pinchCenter.y, "button": 1]); mouseDown = false }
        } else if g.state == .ended || g.state == .cancelled {
            var w = pinchStartCrop.width / g.scale
            w = max(480, min(SW, w))
            let h = w * 0.75
            var x = pinchCenter.x - w / 2, y = pinchCenter.y - h / 2
            x = max(0, min(SW - w, x)); y = max(0, min(SH - h, y))
            crop = CGRect(x: x, y: y, width: w, height: h)
            frameIdx = (w >= SW) ? -1 : -2
            connect()
        }
    }
    @objc func onDoubleTap(_ g: UITapGestureRecognizer) {
        if dblClickMode {
            let s = toScreen(g.location(in: imageView))
            send(["type": "dblclick", "x": s.x, "y": s.y, "button": 1]); buzz(); return
        }
        if crop.width < SW { resetZoom(); return }
        let c = toScreen(g.location(in: imageView))
        let w = 960.0, h = 720.0
        crop = CGRect(x: max(0, min(SW - w, c.x - w / 2)), y: max(0, min(SH - h, c.y - h / 2)), width: w, height: h)
        frameIdx = -2
        connect()
    }
    @objc func onTwoTap(_ g: UITapGestureRecognizer) {
        if mode == .trackpad {
            send(["type": "click", "x": cursorScreen.x, "y": cursorScreen.y, "button": 3])
        } else {
            let s = toScreen(g.location(in: imageView))
            send(["type": "click", "x": s.x, "y": s.y, "button": 3])
        }
        buzz()
    }
    @objc func onThreeTap(_ g: UITapGestureRecognizer) {
        toolbarHidden.toggle(); applyToolbar(); updateCursorDot(); saveSettings(); buzz()
    }
    @objc func onThreeSwipeDown(_ g: UISwipeGestureRecognizer) {
        buzz(.medium); screenshot(save: true)
    }

    // MARK: keyboard (ao + cung)
    @objc func showKeyboard() {
        var items: [MenuItem] = [MenuItem(title: "⌨️ Gõ chữ") {
            self.hiddenField.text = " "; self.hiddenField.becomeFirstResponder()
        }, MenuItem(title: "Đóng bàn phím") {
            self.hiddenField.resignFirstResponder(); self.becomeFirstResponder()
        }]
        for (title, key) in [("Enter", "Return"), ("Esc", "Escape"), ("Tab", "Tab"),
                             ("⬅", "Left"), ("➡", "Right"), ("⬆", "Up"), ("⬇", "Down"),
                             ("Space", "space"), ("F5", "F5")] {
            items.append(MenuItem(title: title) { self.tapKey(key) })
        }
        sheet("Bàn phím", items)
    }
    func textField(_ textField: UITextField, shouldChangeCharactersIn range: NSRange, replacementString string: String) -> Bool {
        if string.isEmpty { tapKey("BackSpace") }
        else if string == "\n" { tapKey("Return") }
        else { send(["type": "text", "text": string]) }
        return false
    }
    // ban phim Bluetooth/USB: pressesBegan -> keysym (khi khong dang go o an)
    override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
        if hiddenField.isFirstResponder { super.pressesBegan(presses, with: event); return }
        var handled = false
        for press in presses {
            guard let key = press.key else { continue }
            if let sym = keysym(for: key.keyCode) {
                handled = true
                let mods = key.modifierFlags
                if mods.contains(.control) { combo(["ctrl", sym]) }
                else if mods.contains(.alternate) { combo(["alt", sym]) }
                else if mods.contains(.command) { combo(["ctrl", sym]) }
                else { tapKey(sym) }
            }
        }
        if !handled { super.pressesBegan(presses, with: event) }
    }
    func keysym(for code: UIKeyboardHIDUsage) -> String? {
        let raw = code.rawValue
        if raw >= 4 && raw <= 29 { // A...Z
            let letters = Array("abcdefghijklmnopqrstuvwxyz")
            return String(letters[raw - 4])
        }
        if raw >= 30 && raw <= 38 { return String(raw - 29) } // 1...9
        if raw == 39 { return "0" }
        let map: [UIKeyboardHIDUsage: String] = [
            .keyboardReturnOrEnter: "Return", .keyboardEscape: "Escape",
            .keyboardDeleteOrBackspace: "BackSpace", .keyboardTab: "Tab",
            .keyboardSpacebar: "space", .keyboardHyphen: "minus",
            .keyboardEqualSign: "equal", .keyboardOpenBracket: "bracketleft",
            .keyboardCloseBracket: "bracketright", .keyboardBackslash: "backslash",
            .keyboardSemicolon: "semicolon", .keyboardQuote: "apostrophe",
            .keyboardGraveAccentAndTilde: "grave", .keyboardComma: "comma",
            .keyboardPeriod: "period", .keyboardSlash: "slash",
            .keyboardCapsLock: "Caps_Lock", .keyboardRightArrow: "Right",
            .keyboardLeftArrow: "Left", .keyboardDownArrow: "Down", .keyboardUpArrow: "Up",
            .keyboardF1: "F1", .keyboardF2: "F2", .keyboardF3: "F3", .keyboardF4: "F4",
            .keyboardF5: "F5", .keyboardF6: "F6", .keyboardF7: "F7", .keyboardF8: "F8",
            .keyboardF9: "F9", .keyboardF10: "F10", .keyboardF11: "F11", .keyboardF12: "F12"
        ]
        return map[code]
    }

    // MARK: menu Them
    @objc func showMore() {
        sheet("☰ Thêm — Solare Touch 2.2.0", [
            MenuItem(title: "🖼 Khung hình (1–6 / lưới / toàn màn)") { self.menuFrames() },
            MenuItem(title: "👆 Màn cảm ứng Linux (chạm/kéo/vuốt/chụm)") { self.menuModes() },
            MenuItem(title: gameOn ? "🎮 Tắt overlay game" : "🎮 Bật overlay game") { self.toggleGame() },
            MenuItem(title: "📋 Clipboard & phím tắt") { self.menuClipboard() },
            MenuItem(title: "⏺ Macro & hẹn giờ & phát tất cả máy") { self.menuMacro() },
            MenuItem(title: "📷 Ảnh / ghi hình / PiP") { self.menuMedia() },
            MenuItem(title: "🤖 AI nhận diện nút & giọng nói & cảnh báo boss") { self.menuAI() },
            MenuItem(title: "📁 File (tải lên / danh sách)") { self.menuFiles() },
            MenuItem(title: "📊 Giám sát & máy chủ") { self.menuMonitor() },
            MenuItem(title: "⚙️ Cài đặt") { self.menuSettings() },
            MenuItem(title: "💬 Chat Hermes trên máy (trong app)") { self.openHermes() },
            MenuItem(title: "🐞 Báo lỗi (chia sẻ nhật ký)") { self.reportBug() },
            MenuItem(title: "📜 Nhật ký") { self.viewLog() }
        ])
    }
    func menuFrames() {
        var items: [MenuItem] = [MenuItem(title: (frameIdx == -1 ? "● " : "") + "Lưới 6 (toàn màn 1920×1440)") { self.setFrame(-1) }]
        for i in 0..<6 {
            items.append(MenuItem(title: (frameIdx == i ? "● " : "") + "Khung \(i + 1)") { self.setFrame(i) })
        }
        items.append(MenuItem(title: "⛶ Toàn màn hình (ẩn thanh nút)") {
            self.setFrame(-1); self.toolbarHidden = true; self.applyToolbar(); self.saveSettings()
            self.toast("3 ngón chạm để hiện lại thanh nút")
        })
        items.append(MenuItem(title: "🔍 Bỏ zoom") { self.resetZoom() })
        sheet("Khung hình — nhớ khung khi mở lại", items)
    }
    func menuModes() {
        func item(_ m: Mode, _ t: String) -> MenuItem {
            MenuItem(title: (mode == m ? "● " : "") + t) {
                self.mode = m; self.dragLocked = false; self.updateCursorDot(); self.saveSettings()
                self.toast("Chế độ: \(self.modeName())")
            }
        }
        sheet("Màn cảm ứng Linux", [
            item(.normal, "👆 Màn cảm ứng trực tiếp (chạm đâu tới đó, kéo/vuốt)"),
            item(.view, "👁 Chỉ xem (chặn mọi input)"),
            item(.trackpad, "Trackpad (kéo di chuột, chạm = click)"),
            item(.dragLock, "🔒 Khóa kéo (chạm bật/tắt giữ chuột)"),
            MenuItem(title: (middleMode ? "● " : "") + "Chuột giữa (chạm = nút giữa)") {
                self.middleMode.toggle(); if self.middleMode { self.rightMode = false }
                self.applyTheme(); self.toast(self.middleMode ? "Chạm = chuột giữa" : "Chạm = chuột trái")
            },
            MenuItem(title: "Click đúp tại giữa khung") {
                self.send(["type": "dblclick", "x": self.crop.midX, "y": self.crop.midY, "button": 1])
            },
            MenuItem(title: "Chạm đúp = \(dblClickMode ? "click đúp" : "zoom") (chạm để đổi)") {
                self.dblClickMode.toggle(); self.saveSettings()
                self.toast(self.dblClickMode ? "Chạm đúp = click đúp" : "Chạm đúp = zoom")
            }
        ])
    }
    func menuClipboard() {
        sheet("Clipboard & phím tắt", [
            MenuItem(title: "📤 Gửi clipboard điện thoại → máy (và gõ luôn)") { self.clipboardToMachine() },
            MenuItem(title: "📥 Nhận clipboard máy → điện thoại") { self.clipboardFromMachine() },
            MenuItem(title: "Ctrl+C") { self.combo(["ctrl", "c"]) },
            MenuItem(title: "Ctrl+V") { self.combo(["ctrl", "v"]) },
            MenuItem(title: "Ctrl+X") { self.combo(["ctrl", "x"]) },
            MenuItem(title: "Alt+Tab") { self.combo(["alt", "Tab"]) },
            MenuItem(title: "Ctrl+Alt+T (mở terminal)") { self.combo(["ctrl", "alt", "t"]) }
        ])
    }
    func clipboardToMachine() {
        if mode == .view { toast("Đang Chỉ xem — tắt để gửi clipboard"); return }
        let text = UIPasteboard.general.string ?? ""
        if text.isEmpty { alert("Clipboard trống", "Điện thoại chưa có chữ nào trong clipboard."); return }
        api("/clipboard", method: "POST", json: ["text": text, "type": true]) { _, code in
            self.toast(code == 200 ? "Đã gửi clipboard (\(text.count) ký tự)" : "Gửi clipboard lỗi HTTP \(code)")
        }
    }
    func clipboardFromMachine() {
        api("/clipboard") { data, code in
            let text = self.textFromResponse(data)
            if code == 200, !text.isEmpty {
                UIPasteboard.general.string = text
                self.alert("Đã nhận clipboard máy", String(text.prefix(500)))
            } else {
                self.toast("Nhận clipboard lỗi HTTP \(code)")
            }
        }
    }
    func menuMacro() {
        sheet("Macro & hẹn giờ", [
            MenuItem(title: macroRecording ? "⏹ Dừng ghi macro (\(macroEvents.count) sự kiện)" : "⏺ Ghi macro (ghi mọi chạm/phím)") {
                if self.macroRecording { self.stopMacroRecord() } else { self.startMacroRecord() }
            },
            MenuItem(title: "▶️ Phát macro (\(macroEvents.count) sự kiện)") { self.playMacro() },
            MenuItem(title: "🗑 Xoá macro", style: .destructive) {
                self.macroEvents = []; UserDefaults.standard.removeObject(forKey: "macro")
                self.toast("Đã xoá macro")
            },
            MenuItem(title: "⏰ Tự bấm theo lịch (hẹn giờ)") { self.menuSchedule() },
            MenuItem(title: "📡 Phát lệnh tới TẤT CẢ máy đã lưu") { self.menuBroadcast() }
        ])
    }
    func startMacroRecord() {
        macroEvents = []; macroRecording = true; lastMacroTime = Date()
        toast("Đang ghi macro — chạm/bấm phím, xong vào ☰ dừng ghi"); buzz(.medium)
    }
    func stopMacroRecord() {
        macroRecording = false
        if let d = try? JSONSerialization.data(withJSONObject: macroEvents) {
            UserDefaults.standard.set(d, forKey: "macro")
        }
        toast("Đã lưu macro \(macroEvents.count) sự kiện"); buzz(.medium)
    }
    func playMacro() {
        if macroEvents.isEmpty { alert("Chưa có macro", "Ghi macro trước đã."); return }
        send(["type": "macro", "events": macroEvents])
        toast("Đang phát macro \(macroEvents.count) sự kiện"); buzz()
    }
    func pickAction(_ title: String, _ done: @escaping ([String: Any], String) -> Void) {
        sheet(title, [
            MenuItem(title: "Phím Space") { done(["type": "key", "key": "space"], "Space") },
            MenuItem(title: "Phím Enter") { done(["type": "key", "key": "Return"], "Enter") },
            MenuItem(title: "Phím H (skill)") { done(["type": "key", "key": "h"], "H") },
            MenuItem(title: "Click giữa khung hiện tại") {
                done(["type": "click", "x": self.crop.midX, "y": self.crop.midY, "button": 1], "click giữa khung")
            },
            MenuItem(title: "Nút tùy chỉnh 1 (\(customKeys[0].name))") {
                done(["type": "key", "key": self.customKeys[0].key], self.customKeys[0].name)
            }
        ])
    }
    func menuSchedule() {
        var items: [MenuItem] = []
        for mins in [1, 5, 15, 60] {
            items.append(MenuItem(title: "Sau \(mins) phút…") {
                self.pickAction("Sau \(mins) phút máy tự bấm gì?") { ev, name in
                    if self.mode == .view { self.toast("Đang Chỉ xem — tắt để hẹn giờ"); return }
                    self.api("/schedule", method: "POST", json: ["delaySec": mins * 60, "event": ev]) { _, code in
                        self.toast(code == 200 ? "Đã hẹn: \(mins) phút nữa bấm \(name)" : "Hẹn giờ lỗi HTTP \(code)")
                    }
                }
            })
        }
        sheet("Tự bấm theo lịch (máy chủ giữ lịch)", items)
    }
    func menuBroadcast() {
        pickAction("Phát gì tới \(profiles.count) máy?") { ev, name in
            self.sendToAll(ev); self.logMsg("Phat \(name) toi tat ca may")
        }
    }
    func menuMedia() {
        sheet("Ảnh / ghi hình / PiP", [
            MenuItem(title: "📸 Chụp màn hình lưu Photos") { self.screenshot(save: true) },
            MenuItem(title: "↗️ Chia sẻ khung hình hiện tại") { self.screenshot(save: false) },
            MenuItem(title: recording ? "⏹ Dừng ghi màn hình" : "🔴 Ghi màn hình MP4 (720p)") {
                if self.recording { self.stopRecording() } else { self.startRecording() }
            },
            MenuItem(title: pipOn ? "⏹ Tắt PiP" : "🖼 PiP (hình trong hình)") { self.togglePiP() }
        ])
    }
    func menuAI() {
        sheet("AI & giọng nói", [
            MenuItem(title: "🔎 Nhận diện chữ/nút trên khung (Vision OCR)") { self.runOCR(bossOnly: false) },
            MenuItem(title: "🖥 OCR phía máy chủ (/ocr)") { self.serverOCR() },
            MenuItem(title: "🐉 Cảnh báo boss (quét OCR 10s): \(onOff(bossAlertOn))") {
                self.bossAlertOn.toggle(); self.saveSettings()
                if self.bossAlertOn {
                    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
                    self.startBossTimer(); self.toast("Cảnh báo boss: bật (boss/thần thú/xích long)")
                } else { self.bossTimer?.invalidate(); self.toast("Cảnh báo boss: tắt") }
            },
            MenuItem(title: speechOn ? "⏹ Dừng giọng nói & gửi chữ" : "🎤 Giọng nói tiếng Việt → gõ vào máy") {
                if self.speechOn { self.stopSpeech(send: true) } else { self.startSpeech() }
            }
        ])
    }
    func menuFiles() {
        sheet("File", [
            MenuItem(title: "⬆️ Chọn file tải lên máy") { self.pickFile() },
            MenuItem(title: "📂 Danh sách file trên máy") { self.listFiles() }
        ])
    }
    func menuMonitor() {
        sheet("Giám sát & máy chủ", [
            MenuItem(title: "📊 Xem CPU/RAM/load/đĩa/ping") { self.showStats() },
            MenuItem(title: "🔄 Khởi động lại dịch vụ trên máy") { self.restartService() },
            MenuItem(title: "🔊 Thử âm thanh game") { self.testAudio() },
            MenuItem(title: "⬆️ Kiểm tra cập nhật") { self.checkUpdate() },
            MenuItem(title: "📜 Nhật ký app + máy chủ") { self.viewLog() },
            MenuItem(title: "🐞 Báo lỗi") { self.reportBug() }
        ])
    }
    func menuSettings() {
        sheet("Cài đặt", [
            MenuItem(title: "Tự hạ chất lượng khi lag: \(onOff(autoQuality))") {
                self.autoQuality.toggle(); self.saveSettings()
            },
            MenuItem(title: "Rung phản hồi: \(onOff(hapticsOn))") {
                self.hapticsOn.toggle(); self.saveSettings(); self.buzz()
            },
            MenuItem(title: darkBar ? "🌙 Thanh nút: đêm (chạm sang sáng)" : "☀️ Thanh nút: sáng (chạm sang đêm)") {
                self.darkBar.toggle(); self.applyTheme(); self.saveSettings()
            },
            MenuItem(title: "Khóa xoay ngang: \(onOff(lockLandscape))") { self.toggleLandscapeLock() },
            MenuItem(title: "Khóa FaceID/vân tay khi mở app: \(onOff(faceIDOn))") {
                self.faceIDOn.toggle(); self.saveSettings()
                self.toast(self.faceIDOn ? "Bật khóa FaceID/vân tay" : "Tắt khóa FaceID/vân tay")
            },
            MenuItem(title: "🎮 Dời nút game: \(onOff(moveButtons))") {
                self.moveButtons.toggle()
                if self.moveButtons && !self.gameOn { self.toggleGame() }
                self.applyOverlay()
                self.toast(self.moveButtons ? "Kéo joystick/nút skill tới chỗ muốn, xong tắt Dời nút" : "Đã chốt vị trí nút game")
            },
            MenuItem(title: "✏️ Sửa 4 nút tùy chỉnh") { self.menuCustomKeys() },
            MenuItem(title: "💾 Sao lưu cấu hình (xuất JSON)") { self.exportConfig() },
            MenuItem(title: "📥 Nhập cấu hình (dán JSON)") { self.importConfig() },
            MenuItem(title: toolbarHidden ? "Hiện thanh nút" : "Ẩn thanh nút (3 ngón chạm)") {
                self.toolbarHidden.toggle(); self.applyToolbar(); self.saveSettings()
            }
        ])
    }
    func toggleLandscapeLock() {
        lockLandscape.toggle(); saveSettings()
        setNeedsUpdateOfSupportedInterfaceOrientations()
        if lockLandscape, let scene = view.window?.windowScene {
            scene.requestGeometryUpdate(.iOS(interfaceOrientations: .landscape)) { _ in }
        }
        toast(lockLandscape ? "Đã khóa xoay ngang" : "Đã mở khóa xoay")
    }
    func menuCustomKeys() {
        var items: [MenuItem] = []
        for i in 0..<4 {
            items.append(MenuItem(title: "Nút \(i + 1): \(customKeys[i].name) = \(customKeys[i].key)") {
                self.editCustomKey(i)
            })
        }
        sheet("4 nút tùy chỉnh (keysym, vd h / Escape / ctrl+c)", items)
    }
    func editCustomKey(_ i: Int) {
        let a = UIAlertController(title: "Nút tùy chỉnh \(i + 1)", message: "Tên hiện trên nút + keysym (vd: h, space, F5, ctrl+c)", preferredStyle: .alert)
        a.addTextField { $0.placeholder = "Tên nút"; $0.text = self.customKeys[i].name }
        a.addTextField { $0.placeholder = "Keysym"; $0.text = self.customKeys[i].key }
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel))
        a.addAction(UIAlertAction(title: "Lưu", style: .default) { _ in
            let name = a.textFields?[0].text ?? ""
            let key = a.textFields?[1].text ?? ""
            if !name.isEmpty, !key.isEmpty {
                self.customKeys[i] = CustomKey(name: name, key: key)
                self.updateCustomButtons(); self.saveSettings()
            }
        })
        present(a, animated: true)
    }

    // MARK: monitor / stats / ping / auto quality / battery
    func fetchPing() {
        let start = Date()
        api("/health", timeout: 4) { _, code in
            self.pingMs = code == 200 ? Int(Date().timeIntervalSince(start) * 1000) : -1
        }
    }
    func fetchStats(quiet: Bool, done: (([String: Any]?) -> Void)? = nil) {
        api("/stats", timeout: 5) { data, code in
            let obj = self.parseJSON(data) as? [String: Any]
            if code == 200, let o = obj {
                let cpu = self.numStr(o["cpu"]), load = self.numStr(o["load"])
                let memU = self.numStr(o["memUsedMB"]), memT = self.numStr(o["memTotalMB"])
                let disk = self.numStr(o["diskFreeMB"])
                self.statsText = "CPU \(cpu)% • RAM \(memU)/\(memT)MB • load \(load) • đĩa trống \(disk)MB"
            } else if !quiet {
                self.statsText = ""
            }
            done?(obj)
        }
    }
    func numStr(_ v: Any?) -> String {
        if let n = v as? NSNumber {
            let d = n.doubleValue
            return d == Double(Int(d)) ? String(Int(d)) : String(format: "%.1f", d)
        }
        if let s = v as? String { return s }
        return "?"
    }
    func showStats() {
        fetchPing()
        fetchStats(quiet: false) { o in
            guard let o = o else { self.alert("Giám sát", "Không lấy được /stats (máy chủ cũ?)"); return }
            let up = self.numStr(o["uptime"]), clients = self.numStr(o["clients"])
            let ver = (o["version"] as? String) ?? self.numStr(o["version"])
            self.alert("Giám sát \(self.profile.name)",
                       "\(self.statsText)\nPing: \(self.pingMs)ms • Uptime: \(up)s • Clients: \(clients)\nVersion máy chủ: \(ver) • App: 2.1.0 (3)")
        }
    }
    func checkAutoQuality() {
        guard autoQuality, qualityIdx > 0 else { return }
        guard Date().timeIntervalSince(lastQualityDrop) > 15 else { return }
        if (lastFps > 0 && lastFps < 5) || pingMs > 400 {
            setQuality(qualityIdx - 1, reason: "fps \(lastFps) ping \(pingMs)")
            toast("Mạng yếu — tự hạ chất lượng \(qualities[qualityIdx].label)")
        }
    }
    func checkBattery() {
        let level = UIDevice.current.batteryLevel
        let charging = UIDevice.current.batteryState == .charging || UIDevice.current.batteryState == .full
        if level >= 0, level < 0.2, !charging, !batteryApplied {
            batteryApplied = true
            if qualityIdx > 0 {
                setQuality(0, reason: "pin \(Int(level * 100))%")
                toast("Pin yếu \(Int(level * 100))% — tự hạ chất lượng để tiết kiệm pin")
            }
        } else if level >= 0.25 || charging {
            batteryApplied = false
        }
    }
    func restartService() {
        let a = UIAlertController(title: "Khởi động lại dịch vụ", message: "Tên dịch vụ trên máy chủ", preferredStyle: .alert)
        a.addTextField { $0.text = "solare-touch" }
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel))
        a.addAction(UIAlertAction(title: "Khởi động lại", style: .destructive) { _ in
            let svc = a.textFields?[0].text ?? "solare-touch"
            self.api("/restart", method: "POST", json: ["service": svc]) { data, code in
                self.alert("Khởi động lại \(svc)", code == 200 ? "Đã gửi lệnh. \(self.textFromResponse(data))" : "Lỗi HTTP \(code): \(self.textFromResponse(data))")
                self.scheduleReconnect()
            }
        })
        present(a, animated: true)
    }
    func testAudio() {
        api("/audio", timeout: 5) { data, code in
            if code == 501 || code == 404 {
                self.alert("Âm thanh game", "Máy chủ báo không có âm thanh (HTTP \(code)). Màn hình ảo Xvfb trên VPS không có tiếng nên app không phát được tiếng game.")
            } else {
                self.alert("Âm thanh game", "Máy chủ trả HTTP \(code), \(data?.count ?? 0) byte. Bản này chưa phát luồng tiếng trực tiếp.")
            }
        }
    }
    func serverOCR() {
        toast("Đang OCR phía máy chủ…")
        api("/ocr", timeout: 20) { data, code in
            if code == 200 { self.showText("OCR máy chủ", self.textFromResponse(data)) }
            else { self.alert("OCR máy chủ", "Lỗi HTTP \(code)") }
        }
    }
    func checkUpdate() {
        fetchStats(quiet: false) { o in
            let ver = (o?["version"] as? String) ?? self.numStr(o?["version"])
            let a = UIAlertController(title: "Kiểm tra cập nhật",
                                      message: "App: 2.1.0 (build 3)\nMáy chủ: \(ver)\nMở trang release GitHub để xem bản mới (app chỉ mở link, không tự cài).",
                                      preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "Đóng", style: .cancel))
            a.addAction(UIAlertAction(title: "Mở trang release", style: .default) { _ in
                if let u = URL(string: "https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases") {
                    UIApplication.shared.open(u)
                }
            })
            self.present(a, animated: true)
        }
    }
    func openHermes() {
        let vc = HermesChatVC()
        vc.profile = profile
        vc.onLog = { [weak self] msg in self?.logMsg(msg) }
        vc.modalPresentationStyle = .fullScreen
        present(vc, animated: true)
    }
    func viewLog() {
        api("/log?lines=200", timeout: 6) { data, code in
            let server = code == 200 ? self.textFromResponse(data) : "(không lấy được log máy chủ, HTTP \(code))"
            self.showText("Nhật ký", "== APP ==\n" + self.appLog.joined(separator: "\n") + "\n\n== MÁY CHỦ ==\n" + server)
        }
    }
    func reportBug() {
        api("/log?lines=200", timeout: 6) { data, code in
            let server = code == 200 ? self.textFromResponse(data) : "(HTTP \(code))"
            let text = "Solare Touch 2.2.0 (3) — \(self.profile.name) \(self.profile.host):\(self.profile.port)\n"
                + "Khung \(self.frameIdx) crop \(Int(self.crop.minX)),\(Int(self.crop.minY)) \(Int(self.crop.width))x\(Int(self.crop.height)) "
                + "chất lượng \(self.qualities[self.qualityIdx].label) ping \(self.pingMs)ms fps \(self.lastFps)\n\n"
                + "== APP LOG ==\n" + self.appLog.joined(separator: "\n")
                + "\n\n== SERVER LOG ==\n" + server
            self.shareItems([text])
        }
    }
    func exportConfig() {
        let profs: [[String: Any]] = profiles.map {
            ["name": $0.name, "host": $0.host, "port": $0.port, "token": $0.token]
        }
        let obj: [String: Any] = ["app": "SolareTouch", "version": "2.1.0", "profiles": profs,
                                  "qualityIdx": qualityIdx, "frameIdx": frameIdx, "mode": mode.rawValue,
                                  "customKeys": customKeys.map { ["name": $0.name, "key": $0.key] }]
        if let d = try? JSONSerialization.data(withJSONObject: obj, options: [.prettyPrinted]),
           let s = String(data: d, encoding: .utf8) {
            shareItems([s])
        }
    }
    func importConfig() {
        let a = UIAlertController(title: "Nhập cấu hình", message: "Dán JSON đã xuất (gồm mật khẩu máy — chỉ dán từ nguồn của bạn)", preferredStyle: .alert)
        a.addTextField { $0.placeholder = "Dán JSON vào đây" }
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel))
        a.addAction(UIAlertAction(title: "Nhập", style: .default) { _ in
            guard let s = a.textFields?[0].text, let d = s.data(using: .utf8),
                  let obj = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any],
                  let arr = obj["profiles"] as? [[String: Any]], !arr.isEmpty else {
                self.alert("Nhập cấu hình", "JSON không đúng định dạng."); return
            }
            self.profiles = arr.map {
                Profile(name: $0["name"] as? String ?? "Máy", host: $0["host"] as? String ?? "",
                        port: ($0["port"] as? NSNumber)?.intValue ?? 6081, token: $0["token"] as? String ?? "")
            }
            self.current = 0
            if let q = (obj["qualityIdx"] as? NSNumber)?.intValue { self.qualityIdx = min(max(q, 0), 2) }
            if let ck = obj["customKeys"] as? [[String: Any]], ck.count == 4 {
                self.customKeys = ck.map { CustomKey(name: $0["name"] as? String ?? "?", key: $0["key"] as? String ?? "h") }
                self.updateCustomButtons()
            }
            self.qualityBtn.setTitle("⚡ \(self.qualities[self.qualityIdx].label)", for: .normal)
            self.saveProfiles(); self.saveSettings(); self.resetZoom()
            self.toast("Đã nhập \(self.profiles.count) máy")
        })
        present(a, animated: true)
    }

    // MARK: screenshot / share
    func screenshot(save: Bool) {
        let path = "/snapshot?x=\(Int(crop.minX))&y=\(Int(crop.minY))&w=\(Int(crop.width))&h=\(Int(crop.height))&out=1280&q=8"
        api(path, timeout: 10) { data, code in
            let img = (code == 200 && data != nil) ? UIImage(data: data!) : self.lastFrame
            guard let img = img else { self.alert("Chụp màn hình", "Chưa có khung hình nào."); return }
            if save { self.saveImageToPhotos(img) } else { self.shareItems([img]) }
        }
    }
    func saveImageToPhotos(_ img: UIImage) {
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            DispatchQueue.main.async {
                guard status == .authorized || status == .limited else {
                    self.alert("Photos", "Chưa cấp quyền lưu ảnh. Vào Cài đặt > Solare Touch > Ảnh để bật."); return
                }
                PHPhotoLibrary.shared().performChanges({
                    PHAssetCreationRequest.creationRequestForAsset(from: img)
                }) { ok, err in
                    DispatchQueue.main.async {
                        self.toast(ok ? "Đã lưu ảnh vào Photos" : "Lưu ảnh lỗi: \(err?.localizedDescription ?? "?")")
                        if ok { self.buzz(.medium) }
                    }
                }
            }
        }
    }
    func saveVideoToPhotos(_ url: URL) {
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            DispatchQueue.main.async {
                guard status == .authorized || status == .limited else {
                    self.alert("Photos", "Chưa cấp quyền lưu video. File vẫn còn để chia sẻ."); self.shareItems([url]); return
                }
                PHPhotoLibrary.shared().performChanges({
                    let req = PHAssetCreationRequest.forAsset()
                    req.addResource(with: .video, fileURL: url, options: nil)
                }) { ok, err in
                    DispatchQueue.main.async {
                        self.toast(ok ? "Đã lưu video vào Photos" : "Lưu video lỗi: \(err?.localizedDescription ?? "?")")
                    }
                }
            }
        }
    }

    // MARK: record MP4 720p (960x720) tu khung MJPEG
    func pixelBuffer(from img: UIImage, width: Int, height: Int) -> CVPixelBuffer? {
        var pb: CVPixelBuffer?
        let attrs: [String: Any] = [kCVPixelBufferCGImageCompatibilityKey as String: true,
                                    kCVPixelBufferCGBitmapContextCompatibilityKey as String: true]
        guard CVPixelBufferCreate(kCFAllocatorDefault, width, height,
                                  kCVPixelFormatType_32BGRA, attrs as CFDictionary, &pb) == kCVReturnSuccess,
              let buffer = pb else { return nil }
        CVPixelBufferLockBaseAddress(buffer, [])
        defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
        guard let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: width, height: height,
                                  bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
                                  space: CGColorSpaceCreateDeviceRGB(),
                                  bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue),
              let cg = img.cgImage else { return nil }
        ctx.setFillColor(UIColor.black.cgColor)
        ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
        ctx.translateBy(x: 0, y: CGFloat(height)); ctx.scaleBy(x: 1, y: -1)
        let iw = CGFloat(cg.width), ih = CGFloat(cg.height)
        let scale = min(CGFloat(width) / iw, CGFloat(height) / ih)
        let w = iw * scale, h = ih * scale
        ctx.draw(cg, in: CGRect(x: (CGFloat(width) - w) / 2, y: (CGFloat(height) - h) / 2, width: w, height: h))
        return buffer
    }
    func startRecording() {
        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent("solare-\(Int(Date().timeIntervalSince1970)).mp4")
        guard let w = try? AVAssetWriter(outputURL: url, fileType: .mp4) else {
            alert("Ghi màn hình", "Không tạo được file MP4."); return
        }
        let settings: [String: Any] = [
            AVVideoCodecKey: AVVideoCodecType.h264,
            AVVideoWidthKey: 960, AVVideoHeightKey: 720,
            AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 2_500_000]
        ]
        let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
        input.expectsMediaDataInRealTime = true
        let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
            kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32BGRA),
            kCVPixelBufferWidthKey as String: 960, kCVPixelBufferHeightKey as String: 720
        ])
        guard w.canAdd(input) else { alert("Ghi màn hình", "Writer không nhận luồng video."); return }
        w.add(input)
        guard w.startWriting() else { alert("Ghi màn hình", "Không bắt đầu ghi được."); return }
        w.startSession(atSourceTime: .zero)
        writer = w; writerInput = input; writerAdaptor = adaptor; recordURL = url
        recordStart = Date(); lastRecordPTS = .zero; recording = true
        toast("🔴 Đang ghi màn hình — ☰ Thêm > Ảnh/ghi hình để dừng"); buzz(.medium)
        logMsg("Bat dau ghi MP4")
    }
    func appendRecordFrame(_ img: UIImage) {
        guard recording, let input = writerInput, let adaptor = writerAdaptor, input.isReadyForMoreMediaData else { return }
        var pts = CMTime(seconds: Date().timeIntervalSince(recordStart), preferredTimescale: 600)
        if pts <= lastRecordPTS { pts = CMTimeAdd(lastRecordPTS, CMTime(value: 1, timescale: 30)) }
        lastRecordPTS = pts
        if let pb = pixelBuffer(from: img, width: 960, height: 720) {
            _ = adaptor.append(pb, withPresentationTime: pts)
        }
    }
    func stopRecording() {
        guard recording, let w = writer, let input = writerInput, let url = recordURL else { return }
        recording = false
        input.markAsFinished()
        w.finishWriting { [weak self] in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.writer = nil; self.writerInput = nil; self.writerAdaptor = nil
                self.logMsg("Dung ghi MP4 \(url.lastPathComponent)")
                self.sheet("Đã ghi xong", [
                    MenuItem(title: "💾 Lưu vào Photos") { self.saveVideoToPhotos(url) },
                    MenuItem(title: "↗️ Chia sẻ video") { self.shareItems([url]) }
                ])
            }
        }
    }

    // MARK: PiP (AVSampleBufferDisplayLayer, iOS 15+)
    func buildPiPPreview() {
        pipPreview = UIView(frame: CGRect(x: 12, y: 60, width: 160, height: 120))
        pipPreview.backgroundColor = .black
        pipPreview.layer.cornerRadius = 8; pipPreview.clipsToBounds = true
        pipPreview.isHidden = true
        pipLayer.frame = pipPreview.bounds
        pipLayer.videoGravity = .resizeAspect
        pipPreview.layer.addSublayer(pipLayer)
        view.addSubview(pipPreview)
    }
    func togglePiP() {
        if pipOn {
            pipController?.stopPictureInPicture()
            pipOn = false; pipPreview.isHidden = true
            toast("Đã tắt PiP"); return
        }
        guard AVPictureInPictureController.isPictureInPictureSupported() else {
            alert("PiP", "Thiết bị này không hỗ trợ Picture in Picture."); return
        }
        // timebase chay theo dong ho may de layer hien khung
        var tb: CMTimebase?
        _ = CMTimebaseCreateWithMasterClock(allocator: nil, masterClock: CMClockGetHostTimeClock(), timebaseOut: &tb)
        if let tb = tb {
            CMTimebaseSetTime(tb, time: .zero)
            CMTimebaseSetRate(tb, rate: 1)
            pipLayer.controlTimebase = tb
        }
        let source = AVPictureInPictureController.ContentSource(sampleBufferDisplayLayer: pipLayer, playbackDelegate: self)
        pipController = AVPictureInPictureController(contentSource: source)
        pipController?.delegate = self
        pipPreview.isHidden = false
        pipStart = Date(); pipOn = true
        if let img = lastFrame { feedPiP(img) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { [weak self] in
            self?.pipController?.startPictureInPicture()
        }
        toast("Đang bật PiP — thu nhỏ app để xem khung nổi"); buzz()
        logMsg("Bat PiP")
    }
    func feedPiP(_ img: UIImage) {
        if pipLayer.status == .failed { pipLayer.flush() }
        guard let pb = pixelBuffer(from: img, width: 640, height: 480) else { return }
        var fmt: CMVideoFormatDescription?
        guard CMVideoFormatDescriptionCreateForImageBuffer(allocator: nil, imageBuffer: pb,
                                                           formatDescriptionOut: &fmt) == noErr,
              let format = fmt else { return }
        var timing = CMSampleTimingInfo(duration: CMTime(value: 1, timescale: 12),
                                        presentationTimeStamp: CMTime(seconds: Date().timeIntervalSince(pipStart), preferredTimescale: 600),
                                        decodeTimeStamp: .invalid)
        var sb: CMSampleBuffer?
        let st = CMSampleBufferCreateReadyWithImageBuffer(allocator: nil, imageBuffer: pb,
                                                          formatDescription: format,
                                                          sampleTiming: &timing, sampleBufferOut: &sb)
        if st == noErr, let sb = sb { pipLayer.enqueue(sb) }
    }

    // MARK: Vision OCR + canh bao boss
    func startBossTimer() {
        bossTimer?.invalidate()
        bossTimer = Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in
            self?.runOCR(bossOnly: true)
        }
    }
    func runOCR(bossOnly: Bool) {
        guard let img = lastFrame, let cg = img.cgImage else {
            if !bossOnly { alert("OCR", "Chưa có khung hình nào.") }; return
        }
        let cropAtCapture = crop
        let req = VNRecognizeTextRequest { [weak self] request, _ in
            guard let self = self else { return }
            let obs = (request.results as? [VNRecognizedTextObservation]) ?? []
            var found: [(text: String, center: CGPoint)] = []
            for o in obs {
                guard let cand = o.topCandidates(1).first else { continue }
                let b = o.boundingBox // chuan hoa, goc duoi-trai
                let cx = cropAtCapture.minX + b.midX * cropAtCapture.width
                let cy = cropAtCapture.minY + (1 - b.midY) * cropAtCapture.height
                found.append((cand.string, CGPoint(x: cx, y: cy)))
            }
            DispatchQueue.main.async {
                if bossOnly {
                    let keys = ["boss", "thần thú", "than thu", "xích long", "xich long"]
                    for f in found where keys.contains(where: { f.text.lowercased().contains($0) }) {
                        self.buzz(.heavy)
                        self.notify(title: "🐉 Cảnh báo boss", body: "Thấy chữ: \(f.text)")
                        self.toast("🐉 Cảnh báo: \(f.text)")
                        self.logMsg("Boss OCR: \(f.text)")
                        break
                    }
                    return
                }
                if found.isEmpty {
                    self.alert("Nhận diện chữ", "Không nhận được chữ nào trên khung hiện tại. Thử phóng khung 1–6 cho chữ to hơn.")
                    return
                }
                var items: [MenuItem] = []
                for f in found.prefix(30) {
                    items.append(MenuItem(title: "👆 \(f.text)") {
                        self.send(["type": "click", "x": f.center.x, "y": f.center.y, "button": 1])
                        self.buzz(); self.toast("Đã bấm vào chữ: \(f.text)")
                    })
                }
                self.sheet("Chữ nhận được — chạm để bấm đúng chỗ", items)
            }
        }
        req.recognitionLevel = .accurate
        req.usesLanguageCorrection = true
        let wanted = ["vi-VN", "en-US"]
        if let supported = try? req.supportedRecognitionLanguages() {
            let ok = wanted.filter { supported.contains($0) }
            req.recognitionLanguages = ok.isEmpty ? ["en-US"] : ok
        } else {
            req.recognitionLanguages = ["en-US"]
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let handler = VNImageRequestHandler(cgImage: cg, options: [:])
            try? handler.perform([req])
        }
        if !bossOnly { toast("Đang nhận diện chữ…") }
    }

    // MARK: giong noi tieng Viet
    func startSpeech() {
        SFSpeechRecognizer.requestAuthorization { [weak self] status in
            DispatchQueue.main.async {
                guard let self = self else { return }
                guard status == .authorized else {
                    self.alert("Giọng nói", "Chưa cấp quyền nhận diện giọng nói. Vào Cài đặt > Solare Touch bật Micro + Nhận diện giọng nói.")
                    return
                }
                AVAudioSession.sharedInstance().requestRecordPermission { granted in
                    DispatchQueue.main.async {
                        if granted { self.beginSpeech() }
                        else { self.alert("Giọng nói", "Chưa cấp quyền micro. Vào Cài đặt > Solare Touch > Micro để bật.") }
                    }
                }
            }
        }
    }
    func beginSpeech() {
        let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "vi-VN")) ?? SFSpeechRecognizer()
        guard let recognizer = recognizer, recognizer.isAvailable else {
            alert("Giọng nói", "Máy không hỗ trợ nhận diện tiếng Việt lúc này."); return
        }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
        } catch {
            alert("Giọng nói", "Không mở được micro: \(error.localizedDescription)"); return
        }
        let engine = AVAudioEngine()
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        speechEngine = engine; speechRequest = request; speechText = ""; speechOn = true
        let input = engine.inputNode
        let fmt = input.outputFormat(forBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: fmt) { buffer, _ in
            request.append(buffer)
        }
        engine.prepare()
        do { try engine.start() } catch {
            stopSpeech(send: false)
            alert("Giọng nói", "Không chạy được micro: \(error.localizedDescription)"); return
        }
        speechTask = recognizer.recognitionTask(with: request) { [weak self] result, error in
            guard let self = self else { return }
            if let result = result {
                self.speechText = result.bestTranscription.formattedString
                DispatchQueue.main.async { self.status.text = "🎤 \(self.speechText)" }
                if result.isFinal { DispatchQueue.main.async { self.stopSpeech(send: true) } }
            } else if error != nil, self.speechOn {
                DispatchQueue.main.async { self.stopSpeech(send: true) }
            }
        }
        toast("🎤 Đang nghe tiếng Việt — nói xong vào ☰ dừng để gửi"); buzz(.medium)
    }
    func stopSpeech(send: Bool) {
        guard speechOn else { return }
        speechOn = false
        speechEngine?.inputNode.removeTap(onBus: 0)
        speechEngine?.stop()
        speechRequest?.endAudio()
        speechTask?.cancel()
        speechEngine = nil; speechRequest = nil; speechTask = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        let text = speechText.trimmingCharacters(in: .whitespacesAndNewlines)
        if send, !text.isEmpty {
            self.send(["type": "text", "text": text])
            toast("Đã gửi chữ: \(text)"); buzz()
        } else if send {
            toast("Không nghe được chữ nào")
        }
        speechText = ""
    }

    // MARK: file
    func pickFile() {
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [UTType.data], asCopy: true)
        picker.delegate = self
        picker.allowsMultipleSelection = false
        present(picker, animated: true)
    }
    func listFiles() {
        api("/files", timeout: 8) { data, code in
            guard code == 200 else { self.alert("File trên máy", "Lỗi HTTP \(code)"); return }
            var lines: [String] = []
            let obj = self.parseJSON(data)
            var arr: [Any] = []
            if let a = obj as? [Any] { arr = a }
            else if let d = obj as? [String: Any], let a = d["files"] as? [Any] { arr = a }
            for it in arr {
                if let s = it as? String { lines.append(s) }
                else if let d = it as? [String: Any] {
                    let name = d["name"] as? String ?? "?"
                    let size = self.numStr(d["size"])
                    lines.append("\(name)  (\(size) byte)")
                }
            }
            self.showText("File trên máy (\(lines.count))", lines.isEmpty ? self.textFromResponse(data) : lines.joined(separator: "\n"))
        }
    }

    // MARK: game overlay
    func buildGameOverlay() {
        joystickBase = UIView(frame: CGRect(x: 24, y: 300, width: 124, height: 124))
        joystickBase.backgroundColor = UIColor.white.withAlphaComponent(0.12)
        joystickBase.layer.cornerRadius = 62
        joystickBase.layer.borderColor = UIColor.white.withAlphaComponent(0.4).cgColor
        joystickBase.layer.borderWidth = 1
        joystickKnob = UIView(frame: CGRect(x: 36, y: 36, width: 52, height: 52))
        joystickKnob.backgroundColor = UIColor.white.withAlphaComponent(0.35)
        joystickKnob.layer.cornerRadius = 26
        joystickKnob.isUserInteractionEnabled = false
        joystickBase.addSubview(joystickKnob)
        let joyPan = UIPanGestureRecognizer(target: self, action: #selector(onJoystick(_:)))
        joystickBase.addGestureRecognizer(joyPan)
        view.addSubview(joystickBase); overlayViews.append(joystickBase)

        let skills: [(String, String)] = [("H", "h"), ("J", "j"), ("K", "k"), ("L", "l"), ("␣", "space")]
        for (label, key) in skills {
            let b = UIButton(type: .system)
            b.setTitle(label, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 17, weight: .bold)
            b.setTitleColor(.white, for: .normal)
            b.backgroundColor = UIColor.systemOrange.withAlphaComponent(0.45)
            b.layer.cornerRadius = 28
            b.frame = CGRect(x: 0, y: 0, width: 56, height: 56)
            b.accessibilityIdentifier = key
            b.addTarget(self, action: #selector(skillDown(_:)), for: .touchDown)
            b.addTarget(self, action: #selector(skillUp(_:)), for: [.touchUpInside, .touchUpOutside, .touchCancel])
            let pan = UIPanGestureRecognizer(target: self, action: #selector(onMoveButton(_:)))
            pan.isEnabled = false
            b.addGestureRecognizer(pan)
            view.addSubview(b); overlayViews.append(b); skillButtons.append(b)
        }
    }
    func defaultOverlayCenters() -> [String: CGPoint] {
        let w = view.bounds.width, h = view.bounds.height
        return [
            "joystick": CGPoint(x: 92, y: h - 150),
            "h": CGPoint(x: w - 150, y: h - 120), "j": CGPoint(x: w - 78, y: h - 120),
            "k": CGPoint(x: w - 150, y: h - 192), "l": CGPoint(x: w - 78, y: h - 192),
            "space": CGPoint(x: w - 114, y: h - 264)
        ]
    }
    func layoutOverlay() {
        let saved = UserDefaults.standard.dictionary(forKey: "overlayPos") as? [String: [Double]] ?? [:]
        let defaults = defaultOverlayCenters()
        func place(_ v: UIView, _ id: String) {
            if let n = saved[id], n.count == 2 {
                v.center = CGPoint(x: n[0] * view.bounds.width, y: n[1] * view.bounds.height)
            } else if let c = defaults[id] {
                v.center = c
            }
        }
        place(joystickBase, "joystick")
        for b in skillButtons { place(b, b.accessibilityIdentifier ?? "") }
    }
    func saveOverlayPos(_ v: UIView, _ id: String) {
        var saved = UserDefaults.standard.dictionary(forKey: "overlayPos") as? [String: [Double]] ?? [:]
        saved[id] = [Double(v.center.x / max(view.bounds.width, 1)), Double(v.center.y / max(view.bounds.height, 1))]
        UserDefaults.standard.set(saved, forKey: "overlayPos")
    }
    func applyOverlay() {
        for v in overlayViews { v.isHidden = !gameOn }
        for b in skillButtons {
            for g in b.gestureRecognizers ?? [] where g is UIPanGestureRecognizer {
                g.isEnabled = moveButtons
            }
            b.backgroundColor = moveButtons ? UIColor.systemBlue.withAlphaComponent(0.6)
                                            : UIColor.systemOrange.withAlphaComponent(0.45)
        }
        joystickBase.backgroundColor = moveButtons ? UIColor.systemBlue.withAlphaComponent(0.3)
                                                   : UIColor.white.withAlphaComponent(0.12)
        applyTheme()
        if gameOn { layoutOverlay() }
    }
    @objc func toggleGame() {
        gameOn.toggle(); saveSettings(); applyOverlay(); buzz()
        toast(gameOn ? "🎮 Overlay game bật (WASD + H/J/K/L/Space)" : "Overlay game tắt")
        if !gameOn { releaseJoystickKeys() }
    }
    func releaseJoystickKeys() {
        for k in joystickKeys { keyUp(k) }
        joystickKeys = []
    }
    @objc func onJoystick(_ g: UIPanGestureRecognizer) {
        if moveButtons {
            let t = g.translation(in: view)
            joystickBase.center = CGPoint(x: joystickBase.center.x + t.x, y: joystickBase.center.y + t.y)
            g.setTranslation(.zero, in: view)
            if g.state == .ended { saveOverlayPos(joystickBase, "joystick") }
            return
        }
        let t = g.translation(in: joystickBase)
        let maxR: CGFloat = 38
        let len = hypot(t.x, t.y)
        let scale = len > maxR ? maxR / len : 1
        joystickKnob.center = CGPoint(x: 62 + t.x * scale, y: 62 + t.y * scale)
        var want: Set<String> = []
        if t.x > 16 { want.insert("d") }
        if t.x < -16 { want.insert("a") }
        if t.y > 16 { want.insert("s") }
        if t.y < -16 { want.insert("w") }
        if g.state == .ended || g.state == .cancelled { want = [] }
        for k in want.subtracting(joystickKeys) { keyDown(k) }
        for k in joystickKeys.subtracting(want) { keyUp(k) }
        joystickKeys = want
        if g.state == .ended || g.state == .cancelled {
            joystickKnob.center = CGPoint(x: 62, y: 62)
        }
    }
    @objc func skillDown(_ b: UIButton) {
        if moveButtons { return }
        buzz(); keyDown(b.accessibilityIdentifier ?? "h")
    }
    @objc func skillUp(_ b: UIButton) {
        if moveButtons { return }
        keyUp(b.accessibilityIdentifier ?? "h")
    }
    @objc func onMoveButton(_ g: UIPanGestureRecognizer) {
        guard let v = g.view else { return }
        let t = g.translation(in: view)
        v.center = CGPoint(x: v.center.x + t.x, y: v.center.y + t.y)
        g.setTranslation(.zero, in: view)
        if g.state == .ended { saveOverlayPos(v, (v as? UIButton)?.accessibilityIdentifier ?? "") }
    }

    // MARK: tay cam GameController
    func setupGamepad() {
        NotificationCenter.default.addObserver(forName: .GCControllerDidConnect, object: nil, queue: .main) { [weak self] n in
            if let c = n.object as? GCController { self?.wireGamepad(c) }
        }
        for c in GCController.controllers() { wireGamepad(c) }
    }
    func wireGamepad(_ c: GCController) {
        guard let pad = c.extendedGamepad else { return }
        toast("🎮 Đã nối tay cầm \(c.vendorName ?? "")")
        logMsg("Tay cam: \(c.vendorName ?? "?")")
        pad.valueChangedHandler = { [weak self] pad, _ in
            guard let self = self else { return }
            var want: Set<String> = []
            if pad.leftThumbstick.xAxis.value > 0.5 || pad.dpad.right.isPressed { want.insert("d") }
            if pad.leftThumbstick.xAxis.value < -0.5 || pad.dpad.left.isPressed { want.insert("a") }
            if pad.leftThumbstick.yAxis.value > 0.5 || pad.dpad.up.isPressed { want.insert("w") }
            if pad.leftThumbstick.yAxis.value < -0.5 || pad.dpad.down.isPressed { want.insert("s") }
            if pad.buttonA.isPressed { want.insert("space") }
            if pad.buttonB.isPressed { want.insert("Escape") }
            if pad.buttonX.isPressed { want.insert("h") }
            if pad.buttonY.isPressed { want.insert("j") }
            for k in want.subtracting(self.padKeys) { self.keyDown(k) }
            for k in self.padKeys.subtracting(want) { self.keyUp(k) }
            self.padKeys = want
        }
    }

    // MARK: khoa FaceID / van tay
    func buildLockCover() {
        lockCover = UIView(frame: view.bounds)
        lockCover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        lockCover.backgroundColor = .black
        let label = UILabel(frame: lockCover.bounds)
        label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        label.text = "🔒 Solare Touch\nChạm để mở khoá FaceID / vân tay"
        label.numberOfLines = 0; label.textAlignment = .center
        label.textColor = .white; label.font = .systemFont(ofSize: 20, weight: .semibold)
        lockCover.addSubview(label)
        lockCover.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(authenticate)))
        lockCover.isHidden = true
        view.addSubview(lockCover)
    }
    func showLock() {
        lockCover.isHidden = false
        view.bringSubviewToFront(lockCover)
    }
    @objc func authenticate() {
        guard faceIDOn, !lockCover.isHidden, !authenticating else { return }
        authenticating = true
        let ctx = LAContext()
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthentication, error: &err) else {
            authenticating = false
            alert("Khóa app", "Máy chưa đặt FaceID/vân tay/mật mã: \(err?.localizedDescription ?? "")")
            lockCover.isHidden = true
            return
        }
        ctx.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Mở khoá Solare Touch") { [weak self] ok, _ in
            DispatchQueue.main.async {
                self?.authenticating = false
                if ok { self?.lockCover.isHidden = true; self?.logMsg("Mo khoa thanh cong") }
            }
        }
    }
    @objc func appBackground() {
        if faceIDOn { showLock() }
        if recording { /* ghi tiep khi app nen co the dung khung; khong tu dung de tranh mat file */ }
    }
    @objc func appActive() {
        if faceIDOn, !lockCover.isHidden {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { self.authenticate() }
        }
    }
}

// MARK: - PiP delegates
extension ViewController: AVPictureInPictureSampleBufferPlaybackDelegate, AVPictureInPictureControllerDelegate {
    func pictureInPictureControllerTimeRangeForPlayback(_ pictureInPictureController: AVPictureInPictureController) -> CMTimeRange {
        return CMTimeRange(start: .zero, duration: .positiveInfinity)
    }
    func pictureInPictureControllerIsPlaybackPaused(_ pictureInPictureController: AVPictureInPictureController) -> Bool {
        return false
    }
    func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController,
                                    didTransitionToRenderSize newRenderSize: CMVideoDimensions) {}
    func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController, setPlaying playing: Bool) {}
    func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController,
                                    skipByInterval skipInterval: CMTime,
                                    completion completionHandler: @escaping () -> Void) {
        completionHandler()
    }
    func pictureInPictureControllerDidStopPictureInPicture(_ pictureInPictureController: AVPictureInPictureController) {
        logMsg("PiP dung")
        DispatchQueue.main.async { self.pipOn = false; self.pipPreview.isHidden = true }
    }
    func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController,
                                    failedToStartPictureInPictureWithError error: Error) {
        logMsg("PiP loi: \(error.localizedDescription)")
        DispatchQueue.main.async {
            self.alert("PiP", "Không bật được PiP: \(error.localizedDescription)")
            self.pipOn = false; self.pipPreview.isHidden = true
        }
    }
}

// MARK: - Document picker
extension ViewController: UIDocumentPickerDelegate {
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let url = urls.first else { return }
        let name = url.lastPathComponent
        guard let data = try? Data(contentsOf: url) else {
            alert("Tải file", "Không đọc được file \(name)"); return
        }
        var allowed = CharacterSet.urlQueryAllowed
        allowed.remove(charactersIn: "&=+")
        let enc = name.addingPercentEncoding(withAllowedCharacters: allowed) ?? name
        toast("Đang tải \(name) (\(data.count) byte)…")
        api("/file?name=\(enc)", method: "POST", raw: data, timeout: 60) { _, code in
            if code == 200 { self.toast("Đã tải lên \(name)"); self.buzz(.medium) }
            else { self.alert("Tải file", "Lỗi HTTP \(code)") }
        }
    }
}

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = ViewController()
        window?.makeKeyAndVisible()
        UIApplication.shared.isIdleTimerDisabled = true
        return true
    }
}
