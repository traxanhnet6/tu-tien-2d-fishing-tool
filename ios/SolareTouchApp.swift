import UIKit

struct Profile: Codable {
    var name: String
    var host: String
    var port: Int
    var token: String
}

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
        stop()
        buffer.removeAll()
        var req = URLRequest(url: url)
        req.setValue(token, forHTTPHeaderField: "X-Token")
        task = session.dataTask(with: req)
        task?.resume()
    }
    func stop() { task?.cancel(); task = nil }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        buffer.append(data)
        while true {
            guard let s = buffer.range(of: Data([0xFF, 0xD8])) else {
                if buffer.count > 2_000_000 { buffer.removeAll() }
                break
            }
            guard let e = buffer.range(of: Data([0xFF, 0xD9]), in: s.upperBound..<buffer.endIndex) else {
                if s.lowerBound > 0 { buffer.removeSubrange(0..<s.lowerBound) }
                break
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

final class ViewController: UIViewController, UITextFieldDelegate {
    let SW = 1920.0, SH = 1440.0
    var profiles: [Profile] = []
    var current = 0
    var crop = CGRect(x: 0, y: 0, width: 1920, height: 1440)
    var qualityIdx = 1
    let qualities = [(out: 1024, fps: 12, q: 12, label: "Nhẹ"), (out: 1280, fps: 12, q: 12, label: "Vừa"), (out: 1600, fps: 10, q: 8, label: "Nét")]
    let stream = StreamClient()
    let imageView = UIImageView()
    let status = UILabel()
    let hiddenField = UITextField()
    var rightMode = false
    var frameCount = 0
    var fpsTimer: Timer?
    var reconnectWork: DispatchWorkItem?
    // touch state
    var touchStart: CGPoint = .zero
    var touchStartTime = Date()
    var mouseDown = false
    var longPressTimer: Timer?
    var longFired = false
    var pinchStartCrop = CGRect.zero
    var pinchCenter: CGPoint = .zero
    var twoFingerStart: CGPoint = .zero
    var twoFingerMoved = false
    var lastTwoY: CGFloat = 0

    var profile: Profile { profiles[current] }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        loadProfiles()
        imageView.contentMode = .scaleAspectFit
        imageView.isUserInteractionEnabled = true
        imageView.frame = view.bounds
        imageView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(imageView)

        let bar = UIStackView()
        bar.axis = .horizontal; bar.spacing = 6; bar.distribution = .fillEqually
        bar.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(bar)
        NSLayoutConstraint.activate([
            bar.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 6),
            bar.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -6),
            bar.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -6),
            bar.heightAnchor.constraint(equalToConstant: 40)
        ])
        let items: [(String, Selector)] = [
            ("🖥 Máy", #selector(showProfiles)), ("⌨️ Phím", #selector(showKeyboard)),
            ("🖱 Phải", #selector(toggleRight)), ("⬆️ Cuộn", #selector(wheelUp)),
            ("⬇️ Cuộn", #selector(wheelDown)), ("🔍 Toàn", #selector(resetZoom)),
            ("⚡ Vừa", #selector(cycleQuality)), ("↻ Nối lại", #selector(reconnect))
        ]
        for (title, sel) in items {
            let b = UIButton(type: .system)
            b.setTitle(title, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 13, weight: .semibold)
            b.backgroundColor = UIColor.black.withAlphaComponent(0.55)
            b.setTitleColor(.white, for: .normal)
            b.layer.cornerRadius = 8
            b.addTarget(self, action: sel, for: .touchUpInside)
            if title.contains("Vừa") { b.tag = 77 }
            if title.contains("Phải") { b.tag = 78 }
            bar.addArrangedSubview(b)
        }
        status.textColor = .white
        status.font = .systemFont(ofSize: 12)
        status.backgroundColor = UIColor.black.withAlphaComponent(0.5)
        status.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(status)
        NSLayoutConstraint.activate([
            status.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 4),
            status.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 8)
        ])
        hiddenField.delegate = self
        hiddenField.autocorrectionType = .no
        hiddenField.autocapitalizationType = .none
        hiddenField.frame = CGRect(x: -100, y: -100, width: 50, height: 30)
        view.addSubview(hiddenField)

        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(onPinch(_:)))
        imageView.addGestureRecognizer(pinch)
        let dtap = UITapGestureRecognizer(target: self, action: #selector(onDoubleTap(_:)))
        dtap.numberOfTapsRequired = 2
        imageView.addGestureRecognizer(dtap)
        let ttap = UITapGestureRecognizer(target: self, action: #selector(onTwoTap(_:)))
        ttap.numberOfTouchesRequired = 2
        imageView.addGestureRecognizer(ttap)

        stream.onFrame = { [weak self] img in
            self?.imageView.image = img
            self?.frameCount += 1
        }
        stream.onStatus = { [weak self] s in
            self?.status.text = s
            self?.scheduleReconnect()
        }
        fpsTimer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            self.status.text = "\(self.profile.name) • \(self.frameCount / 2) fps • zoom \(String(format: "%.1f", 1920 / self.crop.width))x"
            self.frameCount = 0
        }
        connect()
    }

    // MARK: profiles
    func loadProfiles() {
        if let d = UserDefaults.standard.data(forKey: "profiles"),
           let p = try? JSONDecoder().decode([Profile].self, from: d), !p.isEmpty {
            profiles = p
        } else {
            profiles = [Profile(name: "Solare", host: "100.87.37.127", port: 6081, token: "gmn8h824")]
        }
        current = min(UserDefaults.standard.integer(forKey: "current"), profiles.count - 1)
    }
    func saveProfiles() {
        if let d = try? JSONEncoder().encode(profiles) {
            UserDefaults.standard.set(d, forKey: "profiles")
        }
        UserDefaults.standard.set(current, forKey: "current")
    }

    @objc func showProfiles() {
        let sheet = UIAlertController(title: "Máy PC / VPS", message: "Chạm để nối, vuốt trái trong danh sách sửa/xoá ở mục Quản lý", preferredStyle: .actionSheet)
        for (i, p) in profiles.enumerated() {
            sheet.addAction(UIAlertAction(title: "\(i == current ? "● " : "")\(p.name) — \(p.host):\(p.port)", style: .default) { _ in
                self.current = i; self.saveProfiles(); self.resetZoom(); self.connect()
            })
        }
        sheet.addAction(UIAlertAction(title: "➕ Thêm máy mới", style: .default) { _ in self.editProfile(nil) })
        sheet.addAction(UIAlertAction(title: "✏️ Sửa máy hiện tại", style: .default) { _ in self.editProfile(self.current) })
        if profiles.count > 1 {
            sheet.addAction(UIAlertAction(title: "🗑 Xoá máy hiện tại", style: .destructive) { _ in
                self.profiles.remove(at: self.current); self.current = 0
                self.saveProfiles(); self.connect()
            })
        }
        sheet.addAction(UIAlertAction(title: "Đóng", style: .cancel))
        sheet.popoverPresentationController?.sourceView = view
        present(sheet, animated: true)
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
            if let idx = idx { self.profiles[idx] = np; self.current = idx }
            else { self.profiles.append(np); self.current = self.profiles.count - 1 }
            self.saveProfiles(); self.resetZoom(); self.connect()
        })
        present(a, animated: true)
    }

    // MARK: connection
    func connect() {
        let q = qualities[qualityIdx]
        let s = "http://\(profile.host):\(profile.port)/stream?x=\(Int(crop.minX))&y=\(Int(crop.minY))&w=\(Int(crop.width))&h=\(Int(crop.height))&out=\(q.out)&fps=\(q.fps)&q=\(q.q)"
        guard let url = URL(string: s) else { return }
        status.text = "Đang nối \(profile.name)…"
        stream.start(url: url, token: profile.token)
    }
    func scheduleReconnect() {
        reconnectWork?.cancel()
        let w = DispatchWorkItem { [weak self] in self?.connect() }
        reconnectWork = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 2, execute: w)
    }
    @objc func reconnect() { connect() }
    @objc func resetZoom() {
        crop = CGRect(x: 0, y: 0, width: SW, height: SH)
        connect()
    }
    @objc func cycleQuality() {
        qualityIdx = (qualityIdx + 1) % qualities.count
        if let b = view.viewWithTag(77) as? UIButton { b.setTitle("⚡ \(qualities[qualityIdx].label)", for: .normal) }
        connect()
    }
    @objc func toggleRight() {
        rightMode.toggle()
        if let b = view.viewWithTag(78) as? UIButton {
            b.backgroundColor = rightMode ? UIColor.systemOrange.withAlphaComponent(0.8) : UIColor.black.withAlphaComponent(0.55)
        }
    }
    @objc func wheelUp() { send(["type": "wheel", "x": crop.midX, "y": crop.midY, "delta": 3]) }
    @objc func wheelDown() { send(["type": "wheel", "x": crop.midX, "y": crop.midY, "delta": -3]) }

    func send(_ ev: [String: Any]) {
        guard let url = URL(string: "http://\(profile.host):\(profile.port)/input") else { return }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue(profile.token, forHTTPHeaderField: "X-Token")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ev)
        req.timeoutInterval = 5
        URLSession.shared.dataTask(with: req).resume()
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

    // MARK: touch = mouse (game)
    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let all = event?.allTouches, let t = touches.first else { return }
        if all.count == 2 {
            // two fingers: cancel mouse, start pan/wheel tracking
            if mouseDown { send(["type": "up", "x": toScreen(touchStart).x, "y": toScreen(touchStart).y, "button": 1]); mouseDown = false }
            longPressTimer?.invalidate()
            let pts = all.map { $0.location(in: imageView) }
            twoFingerStart = CGPoint(x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2)
            lastTwoY = twoFingerStart.y
            twoFingerMoved = false
            return
        }
        if all.count > 2 { return }
        touchStart = t.location(in: imageView)
        touchStartTime = Date()
        longFired = false
        let s = toScreen(touchStart)
        send(["type": "down", "x": s.x, "y": s.y, "button": rightMode ? 3 : 1])
        mouseDown = true
        longPressTimer?.invalidate()
        longPressTimer = Timer.scheduledTimer(withTimeInterval: 0.55, repeats: false) { [weak self] _ in
            guard let self = self, self.mouseDown else { return }
            // held still -> right click
            let s = self.toScreen(self.touchStart)
            self.send(["type": "up", "x": s.x, "y": s.y, "button": 1])
            self.send(["type": "click", "x": s.x, "y": s.y, "button": 3])
            self.mouseDown = false
            self.longFired = true
            UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        }
    }
    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let all = event?.allTouches else { return }
        if all.count == 2 {
            let pts = all.map { $0.location(in: imageView) }
            let mid = CGPoint(x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2)
            if hypot(mid.x - twoFingerStart.x, mid.y - twoFingerStart.y) > 12 { twoFingerMoved = true }
            if crop.width < SW {
                // pan crop
                let r = displayRect()
                let dx = (mid.x - twoFingerStart.x) / r.width * crop.width
                let dy = (mid.y - twoFingerStart.y) / r.height * crop.height
                var c = crop
                c.origin.x = max(0, min(SW - c.width, c.origin.x - dx))
                c.origin.y = max(0, min(SH - c.height, c.origin.y - dy))
                if abs(dx) > 30 || abs(dy) > 30 {
                    crop = c; twoFingerStart = mid; connect()
                }
            } else {
                let dy = mid.y - lastTwoY
                if abs(dy) > 24 {
                    let s = toScreen(mid)
                    send(["type": "wheel", "x": s.x, "y": s.y, "delta": dy > 0 ? -2 : 2])
                    lastTwoY = mid.y
                }
            }
            return
        }
        guard mouseDown, let t = touches.first else { return }
        let p = t.location(in: imageView)
        if hypot(p.x - touchStart.x, p.y - touchStart.y) > 8 { longPressTimer?.invalidate() }
        let s = toScreen(p)
        send(["type": "move", "x": s.x, "y": s.y])
    }
    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
        longPressTimer?.invalidate()
        guard mouseDown, let t = touches.first else { return }
        let s = toScreen(t.location(in: imageView))
        send(["type": "up", "x": s.x, "y": s.y, "button": rightMode ? 3 : 1])
        mouseDown = false
    }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
        touchesEnded(touches, with: event)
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
            connect()
        }
    }
    @objc func onDoubleTap(_ g: UITapGestureRecognizer) {
        if crop.width < SW { resetZoom(); return }
        let c = toScreen(g.location(in: imageView))
        let w = 960.0, h = 720.0
        crop = CGRect(x: max(0, min(SW - w, c.x - w / 2)), y: max(0, min(SH - h, c.y - h / 2)), width: w, height: h)
        connect()
    }
    @objc func onTwoTap(_ g: UITapGestureRecognizer) {
        let s = toScreen(g.location(in: imageView))
        send(["type": "click", "x": s.x, "y": s.y, "button": 3])
    }

    // MARK: keyboard
    @objc func showKeyboard() {
        let a = UIAlertController(title: "Bàn phím", message: nil, preferredStyle: .actionSheet)
        a.addAction(UIAlertAction(title: "Gõ chữ", style: .default) { _ in
            self.hiddenField.text = " "
            self.hiddenField.becomeFirstResponder()
        })
        for (title, key) in [("Enter", "Return"), ("Esc", "Escape"), ("Tab", "Tab"),
                             ("⬅", "Left"), ("➡", "Right"), ("⬆", "Up"), ("⬇", "Down"),
                             ("Space", "space"), ("F5", "F5")] {
            a.addAction(UIAlertAction(title: title, style: .default) { _ in
                self.send(["type": "key", "key": key])
            })
        }
        a.addAction(UIAlertAction(title: "Đóng", style: .cancel))
        a.popoverPresentationController?.sourceView = view
        present(a, animated: true)
    }
    func textField(_ textField: UITextField, shouldChangeCharactersIn range: NSRange, replacementString string: String) -> Bool {
        if string.isEmpty {
            send(["type": "key", "key": "BackSpace"])
        } else if string == "\n" {
            send(["type": "key", "key": "Return"])
        } else {
            send(["type": "text", "text": string])
        }
        return false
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
