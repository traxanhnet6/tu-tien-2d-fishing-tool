import SwiftUI
import AVKit
import UIKit

func dismissKeyboard() {
    UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
}

extension View {
    // Tap anywhere outside a field, or the "Xong" button above the
    // keyboard, dismisses the keyboard. A plain tap gesture lets fields
    // and buttons consume their own taps first.
    func keyboardDismissable() -> some View {
        self
            .onTapGesture { dismissKeyboard() }
            .toolbar {
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button("Xong") { dismissKeyboard() }
                }
            }
    }
}

@main
struct Muse2APIApp: App {
    var body: some Scene { WindowGroup { ContentView() } }
}

struct Settings {
    // Read UserDefaults fresh on every request. A static @AppStorage wrapper
    // can hold the value from launch, so a key typed in Settings was not
    // sent and the server answered 401.
    static var serverURL: String { UserDefaults.standard.string(forKey: "serverURL") ?? "" }
    static var apiKey: String { cleanKey(UserDefaults.standard.string(forKey: "apiKey") ?? "") }
    static func cleanKey(_ raw: String) -> String {
        var k = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if k.lowercased().hasPrefix("bearer ") { k = String(k.dropFirst(7)).trimmingCharacters(in: .whitespaces) }
        return k.trimmingCharacters(in: CharacterSet(charactersIn: "\"' "))
    }
    static func cleanURL(_ raw: String) -> String {
        var u = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if !u.isEmpty && !u.contains("://") { u = "https://" + u }
        return u
    }
    static var base: String { cleanURL(serverURL) }
    // Build base + path while preserving a query such as ?_token=... that a
    // private InstaBox port link carries; plain concatenation broke it.
    static func url(_ path: String) -> URL? {
        guard var c = URLComponents(string: base), c.host != nil else { return nil }
        let basePath = c.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        c.path = "/" + (basePath.isEmpty ? "" : basePath + "/") + path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        return c.url
    }
}

struct APIError: LocalizedError { let msg: String; var errorDescription: String? { msg } }

func apiRequest(_ path: String, method: String = "GET", body: [String: Any]? = nil, timeout: TimeInterval = 120) async throws -> (Data, Int) {
    guard !Settings.base.isEmpty else {
        throw APIError(msg: "Chưa nhập địa chỉ máy chủ muse2api trong Cài đặt")
    }
    guard !Settings.apiKey.isEmpty else {
        throw APIError(msg: "Chưa nhập khóa API trong Cài đặt (ô Khóa API)")
    }
    guard let url = Settings.url(path) else {
        throw APIError(msg: "Địa chỉ máy chủ không hợp lệ: \(Settings.base)")
    }
    var req = URLRequest(url: url); req.httpMethod = method; req.timeoutInterval = timeout
    req.setValue("Bearer \(Settings.apiKey)", forHTTPHeaderField: "Authorization")
    req.setValue(Settings.apiKey, forHTTPHeaderField: "X-Api-Key")
    if let body { req.setValue("application/json", forHTTPHeaderField: "Content-Type"); req.httpBody = try JSONSerialization.data(withJSONObject: body) }
    let (data, resp) = try await URLSession.shared.data(for: req)
    return (data, (resp as? HTTPURLResponse)?.statusCode ?? 0)
}
func jsonObj(_ data: Data) -> [String: Any] { (try? JSONSerialization.jsonObject(with: data) as? [String: Any]) ?? [:] }

struct ContentView: View {
    var body: some View {
        TabView {
            ChatView().tabItem { Label("Chat", systemImage: "message") }
            MediaView(kind: "image").tabItem { Label("Ảnh", systemImage: "photo") }
            MediaView(kind: "video").tabItem { Label("Video", systemImage: "film") }
            SettingsView().tabItem { Label("Cài đặt", systemImage: "gear") }
        }
    }
}

struct Msg: Identifiable { let id = UUID(); let role: String; var text: String }

