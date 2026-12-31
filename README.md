# Solare Touch — điều khiển màn hình PC/VPS bằng cảm ứng

App iPhone (IPA) + Android (APK) xem màn hình máy Linux/VPS và chạm điều khiển
như chuột thật, đủ chơi game: chạm = click, kéo = giữ chuột kéo, nhấn giữ =
chuột phải, chạm 2 ngón = chuột phải, vuốt 2 ngón = cuộn, chụm 2 ngón =
phóng to vùng màn hình (máy chủ cắt vùng, nét hơn), chạm đúp = phóng 2x,
kéo 2 ngón khi đang phóng = dời vùng, bàn phím + phím đặc biệt.

## Nhiều máy
Nút **🖥 Máy**: danh sách máy đã lưu, thêm/sửa/xoá, chạm là nối. Mỗi máy gồm
tên, IP Tailscale, cổng, mật khẩu. Mặc định sẵn máy Solare.

## Máy chủ (mỗi PC/VPS Linux một bản)
Cần: màn hình X11 (Xvfb hoặc desktop), Tailscale cùng tài khoản với điện thoại.
Cài: `bash server/install.sh [mật-khẩu]` — chỉ nghe trên IP Tailscale, cổng 6081.
Máy Windows chưa hỗ trợ (dùng RealVNC như cũ).

Server v2.1.0 (mọi endpoint trừ `/health` cơ bản đều cần token `X-Token` hoặc `?token=`):

- `GET /health` — `{ok, version, w, h, x}`; kèm token thì thêm stats như `/stats`.
- `GET /stats` — cpu%, RAM dùng/tổng MB, load 1/5/15, uptime, số client stream, fps stream gần nhất, đĩa trống MB.
- `GET /stream?x&y&w&h&out&fps&q` — MJPEG cắt vùng (như cũ, latest-frame-only).
- `GET /snapshot?x&y&w&h&out&q` — 1 khung JPEG.
- `POST /input` — sự kiện cũ `move/down/up/click/wheel/key/text` + mới `keydown/keyup {key}`,
  `combo {keys:[...]}` (giữ phím trước, bấm phím cuối), `dblclick {x,y,button}`,
  `macro {events:[{delayMs,event}]}` (trần 200 sự kiện / 60 giây delay, chạy tuần tự),
  `clipboard {text, typeText:true}` (lưu clipboard, `typeText` thì gõ ra; lưu ý không dùng
  field `type` cho cờ này vì `type` là tên sự kiện).
- `GET /clipboard` → `{text, source}` (xclip/xsel nếu có, không thì bản đã lưu);
  `POST /clipboard {text, type}` (`type:true` = gõ ra màn hình).
- File: `POST /file?name=...` body thô (trần 50MB) lưu vào `~/solare-touch-files`,
  `GET /files` danh sách `{name,size,mtime}`, `GET /file?name=...` tải xuống.
- Lịch hẹn: `POST /schedule {delaySec:0..86400, event}` → `{id}`, `GET /schedules`,
  `POST /schedule/cancel {id}`. Event là sự kiện input hoặc `{type:"restart",service}`.
- `POST /restart {service}` — chỉ `solare-touch`/`multiview`/`x11vnc` (systemctl restart,
  không reboot máy; restart chính nó thì trả lời trước, 1 giây sau mới restart).
- `GET /log` — nhật ký vòng 200 dòng có timestamp (`lines` + `entries`).
- `GET /ocr?x&y&w&h` — OCR vùng bằng tesseract (vie+eng nếu có), trả `{text, words:[{text,x,y,w,h}]}`
  tọa độ màn hình gốc; máy chưa có tesseract trả 501 `no-tesseract`.
- `GET /audio` — 501: Xvfb không có âm thanh.
- Màn cảm ứng Linux trực tiếp: app gửi `touchdown/touchmove/touchup/touchcancel/touchtap`
  theo tọa độ tuyệt đối của ngón tay; `swipe {x,y,x2,y2,durationMs}` vuốt mượt qua các điểm trung gian.
  Chạm = click, kéo/vuốt = giữ kéo, giữ lâu/2 ngón chạm = chuột phải, 2 ngón vuốt = cuộn,
  chụm = phóng vùng, vòng chạm hiện tại ngón tay. X11 chỉ có một con trỏ nên không đa chạm
  hai nút game cùng lúc.
