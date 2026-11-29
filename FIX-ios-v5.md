# FIX-ios-v5 — Tự động cập nhật tool chuẩn (như APK/PC)

**Ngày:** 2026-11-29 · **Lệnh:** Bui 10:38 ngày 2026-11-29: thêm tự động cập nhật tool chuẩn cho iOS.

## Bản dựng
- `TuTienPixel-2026-11-29-v5-unsigned.ipa` — 518.291 byte, md5 `a1da09c10679773957c332e3b48ea93e`
- Drive: https://drive.google.com/file/d/1LMfnRu0M7Eauo3dk8BsGNFuYWAj_jyYA/view?usp=drivesdk (md5Checksum khớp đĩa)
- GitHub Release: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/tag/ios-v5-10 (Actions run 10 success, commit `644fd33`)
- Version 1.4 (build 5). Kiểm IPA trên đĩa: đủ khóa Info.plist (CFBundleIdentifier = com.traxanhnet.tutienpixel, version 1.4/5, UIBackgroundModes = audio), binary Mach-O arm64, có `pip-blank.mp4` + tool dự phòng v2.0.18.

## Nguyên nhân cơ chế cũ chưa chuẩn (đọc mã v4)
1. Nhịp kiểm 300s (v3 đổi để tiết kiệm pin) → tool mới lên server trễ tới 5 phút.
2. Không kiểm chứng `@version` trong JS tải về: tải xong ghi luôn kèm chuỗi version.txt, tải dở vẫn áp.
3. Nguy cơ kẹt bản cũ: phiên bản lúc mở app đọc từ tệp `tool-version.txt` riêng, không đối chiếu `@version` thật trong JS đã lưu — lệch tệp là phép so với server sai mãi.
4. Không có dấu throttle; nút bấm tay không có khái niệm force.
5. Nút "Cập nhật tool" dựng lại ô 2 lần (qua `onToolUpdated` + tự gọi trong completion).
6. Tool dự phòng nhúng trong app vẫn v2.0.15 (server đã 2.0.18).

## Đã sửa (chuẩn APK v27 / PC v4)
- **Nhịp kiểm 60s** khi app tiền cảnh + kiểm ngay khi mở app + kiểm lại khi quay về tiền cảnh (`didBecomeActiveNotification`).
- **Dấu throttle** (UserDefaults `ttpx.toolLastCheck`) chỉ ghi sau kiểm thành công (tải được version.txt, kể cả khi đã là bản mới nhất); kiểm thất bại không ghi → nhịp sau thử lại. **Nút bấm tay = force**, bỏ qua throttle.
- **Kiểm chứng `@version`** trong JS tải về khớp version.txt mới áp; lệch thì không áp, không ghi dấu.
- **Suy phiên bản từ `@version` thật** trong JS đã lưu lúc mở app (tự chữa lệch tệp version).
- Chặn kiểm trùng (in-flight), kiểm mã HTTP 200 cho cả hai lượt tải.
- Áp bản mới cho mọi ô qua `onToolUpdated` (dựng lại ô, đăng nhập giữ theo data store từng ô); bỏ dựng trùng ở nút bấm tay. Phiên bản tool hiện trên thanh trên ("Tool vX · N ô").
- Tool dự phòng nâng lên **v2.0.18** (md5 khớp bản trên đĩa `12ae151053b6bbbe0ad6dba0f79df183`).

## Cách Bui kiểm lại
1. Xóa IPA v4 trong ESign, nhập IPA v5 → ký → cài đè.
2. Mở app: thanh trên hiện "Tool v2.0.18 · N ô".
3. Khi có bản tool mới trên server: để app chạy tiền cảnh ~1 phút là tự cập nhật (ô tải lại, đăng nhập còn nguyên); hoặc bấm "Cập nhật tool" kiểm ngay.
4. Chưa kiểm chứng trên iPhone thật — chờ máy thật của Bui.
