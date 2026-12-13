import UIKit
import WebKit
import UserNotifications

/// Một ô tài khoản: WKWebView riêng (WKWebsiteDataStore riêng từng ô),
/// nhúng tool Tu Tiên Pixel + cầu GM_xmlhttpRequest qua native,
/// giao diện máy tính (viewport 1280 thu vừa ô).
final class AccountWebView: UIView, WKNavigationDelegate, WKScriptMessageHandler {

    // v27 (Bui bao 18:43 ngay 2026-12-08 man hinh client khong load trang):
    // game doi domain — tutienpixel.online gio chuyen huong thang sang
    // tutienpixel.online/?choi. Nap thang domain moi, bo nhip chuyen huong JS
    // (phien dang nhap/localStorage origin cu khong mang sang origin moi
    // nen co the phai dang nhap lai trong app).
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
    // Nhịp rAF mong muốn (ms): 0 = tốc độ gốc theo vsync, <0 = tạm dừng vẽ
    // (chỉ khi người dùng tự đóng băng ô). v14 (lệnh Bui 08:17 ngày
    // 2026-11-30): bỏ hẳn bóp khung hình — mặc định 0 cho mọi ô.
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
    // v29 (Bui báo 06:02 ngày 2026-12-09: 4 ô lỗi chứng nhận/URL/timeout
    // do proxy): lỗi tải trang nghi do proxy của ô thì báo lên
    // ViewController đổi proxy khác / về mạng thường ngay, không retry
    // vô ích với cùng proxy hỏng tới lần 5 như ảnh chụp.
    var onProxyLoadFailure: ((Int) -> Void)?
    private var proxyFailureReported = false
    private var pageLoaded = false
    private var lastFrameCount = -1
    private var stuckChecks = 0
    private var lastPageState = ""
    // v15 (lệnh Bui 08:19 ngày 2026-11-30): trạng thái tự đăng nhập —
    // số lần đã bấm đăng nhập trong lượt tải trang này (tối đa 3, tránh
    // spam khi sai mật khẩu), cờ dừng hẳn (đã vào game / lỗi xác thực
    // thật / cần mã bảo mật), dòng trạng thái riêng để báo lên thanh trên.
    private var autoLoginAttempts = 0
    private var autoLoginStopped = false
    private var autoLoginStatus = ""
    private var autoLoginUser = ""
    private var watchdogTimer: Timer?
    // v27: lop phu loi tai trang trong o (nguyen nhan + nut Tai lai) thay
    // canh den cam vinh vien khi het 3 lan thu lai nhu v26 tro ve truoc.
    private let errorOverlay = UIView()
    private let errorLabel = UILabel()
    private let retryButton = UIButton(type: .system)
    // v27: moc bat dau luot tai trang hien tai — watchdog dung de cuu ca
    // truong hop trang chua tai xong qua lau (truoc day watchdog chi chay
    // khi pageLoaded nen trang khong tai duoc thi khong ai cuu).
    private var loadStartedAt: Date?

