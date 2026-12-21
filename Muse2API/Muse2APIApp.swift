import SwiftUI
import AVKit
import UIKit
import WebKit
import Security

// Muse2API iOS 2.2 — toàn bộ logic muse2api tích hợp trong app.
// Chỉ nhập cookie Muse (lưu Keychain), app tự lái trang muse.ai bằng
// WKWebView ẩn giống browser driver của muse2api: mở /thread/new, điền
// ô chat, bấm gửi, đọc bong bóng trả lời / file đính kèm. Không cần
// địa chỉ máy chủ, khóa API hay InstaBox.

func dismissKeyboard() {
    UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
}

extension View {
    // Chạm ngoài ô nhập hoặc bấm "Xong" trên bàn phím để tắt bàn phím.
    // Cử chỉ chạm thường: ô nhập và nút bấm tự nhận chạm của chúng trước.
    func keyboardDismissable() -> some View {
        self
            // simultaneous: không nuốt chạm của nút bấm/ô nhập trong Form
            .simultaneousGesture(TapGesture().onEnded { dismissKeyboard() })
            .toolbar {
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button("Xong") { dismissKeyboard() }
                }
            }
    }
}

struct APIError: LocalizedError { let msg: String; var errorDescription: String? { msg } }

// ---------------------------------------------------------------- Keychain
enum Keychain {
    static let service = "com.traxanhnet.muse2api"
    static let account = "muse-cookie"
    static func save(_ value: String) {
        let data = Data(value.utf8)
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: service,
                                    kSecAttrAccount as String: account]
        SecItemDelete(query as CFDictionary)
        var add = query
        add[kSecValueData as String] = data
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(add as CFDictionary, nil)
    }
    static func load() -> String {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: service,
                                    kSecAttrAccount as String: account,
                                    kSecReturnData as String: true,
                                    kSecMatchLimit as String: kSecMatchLimitOne]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return "" }
        return String(data: data, encoding: .utf8) ?? ""
    }
    static func delete() {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: service,
                                    kSecAttrAccount as String: account]
        SecItemDelete(query as CFDictionary)
    }
}

// ---------------------------------------------------------------- Cookie
struct CookieJar {
    var cookies: [HTTPCookie] = []
    var dict: [String: String] { Dictionary(cookies.map { ($0.name, $0.value) }, uniquingKeysWith: { _, b in b }) }
    var missingSession: [String] { ["hatch_sess", "hatch_native_auth_device"].filter { dict[$0] == nil } }
    var header: String { cookies.map { "\($0.name)=\($0.value)" }.joined(separator: "; ") }

    static func make(name: String, value: String, domain: String = ".muse.ai",
                     path: String = "/", secure: Bool = true, expires: Date? = nil) -> HTTPCookie? {
        var props: [HTTPCookiePropertyKey: Any] = [.name: name, .value: value,
                                                   .domain: domain, .path: path]
        if secure { props[.secure] = "TRUE" }
        if let expires { props[.expires] = expires }
        return HTTPCookie(properties: props)
    }

    // Nhận: JSON array cookie export (kể cả nhãn "acc-01 | [...]"),
    // JSON object {tên: giá trị}, hoặc chuỗi "name=value; name2=value2".
    static func parse(_ raw: String) -> CookieJar {
        var text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if let r = text.range(of: "| [") { text = "[" + String(text[r.upperBound...]) }
        var jar = CookieJar()
        if let data = text.data(using: .utf8),
           let obj = try? JSONSerialization.jsonObject(with: data) {
            var list: [[String: Any]] = []
            if let arr = obj as? [[String: Any]] { list = arr }
            else if let d = obj as? [String: Any] {
                if let arr = d["cookies"] as? [[String: Any]] { list = arr }
                else {
                    for (k, v) in d {
                        if let s = v as? String, let c = make(name: k, value: s) { jar.cookies.append(c) }
                    }
                    return jar
                }
            }
            for item in list {
                guard let name = item["name"] as? String,
                      let value = item["value"] as? String, !value.isEmpty else { continue }
                let domain = (item["domain"] as? String) ?? ".muse.ai"
                let path = (item["path"] as? String) ?? "/"
                let secure = (item["secure"] as? Bool) ?? true
                var expires: Date?
                if let e = item["expirationDate"] as? Double { expires = Date(timeIntervalSince1970: e) }
                else if let e = item["expires"] as? Double { expires = Date(timeIntervalSince1970: e) }
                if let c = make(name: name, value: value, domain: domain, path: path,
                                secure: secure, expires: expires) { jar.cookies.append(c) }
            }
            if !jar.cookies.isEmpty { return jar }
        }
        for part in text.split(separator: ";") {
            let kv = part.split(separator: "=", maxSplits: 1)
            guard kv.count == 2 else { continue }
            let name = kv[0].trimmingCharacters(in: .whitespaces)
            let value = kv[1].trimmingCharacters(in: .whitespaces)
            if !name.isEmpty, let c = make(name: name, value: value) { jar.cookies.append(c) }
        }
        return jar
    }

