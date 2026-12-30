# Sửa kho tài khoản + tự đăng nhập cho PC/Linux — MultiView v19 (2026-12-04)

Bui báo 15:06 ngày 2026-12-04: "App vẫn không hoạt động" + đính chính: kho đăng nhập có nhưng không áp dụng được cho PC — sửa ngay.

## Gốc lỗi (đọc mã thật)
1. **Bản PC/Linux chưa từng có kho tài khoản + tự đăng nhập.** Cây MultiView (dùng chung PC + Linux) không có mã nào lưu mật khẩu/đăng nhập tự động: `config.json` chỉ lưu tên hiển thị + proxy từng khung; nút "Đăng nhập" trên thanh công cụ để "không áp dụng" (toolbar.html). Kho tài khoản + AutoLoginJs chỉ có ở bản điện thoại (APK `AccountStore.kt` + `AutoLoginJs.kt`, IPA tương tự). Vì vậy mở app là kẹt ở màn hình đăng nhập từng khung (đúng nhật ký RUN-LINUX-3ACC-2026-12-04.md).
2. **Máy Linux không có kho khoá hệ thống thì Electron safeStorage báo "unavailable"** (kiểm thật trên máy dựng 2026-12-04: `backend: unavailable`, lưu mật khẩu thất bại). Nếu chỉ dùng safeStorage thuần, máy Linux thiếu libsecret/kwallet vẫn không lưu được mật khẩu.
3. **Thứ tự kiểm tra HUD ngược bản APK**: bản đầu kiểm `#hud-pos` trước biểu mẫu đăng nhập — HUD đã có chữ ngay cả khi còn ở màn hình đăng nhập nên báo "đã vào game" oan, không điền form. Đã sửa đúng thứ tự APK: thấy biểu mẫu (`#auth-gate` hiện) thì đăng nhập trước.

## Đã sửa (v19, app 1.19.0)
- `account-store.js` (mới): kho tài khoản từng khung, mã hoá bằng Electron safeStorage (Windows DPAPI / Linux libsecret-kwallet); máy không có kho khoá thì lùi về AES-256-GCM khoá riêng của máy (`fallback-key.bin`, quyền 600). Lưu `accounts.enc.json` trong userData — không lưu mật khẩu chữ rõ ở đâu (config.json giữ nguyên chỉ tên + proxy).
- `accounts.html` + `accounts-preload.js` (mới): cửa sổ "Tài khoản" — nhập đạo hiệu + mật khẩu từng khung, tích Tự đăng nhập, lưu/xoá; báo rõ lớp mã hoá đang dùng. Giao diện không đọc lại được mật khẩu đã lưu.
- `main.js`: tiêm tự đăng nhập khi trang game tải (dom-ready + did-finish-load) — điền `#auth-name`/`#auth-pass`, tích `#auth-terms`, bấm `#auth-submit`, tối đa 2 lần, thất bại thì nguội 10 phút; trạng thái ghi `window.__ttpxAutoLogin` + nhật ký `[TTPX-LOGIN]`. Lưu tài khoản xong mà khung đang ở trang game thì tự đăng nhập ngay. IPC `accounts-get/set/clear` + `open-accounts-window`.
- `toolbar.html` + `toolbar-preload.js`: nút "Đăng nhập: không áp dụng" → nút **Tài khoản** mở cửa sổ kho tài khoản.
- `package.json`: 1.19.0, tên tệp v19 (PC + Linux), thêm 3 tệp mới vào gói.

## Kiểm chứng (máy dựng, xvfb --test EXIT:0 — test-linux-v19c.log)
- Kho tài khoản: lưu + đọc lại khớp, backend `fallback-aes` (máy dựng không có keyring), tệp kho + config đều **không chứa mật khẩu chữ rõ**.
- Cửa sổ Tài khoản mở được, IPC đọc đúng 3 khung, khung 1 đã lưu, không lộ mật khẩu qua IPC.
- Tự đăng nhập chạy thật trên trang game thật: đã tiêm, điền đúng đạo hiệu thử, tích điều khoản, gửi đăng nhập 1 lần (máy chủ đang xử lý "Đang nhập đạo…"). Tài khoản thử không tồn tại nên không vào được game — bằng chứng điền + gửi thật, chưa phải đăng nhập thành công bằng tài khoản thật.
- Không hồi quy: tool tiêm OK (toolFabHien), cách ly partition, proxy riêng, tổ đội + hẹn giờ IPC đều đạt như v18.

## Sản phẩm
- Linux: `dist/TuTienPixel-MultiView-2026-12-04-v19-linux.AppImage` — 126.380.138 byte, md5 `b8db456a0f25a26e3cc3483f0edef52f` — Drive: https://drive.google.com/file/d/1LK5lJ5pbDU1D7GaplCGL_-sbiPrPIGyH/view?usp=drivesdk (md5 trên Drive khớp bản đĩa)
- PC: `dist/TuTienPixel-MultiView-2026-12-04-v19.exe` — 110.813.007 byte, md5 `904eeae9c84e45d03dfa04d1cae51614` — Drive: https://drive.google.com/file/d/1hnIDIzegPBlbC0dTk0iZJsNskjOAg38a/view?usp=drivesdk (md5 trên Drive khớp bản đĩa)
- Manifest tự cập nhật app (`pc-app-version.json`) đã nâng 1.19.0 (commit `8a0b070`, đã xác minh live qua GitHub raw) — app PC v18 đang chạy sẽ thấy bản mới qua nút "Bản mới".
- Dọn đĩa: đã xoá các bản exe cũ v2–v17 + win-unpacked/linux-unpacked cũ trong dist (dựng lại được từ nguồn); giữ v18 (exe + AppImage) làm bản lùi tới khi Bui kiểm v19 trên máy thật.

## Giới hạn chưa kiểm chứng máy thật
- Chưa đăng nhập thành công bằng tài khoản thật (agent không có mật khẩu của Bui) — Bui nhập 1 lần trong cửa sổ Tài khoản rồi mở lại app là kiểm được ngay.
- Chưa kiểm trên máy Linux của Bui: AppImage cần `chmod +x`, một số bản phân phối cần libfuse2; máy có gnome-keyring/kwallet thì dùng kho khoá thật (safeStorage), không có thì lớp dự phòng AES (cửa sổ Tài khoản có báo rõ).
- Bản PC v19 chưa chạy trên Windows thật (dựng trên máy này như các bản trước).
- Tự đăng nhập tối đa 2 lần/lượt tải trang, thất bại nguội 10 phút — số tạm, chưa có nhật ký thật trên máy Bui.
