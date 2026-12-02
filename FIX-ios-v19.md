# FIX IPA v19 — Proxy 1 nút cho mọi ô + watchdog 5 phút + nhúng tool v2.0.86 (Bui lệnh 13:58 ngày 2026-12-02)

## Lệnh của Bui
Thêm tính năng tự động tìm proxy + 1 nút chuyển mạng theo proxy cho các acc trên PC/IPA/APK: tự tìm proxy miễn phí từ nguồn công khai + kiểm tra sống/chết (chỉ giữ proxy sống); 1 nút bấm là các acc tự động được gán proxy khác nhau (mỗi acc một proxy sống), có nút tắt để về mạng trực tiếp; proxy chết giữa chừng thì tự đổi sang proxy sống khác; ghi rõ proxy miễn phí không ổn định + rủi ro tài khoản khi đi qua proxy lạ, khuyến nghị danh sách proxy riêng (dán danh sách riêng, ưu tiên dùng trước proxy miễn phí). Đồng bộ tool mới nhất vào app khi đóng gói bản mới.

## Đã làm (IPA v19)
1. **Màn hình Proxy thêm khối "Gán proxy cho mọi ô (1 nút)"**: ô dán danh sách proxy riêng (mỗi dòng một proxy, lưu bền UserDefaults) + nút "Lưu danh sách riêng" + nút "Gán proxy cho mọi ô" (tìm proxy sống KHÁC NHAU cho từng ô, điền + lưu + dựng lại các ô đổi proxy ngay) + nút "Tắt proxy mọi ô" (về mạng thường ngay) + cảnh báo rủi ro (proxy miễn phí không ổn định, rủi ro tài khoản khi đi qua proxy lạ, khuyến nghị danh sách riêng).
2. **ProxyPool.swift**: `parseCustomLine`/`parseCustomList`/`customCandidates` (hỗ trợ `scheme://user:pass@host:port` + tên miền), `testBatch` dùng chung, `findForSlot` ưu tiên danh sách riêng trước danh sách công khai, **`findForAllSlots()`** (riêng trước → công khai, khác nhau từng ô, nhanh nhất trước), `testConfig` kiểm sống cấu hình đã lưu. Handshake bổ sung xác thực: HTTP CONNECT có `Proxy-Authorization: Basic`, SOCKS5 có user/pass (RFC 1929) — proxy riêng có mật khẩu mới kiểm sống được. Kiểm sống vẫn là CONNECT tới cả tutienpixel.online:443 lẫn game.tutien2d.online:443.
3. **Watchdog 5 phút (ViewController)**: kiểm lại proxy các ô đang ở chế độ Tự động; chết (hoặc chưa có proxy dùng được) thì tự tìm proxy sống khác (danh sách riêng trước) + lưu + dựng lại ô đó. Cờ chống chạy chồng.
4. **Nhúng tool v2.0.86** (thay v2.0.67): `tool-fallback.user.js` = bản 2.0.86.
5. Nâng version MARKETING_VERSION 2.8 / CURRENT_PROJECT_VERSION 19; workflow tag release `ios-v19-`.

## Kiểm chứng
- test-v19-flow.mjs: **29 PASS / 0 FAIL** (kiểm tĩnh: phiên bản, tool nhúng, riêng-trước-công-khai, khác nhau từng ô, xác thực handshake, khối 1 nút + cảnh báo, watchdog, hồi quy).
- Biên dịch thật: GitHub Actions (macos-latest, xcodebuild unsigned) khi push nhánh `tutienpixel-ios` — xem mục Kết quả dựng bên dưới.
- **Chưa kiểm chứng máy thật — đã dựng, chờ Bui ký + cài thử.** Giới hạn đã chứng minh: máy ảo này bị chặn TCP tùy ý nên không health-check proxy thật từ đây được; không biên dịch Swift trên VM Linux được.

## Kết quả dựng
- GitHub Actions run `46830376593` (head `31a4e11`): **completed / success** — biên dịch Swift thật trên macos-latest OK.
- Release `ios-v19-26`: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v19-26/TuTienPixel-unsigned.ipa
- IPA đã tải về đối chiếu: `builds/TuTienPixel-2026-12-02-v19-unsigned.ipa` 925.712 byte, md5 `97ce6d264135a5a62858a0ecfaed6e16`; tool-fallback.user.js trong IPA = **2.0.86** (đọc trực tiếp từ tệp IPA).
- Drive + `ios-app.json` build 19: chờ bước bàn giao của parent.

## Cách Bui kiểm lại trên máy thật
1. Ký + cài IPA v19 (đè bản cũ, giữ dữ liệu ô).
2. Mở màn hình Proxy: dán danh sách proxy riêng vào ô danh sách riêng → Lưu danh sách riêng.
3. Bấm "Gán proxy cho mọi ô" → mỗi ô một proxy sống khác nhau (riêng trước, thiếu mới miễn phí), các ô dựng lại chuyển mạng ngay.
4. Proxy chết giữa chừng: watchdog 5 phút tự đổi proxy khác cho ô đó.
5. Bấm "Tắt proxy mọi ô" → mọi ô về mạng thường ngay.
