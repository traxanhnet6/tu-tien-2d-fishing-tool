# Tiến độ đóng gói .exe — Tu Tiên Pixel MultiView (2026-11-28)

- [x] Kiểm đĩa: df 47G trống, probe fallocate 1G OK
- [x] Rà main.js: TOOL_PATH trỏ thư mục anh em → phải đưa tool vào trong app
- [x] Chép tool vào app (tool.user.js, md5 khớp bản gốc 91a10e46…) + sửa đường dẫn tool/config (config đọc từ userData trước, chép bản mặc định sang userData lần đầu)
- [x] Cài electron-builder 26.18.0
- [x] Đóng gói .exe Windows (portable) — xong, EXIT=0, log build-exe.log
- [x] Kiểm tệp .exe + md5: `dist/TuTienPixel-MultiView-2026-11-28.exe` 110.423.457 byte, md5 `7c2048be92e62079e9795a729ea9ae38`, PE32 NSIS portable; asar chứa main.js/config.json/tool.user.js (tool v1.96.0, md5 khớp bản gốc)
- [x] Tải lên Google Drive + lấy link: https://drive.google.com/file/d/1FxNhr7XsRJmwYT-CrFqksnIpd55LVVM_/view?usp=drivesdk (md5 trên Drive khớp md5 trên đĩa)

## Kết quả
- File .exe portable Windows x64 (nhấp đúp chạy, không cần cài): `~/workspace/tutienpixel-multiview/dist/TuTienPixel-MultiView-2026-11-28.exe`
- Link Drive: https://drive.google.com/file/d/1FxNhr7XsRJmwYT-CrFqksnIpd55LVVM_/view?usp=drivesdk
- Đĩa sau đóng gói: còn ~47G trống (node_modules 377M, dist ~400M)

## Ghi chú
- Bui duyệt đóng gói .exe 22:25 ngày 2026-11-28 ("Có").
- Không đăng nhập game từ máy này (Supabase treo).
