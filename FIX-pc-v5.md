# FIX PC v5 — Khắc phục ngốn CPU bản PC (2026-11-29)

Lệnh Bui 12:25 ngày 2026-11-29: "Khắc phục lỗi ngốn cpu bản pc".

## Bản dựng

- Tệp: `dist/TuTienPixel-MultiView-2026-11-29-v5.exe` (portable Windows x64,
  nhấp đúp chạy, không cần cài; SmartScreen hiện thì "More info" → "Run anyway").
- Kích thước + md5: 110.622.581 byte, md5 `a57699b6a4b710413bd58589f12b53ca`
  (md5Checksum trên Drive khớp md5 trên đĩa).
- Link Drive: https://drive.google.com/file/d/1bec3BpeoGlZTJ1MiB_ul5zjAO9IJ0P3Q/view?usp=drivesdk
- Tool nhúng kèm app nâng từ v2.0.18 lên **v2.0.24** (md5 `15454de2…` khớp bản
  gốc ở cây client — dự phòng khi không tải được từ server; app vẫn tự cập nhật
  tool mỗi 60s như v4).

## Nguyên nhân ngốn CPU ở v4

1. `app.disableHardwareAcceleration()` — mọi khung game canvas vẽ bằng CPU
   (phần mềm), không dùng GPU.
2. `backgroundThrottling: false` + cờ chống bóp nền của Chromium — **mọi**
   khung chạy đủ ~60fps requestAnimationFrame liên tục, kể cả khi cửa sổ ẩn
   sau nút tròn hay khung không được chọn. 4–6 khung × 60fps vẽ canvas =
   CPU luôn cao.
3. Chưa có cơ chế bóp nhịp vẽ như APK (v15/v22) / iOS (v4).

## Đã sửa

- **Bật tăng tốc phần cứng (GPU)** trên máy thật: bỏ tắt GPU của v1–v4 (chỉ
  còn tắt ở chế độ kiểm thử trên máy ảo). Máy nào bị đen màn hình thì đặt
  `hardwareAcceleration: false` trong config.json ở thư mục dữ liệu của app.
- **Bóp nhịp vẽ từng khung** (shim requestAnimationFrame tiêm từ đầu tài liệu
  qua `raf-shim-preload.js`, main process điều khiển nhịp):
  - Lưới hiện: khung đang được bấm chọn chạy **đủ tốc độ**; các khung còn lại
    **~10fps** (100ms/khung).
  - Ẩn vào nút tròn hoặc thu nhỏ cửa sổ: **mọi khung ~5fps** (200ms/khung).
  - Chỉ bóp nhịp vẽ, **không bóp timer** (setTimeout/setInterval) — logic game
    + tool vẫn chạy nền như cũ, acc không bị đứng.
  - Chỉnh được trong config.json: `cpuSaver` (mặc định bật; đặt `false` là
    tắt hẳn bóp nhịp), `rafThrottleGridMs` (100), `rafThrottleHiddenMs` (200).

## Kiểm chứng (2026-11-29, xvfb trên máy này, không đăng nhập game)

- node --check đạt (main.js, raf-shim-preload.js, tool-updater.js).
- electron --test: mọi kiểm v3/v4 vẫn đạt (cách ly session, proxy riêng, nút
  tròn nổi, timer chạy nền 2→9 trong 1,5s, cập nhật tool) + kiểm mới v5:
  shim bóp vẽ có mặt trong khung; đặt nhịp 200ms đếm được **6 khung hình/1,1s**
  so với **56 khung hình** khi đủ tốc độ (bóp ~9 lần); ẩn nền mọi khung
  200ms, mở lại lưới khung chọn 0ms (đủ tốc độ) + khung khác 100ms — đúng
  thiết kế.
- Asar trong gói chứa raf-shim-preload.js + main.js mới + tool v2.0.24,
  version 1.4.0.
- **Chưa kiểm chứng trên Windows thật** (máy này không đăng nhập game được —
  Supabase treo): cần Bui chạy thử, nhất là mức CPU thật trong Task Manager
  và GPU có vẽ đúng không (đen màn hình thì báo lại để tắt GPU theo config).

## Cách Bui kiểm lại trên Windows thật

1. Tải bản v5 từ Drive, nhấp đúp chạy (SmartScreen: "More info" → "Run anyway").
2. Mở **Task Manager** (Ctrl+Shift+Esc) → xem tiến trình "TuTienPixel
   MultiView": CPU phải thấp hơn hẳn bản v4 khi chạy cùng số khung.
3. Để lưới hiện: khung đang bấm vào chạy mượt như cũ; các khung khác vẽ
   chậm hơn (~10fps) nhưng nhân vật/tool vẫn chạy bình thường.
4. Bấm **"Thu nhỏ thành nút tròn"**: CPU phải tụt mạnh nữa (mọi khung ~5fps);
   để 5–10 phút rồi mở lại lưới — các acc phải vẫn chạy (không đứng hình,
   tool vẫn làm việc).
5. Nếu màn hình đen/không vẽ: đóng app, mở config.json trong thư mục dữ
   liệu của app, đặt `"hardwareAcceleration": false`, mở lại app.
6. Muốn khung chưa chọn mượt hơn hoặc bóp mạnh hơn: sửa `rafThrottleGridMs`
   / `rafThrottleHiddenMs` trong config.json (số nhỏ = mượt hơn, tốn CPU hơn).

## Điểm yếu / chưa kiểm

- Chưa chạy trên Windows thật: mức giảm CPU thật + GPU vẽ đúng hay không chờ
  Bui kiểm (mục 2 + 5 ở trên).
- Khung chưa chọn vẽ ~10fps nên nhìn sẽ giật hơn v4 — đổi lại CPU giảm mạnh;
  muốn mượt hơn thì hạ `rafThrottleGridMs` (ví dụ 66 ≈ 15fps).
- Game chạy vòng lặp theo requestAnimationFrame nên ở nhịp bóp, chuyển động
  trong khung chưa chọn/ẩn nền chậm lại theo nhịp vẽ (giống APK/iOS đã dùng);
  timer của tool không bị bóp nên việc tool làm (farm, lịch trình…) vẫn chạy.
- Tệp .exe chưa ký số (như các bản trước) — SmartScreen cảnh báo lần đầu.
