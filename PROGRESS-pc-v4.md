# Tiến độ — PC .exe v4: thêm cập nhật tool ngay trong app (2026-11-29)

Lệnh Bui 10:17 ngày 2026-11-29: "Thêm chức năng cập nhập tools nay trên bản pc exe".
Cây: ~/workspace/tutienpixel-multiview/ (bản hiện tại v3, tool nhúng v2.0.13).
Server tool: https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/ (version.txt + tutienpixel-tool.user.js).

## Rà hiện trạng (10:17)
- v3 đã có tool-updater.js: kiểm version.txt + tải + kiểm chứng @version khi MỞ app,
  áp cho mọi khung trước khi tạo khung. CHƯA có: nút "Cập nhật tool" bấm tay,
  nhịp tự kiểm 60s trong phiên, áp bản mới cho khung đang chạy.
- Tool nhúng kèm app: v2.0.13 (md5 568468ad…).
- Server tool live: version.txt = 2.0.18 (curl kiểm 10:17). Bản v2.0.18 trên đĩa:
  ~/workspace/tutienpixel-client/tutienpixel-tool-v2.0.18.user.js (md5 12ae1510…).
- Đĩa: df còn 46G; vẫn probe fallocate trước khi đóng gói.

## Kế hoạch
- [x] Kiểm tool-updater.js còn hoạt động (test-updater-v4.js: 12 PASS — tải thật v2.0.18 từ server với bản nhúng giả 2.0.17)
- [x] Nâng tool nhúng kèm app lên v2.0.18 (md5 12ae1510… khớp bản gốc cây client)
- [x] main.js: nút cập nhật bấm tay (IPC update-tool-now, force-check) + nhịp tự kiểm 60s (startToolAutoCheck); có bản mới → áp cho mọi khung (initToolSource + tải lại khung game, phiên đăng nhập giữ nguyên theo partition) + báo phiên bản lên thanh công cụ (kênh tool-update) + tiêu đề cửa sổ
- [x] toolbar.html + toolbar-preload.js: nút "Cập nhật tool" + nút "Lối tắt Desktop" + dòng trạng thái
- [x] Bổ sung 10:18: icon riêng (icon.png/icon.ico — vòng vàng "TP", vẽ bằng PIL) gắn vào gói (win.icon + BrowserWindow icon); lối tắt Desktop: lần mở đầu tiên của bản đóng gói tự tạo "Tu Tiên Pixel.lnk" ngoài Desktop (shell.writeShortcutLink, chỉ Windows) + nút tạo lại trên thanh công cụ. Gói vẫn là portable (không phải bản cài) — cách ghim tay ghi trong FIX-pc-v4.md.
- [x] Kiểm: node --check đạt; test updater 12 PASS; electron --test (xvfb) — mọi kiểm đạt: nút Cập nhật tool có, kiểm tay latest 2.0.18, đường áp bản mới (khung tải lại + tool tiêm lại), nút tròn/cách ly/proxy như v3 (test-result.json)
- [x] Đóng gói .exe v4 tên mới (110.599.666 byte, md5 b65cf69f…), kiểm asar chứa tool v2.0.18 + mã mới + icon trong exe (8 mục tài nguyên icon ở cả 2 exe)
- [x] Tải Drive + đối chiếu md5 (https://drive.google.com/file/d/1LYO9T1gF3P2ATsNtLHaI02kA5ZnyWRGq/view?usp=drivesdk, md5Checksum khớp đĩa)
- [x] Ghi FIX-pc-v4.md

## Kết quả
- File .exe mới: `~/workspace/tutienpixel-multiview/dist/TuTienPixel-MultiView-2026-11-29-v4.exe` (portable Windows x64, nhấp đúp chạy)
- Link Drive: https://drive.google.com/file/d/1LYO9T1gF3P2ATsNtLHaI02kA5ZnyWRGq/view?usp=drivesdk
- Chưa kiểm chứng chạy trên Windows thật (đóng gói chéo từ Linux) — cần Bui chạy thử; file chưa ký số, SmartScreen sẽ cảnh báo "Run anyway".

Ghi chú: không đăng nhập game từ máy này (Supabase treo, không thử lại).
