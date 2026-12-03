# IPA v26 (3.5 / build 26) — thêm chạy 1 màn hình (Bui lệnh 06:40 ngày 2026-12-04)

Bui báo các bản PC/Android/IPA không hỗ trợ chỉ chạy 1 màn hình →
thêm lựa chọn **1 ô** vào bộ chọn số ô (trước đây chỉ có 2/3/4/6).

## Đã sửa (`TuTienPixel/ViewController.swift`)

- Segmented control thêm mục **"1 ô"** đầu danh sách; `counts = [1, 2, 3, 4, 6]`.
- `layoutCells()`: `case 1: cols = 1` — 1 ô chiếm toàn màn hình lưới.
- Nới bề rộng segmented control 240 → 260 (5 mục), dòng trạng thái
  dịch theo.
- Đổi số ô vẫn lưu bền `ttpx.cellCount` + dựng lại ô như cũ; các đường
  Tool/hẹn giờ/mã khóa đi theo ô đang chọn nên dùng được với 1 ô.
- **MARKETING_VERSION 3.5 / CURRENT_PROJECT_VERSION 26**; workflow tag
  release `ios-v26-<run>`.
- Tool dự phòng nhúng giữ **2.1.0** (app tự cập nhật tool khi mở).

## Kiểm thử

- `test-v26-flow.mjs`: **16 PASS / 0 FAIL**.
- Hồi quy `test-v24-flow.mjs`: 93 PASS / 3 FAIL — 3 FAIL đều là khẳng
  định phiên bản cũ (3.3/24/tag ios-v24) đã bị v26 thay có chủ đích.

## Bản dựng

- GitHub Actions run 36 (commit `d443674`) **success**; IPA 966.006 byte,
  md5 `b0ac2407f4a085745b88b690d06aded1`:
  https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v26-36/TuTienPixel-unsigned.ipa
  (tag release trỏ commit nhánh chính của repo do API mặc định — asset
  vẫn là bản dựng từ `d443674`: đã kiểm Info.plist 3.5/26 + mảng
  counts [1,2,3,4,6] trong binary).
- Drive: https://drive.google.com/file/d/1Xr92m7HyTB9JOynWa6J1nulVI3CoRbu2/view?usp=drivesdk
  (đã đối chiếu md5 trên Drive khớp bản trên đĩa).
- **Chưa kiểm chứng máy thật** — chờ Bui cài thử: chọn "1 ô" phải hiện
  1 khung toàn màn, nút Tool/hẹn giờ/mã khóa vẫn chạy.
