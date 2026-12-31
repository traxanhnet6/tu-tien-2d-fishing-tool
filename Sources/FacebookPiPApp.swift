import SwiftUI
import UIKit
import AVFoundation
import AVKit
import MediaPlayer
import WebKit
import Photos

// MARK: - App entry

@main
struct FacebookPiPApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        AudioSessionManager.activate()
        return true
    }
    // v1.9: allow landscape for full-screen video (portrait + landscape).
    func application(_ application: UIApplication,
                     supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
        .allButUpsideDown
    }
}

enum AudioSessionManager {
    static func activate() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .moviePlayback, options: [])
            try session.setActive(true)
        } catch {
            print("Audio session error: \(error)")
        }
    }
}

// MARK: - Facebook public link resolver
// Only reads the public page HTML a browser would receive (og:video meta /
// playable_url fields). No login bypass, no DRM circumvention. If Facebook
// serves a login wall, resolution fails and the user is told plainly.

enum ResolveError: LocalizedError {
    case invalidURL
    case loginWall
    case noStreamFound
    case network(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL: return "Link không hợp lệ."
        case .loginWall:
            return "Facebook yêu cầu đăng nhập cho video này nên app không lấy được luồng phát. Hãy thử video/Reel công khai khác, hoặc dán link file .mp4/.m3u8 trực tiếp."
        case .noStreamFound:
            return "Không tìm thấy luồng phát công khai trong trang. Video có thể riêng tư, bị giới hạn khu vực, hoặc Facebook đã đổi cấu trúc trang."
        case .network(let message): return "Lỗi mạng: \(message)"
        }
    }
}

struct ResolvedVideo {
    let streamURL: URL
    let title: String
    let thumbnailURL: URL?
    let sourceURL: URL
}

enum FacebookResolver {
    static func resolve(_ raw: String) async throws -> ResolvedVideo {
        let trimmed = HostFilter.stripTracking(raw)
        guard let url = URL(string: trimmed),
              let scheme = url.scheme?.lowercased(),
              scheme == "http" || scheme == "https" else {
            throw ResolveError.invalidURL
        }
        if HostFilter.isBlocked(url) { throw ResolveError.network("Host bị chặn bởi bộ lọc quảng cáo/tracker trong app.") }
        let lower = url.absoluteString.lowercased()
        // Direct stream links play as-is.
        if lower.contains(".mp4") || lower.contains(".m3u8") || lower.contains(".mov") {
            return ResolvedVideo(streamURL: url,
                                 title: url.lastPathComponent,
                                 thumbnailURL: nil,
                                 sourceURL: url)
        }
        let html = try await fetchHTML(url)
        if let stream = extractStream(from: html) {
            if HostFilter.isBlocked(stream) { throw ResolveError.network("Luồng phát nằm trên host quảng cáo/tracker nên đã bị chặn.") }
            return ResolvedVideo(streamURL: stream,
                                 title: extractMeta(html, property: "og:title") ?? "Video Facebook",
                                 thumbnailURL: extractMeta(html, property: "og:image").flatMap(URL.init(string:)),
                                 sourceURL: url)
        }
        let lowered = html.lowercased()
        if lowered.contains("login") && (lowered.contains("log in") || lowered.contains("đăng nhập")) {
            throw ResolveError.loginWall
        }
        throw ResolveError.noStreamFound
    }

    private static func fetchHTML(_ url: URL) async throws -> String {
        var request = URLRequest(url: url)
        request.timeoutInterval = 30
        request.setValue("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
                         forHTTPHeaderField: "User-Agent")
        request.setValue("vi-VN,vi;q=0.9,en;q=0.8", forHTTPHeaderField: "Accept-Language")
        do {
            let (data, _) = try await URLSession.shared.data(for: request)
            return String(decoding: data, as: UTF8.self)
        } catch {
            throw ResolveError.network(error.localizedDescription)
        }
    }

    private static func unescape(_ s: String) -> String {
        var out = s
        out = out.replacingOccurrences(of: "\\/", with: "/")
        out = out.replacingOccurrences(of: "\\u0026", with: "&")
        out = out.replacingOccurrences(of: "&amp;", with: "&")
        out = out.replacingOccurrences(of: "\\u003C", with: "<")
        out = out.replacingOccurrences(of: "\\u003E", with: ">")
        // Decode remaining \uXXXX escapes.
        if let regex = try? NSRegularExpression(pattern: "\\\\u([0-9a-fA-F]{4})") {
            let ns = out as NSString
            var result = ""
            var last = 0
            for match in regex.matches(in: out, range: NSRange(location: 0, length: ns.length)) {
                result += ns.substring(with: NSRange(location: last, length: match.range.location - last))
                let hex = ns.substring(with: match.range(at: 1))
                if let code = UInt32(hex, radix: 16), let scalar = UnicodeScalar(code) {
                    result += String(scalar)
                }
                last = match.range.location + match.range.length
            }
            result += ns.substring(from: last)
            out = result
        }
        return out
    }

    private static func firstMatch(_ pattern: String, in text: String) -> String? {
        guard let regex = try? NSRegularExpression(pattern: pattern) else { return nil }
        let ns = text as NSString
        guard let match = regex.firstMatch(in: text, range: NSRange(location: 0, length: ns.length)),
              match.numberOfRanges > 1 else { return nil }
        return ns.substring(with: match.range(at: 1))
    }

    private static func extractMeta(_ html: String, property: String) -> String? {
        let patterns = [
            "<meta[^>]+property=\"\(property)\"[^>]+content=\"([^\"]+)\"",
            "<meta[^>]+content=\"([^\"]+)\"[^>]+property=\"\(property)\""
        ]
        for pattern in patterns {
            if let value = firstMatch(pattern, in: html) { return unescape(value) }
        }
        return nil
    }

    private static func extractStream(from html: String) -> URL? {
        // og:video meta first (what link previews use).
        for property in ["og:video:secure_url", "og:video:url", "og:video"] {
            if let value = extractMeta(html, property: property),
               let url = URL(string: value), url.scheme?.hasPrefix("http") == true {
                return url
            }
        }
        // JSON fields Facebook embeds for public videos, HD preferred.
        let keys = [
            "browser_native_hd_url",
            "playable_url_quality_hd",
            "browser_native_sd_url",
            "playable_url"
        ]
        for key in keys {
            if let value = firstMatch("\"\(key)\"\\s*:\\s*\"([^\"]+)\"", in: html) {
                let cleaned = unescape(value)
                if let url = URL(string: cleaned), url.scheme?.hasPrefix("http") == true {
                    return url
                }
            }
        }
        // Last resort: any direct .mp4 in the page.
        if let value = firstMatch("(https?:[^\"'\\\\ ]+\\.mp4[^\"'\\\\ ]*)", in: html) {
            return URL(string: unescape(value))
        }
        return nil
    }
}

// MARK: - Player controller (PiP + background + lock screen)

@MainActor
final class PlayerController: NSObject, ObservableObject {
    @Published var isPlaying = false
    @Published var title: String = ""
    @Published var statusMessage: String = ""
    @Published var currentTimeSec: Double = 0
    @Published var durationSec: Double = 0

    let player = AVPlayer()
    private var pipController: AVPictureInPictureController?
    private weak var playerLayer: AVPlayerLayer?
    private var timeObserver: Any?
    private var currentSource: URL?
    @Published var currentStreamURL: URL?
    @Published var currentSourceURL: URL?

    override init() {
        super.init()
        player.allowsExternalPlayback = true
        setupRemoteCommands()
    }

    func attach(layer: AVPlayerLayer) {
        playerLayer = layer
        if AVPictureInPictureController.isPictureInPictureSupported() {
            pipController = AVPictureInPictureController(playerLayer: layer)
            pipController?.delegate = self
            pipController?.canStartPictureInPictureAutomaticallyFromInline = true
        }
    }

    func load(_ video: ResolvedVideo, startAt: Double = 0) {
        AudioSessionManager.activate()
        title = video.title
        currentSource = video.sourceURL
        currentStreamURL = video.streamURL
        currentSourceURL = video.sourceURL
        let item = AVPlayerItem(url: video.streamURL)
        player.replaceCurrentItem(with: item)
        if startAt > 1 { player.seek(to: CMTime(seconds: startAt, preferredTimescale: 600)) }
        currentTimeSec = startAt
        durationSec = 0
        player.play()
        isPlaying = true
        statusMessage = "Đang phát. Bấm PiP, toàn màn hình, hoặc vuốt về màn hình chính để xem nổi."
        updateNowPlaying(elapsed: 0)
        observeTime()
    }

    func togglePlay() {
        if player.rate > 0 {
            player.pause()
            isPlaying = false
        } else {
            AudioSessionManager.activate()
            player.play()
            isPlaying = true
        }
        updateNowPlaying(elapsed: player.currentTime().seconds)
    }

    func seek(by seconds: Double) {
        let target = CMTimeGetSeconds(player.currentTime()) + seconds
        seek(toSeconds: max(0, target))
    }
    func seek(toSeconds seconds: Double) {
        let clamped = durationSec > 0 ? min(max(0, seconds), durationSec) : max(0, seconds)
        currentTimeSec = clamped
        player.seek(to: CMTime(seconds: clamped, preferredTimescale: 600),
                    toleranceBefore: .zero, toleranceAfter: .zero)
    }

    func startPiP() {
        guard let pipController else {
            statusMessage = "Thiết bị không hỗ trợ PiP."
            return
        }
        if pipController.isPictureInPictureActive {
            pipController.stopPictureInPicture()
        } else {
            startPiPWhenReady()
        }
    }
    func startPiPWhenReady(attempt: Int = 0) {
        guard let pipController else { return }
        if pipController.isPictureInPictureActive { return }
        if pipController.isPictureInPicturePossible {
            pipController.startPictureInPicture()
        } else if attempt < 10 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
                self?.startPiPWhenReady(attempt: attempt + 1)
            }
        } else {
            statusMessage = "PiP chưa sẵn sàng, chờ video tải thêm rồi bấm PiP lại."
        }
    }

    private func observeTime() {
        if let timeObserver { player.removeTimeObserver(timeObserver) }
        timeObserver = player.addPeriodicTimeObserver(
            forInterval: CMTime(seconds: 1, preferredTimescale: 1), queue: .main
        ) { [weak self] time in
            Task { @MainActor in
                guard let self else { return }
                self.isPlaying = self.player.rate > 0
                if time.seconds.isFinite { self.currentTimeSec = time.seconds }
                if let d = self.player.currentItem?.duration.seconds, d.isFinite, d > 0 {
                    self.durationSec = d
                }
                self.updateNowPlaying(elapsed: time.seconds)
            }
        }
    }

    private func updateNowPlaying(elapsed: Double) {
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: title.isEmpty ? "Video Facebook" : title,
            MPMediaItemPropertyArtist: "Facebook PiP",
            MPNowPlayingInfoPropertyElapsedPlaybackTime: elapsed,
            MPNowPlayingInfoPropertyPlaybackRate: player.rate
        ]
        if let duration = player.currentItem?.duration.seconds, duration.isFinite, duration > 0 {
            info[MPMediaItemPropertyPlaybackDuration] = duration
        }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func setupRemoteCommands() {
        let center = MPRemoteCommandCenter.shared()
        center.playCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.player.play(); self?.isPlaying = true }
            return .success
        }
        center.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.player.pause(); self?.isPlaying = false }
            return .success
        }
        center.togglePlayPauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.togglePlay() }
            return .success
        }
        center.skipForwardCommand.preferredIntervals = [15]
        center.skipForwardCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.seek(by: 15) }
            return .success
        }
        center.skipBackwardCommand.preferredIntervals = [15]
        center.skipBackwardCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.seek(by: -15) }
            return .success
        }
        center.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let event = event as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            Task { @MainActor in
                self?.player.seek(to: CMTime(seconds: event.positionTime, preferredTimescale: 600))
            }
            return .success
        }
    }
}

extension PlayerController: AVPictureInPictureControllerDelegate {
    nonisolated func pictureInPictureControllerWillStartPictureInPicture(_ controller: AVPictureInPictureController) {}
    nonisolated func pictureInPictureControllerDidStartPictureInPicture(_ controller: AVPictureInPictureController) {}
    nonisolated func pictureInPictureControllerWillStopPictureInPicture(_ controller: AVPictureInPictureController) {}
    nonisolated func pictureInPictureControllerDidStopPictureInPicture(_ controller: AVPictureInPictureController) {}
    nonisolated func pictureInPictureController(_ controller: AVPictureInPictureController,
                                                failedToStartPictureInPictureWithError error: Error) {
        Task { @MainActor in self.statusMessage = "PiP lỗi: \(error.localizedDescription)" }
    }
}

// MARK: - Player layer view

struct PlayerLayerView: UIViewRepresentable {
    let controller: PlayerController
    var fill: Bool = false
    // v1.9: full-screen layer must NOT steal the PiP controller from the
    // mini-player layer underneath, so PiP still works from full screen
    // and shrinking back to mini keeps PiP bound to a live layer.
    var attachPiP: Bool = true

    final class LayerView: UIView {
        override class var layerClass: AnyClass { AVPlayerLayer.self }
        var playerLayer: AVPlayerLayer { layer as! AVPlayerLayer }
    }

    func makeUIView(context: Context) -> LayerView {
        let view = LayerView()
        view.backgroundColor = .black
        view.playerLayer.player = controller.player
        view.playerLayer.videoGravity = fill ? .resizeAspectFill : .resizeAspect
        if attachPiP {
            DispatchQueue.main.async { controller.attach(layer: view.playerLayer) }
        }
        return view
    }

    func updateUIView(_ uiView: LayerView, context: Context) {
        if uiView.playerLayer.player !== controller.player {
            uiView.playerLayer.player = controller.player
        }
        uiView.playerLayer.videoGravity = fill ? .resizeAspectFill : .resizeAspect
    }
}

// MARK: - History

struct HistoryItem: Codable, Identifiable {
    var id: String { url }
    let url: String
    var title: String
    let date: Date
    // v2.1 watched-Reels metadata (optional: old saved history decodes).
    var author: String? = nil
    var thumbnailURL: String? = nil
    // v2.3: thumbnail cached on disk (fbcdn signed URLs expire, which
    // left history cells blank even though a URL had been saved).
    var thumbnailFile: String? = nil
    var position: Double? = nil
    var duration: Double? = nil
}

enum HistoryStore {
    private static let key = "fbpip.history.v1"
    static func load() -> [HistoryItem] {
        guard let data = UserDefaults.standard.data(forKey: key),
              let items = try? JSONDecoder().decode([HistoryItem].self, from: data) else { return [] }
        return items
    }
    static func save(_ items: [HistoryItem]) {
        if let data = try? JSONEncoder().encode(items) {
            UserDefaults.standard.set(data, forKey: key)
        }
    }
}

