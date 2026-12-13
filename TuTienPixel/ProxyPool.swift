import Foundation

/// Hồ proxy miễn phí cho chế độ "Tự động" (v10 — lệnh Bui 00:01 ngày
/// 2026-11-30), port từ ProxyPool.kt của APK:
/// - Tải danh sách proxy công khai từ 6 nguồn GitHub mở (proxifly,
///   TheSpeedX, monosans) — không đóng cứng danh sách vào app.
/// - Kiểm sống từng proxy bằng HTTPS thật qua chính proxy đó tới trang
///   game (tutienpixel.online, v27 game đổi domain) + máy chủ WebSocket
///   game.tutienpixel.online (runtime-config client live 2026-12-09 còn
///   ws.tutienpixel.online trong nước, nhưng host đó không trả HTTP thường,
///   chỉ nhận nâng cấp WSS, nên không đưa vào cổng kiểm bắt buộc —
///   đòi phản hồi HTTP ở đó sẽ loại hết proxy).
///   v29 (Bui báo 06:02 ngày 2026-12-09: 4 ô lỗi chứng nhận/URL/timeout):
///   bản cũ chỉ CONNECT thô, proxy chặn giữa đường (MITM) vẫn qua cổng
///   rồi WKWebView mới báo chứng nhận không hợp lệ. Kiểm bằng URLSession
///   ép bắt tay TLS + kiểm chứng nhận đúng host như WebView, proxy giả
///   chứng nhận bị loại ngay từ vòng kiểm, không được gán cho ô.
/// - Mỗi ô một proxy khác nhau (loại proxy các ô khác đang dùng) và loại
///   proxy đã gây lỗi tải trang (danh sách đen 24 giờ, markBad).
/// Giới hạn: proxy miễn phí không ổn định (hay chết, chậm). Game đi
/// HTTPS/WSS nên nội dung được mã hóa — proxy chỉ thấy đích đến.
enum ProxyPool {

    static let gameHost = "tutienpixel.online" // v27: game doi domain
    static let gameWsHost = "game.tutienpixel.online"
    static let gameWsHostVN = "ws.tutienpixel.online" // serverUrlTrongNuoc
    static let gamePort: UInt16 = 443

    /// Nguồn danh sách proxy công khai (URL -> scheme mặc định khi dòng
    /// không ghi scheme) — cùng 6 nguồn với ProxyPool.kt của APK.
    private static let sources: [(String, SlotProxyConfig.Kind)] = [
        ("https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/http/data.txt", .http),
        ("https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/socks5/data.txt", .socks5),
        ("https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt", .http),
        ("https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks5.txt", .socks5),
        ("https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt", .http),
        ("https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks5.txt", .socks5)
    ]

    struct Candidate {
        var kind: SlotProxyConfig.Kind
        var host: String
        var port: Int
        var user: String = ""
        var pass: String = ""
        var key: String { "\(kind.rawValue)|\(host)|\(port)" }
    }

    struct Found {
        var config: SlotProxyConfig
        var password: String = ""
        var latencyMs: Int
        var exitIp: String?
    }

    /// Phân tích một dòng "ip:port" (có thể có tiền tố scheme); nil nếu sai dạng.
    static func parseLine(_ line: String, defaultKind: SlotProxyConfig.Kind) -> Candidate? {
        let s = line.trimmingCharacters(in: .whitespaces)
        guard !s.isEmpty else { return nil }
        var kind = defaultKind
        var rest = s
        if let r = s.range(of: "://") {
            let scheme = s[..<r.lowerBound].lowercased()
            kind = (scheme == "socks5") ? .socks5 : .http
            rest = String(s[r.upperBound...])
        }
        let parts = rest.split(separator: ":")
        guard parts.count == 2, let port = Int(parts[1]), (1...65535).contains(port) else { return nil }
        let host = String(parts[0])
        let octets = host.split(separator: ".")
        guard octets.count == 4, octets.allSatisfy({ Int($0) != nil && (0...255).contains(Int($0)!) }) else { return nil }
        return Candidate(kind: kind, host: host, port: port)
    }

