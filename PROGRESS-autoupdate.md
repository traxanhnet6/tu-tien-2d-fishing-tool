# Tiến độ — Thêm cập nhật tool tự động vào app desktop MultiView + đóng gói lại .exe (2026-11-28)

Lệnh Bui 22:47 ngày 2026-11-28: "Bản exe cũng vậy" — bản .exe cũng thêm phần cập nhật tool tự nhúng vào.
Server tool: https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/ (version.txt + tutienpixel-tool.user.js). Mẫu tham chiếu: ToolUpdater.kt của APK.

- [x] Rà app hiện tại: main.js tiêm tĩnh tool v1.96.0 (tool.user.js, md5 91a10e46…), .exe cũ TuTienPixel-MultiView-2026-11-28.exe (md5 7c2048be…)
- [x] Rà ToolUpdater.kt (APK): kiểm version.txt (?t= chống đệm), so isNewer, tải script, kiểm length>=10000 + chứa __ttpxTool, ghi nguyên tử tool-downloaded.js + version, throttle 60s
- [x] Kiểm mạng từ máy này: curl + Node https đều tải được version.txt = 1.97.0 (HTTP 200); đĩa còn 46G trống
- [x] Cập nhật tool nhúng kèm app lên v1.97.0, rồi lên v1.98.0 khi server tool vừa đẩy bản mới (bản dự phòng khi không tải được) — md5 8369355a… khớp bản gốc trong tutienpixel-client
- [x] Viết tool-updater.js (kiểm version.txt khi mở app, tải + kiểm chứng @version khớp version.txt, ghi nguyên tử vào userData, chọn bản cao hơn giữa downloaded/bundled)
- [x] Gắn vào main.js: kiểm cập nhật TRƯỚC khi tạo khung/tải game → mọi khung dùng bản mới; lỗi mạng → dùng bản nhúng/đã tải; config autoUpdateTool (mặc định bật); tiêu đề cửa sổ hiện phiên bản tool
- [x] Kiểm: node --check đạt; test-updater.js 11 PASS/0 FAIL (tải thật 1.97.0 từ bản giả 1.96.0, ca @version lệch, ca lỗi mạng, throttle); electron --test (xvfb, ELECTRON_DISABLE_SANDBOX=1, không đăng nhập): toolUpdate=latest (1.97.0 → 1.98.0), cách ly partition ĐẠT, proxy riêng ĐẠT, nút Tool hiện ĐẠT — test-result.json
- [x] Đóng gói lại .exe tên mới `TuTienPixel-MultiView-2026-11-28-v2.exe` (không ghi đè bản cũ) 110.430.901 byte, md5 `f2948d7a691b4bbfcfbc4c97c20cee30`; asar chứa main.js/tool-updater.js/config.json/tool.user.js (tool v1.98.0 trong asar)
- [x] Tải lên Google Drive + báo link: https://drive.google.com/file/d/1dARdCIKtOB4BHWfH0EXtujnb4Cg0jJUH/view?usp=drivesdk (md5 trên Drive khớp md5 trên đĩa)

## Kết quả
- File .exe mới: `~/workspace/tutienpixel-multiview/dist/TuTienPixel-MultiView-2026-11-28-v2.exe` (portable Windows x64, nhấp đúp chạy)
- Link Drive: https://drive.google.com/file/d/1dARdCIKtOB4BHWfH0EXtujnb4Cg0jJUH/view?usp=drivesdk
- Chưa kiểm chứng chạy trên Windows thật (đóng gói chéo từ Linux) — cần Bui chạy thử; file chưa ký số, SmartScreen sẽ cảnh báo "Run anyway".

Ghi chú: không đăng nhập game từ máy này (Supabase treo, không thử lại).
