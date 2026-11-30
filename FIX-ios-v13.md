# FIX-ios-v13 — Màn hình Tổ đội rùa

**Lệnh Bui 07:33 + 07:34 ngày 2026-11-30:** thêm phần tổ đội rùa — nhập tên các acc trong nhóm, tự mời nhau ở làng Khu 15, đủ đội qua Miếu Ông Trường Con farm; chọn được khu khác trong miếu; tạo điểm neo để đến mời nhau ở làng.

## Đã làm

- **Màn hình mới `TurtlePartySettingsViewController.swift`:** ô nhập danh sách tên nhân vật trong nhóm (mỗi tên một dòng, tối đa 5, lưu bền UserDefaults `ttpx.rua.names`); chọn vai từng ô 1–6 (Đội trưởng/Đội viên/Tự động, mặc định ô 1 đội trưởng, còn lại đội viên, lưu `ttpx.rua.role.<ô>`); chọn khu farm trong miếu bằng picker (Tự động vắng nhất / Khu 1–20, mặc định Khu 12, lưu `ttpx.rua.zone`); thanh đầu cố định Đóng/Bắt đầu, chạm ngoài ẩn bàn phím.
- **`AccountWebView.applyTurtleParty(...)`:** áp xuống tool từng ô qua cầu native — `ruaNamesSet` + `ruaRoleSet` + `ruaZoneSet` + `ruaRallySet('village')` (điểm neo cố định làng Khu 15 cạnh NPC Vạn Bảo Phường, tan_vien 12,22) rồi `startRua()`; tool chưa chạy thì thử lại tối đa 6 lần cách 2s.
- Nút "Tổ đội rùa" ở hàng nút 4 trên thanh trên; Bắt đầu áp cho mọi ô đang mở, mỗi ô đúng vai đã chọn.

## Bản dựng

- IPA: `TuTienPixel-2026-11-30-v13-unsigned.ipa` — 731.375 byte, md5 `ce780336edbd2de7fd916e2848cd8964`
- Version 2.2 (13) đối chiếu trong Info.plist; GitHub Actions run 19 (commit `6eac6cb`), release `ios-v13-19`
- Drive: https://drive.google.com/file/d/1VOIkbXHAIVSdVJ1CIDv1h41oNOc0RFpP/view?usp=drivesdk (md5Checksum Drive khớp đĩa)
- `ios-app.json` server tool đã lên build 13 (commit `9e64b4f`)

## Cách kiểm lại trên iPhone thật

Ký ESign cài đè → chạm nút "Tổ đội rùa" → nhập tên các nhân vật trong nhóm (mỗi tên một dòng) → chọn vai từng ô + khu farm trong miếu (mặc định Khu 12) → Bắt đầu → các acc tự về điểm neo làng Khu 15 cạnh Vạn Bảo Phường mời nhau, đủ đội tự qua miếu vào đúng khu farm.

**Giới hạn:** chưa chạy trên iPhone thật; tool trong ô phải mở khóa mã ngày trước khi tổ đội rùa chạy được.
