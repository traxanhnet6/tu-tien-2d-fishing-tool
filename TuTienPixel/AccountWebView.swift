import UIKit
import WebKit
import UserNotifications

/// Một ô tài khoản: WKWebView riêng (WKWebsiteDataStore riêng từng ô),
/// nhúng tool Tu Tiên Pixel + cầu GM_xmlhttpRequest qua native,
/// giao diện máy tính (viewport 1280 thu vừa ô).
final class AccountWebView: UIView, WKNavigationDelegate, WKScriptMessageHandler {

    static let gameURL = URL(string: "https://tutienpixel.online/?choi")!
    static let desktopWidth: CGFloat = 1280

    private(set) var webView: WKWebView!
    let slotIndex: Int
    private let storeID: UUID
    // v6: session riêng của ô cho cầu GM fetch — đi qua proxy của ô (nếu có)
    // giống webview, để tool (key.txt...) cũng ra cùng IP với game.
    private var fetchSession: URLSession?
    // Chống nháy (v3): chỉ áp lại viewport khi bề rộng ô thật sự đổi.
    private var lastAppliedWidth: CGFloat = 0
    private var lastAppliedScale: CGFloat = 0
    private var viewportApplyScheduled = false
    // Tiết kiệm pin: nhịp rAF mong muốn (ms), 0 = đầy đủ, <0 = tạm dừng vẽ.
    // v4: bóp sẵn ngay từ lúc tạo ô (không chờ didFinish mới bóp).
    private(set) var desiredRafMs: Int
    private var appliedRafMs: Int = -1
    // v4: tải trang lệch nhau từng ô để giảm đỉnh tải lúc mở app.
    private var pendingLoadDelay: TimeInterval
    // v9 (10 tính năng Bui chọn 23:45 ngày 2026-11-29):
    // - nhãn tên ô (tính năng 2), nhãn đóng băng (tính năng 9)
    // - watchdog đứng hình tự tải lại (tính năng 4) + cảnh báo đăng xuất (7)
    // - tự đăng nhập Keychain (tính năng 6), trạng thái ô (tính năng 10)
    private let nameLabel = UILabel()
    private let frozenLabel = UILabel()
    private(set) var isFrozen = false
    private(set) var statusText = "đang tải"
    var onStatusChanged: (() -> Void)?
    private var pageLoaded = false
    private var lastFrameCount = -1
    private var stuckChecks = 0
    private var lastPageState = ""
    private var autoLoginTried = false
    private var watchdogTimer: Timer?

