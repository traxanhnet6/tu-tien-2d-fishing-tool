# Tiến độ: nút tròn nổi cho app PC MultiView (v3) — 2026-11-29

Lệnh Bui 04:16–04:17 ngày 2026-11-29: app PC chia nhiều màn thu nhỏ thành nút tròn
nổi, tài khoản chạy nền trong nút tròn.

- [x] Rà cấu trúc app: main.js (BrowserWindow + WebContentsView từng acc), chưa có
      thanh công cụ/nút nào trong cửa sổ chính → cần thêm thanh trên cùng có nút
      "Thu nhỏ thành nút tròn" + cửa sổ nút tròn riêng.
- [x] Kiểm đĩa: 46G trống. Tool mới nhất ở cây client: v2.0.13 (bản nhúng trong app
      đang là v1.98.0 — sẽ nâng bản nhúng lên v2.0.13 khi đóng gói v3).
- [x] Viết toolbar.html + bubble.html + preload + sửa main.js
      (backgroundThrottling:false + cờ disable-background-timer-throttling /
      disable-renderer-backgrounding để acc chạy nền khi cửa sổ ẩn).
- [x] Bổ sung 9 tính năng nút tròn (lệnh 04:19): menu nhanh, trạng thái từng acc,
      nút đỏ khi acc gục/kẹt, tổng Linh Thạch phiên, bấm giữ dừng/mở tất cả,
      tự ẩn sát cạnh màn hình, tác vụ nhanh, giờ sự kiện sắp tới, nhớ vị trí.
      Mục 10 (system tray) không áp.
- [x] node --check đạt (main.js, 2 preload) + chạy thử xvfb (--test, không đăng
      nhập game): cách ly partition ĐẠT, proxy riêng ĐẠT, nút Tool hiện ĐẠT,
      nút tròn hiện + always-on-top + cửa sổ chính ẩn ĐẠT, timer chạy nền
      2→9 trong 1,5s ĐẠT, trạng thái 4 acc + 3 sự kiện ĐẠT, menu 252×380
      phình/đóng về 64×64 ĐẠT, ẩn cạnh/hiện lại ĐẠT, mở lại lưới ĐẠT —
      test-result.json. Tool đang dùng v2.0.13 (bản nhúng đã nâng từ v1.98.0).
- [x] Đóng gói .exe v3 + md5: `dist/TuTienPixel-MultiView-2026-11-29-v3.exe`
      110.461.022 byte, md5 `fedc1e87df5d452000608ed9ea912e5e`; asar chứa đủ
      main.js/toolbar/bubble/tool.user.js (v2.0.13). Log: build-exe-v3.log.
- [x] Tải Drive + đối chiếu md5: https://drive.google.com/file/d/1M0qVEugYffjWa3aAZCUJjX4U4p3GvlMx/view?usp=drivesdk
      (md5Checksum trên Drive khớp md5 trên đĩa). Log: drive-upload-v3.log.
- [x] FIX-desktop-v3.md + báo cáo.

## Kết quả
- Bản v3 đã lên Drive, chờ Bui chạy thử trên Windows thật (chưa kiểm chứng
  đăng nhập/chạy chế độ thật — máy này không đăng nhập game được).
