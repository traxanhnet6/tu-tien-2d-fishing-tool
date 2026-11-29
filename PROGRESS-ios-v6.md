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
- [x] Viết ProxySettings.swift (model + lưu + Keychain + tạo ProxyConfiguration/URLSession)
- [x] Viết ProxySettingsViewController.swift (màn hình chọn proxy từng ô + nút Thử)
- [x] Viết AppUpdateManager.swift (kiểm tra bản mới qua server)
- [x] Sửa AccountWebView.swift: áp proxy vào data store + session riêng cho fetch bridge
- [x] Sửa ViewController.swift: nút Proxy + kiểm tra bản mới khi mở app
- [x] Thêm tệp mới vào project.pbxproj; nâng version 1.5 (6); tag workflow ios-v6
- [x] Cập nhật tool-fallback.user.js (2.0.28)
- [x] Push nhánh tutienpixel-ios (commit 6605970) → GitHub Actions run 11 dựng thành công → tải IPA → kiểm cấu trúc đạt
- [x] Tải Drive (598.263 byte, md5 a7ab8a391ec5e361919310c95d743cce khớp) + ghi ios-app.json lên server tool (commit 6b44f64)
- [x] Viết FIX-ios-v6.md

Xong v6 — chờ Bui cài thử trên iPhone thật.
