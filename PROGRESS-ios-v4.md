# PROGRESS-ios-v4 — Vừa khung như APK + giảm nóng máy lúc mở

**Ngày:** 2026-11-29 · **Lệnh:** Bui báo 10:32 ngày 2026-11-29: (1) app iOS không hiện trang vừa khung như APK; (2) mới vào đã nóng máy.

## Chẩn đoán (đọc mã v3)
1. **Không vừa khung:** meta viewport v3 thiếu `minimum-scale` → WebKit kẹp initial-scale ở mức tối thiểu mặc định (~0,25). Ô ~195pt → scale cần 0,152 bị kẹp lên 0,25 → trang rộng 320pt trong ô 195pt → cắt phải + cuộn ngang. Thêm nữa meta chỉ áp sau khi trang tải (didFinish/layout) nên canvas game có thể đã chốt cỡ sai từ đầu.
2. **Nóng máy lúc mở:** shim rAF khởi đầu `__ttpxRafMs = 0` (đầy đủ) ở documentStart; native chỉ đặt nhịp bóp ở didFinish → suốt lúc tải trang mọi ô (4–6 webview) vẽ 60fps cùng lúc. Các ô cũng tải game đồng thời ngay khi mở app.

## Kế hoạch sửa
1. Meta thêm `minimum-scale=<scale>` (ghim tỉ lệ = bề rộng ô ÷ 1280 như APK v29 setInitialScale) + tiêm meta ngay documentStart (scale tính từ innerWidth) + phát sự kiện resize sau khi áp để canvas game chốt lại cỡ.
2. Nhúng sẵn nhịp rAF ban đầu vào shim từng ô: ô chưa chọn bóp 200ms (~5fps) ngay từ khung hình đầu, ô đang chọn đầy đủ; lưới thu nhỏ 1000ms (~1fps, vẽ gần như dừng hẳn nhưng vòng game còn sống); tải các ô lệch nhau 400ms/ô để giảm đỉnh tải lúc mở. Nhịp kiểm tool giữ 300s.
3. Nâng version 1.3 (build 4), tag release ios-v4-*, đẩy nhánh tutienpixel-ios → Actions dựng → tải IPA kiểm cấu trúc → Drive → đối chiếu md5.

## Tiến độ
- [x] Chẩn đoán xong (10:33)
- [x] Sửa AccountWebView.swift + ViewController.swift
- [x] Nâng version + workflow tag
- [x] Đẩy GitHub (commit eeeee2a) + Actions dựng xong (run 9 success)
- [x] Tải IPA về kiểm cấu trúc: đủ khóa, version 1.3/4, arm64, md5 c2916aec85155014073900a7ac905530
- [x] Tải Drive (16RvwICQrHnYPsH53bl5rlnxPCnJAC8N3) + đối chiếu md5 khớp
- [x] Ghi FIX-ios-v4.md
