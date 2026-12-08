# IPA v28 (3.7 / build 28) — thêm 2 nút Phong Địa khu đông + Farm Thảo Dược (Bui lệnh 21:57 ngày 2026-12-08)

Tool v2.1.42 đã có 2 chế độ farm mới (`phongdia` / `thaoduoc`) nhưng
menu Tool của app IPA chưa có nút gọi chúng. Bản này thêm 2 nút vào
app; không sửa tool, không đổi mã khóa.

## Đã thêm

- `TuTienPixel/ToolModeRadialMenu.swift`: 2 mục mới trong
  `ToolModes.all` (30 → **32 chế độ**), nằm ngay sau nút **Farm**,
  trước Dược Công (nhóm farm):
  - **Phong Địa** (nhãn tròn) / "Phong Địa khu đông" — mode
    `phongdia`, api `startPhongDiaCrowded`, nút bảng `#ttpx-phongdia`.
  - **Thảo Dược** (nhãn tròn) / "Farm Thảo Dược" — mode `thaoduoc`,
    api `startThaoDuocFarm`, nút bảng `#ttpx-thaoduoc`.
  Bấm nút tròn nổi **Tool** → chọn 1 trong 2 nút → áp cho tất cả các
  ô hoặc từng ô như mọi chế độ khác; cầu gửi lệnh ở
  `AccountWebView.swift` dùng chung (ưu tiên bấm nút bảng tool, kiểm
  khóa) nên không phải sửa. Bố cục menu tròn 3 vòng tự co theo 32 nút.
- `TuTienPixel/PartySettingsViewController.swift`: danh sách hẹn giờ
  (`henGioModes`) thêm `("phongdia", "Phong Địa khu đông")` và
  `("thaoduoc", "Farm Thảo Dược")` ngay sau Auto Farm, khớp danh sách
  hẹn giờ của tool — hẹn giờ được cho 2 chế độ mới như các chức năng
  khác.
- **MARKETING_VERSION 3.7 / CURRENT_PROJECT_VERSION 28**; workflow tag
  release `ios-v28-<run>`.
- Giữ nguyên: domain `tutien2d.com/?choi` (v27), ô nhập mã khóa,
  proxy theo ô, tự cập nhật tool. Nút **Gift Code** trong app vẫn giữ
  nguyên (ngoài phạm vi đợt này; tool đã xóa gift code ở v2.1.41 nên
  nút đó bấm sẽ không còn tác dụng phía tool — chờ lệnh riêng nếu muốn
  gỡ khỏi app).

## Kiểm thử

- `test-v28-flow.mjs`: **16 PASS / 0 FAIL** (2 nút đủ
  mode/api/btn/nhãn + đúng vị trí nhóm farm, đủ 32 mục, hẹn giờ có 2
  mode mới, version 3.7/28, tag ios-v28, giữ domain v27).
- Hồi quy `test-v27-flow.mjs`: 20 PASS / 3 FAIL — 3 FAIL đều là khẳng
  định phiên bản cũ (3.6/27/tag ios-v27) đã bị v28 thay có chủ đích.

## Bản dựng

- GitHub Actions run 79 (commit `7950b62`) **fail do hạ tầng GitHub**:
  runner macOS không nhận job sau nhiều lần thử ("The job was not
  acquired by Runner of type hosted", internal server error, cảnh báo
  thiếu năng lực runner macOS arm64) — không phải lỗi mã. Kích hoạt
  lại bằng commit rỗng `75a7a80` (không đổi mã).
- Run 80 **success**; IPA 969.450 byte,
  md5 `abb10339ed67e52b83b502433649019b`:
  https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v28-80/TuTienPixel-unsigned.ipa
  (đã tải về kiểm: Info.plist 3.7/28, binary arm64 chứa
  `startPhongDiaCrowded`, `startThaoDuocFarm`, `#ttpx-phongdia`,
  `#ttpx-thaoduoc`, nhãn "Phong Địa"/"Thảo Dược", vẫn nạp
  `tutien2d.com/?choi`).
- Drive: **không up được — Drive vẫn đầy hạn mức lưu trữ**
  (`storageQuotaExceeded`, thử lại tối 2026-12-08). Dùng link GitHub
  ở trên.
- **Chưa kiểm chứng iPhone thật** — chờ Bui cài thử, bấm 2 nút mới
  xem tool có vào đúng chế độ Phong Địa khu đông / Farm Thảo Dược
  không.
