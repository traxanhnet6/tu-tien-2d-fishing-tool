import SwiftUI
import AVFoundation

@main struct VieNeuTTSApp: App { var body: some Scene { WindowGroup { ContentView() } } }

struct ContentView: View {
    @State private var text = ""
    @State private var server = UserDefaults.standard.string(forKey: "server") ?? "http://192.168.1.10:8080"
    @State private var voice = "datphi"
    @State private var status = ""
    @State private var busy = false
    @State private var lastData: Data?
    @State private var player: AVAudioPlayer?
    let voices = ["datphi","web5ngay5s","ngocngan","danmy","radionu","thanhthanhtv","anhquanb","zoespace","zoespace2","giong-mau-lich-su","hai_dang","thanh_binh","thai_son","xuan_vinh","doan_trang","duc_tri","tien_dat"]
    var body: some View {
        NavigationView {
            Form {
                Section("Server VieNeu") {
                    TextField("http://192.168.1.10:8080", text: $server).autocapitalization(.none)
                    Text("Chạy vieneu serve --model q8 --port 8080 trên máy của bạn, cùng Wi-Fi.").font(.footnote)
                }
                Section("Giọng") { Picker("Giọng", selection: $voice) { ForEach(voices, id: \.self) { Text($0) } } }
                Section("Văn bản") { TextEditor(text: $text).frame(minHeight: 140) }
                Section {
                    Button(busy ? "Đang tổng hợp…" : "ĐỌC") { speak() }.disabled(busy)
                    if let d = lastData {
                        ShareLink(item: d, preview: SharePreview("vieneu.mp3")) { Text("Lưu / chia sẻ MP3") }
                    }
                    if !status.isEmpty { Text(status).font(.footnote) }
                }
            }.navigationTitle("VieNeu TTS v0.2.9")
        }
    }
    func speak() {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if t.isEmpty { status = "Chưa nhập chữ."; return }
        UserDefaults.standard.set(server, forKey: "server")
        busy = true; status = "Đang tổng hợp giọng…"
        let base = server.trimmingCharacters(in: CharacterSet(charactersIn: "/ "))
        guard let url = URL(string: base + "/v1/audio/speech") else { busy = false; status = "Địa chỉ server sai."; return }
        var req = URLRequest(url: url); req.httpMethod = "POST"; req.timeoutInterval = 300
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["model":"vieneu","input":t,"voice":voice,"response_format":"mp3"])
        URLSession.shared.dataTask(with: req) { data, resp, err in
            DispatchQueue.main.async {
                busy = false
                if let err = err { status = "Lỗi: \(err.localizedDescription)"; return }
                guard let data = data, (resp as? HTTPURLResponse)?.statusCode == 200 else {
                    status = "Server lỗi: " + String(decoding: data ?? Data(), as: UTF8.self); return }
                lastData = data; status = "Xong, đang phát (\(data.count/1024) KB)."
                try? AVAudioSession.sharedInstance().setCategory(.playback)
                try? AVAudioSession.sharedInstance().setActive(true)
                player = try? AVAudioPlayer(data: data); player?.play()
            }
        }.resume()
    }
}
