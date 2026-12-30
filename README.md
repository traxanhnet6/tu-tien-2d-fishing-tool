# Tu Tiên Pixel — App nhiều màn hình (Electron)

App desktop chạy 4–6 khung game Tu Tiên Pixel trong **1 cửa sổ**. Mỗi khung là một
`WebContentsView` của Electron với **session partition riêng** (`persist:acc1`…`persist:acc6`):
cookie + localStorage tách biệt hoàn toàn → mỗi khung đăng nhập 1 acc riêng.
Mỗi khung đặt **proxy riêng** theo session (`session.setProxy`). Tool Tu Tiên Pixel
được **tiêm tự động** vào từng khung khi trang game tải, và **tự cập nhật khi mở app**:
app kiểm `version.txt` trên server tool
(https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/),
có bản mới thì tự tải `tutienpixel-tool.user.js`, kiểm chứng `@version` trong tệp
khớp `version.txt` rồi ghi vào thư mục dữ liệu người dùng và áp cho mọi khung
(mẫu ToolUpdater của APK). Không tải được/kiểm chứng không đạt thì dùng bản đã tải
trước đó hoặc bản nhúng kèm app (v1.98.0). Tiêu đề cửa sổ hiện phiên bản tool đang dùng.

Cách này lách được 2 chặn của trang web chia iframe: game chặn iframe
(X-Frame-Options DENY + frame-ancestors 'none') và iframe cùng profile chung phiên đăng nhập.
Electron không dùng iframe — mỗi khung là một trình duyệt Chromium thật với session riêng.

## Cách chạy (bản .exe Windows — không cần Node.js)

Tải `TuTienPixel-MultiView-2026-11-29-v3.exe` từ Drive:
https://drive.google.com/file/d/1M0qVEugYffjWa3aAZCUJjX4U4p3GvlMx/view?usp=drivesdk
(110.461.022 byte, md5 `fedc1e87df5d452000608ed9ea912e5e` — đối chiếu md5 sau khi tải;
bản này có **nút tròn nổi** — thanh công cụ trên cùng có nút "Thu nhỏ thành nút
tròn": lưới ẩn đi, tài khoản vẫn chạy nền trong nút tròn luôn trên cùng, bấm nút
tròn mở menu nhanh (mở lưới / bảng điều khiển / thoát lưới, trạng thái từng acc,
Linh Thạch phiên, tác vụ nhanh, sự kiện sắp tới), nút đỏ khi acc gục/kẹt, bấm giữ
dừng/mở tất cả, tự ẩn sát cạnh màn hình, nhớ vị trí; nhúng sẵn tool v2.0.13.
Chi tiết: `FIX-desktop-v3.md`. Bản v2 cũ:
https://drive.google.com/file/d/1dARdCIKtOB4BHWfH0EXtujnb4Cg0jJUH/view?usp=drivesdk)

Nhấp đúp là chạy (bản portable, không cần cài). Lần đầu chạy, app chép
`config.json` mặc định vào thư mục dữ liệu người dùng
(`%APPDATA%\TuTienPixel MultiView\config.json`) — sửa proxy từng acc ở đó,
sửa xong tắt mở lại app. Windows có thể hiện SmartScreen vì file chưa ký số:
bấm "More info" → "Run anyway".

## Cách chạy (máy có Node.js)

```
cd tutienpixel-multiview
npm install
npm start
```

Chạy kiểm thử tự động (không đăng nhập game):

```
npm test
```

Kết quả kiểm ghi vào `test-result.json`.

## Cấu hình (`config.json`)

```json
{
  "accounts": [
    { "name": "Acc 1", "proxy": "" },
    { "name": "Acc 2", "proxy": "http://host:port" },
    { "name": "Acc 3", "proxy": "socks5://host:port" },
    { "name": "Acc 4", "proxy": "" }
  ],
  "cols": 2,
  "stripGameCsp": true,
  "autoUpdateTool": true
}
```

- `accounts`: 4–6 mục, mỗi mục 1 khung. `proxy` để trống = đi mạng thường.
- `cols`: số cột lưới (4 khung → 2, 6 khung → 3).
- `stripGameCsp`: gỡ CSP của trang game trong app này để tool tải được `key.txt`
  (mã khóa) từ server tool — tương đương cầu native KeyBridge của APK.
- `autoUpdateTool`: tự kiểm tra + tải bản tool mới từ server tool khi mở app
  (mặc định `true` kể cả khi config cũ chưa có mục này; đặt `false` để tắt).
  Bản đã tải lưu ở thư mục dữ liệu người dùng (`tool-downloaded.js`), mở app
  liên tiếp trong 60 giây chỉ kiểm server 1 lần.

## Đã kiểm chứng (2026-11-28, máy VM headless + xvfb, Electron v45.5.0)

- Cách ly partition: 4 khung ghi/đọc localStorage riêng, không lẫn nhau — ĐẠT.
- Proxy riêng theo session: khung 2 đặt `http://127.0.0.1:18099` → `resolveProxy`
  trả đúng proxy đó, khung 1 vẫn proxy hệ thống — ĐẠT.
- Tải trang game thật (không đăng nhập): tiêu đề "Tu Tiên Pixel Online | Game tu tiên
  pixel Việt", tool tiêm vào và hiện nút Tool (`#ttpx-fab`, nhật ký "[TTPX] nút Tool
  đã hiện (v1.96.0)") — ĐẠT.
- Cập nhật tool tự động (2026-11-28): test độc lập `test-updater.js` 11 PASS/0 FAIL —
  tải thật v1.97.0 từ server tool khi bản nhúng giả là v1.96.0 (kiểm chứng @version khớp,
  ghi nguyên tử), ca @version lệch bị từ chối, ca lỗi mạng lùi về bản nhúng, throttle 60s;
  kiểm Electron `--test`: kiểm cập nhật lúc mở app trả "đã là bản mới nhất" (v1.97.0 rồi
  v1.98.0 sau khi server lên bản mới), tool tiêm vào khung 1 hiện nút Tool — ĐẠT.
  Bản nhúng kèm app đã nâng lên v1.98.0 (md5 `8369355a…` khớp bản gốc) trước khi đóng gói lại.

## Điểm yếu / chưa kiểm

- Chưa kiểm chứng đăng nhập + chạy chế độ thật từng acc (máy này không đăng nhập
  game được — Supabase treo). Cần chạy thử trên máy thật của Bui.
- 4–6 khung Chromium cùng chạy game khá nặng RAM/CPU — nên thử 4 khung trước.
- Đã đóng gói .exe Windows portable (2026-11-28, electron-builder 26.18.0) —
  chưa kiểm chứng chạy trên Windows thật, cần Bui chạy thử.
- Proxy miễn phí hay chết/chậm với game WebSocket — app chưa có kiểm sống/tự bỏ
  proxy treo như APK; proxy chết thì khung đó không tải được game.
- Mã khóa: tool trong Electron không có GM_xmlhttpRequest, đi đường fetch thường
  (đã gỡ CSP nên qua được) — chưa kiểm chứng nhập mã thật.