    func serialized() -> String {
        let list: [[String: Any]] = cookies.map {
            var d: [String: Any] = ["name": $0.name, "value": $0.value,
                                    "domain": $0.domain, "path": $0.path, "secure": $0.isSecure]
            if let e = $0.expiresDate { d["expirationDate"] = e.timeIntervalSince1970 }
            return d
        }
        let data = (try? JSONSerialization.data(withJSONObject: list)) ?? Data()
        return String(data: data, encoding: .utf8) ?? ""
    }

    mutating func merge(_ newCookies: [HTTPCookie]) {
        for c in newCookies where !c.value.isEmpty {
            cookies.removeAll { $0.name == c.name }
            cookies.append(c)
        }
    }
}

// ---------------------------------------------------------------- DOM scripts
// Cổng từ drivers/browser/dom.py của muse2api (+ mở wrapper video).
enum DOM {
    static let pageState = """
    (() => {
      const body = document.body ? document.body.innerText : '';
      const hydration = document.querySelector('[data-hatch-shell-hydration-state]');
      const input = document.querySelector('textarea, [contenteditable="true"], div[role="textbox"], input[type="text"]');
      const login = /log in|sign in|create an account/i.test(body.slice(0,2000)) && !input;
      return {
        ready: !!input && !body.includes('Connecting...'),
        hasInput: !!input,
        inputKind: input ? (input.tagName + ':' + (input.getAttribute('role')||'')) : '',
        login: login,
        path: location.pathname,
        title: document.title,
        head: body.slice(0, 800)
      };
    })()
    """
    static let softNewThread = """
    (() => {
      const router = window.next && window.next.router;
      if (!location.hostname.endsWith('muse.ai') || !router || typeof router.push !== 'function') return false;
      router.push('/thread/new');
      return true;
    })()
    """
    static let chatState = """
    (() => {
      const bubbles = [...document.querySelectorAll('div[class*="hatch-agent-bubble-bg"]')];
      const last = bubbles.length ? (bubbles[bubbles.length - 1].innerText || '').trim() : '';
      const atts = [...document.querySelectorAll('[data-testid^="hatch-chat-attachment-presentation-"]')].map(a => {
        const v = a.querySelector('video'), i = a.querySelector('img');
        const m = v || i;
        return {
          tid: a.getAttribute('data-testid') || '',
          kind: v ? 'video' : (i ? 'image' : 'unknown'),
          src: m ? (m.currentSrc || m.src || '') : '',
          ready: a.getAttribute('data-hatch-video-ready') || ''
        };
      });
      const tail = document.body ? document.body.innerText.slice(-600) : '';
      return { agentCount: bubbles.length, lastText: last,
               generating: !!document.querySelector('button[aria-label*="Stop" i]'),
               approval: !!document.querySelector('[data-testid="hatch-inline-approval-card"]'),
               attachments: atts, tail };
    })()
    """
    static let denyApprovals = """
    (() => {
      const denied = [];
      for (const card of document.querySelectorAll('[data-testid="hatch-inline-approval-card"]')) {
        const btn = [...card.querySelectorAll('button,[role=button]')]
          .find(b => /^(deny|decline|reject|don.t allow)$/i.test((b.innerText || '').trim()));
        if (btn && !btn.disabled) { btn.click(); denied.push('approval'); }
      }
      return denied;
    })()
    """
    static let clickSend = """
    (() => {
      const btn = [...document.querySelectorAll('button,[role=button]')]
        .filter(b => b.offsetParent !== null)
        .find(b => /send|submit/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('data-testid') || '')));
      if (!btn) return 'missing';
      if (btn.disabled) return 'disabled';
      btn.click();
      return 'clicked';
    })()
    """
    static let pressEnter = """
    (() => {
      const ta = document.querySelector('textarea, [contenteditable="true"], div[role="textbox"]');
      if (!ta) return false;
      for (const type of ['keydown', 'keyup']) {
        ta.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
      }
      return !((ta.value !== undefined ? ta.value : ta.innerText) || '');
    })()
    """
    static let inputEmpty = "!(document.querySelector('textarea') || {value: ''}).value"
    // Video xong hiện poster trong wrapper, chưa có thẻ <video>; bấm mở
    // wrapper mới materialise video blob (bài học sửa muse2api 21/12).
    static let openMedia = """
    (() => {
      let n = 0;
      for (const a of document.querySelectorAll('[data-testid^="hatch-chat-attachment-presentation-"]')) {
        if (!a.querySelector('video')) { a.click(); n++; }
      }
      return n;
    })()
    """
    static let lastBubbleMedia = """
    (() => {
      const bubbles = [...document.querySelectorAll('div[class*="hatch-agent-bubble-bg"]')];
      const b = bubbles.length ? bubbles[bubbles.length - 1] : null;
      if (!b) return { links: [] };
      const urls = [];
      const push = (u) => { if (u && !urls.includes(u)) urls.push(u); };
      b.querySelectorAll('video, source').forEach(m => push(m.currentSrc || m.src || ''));
      b.querySelectorAll('a[href]').forEach(a => push(a.href || ''));
      b.querySelectorAll('img').forEach(m => push(m.currentSrc || m.src || ''));
      const re = /https?:\\/\\/[^\\s)<>"']+/g;
      let mm; const text = b.innerText || '';
      while ((mm = re.exec(text))) push(mm[0]);
      return { links: urls };
    })()
    """
    static let fillInputBody = """
      const el = document.querySelector('textarea, [contenteditable="true"], div[role="textbox"], input[type="text"]');
      if (!el) return { ok: false, err: 'no-input path=' + location.pathname + ' title=' + document.title };
      el.focus(); el.click();
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, text);
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, text);
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      }
      const len = (el.value !== undefined ? el.value : el.innerText || '').length;
      return { ok: len > 0, len: len, err: len ? '' : 'empty-after-fill' };
    """
    static let fetchBase64Body = """
      try {
        const r = await fetch(url);
        const b = await r.blob();
        const buf = new Uint8Array(await b.arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        return { ok: true, mime: b.type || '', b64: btoa(s) };
      } catch (e) { return { ok: false, err: String(e) }; }
    """
}

