# IPA v27 (3.6 / build 27) — sửa màn hình client không load trang (Bui báo 18:43, duyệt dựng 18:51 ngày 2026-12-08)

Nguyên nhân gốc: game đổi domain — `tutienpixel.online` chuyển hướng
thẳng sang `tutien2d.com/?choi` (bundle mới `game.e27dbbce0500.js`).
IPA v26 nạp cứng địa chỉ cũ nên mỗi ô qua nhịp chuyển hướng JS, phiên
đăng nhập/localStorage origin cũ không mang sang; tải lỗi chỉ thử lại
3 lần rồi ô đen vĩnh viễn, không hiện lỗi, không nút tải lại; watchdog
chỉ chạy khi trang đã tải xong.

## Đã sửa (`TuTienPixel/AccountWebView.swift`, `ProxyPool.swift`)

- `gameURL` nạp thẳng **https://tutien2d.com/?choi**; `ProxyPool.gameHost`
  đổi theo `tutien2d.com` để kiểm sống proxy đúng host game.
- Tải trang lỗi: hiện **lớp phủ lỗi trong ô** (nguyên nhân + nút
  **Tải lại**), tự thử lại giãn cách tăng dần 2/4/8/15/30 giây rồi lặp
  30 giây, không dừng ở 3 lần. Lỗi hủy điều hướng
  (`NSURLErrorCancelled`) không tính là lỗi tải trang.
- **Watchdog cứu trang chưa tải xong**: chưa tải xong quá 60 giây mà
  webview không còn tải, hoặc tải treo quá 120 giây, thì nạp lại trang
  game. Mọi đường tải trang qua `loadGame()` ghi mốc thời gian.
- `reload()` khi chưa có trang thì nạp thẳng trang game.
- Giữ nguyên: ô nhập mã khóa, proxy theo ô, tự cập nhật tool, quyền mạng.
- **MARKETING_VERSION 3.6 / CURRENT_PROJECT_VERSION 27**; workflow tag
  release `ios-v27-<run>`.

## Kiểm thử

- `test-v27-flow.mjs`: **23 PASS / 0 FAIL**.
- Hồi quy `test-v26-flow.mjs`: 13 PASS / 3 FAIL — 3 FAIL đều là khẳng
  định phiên bản cũ (3.5/26/tag ios-v26) đã bị v27 thay có chủ đích.

## Bản dựng

- GitHub Actions run 78 (commit `f344b60`) **success**; IPA 969.310 byte,
  md5 `040b8e3fdf85d2dc86c7da2d56481ee6`:
  https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v27-78/TuTienPixel-unsigned.ipa
  (đã tải về kiểm: Info.plist 3.6/27, binary chứa `tutien2d.com/?choi`,
  không còn `tutienpixel.online/?choi`).
- Drive: **không up được — Drive báo đầy hạn mức lưu trữ**
  (`storageQuotaExceeded`, kiểm 18:56 ngày 2026-12-08). Dùng link GitHub
  ở trên.
- **Chưa kiểm chứng máy thật** — chờ Bui cài thử. Đổi domain nên có thể
  phải đăng nhập lại trong app.
