# FIX-ios-v1 — App iOS Tu Tiên Pixel (IPA chưa ký)

**Ngày:** 2026-11-29 · **Lệnh:** Bui duyệt 09:43 ngày 2026-11-29 làm bản iOS cài bằng AltStore/Sideloadly.

## Bản dựng
- `TuTienPixel-2026-11-29-v1-unsigned.ipa` — 497.315 byte, md5 `5b1fa9bb456217ce45e03d3786e5a3ec`
- Drive: https://drive.google.com/file/d/1QNFTjGioCQrN3MPBGY6LRuWfFbRW0-78/view?usp=drivesdk (md5Checksum khớp)
- GitHub Release: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/tag/ios-v1-5
- Mã nguồn: nhánh `tutienpixel-ios` của repo `traxanhnet6/tu-tien-2d-fishing-tool` (không tạo được repo riêng — GitHub App 403 như đã biết), cây cục bộ `~/workspace/tutienpixel-ios/`.
- Dựng bằng GitHub Actions `macos-latest` (nhãn `macos-14` bị hủy ngay không cấp runner 3 lần; `macos-latest` chạy được). IPA **chưa ký** (unsigned) — AltStore/Sideloadly tự ký bằng Apple ID của Bui khi cài.

## Tính năng v1
- Chia màn 2/3/4/6 ô WKWebView; mỗi ô một `WKWebsiteDataStore` riêng (UUID bền theo ô) → mỗi ô một tài khoản, giữ đăng nhập qua các lần mở app. Cần iOS 17+.
- Nhúng tool Tu Tiên Pixel: bản dự phòng v2.0.15 trong app + tự cập nhật mỗi 60s từ server tool (version.txt + tool.user.js); có bản mới là dựng lại các ô. Nút "Cập nhật tool" kiểm ngay.
- Giao diện máy tính: ép viewport width=1280, initial-scale = bề rộng ô ÷ 1280 (tính lại khi đổi cỡ ô).
- Cầu GM_xmlhttpRequest qua native (URLSession) để tool tải mã khóa qua CSP trang game; GM_getValue/setValue qua localStorage.
- Thu nhỏ lưới trong app: nút tròn hiện số acc, webview vẫn sống trong app.
- Đăng nhập do Bui tự gõ trong từng ô (không nhận mật khẩu qua chat).

## Giới hạn nói rõ
- **iOS không có cửa sổ nổi đè app khác** — nút tròn chỉ trong app.
- **App vào nền là iOS treo webview** — không chạy nền thật khi thoát app/khóa màn hình (khác Android). Thu nhỏ lưới trong app thì vẫn chạy khi app ở tiền cảnh.
- Chưa có proxy riêng từng ô (v1 bỏ).
- IPA chưa ký: cài bằng AltStore/Sideloadly bằng Apple ID của Bui; tài khoản Apple miễn phí hết hạn 7 ngày phải cài lại (AltStore tự làm mới khi cùng Wi-Fi với máy tính có AltServer).
- Chưa kiểm chứng trên iPhone thật — chờ Bui cài thử.

## Cách Bui cài
1. Tải IPA từ Drive về máy tính.
2. Cài AltServer trên máy tính (Windows/Mac) + AltStore lên iPhone (theo hướng dẫn altstore.io), hoặc dùng Sideloadly.
3. Trong AltStore → My Apps → + → chọn file IPA → nhập Apple ID để ký → cài.
4. Mở app: chọn số ô (2/3/4/6), đăng nhập từng ô, tool tự chạy như bản web.
