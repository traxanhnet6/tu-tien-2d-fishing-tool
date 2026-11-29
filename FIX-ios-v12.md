# FIX-ios-v12 — Chỗ nhập mã mở khóa tool ngay trên màn hình chính

**Lệnh Bui 00:43 ngày 2026-11-30:** "Thêm tính năng khác có chỗ nhập mã mở khoá tool ngay bên ngoài" — nhập mã ngay ở màn hình chính, thấy ngay không phải vào sâu (trước đây chỉ nhập được trong bảng tool trong từng ô).

## Đã làm

- **Nút "Mã khóa" trên thanh trên** (hàng nút thứ 2, cạnh Proxy): chạm là hiện hộp nhập mã 6 ký tự (chữ lớn, tự viết hoa, điền sẵn mã đã lưu nếu có). Bấm **Mở khóa** → áp cho **mọi ô**.
- **Áp qua đúng cơ chế mã khóa sẵn có của tool** (không tự phán đúng/sai ở native): native điền ô `#ttpx-key-input` trong bảng tool rồi bấm nút `#ttpx-key-unlock` — tool tự tải `key.txt` từ server tool qua cầu native (GM_xmlhttpRequest → ttpxNative), so khớp mã ngày, đúng thì tự lưu `localStorage ttpx_key_v1` kèm ngày VN như khi nhập tay trong bảng. Bảng chưa dựng thì native gọi `__ttpxTool.buildPanel()` dựng trước; tool chưa chạy thì thử lại tối đa 6 lần cách 2s.
- **Hiện trạng thái trên nút:** "Mã khóa: Mở" (xanh lá) / "Mã khóa: Khóa" — đọc thật từ chữ tool vẽ ở `#ttpx-key-status` ("Đã mở khóa hôm nay"...) theo nhịp 5s cùng dòng trạng thái, không suy đoán.
- **Mã đã nhập lưu ở native** (UserDefaults `ttpx.keyCode`): ô mới dựng/tải lại tự áp lại khi trang tải xong (sau 3s); ô đã mở khóa thì không bấm gì thêm. Mã sai/đã qua ngày mới thì tool vẫn khóa như thường (fail-closed của tool giữ nguyên).

## Bản dựng

- IPA: `TuTienPixel-2026-11-30-v12-unsigned.ipa` — 718.818 byte, md5 `f4280d8dd7fd06db99faf216b6e3a090`
- Version 2.1 (12) đối chiếu trong Info.plist; GitHub Actions run 18 (commit `5a03434`), release `ios-v12-18`
- Drive: https://drive.google.com/file/d/19k7mk2YZ3OdHqjThl8hm9Zp0NUCkGLcY/view?usp=drivesdk (md5Checksum Drive khớp đĩa)
- `ios-app.json` server tool đã lên build 12 (commit `b4641ca`)

## Cách kiểm lại trên iPhone thật

Ký ESign cài đè → thanh trên có nút "Mã khóa: Khóa" → chạm nút → nhập mã 6 ký tự của hôm nay (mã mẫu hiện tại MAU123) → bấm Mở khóa → vài giây sau nút đổi "Mã khóa: Mở" xanh lá, tool trong các ô chạy được. Nhập sai mã thì nút vẫn "Khóa", bảng tool trong ô báo "Mã sai".

**Giới hạn:** chưa chạy trên iPhone thật; trạng thái đọc từ ô đầu tiên có bảng tool (mọi ô dùng chung một mã nên đủ đại diện).
