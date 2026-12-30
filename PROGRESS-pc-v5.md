# PROGRESS PC v5 — Khắc phục ngốn CPU (lệnh Bui 12:25 ngày 2026-11-29)

## Nguyên nhân ngốn CPU ở v4 (đọc từ main.js)
1. `app.disableHardwareAcceleration()` — mọi khung game canvas vẽ bằng CPU (phần mềm), không dùng GPU.
2. `backgroundThrottling: false` + cờ `disable-background-timer-throttling` + `disable-renderer-backgrounding`
   — MỌI khung chạy đủ ~60fps requestAnimationFrame liên tục, kể cả khi cửa sổ ẩn sau nút tròn
   hay khung không được chọn. 4–6 khung × 60fps vẽ canvas = CPU luôn cao.
3. Không có cơ chế bóp nhịp vẽ như APK (v15/v22: ô chưa chọn ~10fps) / iOS (v4: ô chưa chọn ~5fps).

## Kế hoạch v5
- Tiêm shim bóp requestAnimationFrame vào từng khung game (preload chạy trước mã game +
  tiêm lại ở dom-ready): khung đang chọn chạy đủ tốc độ; khung chưa chọn ~10fps (100ms);
  khi ẩn vào nút tròn / thu nhỏ cửa sổ: mọi khung ~5fps (200ms). Timer của tool giữ nguyên
  (backgroundThrottling vẫn tắt) → acc vẫn chạy nền, chỉ giảm nhịp vẽ.
- Bật tăng tốc phần cứng (GPU) trên Windows thật; chế độ --test trên máy này vẫn tắt như cũ.
  Tắt được bằng `hardwareAcceleration: false` trong config.json nếu máy nào bị đen màn hình.
- Cờ config mới: `cpuSaver` (mặc định bật), `rafThrottleGridMs` (100), `rafThrottleHiddenMs` (200).
- Nâng tool nhúng kèm app lên v2.0.24 (bản mới nhất trên server tool).
- Version 1.4.0, artifact `TuTienPixel-MultiView-2026-11-29-v5.exe`.

## Tiến độ
- [x] Đọc main.js v4 + xác định nguyên nhân
- [x] Sửa main.js + thêm raf-shim-preload.js + config + package.json
- [x] node --check (main.js + raf-shim-preload.js + tool-updater.js đạt; tool nhúng nâng v2.0.24)
- [x] electron --test (xvfb) — thêm kiểm shim bóp rAF: shim có mặt; 200ms → 6 khung/1,1s vs đủ tốc độ 56 khung; ẩn nền 200ms / khung chọn 0ms / khung khác 100ms; timer nền vẫn chạy 2→9; mọi kiểm v3/v4 vẫn đạt
- [x] Dựng .exe v5 + đối chiếu md5/kích thước (110.622.581 byte, md5 `a57699b6…`; asar chứa raf-shim-preload.js + tool v2.0.24, version 1.4.0)
- [x] Tải Drive + ghi FIX-pc-v5.md (link https://drive.google.com/file/d/1bec3BpeoGlZTJ1MiB_ul5zjAO9IJ0P3Q/view?usp=drivesdk, md5Checksum khớp đĩa)

## Xong — chờ Bui chạy thử trên Windows thật (chưa kiểm chứng Windows thật)
