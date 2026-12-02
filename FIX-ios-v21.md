# FIX IPA v21 — nút Hẹn giờ riêng trên thanh trên như APK (Bui lệnh 15:04 ngày 2026-12-02: "Thêm nút hẹn giờ như trong bản apk")

## Đã làm (IPA v21)
1. `ViewController.swift`: thêm `henGioButton` ("Hẹn giờ") vào hàng nút thứ 4 cạnh Cài đặt tổ đội (5 nút chia đều) + `openHenGioSettings()` — mở màn hình Cài đặt tổ đội với `startAtHenGio = true`, Lưu áp cài đặt tổ đội + hẹn giờ xuống tool từng ô qua cầu native (`applyHenGio` → `window.__ttpxTool.htSet`, tool v2.0.67+); không tự chạy chế độ nào (chỉ áp cài đặt, như APK). Ô tải lại tự áp lại hẹn giờ đã lưu (`AccountWebView.didFinish`, cơ chế v17).
2. `PartySettingsViewController.swift`: thêm `startAtHenGio` — mở từ nút Hẹn giờ thì tiêu đề thanh đầu là "Hẹn giờ" và `viewDidAppear` cuộn thẳng tới mục Hẹn giờ (neo = tiêu đề "Hẹn giờ", một lần). Mục Hẹn giờ giữ nguyên v17/v18: bật/tắt + khung Từ–đến từng chức năng + khung riêng Luyện Khí/Trúc Cơ, lưu bền `ttpx.hengio.v1`; 4 nhóm luôn bật (Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội) chỉ hiện ghi chú.
3. Nâng version: MARKETING_VERSION 2.9 → **3.0**, CURRENT_PROJECT_VERSION 20 → **21**; workflow tag release `ios-v21-`.
4. Nhúng tool **v2.0.90** (thay v2.0.87): `TuTienPixel/tool-fallback.user.js` = bản 2.0.90 đang live.

## Kiểm chứng
- test-v21-flow.mjs: **26 PASS / 0 FAIL** (kiểm tĩnh: phiên bản, tag workflow, tool nhúng 2.0.90, nút Hẹn giờ + nối openHenGioSettings + hàng 4, openHenGioSettings đặt startAtHenGio + áp htSet + không tự chạy chế độ, hồi quy nút Cài đặt tổ đội v16/v17, cuộn viewDidAppear, cầu htSet còn nguyên).
- test-v20-flow.mjs trên cây v21: 15 PASS / 4 FAIL — 4 FAIL đều là số phiên bản/tag/tool nhúng đã nâng có chủ đích ở v21 (2.9→3.0, 20→21, ios-v20→ios-v21, tool 2.0.87→2.0.90); toàn bộ kiểm tính năng v20 vẫn PASS.
- Biên dịch thật: GitHub Actions (macos-latest, xcodebuild unsigned) khi push nhánh `tutienpixel-ios` — xem mục Kết quả dựng bên dưới.
- **Chưa kiểm chứng máy thật — đã dựng, chờ Bui ký + cài thử.** Không biên dịch Swift trên VM Linux được.

## Kết quả dựng
- GitHub Actions run `46838158801` (head `e2e62d1`, run_number 28): **completed / success** — biên dịch Swift thật trên macos-latest OK.
- Release `ios-v21-28`: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v21-28/TuTienPixel-unsigned.ipa
- IPA đã tải về đối chiếu: `builds/TuTienPixel-2026-12-02-v21-unsigned.ipa` 936.866 byte, md5 `b0f12ed23bb879c2ad10e292fc7c8e12`; trong IPA: version **3.0 (21)**, bundle `com.traxanhnet.tutienpixel`, tool nhúng **v2.0.90** (md5 `08587e35d3125929999e0eca0b673021` khớp bản live); binary có `openHenGioSettings`/`startAtHenGio` + chuỗi "Hẹn giờ" (5 lần).
- Drive: https://drive.google.com/file/d/1l4wC8biIf88VWYDnhrYA3ZsGCAUeZw-j/view?usp=drivesdk (md5 trên Drive khớp đĩa, đã mở quyền "ai có link đều tải được").
- `ios-app.json` build 21 (version 3.0) đã push host (commit `f6d2e8b`) + kiểm live — app cũ mở lên sẽ tự báo bản mới.

## Cách Bui kiểm lại trên máy thật
1. Ký + cài IPA v21 (đè bản cũ, giữ dữ liệu ô).
2. Thanh trên hàng dưới cùng có nút **Hẹn giờ** cạnh Cài đặt tổ đội → bấm: màn hình mở thẳng tới mục Hẹn giờ (tiêu đề "Hẹn giờ").
3. Bật một chức năng + đặt khung giờ → Lưu → dòng trạng thái hiện "Hẹn giờ: đã áp cho N ô"; chạy chức năng đó ngoài khung thì tool chờ tới khung kế (nhật ký tool ghi rõ).