struct ChatView: View {
    @State var msgs: [Msg] = []
    @State var input = ""
    @State var busy = false
    var body: some View {
        NavigationStack {
            VStack {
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
                            if busy { ProgressView() }
                        }.padding()
                    }
                    .scrollDismissesKeyboard(.interactively)
                    .onChange(of: msgs.count) { _ in if let last = msgs.last { proxy.scrollTo(last.id) } }
                }
                HStack {
                    TextField("Nhắn Muse...", text: $input, axis: .vertical).textFieldStyle(.roundedBorder)
                    Button("Gửi") { dismissKeyboard(); Task { await send() } }.disabled(busy || input.isEmpty)
                }.padding()
            }.navigationTitle("Muse2API Chat")
            .keyboardDismissable()
        }
    }
    func send() async {
        let text = input; input = ""; busy = true
        msgs.append(Msg(role: "user", text: text))
        do {
            let history = msgs.map { ["role": $0.role, "content": $0.text] }
            let (data, code) = try await apiRequest("/v1/chat/completions", method: "POST",
                body: ["model": "muse-chat", "messages": history], timeout: 600)
            let j = jsonObj(data)
            if code != 200 { throw APIError(msg: "Lỗi \(code): \(String(data: data, encoding: .utf8) ?? "")") }
            let choices = j["choices"] as? [[String: Any]] ?? []
            let reply = (choices.first?["message"] as? [String: Any])?["content"] as? String ?? "(không có nội dung)"
            msgs.append(Msg(role: "assistant", text: reply))
        } catch { msgs.append(Msg(role: "assistant", text: "Lỗi: \(error.localizedDescription)")) }
        busy = false
    }
}

