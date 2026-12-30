# FIX-pc-v7 — Tổ đội rùa cho app PC (2026-11-30)

Lệnh Bui 08:17 ngày 2026-11-30: "Tạo luôn bản pc có farm rùa".

## Đã làm
- Nút **Tổ đội rùa** trên thanh công cụ → cửa sổ riêng (`rua.html` + `rua-preload.js`):
  - Nhập danh sách tên nhân vật trong nhóm (mỗi tên một dòng hoặc dấu phẩy, lưu bền trong config `ruaParty.names`).
  - Chọn vai từng khung: Đội trưởng / Đội viên / Tự động (mặc định khung 1 đội trưởng, còn lại đội viên; lưu `accounts[i].ruaRole`).
  - Chọn khu farm trong miếu: Tự động (khu vắng nhất) hoặc Khu 1–20, mặc định **Khu 12** (lưu `ruaParty.zone`).
  - Nút Lưu / Bắt đầu tổ đội rùa (mọi khung) / Dừng tất cả.
- Bắt đầu: áp xuống tool trong từng khung qua `window.__ttpxTool` — `ruaNamesSet` + `ruaRoleSet` + `ruaZoneSet` + `ruaRallySet('village')` + `startRua()`; tool chưa sẵn sàng thử lại tối đa 6 lần cách 2 giây. Tool tự tập hợp điểm neo làng Khu 15 cạnh NPC Vạn Bảo Phường mời nhau, đủ đội qua Miếu Ông Trường Con vào đúng khu farm.
- Tool nhúng cập nhật 2.0.28 → **2.0.43**.
- Version app 1.5.0 → **1.6.0**, `pc-app-version.json` server tool đã lên 1.6.0 (commit `cc359a5`) — app cũ bấm "Bản mới" tự tải bản v7.

## Bản dựng
- `TuTienPixel-MultiView-2026-11-30-v7.exe` — 110.658.162 byte, md5 `81b75a3350f7cc99f28f9f5058b50bf0`
- Drive: https://drive.google.com/file/d/19M4Wi2Cn2qUYeMUeWz7nzcQCsCse-akF/view?usp=drivesdk (md5Checksum khớp đĩa)
- `node --check` main.js/rua-preload.js/toolbar-preload.js OK; electron-builder EXIT=0.

## Giới hạn
- Tool trong mỗi khung phải đã mở khóa mã ngày thì tổ đội rùa mới chạy (app PC chưa có nút nhập mã khóa như iOS — mở khóa trong bảng Tool của từng khung).
- Chưa kiểm chứng Windows thật — chờ Bui chạy thử.
