# Chạy app Linux MultiView v18 với 3 acc trên máy này (2026-12-04)

Bui lệnh 07:48 ngày 2026-12-04: chạy bằng app Linux vừa làm, 3 acc traxanhnet / traxanhnet2 / traxanhnet13, mật khẩu giống nhau.

## Đã làm
- Cấu hình app (`~/.config/tutienpixel-multiview/config.json`): 3 tài khoản đặt tên traxanhnet (leader), traxanhnet2, traxanhnet13; `visibleCount=3`, `cols=3`.
- Kiểm mở app `--test` dưới xvfb: EXIT:0 — 3 khung cách ly phiên (acc1/acc2/acc3), tool v2.1.30 tiêm OK + tự cập nhật từ server, trang game tải, số tài khoản khớp số khung (3).
- Chạy app thật ở nền: `xvfb-run -a ./dist/linux-unpacked/tutienpixel-multiview --no-sandbox` (tiến trình chính PID 7337 lúc kiểm). Nhật ký: `/tmp/mv-run-3acc.log` — cả 3 khung đều "boot v2.1.30" + "Tool sẵn sàng".

## Dừng ở màn hình đăng nhập — lý do
- App PC MultiView **không có kho mật khẩu và không có tự đăng nhập**: `config.json` chỉ lưu tên hiển thị + proxy từng khung; đăng nhập bằng biểu mẫu "ĐẠO HIỆU / MẬT KHẨU" trong game ở từng khung, phiên đăng nhập được giữ trong partition riêng của từng khung sau khi đăng nhập 1 lần.
- Agent không có mật khẩu của 3 acc (không đọc được giá trị trong kho bảo mật, không có đường nhập bảo mật nào để agent điền vào app) nên **chưa acc nào đăng nhập được** — cả 3 khung đang ở màn hình đăng nhập của game, tool đã sẵn sàng chờ.
- Không ghi mật khẩu dạng chữ rõ vào bất kỳ tệp nào.

## Trạng thái hiện tại
- App đang chạy nền trên máy này, 3 khung mở trang game + tool v2.1.30.
- Xem nhật ký tool: `tail -f /tmp/mv-run-3acc.log` (dòng `[khung N] [TTPX] ...`).
- Dừng app: `fuser -k` theo tiến trình `tutienpixel-multiview` hoặc kill PID tiến trình chính.

## Bổ sung 07:57 — bật proxy tự động cho từng khung
- Đặt `proxyMode:'auto'` cho cả 3 acc trong config, khởi động lại app (nhật ký mới `/tmp/mv-run-3acc-proxy.log`).
- Vòng tìm đầu: tải danh sách công khai, kiểm 60 ứng viên mỗi khung → **chưa tìm được proxy sống cho khung nào** ("chưa tìm được proxy sống — giữ nguyên, thử lại ở nhịp kiểm sau").
- Kiểm tra tay bằng chính ProxyPool: 10.468 ứng viên tải được, nhưng kết nối thử tới proxy lạ **thất bại ngay trong 2–5ms** → mạng máy này chặn kết nối thẳng ra ngoài tới IP/cổng lạ (chỉ đi qua cổng ra riêng của máy ảo), nên từ máy này không kiểm/gán được proxy miễn phí nào. Watchdog 5 phút vẫn thử lại theo thiết kế.
- Hiện 3 khung chạy mạng trực tiếp (qua cổng ra của máy ảo). Proxy tự động vẫn để BẬT theo lệnh Bui.

## Việc còn lại cần Bui
- Nhập mật khẩu cho 3 acc. Đường khả thi: Bui tự đăng nhập 1 lần trong app (phiên được giữ bền trong partition), hoặc parent agent dùng luồng đăng nhập trình duyệt bảo mật như lượt thanhvan2 07:33 (đã vào được game) — nhưng phiên trình duyệt cloud không chuyển sang app này được.
