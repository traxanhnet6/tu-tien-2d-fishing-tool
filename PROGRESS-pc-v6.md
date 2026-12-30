# PROGRESS PC v6 — Proxy từng tài khoản + tự cập nhật phần mềm (lệnh Bui 12:53 ngày 2026-11-29)

## Hiện trạng v5 (đọc từ main.js)
- Đã có sẵn nền proxy theo session: config `accounts[].proxy` → `ses.setProxy({proxyRules})` lúc mở app.
- Thiếu: giao diện chọn/đổi proxy từng tài khoản trong app (Bui phải sửa tay config.json),
  kiểm tra proxy còn sống, tự tìm proxy từ danh sách công khai như APK (ProxyPool.kt).
- Thiếu: tự cập nhật PHẦN MỀM (app .exe) qua server — v4/v5 mới chỉ tự cập nhật TOOL trong game.

## Kế hoạch v6
1. `proxy-pool.js` — bản Node của ProxyPool.kt (APK): tải danh sách proxy công khai từ 6 nguồn
   GitHub mở (proxifly/TheSpeedX/monosans, http + socks5), kiểm sống bằng CONNECT tới cả
   tutienpixel.online:443 lẫn game.tutien2d.online:443, lấy IP ra qua api.ipify.org.
2. Cửa sổ "Proxy từng tài khoản" (nút Proxy trên thanh công cụ): mỗi tài khoản chọn
   Không dùng / Nhập tay (http/socks5, ip:port hoặc scheme://user:pass@host:port) / Tự động
   (tự tìm proxy sống, mỗi acc một proxy khác nhau). Áp ngay cho khung đó + lưu config + tải lại khung.
   Acc đặt Tự động: mở app kiểm lại proxy đã lưu, chết thì tự tìm proxy khác.
3. `app-updater.js` — tự cập nhật phần mềm qua server: đọc manifest
   `pc-app-version.json` trên server tool (raw.githubusercontent, cùng kho với tool);
   kiểm lúc mở app + nút "Bản mới" trên thanh công cụ; có bản mới thì tải .exe mới về
   cạnh bản đang chạy (thư mục PORTABLE_EXECUTABLE_DIR) rồi mở bản mới + thoát bản cũ.
4. Nâng tool nhúng kèm app lên bản mới nhất trên cây client.
5. Version 1.5.0, artifact `TuTienPixel-MultiView-2026-11-29-v6.exe`.

## Tiến độ
- [x] Đọc main.js v5 + ProxyPool.kt của APK + cơ chế build/upload v5
- [x] proxy-pool.js + app-updater.js
- [x] proxy.html + proxy-preload.js + nút Proxy/Bản mới trên toolbar + IPC trong main.js
- [x] node --check (8 tệp đạt) + kiểm độc lập proxy-pool/app-updater (parse đúng; tải 11.909 ứng viên từ 6 nguồn; proxy chết → null)
- [x] electron --test (xvfb): mọi kiểm v3/v4/v5 vẫn đạt + kiểm mới v6 đạt (nút Proxy/Bản mới có; cửa sổ Proxy mở; IPC đọc 4 tài khoản; áp proxy khung 2 → resolveProxy "PROXY 127.0.0.1:18098" + gỡ được; so phiên bản đúng; kiểm manifest → error 404 vì chưa đẩy manifest)
- [x] Dựng .exe v6 + đối chiếu md5/kích thước + kiểm asar (110.637.148 byte, md5 `0f6d7b42…`; asar chứa proxy-pool.js + app-updater.js + proxy.html + tool v2.0.28, version 1.5.0; dựng lại lần 2 với signExecutable:false để giữ icon như v5)
- [x] Tải Drive + đẩy manifest pc-app-version.json lên server tool + ghi FIX-pc-v6.md (Drive https://drive.google.com/file/d/1G-rrYUosTjF3vthEjJ7xzgMqGqjbn0vX/view?usp=drivesdk, md5Checksum khớp đĩa; manifest commit f3c0f96, kiểm thật: 1.5.0→latest, 1.4.0→available)

## Giới hạn kiểm chứng ở máy này
- Bước "kiểm proxy còn sống / tìm proxy tự động" cần TCP thô tới IP proxy — mạng máy này
  chặn TCP thô ("Other TCP connections is turned off"), nên findLiveProxy trả null tại đây.
  Mã kiểm giống hệt ProxyPool.kt của APK (đã chạy trên điện thoại); trên Windows thật của Bui
  TCP đi bình thường — chờ Bui chạy thử xác nhận.

## Ghi chú
- Chưa kiểm chứng Windows thật — chờ Bui chạy thử.
- Proxy miễn phí không ổn định/không đảm bảo an toàn tuyệt đối (ghi rõ trong giao diện như APK);
  game đi HTTPS/WSS nên nội dung được mã hóa, proxy chỉ thấy đích đến.