    // MARK: - Danh sách proxy riêng (v19 — Bui lệnh 13:58 ngày 2026-12-02)

    private static let customListKey = "ttpx.proxy.customList"

    /// Nguyên văn danh sách proxy riêng đã lưu (rỗng nếu chưa có).
    static func customListText() -> String {
        UserDefaults.standard.string(forKey: customListKey) ?? ""
    }

    /// Lưu danh sách proxy riêng; trả số proxy hợp lệ.
    @discardableResult
    static func saveCustomListText(_ text: String) -> Int {
        UserDefaults.standard.set(text, forKey: customListKey)
        return parseCustomList(text).count
    }

    /// Phân tích một dòng proxy riêng "[scheme://][user:pass@]host:port"
    /// (host có thể là tên miền); nil nếu sai dạng.
    static func parseCustomLine(_ line: String) -> Candidate? {
        var s = line.trimmingCharacters(in: .whitespaces)
        guard !s.isEmpty else { return nil }
        var kind: SlotProxyConfig.Kind = .http
        if let r = s.range(of: "://") {
            let scheme = s[..<r.lowerBound].lowercased()
            kind = (scheme == "socks5") ? .socks5 : .http
            s = String(s[r.upperBound...])
        }
        var user = ""
        var pass = ""
        if let at = s.lastIndex(of: "@") {
            let auth = String(s[..<at])
            s = String(s[s.index(after: at)...])
            if let colon = auth.firstIndex(of: ":") {
                user = String(auth[..<colon])
                pass = String(auth[auth.index(after: colon)...])
            } else {
                user = auth
            }
        }
        guard let colon = s.lastIndex(of: ":"),
              let port = Int(s[s.index(after: colon)...]),
              (1...65535).contains(port) else { return nil }
        let host = String(s[..<colon])
        guard !host.isEmpty, !host.contains(" ") else { return nil }
        return Candidate(kind: kind, host: host, port: port, user: user, pass: pass)
    }

    /// Phân tích toàn bộ danh sách proxy riêng (nhiều dòng), khử trùng theo key.
    static func parseCustomList(_ text: String) -> [Candidate] {
        var seen: [String: Candidate] = [:]
        var order: [String] = []
        for line in text.split(separator: "\n") {
            guard let c = parseCustomLine(String(line)) else { continue }
            if seen[c.key] == nil { seen[c.key] = c; order.append(c.key) }
        }
        return order.compactMap { seen[$0] }
    }

    /// Ứng viên từ danh sách proxy riêng đã lưu.
    static func customCandidates() -> [Candidate] {
        parseCustomList(customListText())
    }

    // MARK: - Danh sách đen proxy đã gây lỗi (v29)

    private static let badListKey = "ttpx.proxy.badList"
    private static let badTTL: TimeInterval = 24 * 3600

    /// Đánh dấu proxy vừa gây lỗi tải trang (chứng nhận/URL/timeout) để
    /// không gán lại cho bất kỳ ô nào trong 24 giờ.
    static func markBad(kind: SlotProxyConfig.Kind, host: String, port: Int) {
        let key = "\(kind.rawValue)|\(host.trimmingCharacters(in: .whitespaces))|\(port)"
        var bad = (UserDefaults.standard.dictionary(forKey: badListKey) as? [String: Double]) ?? [:]
        bad[key] = Date().timeIntervalSince1970
        UserDefaults.standard.set(bad, forKey: badListKey)
    }

    static func badKeys() -> Set<String> {
        var bad = (UserDefaults.standard.dictionary(forKey: badListKey) as? [String: Double]) ?? [:]
        let cutoff = Date().timeIntervalSince1970 - badTTL
        let before = bad.count
        bad = bad.filter { $0.value > cutoff }
        if bad.count != before {
            UserDefaults.standard.set(bad, forKey: badListKey)
        }
        return Set(bad.keys)
    }

