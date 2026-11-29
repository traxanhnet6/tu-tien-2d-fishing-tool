import Foundation
import Network
import Security

/// Cấu hình proxy của một ô tài khoản (v6 — lệnh Bui 12:53 ngày 2026-11-29:
/// mỗi ô/tài khoản chọn proxy riêng HTTP/HTTPS/SOCKS5 nhập tay).
/// Mật khẩu KHÔNG nằm trong struct này: lưu riêng ở Keychain.
struct SlotProxyConfig: Codable, Equatable {
    enum Kind: String, Codable {
        case http, https, socks5
    }

    var enabled: Bool = false
    var kind: Kind = .http
    var host: String = ""
    var port: Int = 0
    var username: String = ""

    var isUsable: Bool {
        enabled
            && !host.trimmingCharacters(in: .whitespaces).isEmpty
            && (1...65535).contains(port)
    }
}

/// Lưu/đọc cấu hình proxy từng ô + tạo ProxyConfiguration cho webview và
/// URLSession cho cầu GM fetch. Cấu hình (không mật khẩu) ở UserDefaults,
/// mật khẩu ở Keychain.
enum ProxyStore {
    static let slotCount = 6

    private static func defaultsKey(_ slot: Int) -> String { "ttpx.slot.\(slot).proxy" }
    private static let keychainService = "ttpx.proxy"
    private static func keychainAccount(_ slot: Int) -> String { "slot.\(slot)" }

    static func load(slot: Int) -> SlotProxyConfig {
        guard let data = UserDefaults.standard.data(forKey: defaultsKey(slot)),
              let cfg = try? JSONDecoder().decode(SlotProxyConfig.self, from: data) else {
            return SlotProxyConfig()
        }
        return cfg
    }

    static func password(slot: Int) -> String {
        KeychainStore.get(service: keychainService, account: keychainAccount(slot)) ?? ""
    }

    static func save(slot: Int, config: SlotProxyConfig, password: String) {
        if let data = try? JSONEncoder().encode(config) {
            UserDefaults.standard.set(data, forKey: defaultsKey(slot))
        }
        if password.isEmpty {
            KeychainStore.delete(service: keychainService, account: keychainAccount(slot))
        } else {
            KeychainStore.set(password, service: keychainService, account: keychainAccount(slot))
        }
    }

    /// Danh sách ô đang bật proxy (cho dòng trạng thái).
    static func enabledSlots() -> [Int] {
        (0..<slotCount).filter { load(slot: $0).isUsable }
    }

    /// ProxyConfiguration từ cấu hình + mật khẩu cho sẵn.
    /// allowFailover = false: proxy chết thì lỗi thẳng, KHÔNG tự rò kết nối
    /// trực tiếp — mỗi acc phải giữ IP riêng của nó.
    static func makeProxyConfiguration(config: SlotProxyConfig, password: String) -> ProxyConfiguration? {
        guard config.isUsable,
              let port = NWEndpoint.Port(rawValue: UInt16(config.port)) else { return nil }
        let host = config.host.trimmingCharacters(in: .whitespaces)
        let endpoint = NWEndpoint.hostPort(host: NWEndpoint.Host(host), port: port)
        var proxy: ProxyConfiguration
        switch config.kind {
        case .http:
            proxy = ProxyConfiguration(httpCONNECTProxy: endpoint)
        case .https:
            proxy = ProxyConfiguration(httpCONNECTProxy: endpoint, tlsOptions: NWProtocolTLS.Options())
        case .socks5:
            proxy = ProxyConfiguration(socksv5Proxy: endpoint)
        }
        proxy.allowFailover = false
        if !config.username.isEmpty {
            proxy.applyCredential(username: config.username, password: password)
        }
        return proxy
    }

    static func makeProxyConfiguration(slot: Int) -> ProxyConfiguration? {
        makeProxyConfiguration(config: load(slot: slot), password: password(slot: slot))
    }

    /// URLSession đi qua proxy (cầu GM fetch + nút Thử). Không có proxy thì
    /// trả session thường.
    static func makeSession(config: SlotProxyConfig, password: String) -> URLSession {
        let cfg = URLSessionConfiguration.default
        if let proxy = makeProxyConfiguration(config: config, password: password) {
            cfg.proxyConfigurations = [proxy]
        }
        return URLSession(configuration: cfg)
    }

    static func makeSession(slot: Int) -> URLSession {
        makeSession(config: load(slot: slot), password: password(slot: slot))
    }
}

/// Keychain tối thiểu cho mật khẩu proxy.
enum KeychainStore {
    static func set(_ value: String, service: String, account: String) {
        delete(service: service, account: account)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecValueData as String: Data(value.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock
        ]
        SecItemAdd(query as CFDictionary, nil)
    }

    static func get(service: String, account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    static func delete(service: String, account: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        SecItemDelete(query as CFDictionary)
    }
}
