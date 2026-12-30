# PC v18 (1.18.0) — thêm chạy 1 màn hình (Bui lệnh 06:40 ngày 2026-12-04)

Bui báo các bản PC/Android/IPA không hỗ trợ chỉ chạy 1 màn hình. PC
trước đây chưa có bộ chọn số ô (số khung lấy từ `config.json`
accounts) → thêm bộ chọn **1/2/3/4/6** trên thanh công cụ như IPA.

## Đã sửa

- `toolbar.html`: bộ chọn số khung hiển thị ở hàng 0 (nút "N ô", nút
  đang chọn tô vàng) — chỉ hiện số không quá số tài khoản trong config.
- `toolbar-preload.js`: cầu `visibleCountGet` / `visibleCountSet`.
- `main.js`:
  - IPC `visible-count-get` (trả số đang hiện + tổng + options) và
    `visible-count-set` (chỉ nhận 1/2/3/4/6, không quá số khung; lưu
    bền `appCfg.visibleCount` vào config userData; khung đang chọn
    vượt số hiển thị thì về khung 0).
  - `layoutViews()` chỉ xếp số khung đang chọn; khung ngoài số chọn
    đặt bounds 0 (ẩn) **vẫn chạy nền đầy đủ**. Cột theo số khung:
    1→1 (toàn màn), 2→2, 3→3, 6→3, còn lại theo `config.cols`.
  - `createViews()` đọc `cfg.visibleCount` hợp lệ mới áp, không thì
    hiện mọi khung như cũ.
  - Dòng trạng thái hiện "shown/total ô" khi ẩn bớt khung.
- **version 1.18.0**, artifact `TuTienPixel-MultiView-2026-12-04-v18.exe`.
- Tool nhúng giữ **2.1.0** (app tự cập nhật tool khi mở).

## Kiểm thử

- `test-v18-flow.mjs`: **19 PASS / 0 FAIL**; `node --check` main.js +
  toolbar-preload.js đạt.

## Bản dựng

- `dist/TuTienPixel-MultiView-2026-12-04-v18.exe` (110.806.322 byte),
  md5 `7eef97e338275344aae41181ee1a52f6` (đã kiểm asar trong bản dựng
  có IPC `visible-count-set` + version 1.18.0; lượt dựng đầu bị OOM
  giết ở bước đóng gói, dựng lại với `--max-old-space-size=1536` đạt).
- Drive: https://drive.google.com/file/d/12Jk8qQqVrzh-q9jnY9EaoS73K1pGcJ7i/view?usp=drivesdk
  (đã đối chiếu md5 trên Drive khớp bản trên đĩa).
- `pc-app-version.json` trên host đã nâng 1.18.0 (commit `e052443`,
  kiểm chứng live) — app cũ bấm "Bản mới" sẽ thấy v18.
- **Chưa kiểm chứng máy thật** — chờ Bui chạy thử: chọn "1 ô" phải
  hiện 1 khung toàn màn, các khung ẩn vẫn chạy nền (tool vẫn làm việc).
