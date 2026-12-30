# FIX-pc-v10 — Hẹn giờ theo cảnh giới Luyện Khí/Trúc Cơ cho app PC (Bui lệnh 23:22 ngày 2026-12-01)

## Lệnh của Bui
"Thêm tuỳ chọn hẹn giờ cho các chức năng ngày ngoài tổng chung cho ipa apk pc. Có thể thêm phần chọn giờ cho luyện khí và trúc cơ tích để chọn" — thêm ô tích chọn giờ riêng cho Luyện Khí và Trúc Cơ bên cạnh khung chung ở màn cài đặt; tool đọc hẹn giờ theo cảnh giới nhân vật (tích thì dùng khung riêng, không tích thì khung chung). Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội luôn bật, săn boss chỉ Trúc Cơ+ — giữ nguyên.

## Diễn giải đã áp (chờ Bui xác nhận)
- App nhúng **tool v2.0.67** (gồm toàn bộ v2.0.66 + hẹn giờ theo cảnh giới) thay vì nguyên v2.0.66, vì hẹn giờ theo cảnh giới cần tool mới mới đọc được khung lk/tc — xem FIX-v2.0.67.md (tool đã live, commit server `7e89266`).
- Khung riêng đã tích **thắng hoàn toàn** khung chung cho nhân vật đúng cảnh giới; chưa tích/không đọc được cảnh giới (Phàm Nhân) → khung chung.
- Hẹn giờ trong app dùng chung mọi khung (như v9), áp xuống từng khung qua `htSet` kèm lk/tc.

## Đã làm (PC v10)
- Mục **Hẹn giờ** trong cửa sổ Cài đặt tổ đội (`party.html`): mỗi chức năng thêm 2 hàng con "Luyện Khí:" / "Trúc Cơ:" (ô tích + 2 ô giờ Từ–đến, class `ht-lk-on/from/to`, `ht-tc-on/from/to`); nhãn khung chung thành "Chỉ chạy trong khung giờ (chung)"; nút "Tắt hẹn giờ tất cả" bỏ tích cả lk/tc; ghi chú bổ sung khung cảnh giới.
- `main.js`: `normHengioOne` mở rộng lk/tc (giờ hỏng về 00:00–23:59 như tool); `HENGIO_APPLY_JS` gửi nguyên map qua `htSet` nên lk/tc tự đi theo; đếm số chức năng đang bật hẹn giờ tính cả lk/tc.
- Giữ nguyên: cài đặt tổ đội, Tổ đội rùa, proxy từng tài khoản, tự cập nhật phần mềm qua server, cập nhật tool, nút tròn.
- Tool nhúng 2.0.60 → **2.0.67** (md5 nguồn `e202c0af198c30081c4c18735ce02d62`).
- Version app 1.8.0 → **1.9.0**; `pc-app-version.json` server tool đã lên 1.9.0 (commit `b7b23e9`, đối chiếu live qua raw.githubusercontent.com) — app cũ bấm "Bản mới" tự tải bản v10.

## Kiểm chứng
- `node --check` main.js + script trong party.html OK.
- Kiểm hàm `normHengioOne` bằng node (trích từ main.js): **3 PASS / 0 FAIL** (giữ lk/tc, giờ hỏng về mặc định, thiếu lk/tc → tắt mặc định, null → mặc định).
- Logic phía tool: `test-v2067-offline.mjs` **46 PASS / 0 FAIL** (xem FIX-v2.0.67.md).
- Đối chiếu asar sau dựng: tool `@version 2.0.67`, có `ht-lk-on` (UI khung Luyện Khí) + `htRealmKey` (tool đọc cảnh giới).
- Dựng bằng `ELECTRON_BUILDER_COMPRESSION_LEVEL=5` như v8/v9 (lượt đầu nén mặc định gần cạn RAM 398MB trống — đã dừng, dựng lại mức 5, EXIT=0).
- **Chưa chạy test Electron `--test` như v9 và chưa kiểm chứng Windows thật — chờ Bui chạy thử.**

## Bản dựng
- `TuTienPixel-MultiView-2026-12-01-v10.exe` — 113.155.006 byte, md5 `a396b73a4b84ce7f173427ab12faf412`
- Drive: https://drive.google.com/file/d/1psG_ybDxOHlZ8L7iDT4mC_Zcl_LFdh1t/view?usp=drivesdk

## Cách Bui kiểm lại trên máy thật
1. Mở app v10 (hoặc bấm "Bản mới" ở app v9 để tự tải) → Cài đặt tổ đội → mục Hẹn giờ.
2. Tích khung Trúc Cơ cho một chức năng (vd Auto Farm) + đặt giờ → "Áp dụng cho mọi khung".
3. Khung acc Trúc Cơ dùng khung Trúc Cơ; khung acc Luyện Khí không tích khung riêng thì dùng khung chung. Dòng trạng thái trên bảng tool trong game hiện khung đang áp.
4. Kiểm 4 mục Căn giờ Boss/Câu Côn Bằng/Vận Tiêu/Đại Hội vẫn chỉ có ghi chú luôn bật, không ô chọn.

## Giới hạn
- Chưa kiểm chứng Windows thật; chưa chạy test Electron `--test` lượt này (kiểm chứng gồm node --check + test hàm chuẩn hóa + test tool offline + đối chiếu asar).
