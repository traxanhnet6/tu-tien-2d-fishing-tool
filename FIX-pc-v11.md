# FIX PC v11 — Proxy 1 nút cho mọi acc + watchdog 5 phút + nhúng tool v2.0.86 (Bui lệnh 13:58 ngày 2026-12-02)

## Lệnh của Bui
Thêm tính năng tự động tìm proxy + 1 nút chuyển mạng theo proxy cho các acc trên PC/IPA/APK: tự tìm proxy miễn phí từ nguồn công khai + kiểm tra sống/chết (chỉ giữ proxy sống); 1 nút bấm là các acc tự động được gán proxy khác nhau (mỗi acc một proxy sống), có nút tắt để về mạng trực tiếp; proxy chết giữa chừng thì tự đổi sang proxy sống khác; ghi rõ proxy miễn phí không ổn định + rủi ro tài khoản khi đi qua proxy lạ, khuyến nghị danh sách proxy riêng (dán danh sách riêng, ưu tiên dùng trước proxy miễn phí). Đồng bộ tool mới nhất vào app khi đóng gói bản mới.

## Đã làm (PC v11)
1. **proxy-pool.js**: thêm `parseProxyList` (dán nhiều dòng `[scheme://][user:pass@]host:port`, hỗ trợ tên miền) + `findLiveProxies(count, {custom, excludeKeys})` — kiểm danh sách riêng TRƯỚC, thiếu mới lấy danh sách công khai, mỗi acc proxy khác nhau, chọn nhanh nhất. Kiểm sống: CONNECT tới cả tutienpixel.online:443 lẫn game.tutien2d.online:443, đo độ trễ.
2. **main.js**: IPC `proxy-custom-save` (lưu danh sách riêng bền) / `proxy-assign-all` (gán proxy sống khác nhau cho mọi acc + áp ngay) / `proxy-off-all` (về mạng trực tiếp); `proxy-get` trả thêm `customProxies`; `proxy-find-auto` + `refreshAutoProxies` dùng danh sách riêng trước; **watchdog 5 phút** — kiểm lại proxy các acc đang ở chế độ Tự động, chết thì tự tìm proxy sống khác (danh sách riêng trước).
3. **proxy.html**: khối "Gán proxy cho mọi tài khoản (1 nút)" — ô dán danh sách proxy riêng + nút Lưu danh sách / Gán proxy cho mọi acc / Tắt proxy mọi acc + cảnh báo rủi ro (proxy miễn phí không ổn định, rủi ro tài khoản khi đi qua proxy lạ, khuyến nghị danh sách riêng). **proxy-preload.js** thêm `saveCustom/assignAll/offAll`.
4. **Nhúng tool v2.0.86** (thay v2.0.67): chép `tutienpixel-tool-v2.0.86.user.js` vào `tool.user.js`.
5. Nâng version package.json **1.10.0**, artifact `TuTienPixel-MultiView-2026-12-02-v11.exe`.

## Kiểm chứng
- test-proxy-pool.mjs: **15 PASS / 0 FAIL** (ngoại tuyến, testFn giả: phân tích danh sách riêng, riêng-trước-công-khai, khác nhau từng acc).
- `node --check` các tệp JS đã sửa: OK.
- Dựng exe: EXIT=0. `TuTienPixel-MultiView-2026-12-02-v11.exe` 110.774.698 byte, md5 `bab0b3a85f9a1f90ef57a40d6797f373`.
- **Chưa kiểm chứng máy thật — đã dựng, chờ Bui chạy thử.** Giới hạn đã chứng minh: máy ảo này bị chặn TCP tùy ý ("Other TCP connections is turned off") nên health-check proxy thật từ đây luôn 0 sống; logic kiểm là mã đã chạy từ PC v6. Danh sách công khai tải được (296 ứng viên lúc thử) nhưng chỉ kiểm sống được trên máy Bui.

## Cách Bui kiểm lại trên máy thật
1. Chạy exe v11, mở trang Proxy.
2. Dán danh sách proxy riêng của Bui vào ô danh sách riêng → Lưu danh sách.
3. Bấm "Gán proxy cho mọi acc" → mỗi acc một proxy sống khác nhau (riêng trước, thiếu mới miễn phí), chuyển mạng ngay.
4. Để proxy chết giữa chừng: watchdog 5 phút tự đổi proxy khác cho acc đó.
5. Bấm "Tắt proxy mọi acc" → mọi acc về mạng trực tiếp.
