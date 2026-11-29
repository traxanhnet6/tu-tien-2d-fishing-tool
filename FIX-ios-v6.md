# FIX iOS v6 — Proxy từng tài khoản + kiểm tra bản mới qua server

Lệnh Bui 12:53 ngày 2026-11-29: (1) bản iOS IPA tích hợp chọn proxy cho từng tài khoản; (2) thêm phần cập nhật phần mềm qua server — app tự kiểm tra bản mới, có bản mới thì báo/tải bản mới.

## Bản dựng

- `TuTienPixel-2026-11-29-v6-unsigned.ipa` 598.263 byte, md5 `a7ab8a391ec5e361919310c95d743cce`
- Drive: https://drive.google.com/file/d/18A5yfnU9h7pA2dmG1YD3eMG8G2gBGiLk/view?usp=drivesdk (md5Checksum Drive khớp đĩa)
- Version 1.5 (6); tool dự phòng nâng lên v2.0.28
- Dựng qua GitHub Actions run 11 (nhánh tutienpixel-ios, commit `6605970`), cổng ESign trong workflow đạt; kiểm lại trên đĩa: đủ khóa Info.plist, binary arm64, mã mới có trong binary
- **Chưa kiểm chứng iPhone thật — chờ Bui cài thử** (nhập ESign ký như các bản trước)

## Proxy từng ô (mới)

- Nút **Proxy** trên thanh trên mở màn hình cài đặt: 6 ô, mỗi ô bật/tắt riêng, chọn loại **HTTP / HTTPS / SOCKS5**, nhập tay host + cổng + tên đăng nhập + mật khẩu.
- Cơ chế: mỗi ô vốn có `WKWebsiteDataStore` riêng (giữ đăng nhập từng acc) — v6 gắn `proxyConfigurations` (API iOS 17+, `ProxyConfiguration`) vào đúng store của ô đó, đặt **trước khi webview tải trang**. `allowFailover = false`: proxy chết thì ô lỗi thẳng, không rò kết nối trực tiếp (giữ IP riêng từng acc). Xác thực proxy bằng `applyCredential`.
- Cầu GM fetch (tool tải key.txt...) đổi từ `URLSession.shared` sang session riêng của ô đi cùng proxy → tool và game ra cùng một IP.
- Mật khẩu proxy lưu **Keychain** (không lưu UserDefaults); phần còn lại lưu UserDefaults theo ô.
- Nút **Thử proxy** từng ô: hỏi IP qua chính proxy đó (api.ipify.org) hiện kết quả ngay trong thẻ.
- Bấm **Lưu**: ô nào đổi proxy sẽ dựng lại webview để áp proxy mới (đăng nhập giữ nguyên theo data store). Dòng trạng thái hiện các ô đang bật proxy.

## Kiểm tra bản mới qua server (mới)

- App đọc `ios-app.json` trên server tool (cùng host raw.githubusercontent với tool): `{"version":"1.5","build":6,"url":"<link Drive>","notes":"..."}` — đã ghi bản v6 lên server (commit `6b44f64` nhánh tutienpixel-host).
- Kiểm khi mở app + khi quay về tiền cảnh (throttle 6 giờ trong phiên); server build > build hiện tại thì hiện thông báo "Có bản mới" + nút **Tải bản mới** mở link tải. Mỗi build chỉ báo 1 lần. Trong màn hình Proxy có nút **Kiểm tra bản mới của app** bấm tay.
- **Giới hạn iOS**: app cài ngoài App Store không tự cài IPA được — app chỉ báo + mở link tải, Bui vẫn tải về cài bằng ESign/AltStore như cũ. Bản sau chỉ cần sửa `ios-app.json` trên server (tăng build + link mới) là app cũ tự báo.

## Cách Bui kiểm lại

1. Cài v6 (ESign ký) → thanh trên có nút **Proxy**, dòng trạng thái "Tool v2.0.28".
2. Bấm Proxy → bật proxy cho Ô 1, nhập host/cổng (kèm user/pass nếu có) → bấm **Thử proxy** thấy "IP qua proxy: ..." đúng IP proxy → **Lưu** → Ô 1 tải lại, dòng trạng thái hiện "Proxy: ô1". Ô khác không đổi.
3. Trong game kiểm IP của ô 1 (hoặc xem log tool) — phải là IP proxy; tắt proxy + Lưu → ô về IP thường.
4. Mở lại app: không báo bản mới (đang là bản mới nhất). Trong màn hình Proxy bấm **Kiểm tra bản mới của app** → báo "Đã là bản mới nhất".

## Điểm yếu / giới hạn

- Chưa chạy trên iPhone thật: proxy thật (đặc biệt SOCKS5 có xác thực, HTTPS proxy) cần Bui thử với proxy của anh; sai loại proxy thì ô sẽ không tải được trang (do tắt failover) — tắt proxy trong cài đặt là về như cũ.
- WebKit còn vài đường phụ có thể rò DNS/IP ngoài proxy ở iOS mới (DNS prefetch, WebAuthn, WebTransport theo nghiên cứu 2026) — game không dùng các tính năng đó, nhưng không hứa kín tuyệt đối.
- Kiểm tra bản mới chỉ báo + mở link, không tự cài (giới hạn iOS).
