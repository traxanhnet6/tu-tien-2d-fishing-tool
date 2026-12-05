# Khe nạp mã gốc 00GameDevs (chưa có mã gốc)

Thư mục này dành cho mã hiệu ứng Three.js GỐC tải từ 00GameDevs
(https://00gamedevs.com/en/ — "Exported assets are free to use commercially
and modify", truy cập 2026-12-06).

**Hiện tại thư mục này TRỐNG (chỉ có README này).** Lý do: trang hiệu ứng là
JS-driven, phải dùng trình duyệt thật bấm Download/Copy mới lấy được mã gốc;
phiên làm việc dựng lớp VFX này không có trình duyệt thật, nên lớp hiệu ứng
hiện tại trong `../engineHtml.js` là canvas 2D TỰ VIẾT lấy cảm hứng theo
nhóm/tên hiệu ứng của 00GameDevs — chưa phải mã gốc.

## Cách thay mã gốc sau này

1. Dùng trình duyệt thật vào https://00gamedevs.com/en/, mở từng hiệu ứng,
   bấm Download/Copy để lấy tệp module Three.js (mỗi hiệu ứng là một module
   ES, mặc định export `createVFX(options)`, phụ thuộc `three@0.187.0`).
2. Đặt các tệp đã tải vào thư mục này, giữ nguyên tên tệp gốc.
3. Nạp trong WebView: engine hiện tại là canvas 2D. Để chạy mã gốc cần thêm
   một lớp canvas WebGL (Three.js) chồng lên canvas 2D trong `engineHtml.js`,
   render cùng khung hình rồi hợp nhất khi chụp khung xuất video.
4. API đăng ký đã chừa sẵn phía canvas 2D: `window.LV.registerVfx(kind, fn)`
   với `fn(ctx, lt, p, style, shot)` — hàm đăng ký sẽ được gọi thay cho hàm
   vẽ nội bộ cùng `kind` (kind theo `CANVAS_VFX_KINDS` trong `../vfxCatalog.js`).
   Với mã gốc Three.js, hàm đăng ký đóng vai trò cầu nối: cập nhật hiệu ứng
   Three.js theo `lt` (giây trong cảnh) và vẽ kết quả WebGL lên canvas 2D.
5. Sau khi thay, cập nhật `VFX_SOURCE.originalCodeIncluded` trong
   `../vfxCatalog.js` và ghi nguồn từng tệp tại đây.
