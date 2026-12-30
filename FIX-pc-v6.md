# FIX PC v6 — Proxy từng tài khoản + tự cập nhật phần mềm qua server (lệnh Bui 12:53 ngày 2026-11-29)

**Chưa kiểm chứng Windows thật — chờ Bui chạy thử.**

## Bản dựng
- Tệp: `TuTienPixel-MultiView-2026-11-29-v6.exe` (110.637.148 byte, md5 `0f6d7b429fb1a0c693d0a7416a4987df`)
- Drive: https://drive.google.com/file/d/1G-rrYUosTjF3vthEjJ7xzgMqGqjbn0vX/view?usp=drivesdk (md5Checksum khớp đĩa)
- Version app 1.5.0 · Tool nhúng nâng lên v2.0.28 · Asar chứa đủ mã mới (proxy-pool.js, app-updater.js, proxy.html, proxy-preload.js)

## 1) Chọn proxy cho từng tài khoản (mới)
- Nút **Proxy** trên thanh công cụ → cửa sổ "Proxy từng tài khoản": mỗi tài khoản chọn
  **Không dùng / Nhập tay / Tự động**, bấm **Kiểm tra** (kết nối thử tới trang game + máy chủ
  WebSocket, báo độ trễ + IP ra), **Tìm proxy** (chế độ Tự động), **Áp dụng** (áp ngay cho khung
  đó + lưu config + khung tải lại, đăng nhập giữ nguyên).
- Nhập tay: `1.2.3.4:8080` · `http://1.2.3.4:8080` · `socks5://1.2.3.4:1080` · có mật khẩu `socks5://user:pass@1.2.3.4:1080`.
- Tự động: bản Node của ProxyPool.kt (APK) — tải danh sách proxy công khai từ 6 nguồn GitHub mở
  (proxifly/TheSpeedX/monosans, http + socks5), kiểm sống bằng CONNECT tới CẢ tutienpixel.online:443
  LẪN game.tutien2d.online:443, mỗi tài khoản một proxy khác nhau. Acc đặt Tự động: mở app kiểm lại
  proxy đã lưu, chết thì tự tìm proxy khác.
- Lưu ở `config.json` trong userData (`accounts[].proxy` + `proxyMode` + IP ra + độ trễ) — config cũ
  (chỉ có `proxy`) vẫn đọc được, coi là Nhập tay.
- Giới hạn (ghi rõ trong cửa sổ Proxy): proxy miễn phí không ổn định (hay chết, chậm), không đảm bảo
  an toàn tuyệt đối; game đi HTTPS/WSS nên nội dung được mã hóa, proxy chỉ thấy đích đến.

## 2) Tự cập nhật phần mềm qua server (mới)
- App đọc manifest `pc-app-version.json` trên server tool
  (https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/pc-app-version.json)
  lúc mở app + nút **Bản mới** trên thanh công cụ.
- Có bản mới: nút đổi thành "Tải bản vX" → tải .exe mới về cạnh bản đang chạy (thư mục chứa .exe
  portable) kèm % tiến độ → nút "Mở bản mới" mở bản mới + bản cũ tự thoát. Bản portable không tự
  ghi đè chính nó khi đang chạy nên giữ cả hai tệp — Bui xóa bản cũ sau khi bản mới chạy ổn.
- Đã đẩy manifest v1.5.0 lên server tool (commit `f3c0f96`): kiểm thật — bản 1.5.0 báo "đã mới nhất",
  bản 1.4.0 báo "có bản mới". Từ bản sau chỉ cần tải .exe mới lên Drive + sửa manifest là app tự báo.

## Kiểm chứng (xvfb, không đăng nhập game)
- node --check đạt 8 tệp JS. Kiểm độc lập: phân tích proxy đúng (socks5 có mật khẩu / ip:port trần /
  dạng sai → null); tải được 11.909 ứng viên từ 6 nguồn; proxy chết (127.0.0.1:9) → null;
  so sánh phiên bản đúng.
- electron --test: mọi kiểm v3/v4/v5 vẫn đạt (cách ly partition, proxy riêng từng khung, nút tròn +
  timer chạy nền 2→9, cập nhật tool, shim bóp rAF 6 vs 57 khung, nhịp theo trạng thái) + kiểm mới v6
  đạt (nút Proxy/Bản mới có; cửa sổ Proxy mở; IPC đọc đúng 4 tài khoản; áp proxy khung 2 →
  resolveProxy "PROXY 127.0.0.1:18098" rồi gỡ được; kiểm manifest thật sau khi đẩy → latest/available đúng).

## Điểm yếu / chưa kiểm chứng được ở máy này
- Bước "kiểm proxy còn sống / tìm proxy tự động" cần TCP thô tới IP proxy — mạng máy này chặn TCP thô
  ("Other TCP connections is turned off") nên findLiveProxy trả null tại đây. Mã kiểm giống hệt
  ProxyPool.kt của APK (đã chạy trên điện thoại); trên Windows thật TCP đi bình thường — chờ Bui xác nhận.
- Chưa chạy trên Windows thật: giao diện cửa sổ Proxy, áp proxy thật vào game, tải + mở bản mới.

## Cách Bui kiểm lại
1. Tải v6 từ Drive → mở app → bấm **Proxy**: chọn 1 tài khoản **Nhập tay**, gõ proxy của anh →
   **Kiểm tra** (thấy độ trễ + IP ra) → **Áp dụng** → khung đó tải lại, chơi qua proxy đó.
2. Chọn **Tự động** cho tài khoản khác → **Tìm proxy** (10–30 giây) → có proxy sống thì **Áp dụng**.
3. Đóng/mở lại app: proxy từng tài khoản vẫn giữ; acc Tự động tự kiểm lại proxy đã lưu.
4. Bấm **Bản mới**: thấy "Phần mềm đã là bản mới nhất (v1.5.0)". Khi có bản sau, nút sẽ báo tải về.
