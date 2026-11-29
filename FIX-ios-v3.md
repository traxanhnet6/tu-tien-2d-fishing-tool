# FIX-ios-v3 — Sửa nháy khi chạm màn hình + tối ưu pin + PiP giữ nền

**Ngày:** 2026-11-29 · **Lệnh:** Bui báo 10:15 ngày 2026-11-29 kèm video: chạm vào màn hình là nháy nháy (ô trên lúc đen lúc hiện form đăng nhập phóng to luân phiên) + bổ sung tối ưu hoá pin + bổ sung 10:17 thêm PiP giữ nền.

## Bản dựng
- `TuTienPixel-2026-11-29-v3-unsigned.ipa` — 508.690 byte, md5 `d2d8923e831373115e75bc4b19b6ba31`
- Drive: https://drive.google.com/file/d/15t4VI6axN437hhZuPS08GkpMNLKVQhpA/view?usp=drivesdk (md5Checksum khớp đĩa)
- GitHub Release: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/tag/ios-v3-8 (Actions run 8 success, commit `0ebd59a`)
- Version 1.2 (build 3). Kiểm IPA trên đĩa: đủ khóa Info.plist (CFBundleIdentifier = com.traxanhnet.tutienpixel, version 1.2/3, UIBackgroundModes = audio), binary Mach-O arm64, có `pip-blank.mp4` + tool dự phòng.

## Nguyên nhân nháy (đọc mã v2)
1. `AccountWebView.layoutSubviews()` gọi `applyDesktopViewport()` ở **mọi** lượt layout → mỗi lần đều ghi lại meta viewport qua JS (kể cả khi scale không đổi) → WebKit bố cục lại trang → nháy đen.
2. Meta thiếu `user-scalable=no`/`maximum-scale`, scrollView không khóa pinch → chạm/focus ô nhập đăng nhập làm WebKit tự phóng to → lượt layout kế tiếp lại ép scale về → luân phiên đen ↔ form phóng to như video.
3. `contentInsetAdjustmentBehavior` mặc định → bàn phím hiện/ẩn đổi inset → thêm lượt layout → thêm lần áp scale.

## Đã sửa — chống nháy
- Chỉ áp viewport khi bề rộng ô đổi thật (>2pt) **và** scale đổi thật (>0,001); gộp nhiều lượt layout liên tiếp thành một lần áp (async coalesce); không áp lại cùng giá trị.
- Khóa zoom: meta thêm `maximum-scale=<scale>, user-scalable=no`; tắt `pinchGestureRecognizer`; `contentInsetAdjustmentBehavior = .never`. Chạm vào màn không còn tải lại/vẽ lại trang.

## Đã sửa — tối ưu pin (số nhịp để Bui chốt sau)
- Shim bóp `requestAnimationFrame` (chỉ bóp rAF — vòng vẽ game; **không** bóp setTimeout/setInterval để khỏi phá logic tool):
  - Ô đang chọn (chạm ô để chọn, viền xanh): **đầy đủ** (theo vsync).
  - Ô chưa chọn: **100ms (~10fps)**.
  - Lưới thu nhỏ (bong bóng): mọi ô **250ms (~4fps)** — vẫn chạy nền trong app nhưng vẽ ít hơn hẳn (tạm dừng vẽ phần lớn cho ô ngoài màn hình).
- Tự kiểm tra cập nhật tool: **60s → 300s**, bỏ qua khi app không ở tiền cảnh (nút "Cập nhật tool" vẫn kiểm ngay).

## Đã sửa — PiP giữ nền
- `PiPManager.swift`: AVPlayer phát `pip-blank.mp4` (video đen 16x16 + tiếng lặng, 2s, lặp vô hạn bằng AVPlayerLooper) qua AVPlayerLayer 1x1 + `AVPictureInPictureController` (`canStartPictureInPictureAutomaticallyFromInline`); AVAudioSession `.playback` + `UIBackgroundModes audio`.
- Nút **"PiP: Bật/Tắt"** trên thanh trên (nhớ trạng thái qua các lần mở app). Bật PiP → ra nền tự vào PiP (kèm dự phòng chủ động bật khi sắp ra nền); về tiền cảnh tự tắt PiP.
- **GIỚI HẠN NÓI RÕ:** PiP giữ tiến trình app sống, nhưng iOS/WebKit vẫn có thể treo/throttle WKWebView khi ngoài màn hình (nhất là requestAnimationFrame của trang không hiển thị). Game chạy nền thật tới đâu phải chờ máy thật của Bui kiểm chứng — **không hứa chạy nền hoàn toàn**.

## Cách Bui kiểm lại
1. Xóa IPA v2 trong ESign, nhập IPA v3 → ký → cài đè.
2. Mở app, chạm vào ô game nhiều lần (kể cả chạm ô nhập đăng nhập, bật/tắt bàn phím): màn không còn nháy đen/phóng to luân phiên.
3. Chạm một ô → ô đó viền xanh (chạy đầy đủ), ô khác vẫn chạy nhưng vẽ chậm hơn (~10fps).
4. Bấm "PiP: Bật" → bấm Home ra nền: cửa sổ PiP đen nhỏ hiện, app không bị đóng; quay lại app PiP tự tắt. Để chạy nền 10–15 phút rồi mở lại xem nhân vật/tool còn chạy không (đây là điểm cần máy thật phán).
5. Thu nhỏ lưới (bong bóng): các ô vẫn chạy nền trong app ở nhịp ~4fps.

Chưa kiểm chứng trên iPhone thật — chờ Bui cài thử.
