# FIX IPA v20 — GM_info hiện phiên bản tool thật (Bui báo 14:24 ngày 2026-12-02: trong game hiện 'vios1')

## Lỗi
Bảng tool trong game hiện **'vios1'** thay vì phiên bản tool thật. Nguyên nhân: `TuTienPixel/AccountWebView.swift` (dòng 930 cũ) đặt cứng `window.GM_info = { script: { name: 'TuTienPixel iOS', version: 'ios1' } }` — bảng tool trong game đọc `GM_info.script.version` nên hiện 'ios1'.

## Đã làm (IPA v20)
1. `gmShimJS` đổi từ `static let` đặt cứng thành `static func gmShimJS(toolVersion: String)`: `GM_info.script.version` nội suy `safeVersion` = `ToolManager.shared.toolVersion` (suy từ `@version` thật trong JS tool đã tải/nhúng — cơ chế có sẵn từ v5). `safeVersion` thoát backslash + nháy đơn trước khi nội suy vào JS. Chỗ dùng (dòng 115) truyền `ToolManager.shared.toolVersion`.
2. Nâng version: MARKETING_VERSION 2.8 → **2.9**, CURRENT_PROJECT_VERSION 19 → **20**; workflow tag release `ios-v20-`.
3. Nhúng tool **v2.0.87** (thay v2.0.86): `TuTienPixel/tool-fallback.user.js` = bản 2.0.87 đang live.

## Kiểm chứng
- test-v20-flow.mjs: **19 PASS / 0 FAIL** (kiểm tĩnh: phiên bản, bỏ 'ios1' đặt cứng, gmShimJS nhận toolVersion + nội suy safeVersion + thoát ký tự, ToolManager suy @version thật, hồi quy proxy 1 nút v19, mô phỏng GM_info.version = 2.0.87).
- test-v19-flow.mjs trên cây v20: 25 PASS / 4 FAIL — 4 FAIL đều là số phiên bản/tag/tool nhúng đã nâng có chủ đích ở v20 (2.8→2.9, 19→20, ios-v19→ios-v20, tool 2.0.86→2.0.87); toàn bộ kiểm tính năng v19 vẫn PASS.
- Biên dịch thật: GitHub Actions (macos-latest, xcodebuild unsigned) khi push nhánh `tutienpixel-ios` — xem mục Kết quả dựng bên dưới.
- **Chưa kiểm chứng máy thật — đã dựng, chờ Bui ký + cài thử.** Không biên dịch Swift trên VM Linux được.

## Kết quả dựng
- (cập nhật sau khi Actions chạy xong: run id, release, md5 IPA tải về đối chiếu, tool nhúng trong IPA)

## Cách Bui kiểm lại trên máy thật
1. Ký + cài IPA v20 (đè bản cũ, giữ dữ liệu ô).
2. Mở game trong app → bảng tool trong game hiện đúng phiên bản tool thật (vd **v2.0.87**) thay vì 'vios1'.
3. Tool tự tải bản mới hơn (nếu có) → mở lại game, bảng tool hiện phiên bản mới tương ứng.
