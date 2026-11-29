import UIKit
import WebKit

/// Một ô tài khoản: WKWebView riêng (WKWebsiteDataStore riêng từng ô),
/// nhúng tool Tu Tiên Pixel + cầu GM_xmlhttpRequest qua native,
/// giao diện máy tính (viewport 1280 thu vừa ô).
final class AccountWebView: UIView, WKNavigationDelegate, WKScriptMessageHandler {

    static let gameURL = URL(string: "https://tutienpixel.online/?choi")!
    static let desktopWidth: CGFloat = 1280

    private(set) var webView: WKWebView!
    let slotIndex: Int
    private let storeID: UUID
    // Chống nháy (v3): chỉ áp lại viewport khi bề rộng ô thật sự đổi.
    private var lastAppliedWidth: CGFloat = 0
    private var lastAppliedScale: CGFloat = 0
    private var viewportApplyScheduled = false
    // Tiết kiệm pin (v3): nhịp rAF mong muốn (ms), 0 = đầy đủ.
    private(set) var desiredRafMs: Int = 0
    private var appliedRafMs: Int = -1

    init(slotIndex: Int) {
        self.slotIndex = slotIndex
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
        buildWebView()
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    private func buildWebView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = WKWebsiteDataStore(forIdentifier: storeID)
        config.allowsInlineMediaPlayback = true

        let ucc = config.userContentController
        ucc.add(self, name: "ttpxNative")
        // Shim GM_* chạy trong page world, trước tool.
        ucc.addUserScript(WKUserScript(source: Self.gmShimJS,
                                       injectionTime: .atDocumentStart,
                                       forMainFrameOnly: true,
                                       in: .page))
        // Shim bóp rAF tiết kiệm pin (v3), chạy trước tool.
        ucc.addUserScript(WKUserScript(source: Self.powerShimJS,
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
        webView.navigationDelegate = self
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.scrollView.bounces = false
        // Chống nháy (v3): bàn phím hiện/ẩn không đổi inset → không thêm lượt
        // layout; tắt pinch để chạm không phóng to trang.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        // Webview mới → quên scale/nhịp rAF đã áp của webview cũ.
        lastAppliedWidth = 0
        lastAppliedScale = 0
        appliedRafMs = -1
        webView.customUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
        addSubview(webView)
        webView.load(URLRequest(url: Self.gameURL))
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
    }

    /// Giao diện máy tính: ép viewport width=1280 + initial-scale vừa bề rộng ô.
    /// v3 chống nháy: chỉ áp khi bề rộng ô đổi thật (>2pt) và scale đổi thật
    /// (>0,001); gộp nhiều lượt layout liên tiếp thành một lần áp; khóa zoom
    /// người dùng (user-scalable=no + maximum-scale = initial-scale) để chạm /
    /// focus ô nhập không làm WebKit tự phóng to rồi bị kéo về — vòng lặp gây
    /// nháy đen ↔ form phóng to ở v2.
    func applyDesktopViewport() {
        let width = bounds.width
        guard width > 10 else { return }
        guard abs(width - lastAppliedWidth) > 2 else { return }
        guard !viewportApplyScheduled else { return }
        viewportApplyScheduled = true
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.viewportApplyScheduled = false
            let w = self.bounds.width
            guard w > 10 else { return }
            let scale = w / Self.desktopWidth
            guard abs(scale - self.lastAppliedScale) > 0.001 else {
                self.lastAppliedWidth = w
                return
            }
            self.lastAppliedWidth = w
            self.lastAppliedScale = scale
            let js = """
            (function(){
              var m = document.querySelector('meta[name="viewport"]');
              if (!m) { m = document.createElement('meta'); m.name = 'viewport'; document.head.appendChild(m); }
              m.content = 'width=1280, initial-scale=\(scale), maximum-scale=\(scale), user-scalable=no, viewport-fit=cover';
            })();
            """
            self.webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    /// Tiết kiệm pin (v3): bóp nhịp requestAnimationFrame của trang qua shim.
    /// rafMs = 0: đầy đủ; 100: ~10fps (ô chưa chọn); 250: ~4fps (lưới thu nhỏ).
    func setPowerMode(rafMs: Int) {
        desiredRafMs = rafMs
        guard rafMs != appliedRafMs else { return }
        appliedRafMs = rafMs
        webView.evaluateJavaScript("window.__ttpxRafMs = \(rafMs);", completionHandler: nil)
    }

    // MARK: - WKNavigationDelegate

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        applyDesktopViewport()
        // Trang tải lại → shim rAF về mặc định 0, áp lại nhịp mong muốn.
        appliedRafMs = -1
        setPowerMode(rafMs: desiredRafMs)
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

        URLSession.shared.dataTask(with: req) { [weak self] data, response, error in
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

    // MARK: - Shim bóp rAF tiết kiệm pin (v3)

    /// Bọc requestAnimationFrame: nhịp do native đặt qua `window.__ttpxRafMs`
    /// (0 = theo vsync như gốc; >0 = gộp callback chạy mỗi N ms bằng setTimeout).
    /// Chỉ bóp rAF (vòng vẽ game), không đụng setTimeout/setInterval của tool.
    static let powerShimJS = """
    (function(){
      if (window.__ttpxPowerShim) return; window.__ttpxPowerShim = true;
      var origRAF = window.requestAnimationFrame.bind(window);
      window.__ttpxRafMs = 0;
      var pending = {}, nextId = 1, scheduled = false;
      function flush(ts){
        scheduled = false;
        var cbs = pending; pending = {};
        for (var k in cbs) { try { cbs[k](ts); } catch(e){} }
      }
      function schedule(){
        if (scheduled) return; scheduled = true;
        var ms = window.__ttpxRafMs || 0;
        if (ms > 0) setTimeout(function(){ flush(performance.now()); }, ms);
        else origRAF(flush);
      }
      window.requestAnimationFrame = function(cb){ var id = nextId++; pending[id] = cb; schedule(); return id; };
      window.cancelAnimationFrame = function(id){ if (pending[id]) delete pending[id]; };
    })();
    """
}