    init(slotIndex: Int, initialRafMs: Int = 200, loadDelay: TimeInterval = 0) {
        self.slotIndex = slotIndex
        self.desiredRafMs = initialRafMs
        self.pendingLoadDelay = loadDelay
        // UUID bền theo ô để mỗi ô giữ đăng nhập riêng qua các lần mở app.
        let key = "ttpx.slot.\(slotIndex).storeID"
        if let saved = UserDefaults.standard.string(forKey: key), let uuid = UUID(uuidString: saved) {
            self.storeID = uuid
        } else {
            let uuid = UUID()
            UserDefaults.standard.set(uuid.uuidString, forKey: key)
            self.storeID = uuid
        }
        super.init(frame: .zero)
        // v9: nhãn tên ô (góc trái trên) + nhãn đóng băng (giữa ô).
        nameLabel.font = .systemFont(ofSize: 10, weight: .bold)
        nameLabel.textColor = .white
        nameLabel.backgroundColor = UIColor.black.withAlphaComponent(0.55)
        nameLabel.text = "Ô \(slotIndex + 1)"
        frozenLabel.font = .systemFont(ofSize: 13, weight: .bold)
        frozenLabel.textColor = .white
        frozenLabel.backgroundColor = UIColor.black.withAlphaComponent(0.6)
        frozenLabel.text = "ĐÃ ĐÓNG BĂNG"
        frozenLabel.textAlignment = .center
        frozenLabel.isHidden = true
        buildWebView()
        // v9: watchdog 30s — đứng hình tự tải lại + cảnh báo đăng xuất +
        // cập nhật trạng thái ô cho thanh trên.
        watchdogTimer = Timer.scheduledTimer(withTimeInterval: 30, repeats: true) { [weak self] _ in
            self?.watchdogTick()
        }
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    deinit {
        fetchSession?.invalidateAndCancel()
        watchdogTimer?.invalidate()
    }

    private func buildWebView() {
        let config = WKWebViewConfiguration()
        let store = WKWebsiteDataStore(forIdentifier: storeID)
        // v6: proxy riêng của ô — đặt TRƯỚC khi webview tải trang (đổi proxy
        // giữa chừng làm đứt mạng đang chạy). Không có proxy thì danh sách
        // rỗng = đi thẳng như cũ.
        if let proxy = ProxyStore.makeProxyConfiguration(slot: slotIndex) {
            store.proxyConfigurations = [proxy]
        } else {
            store.proxyConfigurations = []
        }
        config.websiteDataStore = store
        config.allowsInlineMediaPlayback = true

        // Session fetch của ô theo cùng proxy (dựng lại mỗi lần buildWebView
        // để khớp cấu hình proxy hiện tại).
        fetchSession?.invalidateAndCancel()
        fetchSession = ProxyStore.makeSession(slot: slotIndex)

        let ucc = config.userContentController
        ucc.add(self, name: "ttpxNative")
        // Shim GM_* chạy trong page world, trước tool.
        ucc.addUserScript(WKUserScript(source: Self.gmShimJS,
                                       injectionTime: .atDocumentStart,
                                       forMainFrameOnly: true,
                                       in: .page))
        // Shim bóp rAF tiết kiệm pin, chạy trước tool. v4: nhúng sẵn nhịp ban
        // đầu của ô này vào shim để bóp ngay từ khung hình đầu tiên (v3 để 0
        // = đầy đủ cho tới didFinish → mọi ô vẽ 60fps lúc tải → nóng máy).
        ucc.addUserScript(WKUserScript(source: Self.powerShimJS(initialMs: desiredRafMs),
                                       injectionTime: .atDocumentStart,
                                       forMainFrameOnly: true,
                                       in: .page))
        // v7: giả lập môi trường máy tính NGAY documentStart (trước mọi mã
        // game): game quyết định "điện thoại" qua matchMedia("(pointer:
        // coarse)") + min(screen.width, screen.height) <= 500 (Quality.phone
        // trong client — khóa 30fps + hạ đồ họa), và xếp loại nền tảng qua
        // maxTouchPoints. WKWebView iPhone luôn báo pointer coarse + màn
        // 390pt nên dù viewport 1280 game vẫn chạy chế độ điện thoại.
        // Giả lập: pointer fine / hover hover / maxTouchPoints 0 / screen
        // 1280x720. KHÔNG đụng 'ontouchstart' — Input.mode vẫn "touch" để
        // các nút cảm ứng (Auto/Phi Hành/Chạy) mà tool bấm vẫn còn nguyên.
        ucc.addUserScript(WKUserScript(source: Self.desktopSpoofJS,
                                       injectionTime: .atDocumentStart,
                                       forMainFrameOnly: true,
                                       in: .page))
        // v4: ép viewport máy tính ngay documentStart (trước khi game chốt cỡ
        // canvas) — scale tính từ innerWidth lúc chưa có meta (= bề rộng ô).
        // v7/v8: script khẳng định lại meta vì trang game có meta
        // viewport riêng (width=device-width) chèn sau có thể đè meta của ta.
        ucc.addUserScript(WKUserScript(source: Self.viewportScriptJS,
                                       injectionTime: .atDocumentStart,
                                       forMainFrameOnly: true,
                                       in: .page))
        // Tool chạy ở documentEnd, page world (thấy biến của game như Tampermonkey).
        let toolJS = ToolManager.shared.toolJS
        if !toolJS.isEmpty {
            ucc.addUserScript(WKUserScript(source: toolJS,
                                           injectionTime: .atDocumentEnd,
                                           forMainFrameOnly: true,
                                           in: .page))
        }

        webView = WKWebView(frame: bounds, configuration: config)
        // v8: nền đen khớp app — lúc đang tải không lóe trắng, ô trống nhìn
        // rõ là đang tải chứ không phải hình trắng.
        webView.backgroundColor = .black
        webView.navigationDelegate = self
        // v10: KHÔNG dùng autoresizing — layoutSubviews tự đặt khung nội bộ
        // rộng 1280pt rồi thu nhỏ cả webview bằng transform (xem
        // applyDesktopViewport). Neo transform ở góc trái-trên.
        webView.layer.anchorPoint = CGPoint(x: 0, y: 0)
        webView.scrollView.bounces = false
        // Chống nháy (v3): bàn phím hiện/ẩn không đổi inset → không thêm lượt
        // layout; tắt pinch để chạm không phóng to trang.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        // v10: khóa zoom của scrollView ở 1 — tỉ lệ hiển thị do transform
        // quyết định, WebKit không tự phóng/thu thêm.
        webView.scrollView.minimumZoomScale = 1
        webView.scrollView.maximumZoomScale = 1
        webView.scrollView.zoomScale = 1
        // Webview mới → quên scale/nhịp rAF đã áp của webview cũ.
        lastAppliedWidth = 0
        lastAppliedScale = 0
        appliedRafMs = -1
        webView.customUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
        addSubview(webView)
        // v9: nhãn luôn nằm trên webview (kể cả sau khi dựng lại webview).
        addSubview(nameLabel)
        addSubview(frozenLabel)
        // v4: tải lệch nhau từng ô (ô sau chậm hơn 400ms) để 4–6 webview
        // không cùng tải game một lúc gây nóng máy ngay khi mở app.
        let delay = pendingLoadDelay
        pendingLoadDelay = 0
        if delay > 0 {
            let wv = webView!
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak wv] in
                wv?.load(URLRequest(url: Self.gameURL))
            }
        } else {
            webView.load(URLRequest(url: Self.gameURL))
        }
    }

    /// Dựng lại webview với tool mới (sau khi ToolManager tải bản mới).
    func rebuildWithCurrentTool() {
        webView.stopLoading()
        webView.removeFromSuperview()
        buildWebView()
        setNeedsLayout()
    }

    func reload() { webView.reload() }

    override func layoutSubviews() {
        super.layoutSubviews()
        applyDesktopViewport()
        // v9: vị trí nhãn tên ô + nhãn đóng băng.
        let nameW = min(bounds.width - 8, 160)
        nameLabel.frame = CGRect(x: 4, y: 4, width: nameW, height: 16)
        frozenLabel.frame = CGRect(x: (bounds.width - 150) / 2, y: (bounds.height - 24) / 2, width: 150, height: 24)
    }

    /// Giao diện máy tính (v10 — sửa theo cơ chế, ảnh Bui 00:00 ngày
    /// 2026-11-30 cho thấy v9 vẫn hiện giao diện điện thoại):
    ///
    /// Cơ chế gốc: game chốt cỡ canvas + bố cục theo `window.innerWidth`
    /// (Renderer.resize trong client). WKWebView trên iPhone: meta viewport
    /// đặt bằng JS sau khi trang tải KHÔNG được WebKit áp lại ổn định —
    /// meta `width=device-width` sẵn trong HTML của game thắng, innerWidth
    /// vẫn ~390 → bố cục điện thoại dọc, nút cảm ứng to. Các lần trước đều
    /// sửa ở tầng meta/matchMedia (v4 ghim scale vào meta, v7 giả lập
    /// matchMedia + screen, v9 bỏ observer giữ meta) nên đều hụt: meta đặt
    /// sau tải không ăn.
    ///
    /// Cách v10 (tầng native, không phụ thuộc meta): cho WKWebView khung
    /// nội bộ rộng đúng 1280pt (bounds.width = 1280) rồi thu nhỏ toàn bộ
    /// webview bằng transform scale = bề rộng ô ÷ 1280. innerWidth luôn
    /// bằng 1280 bất kể meta nào thắng → game luôn bố cục giao diện máy
    /// tính 1280, thu vừa ô như APK. Meta JS chỉ còn vai trò dự phòng
    /// (width=1280, scale=1) cho khớp khung nội bộ.
    func applyDesktopViewport() {
        let cellW = bounds.width
        let cellH = bounds.height
        guard cellW > 10, cellH > 10 else { return }
        let scale = cellW / Self.desktopWidth
        let innerH = cellH / scale
        // Chỉ đặt lại khi cỡ ô đổi thật (>1pt) để không làm game resize thừa.
        let target = CGSize(width: Self.desktopWidth, height: innerH)
        if abs(webView.bounds.width - target.width) > 1 || abs(webView.bounds.height - target.height) > 1
            || abs(webView.transform.a - scale) > 0.0005 {
            webView.transform = .identity
            webView.bounds = CGRect(origin: .zero, size: target)
            webView.layer.position = .zero
            webView.transform = CGAffineTransform(scaleX: scale, y: scale)
        }
        lastAppliedWidth = cellW
        lastAppliedScale = scale
    }

    /// Dự phòng: khẳng định meta viewport width=1280, scale=1 (khớp khung
    /// nội bộ 1280pt) ở mốc tải xong — không còn gánh việc ép bố cục như
    /// v4–v9, chỉ để WebKit không tự suy scale khác.
    private func assertViewportMeta() {
        let js = """
        (function(){
          var content = 'width=1280, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
          var metas = document.querySelectorAll('meta[name="viewport"]');
          var m = metas.length ? metas[0] : null;
          if (!m) { m = document.createElement('meta'); m.name = 'viewport'; (document.head || document.documentElement).appendChild(m); }
          if (m.content !== content) m.content = content;
          for (var i = 1; i < metas.length; i++) { try { metas[i].remove(); } catch(e){} }
        })();
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    /// Tiết kiệm pin: bóp nhịp requestAnimationFrame của trang qua shim.
    /// rafMs = 0: đầy đủ (ô đang chọn); 200: ~5fps (ô chưa chọn, v4 bóp mạnh
    /// hơn v3 100ms); 1000: ~1fps (lưới thu nhỏ — vẽ gần như dừng hẳn nhưng
    /// vòng game còn sống); <0: tạm dừng vẽ hẳn (shim giữ callback trong hàng
    /// đợi, đặt lại >=0 + kick là chạy tiếp).
    func setPowerMode(rafMs: Int) {
        desiredRafMs = rafMs
        guard rafMs != appliedRafMs else { return }
        appliedRafMs = rafMs
        webView.evaluateJavaScript("window.__ttpxRafMs = \(rafMs); if (window.__ttpxKick) window.__ttpxKick();", completionHandler: nil)
    }

    // MARK: - WKNavigationDelegate

    // v7: tài liệu mới (tải lại/chuyển trang) → quên scale đã áp của tài
    // liệu cũ. v10: khung nội bộ 1280 do native giữ (transform) nên tài
    // liệu mới vẫn innerWidth=1280; chỉ cần khẳng định lại meta dự phòng.
    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        lastAppliedWidth = 0
        lastAppliedScale = 0
        applyDesktopViewport()
        assertViewportMeta()
        // v9: tài liệu mới → đặt lại trạng thái watchdog/tự đăng nhập.
        pageLoaded = false
        lastFrameCount = -1
        stuckChecks = 0
        autoLoginTried = false
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loadFailRetries = 0
        pageLoaded = true
        // v9: tự đăng nhập (nếu ô có lưu tài khoản/mật khẩu Keychain) —
        // chờ 1,5s cho form đăng nhập hiện rồi mới điền.
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
            self?.tryAutoLogin()
        }
        // v12 (lệnh Bui 00:43 ngày 2026-11-30): mã mở khóa đã nhập ở màn
        // hình chính (lưu UserDefaults) tự áp cho ô này khi trang tải xong
        // — ô mới dựng/tải lại không phải nhập lại. Ô đã mở khóa thì JS
        // trả "already" và không bấm gì thêm; tool vẫn tự kiểm mã với
        // server như thường (mã sai/đã đổi ngày thì tool vẫn khóa).
        if let saved = UserDefaults.standard.string(forKey: "ttpx.keyCode"),
           AccountWebView.normalizeKeyCode(saved).count == 6 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
                self?.applyKeyCode(saved)
            }
        }
        // v8: native chốt cuối — quên scale đã áp rồi áp lại theo bề rộng ô
        // thật. v10: chốt lại khung nội bộ 1280 + transform + meta dự phòng.
        lastAppliedWidth = 0
        lastAppliedScale = 0
        applyDesktopViewport()
        assertViewportMeta()
        // Trang tải lại → shim rAF về nhịp nhúng sẵn lúc dựng webview; áp lại
        // nhịp mong muốn hiện tại (có thể đã đổi do chọn ô/thu nhỏ).
        appliedRafMs = -1
        setPowerMode(rafMs: desiredRafMs)
    }

    // v8: tải trang lỗi (mạng chập chờn/proxy) → tự tải lại sau 2s, tối đa
    // 3 lần liên tiếp, thay vì để ô trắng/đen trống không hồi phục.
    private var loadFailRetries = 0
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        scheduleLoadRetry(webView)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        scheduleLoadRetry(webView)
    }
    private func scheduleLoadRetry(_ webView: WKWebView) {
        guard loadFailRetries < 3 else { return }
        loadFailRetries += 1
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak webView] in
            webView?.load(URLRequest(url: Self.gameURL))
        }
    }

    // MARK: - v9: tên ô / đóng băng / chụp hình / watchdog / tự đăng nhập

    /// Tính năng 2: tên + ghi chú từng ô (lưu ở ViewController/UserDefaults).
    func setNameNote(name: String, note: String) {
        let base = name.isEmpty ? "Ô \(slotIndex + 1)" : name
        nameLabel.text = note.isEmpty ? base : "\(base) · \(note)"
    }

    /// Tính năng 9: đóng băng ô — dừng vẽ hẳn (rAF <0, shim giữ callback),
    /// dồn sức cho các ô còn lại khi máy nóng. Watchdog bỏ qua ô đóng băng.
    func setFrozen(_ frozen: Bool) {
        isFrozen = frozen
        frozenLabel.isHidden = !frozen
        if frozen {
            setPowerMode(rafMs: -1)
            statusText = "đã đóng băng"
            onStatusChanged?()
        }
    }

    /// Tính năng 5: chụp màn hình ô (native lưu vào Ảnh ở ViewController).
    func snapshot(completion: @escaping (UIImage?) -> Void) {
        let cfg = WKSnapshotConfiguration()
        webView.takeSnapshot(with: cfg) { img, _ in completion(img) }
    }

    private static func jsonString(_ s: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [s]),
              let text = String(data: data, encoding: .utf8) else { return "\"\"" }
        // text = ["..."] → bỏ ngoặc vuông, giữ chuỗi JSON đã escape.
        return String(text.dropFirst().dropLast())
    }

    /// Tính năng 6: tự đăng nhập từng ô. Tài khoản/mật khẩu chỉ nhập trong
    /// app (màn hình Đăng nhập) và lưu Keychain — không nhận qua chat.
    /// Điền form bằng JS: ô mật khẩu hiện thì điền ô tài khoản (text/email
    /// đầu tiên nhìn thấy) + mật khẩu, rồi bấm nút "Đăng nhập"/"Vào game".
    func tryAutoLogin() {
        guard pageLoaded, !autoLoginTried else { return }
        let user = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slotIndex).user") ?? ""
        let pass = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slotIndex).pass") ?? ""
        guard !user.isEmpty, !pass.isEmpty else { return }
        let js = """
        (function(){
          function vis(el){ if(!el) return false; var r=el.getBoundingClientRect(); return r.width>0 && r.height>0; }
          function setVal(el, v){
            try {
              var desc = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value');
              if (desc && desc.set) desc.set.call(el, v); else el.value = v;
            } catch(e){ el.value = v; }
            el.dispatchEvent(new Event('input', {bubbles:true}));
            el.dispatchEvent(new Event('change', {bubbles:true}));
          }
          var pw = document.querySelector('input[type="password"]');
          if (!vis(pw)) return 'noform';
          var inputs = Array.prototype.slice.call(document.querySelectorAll('input'));
          var user = null;
          for (var i=0;i<inputs.length;i++){
            var el=inputs[i]; if (el===pw || !vis(el)) continue;
            var t=(el.type||'text').toLowerCase();
            if (t==='text'||t==='email'||t==='tel') { user=el; break; }
          }
          if (user) setVal(user, \(Self.jsonString(user)));
          setVal(pw, \(Self.jsonString(pass)));
          var btns = Array.prototype.slice.call(document.querySelectorAll('button, input[type="submit"], a, div, span'));
          for (var j=0;j<btns.length;j++){
            var b=btns[j]; var txt=(b.textContent||b.value||'').trim().toLowerCase();
            if (vis(b) && (txt.indexOf('đăng nhập')>=0 || txt.indexOf('vào game')>=0 || txt==='login')) { b.click(); return 'clicked'; }
          }
          return 'filled';
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            let r = result as? String ?? ""
            if r == "clicked" || r == "filled" { self?.autoLoginTried = true }
        }
    }

    /// Tính năng 4 + 7 + 10: mỗi 30s đọc bộ đếm khung hình + trạng thái
    /// trang. Đứng hình 2 nhịp liên tiếp (60s không khung mới) → tự tải
    /// lại. Đang trong game mà rơi về form đăng nhập → thông báo cục bộ.
    private func watchdogTick() {
        guard pageLoaded, !isFrozen else { return }
        let js = """
        (function(){
          function vis(el){ if(!el) return false; var r=el.getBoundingClientRect(); return r.width>0 && r.height>0; }
          var pw=document.querySelector('input[type="password"]');
          var hud=document.querySelector('#hud-map')||document.querySelector('#hud-pos');
          var mapEl=document.querySelector('#hud-map');
          var realmEl=document.querySelector('#hud-realm');
          return { fc: window.__ttpxFrameCount||0,
                   state: vis(pw) ? 'login' : (hud ? 'game' : 'other'),
                   map: mapEl ? (mapEl.textContent||'').trim() : '',
                   realm: realmEl ? (realmEl.textContent||'').trim() : '' };
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            guard let self = self, let dict = result as? [String: Any] else { return }
            let fc = (dict["fc"] as? NSNumber)?.intValue ?? -1
            let state = dict["state"] as? String ?? "other"
            let map = dict["map"] as? String ?? ""
            let realm = dict["realm"] as? String ?? ""
            // Trạng thái ô cho thanh trên (tính năng 10).
            if state == "game" {
                var parts: [String] = []
                if !map.isEmpty { parts.append(map) }
                if !realm.isEmpty { parts.append(realm) }
                self.statusText = parts.isEmpty ? "trong game" : parts.joined(separator: " · ")
            } else if state == "login" {
                self.statusText = "chưa đăng nhập"
                self.tryAutoLogin()
            } else {
                self.statusText = "đang tải"
            }
            // Cảnh báo đăng xuất/văng game (tính năng 7).
            if self.lastPageState == "game" && state == "login" {
                self.notifyLoggedOut()
            }
            self.lastPageState = state
            // Đứng hình → tự tải lại (tính năng 4).
            if fc >= 0 {
                if fc == self.lastFrameCount {
                    self.stuckChecks += 1
                } else {
                    self.stuckChecks = 0
                }
                self.lastFrameCount = fc
                if self.stuckChecks >= 2 {
                    self.stuckChecks = 0
                    self.pageLoaded = false
                    self.webView.load(URLRequest(url: Self.gameURL))
                }
            }
            self.onStatusChanged?()
        }
    }

    /// v9 (lệnh 23:47): nhịp tim từ KeepAliveManager — chạm vào JS của ô
    /// mỗi 25s để vòng timer của tool/game không bị WebKit đóng băng hẳn
    /// khi tắt màn hình (cố gắng tối đa, iOS vẫn có thể đóng băng vẽ/rAF).
    func heartbeatPoke() {
        webView.evaluateJavaScript("window.__ttpxHeartbeat = Date.now();", completionHandler: nil)
        // v10 (lệnh Bui 00:05 ngày 2026-11-30): chạm nhẹ định kỳ theo nhịp
        // tim 25s để game luôn có hoạt động, tránh bị văng phiên vì đứng
        // yên khi tắt màn hình. Chỉ chạm khi trang đang ẩn (tắt màn
        // hình/ra nền) để không cắt đường đi của tool lúc đang chạy tiền
        // cảnh; chạm đúng tâm canvas — camera bám nhân vật nên tâm màn
        // hình ~ ô nhân vật đang đứng, lệnh đi tới chính ô đó coi như
        // đứng yên, không kéo nhân vật đi chỗ khác.
        // GIỚI HẠN: iOS tắt màn hình đóng băng trang thì JS này không chạy
        // được, chạm không tới game — cách chắc vẫn là giữ màn hình sáng.
        let tapJS = """
        (function(){
          try {
            if (!document.hidden && document.visibilityState !== 'hidden') return;
            var cv = document.querySelector('canvas');
            if (!cv) return;
            var r = cv.getBoundingClientRect();
            var x = r.left + r.width / 2, y = r.top + r.height / 2;
            function fire(type){
              var t;
              try { t = new Touch({identifier: 1, target: cv, clientX: x, clientY: y}); } catch(e) { t = null; }
              var ev;
              if (t) {
                ev = new TouchEvent(type, {touches: type === 'touchend' ? [] : [t],
                  targetTouches: type === 'touchend' ? [] : [t],
                  changedTouches: [t], bubbles: true, cancelable: true});
              } else {
                ev = new MouseEvent(type === 'touchstart' ? 'mousedown' : 'mouseup',
                  {clientX: x, clientY: y, bubbles: true, cancelable: true});
              }
              cv.dispatchEvent(ev);
            }
            fire('touchstart');
            setTimeout(function(){ fire('touchend'); }, 60);
            window.__ttpxLastTap = Date.now();
          } catch(e) {}
        })();
        """
        webView.evaluateJavaScript(tapJS, completionHandler: nil)
    }

    /// v10 (lệnh Bui 00:03 ngày 2026-11-30): bảng chọn nhanh chế độ tool —
    /// gọi hàm bắt đầu chế độ của tool trong ô này qua cầu native
    /// (`window.__ttpxTool.startX()` do tool phơi ra ở page world).
    /// apiName là tên hàm trong __ttpxApi (vd "startSchedule").
    func startToolMode(apiName: String) {
        let safe = apiName.filter { $0.isLetter || $0.isNumber }
        guard !safe.isEmpty else { return }
        let js = "try { var a = window.__ttpxTool; if (a && typeof a.\(safe) === 'function') { a.\(safe)(); 'ok'; } else { 'noapi'; } } catch(e) { 'err'; }"
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    /// v13 (lệnh Bui 07:33 + 07:34 ngày 2026-11-30): áp cài đặt tổ đội
    /// rùa vào ô này qua cầu native — danh sách tên nhóm, vai
    /// (leader/member/auto), khu farm trong miếu (0 = tự động vắng nhất,
    /// 1–20 chọn tay), điểm neo cố định làng Khu 15 cạnh NPC Vạn Bảo
    /// Phường (`ruaRallySet('village')` — tan_vien 12,22) để mọi acc tập
    /// hợp đúng điểm neo rồi mới mời nhau; `start` thì chạy luôn
    /// `startRua()`. Tool chưa chạy → thử lại tối đa 6 lần cách 2s.
    func applyTurtleParty(names: String, role: String, zone: Int, start: Bool,
                          attemptsLeft: Int = 6, completion: ((String) -> Void)? = nil) {
        let safeRole = ["leader", "member", "auto"].contains(role) ? role : "auto"
        let safeZone = (zone >= 0 && zone <= 20) ? zone : 0
        let namesJSON = (try? JSONSerialization.data(withJSONObject: [names]))
            .flatMap { String(data: $0, encoding: .utf8) } ?? "[\"\"]"
        let namesLiteral = String(namesJSON.dropFirst().dropLast())
        let js = """
        (function(){
          try {
            var a = window.__ttpxTool;
            if (!a) return 'notool';
            a.ruaNamesSet(\(namesLiteral));
            a.ruaRoleSet('\(safeRole)');
            a.ruaZoneSet(\(safeZone));
            a.ruaRallySet('village');
            \(start ? "a.startRua();" : "")
            return 'ok';
          } catch(e){ return 'err'; }
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            let r = result as? String ?? "err"
            if r == "notool" && attemptsLeft > 1 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
                    self?.applyTurtleParty(names: names, role: safeRole, zone: safeZone,
                                           start: start, attemptsLeft: attemptsLeft - 1,
                                           completion: completion)
                }
            } else {
                completion?(r)
            }
        }
    }

    // MARK: - v12: mã mở khóa tool nhập từ màn hình chính (lệnh Bui 00:43 ngày 2026-11-30)

    /// Chuẩn hóa mã khóa như tool (keyNorm): bỏ khoảng trắng, viết hoa,
    /// chỉ giữ chữ/số, đúng 6 ký tự mới hợp lệ.
    static func normalizeKeyCode(_ raw: String) -> String {
        let filtered = raw.uppercased().filter { $0.isLetter || $0.isNumber }
        return String(filtered.prefix(6))
    }

    /// Áp mã mở khóa vào ô này bằng đúng cơ chế mã khóa sẵn có của tool:
    /// dựng bảng tool nếu chưa có (`__ttpxTool.buildPanel()`), điền ô
    /// `#ttpx-key-input` rồi bấm nút `#ttpx-key-unlock` — tool tự tải
    /// key.txt từ server tool qua cầu native (GM_xmlhttpRequest →
    /// ttpxNative), so khớp mã ngày, đúng thì tự lưu localStorage
    /// `ttpx_key_v1` kèm ngày VN. Native không tự phán đúng/sai.
    /// Tool chưa chạy/bảng chưa dựng được → thử lại tối đa 6 lần cách 2s.
    /// completion nhận: "clicked" (đã bấm mở khóa), "already" (ô đã mở
    /// khóa — tool disable ô nhập khi keyUnlocked), "notool"/"nopanel"/"err".
    func applyKeyCode(_ code: String, attemptsLeft: Int = 6, completion: ((String) -> Void)? = nil) {
        let safe = Self.normalizeKeyCode(code)
        guard safe.count == 6 else { completion?("err"); return }
        let js = """
        (function(){
          try {
            var a = window.__ttpxTool;
            if (!a) return 'notool';
            if (!document.querySelector('#ttpx-panel')) { try { a.buildPanel(); } catch(e){} }
            var inp = document.querySelector('#ttpx-key-input');
            var btn = document.querySelector('#ttpx-key-unlock');
            if (!inp || !btn) return 'nopanel';
            if (inp.disabled) return 'already';
            inp.value = '\(safe)';
            inp.dispatchEvent(new Event('input', {bubbles:true}));
            inp.dispatchEvent(new Event('change', {bubbles:true}));
            btn.click();
            return 'clicked';
          } catch(e){ return 'err'; }
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            let r = result as? String ?? "err"
            if (r == "notool" || r == "nopanel") && attemptsLeft > 1 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
                    self?.applyKeyCode(safe, attemptsLeft: attemptsLeft - 1, completion: completion)
                }
            } else {
                completion?(r)
            }
        }
    }

    /// Đọc trạng thái mã khóa của ô từ chữ tool vẽ ở `#ttpx-key-status`
    /// ("Đã mở khóa hôm nay" / "Đang khóa — nhập mã khóa 6 ký tự của hôm
    /// nay" / "Mã sai — ..."). Trả "" nếu bảng tool chưa dựng.
    func readKeyStatus(completion: @escaping (String) -> Void) {
        let js = "(function(){ var el = document.querySelector('#ttpx-key-status'); return el ? (el.textContent || '').trim() : ''; })()"
        webView.evaluateJavaScript(js) { result, _ in
            completion(result as? String ?? "")
        }
    }

    private func notifyLoggedOut() {
        let content = UNMutableNotificationContent()
        content.title = "Tu Tiên Pixel"
        content.body = "Ô \(slotIndex + 1) đã bị đăng xuất / văng game."
        content.sound = .default
        let req = UNNotificationRequest(identifier: "ttpx.logout.\(slotIndex).\(Int(Date().timeIntervalSince1970))",
                                        content: content, trigger: nil)
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
    }

    // MARK: - Cầu native: fetch cho GM_xmlhttpRequest (qua CSP của trang game)

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "ttpxNative",
              let body = message.body as? [String: Any],
              let action = body["action"] as? String, action == "fetch",
              let urlStr = body["url"] as? String, let url = URL(string: urlStr),
              let id = body["id"] as? String else { return }

        var req = URLRequest(url: url)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 30
        if let method = body["method"] as? String { req.httpMethod = method }
        if let dataStr = body["data"] as? String { req.httpBody = dataStr.data(using: .utf8) }
        if let headers = body["headers"] as? [String: String] {
            for (k, v) in headers { req.setValue(v, forHTTPHeaderField: k) }
        }

        (fetchSession ?? URLSession.shared).dataTask(with: req) { [weak self] data, response, error in
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            let text = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
            let payload: [String: Any] = [
                "id": id,
                "status": status,
                "responseText": text,
                "error": error?.localizedDescription ?? ""
            ]
            guard let jsonData = try? JSONSerialization.data(withJSONObject: payload),
                  let json = String(data: jsonData, encoding: .utf8) else { return }
            DispatchQueue.main.async {
                self?.webView.evaluateJavaScript("window.__ttpxFetchDone(\(json));", completionHandler: nil)
            }
        }.resume()
    }

    // MARK: - Shim GM_* (Tampermonkey API tối thiểu cho tool)

    static let gmShimJS = """
    (function(){
      if (window.__ttpxShim) return; window.__ttpxShim = true;
      window.unsafeWindow = window;
      var cbs = {};
      window.__ttpxFetchDone = function(p){
        var cb = cbs[p.id]; if (!cb) return; delete cbs[p.id];
        var res = { status: p.status, statusText: '', responseText: p.responseText, response: p.responseText, readyState: 4 };
        if (p.error) { if (cb.onerror) cb.onerror(res); }
        else if (cb.onload) cb.onload(res);
      };
      window.GM_xmlhttpRequest = function(o){
        var id = 'f' + Date.now() + Math.random().toString(36).slice(2);
        cbs[id] = o;
        try {
          window.webkit.messageHandlers.ttpxNative.postMessage({
            action: 'fetch', id: id, url: o.url, method: o.method || 'GET',
            data: (typeof o.data === 'string') ? o.data : '', headers: o.headers || {}
          });
        } catch(e) { if (o.onerror) o.onerror({ status: 0, responseText: '' }); }
        return { abort: function(){} };
      };
      window.GM_getValue = function(k, d){ try { var v = localStorage.getItem('gm:' + k); return v === null ? d : JSON.parse(v); } catch(e){ return d; } };
      window.GM_setValue = function(k, v){ try { localStorage.setItem('gm:' + k, JSON.stringify(v)); } catch(e){} };
      window.GM_deleteValue = function(k){ try { localStorage.removeItem('gm:' + k); } catch(e){} };
      window.GM_addStyle = function(css){ var s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); return s; };
      window.GM_info = { script: { name: 'TuTienPixel iOS', version: 'ios1' } };
    })();
    """

    // MARK: - Shim bóp rAF tiết kiệm pin

    /// Bọc requestAnimationFrame: nhịp do native đặt qua `window.__ttpxRafMs`
    /// (0 = theo vsync như gốc; >0 = gộp callback chạy mỗi N ms bằng setTimeout;
    /// <0 = tạm dừng vẽ, giữ callback trong hàng đợi tới khi native đặt lại
    /// nhịp >= 0 rồi gọi `__ttpxKick`). Chỉ bóp rAF (vòng vẽ game), không đụng
    /// setTimeout/setInterval của tool. v4: nhịp ban đầu của ô được nhúng sẵn
    /// vào shim để bóp ngay từ khung hình đầu tiên, không chờ didFinish.
    static func powerShimJS(initialMs: Int) -> String {
        return """
        (function(){
          if (window.__ttpxPowerShim) return; window.__ttpxPowerShim = true;
          var origRAF = window.requestAnimationFrame.bind(window);
          window.__ttpxRafMs = \(initialMs);
          var pending = {}, nextId = 1, scheduled = false;
          function flush(ts){
            scheduled = false;
            // v9: đếm khung hình đã vẽ để watchdog native phát hiện đứng hình.
            window.__ttpxFrameCount = (window.__ttpxFrameCount || 0) + 1;
            var cbs = pending; pending = {};
            for (var k in cbs) { try { cbs[k](ts); } catch(e){} }
          }
          function schedule(){
            if (scheduled) return;
            var ms = window.__ttpxRafMs || 0;
            if (ms < 0) return;
            scheduled = true;
            if (ms > 0) setTimeout(function(){ flush(performance.now()); }, ms);
            else origRAF(flush);
          }
          window.__ttpxKick = function(){ if (Object.keys(pending).length) schedule(); };
          window.requestAnimationFrame = function(cb){ var id = nextId++; pending[id] = cb; schedule(); return id; };
          window.cancelAnimationFrame = function(id){ if (pending[id]) delete pending[id]; };
        })();
        """
    }

    // MARK: - Giả lập môi trường máy tính (v7)

    /// Game nhận diện điện thoại qua matchMedia("(pointer: coarse)") +
    /// min(screen.width, screen.height) <= 500 (Quality.phone — khóa 30fps
    /// + tự hạ đồ họa) và xếp loại nền tảng qua navigator.maxTouchPoints
    /// (Macintosh + maxTouchPoints>1 bị xếp iPad). WKWebView trên iPhone
    /// luôn báo pointer coarse + màn hình 390pt nên dù đã ép viewport 1280
    /// + UA Mac, game vẫn chạy chế độ điện thoại. Script này chạy
    /// documentStart, trước mọi mã game: bọc matchMedia (pointer fine /
    /// hover hover) + maxTouchPoints = 0 (v8 bỏ giả lập screen của v7 —
    /// matchMedia đã đủ tắt Quality.phone). Cố ý KHÔNG đụng 'ontouchstart'
    /// để Input.mode vẫn là "touch" — các nút cảm ứng
    /// (Auto/Phi Hành/Chạy/Tương Tác) mà tool bấm vẫn hiện như cũ.
    static let desktopSpoofJS = """
    (function(){
      if (window.__ttpxDesktopSpoof) return; window.__ttpxDesktopSpoof = true;
      try {
        var origMM = window.matchMedia.bind(window);
        window.matchMedia = function(q){
          var m = origMM(q);
          try {
            var s = String(q || '').toLowerCase();
            var want = null;
            if (s.indexOf('pointer: coarse') >= 0) want = false;
            else if (s.indexOf('pointer: fine') >= 0) want = true;
            else if (s.indexOf('hover: none') >= 0) want = false;
            else if (s.indexOf('hover: hover') >= 0) want = true;
            if (want !== null) Object.defineProperty(m, 'matches', { value: want, configurable: true });
          } catch(e){}
          return m;
        };
      } catch(e){}
      try { Object.defineProperty(navigator, 'maxTouchPoints', { get: function(){ return 0; }, configurable: true }); } catch(e){}
      // v8: BỎ giả lập screen 1280x720 của v7 — thừa (matchMedia pointer
      // coarse = false đã đủ làm Quality.phone = false) và là bề mặt lỗi
      // không cần thiết khi game dùng screen để tính cỡ canvas/DPR.
    })();
    """

    // MARK: - Viewport máy tính ngay documentStart (v4, giữ meta ở v7)

    /// Ép viewport width=1280, scale=1 ngay khi tài liệu mới bắt đầu.
    /// v10: khung nội bộ của webview đã rộng đúng 1280pt (native transform
    /// thu nhỏ khi hiển thị) nên meta chỉ cần width=1280 + scale=1 cho
    /// khớp — không còn tính scale theo innerWidth như v4–v9 (cách đó hụt
    /// trên máy thật: meta đặt sau tải không được WebKit áp lại, innerWidth
    /// vẫn ~390). Khẳng định có giới hạn rồi dừng (v8 bỏ MutationObserver
    /// toàn cây vì tranh chấp viewport lúc tải gây không lên hình).
    static let viewportScriptJS = """
    (function(){
      if (window.__ttpxViewportKeep) return; window.__ttpxViewportKeep = true;
      function assertMeta(){
        try {
          var content = 'width=1280, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
          var metas = document.querySelectorAll('meta[name="viewport"]');
          var m = metas.length ? metas[0] : null;
          if (!m) {
            m = document.createElement('meta'); m.name = 'viewport';
            (document.head || document.documentElement).appendChild(m);
          }
          if (m.content !== content) m.content = content;
          for (var i = 1; i < metas.length; i++) { try { metas[i].remove(); } catch(e){} }
        } catch(e){}
      }
      assertMeta();
      try {
        document.addEventListener('DOMContentLoaded', function(){ assertMeta(); setTimeout(assertMeta, 300); setTimeout(assertMeta, 1200); });
      } catch(e){}
    })();
    """
}
