# FIX iOS v7 — Sửa lại giao diện máy tính

Lệnh Bui 23:18 ngày 2026-11-29: sửa lại giao diện máy tính của app iOS.

## Bản dựng

- `TuTienPixel-2026-11-29-v7-unsigned.ipa` 626.452 byte, md5 `2a0df50fca7ae89ad07536a095f4bbfa`
- Drive: https://drive.google.com/file/d/1jc0jQ-JpOgD-PcrBvZXgbi3nHf3tHFLD/view?usp=drivesdk (md5Checksum Drive khớp đĩa)
- Version 1.6 (7); tool dự phòng nâng lên v2.0.42
- Dựng qua GitHub Actions run 12 (nhánh tutienpixel-ios, commit `991129b`), cổng ESign trong workflow đạt; kiểm lại trên đĩa: đủ khóa Info.plist, binary arm64, mã mới có trong binary
- `ios-app.json` trên server tool đã ghi bản v7 (commit `49b52ce` nhánh tutienpixel-host) — app v6 mở lên sẽ tự báo có bản mới
- **Chưa kiểm chứng iPhone thật — chờ Bui cài thử** (nhập ESign ký như các bản trước)

## Cơ chế gốc (đọc từ mã client game)

Game quyết định "điện thoại" không phải bằng bề rộng viewport mà bằng:

- `Quality.phone` = `matchMedia("(pointer: coarse)").matches` **và** `min(screen.width, screen.height) <= 500` → khóa 30fps (PHONE_FPS) + tự hạ đồ họa.
- Xếp loại nền tảng qua `navigator.maxTouchPoints` (Macintosh + maxTouchPoints>1 bị xếp iPad).
- `Input.mode` = `detectTouch()` ("ontouchstart" hoặc maxTouchPoints>0 hoặc pointer coarse) → "touch" / "keyboard".

WKWebView trên iPhone luôn báo pointer coarse + màn hình 390pt nên dù v4–v6 đã ép viewport 1280 + UA Mac, game vẫn chạy chế độ điện thoại. Ngoài ra trang game có meta viewport riêng `width=device-width` được parser chèn sau script documentStart của app và có thể đè meta 1280; và `applyDesktopViewport` bỏ qua khi bề rộng ô không đổi nên sau mỗi lần tải lại trang meta 1280 không được áp lại cho tài liệu mới.

## Đã sửa

1. **Giả lập môi trường máy tính** (`desktopSpoofJS`, documentStart, trước mọi mã game): bọc `matchMedia` (pointer: coarse → false, pointer: fine → true, hover: none → false, hover: hover → true), `navigator.maxTouchPoints` = 0, `screen` = 1280x720. Cố ý **không** đụng `ontouchstart` để `Input.mode` vẫn là "touch" — các nút cảm ứng Auto/Phi Hành/Chạy/Tương Tác mà tool bấm vẫn còn nguyên.
2. **Viewport 1280 tự giữ meta**: script documentStart nay dùng MutationObserver theo dõi head — meta lạ của trang game xuất hiện hoặc meta của app bị sửa/xóa là khẳng định lại + xóa meta thừa, giữ đúng một meta 1280. JS phía native cũng xóa meta thừa khi áp.
3. **Áp lại viewport sau mỗi lần tải trang**: `didCommit` reset scale đã áp rồi áp lại — hết cảnh tải lại trang là rơi về giao diện điện thoại vỡ/cắt.
4. Giữ nguyên tính năng v6: proxy từng ô, kiểm tra bản mới qua server, tự cập nhật tool 60s.

## Cách Bui kiểm lại

1. Cài v7 (ESign ký) → mở app: mỗi ô hiện trọn giao diện máy tính của game (bề ngang 1280 thu vừa ô), không cắt phải, không cuộn ngang.
2. Bấm **Tải lại** → trang tải xong vẫn giao diện máy tính như cũ (không rơi về giao diện điện thoại).
3. Xoay ngang/dọc, đổi số ô 2/3/4/6 → giao diện tự vừa lại theo ô mới.
4. Tool vẫn chạy như trước (nút Auto/Phi Hành/Chạy trong game vẫn bấm được qua tool).
5. Mở lại app v6 cũ (nếu còn) → tự báo "Có bản mới" v7.

## Điểm yếu / giới hạn

- Chưa chạy trên iPhone thật: giả lập pointer/screen cần Bui nhìn tận mắt xác nhận game đã thôi chế độ điện thoại (hết khóa 30fps — máy có thể nóng hơn ở ô đang chọn; ô chưa chọn vẫn bóp rAF 200ms như cũ).
- Nếu game vẫn hiện giao diện điện thoại ở điểm nào (ví dụ lớp cảm ứng), cần ảnh chụp màn hình của Bui để sửa tiếp đúng chỗ.
