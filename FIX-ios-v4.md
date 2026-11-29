# FIX-ios-v4 — Hiện trọn game vừa khung như APK + giảm nóng máy lúc mở

**Ngày:** 2026-11-29 · **Lệnh:** Bui báo 10:32 ngày 2026-11-29: (1) app iOS không hiện trang vừa khung như APK; (2) mới vào đã nóng máy.

## Bản dựng
- `TuTienPixel-2026-11-29-v4-unsigned.ipa` — 509.763 byte, md5 `c2916aec85155014073900a7ac905530`
- Drive: https://drive.google.com/file/d/16RvwICQrHnYPsH53bl5rlnxPCnJAC8N3/view?usp=drivesdk (md5Checksum khớp đĩa)
- GitHub Release: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/tag/ios-v4-9 (Actions run 9 success, commit `eeeee2a`)
- Version 1.3 (build 4). Kiểm IPA trên đĩa: đủ khóa Info.plist (CFBundleIdentifier = com.traxanhnet.tutienpixel, version 1.3/4, UIBackgroundModes = audio), binary Mach-O arm64, có `pip-blank.mp4` + tool dự phòng.

## Nguyên nhân (đọc mã v3)
1. **Không vừa khung:** meta viewport v3 thiếu `minimum-scale` → WebKit kẹp initial-scale ở mức tối thiểu mặc định (~0,25). Ô ~195pt cần scale 0,152 bị kẹp lên 0,25 → trang rộng 320pt trong ô 195pt → cắt phải + cuộn ngang. Meta cũng chỉ áp sau khi trang tải xong nên canvas game có thể đã chốt cỡ sai từ đầu.
2. **Nóng máy lúc mở:** shim rAF khởi đầu `__ttpxRafMs = 0` (đầy đủ 60fps) ở documentStart; native chỉ đặt nhịp bóp ở didFinish → suốt lúc tải trang, mọi ô (4–6 webview) vẽ đầy đủ cùng lúc. Các ô cũng tải game đồng thời ngay khi mở app.

## Đã sửa — vừa khung như APK v29
- Meta thêm `minimum-scale=<scale>`: ghim tỉ lệ = bề rộng ô ÷ 1280 (cả minimum + maximum = scale), hiện trọn bề ngang game thu vừa ô, không cắt, không cuộn ngang — tương đương APK v29 setInitialScale.
- Tiêm meta ngay documentStart (WKUserScript, scale tính từ innerWidth lúc chưa có meta) để game chốt cỡ canvas đúng ngay từ đầu; native vẫn áp lại theo bề rộng ô thật ở layout/didFinish + phát sự kiện `resize` sau khi áp.

## Đã sửa — giảm nóng máy ngay từ lúc mở (số nhịp để Bui chốt sau)
- Nhúng sẵn nhịp rAF ban đầu vào shim từng ô: ô chưa chọn bóp **200ms (~5fps)** ngay từ khung hình đầu tiên (v3: 100ms nhưng chỉ từ didFinish), ô đang chọn chạy đầy đủ.
- Lưới thu nhỏ: mọi ô **1000ms (~1fps)** — vẽ gần như dừng hẳn nhưng vòng game còn sống để acc nền không đứng. Shim cũng hỗ trợ nhịp <0 = tạm dừng vẽ hẳn nếu Bui muốn đóng băng hoàn toàn khi thu nhỏ.
- Tải các ô lệch nhau **400ms/ô** (ô 1 tải ngay, ô sau chậm dần) để 4–6 webview không cùng tải game một lúc.
- Nhịp kiểm tra cập nhật tool giữ nguyên **300s** (nút "Cập nhật tool" vẫn kiểm ngay).

## Cách Bui kiểm lại
1. Xóa IPA v3 trong ESign, nhập IPA v4 → ký → cài đè.
2. Mở app: mỗi ô hiện trọn bề ngang game thu vừa ô (không bị cắt phải, không phải kéo ngang), giống APK.
3. Để app chạy 5–10 phút: máy đỡ nóng hơn v3 rõ rệt (ô chưa chọn vẽ ~5fps ngay từ đầu).
4. Chạm một ô → ô đó viền xanh chạy đầy đủ; thu nhỏ lưới → các ô vẽ ~1fps, mở lại lưới chạy tiếp.

Chưa kiểm chứng trên iPhone thật — chờ Bui cài thử.
