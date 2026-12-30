# FIX-pc-v15 — Phím nổi PC thiếu/khó thấy Vận Tiêu (2026-12-02)

Bui báo 17:02 ngày 2026-12-02: "Không thấy vận tiêu trong phím nổi".

## Nguyên nhân (có nhưng khó thấy)

Vận Tiêu **có sẵn** trong danh sách phím nổi — `TOOL_MODES` trong `main.js` (mode `vantieu`, nhãn "Vận Tiêu", nút `#ttpx-vt` của tool 2.0.90) và `TASKS` trong `bubble.html` — nhưng nằm ở **vị trí 18** (vòng ngoài của menu tròn). Menu tròn cũ (`toolfloat.html`, cửa sổ 620×620) xếp 29 nút 62px thành **2 vòng**: vòng trong 15 nút bán kính ~154px, khoảng cách tâm 2 nút kề nhau ~64px ≈ đúng cỡ nút 62px → các nút sát/chồng mép nhau, nhãn dài bị cắt, vòng ngoài đông nên Vận Tiêu chìm khó thấy.

## Đã sửa

- **Vận Tiêu lên vị trí thứ 3** (ngay sau Lịch trình, Auto Farm) trong cả `TOOL_MODES` (`main.js`) và `TASKS` (`bubble.html`). Giữ nguyên 26 mục còn lại, đủ 29 mục, nhãn đúng "Vận Tiêu", nút `#ttpx-vt` (tool 2.0.90 có nút này `data-mode="vantieu"`, bấm chạy `startTool('vantieu')`). Ở menu tròn mới, vị trí 3 nằm ở **vòng trong** nên thấy ngay khi mở menu.
- **Layout menu tròn 3 vòng** (`toolfloat.html`, hàm `computeRadialLayout`): tối đa 3 vòng, **cỡ nút tự co** theo bán kính khả dụng (thử từ 62px xuống, chọn cỡ lớn nhất thỏa hình học), số nút mỗi vòng **tỉ lệ chu vi vòng**, vòng ngoài lệch nửa bước để không nút nào nằm đúng đỉnh đè thanh phạm vi; chừa 52px phía trên cho thanh Tất cả/Từng ô và 36px phía dưới cho dòng gợi ý. Nhãn dài tự giảm cỡ chữ (tối thiểu 7.5px) thay vì bị cắt. Với 29 nút ở 620×620: giữ nguyên cỡ 62px, 3 vòng **5 + 10 + 14** nút (bán kính 85/160/235px), khoảng cách tâm tối thiểu **75px > 62px** (bản cũ ~64px). Vòng chọn ô ít nút (Tất cả + 4–6 ô) dùng cùng cách tính → **1 vòng**. Cơ chế phạm vi Tất cả/Từng ô + vòng chọn ô giữ nguyên.
- Version app 1.14.0 → **1.15.0**, artifact `TuTienPixel-MultiView-2026-12-02-v15.exe` (cả `build.artifactName` và `build.portable.artifactName`). Tool nhúng giữ **2.0.90** (md5 `08587e35d3125929999e0eca0b673021`). **Không sửa `pc-app-version.json` trên host** — parent cập nhật tập trung.

## Kiểm chứng

- `test-v15-toolfloat.mjs` **54 PASS / 0 FAIL**: chạy thật `computeRadialLayout` trích từ `toolfloat.html` — 29 nút đúng 3 vòng, mọi cặp tâm nút cách nhau ≥ cỡ nút (không chồng), không đè nút giữa, nằm trong cửa sổ 620×620; quét 1–29 nút không chồng/không tràn; cửa sổ 420px cỡ nút tự co vẫn không chồng; Vận Tiêu vị trí 3 + nhãn + `#ttpx-vt` có thật trong tool 2.0.90; đủ 29 mục cả 2 danh sách; cú pháp 3 tệp hợp lệ.
- `node --check main.js` OK.
- `test-v14-keycode.mjs`: 56 PASS, **3 FAIL** — đúng 3 mục ghim phiên bản cũ (1.14.0/artifact v14) đã bị v15 thay thế; mọi mục chức năng v14 vẫn xanh.
- Đối chiếu trong `app.asar` của bản dựng (giải nén ra `/tmp`, không đụng thư mục cây): `package.json` version 1.15.0; md5 `main.js`/`toolfloat.html`/`bubble.html`/`tool.user.js` khớp cây; `tool.user.js` @version 2.0.90; Vận Tiêu ở vị trí 3 trong `main.js` của gói; có hàm layout 3 vòng.

## Bản dựng

- `TuTienPixel-MultiView-2026-12-02-v15.exe` — 110.792.112 byte, md5 `ba66af7626d01b13752ada1864ead226`
- Drive: https://drive.google.com/file/d/1C5-IuDE7pAQNC9U9DKDwy8Ox2lUr27Gi/view?usp=drivesdk (quyền ai-có-link tải được; `md5Checksum` trên Drive khớp md5 đĩa)

## Giới hạn

- **Chưa kiểm chứng Windows thật** — chưa chạy thử exe trên máy thật. Chờ Bui kiểm: mở v15 → bấm phím Tool → menu tròn 3 vòng thấy rõ đủ nút, **Vận Tiêu ở vòng trong vị trí thứ 3** → bấm Vận Tiêu (Tất cả các ô và Từng ô) → các khung chạy Vận Tiêu; nhãn dài (Vạn Hoang Chiến Trường, Huyền Không Cổ Viện…) đọc được, không nút nào che nhau.
- Hình học đã chứng minh bằng tính toán trên cửa sổ 620×620; cảm giác bấm thật trên màn hình Windows vẫn cần Bui thử tay.
