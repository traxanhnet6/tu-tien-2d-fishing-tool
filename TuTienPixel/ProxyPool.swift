import Foundation
import Network

/// Hồ proxy miễn phí cho chế độ "Tự động" (v10 — lệnh Bui 00:01 ngày
/// 2026-11-30), port từ ProxyPool.kt của APK:
/// - Tải danh sách proxy công khai từ 6 nguồn GitHub mở (proxifly,
///   TheSpeedX, monosans) — không đóng cứng danh sách vào app.
/// - Kiểm sống từng proxy: kết nối tới proxy rồi CONNECT tới CẢ trang game
///   (tutien2d.com:443, v27 game doi domain) lẫn máy chủ WebSocket (game.tutien2d.online:443)
///   — thiếu một trong hai là game đứng ở màn tải map.
/// - Mỗi ô một proxy khác nhau (loại proxy các ô khác đang dùng).
/// Giới hạn: proxy miễn phí không ổn định (hay chết, chậm). Game đi
/// HTTPS/WSS nên nội dung được mã hóa — proxy chỉ thấy đích đến.
enum ProxyPool {

    static let gameHost = "tutien2d.com" // v27: game doi domain
    static let gameWsHost = "game.tutien2d.online"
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
        let ip = await exitIp(config: cfg)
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
        let custom = customCandidates().filter { !usedByOthers.contains($0.key) }
        var alive = await testBatch(custom, want: 5)
        if alive.isEmpty {
            let candidates = Array(await fetchCandidates()
                .filter { !usedByOthers.contains($0.key) }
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
        var excluded = Set<String>()
        var alive: [(Candidate, Int)] = []
        let custom = customCandidates()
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

    /// Kiểm sống một cấu hình proxy đã lưu (watchdog 5 phút): CONNECT tới cả
    /// 2 đích game. Trả độ trễ (ms) hoặc nil nếu chết.
    static func testConfig(_ config: SlotProxyConfig, password: String) async -> Int? {
        guard config.isUsable else { return nil }
        let c = Candidate(kind: config.kind,
                          host: config.host.trimmingCharacters(in: .whitespaces),
                          port: config.port,
                          user: config.username,
                          pass: password)
        return await testProxy(c, timeoutSec: 4)
    }

    /// Kiểm sống: CONNECT qua proxy tới cả 2 đích game. Trả độ trễ tổng (ms).
    static func testProxy(_ c: Candidate, timeoutSec: TimeInterval = 6) async -> Int? {
        let started = Date()
        guard await connectVia(c, host: gameHost, port: gamePort, timeoutSec: timeoutSec) else { return nil }
        guard await connectVia(c, host: gameWsHost, port: gamePort, timeoutSec: timeoutSec) else { return nil }
        return Int(Date().timeIntervalSince(started) * 1000)
    }

    /// IP ra qua proxy (HTTPS GET api.ipify.org qua chính proxy đó).
    static func exitIp(config: SlotProxyConfig) async -> String? {
        let session = ProxyStore.makeSession(config: config, password: "")
        defer { session.invalidateAndCancel() }
        var req = URLRequest(url: URL(string: "https://api.ipify.org?format=json")!)
        req.timeoutInterval = 10
        req.cachePolicy = .reloadIgnoringLocalCacheData
        guard let (data, _) = try? await session.data(for: req),
              let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let ip = obj["ip"] as? String else { return nil }
        return ip
    }

    // MARK: - Kết nối thô qua proxy (NWConnection)

    private static func connectVia(_ c: Candidate, host: String, port: UInt16,
                                   timeoutSec: TimeInterval) async -> Bool {
        guard let nwPort = NWEndpoint.Port(rawValue: UInt16(c.port)) else { return false }
        let conn = NWConnection(host: NWEndpoint.Host(c.host), port: nwPort, using: .tcp)
        let queue = DispatchQueue(label: "ttpx.proxytest")
        return await withCheckedContinuation { (cont: CheckedContinuation<Bool, Never>) in
            var finished = false
            func finish(_ ok: Bool) {
                if finished { return }
                finished = true
                conn.cancel()
                cont.resume(returning: ok)
            }
            queue.asyncAfter(deadline: .now() + timeoutSec) { finish(false) }
            conn.stateUpdateHandler = { state in
                switch state {
                case .ready:
                    if c.kind == .socks5 {
                        socks5Handshake(conn, queue: queue, host: host, port: port, user: c.user, pass: c.pass, done: finish)
                    } else {
                        httpConnect(conn, queue: queue, host: host, port: port, user: c.user, pass: c.pass, done: finish)
                    }
                case .failed, .cancelled:
                    finish(false)
                default:
                    break
                }
            }
            conn.start(queue: queue)
        }
    }

    private static func httpConnect(_ conn: NWConnection, queue: DispatchQueue,
                                    host: String, port: UInt16, user: String, pass: String,
                                    done: @escaping (Bool) -> Void) {
        var auth = ""
        if !user.isEmpty {
            let raw = Data("\(user):\(pass)".utf8).base64EncodedString()
            auth = "Proxy-Authorization: Basic \(raw)\r\n"
        }
        let req = "CONNECT \(host):\(port) HTTP/1.1\r\nHost: \(host):\(port)\r\nProxy-Connection: keep-alive\r\n\(auth)\r\n"
        conn.send(content: Data(req.utf8), completion: .contentProcessed { err in
            if err != nil { done(false); return }
            readUntil(conn, queue: queue, marker: "\r\n\r\n", done: { text in
                done(text?.contains(" 200") ?? false)
            })
        })
    }

    private static func socks5Handshake(_ conn: NWConnection, queue: DispatchQueue,
                                        host: String, port: UInt16, user: String, pass: String,
                                        done: @escaping (Bool) -> Void) {
        // Greeting: VER=5; có tài khoản thì chào cả 2 method (0=no-auth, 2=user/pass).
        let greeting: [UInt8] = user.isEmpty ? [0x05, 0x01, 0x00] : [0x05, 0x02, 0x00, 0x02]
        conn.send(content: Data(greeting), completion: .contentProcessed { err in
            if err != nil { done(false); return }
            conn.receive(minimumIncompleteLength: 2, maximumLength: 2) { data, _, _, err in
                guard err == nil, let data = data, data.count == 2, data[0] == 0x05, data[1] != 0xFF else {
                    done(false); return
                }
                if data[1] == 0x02 {
                    // Xác thực user/pass (RFC 1929).
                    let u = Array(user.utf8), p = Array(pass.utf8)
                    guard u.count <= 255, p.count <= 255 else { done(false); return }
                    var auth: [UInt8] = [0x01, UInt8(u.count)]
                    auth.append(contentsOf: u)
                    auth.append(UInt8(p.count))
                    auth.append(contentsOf: p)
                    conn.send(content: Data(auth), completion: .contentProcessed { err in
                        if err != nil { done(false); return }
                        conn.receive(minimumIncompleteLength: 2, maximumLength: 2) { data, _, _, err in
                            guard err == nil, let data = data, data.count == 2,
                                  data[0] == 0x01, data[1] == 0x00 else { done(false); return }
                            sendConnect()
                        }
                    })
                } else {
                    sendConnect()
                }
            }
        })
        func sendConnect() {
            // CONNECT theo tên miền (ATYP=3) để proxy tự phân giải DNS.
            let hostBytes = Array(host.utf8)
            var req: [UInt8] = [0x05, 0x01, 0x00, 0x03, UInt8(hostBytes.count)]
            req.append(contentsOf: hostBytes)
            req.append(UInt8(port >> 8)); req.append(UInt8(port & 0xff))
            conn.send(content: Data(req), completion: .contentProcessed { err in
                if err != nil { done(false); return }
                conn.receive(minimumIncompleteLength: 4, maximumLength: 4) { data, _, _, err in
                    guard err == nil, let data = data, data.count == 4,
                          data[0] == 0x05, data[1] == 0x00 else { done(false); return }
                    done(true)
                }
            })
        }
    }

    /// Đọc dữ liệu tới khi gặp marker (header HTTP) hoặc lỗi/hết dữ liệu.
    private static func readUntil(_ conn: NWConnection, queue: DispatchQueue,
                                  marker: String, done: @escaping (String?) -> Void) {
        var buffer = Data()
        func step() {
            conn.receive(minimumIncompleteLength: 1, maximumLength: 4096) { data, _, isComplete, err in
                if let data = data { buffer.append(data) }
                let text = String(data: buffer, encoding: .utf8) ?? ""
                if text.contains(marker) { done(text); return }
                if err != nil || isComplete || buffer.count > 16384 { done(text.isEmpty ? nil : text); return }
                step()
            }
        }
        step()
    }
}