struct MediaView: View {
    let kind: String
    @State var prompt = ""
    @State var status = ""
    @State var resultURL: URL?
    @State var busy = false
    var body: some View {
        NavigationStack {
            Form {
                Section(kind == "image" ? "Mô tả ảnh" : "Mô tả video") {
                    TextField("Ví dụ: cô gái quán cà phê hoàng hôn, dọc 9:16", text: $prompt, axis: .vertical)
                    Button(busy ? "Đang tạo..." : "Tạo") { dismissKeyboard(); Task { await create() } }.disabled(busy || prompt.isEmpty)
                }
                if !status.isEmpty { Section("Trạng thái") { Text(status) } }
                if let url = resultURL {
                    Section("Kết quả") {
                        if kind == "video" { VideoPlayer(player: AVPlayer(url: url)).frame(height: 420) }
                        else { AsyncImage(url: url) { img in img.resizable().scaledToFit() } placeholder: { ProgressView() } }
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
        busy = true; resultURL = nil; status = "Đang gửi yêu cầu..."
        do {
            let path = kind == "image" ? "/v1/images/generations" : "/v1/videos"
            let model = kind == "image" ? "muse-image" : "muse-video"
            let (data, code) = try await apiRequest(path, method: "POST",
                body: ["model": model, "prompt": prompt, "async": true], timeout: 120)
            var j = jsonObj(data)
            if code != 200 && code != 202 { throw APIError(msg: "Lỗi \(code): \(String(data: data, encoding: .utf8) ?? "")") }
            if let urlStr = extractURL(j) { resultURL = URL(string: urlStr); status = "Xong"; busy = false; return }
            guard let taskId = (j["id"] as? String) ?? (j["task_id"] as? String) else {
                throw APIError(msg: "Máy chủ không trả mã tác vụ: \(String(data: data, encoding: .utf8) ?? "")")
            }
            status = "Đang tạo, chờ kết quả..."
            for i in 0..<240 {
                try await Task.sleep(nanoseconds: 15_000_000_000)
                let (d, _) = try await apiRequest("\(path)/\(taskId)", timeout: 60)
                j = jsonObj(d)
                let st = (j["status"] as? String) ?? ""
                status = "Trạng thái: \(st) (\(i * 15) giây)"
                if let urlStr = extractURL(j) { resultURL = URL(string: urlStr); status = "Xong"; break }
                if st == "failed" || st == "error" { throw APIError(msg: "Tạo thất bại: \(j["error"] ?? st)") }
            }
            if resultURL == nil { status = "Chờ quá lâu, thử lại sau" }
        } catch { status = "Lỗi: \(error.localizedDescription)" }
        busy = false
    }
    func extractURL(_ j: [String: Any]) -> String? {
        if let u = j["url"] as? String, u.hasPrefix("http") { return u }
        if let data = j["data"] as? [[String: Any]], let u = data.first?["url"] as? String { return u }
        if let result = j["result"] as? [String: Any] { return extractURL(result) }
        return nil
    }
}

struct SettingsView: View {
    @AppStorage("serverURL") var serverURL = ""
    @AppStorage("apiKey") var apiKey = ""
    @State var showKey = true
    @State var testResult = ""
    @State var testing = false
    var body: some View {
        NavigationStack {
            Form {
                Section("Máy chủ muse2api") {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Địa chỉ máy chủ").font(.headline)
                        TextField("https://18610-....instabox.tech", text: $serverURL)
                            .autocapitalization(.none).autocorrectionDisabled(true)
                            .keyboardType(.URL).font(.system(.body, design: .monospaced))
                        Text("Dán nguyên địa chỉ cổng 18610. Nếu link có ?_token=... thì giữ nguyên cả phần đó.")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("Khóa API").font(.headline)
                            Spacer()
                            Button(showKey ? "Ẩn" : "Hiện") { showKey.toggle() }
                                .font(.caption)
                        }
                        if showKey {
                            TextField("m2a-...", text: $apiKey)
                                .autocapitalization(.none).autocorrectionDisabled(true)
                                .font(.system(.body, design: .monospaced))
                        } else {
                            SecureField("m2a-...", text: $apiKey)
                                .autocapitalization(.none).autocorrectionDisabled(true)
                        }
                        Text(apiKey.isEmpty ? "Chưa nhập khóa — dán khóa m2a-... vào ô trên."
                             : "Đã nhập khóa: \(Settings.cleanKey(apiKey).prefix(8))… (\(Settings.cleanKey(apiKey).count) ký tự)")
                            .font(.caption)
                            .foregroundStyle(apiKey.isEmpty ? .red : .green)
                    }
                    Button(testing ? "Đang kiểm tra..." : "Kiểm tra kết nối") { dismissKeyboard(); Task { await test() } }
                        .disabled(testing)
                    if !testResult.isEmpty { Text(testResult) }
                }
                Section("Giới thiệu") {
                    Text("App gọi máy chủ muse2api của anh trên InstaBox. Cookie Muse nằm trên máy chủ, không nằm trong app. Bản 1.2: chạm ngoài ô nhập, bấm Xong trên bàn phím hoặc cuộn để tắt bàn phím.")
                }
            }
            .scrollDismissesKeyboard(.immediately)
            .navigationTitle("Cài đặt")
            .keyboardDismissable()
        }
    }
    func test() async {
        testing = true
        // Persist cleaned values so what is shown is exactly what is sent.
        serverURL = Settings.cleanURL(serverURL)
        apiKey = Settings.cleanKey(apiKey)
        do {
            let (data, code) = try await apiRequest("/v1/models", timeout: 30)
            let bodyText = String(data: data, encoding: .utf8) ?? ""
            if code == 200 {
                testResult = "Kết nối đạt (200). Máy chủ sẵn sàng."
            } else if code == 401 {
                testResult = "Lỗi 401: máy chủ từ chối khóa. Kiểm tra khóa m2a-... đã dán đúng chưa, và địa chỉ cổng riêng có cần ?_token=... không. Máy chủ trả: \(bodyText.prefix(160))"
            } else {
                testResult = "Lỗi \(code): \(bodyText.prefix(200))"
            }
        } catch { testResult = "Lỗi: \(error.localizedDescription)" }
        testing = false
    }
}
