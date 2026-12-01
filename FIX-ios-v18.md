# FIX-ios-v18 — Hẹn giờ theo cảnh giới Luyện Khí/Trúc Cơ + nhúng tool v2.0.67 (Bui lệnh 23:22 ngày 2026-12-01)

## Lệnh của Bui
"Thêm tuỳ chọn hẹn giờ cho các chức năng ngày ngoài tổng chung cho ipa apk pc. Có thể thêm phần chọn giờ cho luyện khí và trúc cơ tích để chọn" — thêm ô tích chọn giờ riêng cho Luyện Khí và Trúc Cơ bên cạnh khung chung ở màn cài đặt; tool đọc hẹn giờ theo cảnh giới nhân vật (tích thì dùng khung riêng, không tích thì khung chung). Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội luôn bật, săn boss chỉ Trúc Cơ+ — giữ nguyên.

## Diễn giải đã áp (chờ Bui xác nhận)
- App nhúng **tool v2.0.67** (gồm toàn bộ v2.0.66 + hẹn giờ theo cảnh giới) thay vì nguyên v2.0.66, vì hẹn giờ theo cảnh giới cần tool mới mới đọc được khung lk/tc — xem FIX-v2.0.67.md (tool đã live, commit server `7e89266`).
- Khung riêng đã tích **thắng hoàn toàn** khung chung cho nhân vật đúng cảnh giới; chưa tích/không đọc được cảnh giới (Phàm Nhân) → khung chung.
- Cài đặt hẹn giờ ở app dùng chung mọi tài khoản, áp xuống từng ô game qua `htSet` kèm lk/tc.

## Đã làm (IPA v18)
1. **`PartySettingsViewController`**: `HenGioCfg` thêm `lk`/`tc` (struct `HenGioWin`); mỗi chức năng thêm 2 hàng con "Luyện Khí:" / "Trúc Cơ:" (công tắc + 2 ô giờ Từ–đến); `savedHenGio()` đọc lk/tc từ JSON đã lưu; `saveTapped` ghi JSON kèm lk/tc vào `ttpx.hengio.v1`. **Sửa lỗi mã mode `'duoccong'` → `'dc'`** (mã canonical của tool là 'dc' — ở v17 hẹn giờ Dược Công đặt từ app không áp được vào tool).
2. **`AccountWebView.applyHenGio`**: object gửi `htSet` kèm `lk`/`tc`.
3. **Nhúng tool v2.0.67** (thay v2.0.60): `TuTienPixel/tool-fallback.user.js`.
4. Nâng version: MARKETING_VERSION 2.6 → 2.7, CURRENT_PROJECT_VERSION 17 → 18.
5. Workflow: tag release `ios-v17-` → `ios-v18-`.

## Kiểm chứng
- Push nhánh `tutienpixel-ios`: commit `8cca2d7` (mã) + `16fb47f` (tag) — GitHub Actions run 24 + 25 đều **success**.
- Release: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/tag/ios-v18-25 — asset `TuTienPixel-unsigned.ipa` 807.333 byte.
- Đã tải IPA về đối chiếu (Bui duyệt 23:41 ngày 2026-12-01): `TuTienPixel-2026-12-01-v18-unsigned.ipa` 807.333 byte, md5 `4e8fdecad0fa58299af57214be09a252`; trong IPA: version **2.7 (18)**, bundle `com.traxanhnet.tutienpixel`, tool nhúng **v2.0.67** (md5 `e202c0af198c30081c4c18735ce02d62` khớp bản live).
- Drive: https://drive.google.com/file/d/1QSN71KKVGnQYdtZlwj486jNg5W3iEuwq/view?usp=drivesdk — md5Checksum Drive khớp đĩa. `ios-app.json` đã lên **build 18** (commit `8c0dced` nhánh host).
- **Chưa kiểm chứng máy thật — chờ Bui cài thử (IPA chưa ký, cài qua AltStore/Sideloadly như các bản trước).**

## Cách Bui kiểm lại trên máy thật
1. Cài IPA v18 (đè bản cũ).
2. Mở Cài đặt tổ đội → mục Hẹn giờ: mỗi chức năng có khung chung + 2 hàng Luyện Khí/Trúc Cơ. Bật khung Trúc Cơ cho một chức năng (vd Auto Farm) + đặt giờ → Lưu.
3. Acc Trúc Cơ dùng khung Trúc Cơ; acc Luyện Khí không bật khung riêng thì dùng khung chung. Dòng trạng thái trên bảng tool trong game hiện khung đang áp.
4. Kiểm hẹn giờ Dược Công đặt từ app nay áp được (đã sửa mã 'dc').

## Giới hạn
- Chưa kiểm chứng máy thật (đã đối chiếu md5 IPA trên đĩa + Drive).