// v2.3: history thumbnails are downloaded once and kept on disk.
// Facebook CDN thumbnail URLs are signed and expire, and AsyncImage
// sends no User-Agent (fbcdn may refuse it), so cells went blank.
enum ThumbStore {
    static var dir: URL {
        let d = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("history-thumbs", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static func fileName(for reelURL: String) -> String {
        var h: UInt64 = 1469598103934665603
        for b in reelURL.utf8 { h = (h ^ UInt64(b)) &* 1099511628211 }
        return String(h, radix: 16) + ".jpg"
    }
    static func image(file: String?) -> UIImage? {
        guard let file, !file.isEmpty else { return nil }
        return UIImage(contentsOfFile: dir.appendingPathComponent(file).path)
    }
    static func hasFile(_ file: String?) -> Bool {
        guard let file, !file.isEmpty else { return false }
        return FileManager.default.fileExists(atPath: dir.appendingPathComponent(file).path)
    }
    @discardableResult
    static func save(_ data: Data, reelURL: String) -> String? {
        guard UIImage(data: data) != nil else { return nil }
        let name = fileName(for: reelURL)
        do { try data.write(to: dir.appendingPathComponent(name)); return name }
        catch { return nil }
    }
    static func download(_ urlString: String) async -> Data? {
        let clean = urlString
            .replacingOccurrences(of: "\\/", with: "/")
            .replacingOccurrences(of: "&amp;", with: "&")
        guard let url = URL(string: clean), url.scheme?.hasPrefix("http") == true else { return nil }
        var req = URLRequest(url: url)
        req.timeoutInterval = 20
        req.setValue("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
                     forHTTPHeaderField: "User-Agent")
        req.setValue("https://www.facebook.com/", forHTTPHeaderField: "Referer")
        guard let (data, resp) = try? await URLSession.shared.data(for: req),
              (resp as? HTTPURLResponse).map({ $0.statusCode < 400 }) ?? true,
              UIImage(data: data) != nil else { return nil }
        return data
    }
}

// Thumbnail view: local cached file first, then remote download with
// a browser User-Agent (AsyncImage alone left fbcdn cells blank).
struct HistoryThumbImage: View {
    let item: HistoryItem
    @State private var image: UIImage?
    var body: some View {
        Group {
            if let image {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                Color.clear
            }
        }
        .task(id: item.url + (item.thumbnailFile ?? "") + (item.thumbnailURL ?? "")) {
            if let local = ThumbStore.image(file: item.thumbnailFile) {
                image = local; return
            }
            if let thumb = item.thumbnailURL, !thumb.isEmpty,
               let data = await ThumbStore.download(thumb) {
                image = UIImage(data: data)
                _ = ThumbStore.save(data, reelURL: item.url)
            }
        }
    }
}

// MARK: - UI

struct LegacyContentView: View {
    @StateObject private var controller = PlayerController()
    @State private var linkText: String = ""
    @State private var isResolving = false
    @State private var errorMessage: String = ""
    @State private var history: [HistoryItem] = HistoryStore.load()
    @State private var hasVideo = false
    @State private var filterEnabled: Bool = HostFilter.enabled
    @State private var customHostText: String = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("Dán link Reel/video Facebook công khai, app phát PiP nổi và chạy nền khóa màn hình.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)

                    HStack {
                        TextField("https://www.facebook.com/reel/…", text: $linkText)
                            .textFieldStyle(.roundedBorder)
                            .autocapitalization(.none)
                            .autocorrectionDisabled()
                            .keyboardType(.URL)
                        Button("Dán") {
                            if let pasted = UIPasteboard.general.string {
                                linkText = pasted.trimmingCharacters(in: .whitespacesAndNewlines)
                            }
                        }
                        .buttonStyle(.bordered)
                    }

                    Button {
                        Task { await resolveAndPlay(linkText) }
                    } label: {
                        if isResolving {
                            HStack { ProgressView(); Text("Đang lấy luồng phát…") }
                                .frame(maxWidth: .infinity)
                        } else {
                            Label("Phát video", systemImage: "play.fill")
                                .frame(maxWidth: .infinity)
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(isResolving || linkText.isEmpty)

                    if !errorMessage.isEmpty {
                        Text(errorMessage)
                            .font(.footnote)
                            .foregroundStyle(.red)
                    }

                    if hasVideo {
                        PlayerLayerView(controller: controller)
                            .aspectRatio(9 / 16, contentMode: .fit)
                            .frame(maxHeight: 520)
                            .clipShape(RoundedRectangle(cornerRadius: 12))

                        if !controller.title.isEmpty {
                            Text(controller.title).font(.headline).lineLimit(2)
                        }
                        if !controller.statusMessage.isEmpty {
                            Text(controller.statusMessage)
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }

                        HStack(spacing: 12) {
                            Button { controller.seek(by: -15) } label: {
                                Image(systemName: "gobackward.15")
                            }
                            Button { controller.togglePlay() } label: {
                                Image(systemName: controller.isPlaying ? "pause.fill" : "play.fill")
                                    .font(.title2)
                            }
                            Button { controller.seek(by: 15) } label: {
                                Image(systemName: "goforward.15")
                            }
                            Spacer()
                            Button {
                                controller.startPiP()
                            } label: {
                                Label("PiP", systemImage: "pip.enter")
                            }
                            .buttonStyle(.borderedProminent)
                        }
                        .font(.title3)
                    }

                    if !history.isEmpty {
                        Divider()
                        HStack {
                            Text("Đã phát gần đây").font(.headline)
                            Spacer()
                            Button("Xoá hết") {
                                history = []
                                HistoryStore.save(history)
                            }
                            .font(.footnote)
                        }
                        ForEach(history) { item in
                            Button {
                                linkText = item.url
                                Task { await resolveAndPlay(item.url) }
                            } label: {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(item.title).lineLimit(1).foregroundStyle(.primary)
                                    Text(item.url).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                            }
                        }
                    }

                    Divider()
                    Toggle("Lọc host quảng cáo/tracker", isOn: $filterEnabled)
                        .onChange(of: filterEnabled) { value in HostFilter.enabled = value }
                    HStack {
                        TextField("Thêm host chặn, vd: ads.example.com", text: $customHostText)
                            .textFieldStyle(.roundedBorder)
                            .autocapitalization(.none)
                            .autocorrectionDisabled()
                        Button("Chặn") {
                            let host = customHostText.trimmingCharacters(in: .whitespaces).lowercased()
                            if !host.isEmpty {
                                var hosts = HostFilter.customHosts
                                if !hosts.contains(host) { hosts.append(host); HostFilter.customHosts = hosts }
                                customHostText = ""
                            }
                        }
                        .buttonStyle(.bordered)
                    }
                    if !HostFilter.customHosts.isEmpty {
                        Text("Host tự chặn: " + HostFilter.customHosts.joined(separator: ", "))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    Text("Lưu ý: chỉ phát video công khai hoặc link .mp4/.m3u8 trực tiếp. Video riêng tư/cần đăng nhập Facebook sẽ không phát được. PiP tự bật khi vuốt về màn hình chính lúc đang phát.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                .padding()
            }
            .navigationTitle("Facebook PiP")
            .onOpenURL { url in
                // fbpip://play?url=<encoded link>
                if let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
                   let value = components.queryItems?.first(where: { $0.name == "url" })?.value {
                    linkText = value
                    Task { await resolveAndPlay(value) }
                }
            }
        }
    }

    @MainActor
    private func resolveAndPlay(_ raw: String) async {
        errorMessage = ""
        isResolving = true
        defer { isResolving = false }
        do {
            let video = try await FacebookResolver.resolve(raw)
            hasVideo = true
            // Let the player layer mount before loading so PiP can attach.
            try? await Task.sleep(nanoseconds: 300_000_000)
            controller.load(video)
            let item = HistoryItem(url: raw.trimmingCharacters(in: .whitespacesAndNewlines),
                                   title: video.title, date: Date())
            history.removeAll { $0.url == item.url }
            history.insert(item, at: 0)
            history = Array(history.prefix(100))
            HistoryStore.save(history)
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

// MARK: - Ad / tracker host filter (in-app)
// Blocks known ad/tracker hosts for any URL the app itself loads or plays,
// and strips tracking query params from pasted links. AVPlayer fetches the
// stream directly, so the stream host is checked before playback.

enum HostFilter {
    static let blockedSuffixes: [String] = [
        "doubleclick.net", "googlesyndication.com", "googleadservices.com",
        "google-analytics.com", "googletagmanager.com", "adsystem.com",
        "amazon-adsystem.com", "adnxs.com", "adsrvr.org", "criteo.com",
        "criteo.net", "taboola.com", "outbrain.com", "scorecardresearch.com",
        "quantserve.com", "moatads.com", "adform.net", "rubiconproject.com",
        "pubmatic.com", "openx.net", "smartadserver.com", "yieldmo.com",
        "sharethrough.com", "teads.tv", "spotxchange.com", "connatix.com",
        "facebook.com/tr", "connect.facebook.net", "analytics.twitter.com",
        "ads-twitter.com", "analytics.tiktok.com", "ads.tiktok.com",
        "hotjar.com", "fullstory.com", "mixpanel.com", "segment.io",
        "amplitude.com", "branch.io", "appsflyer.com", "adjust.com",
        "kochava.com", "singular.net", "onesignal.com", "pushwoosh.com"
    ]

    static var enabled: Bool {
        get { UserDefaults.standard.object(forKey: "fbpip.hostfilter") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "fbpip.hostfilter") }
    }

    static var customHosts: [String] {
        get { UserDefaults.standard.stringArray(forKey: "fbpip.customhosts") ?? [] }
        set { UserDefaults.standard.set(newValue, forKey: "fbpip.customhosts") }
    }

    static func isBlocked(_ url: URL) -> Bool {
        guard enabled, let host = url.host?.lowercased() else { return false }
        let all = blockedSuffixes + customHosts.map { $0.lowercased() }
        return all.contains { suffix in
            host == suffix || host.hasSuffix("." + suffix) || url.absoluteString.lowercased().contains(suffix)
        }
    }

    /// Remove tracking params (fbclid, utm_*, etc.) from a pasted link.
    static func stripTracking(_ raw: String) -> String {
        guard var components = URLComponents(string: raw.trimmingCharacters(in: .whitespacesAndNewlines)) else { return raw }
        let trackingKeys: Set<String> = ["fbclid", "gclid", "dclid", "msclkid", "igshid", "mc_cid", "mc_eid", "_ga", "yclid"]
        components.queryItems = components.queryItems?.filter { item in
            !trackingKeys.contains(item.name.lowercased()) && !item.name.lowercased().hasPrefix("utm_")
        }
        if components.queryItems?.isEmpty == true { components.queryItems = nil }
        return components.string ?? raw
    }
}


// MARK: - Feed-style UI (v1.1)
// Social-feed look: header, tab bar, composer card, post cards with
// avatar/name/time/caption/video and like/comment/share actions.
// Original artwork/text only — no Facebook logo or assets.

private enum FeedTab: Int, CaseIterable {
    case home, reels, history, marketplace, dating, notifications, menu
    var icon: String {
        switch self {
        case .home: return "house.fill"
        case .reels: return "play.rectangle.fill"
        case .history: return "clock.arrow.circlepath"
        case .marketplace: return "storefront.fill"
        case .dating: return "heart.fill"
        case .notifications: return "bell.fill"
        case .menu: return "line.3.horizontal"
        }
    }
    var label: String {
        switch self {
        case .home: return "Trang chủ"
        case .reels: return "Reels"
        case .history: return "Lịch sử"
        case .marketplace: return "Marketplace"
        case .dating: return "Hẹn hò"
        case .notifications: return "Thông báo"
        case .menu: return "Menu"
        }
    }
    var facebookPath: String? {
        switch self {
        case .home: return "https://www.facebook.com/"
        case .reels: return "https://www.facebook.com/reels/"
        case .marketplace: return "https://www.facebook.com/marketplace/"
        case .dating: return "https://www.facebook.com/dating/"
        case .notifications: return "https://www.facebook.com/notifications/"
        case .history, .menu: return nil
        }
    }
}

private let feedBlue = Color(red: 0.03, green: 0.47, blue: 1.0)
private let feedGray = Color(red: 0.94, green: 0.95, blue: 0.97)

struct ContentView: View {
    @StateObject private var controller = PlayerController()
    @State private var tab: FeedTab = .reels
    @State private var linkText: String = ""
    @State private var isResolving = false
    @State private var errorMessage: String = ""
    @State private var history: [HistoryItem] = HistoryStore.load()
    @State private var hasVideo = false
    @State private var currentTitle: String = ""
    @State private var currentURL: String = ""
    @State private var liked = false
    @State private var filterEnabled: Bool = HostFilter.enabled
    @State private var customHostText: String = ""
    @State private var customHosts: [String] = HostFilter.customHosts
    @StateObject private var webModel = FacebookWebModel()
    @State private var reelsIndex: Int = 0
    @State private var savedReels: Set<String> = Set(UserDefaults.standard.stringArray(forKey: "fbpip.savedreels") ?? [])
    @State private var likedReels: Set<String> = []
    @State private var showComments = false
    @State private var commentText: String = ""
    @State private var localComments: [String] = []
    @State private var isDownloading = false
    @State private var downloadMessage: String = ""
    @State private var showDownloadAlert = false
    @State private var menuSection: String = "menu"
    @State private var showDownloadChoice = false
    @State private var showMiniPlayer = false
    @State private var showFullScreenPlayer = false
    @State private var showFullControls = true
    @State private var isScrubbing = false
    @State private var scrubValue: Double = 0
    @State private var audioShareURL: URL?
    @State private var showAudioShare = false
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        ZStack {
        VStack(spacing: 0) {
            if tab == .reels {
                // v1.6: Reels is the real Facebook web reels feed (same
                // logged-in WKWebView session), swipe real videos, with
                // injected PiP/download buttons and in-page ad blocking.
                facebookCard
                    .frame(maxHeight: .infinity)
                tabBar
            } else {
            if tab == .history {
                historyGridView
            } else if tab == .menu {
                ScrollView {
                    VStack(spacing: 10) {
                        if menuSection == "history" {
                            HStack {
                                Text("Lịch sử đã xem").font(.title3.bold())
                                Spacer()
                                Text("\(history.count) video").font(.caption).foregroundStyle(.secondary)
                            }.padding(.horizontal, 14)
                            if history.isEmpty {
                                VStack(spacing: 8) {
                                    Image(systemName: "clock.arrow.circlepath")
                                        .font(.system(size: 40)).foregroundStyle(.secondary)
                                    Text("Chưa xem Reel nào").font(.headline)
                                    Text("Reel bạn xem trong tab Reels sẽ tự lưu tại đây để mở lại.")
                                        .font(.caption).foregroundStyle(.secondary)
                                        .multilineTextAlignment(.center)
                                }.frame(maxWidth: .infinity).padding(24).background(Color.white)
                            }
                            ForEach(history) { item in historyPostCard(item) }
                            if !history.isEmpty {
                                Button("Xoá hết lịch sử", role: .destructive) {
                                    history = []; HistoryStore.save(history)
                                }.padding(.vertical, 8)
                            }
                            Button("Quay lại Menu") { menuSection = "menu" }
                        } else if menuSection == "settings" {
                            settingsCard
                            Button("Quay lại Menu") { menuSection = "menu" }
                        } else {
                            menuCard
                            composerCard
                            if hasVideo { currentPostCard }
                            if !errorMessage.isEmpty { errorCard }
                        }
                        Text("Chỉ tải/phát video công khai hoặc link .mp4/.m3u8 trực tiếp. PiP tự bật khi vuốt về màn hình chính lúc đang phát, khóa màn hình vẫn nghe tiếng.")
                            .font(.caption).foregroundStyle(.secondary)
                            .padding(.horizontal, 16).padding(.vertical, 12)
                    }
                    .padding(.vertical, 10)
                }
                .background(feedGray)
            } else {
                facebookCard
                    .frame(maxHeight: .infinity)
            }
            tabBar
            }
        }
        .background(tab == .reels ? Color.black : Color.white)
        if showFullScreenPlayer && hasVideo {
            fullScreenPlayerView
                .transition(.opacity)
                .zIndex(10)
        }
        }
        .animation(.easeInOut(duration: 0.2), value: showFullScreenPlayer)
        .sheet(isPresented: $showComments) { commentsSheet }
        .onOpenURL { url in
            if let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
               let value = components.queryItems?.first(where: { $0.name == "url" })?.value {
                linkText = value
                tab = .reels
                Task { await resolveAndPlay(value) }
            }
        }
        .onChange(of: tab) { newTab in
            if newTab == .history {
                history = HistoryStore.load()
                Task { await backfillThumbnails() }
            } else if newTab == .reels {
                webModel.navigateReels()
            } else if let path = newTab.facebookPath {
                webModel.navigate(to: path)
            }
        }
        .confirmationDialog("Tải xuống", isPresented: $showDownloadChoice, titleVisibility: .visible) {
            Button("Video vào Thư viện ảnh") { performDownloadChoice(audioOnly: false) }
            Button("Âm thanh MP3/M4A") { performDownloadChoice(audioOnly: true) }
            Button("Huỷ", role: .cancel) {}
        } message: {
            Text("Video lưu vào Ảnh. Âm thanh xuất file .m4a (iOS không có bộ mã hoá MP3 gốc) để lưu vào Files/chia sẻ.")
        }
        .sheet(isPresented: $showAudioShare) {
            if let audioShareURL { ShareSheet(items: [audioShareURL]) }
        }
        .onAppear {
            webModel.onVideoAction = { action in handleWebVideo(action) }
            webModel.onWatchedReel = { action in recordWatchedReel(action) }
            if tab == .reels { webModel.navigateReels() }
        }
        .onChange(of: scenePhase) { phase in
            if phase != .active {
                if controller.isPlaying {
                    controller.startPiPWhenReady()
                } else if webModel.lastWebPlaying, let src = webModel.lastWebSrc, !src.isEmpty {
                    handleWebVideo(WebVideoAction(kind: "pip", src: src, page: webModel.lastWebPage,
                                                  title: webModel.lastWebTitle,
                                                  time: webModel.lastWebTime, playing: true))
                }
            }
        }
        .alert("Facebook PiP", isPresented: $showDownloadAlert) {
            Button("OK", role: .cancel) {}
        } message: { Text(downloadMessage) }
        .task {
            // Open straight into the real Facebook web Reels feed.
            webModel.navigateReels()
        }
    }

    // MARK: Reels full-screen (v1.3)
    private var reelsView: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if hasVideo {
                PlayerLayerView(controller: controller, fill: true)
                    .ignoresSafeArea()
                    .onTapGesture { controller.togglePlay() }
                if !controller.isPlaying {
                    Image(systemName: "play.fill")
                        .font(.system(size: 72)).foregroundStyle(.white.opacity(0.9))
                        .shadow(radius: 8)
                        .allowsHitTesting(false)
                }
            } else {
                VStack(spacing: 14) {
                    Image(systemName: "play.rectangle.fill").font(.system(size: 56)).foregroundStyle(.white)
                    Text("Reels").font(.title.bold()).foregroundStyle(.white)
                    Text("Dán link Reel/video công khai để xem dọc toàn màn hình, vuốt lên/xuống chuyển video trong lịch sử.")
                        .font(.subheadline).foregroundStyle(.white.opacity(0.8))
                        .multilineTextAlignment(.center).padding(.horizontal, 28)
                    HStack(spacing: 10) {
                        TextField("Dán link Reel…", text: $linkText)
                            .autocapitalization(.none).autocorrectionDisabled().keyboardType(.URL)
                            .padding(.horizontal, 14).padding(.vertical, 11)
                            .background(Capsule().fill(Color.white.opacity(0.15)))
                            .foregroundStyle(.white)
                        Button("Dán") {
                            if let pasted = UIPasteboard.general.string {
                                linkText = pasted.trimmingCharacters(in: .whitespacesAndNewlines)
                            }
                        }.font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                    }.padding(.horizontal, 20)
                    Button { Task { await resolveAndPlay(linkText) } } label: {
                        if isResolving { ProgressView().tint(.white) }
                        else { Label("Phát Reel", systemImage: "play.fill").font(.headline) }
                    }
                    .foregroundStyle(.white).padding(.horizontal, 22).padding(.vertical, 12)
                    .background(Capsule().fill(feedBlue))
                    .disabled(isResolving || linkText.isEmpty)
                    if !errorMessage.isEmpty {
                        Text(errorMessage).font(.footnote).foregroundStyle(.orange)
                            .multilineTextAlignment(.center).padding(.horizontal, 24)
                    }
                }
            }
            // Top bar
            VStack {
                HStack(spacing: 16) {
                    Button { tab = .home } label: {
                        Image(systemName: "chevron.left").font(.title3.weight(.semibold))
                    }
                    Text("Reels").font(.title2.bold())
                    Spacer()
                    Button { tab = .home } label: { Image(systemName: "camera.fill").font(.title3) }
                    Button { tab = .home } label: { Image(systemName: "magnifyingglass").font(.title3.weight(.semibold)) }
                }
                .foregroundStyle(.white).shadow(radius: 4)
                .padding(.horizontal, 16).padding(.top, 8)
                Spacer()
            }
            // Bottom-left name/caption + right action rail
            if hasVideo {
                VStack {
                    Spacer()
                    HStack(alignment: .bottom, spacing: 12) {
                        VStack(alignment: .leading, spacing: 8) {
                            HStack(spacing: 10) {
                                avatar("V", size: 36)
                                    .overlay(Circle().stroke(Color.white, lineWidth: 1.5))
                                Text("Video Facebook").font(.subheadline.weight(.bold))
                                Button { savedReels.insert(currentURL); UserDefaults.standard.set(Array(savedReels), forKey: "fbpip.savedreels") } label: {
                                    Text(savedReels.contains(currentURL) ? "Đã theo dõi" : "Theo dõi").font(.caption.weight(.semibold))
                                        .padding(.horizontal, 10).padding(.vertical, 5)
                                        .overlay(Capsule().stroke(Color.white.opacity(0.8)))
                                }
                            }
                            if !currentTitle.isEmpty {
                                Text(currentTitle).font(.subheadline).lineLimit(2)
                            }
                            HStack(spacing: 6) {
                                Image(systemName: "music.note").font(.caption)
                                Text("Âm thanh gốc • Facebook PiP").font(.caption)
                            }
                            if !history.isEmpty {
                                Text("Vuốt lên/xuống • \(min(reelsIndex + 1, history.count))/\(history.count)")
                                    .font(.caption2).foregroundStyle(.white.opacity(0.75))
                            }
                        }
                        .foregroundStyle(.white).shadow(radius: 4)
                        Spacer()
                        VStack(spacing: 20) {
                            railButton(icon: likedReels.contains(currentURL) ? "heart.fill" : "heart",
                                       label: likedReels.contains(currentURL) ? "Đã thích" : "Thích",
                                       tint: likedReels.contains(currentURL) ? .red : .white) {
                                if likedReels.contains(currentURL) { likedReels.remove(currentURL) }
                                else { likedReels.insert(currentURL) }
                            }
                            railButton(icon: "bubble.right.fill", label: "Bình luận") { showComments = true }
                            if let url = URL(string: currentURL), !currentURL.isEmpty {
                                ShareLink(item: url) {
                                    railLabel(icon: "arrowshape.turn.up.right.fill", label: "Chia sẻ")
                                }
                            }
                            railButton(icon: savedReels.contains(currentURL) ? "bookmark.fill" : "bookmark",
                                       label: savedReels.contains(currentURL) ? "Đã lưu" : "Lưu") {
                                if savedReels.contains(currentURL) { savedReels.remove(currentURL) }
                                else { savedReels.insert(currentURL) }
                                UserDefaults.standard.set(Array(savedReels), forKey: "fbpip.savedreels")
                            }
                            railButton(icon: isDownloading ? "arrow.down.circle.fill" : "arrow.down.to.line",
                                       label: isDownloading ? "Đang tải" : "Tải xuống") { downloadCurrentVideo() }
                            railButton(icon: "arrow.up.left.and.arrow.down.right", label: "Toàn màn hình") { openFullScreenPlayer() }
                            railButton(icon: "pip.enter", label: "PiP") { controller.startPiP() }
                            avatar("V", size: 38)
                                .overlay(RoundedRectangle(cornerRadius: 9).stroke(Color.white, lineWidth: 1.5))
                        }
                    }
                    .padding(.horizontal, 14).padding(.bottom, 14)
                }
            }
        }
        .gesture(
            DragGesture(minimumDistance: 40).onEnded { value in
                if value.translation.height < -40 { stepReel(1) }
                else if value.translation.height > 40 { stepReel(-1) }
            }
        )
    }

    private func railLabel(icon: String, label: String, tint: Color = .white) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon).font(.system(size: 30)).foregroundStyle(tint).shadow(radius: 4)
            Text(label).font(.caption2.weight(.semibold)).foregroundStyle(.white).shadow(radius: 3)
        }
    }
    private func railButton(icon: String, label: String, tint: Color = .white,
                            action: @escaping () -> Void) -> some View {
        Button(action: action) { railLabel(icon: icon, label: label, tint: tint) }
    }
    private func stepReel(_ delta: Int) {
        guard !history.isEmpty else { return }
        let next = reelsIndex + delta
        guard next >= 0 && next < history.count else { return }
        reelsIndex = next
        Task { await resolveAndPlay(history[next].url) }
    }
    private var commentsSheet: some View {
        NavigationStack {
            VStack(spacing: 0) {
                if localComments.isEmpty {
                    Spacer()
                    Text("Chưa có bình luận trong app").foregroundStyle(.secondary)
                    Text("Bình luận tại đây chỉ lưu trên máy, không đăng lên Facebook.")
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                } else {
                    List(localComments, id: \.self) { Text($0) }
                }
                HStack(spacing: 10) {
                    avatar("PiP", size: 34)
                    TextField("Viết bình luận…", text: $commentText)
                        .padding(.horizontal, 14).padding(.vertical, 10)
                        .background(Capsule().fill(feedGray))
                    Button("Gửi") {
                        let text = commentText.trimmingCharacters(in: .whitespaces)
                        if !text.isEmpty { localComments.append(text); commentText = "" }
                    }.font(.subheadline.weight(.semibold)).foregroundStyle(feedBlue)
                }.padding(12)
            }
            .navigationTitle("Bình luận")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Đóng") { showComments = false } }
        }
        .presentationDetents([.medium, .large])
    }

