# FIX iOS v14 — bỏ bóp khung hình (2026-11-30)

**Báo cáo của Bui 08:16 ngày 2026-11-30:** "Ipa khung hình quá thấp không di chuyển nhân vật được".
**Lệnh gộp 08:17:** để khung hình như ban đầu — bỏ bóp khung hình, chạy tốc độ gốc như trước khi thêm bóp.

## Nguyên nhân

Vòng game chạy bằng `requestAnimationFrame` (gameLoop gọi update() qua rAF), nên bóp rAF là bóp toàn bộ vòng game gồm cả xử lý di chuyển/nhập chạm. App v13 bóp theo 3 mức qua shim `powerShimJS` (`window.__ttpxRafMs`):

- Ô chưa chọn: 200ms (~5fps) — nhân vật giật từng bước, chạm lái khó.
- Lưới thu nhỏ: mọi ô 1000ms (~1fps), kể cả ô đang chọn (nhánh `gridMinimized` đứng trước nhánh ô đang chọn trong `applyPowerModes`).
- "Pin mạnh" bật: ô chưa chọn 1000ms (~1fps).

Ô đang chơi chỉ chạy đầy đủ khi đúng là ô "đang chọn" (chạm chọn ô) — chơi ở ô chưa chọn hoặc khi lưới thu nhỏ là bị bóp xuống 5fps/1fps nên không di chuyển được.

## Đã sửa (v14, version 2.3 / build 14)

- `ViewController.applyPowerModes()`: mọi ô `rafMs: 0` (tốc độ gốc theo vsync) — bỏ nhánh lưới thu nhỏ 1000ms và ô chưa chọn 200/1000ms. Chỉ ô người dùng tự đóng băng (tính năng 9, bật/tắt tay) mới dừng vẽ (`-1`).
- `rebuildCells()`: `initialRafMs: 0` cho mọi ô (trước: ô chưa chọn nhúng sẵn 200ms vào shim từ khung hình đầu).
- Bỏ hẳn nút "Pin mạnh" + cờ `strongSave` (chức năng duy nhất của nút là bóp khung hình).
- `AccountWebView`: mặc định `initialRafMs = 0`. Shim rAF giữ lại (nhịp luôn 0) vì còn đếm `__ttpxFrameCount` cho watchdog đứng hình + cơ chế đóng băng ô; ở nhịp 0 shim gọi thẳng rAF gốc nên tốc độ như không có shim.
- Workflow: tag release `ios-v14-<run>`.

## Kiểm chứng

- Grep toàn cây: không còn nơi nào đặt nhịp 200/1000ms; `pinButton`/`strongSave` đã gỡ sạch.
- IPA dựng qua GitHub Actions (run ghi ở PROGRESS), đối chiếu Info.plist 2.3 (14) + md5 trước khi up Drive.
- **Đã dựng, chờ iPhone thật của Bui** — chưa kiểm chứng chạy thật (đăng nhập game treo từ mạng máy này).