struct WebViewBox: UIViewRepresentable {
    let webView: WKWebView
    func makeUIView(context: Context) -> WKWebView { webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

// ---------------------------------------------------------------- Engine
@MainActor
final class MuseEngine: ObservableObject {
    static let shared = MuseEngine()
    @Published var busy = false
    @Published var status = ""
    @Published var hasCookie = false
    let webView: WKWebView
    private var pageLoaded = false
    private var chatThreadActive = false

    init() {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.allowsInlineMediaPlayback = true
        webView = WKWebView(frame: .zero, configuration: cfg)
        webView.customUserAgent = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
        hasCookie = !Keychain.load().isEmpty
    }

    var jar: CookieJar { CookieJar.parse(Keychain.load()) }

    func saveCookie(_ raw: String) throws {
        let parsed = CookieJar.parse(raw)
        guard !parsed.cookies.isEmpty else {
            throw APIError(msg: "Không đọc được cookie nào. Dán nguyên JSON cookie export hoặc chuỗi name=value; ...")
        }
        guard parsed.missingSession.isEmpty else {
            throw APIError(msg: "Thiếu cookie phiên: \(parsed.missingSession.joined(separator: ", ")). Xuất cookie từ muse.ai đã đăng nhập rồi dán lại.")
        }
        Keychain.save(parsed.serialized())
        hasCookie = true
        pageLoaded = false
        chatThreadActive = false
        status = "Đã lưu \(parsed.cookies.count) cookie vào Keychain."
    }

    func deleteCookie() {
        Keychain.delete()
        hasCookie = false
        pageLoaded = false
        chatThreadActive = false
        status = "Đã xóa cookie."
    }

    // ---- session: GET /api/session xoay cookie + wake VM (upstream/muse.py)
    func renewSession() async throws -> String {
        var jar = self.jar
        guard !jar.cookies.isEmpty else { throw APIError(msg: "Chưa nhập cookie trong Cài đặt") }
        func request(_ url: String, method: String = "GET", body: [String: Any]? = nil) async throws -> (Data, HTTPURLResponse) {
            var req = URLRequest(url: URL(string: url)!)
            req.httpMethod = method
            req.timeoutInterval = 20
            req.setValue(jar.header, forHTTPHeaderField: "Cookie")
            req.setValue("https://muse.ai", forHTTPHeaderField: "Origin")
            req.setValue("https://muse.ai/thread/new", forHTTPHeaderField: "Referer")
            req.setValue("application/json", forHTTPHeaderField: "Accept")
            if let body {
                req.setValue("application/json", forHTTPHeaderField: "Content-Type")
                req.httpBody = try JSONSerialization.data(withJSONObject: body)
            }
            let (data, resp) = try await URLSession.shared.data(for: req)
            let http = resp as! HTTPURLResponse
            if let fields = http.allHeaderFields as? [String: String] {
                jar.merge(HTTPCookie.cookies(withResponseHeaderFields: fields, for: req.url!))
            }
            return (data, http)
        }
        let (data, http) = try await request("https://muse.ai/api/session")
        if http.statusCode == 401 || http.statusCode == 403 {
            throw APIError(msg: "Cookie bị muse.ai từ chối (HTTP \(http.statusCode)). Đăng nhập lại và xuất cookie mới.")
        }
        guard http.statusCode < 400 else { throw APIError(msg: "Máy chủ phiên trả HTTP \(http.statusCode)") }
        let json = (try? JSONSerialization.jsonObject(with: data)) ?? [:]
        func find(_ key: String, in obj: Any) -> String? {
            if let d = obj as? [String: Any] {
                if let v = d[key] { return "\(v)" }
                for v in d.values { if let r = find(key, in: v) { return r } }
            } else if let a = obj as? [Any] {
                for v in a { if let r = find(key, in: v) { return r } }
            }
            return nil
        }
        let vmState = find("vm_state", in: json) ?? "?"
        if let vmId = find("vm_id", in: json), vmState != "DISABLED" {
            _ = try? await request("https://muse.ai/api/hatch/vm/wake", method: "POST",
                                   body: ["vm_id": vmId, "retry_count": 0,
                                          "connect_attempt_id": UUID().uuidString])
        }
        Keychain.save(jar.serialized())
        return "Phiên đạt, máy ảo: \(vmState)."
    }

    // ---- JS helpers
    func js(_ script: String) async throws -> Any? {
        try await webView.evaluateJavaScript(script)
    }
    func jsDict(_ script: String) async throws -> [String: Any] {
        (try await js(script)) as? [String: Any] ?? [:]
    }
    func jsCall(_ body: String, args: [String: Any]) async throws -> Any? {
        try await webView.callAsyncJavaScript(body, arguments: args, in: nil, in: .page)
    }

    func applyCookies() async {
        let store = webView.configuration.websiteDataStore.httpCookieStore
        for c in jar.cookies { await store.setCookie(c) }
    }

    func waitReady(timeout: TimeInterval = 120) async throws {
        let deadline = Date().addingTimeInterval(timeout)
        var last = ""
        while Date() < deadline {
            if let st = try? await jsDict(DOM.pageState) {
                last = "path=\(st["path"] ?? "?") input=\(st["inputKind"] ?? "") title=\(st["title"] ?? "")"
                if (st["login"] as? Bool) == true {
                    throw APIError(msg: "muse.ai chuyển về trang đăng nhập: cookie hết hạn, xuất cookie mới. (\(last))")
                }
                if (st["ready"] as? Bool) == true { return }
            }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        throw APIError(msg: "Trang muse.ai chưa có ô chat sau \(Int(timeout)) giây. \(last). Kiểm tra mạng/cookie rồi thử lại.")
    }

    func newThread() async throws {
        chatThreadActive = false
        if pageLoaded, let ok = try? await js(DOM.softNewThread), (ok as? Bool) == true {
            do { try await waitReady(timeout: 10); return } catch { /* nạp lại trang */ }
        }
        await applyCookies()
        webView.load(URLRequest(url: URL(string: "https://muse.ai/thread/new")!))
        pageLoaded = true
        try await waitReady()
    }

    func ensureChatThread() async throws {
        if chatThreadActive, pageLoaded {
            if let st = try? await jsDict(DOM.pageState), (st["hasInput"] as? Bool) == true { return }
        }
        try await newThread()
    }

    func resetChat() { chatThreadActive = false }

    func send(_ prompt: String) async throws {
        var filled = false
        var lastErr = "?"
        for _ in 0..<40 {
            if let res = (try? await jsCall(DOM.fillInputBody, args: ["text": prompt])) as? [String: Any] {
                if (res["ok"] as? Bool) == true { filled = true; break }
                lastErr = "\(res["err"] ?? "?")"
            }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        guard filled else { throw APIError(msg: "Không điền được ô chat: \(lastErr)") }
        let deadline = Date().addingTimeInterval(8)
        while Date() < deadline {
            if let r = try? await js(DOM.clickSend), (r as? String) == "clicked" { return }
            try await Task.sleep(nanoseconds: 200_000_000)
        }
        _ = try? await js(DOM.pressEnter)
        try await Task.sleep(nanoseconds: 800_000_000)
        if let empty = try? await js(DOM.inputEmpty), (empty as? Bool) != true {
            throw APIError(msg: "Đã điền ô chat nhưng không tìm thấy nút gửi và Enter không gửi được.")
        }
    }

    func denyApprovals() async { _ = try? await js(DOM.denyApprovals) }

    func beginBusy() throws {
        guard hasCookie else { throw APIError(msg: "Chưa nhập cookie. Vào Cài đặt dán cookie Muse trước.") }
        guard !busy else { throw APIError(msg: "Đang chạy một yêu cầu khác, chờ xong rồi thử lại.") }
        busy = true
    }

    // ---- chat
    func chat(_ prompt: String, onUpdate: @escaping (String) -> Void) async throws -> String {
        try beginBusy()
        defer { busy = false }
        _ = try? await renewSession()
        try await ensureChatThread()
        let base = try await jsDict(DOM.chatState)
        let baseCount = (base["agentCount"] as? NSNumber)?.intValue ?? 0
        try await send(prompt)
        chatThreadActive = true
        let started = Date()
        var last: String?
        var stable = 0
        var gotFirst = false
        while true {
            let elapsed = Date().timeIntervalSince(started)
            if elapsed > 600 { throw APIError(msg: "Chờ trả lời quá lâu (600 giây).") }
            if !gotFirst, elapsed > 240 { throw APIError(msg: "Muse chưa trả lời sau 240 giây.") }
            try await Task.sleep(nanoseconds: 500_000_000)
            guard let st = try? await jsDict(DOM.chatState) else { continue }
            if (st["approval"] as? Bool) == true { await denyApprovals(); continue }
            let count = (st["agentCount"] as? NSNumber)?.intValue ?? 0
            let text = st["lastText"] as? String ?? ""
            guard count > baseCount, !text.isEmpty else { continue }
            gotFirst = true
            if text != last {
                last = text; stable = 0; onUpdate(text); continue
            }
            stable += 1
            let generating = (st["generating"] as? Bool) == true
            if (!generating && stable >= 4) || stable >= 40 { return text }
        }
    }

    // ---- media (ảnh/video)
    func media(kind: String, prompt: String, aspect: String,
               onStatus: @escaping (String) -> Void) async throws -> URL {
        try beginBusy()
        defer { busy = false }
        _ = try? await renewSession()
        try await newThread()
        let base = try await jsDict(DOM.chatState)
        let baseAtts = (base["attachments"] as? [Any])?.count ?? 0
        var baseCount = (base["agentCount"] as? NSNumber)?.intValue ?? 0
        let verb = kind == "image" ? "Generate an image" : "Generate a video"
        try await send("\(verb) (aspect ratio \(aspect)): \(prompt)")
        let timeout: TimeInterval = kind == "video" ? 1500 : 300
        let grace: TimeInterval = kind == "video" ? 90 : 10
        let started = Date()
        var textDoneAt: Date?
        var asked = false
        var denied = false
        while Date().timeIntervalSince(started) < timeout {
            try await Task.sleep(nanoseconds: 800_000_000)
            guard let st = try? await jsDict(DOM.chatState) else { continue }
            if (st["approval"] as? Bool) == true {
                await denyApprovals(); denied = true; textDoneAt = nil; continue
            }
            let atts = (st["attachments"] as? [[String: Any]]) ?? []
            let newAtts = Array(atts.dropFirst(min(baseAtts, atts.count)))
            if let fresh = newAtts.first(where: {
                ($0["kind"] as? String) == kind && !(($0["src"] as? String) ?? "").isEmpty
            }), let src = fresh["src"] as? String {
                onStatus("Đã có file, đang tải về máy...")
                return try await download(src: src, kind: kind)
            }
            let pending = newAtts.contains { (($0["tid"] as? String) ?? "").contains(kind) }
            let generating = (st["generating"] as? Bool) == true
            onStatus(generating || pending ? "Muse đang tạo \(kind == "video" ? "video" : "ảnh")... \(Int(Date().timeIntervalSince(started))) giây"
                                           : "Đang chờ kết quả... \(Int(Date().timeIntervalSince(started))) giây")
            if pending && !generating { _ = try? await js(DOM.openMedia) }
            if pending { textDoneAt = nil; continue }
            // Trả lời chữ xong mà chưa có file: chờ grace, hỏi đính kèm 1 lần,
            // rồi dò link trong bong bóng (như _settle_text_only của muse2api).
            let count = (st["agentCount"] as? NSNumber)?.intValue ?? 0
            let text = st["lastText"] as? String ?? ""
            guard count > baseCount, !text.isEmpty, !generating else { textDoneAt = nil; continue }
            if textDoneAt == nil { textDoneAt = Date() }
            guard let doneAt = textDoneAt, Date().timeIntervalSince(doneAt) >= grace else { continue }
            if !asked {
                asked = true; textDoneAt = nil; baseCount = count
                try await send("Please attach the final \(kind) file here in the chat"
                               + (denied ? " instead of uploading it." : ", as a single attachment."))
                continue
            }
            if let probe = try? await jsDict(DOM.lastBubbleMedia),
               let links = probe["links"] as? [String],
               let url = Self.pickMediaURL(links, kind: kind) {
                onStatus("Đã có link file, đang tải về máy...")
                return try await download(src: url, kind: kind)
            }
            throw APIError(msg: "Muse trả lời chữ mà không đính kèm file: \(String(text.prefix(200)))")
        }
        throw APIError(msg: "Tạo \(kind == "video" ? "video" : "ảnh") quá thời gian chờ.")
    }

    static func pickMediaURL(_ links: [String], kind: String) -> String? {
        let exts = kind == "video" ? [".mp4", ".webm", ".mov", ".m4v"]
                                   : [".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]
        func score(_ u: String) -> Int {
            let low = u.lowercased()
            let path = low.split(separator: "?").first.map(String.init) ?? low
            if low.hasPrefix("blob:") || exts.contains(where: { path.hasSuffix($0) }) { return 3 }
            if ["videodelivery.net", "cloudflarestream.com", "amazonaws.com",
                "storage.googleapis.com", "musecdn", "cdn.muse"].contains(where: { low.contains($0) }) { return 2 }
            if ["/media/", "/download", "/video", "/attachment", "/files/"].contains(where: { low.contains($0) }) { return 1 }
            return 0
        }
        let cands = links.filter { !$0.hasPrefix("mailto:") && !$0.hasPrefix("javascript:") }
            .sorted { score($0) > score($1) }
        return cands.first.flatMap { score($0) > 0 ? $0 : nil }
    }

    func download(src: String, kind: String) async throws -> URL {
        let res = (try await jsCall(DOM.fetchBase64Body, args: ["url": src])) as? [String: Any] ?? [:]
        guard (res["ok"] as? Bool) == true, let b64 = res["b64"] as? String,
              let data = Data(base64Encoded: b64) else {
            throw APIError(msg: "Tải file thất bại: \(res["err"] ?? "?")")
        }
        let mime = res["mime"] as? String ?? ""
        let ext = mime.contains("mp4") ? "mp4" : mime.contains("webm") ? "webm"
            : mime.contains("png") ? "png" : mime.contains("webp") ? "webp"
            : mime.contains("jpeg") || mime.contains("jpg") ? "jpg"
            : (kind == "video" ? "mp4" : "png")
        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent("muse-\(kind)-\(Int(Date().timeIntervalSince1970)).\(ext)")
        try data.write(to: url)
        return url
    }

    func testConnection() async throws -> String {
        try beginBusy()
        defer { busy = false }
        let session = try await renewSession()
        try await newThread()
        return "\(session) Trang muse.ai sẵn sàng, dùng được ngay."
    }
}

// ---------------------------------------------------------------- Views
@main
struct Muse2APIApp: App {
    var body: some Scene { WindowGroup { ContentView() } }
}

struct ContentView: View {
    @StateObject var engine = MuseEngine.shared
    var body: some View {
        ZStack {
            TabView {
                ChatView().tabItem { Label("Chat", systemImage: "message") }
                MediaView(kind: "image").tabItem { Label("Ảnh", systemImage: "photo") }
                MediaView(kind: "video").tabItem { Label("Video", systemImage: "film") }
                SettingsView().tabItem { Label("Cài đặt", systemImage: "gear") }
            }
            // Lớp trên cùng mờ 2%: WebKit vẫn render/hydrate (bị che hẳn
            // sau TabView thì trang không tải, không có ô chat).
            WebViewBox(webView: engine.webView)
                .opacity(0.02)
                .allowsHitTesting(false)
                .ignoresSafeArea()
        }
        .environmentObject(engine)
    }
}

struct Msg: Identifiable { let id = UUID(); let role: String; var text: String }

struct ChatView: View {
    @EnvironmentObject var engine: MuseEngine
    @State var msgs: [Msg] = []
    @State var input = ""
    var body: some View {
        NavigationStack {
            VStack {
                if !engine.hasCookie {
                    Text("Vào Cài đặt dán cookie Muse là dùng được ngay.")
                        .foregroundStyle(.secondary).padding()
                }
                ScrollViewReader { proxy in
                    ScrollView {
                        LazyVStack(alignment: .leading, spacing: 10) {
                            ForEach(msgs) { m in
                                Text(m.text).padding(10)
                                    .background(m.role == "user" ? Color.blue.opacity(0.2) : Color.gray.opacity(0.15))
                                    .cornerRadius(12)
                                    .frame(maxWidth: .infinity, alignment: m.role == "user" ? .trailing : .leading)
                                    .id(m.id)
                            }
                            if engine.busy { ProgressView() }
                        }.padding()
                    }
                    .scrollDismissesKeyboard(.interactively)
                    .onChange(of: msgs.count) { _ in if let last = msgs.last { proxy.scrollTo(last.id) } }
                }
                HStack {
                    TextField("Nhắn Muse...", text: $input, axis: .vertical).textFieldStyle(.roundedBorder)
                    Button("Gửi") { dismissKeyboard(); Task { await send() } }
                        .disabled(engine.busy || input.isEmpty)
                }.padding()
            }
            .navigationTitle("Muse2API Chat")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Mới") { engine.resetChat(); msgs = [] }
                }
            }
            .keyboardDismissable()
        }
    }
    func send() async {
        let text = input; input = ""
        msgs.append(Msg(role: "user", text: text))
        msgs.append(Msg(role: "assistant", text: "Đang chờ Muse..."))
        let idx = msgs.count - 1
        do {
            let reply = try await engine.chat(text) { partial in
                if msgs.indices.contains(idx) { msgs[idx].text = partial }
            }
            if msgs.indices.contains(idx) { msgs[idx].text = reply }
        } catch {
            if msgs.indices.contains(idx) { msgs[idx].text = "Lỗi: \(error.localizedDescription)" }
        }
    }
}

struct MediaView: View {
    @EnvironmentObject var engine: MuseEngine
    let kind: String
    @State var prompt = ""
    @State var aspect = "9:16"
    @State var status = ""
    @State var resultURL: URL?
    var body: some View {
        NavigationStack {
            Form {
                if !engine.hasCookie {
                    Section { Text("Vào Cài đặt dán cookie Muse là dùng được ngay.") }
                }
                Section(kind == "image" ? "Mô tả ảnh" : "Mô tả video") {
                    TextField("Ví dụ: cô gái quán cà phê hoàng hôn, chữa lành", text: $prompt, axis: .vertical)
                    Picker("Tỉ lệ", selection: $aspect) {
                        Text("Dọc 9:16").tag("9:16")
                        Text("Ngang 16:9").tag("16:9")
                        Text("Vuông 1:1").tag("1:1")
                    }
                    Button(engine.busy ? "Đang tạo..." : "Tạo") { dismissKeyboard(); Task { await create() } }
                        .disabled(engine.busy || prompt.isEmpty)
                }
                if !status.isEmpty { Section("Trạng thái") { Text(status) } }
                if let url = resultURL {
                    Section("Kết quả") {
                        if kind == "video" {
                            VideoPlayer(player: AVPlayer(url: url)).frame(height: 420)
                        } else if let img = UIImage(contentsOfFile: url.path) {
                            Image(uiImage: img).resizable().scaledToFit()
                        }
                        ShareLink(item: url) { Label("Chia sẻ / Lưu", systemImage: "square.and.arrow.up") }
                    }
                }
            }
            .scrollDismissesKeyboard(.immediately)
            .navigationTitle(kind == "image" ? "Tạo ảnh" : "Tạo video")
            .keyboardDismissable()
        }
    }
    func create() async {
        resultURL = nil; status = "Đang gửi yêu cầu..."
        do {
            resultURL = try await engine.media(kind: kind, prompt: prompt, aspect: aspect) { status = $0 }
            status = "Xong"
        } catch { status = "Lỗi: \(error.localizedDescription)" }
    }
}

struct SettingsView: View {
    @EnvironmentObject var engine: MuseEngine
    @State var cookieText = ""
    @State var result = ""
    var body: some View {
        NavigationStack {
            Form {
                Section("Cookie Muse") {
                    Text(engine.hasCookie ? "Đã có cookie lưu trong Keychain. Dán cookie mới để thay."
                                          : "Dán cookie Muse vào ô dưới rồi bấm Lưu cookie là dùng được ngay, không cần máy chủ hay khóa API.")
                        .font(.caption).foregroundStyle(.secondary)
                    ZStack(alignment: .topLeading) {
                        TextEditor(text: $cookieText)
                            .frame(height: 120)
                            .font(.system(.caption, design: .monospaced))
                            .autocapitalization(.none).autocorrectionDisabled(true)
                        if cookieText.isEmpty {
                            Text("Dán JSON cookie vào đây…")
                                .foregroundStyle(.secondary).padding(.top, 8).padding(.leading, 5)
                                .allowsHitTesting(false)
                        }
                    }
                    .onChange(of: cookieText) { _ in autoSave() }
                    Button {
                        dismissKeyboard(); save()
                    } label: {
                        Text("Lưu cookie").frame(maxWidth: .infinity).padding(.vertical, 6)
                    }
                    .buttonStyle(.borderedProminent)
                    .contentShape(Rectangle())
                    Button(engine.busy ? "Đang kiểm tra..." : "Kiểm tra kết nối") {
                        dismissKeyboard(); Task { await test() }
                    }.disabled(engine.busy || !engine.hasCookie)
                    if engine.hasCookie {
                        Button("Xóa cookie", role: .destructive) {
                            engine.deleteCookie(); result = engine.status
                        }
                    }
                    if !result.isEmpty { Text(result) }
                }
                Section("Cách lấy cookie") {
                    Text("Đăng nhập muse.ai, xuất cookie bằng tiện ích xuất cookie (JSON), dán nguyên khối vào ô trên. Cookie chỉ lưu trong Keychain của máy này, app gọi thẳng muse.ai. Bản 2.2 tích hợp toàn bộ muse2api vào app, kèm tắt bàn phím: chạm ngoài, bấm Xong hoặc cuộn.")
                }
            }
            .scrollDismissesKeyboard(.immediately)
            .navigationTitle("Cài đặt")
            .keyboardDismissable()
        }
    }
    func save() {
        let raw = cookieText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !raw.isEmpty else { result = "Chưa dán cookie. Dán JSON cookie vào ô trên trước."; return }
        do { try engine.saveCookie(raw); cookieText = ""; result = "✅ " + engine.status }
        catch { result = "Lỗi: \(error.localizedDescription)" }
    }
    // Dán đủ cookie phiên là tự lưu ngay, không cần bấm nút.
    func autoSave() {
        guard cookieText.contains("hatch_sess") else { return }
        do { try engine.saveCookie(cookieText); cookieText = ""; result = "✅ Tự lưu: " + engine.status }
        catch { /* chưa dán đủ, chờ bấm Lưu để xem lỗi rõ */ }
    }
    func test() async {
        do { result = try await engine.testConnection() }
        catch { result = "Lỗi: \(error.localizedDescription)" }
    }
}