    private var tabBar: some View {
        HStack(spacing: 0) {
            ForEach(FeedTab.allCases, id: \.rawValue) { item in
                Button { tab = item; if item == .reels { webModel.navigateReels() } } label: {
                    VStack(spacing: 3) {
                        Image(systemName: item.icon)
                            .font(.system(size: 21))
                            .foregroundStyle(tab == item ? feedBlue : .secondary)
                        Text(item.label).font(.caption2)
                            .foregroundStyle(tab == item ? feedBlue : .secondary)
                        Rectangle()
                            .fill(tab == item ? feedBlue : Color.clear)
                            .frame(height: 3)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.top, 8)
                }
            }
        }
        .background(Color.white)
        .overlay(Rectangle().fill(Color.black.opacity(0.08)).frame(height: 1), alignment: .bottom)
    }

    private func avatar(_ initials: String, size: CGFloat = 42) -> some View {
        ZStack {
            Circle().fill(LinearGradient(colors: [feedBlue, Color(red: 0.35, green: 0.2, blue: 0.9)],
                                         startPoint: .topLeading, endPoint: .bottomTrailing))
            Text(initials).font(.system(size: size * 0.38, weight: .bold)).foregroundStyle(.white)
        }
        .frame(width: size, height: size)
    }


    // Facebook login / feed in official WKWebView. User types credentials
    // directly on facebook.com; app never sees or stores the password.
    // Cookies persist in WKWebsiteDataStore.default() between launches.
    private var facebookCard: some View {
        // v1.8: web Facebook toan man hinh. Khong header "fb pip",
        // khong nut Dang nhap/Dang xuat, khong thanh cong cu thua.
        // Nut PiP/Tai nam ngay tren video web (inject JS), dang nhap
        // thuc hien tren trang facebook.com chinh thuc khi chua co phien.
        ZStack(alignment: .bottomTrailing) {
            FacebookWebView(model: webModel)
            if webModel.isLoading {
                VStack { ProgressView(); Spacer() }
                    .frame(maxWidth: .infinity)
                    .padding(.top, 8)
                    .allowsHitTesting(false)
            }
            if showMiniPlayer && hasVideo {
                VStack(spacing: 6) {
                    PlayerLayerView(controller: controller, fill: true)
                        .frame(width: 150, height: 230)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                        .onTapGesture { controller.togglePlay() }
                    HStack(spacing: 8) {
                        Button { controller.startPiP() } label: {
                            Label("PiP", systemImage: "pip.enter").font(.caption.weight(.bold))
                        }
                        Button { openFullScreenPlayer() } label: {
                            Image(systemName: "arrow.up.left.and.arrow.down.right")
                                .font(.caption.weight(.bold))
                        }
                        .accessibilityLabel("Xem toàn màn hình")
                        Button { showDownloadChoice = true } label: {
                            Image(systemName: "arrow.down.to.line").font(.caption.weight(.bold))
                        }
                        Button { showMiniPlayer = false; controller.player.pause(); controller.isPlaying = false } label: {
                            Image(systemName: "xmark").font(.caption.weight(.bold))
                        }
                    }
                    .foregroundStyle(.white)
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .background(Capsule().fill(Color.black.opacity(0.65)))
                }
                .padding(10).shadow(radius: 8)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.white)
    }


    // MARK: Full-screen player (v1.9)
    // PiP/mini-player can expand to full screen (portrait or landscape),
    // shrink back to the mini-player, or jump straight into system PiP.
    // The full-screen layer shares the same AVPlayer and does not steal
    // the PiP controller from the mini layer underneath (attachPiP:false).
    private func openFullScreenPlayer() {
        showMiniPlayer = true
        showFullControls = true
        showFullScreenPlayer = true
    }
    private func closeFullScreenPlayer() {
        showFullScreenPlayer = false
        showMiniPlayer = true
        requestOrientation(.portrait)
    }
    private func requestOrientation(_ orientations: UIInterfaceOrientationMask) {
        guard let scene = UIApplication.shared.connectedScenes
            .compactMap({ $0 as? UIWindowScene }).first else { return }
        scene.requestGeometryUpdate(.iOS(interfaceOrientations: orientations)) { _ in }
    }
    private func toggleOrientation() {
        let scene = UIApplication.shared.connectedScenes
            .compactMap({ $0 as? UIWindowScene }).first
        if scene?.interfaceOrientation.isLandscape == true {
            requestOrientation(.portrait)
        } else {
            requestOrientation(.landscapeRight)
        }
    }
    private func formatTime(_ seconds: Double) -> String {
        guard seconds.isFinite, seconds >= 0 else { return "0:00" }
        let total = Int(seconds)
        let h = total / 3600, m = (total % 3600) / 60, sec = total % 60
        if h > 0 { return String(format: "%d:%02d:%02d", h, m, sec) }
        return String(format: "%d:%02d", m, sec)
    }
    private func fullControlButton(_ icon: String, _ label: String,
                                   action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label(label, systemImage: icon)
                .font(.caption.weight(.bold))
                .foregroundStyle(.white)
                .padding(.horizontal, 12).padding(.vertical, 8)
                .background(Capsule().fill(Color.black.opacity(0.55)))
        }
    }
    private var fullScreenPlayerView: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            PlayerLayerView(controller: controller, fill: false, attachPiP: false)
                .ignoresSafeArea()
                .onTapGesture { showFullControls.toggle() }
                .gesture(
                    DragGesture(minimumDistance: 60).onEnded { value in
                        if value.translation.height > 80 { closeFullScreenPlayer() }
                    }
                )
            if showFullControls || !controller.isPlaying {
                VStack(spacing: 0) {
                    HStack(spacing: 10) {
                        fullControlButton("chevron.down", "Thu nhỏ") { closeFullScreenPlayer() }
                        Text(currentTitle.isEmpty ? "Video Facebook" : currentTitle)
                            .font(.subheadline.weight(.semibold)).foregroundStyle(.white)
                            .lineLimit(1).shadow(radius: 4)
                        Spacer()
                        fullControlButton("pip.enter", "PiP") {
                            controller.startPiP()
                            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
                                showFullScreenPlayer = false
                                showMiniPlayer = true
                            }
                        }
                    }
                    .padding(.horizontal, 14).padding(.top, 10)
                    Spacer()
                    HStack(spacing: 44) {
                        Button { controller.seek(by: -15) } label: {
                            Image(systemName: "gobackward.15")
                                .font(.system(size: 34)).foregroundStyle(.white).shadow(radius: 6)
                        }
                        Button { controller.togglePlay() } label: {
                            Image(systemName: controller.isPlaying ? "pause.circle.fill" : "play.circle.fill")
                                .font(.system(size: 72)).foregroundStyle(.white).shadow(radius: 8)
                        }
                        Button { controller.seek(by: 15) } label: {
                            Image(systemName: "goforward.15")
                                .font(.system(size: 34)).foregroundStyle(.white).shadow(radius: 6)
                        }
                    }
                    Spacer()
                    VStack(spacing: 10) {
                        HStack(spacing: 10) {
                            Text(formatTime(isScrubbing ? scrubValue : controller.currentTimeSec))
                                .font(.caption.monospacedDigit()).foregroundStyle(.white)
                            Slider(
                                value: Binding(
                                    get: { isScrubbing ? scrubValue : min(controller.currentTimeSec, max(controller.durationSec, 1)) },
                                    set: { scrubValue = $0 }
                                ),
                                in: 0...max(controller.durationSec, 1),
                                onEditingChanged: { editing in
                                    if editing {
                                        scrubValue = controller.currentTimeSec
                                        isScrubbing = true
                                    } else {
                                        controller.seek(toSeconds: scrubValue)
                                        isScrubbing = false
                                    }
                                }
                            )
                            .tint(.white)
                            Text(formatTime(controller.durationSec))
                                .font(.caption.monospacedDigit()).foregroundStyle(.white)
                        }
                        HStack(spacing: 8) {
                            fullControlButton("arrow.down.right.and.arrow.up.left", "Thu nhỏ PiP") {
                                closeFullScreenPlayer()
                            }
                            fullControlButton("iphone.landscape", "Xoay ngang/dọc") { toggleOrientation() }
                            fullControlButton("arrow.down.to.line", "Tải xuống") { showDownloadChoice = true }
                            Spacer()
                        }
                    }
                    .padding(.horizontal, 16).padding(.bottom, 14)
                    .background(
                        LinearGradient(colors: [Color.black.opacity(0), Color.black.opacity(0.65)],
                                       startPoint: .top, endPoint: .bottom)
                            .ignoresSafeArea(edges: .bottom)
                    )
                }
            }
        }
        .background(Color.black.ignoresSafeArea())
        .statusBarHidden(true)
    }

    // Composer: avatar + rounded link field, like a "what's on your mind" box.
    private var composerCard: some View {
        VStack(spacing: 10) {
            HStack(spacing: 10) {
                avatar("PiP")
                TextField("Dán link Reel/video công khai…", text: $linkText)
                    .autocapitalization(.none).autocorrectionDisabled().keyboardType(.URL)
                    .padding(.horizontal, 14).padding(.vertical, 10)
                    .background(Capsule().stroke(Color.black.opacity(0.15)))
                Button("Dán") {
                    if let pasted = UIPasteboard.general.string {
                        linkText = pasted.trimmingCharacters(in: .whitespacesAndNewlines)
                    }
                }
                .font(.subheadline.weight(.semibold)).foregroundStyle(feedBlue)
            }
            Divider()
            HStack(spacing: 0) {
                Button { tab = .reels } label: { composerAction("video.fill", "Reel", .red) }
                Button { tab = .home } label: { composerAction("photo.fill", "Ảnh", .green) }
                Button { controller.startPiP() } label: { composerAction("pip.enter", "PiP nổi", feedBlue) }
            }
            Button { Task { await resolveAndPlay(linkText) } } label: {
                if isResolving {
                    HStack { ProgressView().tint(.white); Text("Đang lấy luồng phát…") }
                        .frame(maxWidth: .infinity).padding(.vertical, 11)
                } else {
                    Label("Phát video", systemImage: "play.fill")
                        .font(.headline).frame(maxWidth: .infinity).padding(.vertical, 11)
                }
            }
            .foregroundStyle(.white)
            .background(RoundedRectangle(cornerRadius: 8).fill(feedBlue))
            .disabled(isResolving || linkText.isEmpty)
            .opacity(linkText.isEmpty && !isResolving ? 0.5 : 1)
        }
        .padding(12)
        .background(Color.white)
    }

    private func composerAction(_ icon: String, _ label: String, _ color: Color) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon).foregroundStyle(color)
            Text(label).font(.subheadline.weight(.medium)).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 4)
    }

    private var errorCard: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange)
            Text(errorMessage).font(.footnote)
            Spacer()
        }
        .padding(12).background(Color.white)
    }

    private var emptyCard: some View {
        VStack(spacing: 8) {
            Image(systemName: "play.rectangle.on.rectangle")
                .font(.system(size: 40)).foregroundStyle(.secondary)
            Text("Chưa có video nào").font(.headline)
            Text("Dán link Reel/video Facebook công khai ở ô trên, video sẽ hiện như một bài viết tại đây.")
                .font(.subheadline).foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity).padding(24).background(Color.white)
    }

    // The playing video as a feed post.
    private var currentPostCard: some View {
        VStack(alignment: .leading, spacing: 0) {
            postHeader(name: "Video Facebook", time: "Vừa xong")
            if !currentTitle.isEmpty {
                Text(currentTitle).font(.body).padding(.horizontal, 12).padding(.bottom, 10)
            }
            ZStack {
                PlayerLayerView(controller: controller)
                    .aspectRatio(9 / 16, contentMode: .fit)
                    .frame(maxHeight: 560)
                    .background(Color.black)
                if !controller.isPlaying {
                    Button { controller.togglePlay() } label: {
                        Image(systemName: "play.circle.fill")
                            .font(.system(size: 64)).foregroundStyle(.white.opacity(0.92))
                            .shadow(radius: 6)
                    }
                }
            }
            if !controller.statusMessage.isEmpty {
                Text(controller.statusMessage).font(.caption).foregroundStyle(.secondary)
                    .padding(.horizontal, 12).padding(.top, 8)
            }
            HStack(spacing: 18) {
                Button { controller.seek(by: -15) } label: { Image(systemName: "gobackward.15") }
                Button { controller.togglePlay() } label: {
                    Image(systemName: controller.isPlaying ? "pause.fill" : "play.fill")
                }
                Button { controller.seek(by: 15) } label: { Image(systemName: "goforward.15") }
                Spacer()
                Button { openFullScreenPlayer() } label: {
                    Label("Toàn màn hình", systemImage: "arrow.up.left.and.arrow.down.right")
                        .font(.subheadline.weight(.semibold))
                }
                .foregroundStyle(feedBlue)
                Button { controller.startPiP() } label: {
                    Label("Xem nổi PiP", systemImage: "pip.enter").font(.subheadline.weight(.semibold))
                }
                .foregroundStyle(.white)
                .padding(.horizontal, 14).padding(.vertical, 8)
                .background(Capsule().fill(feedBlue))
            }
            .font(.title3).foregroundStyle(.primary)
            .padding(.horizontal, 14).padding(.vertical, 10)
            actionBar(shareURL: currentURL)
        }
        .background(Color.white)
    }

    private func postHeader(name: String, time: String) -> some View {
        HStack(spacing: 10) {
            avatar("V")
            VStack(alignment: .leading, spacing: 1) {
                Text(name).font(.subheadline.weight(.semibold))
                HStack(spacing: 4) {
                    Text(time).font(.caption).foregroundStyle(.secondary)
                    Text("•").font(.caption).foregroundStyle(.secondary)
                    Image(systemName: "globe").font(.caption2).foregroundStyle(.secondary)
                }
            }
            Spacer()
            Menu {
                Button { downloadCurrentVideo() } label: { Label("Tải xuống video", systemImage: "arrow.down.to.line") }
                Button { controller.startPiP() } label: { Label("Xem nổi PiP", systemImage: "pip.enter") }
                Button { showComments = true } label: { Label("Bình luận", systemImage: "bubble.right") }
            } label: { Image(systemName: "ellipsis").foregroundStyle(.secondary).padding(6) }
            Button { hasVideo = false; controller.player.pause() } label: {
                Image(systemName: "xmark").foregroundStyle(.secondary).padding(.leading, 6)
            }
        }
        .padding(12)
    }

    private func actionBar(shareURL: String) -> some View {
        VStack(spacing: 0) {
            HStack {
                HStack(spacing: 4) {
                    Image(systemName: "hand.thumbsup.circle.fill").foregroundStyle(feedBlue)
                    Text(liked ? "Bạn và 128 người" : "128")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                Text("12 bình luận • 3 chia sẻ").font(.caption).foregroundStyle(.secondary)
            }
            .padding(.horizontal, 12).padding(.vertical, 8)
            Divider().padding(.horizontal, 12)
            HStack(spacing: 0) {
                Button { liked.toggle() } label: {
                    Label("Thích", systemImage: liked ? "hand.thumbsup.fill" : "hand.thumbsup")
                        .foregroundStyle(liked ? feedBlue : .secondary)
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }
                Button { showComments = true } label: {
                    Label("Bình luận", systemImage: "bubble.right")
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }
                if let url = URL(string: shareURL), !shareURL.isEmpty {
                    ShareLink(item: url) {
                        Label("Chia sẻ", systemImage: "arrowshape.turn.up.right")
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity).padding(.vertical, 10)
                    }
                } else {
                    Label("Chia sẻ", systemImage: "arrowshape.turn.up.right")
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }
                Button { downloadCurrentVideo() } label: {
                    Label(isDownloading ? "Đang tải" : "Tải", systemImage: "arrow.down.to.line")
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }.disabled(isDownloading)
            }
            .font(.subheadline.weight(.medium))
        }
    }

    // v2.2: dedicated History tab — thumbnail grid of watched Reels.
    private var historyGridView: some View {
        VStack(spacing: 0) {
            HStack {
                Text("Lịch sử đã xem").font(.title3.bold())
                Spacer()
                Text("\(history.count) Reel").font(.caption).foregroundStyle(.secondary)
                if !history.isEmpty {
                    Button("Xoá hết", role: .destructive) {
                        history = []; HistoryStore.save(history)
                    }.font(.caption.weight(.semibold))
                }
            }.padding(.horizontal, 14).padding(.vertical, 10)
            if history.isEmpty {
                VStack(spacing: 8) {
                    Image(systemName: "clock.arrow.circlepath")
                        .font(.system(size: 44)).foregroundStyle(.secondary)
                    Text("Chưa xem Reel nào").font(.headline)
                    Text("Reel bạn xem trong tab Reels sẽ hiện thumbnail tại đây để mở lại.")
                        .font(.caption).foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                    Button("Xem Reels") { tab = .reels }
                        .buttonStyle(.borderedProminent)
                }.frame(maxWidth: .infinity, maxHeight: .infinity).padding(24)
            } else {
                ScrollView {
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 3),
                                        GridItem(.flexible(), spacing: 3),
                                        GridItem(.flexible(), spacing: 3)], spacing: 3) {
                        ForEach(history) { item in historyThumbCell(item) }
                    }
                }
            }
        }
        .background(Color.white)
        .onAppear {
            history = HistoryStore.load()
            Task { await backfillThumbnails() }
        }
    }

    private func historyThumbCell(_ item: HistoryItem) -> some View {
        Button { openHistoryItem(item) } label: {
            ZStack(alignment: .bottomLeading) {
                Rectangle().fill(LinearGradient(colors: [Color.black.opacity(0.85), feedBlue.opacity(0.7)],
                                                startPoint: .top, endPoint: .bottom))
                // v2.3: exact-size overlay; a bare AsyncImage scaledToFill
                // inside the grid cell had no frame and rendered blank.
                GeometryReader { geo in
                    HistoryThumbImage(item: item)
                        .frame(width: geo.size.width, height: geo.size.height)
                        .clipped()
                }
                VStack(alignment: .leading, spacing: 2) {
                    Image(systemName: "play.circle.fill")
                        .font(.system(size: 26)).foregroundStyle(.white).shadow(radius: 4)
                    if let author = item.author, !author.isEmpty {
                        Text(author).font(.caption2.weight(.bold)).foregroundStyle(.white)
                            .lineLimit(1).shadow(radius: 3)
                    }
                    Text(item.title).font(.caption2).foregroundStyle(.white)
                        .lineLimit(2).shadow(radius: 3)
                    if let pos = item.position, pos > 1 {
                        if let dur = item.duration, dur > 0 {
                            ProgressView(value: min(pos, dur), total: dur).tint(.red)
                        }
                        Text("Đã xem \(formatTime(pos))").font(.caption2).foregroundStyle(.white.opacity(0.9))
                    }
                }.padding(6)
            }
            .aspectRatio(9.0/16.0, contentMode: .fit)
            .clipped()
        }
        .buttonStyle(.plain)
        .contextMenu {
            Button { openHistoryItem(item) } label: { Label("Mở lại Reel", systemImage: "play.rectangle.fill") }
            Button {
                linkText = item.url
                tab = .reels
                Task { await resolveAndPlay(item.url, startAt: item.position ?? 0) }
            } label: { Label("Xem tiếp PiP", systemImage: "pip.enter") }
            Button(role: .destructive) {
                history.removeAll { $0.url == item.url }
                HistoryStore.save(history)
            } label: { Label("Xoá khỏi lịch sử", systemImage: "trash") }
        }
    }

    // v2.3: fill/cache thumbnails. Old version fetched the Reel page
    // without the WKWebView login cookies (login wall, no og:image),
    // only parsed content= after og:image, and never cached the image,
    // so signed fbcdn URLs expired and history showed no picture.
    @MainActor
    private func backfillThumbnails() async {
        func generic(_ t: String?) -> Bool {
            guard let t, !t.isEmpty else { return true }
            return t.contains("rsrc.php") || t.contains("static.xx.fbcdn")
                || t.contains("/images/fb_icon") || t.contains("facebook_logo")
        }
        func genericTitle(_ t: String) -> Bool {
            ["", "Facebook", "Reels", "Reel", "Watch", "Reel Facebook"].contains(
                t.trimmingCharacters(in: .whitespacesAndNewlines))
        }
        let targets = history.filter { generic($0.thumbnailURL) || !ThumbStore.hasFile($0.thumbnailFile) }
        guard !targets.isEmpty else { return }
        // Reuse the logged-in WKWebView cookies for facebook.com.
        let cookies = await withCheckedContinuation { (cont: CheckedContinuation<[HTTPCookie], Never>) in
            WKWebsiteDataStore.default().httpCookieStore.getAllCookies { cont.resume(returning: $0) }
        }
        let cookieHeader = cookies.filter { $0.domain.contains("facebook.com") }
            .map { "\($0.name)=\($0.value)" }.joined(separator: "; ")
        // v2.5: logged-in page is a JS shell with no og:image (history
        // stayed blank). Try, in order: logged-in iPhone UA, then the
        // facebookexternalhit crawler UA (public Reels return og:image
        // to it), parsing og/twitter + embedded JSON thumbnail fields.
        let agents: [(ua: String, cookies: Bool)] = [
            ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", true),
            ("facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", false),
        ]
        for item in targets.prefix(30) {
            var thumb = generic(item.thumbnailURL) ? "" : (item.thumbnailURL ?? "")
            var betterTitle = ""
            if (thumb.isEmpty || genericTitle(item.title)), let url = URL(string: item.url) {
                for agent in agents {
                    if !thumb.isEmpty && !betterTitle.isEmpty { break }
                    var req = URLRequest(url: url)
                    req.timeoutInterval = 20
                    req.setValue(agent.ua, forHTTPHeaderField: "User-Agent")
                    req.setValue("vi-VN,vi;q=0.9,en;q=0.8", forHTTPHeaderField: "Accept-Language")
                    if agent.cookies && !cookieHeader.isEmpty {
                        req.setValue(cookieHeader, forHTTPHeaderField: "Cookie")
                    }
                    guard let (data, _) = try? await URLSession.shared.data(for: req) else { continue }
                    let html = String(decoding: data, as: UTF8.self)
                    if thumb.isEmpty { thumb = Self.extractOgImage(html) ?? "" }
                    if betterTitle.isEmpty, genericTitle(item.title),
                       let t = Self.extractMetaContent(html, property: "og:title"),
                       !genericTitle(t) { betterTitle = t }
                }
            }
            guard let idx = history.firstIndex(where: { $0.url == item.url }) else { continue }
            if !betterTitle.isEmpty { history[idx].title = betterTitle }
            if !thumb.isEmpty, let imgData = await ThumbStore.download(thumb),
               let i = history.firstIndex(where: { $0.url == item.url }) {
                history[i].thumbnailURL = thumb
                history[i].thumbnailFile = ThumbStore.save(imgData, reelURL: item.url)
            }
            HistoryStore.save(history)
        }
    }

    // og:image / twitter:image in either attribute order, embedded
    // JSON thumbnail fields (preferred_thumbnail & friends), and as a
    // last resort an scontent image URL. HTML is unescaped first so
    // JSON-escaped https:\/\/ URLs match plain patterns.
    private static func extractOgImage(_ html: String) -> String? {
        let norm = html
            .replacingOccurrences(of: "\\/", with: "/")
            .replacingOccurrences(of: "\\u0026", with: "&")
            .replacingOccurrences(of: "&amp;", with: "&")
        let patterns = [
            "property=\"og:image\"[^>]*content=\"([^\"]+)\"",
            "content=\"([^\"]+)\"[^>]*property=\"og:image\"",
            "name=\"twitter:image\"[^>]*content=\"([^\"]+)\"",
            "content=\"([^\"]+)\"[^>]*name=\"twitter:image\"",
            "\"preferred_thumbnail\"[^}]{0,600}?\"uri\"\\s*:\\s*\"([^\"]+)\"",
            "\"thumbnailImage\"[^}]{0,600}?\"uri\"\\s*:\\s*\"([^\"]+)\"",
            "\"previewImage\"[^}]{0,600}?\"uri\"\\s*:\\s*\"([^\"]+)\"",
            "\"thumbnail_url\"\\s*:\\s*\"([^\"]+)\"",
            "\"thumbnailUrl\"\\s*:\\s*\"([^\"]+)\"",
            "(https://[^\"' ]*scontent[^\"' ]*\\.(?:jpg|jpeg|png|webp)[^\"' ]*)",
        ]
        for pat in patterns {
            if let re = try? NSRegularExpression(pattern: pat),
               let m = re.firstMatch(in: norm, range: NSRange(norm.startIndex..., in: norm)),
               m.numberOfRanges > 1, let r = Range(m.range(at: 1), in: norm) {
                let v = String(norm[r])
                if v.hasPrefix("http") && !v.contains("rsrc.php")
                    && !v.contains("static.xx.fbcdn") { return v }
            }
        }
        return nil
    }

    private static func extractMetaContent(_ html: String, property: String) -> String? {
        let patterns = [
            "property=\"\(property)\"[^>]*content=\"([^\"]+)\"",
            "content=\"([^\"]+)\"[^>]*property=\"\(property)\"",
        ]
        for pat in patterns {
            if let re = try? NSRegularExpression(pattern: pat),
               let m = re.firstMatch(in: html, range: NSRange(html.startIndex..., in: html)),
               m.numberOfRanges > 1, let r = Range(m.range(at: 1), in: html) {
                let v = String(html[r])
                    .replacingOccurrences(of: "&amp;", with: "&")
                    .trimmingCharacters(in: .whitespacesAndNewlines)
                if !v.isEmpty { return v }
            }
        }
        return nil
    }

    private func historyPostCard(_ item: HistoryItem) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            postHeader(name: (item.author?.isEmpty == false) ? item.author! : "Reel Facebook",
                       time: item.date.formatted(date: .abbreviated, time: .shortened))
            Text(item.title).font(.body).lineLimit(3)
                .padding(.horizontal, 12).padding(.bottom, 8)
            Button { openHistoryItem(item) } label: {
                ZStack {
                    Rectangle().fill(Color.black)
                    GeometryReader { geo in
                        HistoryThumbImage(item: item)
                            .frame(width: geo.size.width, height: 210)
                            .clipped()
                    }
                    .frame(height: 210)
                    VStack(spacing: 8) {
                        Image(systemName: "play.circle.fill")
                            .font(.system(size: 52)).foregroundStyle(.white)
                            .shadow(radius: 6)
                        Text("Chạm để mở lại Reel").font(.caption.weight(.semibold))
                            .foregroundStyle(.white).shadow(radius: 4)
                    }
                }
                .frame(height: 210).clipped()
            }
            if let pos = item.position, pos > 1 {
                VStack(alignment: .leading, spacing: 4) {
                    if let dur = item.duration, dur > 0 {
                        ProgressView(value: min(pos, dur), total: dur).tint(feedBlue)
                        Text("Đã xem tới \(formatTime(pos)) / \(formatTime(dur))")
                            .font(.caption).foregroundStyle(.secondary)
                    } else {
                        Text("Đã xem tới \(formatTime(pos))")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }.padding(.horizontal, 12).padding(.top, 8)
            }
            Text(item.url).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                .padding(.horizontal, 12).padding(.top, 8)
            HStack(spacing: 0) {
                Button { openHistoryItem(item) } label: {
                    Label("Mở lại", systemImage: "play.rectangle.fill")
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }
                Button {
                    linkText = item.url
                    tab = .reels
                    Task { await resolveAndPlay(item.url, startAt: item.position ?? 0) }
                } label: {
                    Label("Xem tiếp PiP", systemImage: "pip.enter")
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }
                Button(role: .destructive) {
                    history.removeAll { $0.url == item.url }
                    HistoryStore.save(history)
                } label: {
                    Label("Xoá", systemImage: "trash")
                        .frame(maxWidth: .infinity).padding(.vertical, 10)
                }
            }
            .font(.subheadline.weight(.medium))
        }
        .background(Color.white)
    }

    private func openHistoryItem(_ item: HistoryItem) {
        linkText = item.url
        tab = .reels
        // Let the tab switch settle first so navigateReels() cannot
        // override the specific reel we are reopening.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            webModel.navigate(to: item.url)
        }
    }

    @MainActor
    private func recordWatchedReel(_ action: WebVideoAction) {
        // Only specific reels, never the generic /reels/ feed URL.
        guard action.page.contains("facebook.com/reel/") else { return }
        let generic = ["", "Facebook", "Reels", "Reel", "Watch"]
        var title = action.title.trimmingCharacters(in: .whitespacesAndNewlines)
        if generic.contains(title) {
            title = action.author.isEmpty ? "Reel Facebook" : "Reel của \(action.author)"
        }
        if let idx = history.firstIndex(where: { $0.url == action.page }) {
            let old = history[idx]
            // State arrives every ~2s: skip no-op writes/rerenders,
            // but never drop a thumbnail that arrives late (v2.3).
            let thumbNew = !action.thumbnail.isEmpty && action.thumbnail != (old.thumbnailURL ?? "")
            if abs((old.position ?? 0) - action.time) < 5,
               old.title == title, idx == 0, !thumbNew,
               ThumbStore.hasFile(old.thumbnailFile) { return }
            var item = HistoryItem(url: action.page, title: title, date: Date())
            item.author = action.author.isEmpty ? old.author : action.author
            item.thumbnailURL = action.thumbnail.isEmpty ? old.thumbnailURL : action.thumbnail
            item.thumbnailFile = thumbNew ? nil : old.thumbnailFile
            item.position = action.time
            item.duration = action.duration > 0 ? action.duration : old.duration
            history.remove(at: idx)
            history.insert(item, at: 0)
        } else {
            var item = HistoryItem(url: action.page, title: title, date: Date())
            item.author = action.author.isEmpty ? nil : action.author
            item.thumbnailURL = action.thumbnail.isEmpty ? nil : action.thumbnail
            item.position = action.time
            item.duration = action.duration > 0 ? action.duration : nil
            history.insert(item, at: 0)
        }
        history = Array(history.prefix(100))
        HistoryStore.save(history)
        // Cache the thumbnail on disk now, while its signed URL lives.
        if !action.thumbnail.isEmpty,
           !ThumbStore.hasFile(history.first(where: { $0.url == action.page })?.thumbnailFile) {
            let page = action.page, thumb = action.thumbnail
            Task { @MainActor in
                guard let data = await ThumbStore.download(thumb),
                      let i = history.firstIndex(where: { $0.url == page }) else { return }
                history[i].thumbnailFile = ThumbStore.save(data, reelURL: page)
                HistoryStore.save(history)
            }
        }
        // v2.5: surest thumbnail — snapshot the playing video frame
        // itself. og:image/poster are usually absent on logged-in
        // Facebook, which left history cells blank (Bui 31/12 18:18).
        if action.time >= 1,
           !ThumbStore.hasFile(history.first(where: { $0.url == action.page })?.thumbnailFile) {
            let page = action.page
            webModel.snapshotVideoFrame(page: page, rect: action.videoRect) { data in
                guard let data,
                      let i = history.firstIndex(where: { $0.url == page }),
                      !ThumbStore.hasFile(history[i].thumbnailFile) else { return }
                history[i].thumbnailFile = ThumbStore.save(data, reelURL: page)
                HistoryStore.save(history)
            }
        }
    }

    private var settingsCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 10) {
                avatar("PiP")
                VStack(alignment: .leading) {
                    Text("Facebook PiP").font(.headline)
                    Text("Phiên bản 2.5.0 • Lịch sử thumbnail thật (chụp khung hình) + xoá Open app, PiP toàn màn hình + web Facebook + chặn quảng cáo").font(.caption).foregroundStyle(.secondary)
                }
            }
            Divider()
            Toggle("Lọc host quảng cáo/tracker", isOn: $filterEnabled)
                .onChange(of: filterEnabled) { value in HostFilter.enabled = value }
            HStack {
                TextField("Thêm host chặn, vd: ads.example.com", text: $customHostText)
                    .autocapitalization(.none).autocorrectionDisabled()
                    .padding(.horizontal, 12).padding(.vertical, 9)
                    .background(Capsule().stroke(Color.black.opacity(0.15)))
                Button("Chặn") {
                    let host = customHostText.trimmingCharacters(in: .whitespaces).lowercased()
                    if !host.isEmpty && !customHosts.contains(host) {
                        customHosts.append(host)
                        HostFilter.customHosts = customHosts
                    }
                    customHostText = ""
                }
                .font(.subheadline.weight(.semibold)).foregroundStyle(feedBlue)
            }
            if !customHosts.isEmpty {
                Text("Host tự chặn: " + customHosts.joined(separator: ", "))
                    .font(.caption).foregroundStyle(.secondary)
            }
            Text("Bộ lọc chặn host quảng cáo/tracker cho link dán và luồng phát trong app, đồng thời xoá tham số fbclid/utm. Không can thiệp app Facebook chính thức.")
                .font(.caption).foregroundStyle(.secondary)
        }
        .padding(14).background(Color.white)
    }

    private var menuCard: some View {
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                avatar("PiP")
                VStack(alignment: .leading, spacing: 2) {
                    Text("Menu").font(.headline)
                    Text("Reels web + PiP/tải/chặn quảng cáo")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
            }.padding(12)
            Divider()
            menuRow("play.rectangle.fill", "Reels") { tab = .reels; webModel.navigateReels() }
            menuRow("storefront.fill", "Marketplace") { tab = .marketplace }
            menuRow("heart.fill", "Hẹn hò") { tab = .dating }
            menuRow("bell.fill", "Thông báo") { tab = .notifications }
            menuRow("clock.arrow.circlepath", "Lịch sử đã xem") { menuSection = "history" }
            menuRow("arrow.down.to.line", isDownloading ? "Đang tải video…" : "Tải xuống video hiện tại") { downloadCurrentVideo() }
            menuRow("pip.enter", "Xem nổi PiP") { controller.startPiP() }
            if hasVideo {
                menuRow("arrow.up.left.and.arrow.down.right", "Xem toàn màn hình") { openFullScreenPlayer() }
            }
            menuRow("gearshape.fill", "Cài đặt lọc quảng cáo") { menuSection = "settings" }
        }.background(Color.white)
    }
    private func menuRow(_ icon: String, _ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: icon).font(.title3).foregroundStyle(feedBlue).frame(width: 30)
                Text(title).foregroundStyle(.primary)
                Spacer()
                Image(systemName: "chevron.right").font(.caption).foregroundStyle(.secondary)
            }.padding(.horizontal, 14).padding(.vertical, 12)
        }
    }

    @MainActor
    private func downloadCurrentVideo() { showDownloadChoice = true }

    @MainActor
    private func performDownloadChoice(audioOnly: Bool) {
        guard !isDownloading else { return }
        isDownloading = true
        Task {
            defer { isDownloading = false }
            do {
                let stream = try await ensureStreamURL()
                if HostFilter.isBlocked(stream) {
                    throw ResolveError.network("Luồng video nằm trên host quảng cáo/tracker nên đã bị chặn tải.")
                }
                let local = try await VideoDownloader.download(streamURL: stream)
                if audioOnly {
                    audioShareURL = try await VideoDownloader.exportAudio(from: local)
                    showAudioShare = true
                } else {
                    try await VideoDownloader.saveToPhotoLibrary(local)
                    downloadMessage = "Đã tải video vào Thư viện ảnh."
                    showDownloadAlert = true
                }
            } catch {
                downloadMessage = error.localizedDescription
                showDownloadAlert = true
            }
        }
    }

    @MainActor
    private func ensureStreamURL() async throws -> URL {
        if let stream = controller.currentStreamURL { return stream }
        if let src = webModel.lastWebSrc, let url = URL(string: src),
           url.scheme?.hasPrefix("http") == true { return url }
        if let captured = await webModel.captureVideoAsync(),
           let url = URL(string: captured), url.scheme?.hasPrefix("http") == true { return url }
        let raw = !currentURL.isEmpty ? currentURL : linkText
        guard !raw.isEmpty else {
            throw ResolveError.network("Chưa có video nào để tải. Hãy mở/phát một Reel/video công khai trước, rồi bấm Tải xuống.")
        }
        let video = try await FacebookResolver.resolve(raw)
        controller.currentStreamURL = video.streamURL
        controller.currentSourceURL = video.sourceURL
        currentTitle = video.title
        return video.streamURL
    }

    @MainActor
    private func handleWebVideo(_ action: WebVideoAction) {
        if action.kind == "download" {
            guard let url = URL(string: action.src), url.scheme?.hasPrefix("http") == true else {
                downloadMessage = "Video trên trang này dùng luồng blob/DRM nên app không tải được. Hãy mở Reel/video công khai hoặc dán link trực tiếp."
                showDownloadAlert = true
                return
            }
            if HostFilter.isBlocked(url) {
                downloadMessage = "Luồng video nằm trên host quảng cáo/tracker nên đã bị chặn."
                showDownloadAlert = true
                return
            }
            controller.currentStreamURL = url
            controller.currentSourceURL = URL(string: action.page)
            currentTitle = action.title.isEmpty ? "Video Facebook" : action.title
            currentURL = action.page.isEmpty ? action.src : action.page
            showDownloadChoice = true
            return
        }
        guard let url = URL(string: action.src), url.scheme?.hasPrefix("http") == true else {
            downloadMessage = "Video trên trang này dùng luồng blob/DRM nên app không lấy được để PiP riêng. Hãy mở Reel/video công khai hoặc dán link trực tiếp."
            showDownloadAlert = true
            return
        }
        if HostFilter.isBlocked(url) {
            downloadMessage = "Luồng video nằm trên host quảng cáo/tracker nên đã bị chặn."
            showDownloadAlert = true
            return
        }
        webModel.pauseWebVideos()
        hasVideo = true
        showMiniPlayer = true
        currentTitle = action.title.isEmpty ? "Video Facebook" : action.title
        currentURL = action.page.isEmpty ? action.src : action.page
        let video = ResolvedVideo(streamURL: url, title: currentTitle, thumbnailURL: nil,
                                  sourceURL: URL(string: currentURL) ?? url)
        controller.load(video, startAt: action.time)
        let item = HistoryItem(url: currentURL, title: currentTitle, date: Date())
        history.removeAll { $0.url == item.url }
        history.insert(item, at: 0)
        history = Array(history.prefix(100))
        HistoryStore.save(history)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { controller.startPiPWhenReady() }
    }

    @MainActor
    private func resolveAndPlay(_ raw: String, startAt: Double = 0) async {
        errorMessage = ""
        isResolving = true
        defer { isResolving = false }
        do {
            let video = try await FacebookResolver.resolve(raw)
            hasVideo = true
            showMiniPlayer = true
            currentTitle = video.title
            currentURL = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            liked = false
            try? await Task.sleep(nanoseconds: 300_000_000)
            controller.load(video, startAt: startAt)
            var item = HistoryItem(url: currentURL, title: video.title, date: Date())
            if let old = history.first(where: { $0.url == item.url }) {
                item.author = old.author
                item.thumbnailURL = old.thumbnailURL
                item.position = startAt > 0 ? startAt : old.position
                item.duration = old.duration
            }
            if let idx = history.firstIndex(where: { $0.url == item.url }) {
                history[idx] = item
                reelsIndex = idx
            } else {
                history.insert(item, at: 0)
                reelsIndex = 0
            }
            history = Array(history.prefix(100))
            HistoryStore.save(history)
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}


// MARK: - Video download to Photo Library (v1.4)
// Only the public stream the app already resolved. mp4/mov download
// directly; HLS (.m3u8) is exported to mp4 with AVAssetExportSession.

enum VideoDownloader {
    static func download(streamURL: URL) async throws -> URL {
        let lower = streamURL.absoluteString.lowercased()
        let tmp = FileManager.default.temporaryDirectory
            .appendingPathComponent("fbpip-\(UUID().uuidString).mp4")
        if lower.contains(".m3u8") {
            let asset = AVURLAsset(url: streamURL)
            guard let session = AVAssetExportSession(asset: asset,
                                                     presetName: AVAssetExportPresetPassthrough) else {
                throw ResolveError.network("Không xuất được luồng HLS này thành file để tải.")
            }
            session.outputURL = tmp
            session.outputFileType = .mp4
            await session.export()
            if session.status == .completed { return tmp }
            throw ResolveError.network(session.error?.localizedDescription ?? "Xuất video HLS thất bại.")
        }
        var request = URLRequest(url: streamURL)
        request.timeoutInterval = 120
        request.setValue("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
                         forHTTPHeaderField: "User-Agent")
        let (downloaded, response) = try await URLSession.shared.download(for: request)
        if let http = response as? HTTPURLResponse, http.statusCode >= 400 {
            throw ResolveError.network("Máy chủ trả lỗi \(http.statusCode) khi tải video.")
        }
        try? FileManager.default.removeItem(at: tmp)
        try FileManager.default.moveItem(at: downloaded, to: tmp)
        return tmp
    }

    static func exportAudio(from fileURL: URL) async throws -> URL {
        let asset = AVURLAsset(url: fileURL)
        guard let session = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else {
            throw ResolveError.network("Không tách được âm thanh từ video này.")
        }
        let out = FileManager.default.temporaryDirectory
            .appendingPathComponent("facebook-audio-\(UUID().uuidString).m4a")
        session.outputURL = out
        session.outputFileType = .m4a
        await session.export()
        if session.status == .completed { return out }
        throw ResolveError.network(session.error?.localizedDescription ?? "Tách âm thanh thất bại.")
    }

    static func saveToPhotoLibrary(_ fileURL: URL) async throws {
        let status = await PHPhotoLibrary.requestAuthorization(for: .addOnly)
        guard status == .authorized || status == .limited else {
            throw ResolveError.network("Chưa được phép lưu vào Thư viện ảnh. Vào Cài đặt iPhone > Facebook PiP > Ảnh và bật quyền thêm ảnh.")
        }
        try await PHPhotoLibrary.shared().performChanges {
            PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL: fileURL)
        }
    }
}

