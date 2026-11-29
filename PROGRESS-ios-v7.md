# PROGRESS iOS v7 — Sửa giao diện máy tính (23:18 ngày 2026-11-29)

- Đọc mã client game: `Quality.phone` = pointer coarse + min(screen) <= 500 (khóa 30fps + hạ đồ họa); nền tảng xếp qua maxTouchPoints; `Input.mode` qua detectTouch (ontouchstart/maxTouchPoints/pointer coarse). Trang game có meta viewport riêng `width=device-width`.
- Sửa `AccountWebView.swift`: thêm `desktopSpoofJS` (documentStart: matchMedia pointer fine/hover, maxTouchPoints 0, screen 1280x720; giữ ontouchstart để nút cảm ứng của tool còn nguyên); `viewportScriptJS` tự giữ meta bằng MutationObserver + xóa meta thừa; native áp viewport cũng xóa meta thừa; `didCommit` reset scale + áp lại viewport sau mỗi lần tải trang.
- Nâng version 1.6 (7), workflow tag ios-v7-, tool dự phòng 2.0.42. JS nhúng kiểm `node --check` đạt.
- Commit `991129b` đẩy nhánh tutienpixel-ios → Actions run 12 dựng xong, cổng ESign đạt. Tải IPA về kiểm trên đĩa: 626.452 byte, md5 `2a0df50fca7ae89ad07536a095f4bbfa`, Info.plist đủ khóa, binary arm64, mã mới có trong binary, tool dự phòng trong IPA đúng 2.0.42.
- Up Drive: https://drive.google.com/file/d/1jc0jQ-JpOgD-PcrBvZXgbi3nHf3tHFLD/view?usp=drivesdk (md5Checksum khớp đĩa).
- Cập nhật `ios-app.json` server tool lên v7 (commit `49b52ce`), đã đối chiếu bản live.
- **Chưa kiểm chứng iPhone thật — chờ Bui cài thử.**
