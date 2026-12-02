# IPA v25 (3.4 / build 25) — nhấn lệnh tổng Auto Farm bị khóa mã (Bui báo 18:08 ngày 2026-12-02)

Đợt sửa khóa phía app (tool đã sửa ở v2.1.0 — xem
`~/workspace/tutienpixel-client/FIX-v2.1.0.md`).

## Cơ chế gốc (tóm tắt)

Tool đã mở khóa nhưng bảng dựng sau lúc boot vẫn hiện ô nhập mã bật +
"Đang khóa" cứng (tool không đồng bộ DOM khi thoát sớm) → app đọc DOM
kết luận locked oan → áp mã (ghi đè `ttpx_key_v1` mất cờ `verified`) +
bấm Mở khóa → tool tải lỗi/mã app cũ là khóa luôn phiên đang mở.

## Đã sửa (`TuTienPixel/AccountWebView.swift`)

- Cầu lệnh chính: bước kiểm khóa đọc `__ttpxTool.state().keyUnlocked`
  (tool ≥2.1.0) trước; tool cũ không có trường này thì lùi về đọc DOM.
- `applyKeyCode`: kiểm đã mở khóa qua API trước khi ghi localStorage;
  `seed()` giữ nguyên bản ghi cũ nếu cùng mã + cùng ngày VN (không làm
  mất `verified`).
- `startSnippet` của `applyTurtleParty` cùng sửa như cầu lệnh chính.
- **MARKETING_VERSION 3.4 / CURRENT_PROJECT_VERSION 25**.
- Tool dự phòng nhúng **2.1.0** (md5 `70b773f11ac91861287dace41f88cc8c`).

## Bản dựng

- GitHub Actions run 35 (commit `cd0331f`) **success**; IPA 965.928 byte:
  https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v24-35/TuTienPixel-unsigned.ipa
  (tag release ghi v24 do workflow ghim sẵn `ios-v24-<run>` — nội dung
  là build 25/3.4; đã sửa tag workflow thành v25 cho lần dựng sau).
- Drive của Bui vẫn đầy quota — IPA tải từ GitHub release như v23.
- Host `ios-app.json` đã cập nhật build 25 / version 3.4.

## Giới hạn chưa kiểm chứng máy thật

Chưa chạy thật trên iPhone. Cần Bui thử: tool đã mở khóa → nhấn lệnh
tổng Auto Farm → tool chạy, không khóa lại. App cũ với tool 2.1.0 cũng
hết lỗi nhờ tool đã đồng bộ DOM đúng trạng thái.