// MARK: - Facebook login web view (v1.2) + embedded PiP (v1.5)
// Official facebook.com in WKWebView with persistent cookie store.
// The user enters credentials on Facebook's own page; this app never
// reads, stores, or transmits the password. Logout clears website data.
// v1.5 injects a floating PiP button on web videos; tapping it posts the
// stream URL to native code, which plays it in AVPlayer PiP/background.

struct WebVideoAction {
    let kind: String
    let src: String
    let page: String
    let title: String
    let time: Double
    let playing: Bool
    var duration: Double = 0
    var thumbnail: String = ""
    var author: String = ""
    // v2.5: video rect as fractions of the viewport, for snapshot crop.
    var videoRect: CGRect = .zero
}

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ vc: UIActivityViewController, context: Context) {}
}

@MainActor
final class FacebookWebModel: NSObject, ObservableObject {
    @Published var isLoading = false
    @Published var canGoBack = false
    @Published var canGoForward = false
    @Published var isLoggedIn = false
    weak var webView: WKWebView?
    var onVideoAction: ((WebVideoAction) -> Void)?
    var onWatchedReel: ((WebVideoAction) -> Void)?
    var lastWebSrc: String?
    var lastWebPage: String = ""
    var lastWebTitle: String = ""
    var lastWebTime: Double = 0
    var lastWebPlaying = false

