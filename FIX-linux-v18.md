# Dựng bản Linux MultiView v18 (2026-12-04)

Bui lệnh 07:31 ngày 2026-12-04: app Linux chơi được 6 acc (lưới nhiều ô, bộ chọn 1/2/3/4/6 như MultiView PC), gồm tool nhúng + tự cập nhật từ server như bản PC.

## Đã làm
- Thêm cấu hình `linux` (target AppImage, category Game, icon.png) + script `dist:linux` vào `package.json` cây MultiView (v1.18.0). Không đổi mã app, không đổi cấu hình Windows.
- Dựng: `NODE_OPTIONS="--max-old-space-size=768" npx electron-builder --linux AppImage --x64` — EXIT:0 (`build-linux-v18.log`).
- Sản phẩm: `dist/TuTienPixel-MultiView-2026-12-04-v18-linux.AppImage` — 126.376.181 byte, md5 `bd7aa2390c83d34b65b71b587ae41779`.
- Kiểm mở app trên máy này: chạy `dist/linux-unpacked/tutienpixel-multiview --no-sandbox --test` dưới xvfb — EXIT:0, kết quả ở `~/.config/tutienpixel-multiview/test-result.json`: trang game tải (title "Tu Tiên Pixel Online"), tool v2.1.30 tiêm OK + tự cập nhật từ server ("latest", server 2.1.30), 4 khung cách ly phiên, proxy riêng từng khung, hẹn giờ chạy nền, kiểm bản mới app v1.18.0 OK.
- Tải Drive: https://drive.google.com/file/d/1jaNBK5sy-_plevdP9J15VHHU5feFaZER/view?usp=drivesdk (md5 trên Drive khớp bản đĩa, `drive-upload-linux-v18.log`).

## Giới hạn
- Chưa kiểm chứng trên máy Linux thật của người dùng (mới kiểm mở app + tool tiêm trên máy dựng này; đăng nhập game từ máy này có thể treo nên không vào game).
- AppImage cần quyền chạy (chmod +x) trên máy đích; một số bản phân phối cần libfuse2.
- Bản Lite 1 Acc Linux cũng đã dựng sẵn trên đĩa (`~/workspace/tutienpixel-pc-lite/dist/TuTienPixel-Lite-1Acc-2026-12-04-v1-linux.AppImage`, md5 `3299fc989d85528e14f78e686006284b`) nhưng chưa kiểm mở/chưa tải Drive vì Bui đổi hướng sang bản 6 acc.