    /// Tải + gộp + khử trùng ứng viên từ mọi nguồn (nền).
    static func fetchCandidates(maxPerSource: Int = 4000) async -> [Candidate] {
        var found: [String: Candidate] = [:]
        var order: [String] = []
        for (urlStr, defKind) in sources {
            guard let url = URL(string: urlStr) else { continue }
            var req = URLRequest(url: url)
            req.timeoutInterval = 10
            req.cachePolicy = .reloadIgnoringLocalCacheData
            req.setValue("ToolTuTienPixel-iOS", forHTTPHeaderField: "User-Agent")
            guard let (data, resp) = try? await URLSession.shared.data(for: req),
                  (resp as? HTTPURLResponse)?.statusCode == 200,
                  let text = String(data: data, encoding: .utf8) else { continue }
            var n = 0
            for line in text.split(separator: "\n") {
                guard let c = parseLine(String(line), defaultKind: defKind) else { continue }
                if found[c.key] == nil { found[c.key] = c; order.append(c.key) }
                n += 1
                if n >= maxPerSource { break }
            }
        }
        return order.compactMap { found[$0] }.shuffled()
    }

    /// Kiểm một loạt ứng viên song song; dừng khi đủ `want` proxy sống.
    /// Trả danh sách sống đã sắp xếp độ trễ thấp nhất trước.
    static func testBatch(_ candidates: [Candidate], want: Int) async -> [(Candidate, Int)] {
        guard !candidates.isEmpty, want > 0 else { return [] }
        var alive: [(Candidate, Int)] = []
        await withTaskGroup(of: (Candidate, Int)?.self) { group in
            for c in candidates {
                group.addTask {
                    guard let ms = await testProxy(c) else { return nil }
                    return (c, ms)
                }
            }
            for await r in group {
                if let r = r { alive.append(r) }
                if alive.count >= want { group.cancelAll(); break }
            }
        }
        return alive.sorted { $0.1 < $1.1 }
    }

    private static func makeFound(_ c: Candidate, latencyMs: Int) async -> Found {
        var cfg = SlotProxyConfig()
        cfg.enabled = true
        cfg.kind = c.kind
        cfg.host = c.host
        cfg.port = c.port
        cfg.username = c.user
        let ip = await exitIp(config: cfg, password: c.pass)
        return Found(config: cfg, password: c.pass, latencyMs: latencyMs, exitIp: ip)
    }

    /// Tìm một proxy còn sống cho ô `slot`, khác proxy các ô khác đang dùng.
    /// Ưu tiên danh sách proxy riêng của Bui trước (v19), thiếu mới lấy từ
    /// danh sách công khai (kiểm tối đa 60 ứng viên, lấy 5 cái sống đầu tiên
    /// rồi chọn độ trễ thấp nhất — như APK). Trả nil nếu không tìm được.
    static func findForSlot(_ slot: Int) async -> Found? {
        let usedByOthers = Set((0..<ProxyStore.slotCount)
            .filter { $0 != slot }
            .map { ProxyStore.load(slot: $0) }
            .filter { $0.isUsable }
            .map { "\($0.kind.rawValue)|\($0.host)|\($0.port)" })
        let bad = badKeys()
        let custom = customCandidates().filter { !usedByOthers.contains($0.key) && !bad.contains($0.key) }
        var alive = await testBatch(custom, want: 5)
        if alive.isEmpty {
            let candidates = Array(await fetchCandidates()
                .filter { !usedByOthers.contains($0.key) && !bad.contains($0.key) }
                .prefix(60))
            alive = await testBatch(candidates, want: 5)
        }
        guard let best = alive.first else { return nil }
        return await makeFound(best.0, latencyMs: best.1)
    }

