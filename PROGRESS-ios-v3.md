# PROGRESS-ios-v3 — Sửa nháy khi chạm màn hình + tối ưu pin

**Ngày:** 2026-11-29 · **Lệnh:** Bui báo 10:15 ngày 2026-11-29 kèm video: chạm vào màn hình là nháy nháy (ô trên lúc đen lúc hiện form đăng nhập phóng to luân phiên) + bổ sung tối ưu hoá pin.

## Chẩn đoán (đọc mã v2)
- `AccountWebView.layoutSubviews()` gọi `applyDesktopViewport()` ở **mọi** lượt layout → mỗi lần đều `evaluateJavaScript` ghi lại meta viewport (kể cả khi scale không đổi) → WebKit bố cục lại trang → nháy đen.
- Meta thiếu `user-scalable=no`/`maximum-scale` + scrollView không khóa pinch → chạm/focus ô nhập đăng nhập làm WebKit tự phóng to (focus zoom) → lượt layout kế tiếp lại ép scale về → luân phiên đen ↔ form phóng to như video.
- `contentInsetAdjustmentBehavior` mặc định → bàn phím hiện/ẩn đổi inset → thêm lượt layout → thêm lần áp scale.

## Kế hoạch sửa
1. Chỉ áp viewport khi bề rộng ô đổi thật (>2pt) + scale đổi thật (>0,001); gộp nhiều lượt layout thành 1 lần áp (async coalesce).
2. Khóa zoom: meta thêm `maximum-scale=<scale>, user-scalable=no`; tắt `pinchGestureRecognizer`; `contentInsetAdjustmentBehavior = .never`.
3. Tiết kiệm pin: shim bóp `requestAnimationFrame` — ô đang chọn đầy đủ, ô chưa chọn 100ms (~10fps), lưới thu nhỏ mọi ô 250ms (~4fps); chạm ô để chọn ô (viền xanh). Timer của tool giữ nguyên (không bóp để khỏi phá logic tool).
4. ToolManager: nhịp tự kiểm tra cập nhật 60s → 300s, bỏ qua khi app không ở tiền cảnh.
5. Nâng version 1.1 (2) → 1.2 (3); tag release ios-v3-*.
6. PiP giữ nền (bổ sung Bui 10:17 ngày 2026-11-29): `PiPManager.swift` — AVPlayer phát `pip-blank.mp4` (video đen 16x16 + tiếng lặng, lặp vô hạn) qua AVPlayerLayer 1x1 + AVPictureInPictureController (`canStartPictureInPictureAutomaticallyFromInline`), AVAudioSession .playback + UIBackgroundModes audio; nút "PiP: Bật/Tắt" trên thanh trên; ra nền tự bật PiP, về tiền cảnh tự tắt. GIỚI HẠN: iOS/WebKit vẫn có thể treo/throttle WKWebView ngoài màn hình — chờ máy thật kiểm chứng.

## Tiến độ
- [x] Chẩn đoán xong
- [x] Sửa mã (AccountWebView + ViewController + ToolManager + version + workflow) — commit 448771d
- [x] Thêm PiP giữ nền (PiPManager.swift + pip-blank.mp4 + UIBackgroundModes audio + nút PiP) — commit 0ebd59a
- [x] Đẩy GitHub nhánh tutienpixel-ios → Actions run 8 success (sha 0ebd59a)
- [x] Tải IPA về kiểm cấu trúc: đủ khóa Info.plist, version 1.2/3, UIBackgroundModes audio, binary arm64, có pip-blank.mp4; md5 d2d8923e831373115e75bc4b19b6ba31
- [x] Tải Drive (15t4VI6axN437hhZuPS08GkpMNLKVQhpA) + đối chiếu md5 khớp
- [x] Ghi FIX-ios-v3.md
