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
    func applyDesktopViewport() {
        guard bounds.width > 10 else { return }
        let scale = bounds.width / Self.desktopWidth
        let js = """
        (function(){
          var m = document.querySelector('meta[name="viewport"]');
          if (!m) { m = document.createElement('meta'); m.name = 'viewport'; document.head.appendChild(m); }
          m.content = 'width=1280, initial-scale=\(scale), viewport-fit=cover';
        })();
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    // MARK: - WKNavigationDelegate

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        applyDesktopViewport()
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
}
