import SwiftUI
import AVKit

@main
struct Muse2APIApp: App {
    var body: some Scene { WindowGroup { ContentView() } }
}

struct Settings {
    @AppStorage("serverURL") static var serverURL = ""
    @AppStorage("apiKey") static var apiKey = ""
    static var base: String { serverURL.trimmingCharacters(in: CharacterSet(charactersIn: "/ ")) }
}

struct APIError: LocalizedError { let msg: String; var errorDescription: String? { msg } }

func apiRequest(_ path: String, method: String = "GET", body: [String: Any]? = nil, timeout: TimeInterval = 120) async throws -> (Data, Int) {
    guard !Settings.base.isEmpty, let url = URL(string: Settings.base + path) else {
        throw APIError(msg: "Chưa nhập địa chỉ máy chủ muse2api trong Cài đặt")
    }
    var req = URLRequest(url: url); req.httpMethod = method; req.timeoutInterval = timeout
    if !Settings.apiKey.isEmpty { req.setValue("Bearer \(Settings.apiKey)", forHTTPHeaderField: "Authorization") }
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
                    .onChange(of: msgs.count) { _ in if let last = msgs.last { proxy.scrollTo(last.id) } }
                }
                HStack {
                    TextField("Nhắn Muse...", text: $input, axis: .vertical).textFieldStyle(.roundedBorder)
                    Button("Gửi") { Task { await send() } }.disabled(busy || input.isEmpty)
                }.padding()
            }.navigationTitle("Muse2API Chat")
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
                    Button(busy ? "Đang tạo..." : "Tạo") { Task { await create() } }.disabled(busy || prompt.isEmpty)
                }
                if !status.isEmpty { Section("Trạng thái") { Text(status) } }
                if let url = resultURL {
                    Section("Kết quả") {
                        if kind == "video" { VideoPlayer(player: AVPlayer(url: url)).frame(height: 420) }
                        else { AsyncImage(url: url) { img in img.resizable().scaledToFit() } placeholder: { ProgressView() } }
                        ShareLink(item: url) { Label("Chia sẻ / Lưu", systemImage: "square.and.arrow.up") }
                    }
                }
            }.navigationTitle(kind == "image" ? "Tạo ảnh" : "Tạo video")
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
    @State var testResult = ""
    var body: some View {
        NavigationStack {
            Form {
                Section("Máy chủ muse2api") {
                    TextField("Địa chỉ máy chủ, ví dụ https://...instabox.tech", text: $serverURL)
                        .autocapitalization(.none).keyboardType(.URL)
                    SecureField("Khóa API (tự nhập, app không chứa khóa sẵn)", text: $apiKey)
                    Button("Kiểm tra kết nối") { Task { await test() } }
                    if !testResult.isEmpty { Text(testResult) }
                }
                Section("Giới thiệu") {
                    Text("App gọi máy chủ muse2api của anh trên InstaBox. Cookie Muse nằm trên máy chủ, không nằm trong app.")
                }
            }.navigationTitle("Cài đặt")
        }
    }
    func test() async {
        do {
            let (data, code) = try await apiRequest("/v1/models", timeout: 30)
            testResult = code == 200 ? "Kết nối đạt: \(String(data: data, encoding: .utf8)?.prefix(200) ?? "")" : "Lỗi \(code)"
        } catch { testResult = "Lỗi: \(error.localizedDescription)" }
    }
}