    /// v19: tìm proxy còn sống KHÁC NHAU cho mọi ô cùng lúc (nút "Gán proxy
    /// cho mọi ô"): kiểm danh sách riêng trước, thiếu mới lấy từ danh sách
    /// công khai. Trả map slot -> Found (ô nào không có là chưa tìm được).
    static func findForAllSlots() async -> [Int: Found] {
        let slots = Array(0..<ProxyStore.slotCount)
        var excluded = badKeys()
        var alive: [(Candidate, Int)] = []
        let custom = customCandidates().filter { !excluded.contains($0.key) }
        for r in await testBatch(custom, want: slots.count + 4) {
            if alive.count >= slots.count { break }
            if excluded.contains(r.0.key) { continue }
            alive.append(r)
            excluded.insert(r.0.key)
        }
        if alive.count < slots.count {
            let candidates = Array(await fetchCandidates()
                .filter { !excluded.contains($0.key) }
                .prefix(60))
            for r in await testBatch(candidates, want: slots.count - alive.count + 4) {
                if alive.count >= slots.count { break }
                if excluded.contains(r.0.key) { continue }
                alive.append(r)
                excluded.insert(r.0.key)
            }
        }
        var result: [Int: Found] = [:]
        for (i, slot) in slots.enumerated() {
            guard i < alive.count else { break }
            result[slot] = await makeFound(alive[i].0, latencyMs: alive[i].1)
        }
        return result
    }

    /// Kiểm sống một cấu hình proxy đã lưu (watchdog 5 phút): HTTPS kiểm
    /// chứng nhận tới trang game + máy chủ WebSocket. Trả độ trễ (ms)
    /// hoặc nil nếu chết.
    static func testConfig(_ config: SlotProxyConfig, password: String) async -> Int? {
        guard config.isUsable else { return nil }
        let c = Candidate(kind: config.kind,
                          host: config.host.trimmingCharacters(in: .whitespaces),
                          port: config.port,
                          user: config.username,
                          pass: password)
        return await testProxy(c, timeoutSec: 6)
    }

    /// Kiểm sống v29: HTTPS thật qua chính proxy tới trang game + máy chủ
    /// WebSocket game.tutienpixel.online. URLSession
    /// dùng cùng ProxyConfiguration với WKWebView nên bắt tay TLS + kiểm
    /// chứng nhận đúng host như lúc tải trang thật: proxy MITM/chứng nhận
    /// giả, proxy trả URL lạ, proxy treo đều bị loại ở vòng này. Chỉ cần
    /// có phản hồi HTTP (kể cả 4xx ở host WebSocket) là TLS + đường đi
    /// thông; lỗi mạng/TLS/timeout là chết. Trả độ trễ tổng (ms).
    static func testProxy(_ c: Candidate, timeoutSec: TimeInterval = 8) async -> Int? {
        var cfg = SlotProxyConfig()
        cfg.enabled = true
        cfg.kind = c.kind
        cfg.host = c.host
        cfg.port = c.port
        cfg.username = c.user
        let session = ProxyStore.makeSession(config: cfg, password: c.pass)
        defer { session.invalidateAndCancel() }
        let urls = [
            "https://\(gameHost)/?choi",
            "https://\(gameWsHost)/"
        ]
        let started = Date()
        let ok = await withTaskGroup(of: Bool.self) { group in
            for urlStr in urls {
                group.addTask {
                    guard let url = URL(string: urlStr) else { return false }
                    var req = URLRequest(url: url)
                    req.httpMethod = "GET"
                    req.timeoutInterval = timeoutSec
                    req.cachePolicy = .reloadIgnoringLocalCacheData
                    req.setValue("ToolTuTienPixel-iOS", forHTTPHeaderField: "User-Agent")
                    do {
                        let (_, resp) = try await session.data(for: req)
                        return resp is HTTPURLResponse
                    } catch {
                        return false
                    }
                }
            }
            for await r in group {
                if !r { group.cancelAll(); return false }
            }
            return true
        }
        guard ok else { return nil }
        return Int(Date().timeIntervalSince(started) * 1000)
    }

    /// IP ra qua proxy (HTTPS GET api.ipify.org qua chính proxy đó).
    static func exitIp(config: SlotProxyConfig, password: String) async -> String? {
        let session = ProxyStore.makeSession(config: config, password: password)
        defer { session.invalidateAndCancel() }
        var req = URLRequest(url: URL(string: "https://api.ipify.org?format=json")!)
        req.timeoutInterval = 10
        req.cachePolicy = .reloadIgnoringLocalCacheData
        guard let (data, _) = try? await session.data(for: req),
              let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let ip = obj["ip"] as? String else { return nil }
        return ip
    }

}