    func navigate(to urlString: String) {
        guard let url = URL(string: urlString) else { return }
        if webView?.url?.absoluteString == urlString { return }
        webView?.load(URLRequest(url: url))
    }
    func goHome() { webView?.load(URLRequest(url: URL(string: "https://www.facebook.com/")!)) }
    func navigateReels() {
        // Real Facebook web Reels feed, same logged-in session. If a reel
        // is already open (URL changed to /reel/<id> while swiping), keep it.
        if let current = webView?.url?.absoluteString.lowercased(),
           current.contains("facebook.com/reel") { return }
        webView?.load(URLRequest(url: URL(string: "https://www.facebook.com/reels/")!))
    }
    func goBack() { webView?.goBack() }
    func goForward() { webView?.goForward() }
    func reload() { webView?.reload() }
    func pauseWebVideos() {
        webView?.evaluateJavaScript("document.querySelectorAll('video').forEach(function(v){v.pause()})",
                                    completionHandler: nil)
    }
    func logout() {
        let store = WKWebsiteDataStore.default()
        store.fetchDataRecords(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes()) { records in
            let fb = records.filter { $0.displayName.lowercased().contains("facebook") || $0.displayName.lowercased().contains("fbcdn") }
            store.removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), for: fb) {
                Task { @MainActor in self.isLoggedIn = false; self.goHome() }
            }
        }
    }
    private var snapshotPages: Set<String> = []
    private var snapshotBusy = false
    // v2.5: crop a snapshot of the WKWebView to the video rect and
    // return JPEG data for the history thumbnail. Throttled to once
    // per Reel; skipped if the visible Reel changed meanwhile.
    func snapshotVideoFrame(page: String, rect: CGRect,
                            completion: @escaping (Data?) -> Void) {
        guard let webView, !snapshotBusy, !snapshotPages.contains(page),
              lastWebPage == page, webView.bounds.width > 50 else {
            completion(nil); return
        }
        snapshotBusy = true
        snapshotPages.insert(page)
        let b = webView.bounds
        var crop = CGRect(x: rect.minX * b.width, y: rect.minY * b.height,
                          width: rect.width * b.width, height: rect.height * b.height)
        crop = crop.intersection(b)
        if crop.width < 80 || crop.height < 80 {
            // Fallback: centre 9:16 crop of the web view.
            let w = min(b.width, b.height * 9.0 / 16.0)
            crop = CGRect(x: (b.width - w) / 2, y: 0, width: w, height: b.height)
        }
        let config = WKSnapshotConfiguration()
        config.rect = crop
        config.snapshotWidth = 360
        webView.takeSnapshot(with: config) { [weak self] image, _ in
            Task { @MainActor in
                guard let self else { completion(nil); return }
                self.snapshotBusy = false
                // User swiped to another Reel mid-snapshot: discard,
                // and allow a fresh try if they come back.
                guard self.lastWebPage == page, let image else {
                    self.snapshotPages.remove(page)
                    completion(nil); return
                }
                completion(image.jpegData(compressionQuality: 0.82))
            }
        }
    }
    func captureVideo(completion: @escaping (String?) -> Void) {
        webView?.evaluateJavaScript(Self.captureJS) { result, _ in completion(result as? String) }
    }
    func captureVideoAsync() async -> String? {
        await withCheckedContinuation { cont in captureVideo { cont.resume(returning: $0) } }
    }
    func refreshState() {
        canGoBack = webView?.canGoBack ?? false
        canGoForward = webView?.canGoForward ?? false
        isLoading = webView?.isLoading ?? false
        if let url = webView?.url?.absoluteString.lowercased() {
            isLoggedIn = url.contains("facebook.com") && !url.contains("/login") && !url.contains("checkpoint")
        }
    }

    static let captureJS = """
    (function(){
      var vids=[].slice.call(document.querySelectorAll('video'));
      vids.sort(function(a,b){return (b.clientWidth*b.clientHeight)-(a.clientWidth*a.clientHeight)});
      for (var i=0;i<vids.length;i++){
        var v=vids[i];
        var src=v.currentSrc||v.src||'';
        if(src && src.indexOf('blob:')!==0) return src;
        var s=v.querySelector('source');
        if(s && s.src && s.src.indexOf('blob:')!==0) return s.src;
      }
      var html=document.documentElement.innerHTML;
      var m=html.match(/"playable_url(?:_quality_hd)?"\\s*:\\s*"([^"]+)"/);
      if(m) return m[1].replace(/\\\\\\//g,'/').replace(/\\\\u0026/g,'&');
      return '';
    })()
    """

    static let injectJS = """
    (function(){
      if (window.__fbpip) return; window.__fbpip = true;
      function reelInfo(v){
        // v2.1 watched history: find this reel's own /reel/<id> link,
        // caption and author from the card around the playing video.
        var info = {page: location.href, title: document.title || '', author: '', thumb: ''};
        try {
          // v2.3: og:image only on a single-Reel page. On the /reels
          // feed it is a generic Facebook image, which poisoned the
          // history thumbnail and blocked the real card image search.
          if (/\\/reel\\//.test(location.pathname)) {
            var og = document.querySelector('meta[property="og:image"]');
            if (og && og.content) info.thumb = og.content;
          }
          if (v && v.poster) info.thumb = v.poster;
          // v2.5: NO early return on a single-Reel page. og:image and
          // poster are usually empty when logged in, so returning here
          // saved history with no thumbnail and a generic title
          // (Bui 31/12 18:18). Fall through to the card/document scan.
          var singleReel = /\\/reel\\//.test(location.pathname);
          if (singleReel) info.page = 'https://www.facebook.com' + location.pathname;
          var n = v;
          for (var d=0; d<9 && n && n !== document.body; d++) {
            n = n.parentElement;
            if (!n || !n.querySelectorAll) continue;
            var r = n.getBoundingClientRect();
            if (r.height > window.innerHeight * 1.3) break;
            var links = n.querySelectorAll('a[href*="/reel/"]');
            for (var i=0;i<links.length;i++) {
              var href = links[i].href || '';
              var m = href.match(/facebook\\.com\\/reel\\/[^/?#]+/);
              if (m) { info.page = 'https://www.' + m[0] + '/'; break; }
            }
            if (info.page !== location.href || singleReel) {
              var texts = [];
              n.querySelectorAll('[dir="auto"]').forEach(function(el){
                var t = (el.textContent || '').replace(/\\s+/g,' ').trim();
                if (t.length >= 3 && t.length <= 200 &&
                    ['Ad','Sponsored','Được tài trợ','Quảng cáo','Theo dõi','Follow'].indexOf(t) < 0 &&
                    texts.indexOf(t) < 0) texts.push(t);
              });
              texts.sort(function(a,b){ return b.length - a.length; });
              if (texts.length) info.title = texts[0];
              if (!info.thumb) {
                // v2.3: the Reel preview is usually an <img> or a CSS
                // background behind the <video> (poster is empty on
                // Facebook). Take the largest image in the card,
                // skipping tiny avatars/emoji.
                var best = '', bestArea = 0;
                n.querySelectorAll('img[src]').forEach(function(im){
                  var isrc = im.currentSrc || im.src || '';
                  if (isrc.indexOf('http') !== 0) return;
                  if (/rsrc\\.php|emoji|static\\.xx/.test(isrc)) return;
                  var area = (im.clientWidth || im.naturalWidth || 0) *
                             (im.clientHeight || im.naturalHeight || 0);
                  if (area > bestArea && (im.clientWidth >= 100 || im.naturalWidth >= 200)) {
                    bestArea = area; best = isrc;
                  }
                });
                if (!best) {
                  var bgEls = n.querySelectorAll('div,span');
                  for (var j=0;j<bgEls.length && !best;j++) {
                    var bg = '';
                    try { bg = getComputedStyle(bgEls[j]).backgroundImage || ''; } catch(e) {}
                    var bm = bg.match(/url\\(["']?(https:[^"')]+)["']?\\)/);
                    if (bm && !/rsrc\\.php|emoji|static\\.xx/.test(bm[1]) &&
                        bgEls[j].clientWidth >= 100) best = bm[1];
                  }
                }
                if (!best) {
                  // Last resort: first scontent image URL in card HTML.
                  var hm = (n.innerHTML || '').match(
                    /https:\\/\\/[a-z0-9.-]*\\.fbcdn\\.net\\/[^"'\\ ]+?\\.(?:jpg|jpeg|png|webp)[^"'\\ ]*/i);
                  if (hm) best = hm[0].replace(/\\\\\\//g,'/').replace(/\\\\u0026/g,'&');
                }
                if (best) info.thumb = best;
              }
              // Remember per-Reel so later state posts keep the thumb
              // even after the preview <img> is recycled away.
              window.__fbpipThumbs = window.__fbpipThumbs || {};
              if (info.thumb) window.__fbpipThumbs[info.page] = info.thumb;
              else if (window.__fbpipThumbs[info.page]) info.thumb = window.__fbpipThumbs[info.page];
              var prof = n.querySelector('a[href*="facebook.com/"][role="link"]');
              if (prof) {
                var pt = (prof.textContent || '').replace(/\\s+/g,' ').trim();
                if (pt.length >= 2 && pt.length <= 60) info.author = pt;
              }
              break;
            }
          }
          if (!info.thumb || !info.author ||
              ['', 'Facebook', 'Reels'].indexOf(info.title) >= 0) {
            // v2.5 document fallback (single-Reel page especially):
            // largest preview image, embedded JSON thumbnail fields,
            // caption text and author link anywhere in the page.
            if (!info.thumb) {
              var best2 = '', bestArea2 = 0;
              document.querySelectorAll('img[src]').forEach(function(im){
                var isrc = im.currentSrc || im.src || '';
                if (isrc.indexOf('http') !== 0) return;
                if (/rsrc\\.php|emoji|static\\.xx/.test(isrc)) return;
                var area = (im.clientWidth || im.naturalWidth || 0) *
                           (im.clientHeight || im.naturalHeight || 0);
                if (area > bestArea2 && (im.clientWidth >= 100 || im.naturalWidth >= 200)) {
                  bestArea2 = area; best2 = isrc;
                }
              });
              if (!best2) {
                var norm = document.documentElement.innerHTML
                  .split('\\\\/').join('/').split('\\\\u0026').join('&');
                var keys = ['preferred_thumbnail', 'thumbnailImage',
                            'previewImage', 'thumbnail_url', 'thumbnailUrl'];
                for (var k = 0; k < keys.length && !best2; k++) {
                  var at = norm.indexOf(keys[k]);
                  if (at < 0) continue;
                  var seg = norm.slice(at, at + 900);
                  var um = seg.match(/https:\\/\\/[^" ]+/);
                  if (um) best2 = um[0];
                }
                if (!best2) {
                  var sm = norm.match(/https:\\/\\/[^" ]*scontent[^" ]*\\.(?:jpg|jpeg|png|webp)[^" ]*/i);
                  if (sm) best2 = sm[0];
                }
              }
              if (best2) info.thumb = best2;
            }
            if (['', 'Facebook', 'Reels'].indexOf(info.title) >= 0) {
              var texts2 = [];
              document.querySelectorAll('[dir="auto"]').forEach(function(el){
                var t = (el.textContent || '').replace(/\\s+/g,' ').trim();
                if (t.length >= 3 && t.length <= 200 &&
                    ['Ad','Sponsored','Được tài trợ','Quảng cáo','Theo dõi','Follow'].indexOf(t) < 0 &&
                    texts2.indexOf(t) < 0) texts2.push(t);
              });
              texts2.sort(function(a,b){ return b.length - a.length; });
              if (texts2.length) info.title = texts2[0];
            }
            if (!info.author) {
              var prof2 = document.querySelector('a[href*="facebook.com/"][role="link"]');
              if (prof2) {
                var pt2 = (prof2.textContent || '').replace(/\\s+/g,' ').trim();
                if (pt2.length >= 2 && pt2.length <= 60) info.author = pt2;
              }
            }
            window.__fbpipThumbs = window.__fbpipThumbs || {};
            if (info.thumb) window.__fbpipThumbs[info.page] = info.thumb;
            else if (window.__fbpipThumbs[info.page]) info.thumb = window.__fbpipThumbs[info.page];
          }
        } catch(e) {}
        return info;
      }
      function post(kind, v){
        var src = '';
        if (v) {
          src = v.currentSrc || v.src || '';
          if (!src || src.indexOf('blob:') === 0) {
            var html = document.documentElement.innerHTML;
            var m = html.match(/"playable_url(?:_quality_hd)?"\\s*:\\s*"([^"]+)"/);
            src = m ? m[1].replace(/\\\\\\//g,'/').replace(/\\\\u0026/g,'&') : src;
          }
        }
        var info = v ? reelInfo(v) : {page: location.href, title: document.title || '', author: ''};
        try {
          window.webkit.messageHandlers.fbpip.postMessage({
            kind: kind, src: src || '', page: info.page,
            title: info.title,
            time: v ? (v.currentTime || 0) : 0,
            playing: v ? (!v.paused && !v.ended) : false,
            duration: v && isFinite(v.duration) ? v.duration : 0,
            thumbnail: (v && v.poster) ? v.poster : (info.thumb || ''),
            author: info.author || '',
            vx: v ? v.getBoundingClientRect().left / window.innerWidth : 0,
            vy: v ? v.getBoundingClientRect().top / window.innerHeight : 0,
            vw: v ? v.getBoundingClientRect().width / window.innerWidth : 0,
            vh: v ? v.getBoundingClientRect().height / window.innerHeight : 0
          });
        } catch(e) {}
      }
      function largestVideo(playingOnly){
        var vids = [].slice.call(document.querySelectorAll('video'));
        if (playingOnly) vids = vids.filter(function(v){ return !v.paused && !v.ended; });
        vids.sort(function(a,b){ return (b.clientWidth*b.clientHeight)-(a.clientWidth*a.clientHeight); });
        return vids[0] || null;
      }
      function makeBtn(label){
        var b = document.createElement('button');
        b.textContent = label;
        b.style.cssText = 'background:rgba(0,0,0,.68);color:#fff;border:1px solid rgba(255,255,255,.7);' +
          'border-radius:999px;padding:7px 14px;font-size:14px;font-weight:700;z-index:2147483647;cursor:pointer;';
        return b;
      }
      function scan(){
        if (window.top !== window.self) { hideOpenApp(); return; }
        document.querySelectorAll('video').forEach(function(v){
          if (v.dataset.fbpip) return; v.dataset.fbpip = '1';
          var parent = v.parentElement;
          if (!parent) return;
          if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
          var b = makeBtn('\\u29c9 PiP');
          b.style.position = 'absolute'; b.style.top = '10px'; b.style.right = '10px';
          b.addEventListener('click', function(e){
            e.preventDefault(); e.stopPropagation();
            post('pip', v); v.pause();
          }, true);
          parent.appendChild(b);
          var d = makeBtn('\\u2b07 T\\u1ea3i');
          d.style.position = 'absolute'; d.style.top = '52px'; d.style.right = '10px';
          d.addEventListener('click', function(e){
            e.preventDefault(); e.stopPropagation();
            post('download', v);
          }, true);
          parent.appendChild(d);
        });
        if (!document.getElementById('fbpip-fixed')) {
          var f = makeBtn('\\u29c9 PiP');
          f.id = 'fbpip-fixed';
          f.style.position = 'fixed'; f.style.right = '14px'; f.style.bottom = '96px';
          f.addEventListener('click', function(e){
            e.preventDefault(); e.stopPropagation();
            var v = largestVideo(true) || largestVideo(false);
            post('pip', v); if (v) v.pause();
          }, true);
          document.body.appendChild(f);
          var fd = makeBtn('\\u2b07 T\\u1ea3i');
          fd.id = 'fbpip-fixed-download';
          fd.style.position = 'fixed'; fd.style.right = '14px'; fd.style.bottom = '150px';
          fd.addEventListener('click', function(e){
            e.preventDefault(); e.stopPropagation();
            post('download', largestVideo(true) || largestVideo(false));
          }, true);
          document.body.appendChild(fd);
        }
        hideAds();
      }

      var hiddenEls = [];
      var adOff = false;
      var blankStrikes = 0;
      function rectOf(el){
        try { return el.getBoundingClientRect(); } catch(e) { return null; }
      }
      function isVisibleRect(r){
        return !!r && r.width > 0 && r.height > 0 && r.bottom > 0 &&
               r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
      }
      function trackHide(el){
        // v2.0: every cosmetic hide is tracked so the watchdog can
        // restore the page if hiding ever blanks it (v1.8/v1.9 bug:
        // a feed/Reels container was hidden, leaving black/white).
        if (!el || el === document.body || el === document.documentElement) return false;
        if (el.dataset && el.dataset.fbpipHidden) return true;
        try {
          hiddenEls.push(el);
          if (el.dataset) el.dataset.fbpipHidden = '1';
          el.style.setProperty('display','none','important');
          return true;
        } catch(e) { return false; }
      }
      function restoreHidden(){
        hiddenEls.forEach(function(el){
          try {
            el.style.removeProperty('display');
            if (el.dataset) {
              delete el.dataset.fbpipHidden;
              delete el.dataset.fbpipAd;
              delete el.dataset.fbpipOpen;
            }
          } catch(e) {}
        });
        hiddenEls = [];
      }
      function otherVisibleContent(exclude){
        var nodes = document.querySelectorAll('video,img,[role="article"]');
        for (var i=0;i<nodes.length;i++) {
          var el = nodes[i];
          if (exclude && (el === exclude || exclude.contains(el))) continue;
          var r = rectOf(el);
          if (isVisibleRect(r) && r.width >= 80 && r.height >= 60) return true;
        }
        return false;
      }
      function visibleTextLen(){
        try {
          if (!document.body) return 999;
          var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          var total = 0, node;
          while ((node = walker.nextNode())) {
            var t = (node.nodeValue || '').trim();
            if (t.length < 2) continue;
            var p = node.parentElement;
            if (!p || p.id === 'fbpip-fixed' || p.id === 'fbpip-fixed-download') continue;
            if (isVisibleRect(rectOf(p))) {
              total += t.length;
              if (total > 80) break;
            }
          }
          return total;
        } catch(e) { return 999; }
      }
      function watchdog(){
        // Self-recovery: if we hid something and the viewport now has
        // no visible media/article and almost no visible text, we
        // hid the page itself. Restore everything and stop cosmetic
        // hiding for this page; PiP/download buttons stay.
        try {
          if (!hiddenEls.length) { blankStrikes = 0; return; }
          if (document.readyState !== 'complete') return;
          if (!otherVisibleContent(null) && visibleTextLen() < 40) {
            blankStrikes++;
          } else {
            blankStrikes = 0;
          }
          if (blankStrikes >= 2) {
            restoreHidden();
            adOff = true;
            blankStrikes = 0;
          }
        } catch(e) {}
      }
      function safeCard(el){
        // v2.0 root-cause fix: v1.7-v1.9 returned the first ancestor
        // with role=article or data-pagelet WITHOUT a size check.
        // On feed/Reels that ancestor is the whole list container,
        // so hiding one ad hid the entire page. Now a card must be
        // small, single-video, single-article and nav-free; anything
        // bigger is never hidden (return null, hide label only).
        var n = el;
        for (var d=0; d<10 && n && n !== document.body && n !== document.documentElement; d++) {
          n = n.parentElement;
          if (!n || n === document.body || n === document.documentElement) break;
          var role = (n.getAttribute && n.getAttribute('role')) || '';
          if (role === 'main' || role === 'feed' || role === 'navigation' || role === 'banner') return null;
          if (n.id === 'root' || n.id === 'mount_0_0' || n.id === 'screen-root') return null;
          var r = rectOf(n);
          if (!r) continue;
          if (r.width > window.innerWidth + 4 || r.height > window.innerHeight * 1.15) {
            if (d >= 2) return null;
            continue;
          }
          if (r.width < 200 || r.height < 100) continue;
          if (!n.querySelectorAll) continue;
          if (n.querySelectorAll('video').length > 1) return null;
          if (n.querySelectorAll('[role="article"]').length > 1) return null;
          if (n.querySelectorAll('*').length > 600) return null;
          if (n.querySelector('nav,header,form,[role="navigation"],[role="banner"]')) return null;
          var hasMedia = n.querySelector('video,img');
          var hasAction = n.querySelector('[role="button"],a[href*="/reel/"],a[href*="/videos/"],a[href*="/posts/"]');
          if (hasMedia && (hasAction || role === 'article')) return n;
        }
        return null;
      }
      function hideOpenApp(){
        // v2.4: Bui screenshot 31/12 18:14 still shows the blue
        // "Open app" pill top-right of Reels on v2.3. Likely misses:
        // (a) text-node walker stopped at 4000 nodes before reaching
        // the pill in Facebook's huge DOM, (b) the labelled element
        // is a full-width header bar rejected by the width<=380 cap,
        // (c) React re-render resets inline style and un-hides it,
        // (d) the pill may live in a subframe (script was main-frame
        // only). Now: CSS rule keyed on data-fbpip-open keeps it
        // hidden even if inline style is reset, no width cap for
        // short bars, walker guard 30000, elementsFromPoint scan of
        // the top strip, and the script runs in all frames.
        try {
          if (!document.getElementById('fbpip-opencss')) {
            var st = document.createElement('style');
            st.id = 'fbpip-opencss';
            st.textContent = '[data-fbpip-open="1"]{display:none!important;' +
              'visibility:hidden!important;opacity:0!important;' +
              'pointer-events:none!important;width:0!important;height:0!important;' +
              'overflow:hidden!important;position:absolute!important;left:-9999px!important}';
            (document.head || document.documentElement).appendChild(st);
          }
          var texts = ['open app','open in app','use app','get app',
                       'mở ứng dụng','dùng ứng dụng','tải ứng dụng',
                       'mở trong ứng dụng','open facebook app',
                       'open the app','continue in app'];
          function norm(t){ return (t || '').replace(/\\s+/g,' ').trim().toLowerCase(); }
          function isOpenLabel(t){
            t = norm(t);
            if (!t || t.length > 48) return false;
            for (var i=0;i<texts.length;i++) {
              if (t.indexOf(texts[i]) >= 0) return true;
            }
            return false;
          }
          function kill(el){
            // Climb into the small pill/banner only: short text,
            // <=110px tall, no video/nav/header/form inside, and
            // the parent still only says the Open-app label (never
            // swallow the Reels header: back/title/search/profile).
            var n = el;
            for (var d=0; d<5 && n.parentElement &&
                 n.parentElement !== document.body &&
                 n.parentElement !== document.documentElement; d++) {
              var par = n.parentElement;
              var pr = rectOf(par);
              if (!pr || pr.height > 110 || pr.width > window.innerWidth + 4) break;
              if (par.querySelector && par.querySelector('video,nav,header,form')) break;
              var prole = (par.getAttribute && par.getAttribute('role')) || '';
              if (prole === 'banner' || prole === 'navigation' || prole === 'main') break;
              if (!isOpenLabel(par.textContent)) break;
              n = par;
            }
            if (n === document.body || n === document.documentElement) return;
            if (n.dataset) n.dataset.fbpipOpen = '1';
            n.setAttribute('data-fbpip-open','1');
            n.style.setProperty('display','none','important');
            n.style.setProperty('visibility','hidden','important');
            n.style.setProperty('opacity','0','important');
            n.style.setProperty('pointer-events','none','important');
          }
          function consider(el){
            if (!el || el.id === 'fbpip-fixed' || el.id === 'fbpip-fixed-download' ||
                el.id === 'fbpip-opencss') return;
            var r = rectOf(el);
            if (!r || r.width < 24 || r.height < 12 || r.height > 110) return;
            if (r.width > window.innerWidth + 4) return;
            kill(el);
          }
          window.__fbpipOpenTick = (window.__fbpipOpenTick || 0) + 1;
          var fullScan = (window.__fbpipOpenTick % 6 === 1);
          // 1) Any clickable/aria element whose label is Open app,
          //    or whose deep-link href points at the native app.
          if (fullScan) document.querySelectorAll('a,button,[role="button"],[aria-label]').forEach(function(el){
            var aria = (el.getAttribute && el.getAttribute('aria-label')) || '';
            var href = (el.getAttribute && (el.getAttribute('href') || '')) || '';
            var deep = /^(fb:|fbapi|intent:|itms-apps:|market:)/i.test(href) ||
                       /apps\\.apple\\.com|play\\.google\\.com\\/store/i.test(href);
            if (isOpenLabel(aria) || isOpenLabel(el.textContent) ||
                (deep && norm(el.textContent).length <= 48)) consider(el);
          });
          // 2) Visible text node "Open app" etc., any tag.
          if (fullScan && document.body) {
            var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            var node, guard = 0;
            while ((node = walker.nextNode()) && guard++ < 30000) {
              if (isOpenLabel(node.nodeValue) && node.parentElement) {
                consider(node.parentElement);
              }
            }
          }
          // 3) Top-strip coordinate scan: whatever sits under the
          //    top-right points and says Open app gets hidden,
          //    regardless of DOM order or element type.
          if (document.elementsFromPoint) {
            var ys = [18, 30, 44, 58, 74];
            for (var yi=0; yi<ys.length; yi++) {
              for (var fx=0.45; fx<=0.99; fx+=0.09) {
                var stack = document.elementsFromPoint(
                  Math.floor(window.innerWidth * fx), ys[yi]) || [];
                for (var si=0; si<stack.length && si<8; si++) {
                  var el2 = stack[si];
                  if (el2 && isOpenLabel(el2.textContent)) consider(el2);
                  var aria2 = (el2 && el2.getAttribute &&
                               el2.getAttribute('aria-label')) || '';
                  if (isOpenLabel(aria2)) consider(el2);
                }
              }
            }
          }
          // 4) Short-text div/span in the top 170px (the pill bar).
          if (fullScan) document.querySelectorAll('div,span').forEach(function(el){
            if (!el.children || el.children.length > 4) return;
            var t = norm(el.textContent);
            if (!t || t.length > 48 || !isOpenLabel(t)) return;
            var r = rectOf(el);
            if (r && r.top < 170 && r.height <= 110) consider(el);
          });
          // 5) Re-assert on anything Facebook re-showed.
          document.querySelectorAll('[data-fbpip-open="1"]').forEach(function(el){
            el.style.setProperty('display','none','important');
          });
        } catch(e) {}
      }
      function hideAds(){
        // v2.0 conservative cosmetic blocking: bounded small cards
        // only (safeCard), label-only fallback, max 4 hides per run,
        // never hide the only visible content, watchdog restores.
        // v2.3: Open app removal is small/safe and runs even if the
        // watchdog disabled ad hiding (adOff) for this page.
        hideOpenApp();
        if (adOff) return;
        try {
          if (!document.getElementById('fbpip-adcss')) {
            var st = document.createElement('style');
            st.id = 'fbpip-adcss';
            st.textContent =
              'iframe[src*="doubleclick"],iframe[src*="googlesyndication"],' +
              'iframe[src*="adsystem"],iframe[src*="/ads/"]' +
              '{display:none!important}';
            (document.head || document.documentElement).appendChild(st);
          }
          document.querySelectorAll('iframe').forEach(function(fr){
            var src = (fr.src || '').toLowerCase();
            if (/doubleclick|googlesyndication|adsystem|adservice|\\/ads\\/|ads\\.|adnxs|criteo|taboola|outbrain/.test(src)) fr.remove();
          });
          var labels = ['Được tài trợ','Sponsored','Quảng cáo','Ad'];
          function isAdLabel(el){
            var r = rectOf(el);
            if (!r || r.width > 320 || r.height > 100) return false;
            var aria = (el.getAttribute && (el.getAttribute('aria-label') || '')) || '';
            var href = (el.getAttribute && (el.getAttribute('href') || '')) || '';
            if (/\\/ads\\/about/i.test(href)) return true;
            for (var i=0;i<labels.length;i++) {
              if (labels[i] === 'Ad') {
                if (aria === 'Ad') return true;
              } else if (aria === labels[i] || aria.indexOf(labels[i] + ' ') === 0 ||
                         aria.indexOf(labels[i] + '·') === 0) {
                return true;
              }
            }
            var t = (el.textContent || '').replace(/\\s+/g,' ').trim();
            if (t.length > 40) return false;
            for (var j=0;j<labels.length;j++) {
              if (labels[j] === 'Ad') {
                if (t === 'Ad' && (!el.children || el.children.length <= 2)) return true;
              } else if (t === labels[j] || t.indexOf(labels[j] + ' ') === 0 ||
                         t.indexOf(labels[j] + '·') === 0 || t.indexOf(labels[j] + '.') === 0) {
                return true;
              }
            }
            return false;
          }
          var acted = 0;
          document.querySelectorAll('a,span,div,[aria-label]').forEach(function(el){
            if (acted >= 4) return;
            if (el.dataset && el.dataset.fbpipAd) return;
            if (!isAdLabel(el)) return;
            if (el.dataset) el.dataset.fbpipAd = '1';
            acted++;
            var card = safeCard(el);
            if (!card) { trackHide(el); return; }
            card.querySelectorAll('video').forEach(function(v){ try{v.pause();}catch(e){} });
            var cr = rectOf(card);
            var inReels = /\\/reels?\\//.test(location.pathname) || location.pathname.indexOf('/reel') === 0;
            if (inReels && isVisibleRect(cr) && cr.height >= window.innerHeight * 0.55) {
              var now = Date.now();
              if (!window.__fbpipSkipAt || now - window.__fbpipSkipAt > 1400) {
                window.__fbpipSkipAt = now;
                var sc = card.parentElement, done = false;
                while (sc && sc !== document.body) {
                  if (sc.scrollHeight > sc.clientHeight + 40) {
                    sc.scrollBy({top: window.innerHeight, behavior: 'smooth'});
                    done = true; break;
                  }
                  sc = sc.parentElement;
                }
                if (!done) window.scrollBy({top: window.innerHeight, behavior: 'smooth'});
              }
              setTimeout(function(){
                // Hide only once another reel is visible; if the
                // scroll did not move, leave it (no black page).
                if (otherVisibleContent(card)) trackHide(card);
              }, 800);
            } else if (isVisibleRect(cr) && cr.height > window.innerHeight * 0.6 &&
                       !otherVisibleContent(card)) {
              // Only visible content: hiding it would blank the
              // page. Leave it; watchdog is the second line.
              return;
            } else {
              trackHide(card);
            }
          });
        } catch(e) {}
      }
      var scanTimer = null;
      function scheduleScan(){
        if (scanTimer) return;
        scanTimer = setTimeout(function(){ scanTimer = null; scan(); }, 700);
      }
      scan();
      new MutationObserver(scheduleScan).observe(document.documentElement, {childList:true, subtree:true});
      setInterval(hideAds, 1500);
      setInterval(hideOpenApp, 350);
      setInterval(watchdog, 1500);
      setInterval(function(){ scheduleScan(); var v = largestVideo(true); if (v) post('state', v); }, 2000);
    })();
    """
}

