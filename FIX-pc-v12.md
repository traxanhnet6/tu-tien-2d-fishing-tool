# FIX-pc-v12 — Phím nổi Tool + menu tròn chọn chức năng giống IPA (2026-12-02)

Lệnh Bui 14:43 ngày 2026-12-02: sửa giao diện app PC + APK giống IPA, thêm phím nổi chọn chức năng. IPA v20 có nút tròn nổi "Tool" + menu tròn chọn chế độ (áp cho tất cả các ô hoặc từng ô); PC v11 chưa có.

## Đã làm
- **Nút tròn nổi "Tool"** (cửa sổ frameless trong suốt, alwaysOnTop, 64×64): hiện/ẩn theo cửa sổ chính, thu lưới; kéo thả được như IPA.
- **Menu tròn 2 vòng** (620×620) giống IPA: chọn chế độ tool, phạm vi **Tất cả các ô** hoặc **Từng ô** (vòng chọn ô).
- **29 mục** khớp tool 2.0.89: Lịch trình, Auto Farm, Dược Công, Câu cá Hồ Tây, Côn Bằng, Câu Hồ Tây (nhiệm vụ), Tổ đội rùa, Huyết Xích, Săn boss, Nhiệm vụ tân thủ, Khe Nứt, Cày cấp, Rút bí tịch miễn phí, Thu thập, Đại Hội, Vạn Hoang Chiến Trường, Sỹ Sách Điện, Vận Tiêu, Chiến Bảng, Tông môn chiến, Tam Ma, Yên Lãng Sơn, Hắc Sát Giáo, Hư Thiên, Lãm Làng, Tam Lộ, Cổ vật, Gift Code, Dừng.
- **Cầu chạy**: ưu tiên hàm `window.__ttpxTool.startX`; không có thì bấm nút bảng tool `#ttpx-*` (tự dựng bảng qua `buildPanel()` nếu chưa có). Ánh xạ api/nút kiểm bằng test tĩnh trên tool 2.0.89 thật.
- Bubble (nút tròn sẵn có) mở rộng đủ chế độ + nút phạm vi Tất cả acc / Acc đang chọn.
- Tool nhúng đồng bộ **2.0.89** (md5 `f74ddd092efdc60b8342e0ad308af9ec`, đối chiếu `@version 2.0.89` trong app.asar sau khi dựng).
- Version app 1.10.0 → **1.11.0**, `pc-app-version.json` server tool đã lên 1.11.0 (commit `4ab0501`, đối chiếu live qua raw.githubusercontent.com) — app cũ bấm "Bản mới" tự tải bản v12.

## Kiểm chứng
- `test-toolmodes-v12.mjs` **121 PASS / 0 FAIL**; `test-proxy-pool` 15 PASS; `node --check` OK.

## Bản dựng
- `TuTienPixel-MultiView-2026-12-02-v12.exe` — 110.783.434 byte, md5 `6978c71c1c880fc585f3e28476e63aa6`
- Drive: https://drive.google.com/file/d/1SZYpLpLx1ieuTL4x8Km05nnFUoy4eSa9/view?usp=drivesdk

## Giới hạn
- **Chưa kiểm chứng Windows thật** — phím nổi + menu tròn chưa chạy thử trên máy thật; chờ Bui chạy thử: bấm nút Tool → menu tròn hiện → chọn 1 chế độ (vd Auto Farm) với phạm vi Tất cả các ô → các khung đang mở tự chạy chế độ đó; chọn Từng ô → chỉ ô được chọn chạy.
- Chế độ không có hàm API đi qua nút bảng tool với ngữ nghĩa thao tác tay v2.0.61 (thao tác tay tắt Lịch trình) — giống IPA.
