# PC v20 (1.20.0) — thêm 2 nút Phong Địa khu đông + Farm Thảo Dược (Bui lệnh 21:57 ngày 2026-12-08)

## Đã sửa
- `main.js` `TOOL_MODES`: thêm ngay sau Auto Farm
  - `{ mode: 'phongdia', label: 'Phong Địa khu đông', api: 'startPhongDiaCrowded', btn: '#ttpx-phongdia' }`
  - `{ mode: 'thaoduoc', label: 'Farm Thảo Dược', api: 'startThaoDuocFarm', btn: '#ttpx-thaoduoc' }`
  - Bấm nút = cầu `toolModeBridgeJs` ưu tiên bấm nút bảng tool (lệnh cứng, kiểm khóa/mở khóa trước, kiểm chứng chế độ sau khi gửi) như mọi chế độ khác. Áp cho tất cả các ô hoặc từng ô qua phím nổi Tool/menu tròn.
- `main.js` `LEGACY_FN_TO_MODE`: `startPhongDiaCrowded: 'phongdia'`, `startThaoDuocFarm: 'thaoduoc'`.
- `main.js` `MODE_LABELS` + `HENGIO_MODES`: thêm 2 mục khớp (hẹn giờ được như Auto Farm).
- Danh sách riêng đã thêm khớp: `bubble.html` (TASKS, sau Auto Farm), `hengio.html` + `party.html` (HT_MODES_FALLBACK). `toolfloat.html` nhận danh sách từ main.js qua query, `toolbar.html` không có danh sách chế độ — không cần sửa.
- `package.json`: 1.20.0, artifact `TuTienPixel-MultiView-2026-12-08-v20.exe` + `...-v20-linux.AppImage`.
- Không xóa giftcode khỏi app (ngoài phạm vi). Tool nhúng giữ 2.1.0 — app tự cập nhật tool khi mở (host đang 2.1.42, đã kiểm có `startPhongDiaCrowded`/`startThaoDuocFarm` + nút `#ttpx-phongdia`/`#ttpx-thaoduoc`); 2 nút chỉ chạy sau khi tool cập nhật xong.

## Kiểm thử
- `test-v20-farmbuttons.mjs`: **18 PASS / 0 FAIL** (2 mục đúng mode/label/api/btn + vị trí sau Auto Farm, LEGACY/MODE_LABELS/HENGIO, bubble/hengio/party khớp, phiên bản/artifact v20).
- Hồi quy: `test-v18-flow` 17 PASS / 2 FAIL (chỉ phiên bản/artifact cũ); `test-toolmodes-v12` 117/12, `test-v16-bridge` 95/8, `test-v15-toolfloat` 42/12 — FAIL toàn bộ là khẳng định cũ (phiên bản, đếm 29 mục, Vận Tiêu vị trí 3, tool nhúng cũ chưa có 2 mode mới), không có FAIL logic cầu/nút cũ.
- `node --check main.js` đạt.

## Bản dựng (kiểm asar cả 2 bản: có `startPhongDiaCrowded`/`startThaoDuocFarm` + version 1.20.0)
- PC: `dist/TuTienPixel-MultiView-2026-12-08-v20.exe` — 110.815.212 byte, md5 `de2e249ca9c24487522a5d2d86eed169`
- Linux: `dist/TuTienPixel-MultiView-2026-12-08-v20-linux.AppImage` — 126.380.119 byte, md5 `748688385ed61e2b4a6300351d5e7399`
- Đã xóa bản v18 trong dist cho thoáng đĩa; giữ v19 làm bản lùi.

## Phát hành — CHƯA xong (chặn ở kênh tải)
- Drive: upload thử exe bị 403 `storageQuotaExceeded` (Drive đầy hạn mức, log `drive-upload-v20.log`).
- Muse storage: upload exe bị 413 Payload Too Large.
- GitHub Release repo traxanhnet6/tu-tien-2d-fishing-tool: `gh` trên máy chưa đăng nhập, không có đường API tạo release; git SSH chỉ đẩy được mã/manifest, tệp 110 MB vượt giới hạn tệp GitHub.
- Vì chưa có link tải bền, **chưa cập nhật manifest `pc-app-version.json`** (vẫn 1.19.0) — tránh app cũ tự tải link chết/hết hạn. Có link Drive/GitHub Release là nâng manifest 1.20.0 theo đường cũ ngay.

## PC Lite 1 Acc
- Không áp: cây `tutienpixel-pc-lite/` không có danh sách chế độ/nút app riêng (main.js chỉ tiêm tool) — 2 nút mới có sẵn trên bảng tool trong game khi tool cập nhật 2.1.42.

## Chưa kiểm chứng máy thật
- Chưa chạy trên Windows/Linux thật, chưa đăng nhập acc thật — chờ Bui tải bản v20 (khi có link) bấm 2 nút kiểm chứng.