extension FacebookWebModel: WKScriptMessageHandler {
    nonisolated func userContentController(_ userContentController: WKUserContentController,
                                           didReceive message: WKScriptMessage) {
        guard message.name == "fbpip",
              let body = message.body as? [String: Any] else { return }
        let action = WebVideoAction(
            kind: body["kind"] as? String ?? "",
            src: body["src"] as? String ?? "",
            page: body["page"] as? String ?? "",
            title: body["title"] as? String ?? "",
            time: (body["time"] as? NSNumber)?.doubleValue ?? 0,
            playing: (body["playing"] as? NSNumber)?.boolValue ?? false,
            duration: (body["duration"] as? NSNumber)?.doubleValue ?? 0,
            thumbnail: body["thumbnail"] as? String ?? "",
            author: body["author"] as? String ?? "",
            videoRect: CGRect(
                x: (body["vx"] as? NSNumber)?.doubleValue ?? 0,
                y: (body["vy"] as? NSNumber)?.doubleValue ?? 0,
                width: (body["vw"] as? NSNumber)?.doubleValue ?? 0,
                height: (body["vh"] as? NSNumber)?.doubleValue ?? 0))
        Task { @MainActor in
            if action.kind == "state" {
                self.lastWebSrc = action.src
                self.lastWebPage = action.page
                self.lastWebTitle = action.title
                self.lastWebTime = action.time
                self.lastWebPlaying = action.playing
                if action.playing { self.onWatchedReel?(action) }
            } else if action.kind == "pip" || action.kind == "download" {
                self.lastWebPlaying = false
                self.onVideoAction?(action)
            }
        }
    }
}

