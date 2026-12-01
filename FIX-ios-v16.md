# FIX iOS v16 — Cài đặt tổ đội + nhúng tool v2.0.58 (lệnh Bui 13:42 ngày 2026-12-01)

## Đã làm

- **Nhúng tool v2.0.58** vào `TuTienPixel/tool-fallback.user.js`
  (md5 `281fa171480fac8e0afcb4420cf6ac00`, khớp bản
  `~/workspace/tutienpixel-client/tutienpixel-tool-v2.0.58.user.js`).
- **Màn hình mới `PartySettingsViewController.swift` — "Cài đặt tổ đội":**
  ô nhập danh sách tên thành viên (mỗi tên một dòng, tối đa 5 do tool tự
  cắt) + chọn vai từng ô 1–6 (Đội trưởng/Đội viên/Tự động); thanh đầu cố
  định Đóng/Lưu, chạm ngoài ẩn bàn phím. Lưu bền UserDefaults dùng chung
  khóa với màn hình Tổ đội rùa (`ttpx.rua.names`, `ttpx.rua.role.<ô>`) nên
  sửa ở màn nào cũng đồng bộ — đúng luật FIX-v2.0.58 "không tạo cài đặt
  trùng" (tool chỉ có một cài đặt tổ đội dùng chung qua `ruaPartyPlan()`).
- **`AccountWebView.applyPartySettings(names:role:)`:** áp xuống tool từng
  ô qua cầu native — `ruaNamesSet` + `ruaRoleSet` (tool lưu localStorage
  `ttpx_rua_names_v1`/`ttpx_rua_role_v1`, đọc khi chạy Auto Farm/Lịch
  trình/tổ đội rùa/Yên Lãng/Huyết Xích). Khác màn Tổ đội rùa: không đổi
  khu farm trong miếu, không tự chạy `startRua()`. Tool chưa chạy thì thử
  lại tối đa 6 lần cách 2s.
- **Tự áp lại khi ô tải xong** (`didFinish`, sau 4s, cùng nhịp mã khóa):
  ô mới dựng/tải lại tự nhận cài đặt tổ đội đã lưu — chỉ khi đã từng lưu ở
  màn hình Cài đặt tổ đội/Tổ đội rùa (chưa lưu thì không ghi đè localStorage
  của ô).
- Nút "Cài đặt tổ đội" ở hàng nút 4 trên thanh trên (cạnh nút Tổ đội rùa);
  Lưu áp cho mọi ô đang mở, mỗi ô đúng vai đã chọn.
- **Giữ nguyên:** tự đăng nhập tài khoản đã lưu (v15), bỏ bóp khung hình
  (v14), màn Tổ đội rùa (v13), nút Mã khóa (v12), giao diện máy tính 1280
  (v10), chạm nhẹ giữ phiên (v10).
- Nâng version 2.4 (15) → 2.5 (16), tag release workflow `ios-v16-`.

## Cách kiểm lại trên iPhone thật

Ký ESign cài đè → chạm nút "Cài đặt tổ đội" → nhập tên các nhân vật trong
nhóm (mỗi tên một dòng, tối đa 5) → chọn vai từng ô → Lưu → bật Auto Farm
trên ≥2 acc: nhật ký tool "Auto Farm tổ đội: có cài đặt tổ đội… tới điểm
mời nhau cố định ô (11,21) làng Khu 15" → các acc cùng đứng ô (11,21)
Khu 15 mời nhau, đủ đội mới qua khu farm. Bỏ trống danh sách tên → farm
một mình như cũ.

## Giới hạn

- Chưa kiểm chứng trên iPhone thật — chờ Bui cài thử.
- Tool trong ô phải mở khóa mã ngày trước khi các chế độ tổ đội chạy được.
- Danh sách tên trống + vai đội trưởng thì Auto Farm vẫn farm một mình
  (diễn giải FIX-v2.0.58 chờ Bui xác nhận).
