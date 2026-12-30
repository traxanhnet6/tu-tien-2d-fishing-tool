# PROGRESS — App desktop nhiều khung nhìn (Electron) cho Tu Tiên Pixel
- [x] Kiểm đĩa: df 47G trống, probe ghi 2G OK (2026-11-28)
- [x] Môi trường: node v24.22.1, npm 10.9.4, có xvfb-run/Xvfb, không có DISPLAY (VM headless)
- [x] Kiểm mạng tới npm registry + GitHub releases: đều 200 OK qua proxy
- [x] Cài Electron v45.5.0 (dự án 289M + cache 119M)
- [x] Viết main.js: 4 WebContentsView, partition riêng, setProxy riêng, tiêm tool v1.96.0, gỡ CSP domain game
- [x] Chạy thử headless (xvfb): cách ly partition ĐẠT, proxy riêng ĐẠT, tải trang game thật + tiêm tool hiện nút Tool ĐẠT (KHÔNG đăng nhập) — test-result.json
- [x] README.md hướng dẫn chạy + cấu hình proxy
- [ ] Chưa làm: đóng gói .exe (electron-builder), kiểm sống proxy, chạy thử đăng nhập trên máy thật của Bui
