# FIX iOS v15 — Tự đăng nhập cho tài khoản đã lưu (lệnh Bui 08:19 ngày 2026-11-30)

## Nguyên nhân bản cũ (v9) không tự đăng nhập được

Đối chiếu form đăng nhập thật của game (`choi.html` + AuthUI trong `game.*.js` của client):

1. **Game bắt buộc tích ô đồng ý điều khoản `#auth-terms`** mới cho đăng nhập
   (hàm kiểm `f()` trong AuthUI — chưa tích thì báo "Bạn cần đồng ý Điều khoản
   sử dụng và Quy tắc cộng đồng trước khi vào game."). Bản v9 không tích ô này
   nên bị chặn ngay.
2. **Bấm nhầm phần tử**: v9 tìm nút theo chữ "đăng nhập" trên cả `div/span` —
   phần tử cha chứa cả form khớp trước nút thật `#auth-submit`, bấm vào div
   không có tác dụng mà vẫn tính là "đã thử" rồi không thử lại nữa.
3. Không kiểm chứng kết quả, không báo trạng thái đăng nhập từng ô.

## Đã sửa (v15)

- Dùng đúng ID của game: `#auth-name` (đạo hiệu), `#auth-pass`, `#auth-terms`
  (tự tích + phát `change`), `#auth-submit` (bấm thẳng).
- Form đang ở chế độ Đăng ký (nút submit không có class `is-active`) → bấm một
  lần để chuyển về Đăng nhập rồi mới điền + bấm.
- Thử ở 3 mốc sau khi trang tải xong (1,5s / 5s / 10s) vì form hiện sau khi
  game khởi tạo; watchdog 30s thử tiếp khi còn ở form đăng nhập.
- Trần 3 lần bấm đăng nhập mỗi lượt tải trang; sau khi bấm đọc `#auth-msg` +
  trạng thái cổng `#auth-gate`: vào game được → "đã đăng nhập: <tài khoản>";
  lỗi thật (sai mật khẩu...) → dừng hẳn lượt này, báo nguyên văn thông báo của
  game, không spam tránh khóa tài khoản. Có mã bảo mật (captcha) hiện →
  báo "cần nhập mã bảo mật bằng tay".
- Trạng thái từng ô hiện trên thanh trên: "tự đăng nhập: <tài khoản>…",
  "tự đăng nhập lỗi: <thông báo game>", "chưa đăng nhập (chưa lưu tài khoản)".
- Vừa lưu tài khoản mới ở màn hình Đăng nhập → đặt lại bộ đếm và thử lại ngay.
- Tài khoản/mật khẩu vẫn chỉ nhập trong app, lưu Keychain như cũ.
- Nâng version 2.3 (14) → 2.4 (15), tag release workflow `ios-v15-`.

## Giới hạn

- Chưa kiểm chứng trên iPhone thật (đăng nhập Supabase của game treo từ mạng
  máy này) — chờ Bui cài thử: ô đã lưu tài khoản → mở app → tự điền + tự đăng
  nhập, thanh trên hiện "đã đăng nhập: <tài khoản>".
- Nếu game hiện mã bảo mật (captcha) ở đăng nhập thì phải nhập tay như cũ.
