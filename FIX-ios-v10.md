# FIX iOS v10 — 2026-11-30

## Báo cáo của Bui
- 00:00 ngày 2026-11-30: "Vẫn chưa được" + ảnh v9 trên iPhone thật — game
  hiện hình ô 1+2 nhưng giao diện vẫn điện thoại (nút cảm ứng lớn), chưa
  phải giao diện máy tính 1280.
- 00:01: màn hình Đăng nhập từng ô không có phần Lưu rõ; bàn phím che màn
  hình không thoát được.
- 00:01: proxy chưa có tự động tìm proxy miễn phí.
- 00:03: thêm bảng chọn nhanh chế độ tool dạng nút tròn nổi, menu tròn
  (mẫu ảnh 00:04: nút X xanh giữa, nút trắng vòng quanh, nền mờ), áp tất
  cả các ô hoặc từng ô.
- 00:05: tắt màn hình thì nhấp nhẹ định kỳ để game luôn chạy.

## Cơ chế (đọc mã client + mã v9 trước khi vá)
- Game chốt cỡ canvas + bố cục theo `window.innerWidth` (Renderer.resize);
  meta viewport đặt bằng JS sau tải không được WebKit áp lại ổn định trên
  máy thật (meta `width=device-width` trong HTML game thắng), innerWidth
  vẫn ~390 → giao diện điện thoại. v4 ghim scale vào meta, v7 giả lập
  matchMedia+screen, v9 bỏ observer — đều sửa ở tầng meta nên hụt.
- `Quality.phone` = matchMedia("(pointer: coarse)") + min(screen) <= 500
  (khóa 30fps + hạ đồ họa); `Input.mode` touch do detectTouch() —
  tool cần nút cảm ứng nên giữ ontouchstart, chỉ tắt Quality.phone bằng
  giả lập matchMedia/screen như trước.

## Đã sửa
1. **Giao diện máy tính 1280 ở tầng native** (AccountWebView.swift): bỏ
   autoresizingMask, anchorPoint (0,0), khóa scrollView zoom=1;
   `applyDesktopViewport()` = khung nội bộ webview rộng đúng 1280pt
   (bounds 1280 × cellH/scale) + transform scale=cellW/1280 → innerWidth
   luôn 1280 bất kể meta. `assertViewportMeta()` dự phòng width=1280
   scale=1, gọi ở didCommit/didFinish.
2. **Màn hình Tự đăng nhập** (ProxySettingsViewController.swift): thanh
   đầu cố định Đóng (trái) + Lưu (phải, bold) luôn thấy; nội dung cuộn
   theo bàn phím (contentInset), chạm ngoài ẩn bàn phím, tự cuộn tới ô
   đang nhập. Giữ lưu Keychain `ttpx.autologin` slot.N.user/pass.
3. **Proxy Tự động** (ProxyPool.swift mới + SlotForm): 6 nguồn GitHub mở
   (proxifly http+socks5, TheSpeedX http+socks5, monosans http+socks5),
   kiểm sống bằng NWConnection CONNECT tới tutienpixel.online:443 +
   game.tutien2d.online:443, mỗi ô một proxy khác nhau, chọn độ trễ thấp
   nhất; nút "Tìm proxy miễn phí" điền form, bấm Lưu áp dụng. Lưu chế độ
   ở UserDefaults `ttpx.slot.N.proxyAuto`.
4. **Menu tròn Tool** (ToolModeRadialMenu.swift mới + ViewController):
   nút tròn nổi "Tool" 56pt kéo được; chạm → nền mờ, nút X xanh giữa, 18
   nút chế độ trắng xếp 2 vòng; chọn phạm vi Tất cả các ô / Từng ô; áp
   qua `window.__ttpxTool.<startX>()` (tool phơi `window.__ttpxTool =
   __ttpxApi`, kiểm ở dòng 25928 của tool v2.0.42).
5. **Chạm nhẹ định kỳ**: trong `heartbeatPoke()` (nhịp tim 25s) — chỉ khi
   trang ẩn, chạm đúng tâm canvas (camera bám nhân vật → coi như đứng
   yên). GIỚI HẠN: iOS tắt màn hình đóng băng trang thì chạm không tới
   game — cách chắc vẫn là giữ màn hình sáng.
6. Version 1.8(9) → 1.9(10); workflow tag ios-v10.

## Kết quả dựng
- GitHub Actions run 16 success, release `ios-v10-16`.
- IPA: `TuTienPixel-2026-11-30-v10-unsigned.ipa` 709.918 byte, md5
  `a9e073c0323df442a5e308daa574d05e`, Info.plist version 1.9 build 10.
- Drive: https://drive.google.com/file/d/1WX3K2-Se2LoravyADi4x8pEF5UCzWf1V/view?usp=drivesdk
- ios-app.json đã lên build 10 (commit da4f56f, nhánh tutienpixel-host).

## Trạng thái
Đã dựng, chờ iPhone thật của Bui kiểm: giao diện máy tính hiện trọn mỗi
ô; nút Lưu/Đóng màn hình đăng nhập + bàn phím không che; proxy Tự động
tìm + áp dụng; menu tròn Tool áp chế độ tất cả/từng ô; tắt màn hình 10–15
phút xem phiên còn chạy (chạm nhẹ chỉ ăn khi trang chưa bị đóng băng).
