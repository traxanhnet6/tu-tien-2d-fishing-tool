# PC v17 (1.17.0) — nhấn lệnh tổng Auto Farm bị khóa mã (Bui báo 18:08 ngày 2026-12-02)

Đợt sửa khóa phía app (tool đã sửa ở v2.1.0 — xem
`~/workspace/tutienpixel-client/FIX-v2.1.0.md`).

## Cơ chế gốc (tóm tắt)

Tool đã mở khóa nhưng bảng dựng sau lúc boot vẫn hiện ô nhập mã bật +
"Đang khóa" cứng (tool không đồng bộ DOM khi thoát sớm) → app đọc DOM
kết luận locked oan → áp mã (ghi đè `ttpx_key_v1` mất cờ `verified`) +
bấm Mở khóa → tool tải lỗi/mã app cũ là khóa luôn phiên đang mở.

## Đã sửa (`main.js`)

- Cầu lệnh `toolModeBridgeJs`: bước kiểm khóa đọc
  `__ttpxTool.state().keyUnlocked` (tool ≥2.1.0) trước; tool cũ không
  có trường này thì lùi về đọc DOM như trước.
- `KEY_APPLY_JS`: kiểm đã mở khóa qua API trước khi ghi localStorage;
  giữ nguyên bản ghi cũ nếu cùng mã + cùng ngày VN (không làm mất
  `verified`).
- **version 1.17.0**, artifact `TuTienPixel-MultiView-2026-12-02-v17.exe`.
- Tool nhúng **2.1.0** (md5 `70b773f11ac91861287dace41f88cc8c`).

## Kiểm chứng

- `test-v17-keystate.mjs`: **14 PASS / 0 FAIL** (gồm ca tái hiện lỗi
  18:08: tool đã mở khóa + DOM nói dối → `already`, không bấm mở khóa
  lại, bản ghi verified giữ nguyên).
- Hồi quy: `test-v16-bridge` 95 PASS / 2 FAIL (2 FAIL là ghim phiên bản
  1.16.0/v16 cũ); `test-v14-keycode` 54 PASS / 5 FAIL (ghim phiên bản
  cũ); `test-proxy-pool` 15/0; `node --check main.js` đạt.
- Dựng `npm run dist`: lần 1 OOM ở bước nén 7zip (RAM máy chung), dừng
  gradle daemon rồi dựng lại đạt.
- Exe: `dist/TuTienPixel-MultiView-2026-12-02-v17.exe` (110.805.952
  byte), md5 `002064d845b22160461f759d246c429a`; đối chiếu app.asar:
  version 1.17.0, tool 2.1.0, có sửa `keyUnlocked` + giữ bản ghi cũ.

## Tải lên — CHƯA XONG

- Drive đầy quota (403 storageQuotaExceeded, đã biết từ đợt IPA v23).
- Lượt tải kho Muse bị ngắt giữa chừng (dịch vụ khởi động lại, kết quả
  không rõ — không tải lại theo luật).
- Host `pc-app-version.json` **giữ nguyên 1.15.0** (link Drive v15 còn
  tải được) — chỉ cập nhật khi exe v17 có link tải thật. Exe sẵn trên
  đĩa tại đường dẫn trên, chờ Drive có chỗ hoặc quyết định tải lại.

## Giới hạn chưa kiểm chứng máy thật

Chưa chạy thật trên Windows. Cần Bui thử: tool đã mở khóa → nhấn lệnh
tổng Auto Farm → tool chạy, không khóa lại. App cũ (v15/v16) với tool
2.1.0 cũng hết lỗi nhờ tool đã đồng bộ DOM đúng trạng thái.
