# IPA v30 (3.9 / build 30) — client link game mới + tool v2.1.47 (Bui lệnh 19:36 ngày 2026-12-13)

## Đã sửa

- URL game mặc định đổi sang `https://tutienpixel.online/?choi`
  (`AccountWebView.gameURL`), như APK v60.
- Host kiểm proxy đổi theo: `tutienpixel.online`,
  `game.tutienpixel.online`, `ws.tutienpixel.online`.
- Mã Swift + pbxproj + workflow rà sạch `tutien2d` (grep = 0).
  Ngoại lệ: `tool-fallback.user.js` (tool v2.1.47 nguyên vẹn) còn
  5 chuỗi `tutien2d` trong @match/comment, không phải URL tải game.
- Nhúng tool mới nhất **v2.1.47** (bản fallback cũ v2.1.0).
- Giữ nguyên tính năng v29: proxy kiểm HTTPS thật + danh sách đen
  proxy lỗi 24 giờ, mã khóa, tự đăng nhập lại, 32 nút Tool gồm
  Phong Địa/Thảo Dược, Hẹn giờ.
- **MARKETING_VERSION 3.9 / CURRENT_PROJECT_VERSION 30**; workflow
  tag release `ios-v30-<run>`.

## Kiểm thử

- `test-v30-flow.mjs`: **14 PASS / 0 FAIL**.
- Hồi quy `test-v29-flow.mjs`: 27 PASS / 6 FAIL — các FAIL đều là
  khẳng định host/phiên bản/tag cũ đã bị v30 thay có chủ đích.

## Bản dựng

- Run 84 **success** (commit `2d6152b`); IPA 1.049.426 byte,
  md5 `442b13902394b309a6270bdc406ef7c8`:
  https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v30-84/TuTienPixel-unsigned.ipa
  (đã tải về kiểm: Info.plist 3.9/30, binary chứa
  `https://tutienpixel.online/?choi` +
  `https://game.tutienpixel.online/`, không còn `tutien2d` trong
  binary; tool-fallback chứa v2.1.47).
- **Chưa kiểm chứng iPhone thật** — chờ Bui cài thử: trang game nạp
  trên link mới, tool v2.1.47 chạy, proxy kiểm host mới đạt.
  Lưu ý host WebSocket `game.tutienpixel.online` chưa được chứng
  minh là máy chủ game thật (CSP trang game từng ghi
  `game.tutien2d.online`); nếu proxy/WebView lỗi kết nối thì kiểm
  điểm này trước.
