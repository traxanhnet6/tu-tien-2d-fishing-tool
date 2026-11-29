import Foundation
import Network

/// Hồ proxy miễn phí cho chế độ "Tự động" (v10 — lệnh Bui 00:01 ngày
/// 2026-11-30), port từ ProxyPool.kt của APK:
/// - Tải danh sách proxy công khai từ 6 nguồn GitHub mở (proxifly,
///   TheSpeedX, monosans) — không đóng cứng danh sách vào app.
/// - Kiểm sống từng proxy: kết nối tới proxy rồi CONNECT tới CẢ trang game
///   (tutienpixel.online:443) lẫn máy chủ WebSocket (game.tutien2d.online:443)
///   — thiếu một trong hai là game đứng ở màn tải map.
/// - Mỗi ô một proxy khác nhau (loại proxy các ô khác đang dùng).
/// Giới hạn: proxy miễn phí không ổn định (hay chết, chậm). Game đi
/// HTTPS/WSS nên nội dung được mã hóa — proxy chỉ thấy đích đến.
enum ProxyPool {

    static let gameHost = "tutienpixel.online"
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
        var key: String { "\(kind.rawValue)|\(host)|\(port)" }
    }

    struct Found {
        var config: SlotProxyConfig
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

    /// Tìm một proxy còn sống cho ô `slot`, khác proxy các ô khác đang dùng.
    /// Kiểm tối đa 60 ứng viên song song, lấy 5 cái sống đầu tiên rồi chọn
    /// độ trễ thấp nhất (như APK). Trả nil nếu không tìm được.
    static func findForSlot(_ slot: Int) async -> Found? {
        let usedByOthers = Set((0..<ProxyStore.slotCount)
            .filter { $0 != slot }
            .map { ProxyStore.load(slot: $0) }
            .filter { $0.isUsable }
            .map { "\($0.kind.rawValue)|\($0.host)|\($0.port)" })
        let candidates = Array(await fetchCandidates()
            .filter { !usedByOthers.contains($0.key) }
            .prefix(60))
        guard !candidates.isEmpty else { return nil }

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
                if alive.count >= 5 { group.cancelAll(); break }
            }
        }
        guard let best = alive.min(by: { $0.1 < $1.1 }) else { return nil }
        var cfg = SlotProxyConfig()
        cfg.enabled = true
        cfg.kind = best.0.kind
        cfg.host = best.0.host
        cfg.port = best.0.port
        let ip = await exitIp(config: cfg)
        return Found(config: cfg, latencyMs: best.1, exitIp: ip)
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
                        socks5Handshake(conn, queue: queue, host: host, port: port, done: finish)
                    } else {
                        httpConnect(conn, queue: queue, host: host, port: port, done: finish)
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
                                    host: String, port: UInt16, done: @escaping (Bool) -> Void) {
        let req = "CONNECT \(host):\(port) HTTP/1.1\r\nHost: \(host):\(port)\r\nProxy-Connection: keep-alive\r\n\r\n"
        conn.send(content: Data(req.utf8), completion: .contentProcessed { err in
            if err != nil { done(false); return }
            readUntil(conn, queue: queue, marker: "\r\n\r\n", done: { text in
                done(text?.contains(" 200") ?? false)
            })
        })
    }

    private static func socks5Handshake(_ conn: NWConnection, queue: DispatchQueue,
                                        host: String, port: UInt16, done: @escaping (Bool) -> Void) {
        // Greeting: VER=5, NMETHODS=1, METHOD=0 (không xác thực).
        conn.send(content: Data([0x05, 0x01, 0x00]), completion: .contentProcessed { err in
            if err != nil { done(false); return }
            conn.receive(minimumIncompleteLength: 2, maximumLength: 2) { data, _, _, err in
                guard err == nil, let data = data, data.count == 2, data[0] == 0x05, data[1] == 0x00 else {
                    done(false); return
                }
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
        })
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