- Chat Hermes trong app: `POST /hermes/chat {message}` → job, `GET /hermes/status?id=...`
  lấy câu trả lời, `GET /hermes/history`, `POST /hermes/clear`. Hermes chạy trực tiếp trên
  máy Linux/VPS đó (nếu có `hermes` trong PATH/`~/.local/bin`), trả lời ngay trong app,
  không cần mở Telegram.

## Dựng app
GitHub Actions nhánh `solare-touch`: job iOS dựng IPA unsigned (ký AltStore/
SideStore), job Android dựng APK ký debug (cài thẳng).

## Bản 2.0.0 — thêm tất cả tính năng gợi ý
Khung 1–6/lưới/toàn màn, joystick WASD + nút skill H/J/K/L/Space kéo dời lưu vị trí,
chỉ xem/trackpad/khóa kéo/chuột giữa/click đúp, cử chỉ 3 ngón, chụp + ghi màn hình MP4,
PiP, clipboard 2 chiều, Ctrl+C/V/X + Alt+Tab, macro ghi/phát, hẹn giờ, phát lệnh mọi máy,
4 phím tắt tùy chỉnh, giám sát CPU/RAM/load/đĩa/ping + tự hạ chất lượng/pin thấp,
cảnh báo rớt mạng, sao lưu/nhập cấu hình JSON, kiểm tra cập nhật, chat Hermes, báo lỗi/nhật ký,
giọng nói vi-VN gửi chữ, AI OCR nhận diện nút bấm đúng vị trí + cảnh báo boss,
khóa FaceID/vân tay, đêm/sáng, rung, khóa xoay ngang, lịch sử máy, tải file lên/xem danh sách,
tay cầm/chuột/bàn phím rời/bút, throttle move 30ms. Android có thêm widget màn hình chính.
Giới hạn trung thực: iOS không widget (app 1 file không extension); âm thanh game không có
vì màn Xvfb không tiếng (máy chủ trả 501); ghi hình không tiếng.

## Bản 2.1.0 — Hermes trong app + màn cảm ứng Linux
Chat Hermes ngay trong Solare Touch (lịch sử, hỏi nhanh 6 khung/farm rùa/máy Solare, xoá lịch sử),
Hermes trên máy Solare trả lời trực tiếp trong app. Màn hình Linux thành màn cảm ứng trực tiếp:
chạm đâu tới đó, kéo/vuốt/chụm/giữ lâu/2 ngón, vòng chạm tại ngón tay.

## Bản 2.2.0 — tự nối không cần Tailscale + sửa chạm không điều khiển
Nguyên nhân chạm chết 31/12/2026: máy chủ khởi động lại lúc CPU quá tải,
lệnh lấy IP Tailscale hết hạn 5 giây nên server nghe nhầm 127.0.0.1:6081,
điện thoại không tới được (stream/chạm/chat cùng chết) mà app nuốt lỗi im
lặng. Sửa: server nghe 0.0.0.0 nhưng chỉ nhận client loopback/Tailscale
(100.64/10), log mọi touchdown/touchup; app không khôi phục mode Chỉ
xem/Trackpad qua lần mở, gesture không còn delay/huỷ touchesEnded, gửi
input tuần tự đúng thứ tự down→move→up và báo ngay khi chạm không tới máy.
Tự nối: cloudflared quick tunnel trên máy chủ (systemd `solare-tunnel`)
mở HTTPS công khai tới 127.0.0.1:6081, `tunnel-publish.py` đăng URL
trycloudflare mới nhất lên topic ntfy riêng; app đọc khi mở/mất kết nối
rồi nối thẳng HTTPS — điện thoại không cần app Tailscale. Mọi endpoint
vẫn cần token. Đường Tailscale IP cũ vẫn dùng được khi thêm máy thủ công.
