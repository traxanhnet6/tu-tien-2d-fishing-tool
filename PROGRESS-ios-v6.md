# PROGRESS iOS v6 — Proxy từng tài khoản + kiểm tra bản mới qua server

Lệnh Bui 12:53 ngày 2026-11-29: (1) bản iOS IPA tích hợp chọn proxy cho từng tài khoản (HTTP/SOCKS5 nhập tay, áp cho từng ô); (2) thêm phần cập nhật phần mềm qua server — app tự kiểm tra bản mới trên server, có bản mới thì báo/tải bản mới.

## Đã rà
- Cây ~/workspace/tutienpixel-ios/ ở v5 (MARKETING_VERSION 1.4, build 5, deployment target iOS 17.0).
- Mỗi ô là AccountWebView với WKWebsiteDataStore riêng theo UUID bền → gắn proxy theo từng ô bằng `WKWebsiteDataStore.proxyConfigurations` (API iOS 17+, Network framework `ProxyConfiguration`): HTTP CONNECT (`httpCONNECTProxy`, `tlsOptions: nil`), HTTPS CONNECT (`tlsOptions: NWProtocolTLS.Options()`), SOCKS5 (`socksv5Proxy`), xác thực bằng `applyCredential(username:password:)`. Phải đặt proxy TRƯỚC khi webview tải trang; đổi proxy → dựng lại ô.
- Cầu GM fetch đang dùng URLSession.shared → đổi sang URLSession riêng từng ô với `connectionProxyDictionary` + delegate cấp mật khẩu proxy khi bị thách thức, để tool (key.txt...) cũng đi qua proxy của ô.
- Mật khẩu proxy lưu Keychain (không lưu UserDefaults).
- Kiểm tra bản mới: app đọc `ios-app.json` trên server tool (raw.githubusercontent, cùng host với tool), so build; có bản mới → thông báo + nút mở link tải. Giới hạn iOS: app sideload không tự cài IPA được, Bui vẫn cài bằng ESign/AltStore như cũ — app chỉ báo + mở link tải.
- Tool dự phòng hiện 2.0.18 → cập nhật lên bản tool mới nhất trên đĩa lúc dựng.

## Việc còn lại
- [ ] Viết ProxySettings.swift (model + lưu + Keychain + tạo ProxyConfiguration/URLSession)
- [ ] Viết ProxySettingsViewController.swift (màn hình chọn proxy từng ô + nút Thử)
- [ ] Viết AppUpdateManager.swift (kiểm tra bản mới qua server)
- [ ] Sửa AccountWebView.swift: áp proxy vào data store + session riêng cho fetch bridge
- [ ] Sửa ViewController.swift: nút Proxy + kiểm tra bản mới khi mở app
- [ ] Thêm tệp mới vào project.pbxproj; nâng version 1.5 (6); tag workflow ios-v6
- [ ] Cập nhật tool-fallback.user.js
- [ ] Push nhánh tutienpixel-ios → GitHub Actions dựng IPA → tải artifact → kiểm cấu trúc
- [ ] Tải Drive + ghi ios-app.json lên server tool
- [ ] Viết FIX-ios-v6.md