    init(slotIndex: Int, initialRafMs: Int = 0, loadDelay: TimeInterval = 0) {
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
        // v27: lop phu loi (an mac dinh, hien khi tai trang loi).
        errorOverlay.backgroundColor = UIColor.black.withAlphaComponent(0.85)
        errorOverlay.isHidden = true
        errorLabel.font = .systemFont(ofSize: 13)
        errorLabel.textColor = .white
        errorLabel.textAlignment = .center
        errorLabel.numberOfLines = 0
        retryButton.setTitle("Tải lại", for: .normal)
        retryButton.titleLabel?.font = .systemFont(ofSize: 15, weight: .bold)
        retryButton.setTitleColor(.white, for: .normal)
        retryButton.backgroundColor = UIColor.systemBlue
        retryButton.layer.cornerRadius = 8
        retryButton.addTarget(self, action: #selector(retryLoadTapped), for: .touchUpInside)
        errorOverlay.addSubview(errorLabel)
        errorOverlay.addSubview(retryButton)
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
        proxyFailureReported = false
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
        ucc.addUserScript(WKUserScript(source: Self.gmShimJS(toolVersion: ToolManager.shared.toolVersion),
                                       injectionTime: .atDocumentStart,
                                       forMainFrameOnly: true,
                                       in: .page))
        // Shim rAF chạy trước tool: đếm khung hình cho watchdog + dừng vẽ
        // khi ô bị đóng băng. v14: nhịp nhúng sẵn luôn 0 (tốc độ gốc) —
        // bỏ bóp khung hình theo lệnh Bui 08:17 ngày 2026-11-30.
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
        addSubview(errorOverlay)
        // v4: tải lệch nhau từng ô (ô sau chậm hơn 400ms) để 4–6 webview
        // không cùng tải game một lúc gây nóng máy ngay khi mở app.
        let delay = pendingLoadDelay
        pendingLoadDelay = 0
        if delay > 0 {
            let wv = webView!
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self, weak wv] in
                guard let self = self, let wv = wv, wv === self.webView else { return }
                self.loadGame()
            }
        } else {
            loadGame()
        }
    }

    /// Dựng lại webview với tool mới (sau khi ToolManager tải bản mới).
    func rebuildWithCurrentTool() {
        webView.stopLoading()
        webView.removeFromSuperview()
        buildWebView()
        setNeedsLayout()
    }

    /// v27: nap trang game + ghi moc thoi gian cho watchdog cuu trang
    /// chua tai xong. Moi duong tai trang deu qua day.
    private func loadGame() {
        loadStartedAt = Date()
        webView.load(URLRequest(url: Self.gameURL))
    }

    func reload() {
        // v27: chua co trang nao (tai loi tu dau) thi reload() khong lam
        // gi — nap thang trang game; da co trang thi tai lai nhu cu.
        loadFailRetries = 0
        proxyFailureReported = false
        errorOverlay.isHidden = true
        if webView.url == nil {
            loadGame()
        } else {
            loadStartedAt = Date()
            webView.reload()
        }
    }

    /// v27: nut Tai lai tren lop phu loi — nap ngay, dat lai bo dem thu.
    @objc private func retryLoadTapped() {
        loadFailRetries = 0
        proxyFailureReported = false
        errorOverlay.isHidden = true
        statusText = "đang tải lại…"
        onStatusChanged?()
        loadGame()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        applyDesktopViewport()
        // v9: vị trí nhãn tên ô + nhãn đóng băng.
        let nameW = min(bounds.width - 8, 160)
        nameLabel.frame = CGRect(x: 4, y: 4, width: nameW, height: 16)
        frozenLabel.frame = CGRect(x: (bounds.width - 150) / 2, y: (bounds.height - 24) / 2, width: 150, height: 24)
        // v27: lop phu loi phu kin o, chu + nut can giua.
        errorOverlay.frame = bounds
        let ew = min(bounds.width - 32, 420)
        errorLabel.frame = CGRect(x: (bounds.width - ew) / 2, y: bounds.height / 2 - 70, width: ew, height: 80)
        retryButton.frame = CGRect(x: (bounds.width - 140) / 2, y: bounds.height / 2 + 20, width: 140, height: 44)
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

    /// Đặt nhịp requestAnimationFrame của trang qua shim.
    /// rafMs = 0: tốc độ gốc theo vsync (mọi ô, v14 bỏ bóp khung hình);
    /// <0: tạm dừng vẽ hẳn khi người dùng tự đóng băng ô (shim giữ callback
    /// trong hàng đợi, đặt lại >=0 + kick là chạy tiếp).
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
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        // v27: luot tai moi bat dau — watchdog tinh thoi gian tu moc nay.
        if loadStartedAt == nil { loadStartedAt = Date() }
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        lastAppliedWidth = 0
        lastAppliedScale = 0
        applyDesktopViewport()
        assertViewportMeta()
        // v9: tài liệu mới → đặt lại trạng thái watchdog/tự đăng nhập.
        pageLoaded = false
        lastFrameCount = -1
        stuckChecks = 0
        autoLoginAttempts = 0
        autoLoginStopped = false
        autoLoginStatus = ""
        autoLoginUser = ""
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loadFailRetries = 0
        proxyFailureReported = false
        loadStartedAt = nil
        errorOverlay.isHidden = true
        pageLoaded = true
        // v15: tự đăng nhập (nếu ô có lưu tài khoản/mật khẩu Keychain) —
        // form đăng nhập của game hiện sau khi game khởi tạo xong (không
        // cố định lúc didFinish) nên thử ở 3 mốc 1,5s/5s/10s; mỗi mốc tự
        // kiểm form đã hiện chưa, đã vào game thì dừng. Trần 3 lần bấm
        // trong một lượt tải trang (tránh spam khi sai mật khẩu).
        for delay in [1.5, 5.0, 10.0] {
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
                self?.tryAutoLogin()
            }
        }
        // v12 (lệnh Bui 00:43 ngày 2026-11-30) + v22 (lệnh 15:11 ngày
        // 2026-12-02): mã mở khóa đã nhập ở tầng app (lưu UserDefaults
        // `ttpx.keycode.v1`, đọc dự phòng khóa cũ `ttpx.keyCode`) tự áp
        // lại cho ô này mỗi lần trang tải xong — ô mới dựng/tải lại/dựng
        // lại do cập nhật tool đều không phải nhập lại (như hẹn giờ v17).
        // Ô đã mở khóa thì JS trả "already" và không bấm gì thêm; tool
        // vẫn tự kiểm mã với server như thường (mã sai/đã đổi ngày thì
        // tool vẫn khóa và poll ở applyKeyCode báo "wrong").
        let savedKey = AccountWebView.savedKeyCode()
        if savedKey.count == 6 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
                self?.applyKeyCode(savedKey)
            }
        }
        // v16 (lệnh Bui 13:42 ngày 2026-12-01): cài đặt tổ đội đã lưu ở
        // màn hình Cài đặt tổ đội (UserDefaults, dùng chung khóa với màn
        // Tổ đội rùa) tự áp cho ô này khi trang tải xong — tool đọc qua
        // ruaPartyPlan() khi chạy Auto Farm/Lịch trình/tổ đội rùa/Yên
        // Lãng/Huyết Xích (FIX-v2.0.58). Chỉ áp tên + vai, không đổi khu
        // farm rùa, không tự chạy chế độ nào. Chưa từng lưu thì bỏ qua
        // (không ghi đè cài đặt tool đã có trong localStorage của ô).
        if UserDefaults.standard.object(forKey: TurtlePartySettingsViewController.namesKey) != nil {
            let names = PartySettingsViewController.savedNames
            let role = PartySettingsViewController.savedRole(slotIndex)
            DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in
                self?.applyPartySettings(names: names, role: role)
            }
        }
        // v17 (lệnh Bui 18:44 ngày 2026-12-01): hẹn giờ đã lưu ở màn
        // hình Cài đặt tổ đội · Hẹn giờ tự áp cho ô này khi trang tải
        // xong (htSet, tool v2.0.60) — ô mới dựng/tải lại không phải
        // đặt lại. Chưa từng lưu thì bỏ qua (không ghi đè hẹn giờ tool
        // đã có trong localStorage của ô).
        if UserDefaults.standard.object(forKey: PartySettingsViewController.henGioKey) != nil {
            let configs = PartySettingsViewController.savedHenGio()
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
                self?.applyHenGio(configs: configs)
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

    // v8: tai trang loi (mang chap chon/proxy) -> tu tai lai.
    // v27 (Bui bao 18:43 ngay 2026-12-08): bo tran 3 lan roi den cam —
    // thu lai gian cach tang dan 2/4/8/15/30s roi lap 30s khong dung,
    // dong thoi hien lop phu loi (nguyen nhan + nut Tai lai) de Bui biet
    // o dang loi gi va bam tai lai ngay duoc. Loi huy dieu huong
    // (NSURLErrorCancelled, vd stopLoading/chuyen trang) khong tinh la
    // loi tai trang.
    private var loadFailRetries = 0
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        scheduleLoadRetry(webView, error: error)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        scheduleLoadRetry(webView, error: error)
    }
    /// v29: phân loại lỗi tải trang nghi do proxy của ô. Chứng nhận
    /// không hợp lệ / URL không hợp lệ / không tìm thấy host qua proxy
    /// là dấu proxy chặn giữa đường hoặc hỏng hẳn — đổi ngay lần đầu.
    /// Timeout/không kết nối được/mất kết nối: 2 lần liên tiếp mới đổi
    /// (tránh đổi oan vì mạng chập chờn một nhịp). Không có mạng hẳn
    /// (NSURLErrorNotConnectedToInternet) thì không đổ cho proxy.
    private func isProxySuspectError(_ nsError: NSError) -> Bool {
        guard ProxyStore.load(slot: slotIndex).isUsable else { return false }
        guard nsError.domain == NSURLErrorDomain else { return false }
        switch nsError.code {
        case NSURLErrorSecureConnectionFailed,          // -1200
             NSURLErrorServerCertificateHasBadDate,     // -1201
             NSURLErrorServerCertificateUntrusted,      // -1202
             NSURLErrorServerCertificateHasUnknownRoot, // -1203
             NSURLErrorServerCertificateNotYetValid,    // -1204
             NSURLErrorClientCertificateRejected,       // -1205
             NSURLErrorClientCertificateRequired,       // -1206
             NSURLErrorBadURL,                          // -1000
             NSURLErrorCannotFindHost:                  // -1003
            return true
        case NSURLErrorTimedOut,                        // -1001
             NSURLErrorCannotConnectToHost,             // -1004
             NSURLErrorNetworkConnectionLost,           // -1005
             NSURLErrorDNSLookupFailed:                 // -1006
            return loadFailRetries >= 1
        default:
            return false
        }
    }

    /// v29: báo lỗi proxy lên ViewController đúng 1 lần cho lượt tải này
    /// và hiện lớp phủ cho Bui biết ô đang đổi proxy, không kẹt im lặng.
    private func reportProxyFailure(reason: String) {
        guard !proxyFailureReported else { return }
        proxyFailureReported = true
        errorLabel.text = "Proxy của ô đang lỗi (\(reason)).\nĐang đổi proxy khác / về mạng thường…"
        errorOverlay.isHidden = false
        statusText = "proxy lỗi, đang đổi proxy…"
        onStatusChanged?()
        onProxyLoadFailure?(slotIndex)
    }

    private func scheduleLoadRetry(_ webView: WKWebView, error: Error) {
        let nsError = error as NSError
        if nsError.domain == NSURLErrorDomain && nsError.code == NSURLErrorCancelled { return }
        if isProxySuspectError(nsError) {
            reportProxyFailure(reason: nsError.localizedDescription)
            return
        }
        loadFailRetries += 1
        let delays: [TimeInterval] = [2, 4, 8, 15, 30]
        let delay = delays[min(loadFailRetries - 1, delays.count - 1)]
        errorLabel.text = "Không tải được trang game (lần \(loadFailRetries)).\n\(nsError.localizedDescription)\nTự thử lại sau \(Int(delay)) giây…"
        errorOverlay.isHidden = false
        statusText = "lỗi tải trang, thử lại lần \(loadFailRetries)"
        onStatusChanged?()
        let attempt = loadFailRetries
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            // Chi thu lai neu van la luot loi do (chua tai xong/chua bam
            // Tai lai tay dat lai bo dem).
            guard let self = self, self.loadFailRetries == attempt, !self.pageLoaded else { return }
            self.loadGame()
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

    /// v15 (lệnh Bui 08:19 ngày 2026-11-30): tự đăng nhập cho tài khoản
    /// đã lưu — sửa theo cơ chế form thật của game (đối chiếu client
    /// choi.html + AuthUI trong game.*.js). Bản v9 không chạy được vì:
    /// 1) Game BẮT BUỘC tích ô đồng ý điều khoản `#auth-terms` mới cho
    ///    đăng nhập (hàm f() trong AuthUI) — v9 không tích nên bị chặn.
    /// 2) v9 tìm nút theo chữ "đăng nhập" trên cả div/span — phần tử cha
    ///    chứa cả form khớp trước nút thật, bấm vào div không có tác dụng
    ///    mà vẫn tính là "đã thử" rồi không thử lại.
    /// Cách v15: dùng đúng ID của game — `#auth-name` (đạo hiệu),
    /// `#auth-pass`, `#auth-terms` (tích + phát change), `#auth-submit`
    /// (bấm thẳng). Nếu form đang ở chế độ Đăng ký (nút submit không có
    /// class is-active) thì bấm một lần để chuyển về Đăng nhập rồi mới
    /// điền + bấm. Sau khi bấm, đọc `#auth-msg` + trạng thái cổng
    /// `#auth-gate` để báo rõ từng ô: đang đăng nhập / đã vào game /
    /// lỗi (nguyên văn thông báo của game). Trần 3 lần bấm/lượt tải
    /// trang; lỗi xác thực thật (sai mật khẩu...) thì dừng hẳn lượt này,
    /// không spam. Tài khoản/mật khẩu chỉ nhập trong app (màn hình Đăng
    /// nhập) và lưu Keychain — không nhận qua chat.
    func tryAutoLogin() {
        guard pageLoaded, !autoLoginStopped, autoLoginAttempts < 3 else { return }
        let user = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slotIndex).user") ?? ""
        let pass = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slotIndex).pass") ?? ""
        guard !user.isEmpty, !pass.isEmpty else {
            autoLoginStatus = "chưa đăng nhập (chưa lưu tài khoản)"
            return
        }
        autoLoginUser = user
        let js = """
        (function(){
          function vis(el){ if(!el) return false; var r=el.getBoundingClientRect(); return r.width>0 && r.height>0; }
          var gate = document.querySelector('#auth-gate');
          if (!gate || gate.classList.contains('hidden')) return 'nogate';
          var nameEl = document.querySelector('#auth-name');
          var passEl = document.querySelector('#auth-pass');
          var submit = document.querySelector('#auth-submit');
          if (!vis(nameEl) || !vis(passEl) || !vis(submit)) return 'noform';
          if (submit.disabled) return 'busy';
          var cap = document.querySelector('#auth-captcha');
          if (cap && !cap.classList.contains('hidden') && vis(cap)) return 'captcha';
          // Đang ở chế độ Đăng ký: bấm submit một lần để chuyển về Đăng nhập.
          if (!submit.classList.contains('is-active')) { submit.click(); return 'switched'; }
          function setVal(el, v){
            try {
              var desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
              if (desc && desc.set) desc.set.call(el, v); else el.value = v;
            } catch(e){ el.value = v; }
            el.dispatchEvent(new Event('input', {bubbles:true}));
            el.dispatchEvent(new Event('change', {bubbles:true}));
          }
          var terms = document.querySelector('#auth-terms');
          if (terms && !terms.checked) {
            terms.checked = true;
            terms.dispatchEvent(new Event('change', {bubbles:true}));
          }
          setVal(nameEl, \(Self.jsonString(user)));
          setVal(passEl, \(Self.jsonString(pass)));
          submit.click();
          return 'clicked';
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            guard let self = self else { return }
            switch result as? String ?? "" {
            case "clicked":
                self.autoLoginAttempts += 1
                self.autoLoginStatus = "tự đăng nhập: \(self.autoLoginUser)…"
                self.onStatusChanged?()
                // Chờ game xử lý rồi đọc kết quả (#auth-msg / cổng đã ẩn).
                DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
                    self?.checkAutoLoginResult()
                }
            case "switched":
                // Vừa chuyển về chế độ Đăng nhập — thử lại ngay sau 0,6s
                // (không tính vào trần lần bấm đăng nhập).
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
                    self?.tryAutoLogin()
                }
            case "captcha":
                self.autoLoginStopped = true
                self.autoLoginStatus = "tự đăng nhập: cần nhập mã bảo mật bằng tay"
                self.onStatusChanged?()
            case "nogate":
                // Cổng đăng nhập đã ẩn = đã vào game (phiên còn hạn).
                self.autoLoginStopped = true
                self.autoLoginStatus = ""
            default:
                // noform/busy: form chưa hiện hoặc đang xử lý — các mốc
                // thử tiếp theo (5s/10s/watchdog 30s) sẽ thử lại.
                break
            }
        }
    }

    /// v15: đọc kết quả sau khi bấm đăng nhập — cổng `#auth-gate` đã ẩn
    /// hoặc HUD game hiện = thành công; `#auth-msg` có chữ lỗi thật
    /// (không phải "Đang nhập đạo…") = thất bại, dừng hẳn lượt này và
    /// báo nguyên văn thông báo của game lên thanh trên.
    private func checkAutoLoginResult() {
        guard !autoLoginStopped else { return }
        let js = """
        (function(){
          var gate = document.querySelector('#auth-gate');
          var hud = document.querySelector('#hud-map') || document.querySelector('#hud-pos');
          var msgEl = document.querySelector('#auth-msg');
          var msg = msgEl ? (msgEl.textContent || '').trim() : '';
          var gateHidden = !gate || gate.classList.contains('hidden');
          return { inGame: gateHidden || !!hud, msg: msg };
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            guard let self = self, let dict = result as? [String: Any] else { return }
            let inGame = (dict["inGame"] as? NSNumber)?.boolValue ?? false
            let msg = dict["msg"] as? String ?? ""
            if inGame {
                self.autoLoginStopped = true
                self.autoLoginStatus = ""
                self.statusText = "đã đăng nhập: \(self.autoLoginUser)"
                self.onStatusChanged?()
            } else if !msg.isEmpty && msg.range(of: "Đang nhập đạo") == nil && msg.range(of: "Thành công") == nil {
                // Lỗi thật từ game (sai mật khẩu, tài khoản không tồn
                // tại...) — dừng, không bấm lại để tránh khóa tài khoản.
                self.autoLoginStopped = true
                self.autoLoginStatus = "tự đăng nhập lỗi: \(msg)"
                self.statusText = self.autoLoginStatus
                self.onStatusChanged?()
            }
            // msg rỗng hoặc đang xử lý: để các mốc thử sau xử lý tiếp.
        }
    }

    /// v15: đặt lại bộ đếm tự đăng nhập — gọi khi Bui vừa lưu tài khoản
    /// mới ở màn hình Đăng nhập, để ô thử lại ngay với thông tin mới.
    func resetAutoLogin() {
        autoLoginAttempts = 0
        autoLoginStopped = false
        autoLoginStatus = ""
        autoLoginUser = ""
    }

    /// Tính năng 4 + 7 + 10: mỗi 30s đọc bộ đếm khung hình + trạng thái
    /// trang. Đứng hình 2 nhịp liên tiếp (60s không khung mới) → tự tải
    /// lại. Đang trong game mà rơi về form đăng nhập → thông báo cục bộ.
    private func watchdogTick() {
        guard !isFrozen else { return }
        // v27: cuu ca truong hop trang chua tai xong qua lau (truoc day
        // watchdog chi chay khi pageLoaded nen trang khong tai duoc thi
        // den cam khong ai cuu): chua tai xong qua 60s ma webview khong
        // con tai, hoac tai treo qua 120s, thi nap lai trang game.
        if !pageLoaded {
            if let started = loadStartedAt {
                let elapsed = Date().timeIntervalSince(started)
                if (elapsed > 60 && !webView.isLoading) || elapsed > 120 {
                    if ProxyStore.load(slot: slotIndex).isUsable {
                        // v29: tải treo qua proxy thì đổi proxy, không nạp
                        // lại cùng proxy treo.
                        webView.stopLoading()
                        reportProxyFailure(reason: "tải trang quá lâu qua proxy")
                    } else {
                        statusText = "trang tải quá lâu, đang tải lại…"
                        onStatusChanged?()
                        webView.stopLoading()
                        loadGame()
                    }
                }
            }
            return
        }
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
                // v15: báo rõ trạng thái tự đăng nhập của ô (đang thử /
                // lỗi nguyên văn của game / chưa lưu tài khoản).
                self.statusText = self.autoLoginStatus.isEmpty ? "chưa đăng nhập" : self.autoLoginStatus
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
                    self.loadGame()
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

    /// v10 (lệnh Bui 00:03 ngày 2026-11-30) + v23 (Bui báo 17:02 ngày
    /// 2026-12-02 "Không thấy vận tiêu trong phím nổi"): áp chế độ
    /// tool vào ô này qua cầu native. Ưu tiên hàm api của tool
    /// (`window.__ttpxTool.startX()` do tool phơi ra ở page world);
    /// chế độ không có hàm api (Vận Tiêu và 10 chế độ khác — tool chỉ
    /// có nút trên bảng, bấm nút mới gọi `startTool(mode)`) thì đi
    /// đường bấm nút như PC/APK: chưa có nút thì `buildPanel()` dựng
    /// bảng rồi `document.querySelector(btn).click()`. Selector nút
    /// phải khớp `^#ttpx-[a-z0-9-]+$` mới được chèn vào JS (chặn
    /// chèn mã lạ); tên api chỉ giữ chữ/số như cũ.
    /// v24 (Bui báo 18:00 + 18:02 + 18:03 + 18:04 ngày 2026-12-02: lệnh
    /// tổng ở app mà tool không làm theo / ấn lệnh app thì tool đang khóa
    /// / tool đã mở khóa mà lệnh app làm thành đang khóa / lệnh phải chạy
    /// đúng chức năng đã chọn). Nguyên nhân gốc đọc từ mã tool 2.0.95/96
    /// (hàm `startTool`): (1) hàm api `startX()` gọi `startTool(mode)`
    /// KHÔNG có `{manual:true}` → không phải thao tác tay: tool rảnh +
    /// hẹn giờ tắt (mặc định) thì `htDecision` trả 'schedule' → chạy
    /// Lịch trình thay vì chức năng đã chọn; chỉ nút bảng bấm mới có
    /// `{manual:true}`. (2) Tool đang khóa thì `startTool` trả về im
    /// lặng. Cầu mới: dựng bảng nếu chưa có → kiểm khóa (ô
    /// `#ttpx-key-input` chưa disable = đang khóa → trả 'locked', native
    /// áp mã đã lưu ở app 1 lần rồi gửi lại; đã mở khóa thì KHÔNG đụng mã
    /// khóa, chỉ gửi lệnh chức năng) → ƯU TIÊN bấm nút bảng (thao tác tay
    /// thật, chạy đúng chức năng đã chọn) → chế độ không có nút (Rút bí
    /// tịch) đi api kèm mở khung hẹn giờ tạm 00:00–23:59 rồi khôi phục.
    /// Gửi xong kiểm chứng bằng `__ttpxTool.state()`. Tool chưa nhúng
    /// thì thử lại tối đa 4 lần cách 2s thay vì mất lệnh.
    func startToolMode(item: ToolModeItem) {
        startToolMode(item: item, attemptsLeft: 4, keyTried: false)
    }

    private func startToolMode(item: ToolModeItem, attemptsLeft: Int, keyTried: Bool) {
        let safeApi = item.api.filter { $0.isLetter || $0.isNumber }
        let safeBtn = Self.isValidPanelButtonSelector(item.btn) ? item.btn : ""
        let safeMode = item.mode.filter { $0.isLowercase && $0.isLetter }
        guard !safeApi.isEmpty || !safeBtn.isEmpty else { return }
        let js = """
        (function(){
          try {
            var t = window.__ttpxTool;
            if (!t) return 'notool';
            var mode = \(Self.jsonString(safeMode));
            var api = \(Self.jsonString(safeApi));
            var btn = \(Self.jsonString(safeBtn));
            if (mode !== 'stop') {
              if (!document.querySelector('#ttpx-panel') && typeof t.buildPanel === 'function') { try { t.buildPanel(); } catch(e){} }
              var inp = document.querySelector('#ttpx-key-input');
              // v25 (Bui báo 18:08 ngày 2026-12-02: nhấn lệnh tổng Auto
              // Farm thì mã khóa đang mở lại bị khóa lại): đọc trạng thái
              // khóa THẬT từ tool (state().keyUnlocked, tool ≥2.1.0) thay
              // vì đoán qua ô nhập — bảng dựng sau lúc boot tự mở khóa
              // từng hiện ô nhập bật + chữ "Đang khóa" cứng khiến lệnh bị
              // kết luận locked oan, rồi áp mã/bấm mở khóa lại làm khóa
              // luôn phiên đang mở. Tool cũ không có trường này thì lùi
              // về cách đọc DOM như v24.
              var ks = null;
              try { ks = (typeof t.state === 'function') ? t.state() : null; } catch(e){}
              if (ks && typeof ks.keyUnlocked === 'boolean') { if (!ks.keyUnlocked) return 'locked'; }
              else if (inp && !inp.disabled) return 'locked';
            }
            if (btn) {
              var el = document.querySelector(btn);
              if (!el && typeof t.buildPanel === 'function') { try { t.buildPanel(); } catch(e){} el = document.querySelector(btn); }
              if (el) { el.click(); return 'ok-btn'; }
            }
            if (api && typeof t[api] === 'function') {
              if (mode === 'gachafree') {
                var prev = null;
                try { prev = (typeof t.htGet === 'function') ? t.htGet('gachafree') : null; } catch(e){}
                try { if (typeof t.htSet === 'function') t.htSet('gachafree', { on: true, from: '00:00', to: '23:59' }); } catch(e){}
                t[api]();
                var seen = false, tries = 0;
                var iv = setInterval(function(){
                  tries++;
                  var st = null;
                  try { st = t.state(); } catch(e){}
                  if (st && st.running && st.mode === 'gachafree') seen = true;
                  if ((seen && (!st || !st.running || st.mode !== 'gachafree')) || tries > 150) {
                    clearInterval(iv);
                    try { if (typeof t.htSet === 'function') t.htSet('gachafree', prev || { on: false, from: '00:00', to: '23:59' }); } catch(e){}
                  }
                }, 2000);
                return 'ok-api';
              }
              t[api](); return 'ok-api';
            }
            return 'noapi';
          } catch(e){ return 'err'; }
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            guard let self = self else { return }
            let r = result as? String ?? "err"
            switch r {
            case "ok-btn", "ok-api":
                // Kiểm chứng lệnh đã áp: đang chạy đúng chế độ (hoặc xếp
                // hàng sau chế độ đang chạy — đúng luật tool) là đạt;
                // tool rảnh hẳn mà không chạy gì (trừ chế độ chạy nhanh
                // Gift Code/Rút bí tịch/Dừng) thì gửi lại 1 lần.
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) { [weak self] in
                    guard let self = self else { return }
                    let stateJs = "(function(){try{var t=window.__ttpxTool;if(!t||typeof t.state!=='function')return 'notool';var s=t.state();return (s.running?'run':'idle')+':'+(s.mode||'');}catch(e){return 'err';}})()"
                    self.webView.evaluateJavaScript(stateJs) { [weak self] sresult, _ in
                        guard let self = self else { return }
                        let st = sresult as? String ?? "err"
                        let fastModes = ["giftcode", "gachafree", "stop", ""]
                        if st == "idle:" && !fastModes.contains(safeMode) && attemptsLeft > 1 {
                            self.startToolMode(item: item, attemptsLeft: attemptsLeft - 1, keyTried: keyTried)
                        }
                    }
                }
            case "locked":
                if !keyTried {
                    // Kích hoạt mở khóa bằng mã đã lưu ở app rồi gửi lại
                    // lệnh (applyKeyCode tự poll tới khi tool báo kết quả).
                    self.applyKeyCode(Self.savedKeyCode()) { [weak self] keyResult in
                        guard let self = self else { return }
                        if keyResult == "unlocked" || keyResult == "already" {
                            self.startToolMode(item: item, attemptsLeft: attemptsLeft, keyTried: true)
                        }
                    }
                }
            default:
                if attemptsLeft > 1 {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
                        self?.startToolMode(item: item, attemptsLeft: attemptsLeft - 1, keyTried: keyTried)
                    }
                }
            }
        }
    }

    /// Kiểm selector nút bảng tool khớp `^#ttpx-[a-z0-9-]+$` trước
    /// khi chèn vào JS (v23) — chỉ id nút thật của bảng tool mới qua.
    private static func isValidPanelButtonSelector(_ s: String) -> Bool {
        guard s.hasPrefix("#ttpx-"), s.count > 6 else { return false }
        return s.dropFirst(6).allSatisfy { ($0.isLowercase && $0.isLetter) || $0.isNumber || $0 == "-" }
    }

    /// Đường gọi cũ theo tên api (v10) — giữ tương thích: tra mục đầy
    /// đủ trong ToolModes (có cả btn dự phòng) rồi áp như trên.
    func startToolMode(apiName: String) {
        let item = ToolModes.all.first { $0.api == apiName }
            ?? ToolModeItem(mode: "", api: apiName, btn: "", short: "", full: "")
        startToolMode(item: item)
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
        // v24: bắt đầu qua nút bảng #ttpx-rua (thao tác tay thật) thay vì
        // startRua() (không manual → hẹn giờ tắt là chuyển Lịch trình);
        // tool đang khóa thì báo 'locked' để native áp mã đã lưu ở app
        // trước rồi gửi lại.
        let startSnippet = start
            ? "if (!document.querySelector('#ttpx-panel') && typeof a.buildPanel === 'function') { try { a.buildPanel(); } catch(e){} } var inp = document.querySelector('#ttpx-key-input'); var ks = null; try { ks = (typeof a.state === 'function') ? a.state() : null; } catch(e){} if (ks && typeof ks.keyUnlocked === 'boolean') { if (!ks.keyUnlocked) return 'locked'; } else if (inp && !inp.disabled) return 'locked'; var b = document.querySelector('#ttpx-rua'); if (b) { b.click(); } else { a.startRua(); }"
            : ""
        let js = """
        (function(){
          try {
            var a = window.__ttpxTool;
            if (!a) return 'notool';
            a.ruaNamesSet(\(namesLiteral));
            a.ruaRoleSet('\(safeRole)');
            a.ruaZoneSet(\(safeZone));
            a.ruaRallySet('village');
            \(startSnippet)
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
            } else if r == "locked" && attemptsLeft > 1 {
                self?.applyKeyCode(Self.savedKeyCode()) { [weak self] keyResult in
                    guard let self = self else { completion?("locked"); return }
                    if keyResult == "unlocked" || keyResult == "already" {
                        self.applyTurtleParty(names: names, role: safeRole, zone: safeZone,
                                              start: start, attemptsLeft: attemptsLeft - 1,
                                              completion: completion)
                    } else {
                        completion?("locked")
                    }
                }
            } else {
                completion?(r)
            }
        }
    }

    /// v16 (lệnh Bui 13:42 ngày 2026-12-01): áp cài đặt tổ đội dùng chung
    /// vào ô này qua cầu native — danh sách tên thành viên (tối đa 5 do
    /// tool tự cắt) + vai (leader/member/auto). Tool lưu vào localStorage
    /// (`ttpx_rua_names_v1`/`ttpx_rua_role_v1`) và đọc qua `ruaPartyPlan()`
    /// khi chạy Auto Farm/Lịch trình/tổ đội rùa/Yên Lãng/Huyết Xích
    /// (FIX-v2.0.58). Khác `applyTurtleParty`: không đổi khu farm rùa,
    /// không tự chạy `startRua()` — chỉ lưu cài đặt. Tool chưa chạy thì
    /// thử lại tối đa 6 lần cách 2s như applyTurtleParty.
    func applyPartySettings(names: String, role: String,
                            attemptsLeft: Int = 6, completion: ((String) -> Void)? = nil) {
        let safeRole = ["leader", "member", "auto"].contains(role) ? role : "auto"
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
            return 'ok';
          } catch(e){ return 'err'; }
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            let r = result as? String ?? "err"
            if r == "notool" && attemptsLeft > 1 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
                    self?.applyPartySettings(names: names, role: safeRole,
                                             attemptsLeft: attemptsLeft - 1,
                                             completion: completion)
                }
            } else {
                completion?(r)
            }
        }
    }

    /// v17 (lệnh Bui 18:44 ngày 2026-12-01): áp hẹn giờ từng chức năng
    /// vào ô này qua cầu native — `htSet(mode,{on,from,to})` của tool
    /// v2.0.60 (tool lưu localStorage `ttpx_hengio_v1`, cổng hẹn giờ ở
    /// `startTool`). Gửi đủ mọi chức năng đặt được (kể cả đang tắt) để
    /// tắt ở app là tắt thật trong tool; 4 nhóm luôn bật (Săn Boss/Côn
    /// Bằng/Vận Tiêu/Đại Hội) không gửi — tool tự bỏ qua hẹn giờ cho
    /// chúng (HT_ALWAYS). Tool chưa chạy thì thử lại tối đa 6 lần cách
    /// 2s như applyPartySettings; tool cũ chưa có htSet thì trả "noapi".
    func applyHenGio(configs: [String: HenGioCfg],
                     attemptsLeft: Int = 6, completion: ((String) -> Void)? = nil) {
        var obj: [String: [String: Any]] = [:]
        for (mode, cfg) in configs where !PartySettingsViewController.henGioAlways.contains(mode) {
            // v18: kèm khung riêng Luyện Khí/Trúc Cơ (tool v2.0.67 đọc theo
            // cảnh giới nhân vật; tích mới áp dụng, không tích thì chung).
            obj[mode] = ["on": cfg.on, "from": cfg.from, "to": cfg.to,
                         "lk": ["on": cfg.lk.on, "from": cfg.lk.from, "to": cfg.lk.to],
                         "tc": ["on": cfg.tc.on, "from": cfg.tc.from, "to": cfg.tc.to]]
        }
        let mapJSON = (try? JSONSerialization.data(withJSONObject: obj))
            .flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let js = """
        (function(){
          try {
            var a = window.__ttpxTool;
            if (!a) return 'notool';
            if (typeof a.htSet !== 'function') return 'noapi';
            var map = \(mapJSON);
            for (var m in map) { a.htSet(m, map[m]); }
            return 'ok';
          } catch(e){ return 'err'; }
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            let r = result as? String ?? "err"
            if r == "notool" && attemptsLeft > 1 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
                    self?.applyHenGio(configs: configs,
                                      attemptsLeft: attemptsLeft - 1,
                                      completion: completion)
                }
            } else {
                completion?(r)
            }
        }
    }

    // MARK: - v12/v22: mã mở khóa tool nhập từ màn hình chính (lệnh Bui 00:43 ngày 2026-11-30; nâng cấp v22 lệnh 15:11 ngày 2026-12-02)

    /// Khóa lưu bền mã khóa ở tầng app (UserDefaults). v22 đổi sang
    /// `ttpx.keycode.v1`; vẫn đọc dự phòng khóa cũ `ttpx.keyCode` của
    /// v12–v21 để nâng cấp không mất mã đã nhập, và ghi cả hai khi lưu.
    static let keyCodeKey = "ttpx.keycode.v1"
    static let legacyKeyCodeKey = "ttpx.keyCode"

    /// Mã khóa đã lưu ở tầng app (đã chuẩn hóa), "" nếu chưa nhập.
    static func savedKeyCode() -> String {
        let raw = UserDefaults.standard.string(forKey: keyCodeKey)
            ?? UserDefaults.standard.string(forKey: legacyKeyCodeKey) ?? ""
        return normalizeKeyCode(raw)
    }

    /// Lưu mã khóa ở tầng app (cả khóa mới v22 lẫn khóa cũ v12).
    static func saveKeyCode(_ code: String) {
        let safe = normalizeKeyCode(code)
        UserDefaults.standard.set(safe, forKey: keyCodeKey)
        UserDefaults.standard.set(safe, forKey: legacyKeyCodeKey)
    }

    /// Chuẩn hóa mã khóa như tool (keyNorm): bỏ khoảng trắng, viết hoa,
    /// chỉ giữ chữ/số, đúng 6 ký tự mới hợp lệ.
    static func normalizeKeyCode(_ raw: String) -> String {
        let filtered = raw.uppercased().filter { $0.isLetter || $0.isNumber }
        return String(filtered.prefix(6))
    }

    /// v22: áp mã mở khóa vào ô này theo đúng cơ chế mã khóa của tool
    /// (đối chiếu mã tool 2.0.90): (a) ghi trước localStorage
    /// `ttpx_key_v1` = {"key": mã, "day": đầu ngày VN} với day tính đúng
    /// công thức `vnDayStartMs` của tool (Date.UTC(y,m,d) − 7h, y/m/d từ
    /// giờ VN) — tool chưa chạy/bảng chưa dựng thì lần `keyVerifySaved()`
    /// kế tiếp vẫn tự kiểm mã đã ghi với key.txt trên server; (b) bảng
    /// tool đang khóa thì điền `#ttpx-key-input` + bấm `#ttpx-key-unlock`
    /// để tool kiểm ngay (tải key.txt qua cầu native GM_xmlhttpRequest →
    /// ttpxNative). Sau khi bấm, native poll `#ttpx-key-status` mỗi 1s
    /// (tối đa 15s) tới khi tool báo kết quả thật: "Đã mở khóa…" (đúng),
    /// "Mã sai…"/"…không còn khớp…" (sai/hết hạn — xóa mã đã ghi ở (a)
    /// như `keyClear()` của tool), "Không tải được…" (lỗi mạng — giữ mã
    /// đã ghi như tool giữ mã đã nhớ khi fetch lỗi). Native không tự phán
    /// đúng/sai, chỉ đọc chữ tool vẽ. Tool chưa chạy/bảng chưa dựng được
    /// → thử lại tối đa 6 lần cách 2s (mã ở (a) đã ghi nên không mất).
    /// completion nhận: "unlocked" (tool đã mở khóa), "already" (ô đã mở
    /// khóa từ trước — tool disable ô nhập khi keyUnlocked), "wrong" (mã
    /// sai hoặc đã hết hạn/đổi ngày), "neterr" (không tải được mã ngày),
    /// "timeout" (poll hết 15s chưa thấy kết quả), "stored" (đã ghi
    /// localStorage nhưng tool chưa sẵn sàng để bấm), "err".
    func applyKeyCode(_ code: String, attemptsLeft: Int = 6, completion: ((String) -> Void)? = nil) {
        let safe = Self.normalizeKeyCode(code)
        guard safe.count == 6 else { completion?("err"); return }
        let js = """
        (function(){
          try {
            var code = '\(safe)';
            var vn = new Date(Date.now() + 7 * 3600 * 1000);
            var day = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), 0, 0, 0) - 7 * 3600 * 1000;
            // v25 (Bui báo 18:08 ngày 2026-12-02): giữ nguyên bản ghi cũ
            // nếu cùng mã + cùng ngày VN — ghi đè {key,day} làm mất cờ
            // verified:true của tool, lần tiêm sau tool phải kiểm lại
            // server (đường verify) thay vì mở ngay.
            function seed(){
              try {
                var old = JSON.parse(localStorage.getItem('ttpx_key_v1') || 'null');
                if (old && String(old.key || '').trim().toUpperCase() === code && old.day === day) return;
                localStorage.setItem('ttpx_key_v1', JSON.stringify({ key: code, day: day }));
              } catch(e){}
            }
            var a = window.__ttpxTool;
            if (!a) { seed(); return 'stored-notool'; }
            // v25: đọc trạng thái khóa THẬT từ tool (state().keyUnlocked,
            // tool ≥2.1.0) trước khi đụng mã khóa — DOM bảng có thể chưa
            // đồng bộ (bảng dựng sau lúc boot tự mở khóa từng hiện "Đang
            // khóa" cứng). Tool cũ không có trường này thì lùi về cách
            // đọc DOM như v24.
            var apiSt = null;
            try { apiSt = (typeof a.state === 'function') ? a.state() : null; } catch(e){}
            if (apiSt && apiSt.keyUnlocked === true) return 'already';
            if (!document.querySelector('#ttpx-panel')) { try { a.buildPanel(); } catch(e){} }
            var inp = document.querySelector('#ttpx-key-input');
            var btn = document.querySelector('#ttpx-key-unlock');
            if (!inp || !btn) { seed(); return 'stored-nopanel'; }
            // v24 (Bui báo 18:03 ngày 2026-12-02: tool đã mở khóa mà lệnh
            // app làm thành đang khóa): tool ĐÃ mở khóa thì trả 'already'
            // NGAY, không ghi đè localStorage ttpx_key_v1 (mã lưu ở app có
            // thể cũ hơn mã người chơi đã nhập tay trong bảng — ghi đè là
            // lần tải sau tool kiểm mã cũ không khớp → khóa lại) và không
            // bấm Mở khóa lại (ttpxKeyUnlock sai mã đặt keyUnlocked=false).
            if (inp.disabled) return 'already';
            seed();
            inp.value = code;
            inp.dispatchEvent(new Event('input', {bubbles:true}));
            inp.dispatchEvent(new Event('change', {bubbles:true}));
            btn.click();
            return 'clicked';
          } catch(e){ return 'err'; }
        })()
        """
        webView.evaluateJavaScript(js) { [weak self] result, _ in
            guard let self = self else { completion?("err"); return }
            switch result as? String ?? "err" {
            case "clicked":
                // Đã bấm Mở khóa — tool đang tải key.txt để kiểm; poll
                // trạng thái thật tới khi có kết quả (tối đa 15s).
                self.pollKeyStatus(triesLeft: 15, completion: completion)
            case "already":
                completion?("already")
            case "stored-notool", "stored-nopanel":
                if attemptsLeft > 1 {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
                        self?.applyKeyCode(safe, attemptsLeft: attemptsLeft - 1, completion: completion)
                    }
                } else {
                    // Mã đã ghi ở localStorage — tool tự kiểm khi chạy.
                    completion?("stored")
                }
            default:
                completion?("err")
            }
        }
    }

    /// v22: poll `#ttpx-key-status` mỗi 1s sau khi bấm Mở khóa. Chỉ các
    /// chữ kết quả thật của tool mới kết thúc poll ("Đã mở khóa…" /
    /// "Mã sai…" / "…không còn khớp…" / "Không tải được…"); các chữ trung
    /// gian ("Đang kiểm tra…", "Đang khóa…") thì poll tiếp. Mã sai/hết
    /// hạn thì xóa mã đã ghi trước ở localStorage (như `keyClear()` của
    /// tool) để lượt tải sau không kiểm lại mã sai; lỗi mạng thì giữ mã.
    private func pollKeyStatus(triesLeft: Int, completion: ((String) -> Void)?) {
        readKeyStatus { [weak self] text in
            guard let self = self else { completion?("err"); return }
            if text.contains("Đã mở khóa") {
                completion?("unlocked")
            } else if text.contains("Mã sai") || text.contains("không còn khớp") {
                self.clearStoredKeyCode()
                completion?("wrong")
            } else if text.contains("Không tải được") {
                completion?("neterr")
            } else if triesLeft > 1 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
                    self?.pollKeyStatus(triesLeft: triesLeft - 1, completion: completion)
                }
            } else {
                completion?("timeout")
            }
        }
    }

    /// Xóa mã đã ghi trước ở localStorage `ttpx_key_v1` (khi tool báo mã
    /// sai/hết hạn) — cùng hành vi `keyClear()` của tool.
    private func clearStoredKeyCode() {
        webView.evaluateJavaScript("try { localStorage.removeItem('ttpx_key_v1'); } catch(e){}", completionHandler: nil)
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

    /// v20: GM_info.script.version = @version thật của tool đang chạy
    /// (ToolManager suy từ JS đã tải/nhúng) — trước đây đặt cứng 'ios1'
    /// nên bảng tool trong game hiện 'vios1' thay vì phiên bản tool thật.
    static func gmShimJS(toolVersion: String) -> String {
        let safeVersion = toolVersion
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "'", with: "\\'")
        return """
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
      window.GM_info = { script: { name: 'TuTienPixel iOS', version: '\(safeVersion)' } };
    })();
    """
    }

    // MARK: - Shim rAF (đếm khung hình cho watchdog + đóng băng ô)

    /// Bọc requestAnimationFrame: nhịp do native đặt qua `window.__ttpxRafMs`
    /// (0 = theo vsync như gốc — v14 mọi ô luôn 0, bỏ bóp khung hình theo
    /// lệnh Bui 08:17 ngày 2026-11-30; >0 = gộp callback mỗi N ms — không
    /// còn dùng; <0 = tạm dừng vẽ khi đóng băng ô, giữ callback trong hàng
    /// đợi tới khi native đặt lại nhịp >= 0 rồi gọi `__ttpxKick`). Shim còn
    /// đếm `__ttpxFrameCount` để watchdog native phát hiện đứng hình.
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
