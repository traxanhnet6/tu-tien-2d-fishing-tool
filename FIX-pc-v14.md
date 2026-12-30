# FIX-pc-v14 — Mã khóa tầng app PC: nhập 1 lần, tự áp cho mọi acc (2026-12-02)

Lệnh Bui 15:11 ngày 2026-12-02: thêm ô nhập mã khóa ở tầng app PC + tool tự nhập cho các acc, dựng PC v14.

## Bối cảnh kế thừa

Bản v13 (đội giao diện IPA, cùng cây) đã có ô nhập mã trên thanh trên + áp bằng cách điền `#ttpx-key-input` và bấm `#ttpx-key-unlock`, lưu `keyCode` vào config. Đợt v14 giữ nguyên phần đó và bổ sung 3 phần còn thiếu theo lệnh: ghi `localStorage ttpx_key_v1` đúng ngày VN, poll trạng thái thật từng khung (phân biệt mở/sai/hết hạn), tự áp lại mỗi lần tiêm tool. Version trên cây lúc bắt đầu là 1.12.0 (v13 chưa bump) nên đợt này bump thẳng lên **1.14.0** theo lệnh dựng v14. Tool nhúng giữ **2.0.90** (md5 `08587e35d3125929999e0eca0b673021`, khớp bản mới nhất ở `tutienpixel-client/`).

## Đã làm

- **Ô nhập mã + nút Lưu trên thanh app** (`toolbar.html`): nút "Mã khóa" mở lớp nhập mã 6 ký tự, nút **Lưu mã** (đổi từ "Áp mã" của v13). Mã lưu bền trên máy ở `appCfg.keyCode` trong `config.json` (userData khi đóng gói) — không liên quan mật khẩu game.
- **Chuẩn hóa nghiêm ngặt**: trim + viết hoa, phải đúng 6 ký tự chữ/số (`^[A-Z0-9]{6}$`). Mã thừa ký tự hoặc chứa dấu cách/ký hiệu bị từ chối kèm thông báo, không cắt ngắn thầm như bản lọc ký tự của v13 (hàm `normalizeKeyCode` cũ giữ lại cho tương thích, cổng lưu dùng `validateKeyCodeInput`).
- **Áp xuống từng khung 2 lớp** (JS tiêm `KEY_APPLY_JS` trong `main.js`):
  - (a) Ghi `localStorage ttpx_key_v1 = {key, day}` với `day` là đầu ngày VN tính bằng `Date.now()` trong khung, chép đúng công thức `vnDayStartMs(nowMs, 0)`/`keyDayKey` của tool 2.0.90 — ghi **trước** khi dựng bảng để `keyVerifySaved()` của tool tự mở khóa khi bảng dựng/tải lại.
  - (b) Nếu bảng tool đã có và đang khóa: điền `#ttpx-key-input` + bấm `#ttpx-key-unlock` (tool tự tải `key.txt` dòng 1 từ server tool để kiểm như nhập tay).
- **Poll trạng thái thật từng khung** (`pollKeyStatus`, 1s/lần, tối đa 15s/khung): phân loại nguyên văn dòng `#ttpx-key-status` của tool — `Đã mở khóa…` → mở; `Mã sai…` → sai; `Mã đã nhớ không còn khớp…` → hết hạn; `Không tải được mã ngày…` → lỗi tải mã ngày. Bỏ cách chờ cố định 4s của v13.
- **Tự áp lại mỗi lần tiêm tool**: `injectTool` gọi `applyKeyToView(index)` khi đã lưu mã, cùng mẫu tổ đội (`applyPartyToView`) và hẹn giờ (`applyHengioToView`) — mở app/tải lại khung/cập nhật tool đều tự áp. Qua 00:00 VN mã cũ hết hiệu lực: tool tự khóa lại, thanh trên báo sai/hết hạn để nhập mã mới.
- **Trạng thái trên thanh app**: nhãn nút mã khóa theo trạng thái thật các khung — `Mã khóa: Chưa nhập` / `Mã khóa: Đã mở (x/y)` / `Mã khóa: Sai/hết hạn` / `Mã khóa: Khóa`; lớp nhập mã báo rõ đã lưu + mở mấy khung, mã sai/hết hạn, hay chưa mở được khung nào. IPC `key-apply` trả `summary`, `key-status-read` trả trạng thái từng khung, kênh đẩy `key-status` giữ trường `unlocked` cũ cho tương thích.
- Version app 1.12.0 → **1.14.0**, artifact `TuTienPixel-MultiView-2026-12-02-v14.exe` (cả `build.artifactName` và `build.portable.artifactName`). **Không sửa `pc-app-version.json` trên host** — parent làm tập trung như lệnh.

## Kiểm chứng

- `test-v14-keycode.mjs` **59 PASS / 0 FAIL**: chạy thật các hàm trích từ `main.js` (chuẩn hóa/cổng 6 ký tự, ngày VN tại các mốc biên 00:00 VN, phân loại 8 dòng trạng thái nguyên văn của tool) + kiểm tĩnh JS áp mã 2 lớp, tự áp khi tiêm, IPC, nhãn toolbar, đóng gói.
- `node --check main.js` + `toolbar-preload.js` OK.
- `test-ipa-ui-v13.mjs`: 74 PASS, 2 FAIL — đúng 2 mục ghim phiên bản cũ (`app version 1.12.0`, `artifact v13`) đã bị v14 thay thế; mọi mục chức năng v13 vẫn xanh. `test-proxy-pool.mjs` 15 PASS.
- Đối chiếu trong `app.asar` của bản dựng: `package.json` version 1.14.0, `tool.user.js` @version 2.0.90 (md5 khớp cây), `main.js` md5 khớp cây, `toolbar.html` có nút Lưu mã.
- Ghi chú sự cố nhỏ trong lúc kiểm gói: lệnh `asar extract-file` chạy trong thư mục cây đã ghi đè `package.json` của cây bằng bản rút gọn trong gói; đã khôi phục đầy đủ cấu hình build (1.14.0/v14) và test xanh lại — tệp exe đã dựng trước đó không bị ảnh hưởng (md5 đối chiếu Drive khớp đĩa).

## Bản dựng

- `TuTienPixel-MultiView-2026-12-02-v14.exe` — 110.789.706 byte, md5 `298b29a7e2a6641c120002cf5e91ca86`
- Drive: https://drive.google.com/file/d/1UH3OgkHunNXc-bzOj6QNdvAfI8bBEaKR/view?usp=drivesdk (quyền ai-có-link tải được; `md5Checksum` trên Drive khớp md5 đĩa)

## Giới hạn

- **Chưa kiểm chứng Windows thật** — chưa chạy thử exe trên máy thật. Chờ Bui kiểm: mở v14 → bấm "Mã khóa" → nhập mã hôm nay → Lưu mã → nút hiện "Đã mở (x/y)" và các khung tự mở khóa; tải lại 1 khung → khung tự mở lại không cần nhập; nhập mã sai → báo "Sai/hết hạn"; đóng mở lại app trong ngày → vẫn nhớ mã.
- Khung nào đã mở khóa bằng mã cũ trong ngày (ô nhập bị tool khóa) thì mã mới chỉ áp từ lần tải lại kế tiếp — tool đã mở rồi nên không ảnh hưởng chạy trong ngày.
- Mã đổi mỗi ngày trên server tool: qua 00:00 VN phải nhập mã mới ở tầng app (app tự áp lại mã cũ sẽ bị tool báo không còn khớp — đúng thiết kế fail-closed của tool).