struct FacebookWebView: UIViewRepresentable {
    @ObservedObject var model: FacebookWebModel
    func makeCoordinator() -> Coordinator { Coordinator(model: model) }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.userContentController.add(model, name: "fbpip")
        config.userContentController.addUserScript(
            WKUserScript(source: FacebookWebModel.injectJS,
                         injectionTime: .atDocumentEnd, forMainFrameOnly: false))
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.customUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
        model.webView = webView
        webView.load(URLRequest(url: URL(string: "https://www.facebook.com/")!))
        return webView
    }
    func updateUIView(_ uiView: WKWebView, context: Context) { model.webView = uiView }
    static func dismantleUIView(_ uiView: WKWebView, coordinator: Coordinator) {
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "fbpip")
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let model: FacebookWebModel
        init(model: FacebookWebModel) { self.model = model }
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let url = navigationAction.request.url, HostFilter.isBlocked(url),
               !(url.host?.lowercased().hasSuffix("facebook.com") ?? false) {
                decisionHandler(.cancel); return
            }
            decisionHandler(.allow)
        }
        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            Task { @MainActor in model.refreshState() }
        }
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            Task { @MainActor in model.refreshState() }
        }
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            Task { @MainActor in model.refreshState() }
        }
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = navigationAction.request.url { webView.load(URLRequest(url: url)) }
            return nil
        }
    }
}
