# IPA v29 (3.8 / build 29) — sửa tải trang game lỗi do proxy (Bui báo 06:02, nhấn mạnh 06:03 ngày 2026-12-09)

Ảnh Bui gửi: app 4 ô, Tool v2.1.42, cả 4 ô không tải được trang game —
ô 3 timeout, ô 1 "URL không hợp lệ", ô 2 + ô 4 "Chứng nhận của máy chủ
này không hợp lệ" tới lần thử 5.

## Nguyên nhân gốc

- Kiểm sống proxy bản cũ chỉ CONNECT thô tới đích, không bắt tay TLS /
  không kiểm chứng nhận. Proxy chặn giữa đường (MITM) hoặc hỏng vẫn qua
  cổng kiểm, gán cho ô, rồi WKWebView tải trang mới báo chứng nhận
  không hợp lệ / URL không hợp lệ / timeout.
- Lỗi tải trang chỉ retry giãn cách với CÙNG proxy hỏng (tới lần 5 như
  ảnh), watchdog proxy 5 phút cũng dùng cùng phép kiểm CONNECT nên vẫn
  coi proxy đó sống. Không có đường đổi proxy/fallback khi tải trang lỗi.
- Client live kiểm lại 2026-12-09: domain `tutien2d.com`, URL `?choi`,
  bundle `src/game.e27dbbce0500.js` 13.356.513 byte, md5
  `d98df1cbb46154c54726fbb3a3eb4e76` (không đổi), runtime-config
  `serverUrl wss://game.tutien2d.online/`,
  `serverUrlTrongNuoc wss://ws.tutien2d.online/`. Host
  `ws.tutien2d.online` không trả HTTP thường (chỉ nâng cấp WSS) nên
  không đưa vào cổng kiểm bắt buộc.
- Mã khóa chưa nhập không chặn tải trang: `loadGame()` nạp vô điều
  kiện, mã khóa chỉ áp sau `didFinish` để mở tool.

## Đã sửa

- `ProxyPool.testProxy`: kiểm sống bằng HTTPS thật qua chính proxy
  (URLSession + cùng `ProxyConfiguration` với WKWebView) tới
  `https://tutien2d.com/?choi` và `https://game.tutien2d.online/` —
  bắt tay TLS + kiểm chứng nhận đúng host như tải trang thật. Proxy
  MITM/chứng nhận giả/URL lạ/treo bị loại ngay vòng kiểm. Bỏ hẳn kiểm
  CONNECT thô NWConnection. Không bỏ qua kiểm chứng nhận TLS.
  `allowFailover` vẫn `false`: failover do app chủ động đổi proxy,
  không rò kết nối trực tiếp lặng khi đang cấu hình proxy.
- Danh sách đen proxy lỗi 24 giờ (`ttpx.proxy.badList`): proxy gây lỗi
  tải trang bị loại khỏi mọi lần gán/tìm proxy tiếp theo.
- `AccountWebView`: phân loại lỗi tải trang nghi do proxy — chứng nhận
  (-1200..-1206), URL không hợp lệ (-1000), không tìm thấy host
  (-1003) đổi proxy ngay lần đầu; timeout/không kết nối/mất kết nối
  2 lần liên tiếp mới đổi; máy không có mạng hẳn không đổ cho proxy.
  Watchdog tải treo qua proxy cũng đổi proxy thay vì nạp lại proxy treo.
  Lớp phủ lỗi + nút Tải lại vẫn giữ cho lỗi thật.
- `ViewController.handleProxyLoadFailure`: xử lý tuần tự từng ô —
  chế độ Tự động tìm proxy thay đã kiểm TLS, không có thì tạm tắt
  proxy về mạng thường (watchdog vòng sau tìm lại); proxy nhập tay lỗi
  thì tắt proxy (giữ host/cổng) về mạng thường. Mọi đường dựng lại ô
  nạp trang ngay, không kẹt lớp phủ lỗi. Watchdog proxy tự động chết
  mà không có proxy thay cũng tạm về mạng thường.
- Giữ nguyên: nạp thẳng `tutien2d.com/?choi`, 32 nút Tool gồm Phong
  Địa/Thảo Dược, Hẹn giờ, proxy theo ô, ô nhập mã khóa, tự cập nhật
  tool. Không sửa tool/mã khóa.
- **MARKETING_VERSION 3.8 / CURRENT_PROJECT_VERSION 29**; workflow tag
  release `ios-v29-<run>`.

## Kiểm thử

- `test-v29-flow.mjs`: **33 PASS / 0 FAIL**.
- Hồi quy `test-v28-flow.mjs`: 13 PASS / 3 FAIL; `test-v27-flow.mjs`:
  20 PASS / 3 FAIL — các FAIL đều là khẳng định phiên bản/tag cũ đã bị
  v29 thay có chủ đích.

## Bản dựng

- Run 81 fail hạ tầng GitHub (runner macOS không nhận job, job
  cancelled không có bước nào). Run 82 fail biên dịch: `Candidate`
  dùng trường `user`, mã kiểm mới ghi `c.username` — đã sửa, thêm test
  chặn tái diễn.
- Run 83 **success** (commit `f2b2818`); IPA 968.801 byte,
  md5 `8c49dc70494402d6f5aa874617ceecb0`:
  https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v29-83/TuTienPixel-unsigned.ipa
  (đã tải về kiểm: Info.plist 3.8/29, binary arm64 chứa
  `https://tutien2d.com/?choi`, `https://game.tutien2d.online/`,
  `ttpx.proxy.badList`, `startPhongDiaCrowded`; không còn
  `tutienpixel.online`).
- Drive: **không up được — Drive vẫn đầy hạn mức lưu trữ**
  (`storageQuotaExceeded`, thử lại 2026-12-09). Dùng link GitHub ở trên.
- Thao tác tạm thời trên máy Bui nếu chưa cài v29: tắt proxy các ô
  (Proxy → tắt từng ô / tắt mọi ô) để về mạng thường tải trang.
- **Chưa kiểm chứng iPhone thật** — chờ Bui cài thử 4 ô: trang game
  phải nạp được; proxy lỗi tự đổi hoặc về mạng thường, không kẹt lớp
  phủ lỗi chứng nhận/URL/timeout.
