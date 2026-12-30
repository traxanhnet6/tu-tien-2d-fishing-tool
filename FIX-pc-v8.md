# FIX-pc-v8 — Cài đặt tổ đội dùng chung cho app PC (2026-12-01)

Lệnh Bui 13:42 ngày 2026-12-01: thêm cài đặt tổ đội cho app (đi cùng tool v2.0.58 — Auto Farm tự đến khu mời tổ đội như farm rùa + phân tổ đội như tổ đội rùa).

## Đã làm
- Nút **Cài đặt tổ đội** trên thanh công cụ → cửa sổ riêng (`party.html` + `party-preload.js`):
  - Nhập tên nhân vật trong nhóm (tối đa 5, bỏ trùng, mỗi tên một dòng hoặc dấu phẩy; nhập quá 5 thì cảnh báo ngay trên cửa sổ và chỉ lưu 5 tên đầu — khớp `RUA_NAMES_MAX` của tool).
  - Chọn vai từng khung: Đội trưởng / Đội viên / Tự động (mặc định khung 1 đội trưởng, còn lại đội viên).
  - Nút Lưu cài đặt / Áp dụng cho mọi khung / Xóa danh sách (farm một mình).
- Cùng một cài đặt với cửa sổ Tổ đội rùa (`ruaParty.names` + `accounts[i].ruaRole` trong config; khu farm trong miếu vẫn chỉ cửa sổ Tổ đội rùa sửa, lưu ở đây giữ nguyên) — sửa một nơi, nơi kia đổi theo. Tool đọc qua `ruaPartyPlan()` cho Auto Farm/Lịch trình/Tổ đội rùa/Yên Lãng/Huyết Xích.
- "Áp dụng cho mọi khung": ghi xuống tool trong từng khung qua `window.__ttpxTool` — `ruaNamesSet` + `ruaRoleSet` (localStorage `ttpx_rua_names_v1`/`ttpx_rua_role_v1`), thử lại tối đa 6 lần cách 2 giây nếu tool chưa sẵn sàng, báo kết quả từng khung; KHÔNG tự bắt đầu chế độ nào.
- Đã lưu cài đặt tổ đội trong app thì app tự áp lại cho từng khung mỗi lần tiêm tool (mở app/tải lại trang/cập nhật tool) — không ghi đè khi app chưa từng lưu cài đặt tổ đội.
- Giữ nguyên: nút Tổ đội rùa, proxy từng tài khoản, tự cập nhật phần mềm qua server, cập nhật tool, nút tròn.
- Tool nhúng 2.0.43 → **2.0.58** (md5 `281fa171480fac8e0afcb4420cf6ac00`, đối chiếu trong asar sau khi dựng).
- Version app 1.6.0 → **1.7.0**, `pc-app-version.json` server tool đã lên 1.7.0 (commit `1b3b838`, đối chiếu live qua raw.githubusercontent.com) — app cũ bấm "Bản mới" tự tải bản v8.

## Kiểm chứng
- `node --check` main.js/party-preload.js/toolbar-preload.js OK; hàm thuần `parsePartyNames` 4/4 PASS.
- Test Electron thật trên máy này (`electron . --test`, EXIT=0, `test-result.json` 2026-12-01): mục mới `nutToDoi`/`cuaSoToDoi`/`toDoiIpc.dung=true` — áp qua IPC thật xuống tool v2.0.58 trong khung 1: `ruaNamesGet()` = [TenMot, TenHai, TenBa, TenBon, TenNam] (cắt đúng 5, bỏ trùng), `ruaRoleGet()` = member; các mục cũ (proxy, cập nhật tool/phần mềm, nút tròn, bóp nhịp vẽ) vẫn PASS. Test xong khôi phục cài đặt gốc.
- Lưu ý test: khung 2–4 báo "tool chưa sẵn sàng sau 6 lần thử" trong lượt áp của test (khung chưa tải xong game lúc test chạy) — trên máy thật bấm Áp dụng lại khi khung đã tải xong; app cũng tự áp lại mỗi lần tiêm tool.

## Bản dựng
- `TuTienPixel-MultiView-2026-12-01-v8.exe` — 113.132.661 byte, md5 `25e6def3c87447f6538a53f103381b50`
- Drive: https://drive.google.com/file/d/1UOh-qjQqGgMtQF-3eFfj-hrt7Mylu1iM/view?usp=drivesdk (md5Checksum khớp đĩa)
- Dựng bằng `ELECTRON_BUILDER_COMPRESSION_LEVEL=5`: lượt đầu mức nén mặc định (-mx=9) bị OOM trên máy ảo dùng chung; mức 5 cho tệp to hơn bản v7 ~2,5 MB, không đổi nội dung.

## Giới hạn
- Chưa kiểm chứng Windows thật — chờ Bui chạy thử: mở Cài đặt tổ đội nhập tên + vai → Áp dụng cho mọi khung → bật Auto Farm trên ≥2 acc, các acc tự tới ô (11,21) làng Khu 15 mời nhau, đủ đội mới qua khu farm.
- Tool trong mỗi khung vẫn phải mở khóa mã ngày trong bảng Tool của khung đó thì các chế độ mới chạy (cài đặt tổ đội ghi được cả khi chưa mở khóa vì chỉ ghi localStorage).
