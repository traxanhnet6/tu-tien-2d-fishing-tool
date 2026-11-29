# PROGRESS-ios-v5 — Tự động cập nhật tool chuẩn (như APK/PC)

**Ngày:** 2026-11-29 · **Lệnh:** Bui 10:38 ngày 2026-11-29: thêm tự động cập nhật tool chuẩn cho iOS.

## Chẩn đoán cơ chế hiện tại (đọc mã v4)
1. Nhịp kiểm 300s (v3 đổi để tiết kiệm pin) + bỏ qua khi không tiền cảnh → tool mới lên server có thể chờ tới 5 phút mới thấy; app vào nền lâu thì càng trễ.
2. **Không kiểm chứng `@version` trong tệp tool tải về**: tải JS xong ghi luôn kèm chuỗi version.txt — nếu tải dở/trả sai nội dung vẫn áp.
3. **Nguy cơ kẹt bản cũ**: `toolVersion` lúc mở app đọc từ tệp `tool-version.txt` riêng, không đối chiếu `@version` thật trong JS đã lưu. Nếu tệp version ghi mới mà JS lưu cũ (ghi dở), phép so `remote == toolVersion` sẽ bỏ qua tải mãi → kẹt bản cũ vĩnh viễn.
4. Không có dấu throttle: kiểm thất bại cũng không phân biệt; nút bấm tay và nhịp tự động dùng chung một đường, không có khái niệm force.
5. ViewController: nút "Cập nhật tool" dựng lại ô 2 lần (vừa qua `onToolUpdated`, vừa tự gọi trong completion).
6. Bản dự phòng nhúng trong app vẫn là tool v2.0.15 (server đã 2.0.18).

## Kế hoạch sửa (chuẩn APK v27 / PC v4)
1. Nhịp kiểm 60s khi app tiền cảnh + kiểm ngay khi mở app + kiểm lại khi quay về tiền cảnh (didBecomeActive).
2. Dấu throttle (UserDefaults) chỉ ghi sau kiểm thành công (tải được version.txt); kiểm thất bại không ghi → nhịp sau thử lại. Nút bấm tay = force, bỏ qua throttle.
3. Kiểm chứng `@version` trong JS tải về khớp version.txt mới áp; lệch thì không áp, không ghi dấu.
4. Lúc mở app suy phiên bản từ `@version` thật trong JS đã lưu (tự chữa lệch tệp version).
5. Chặn kiểm trùng (in-flight), kiểm mã HTTP 200.
6. Áp bản mới cho mọi ô qua `onToolUpdated` (dựng lại ô, đăng nhập giữ theo data store từng ô); bỏ dựng trùng ở nút bấm tay.
7. Nâng tool dự phòng lên v2.0.18; version app 1.4 (build 5), tag release ios-v5-*.

## Tiến độ
- [x] Chẩn đoán xong (10:39)
- [x] Sửa ToolManager.swift + ViewController.swift
- [x] Nâng version 1.4 (5) + workflow tag ios-v5 + tool dự phòng 2.0.18
- [x] Đẩy GitHub (commit 644fd33) + Actions dựng xong (run 10 success)
- [x] Tải IPA về kiểm cấu trúc: đủ khóa, version 1.4/5, arm64, md5 a1da09c10679773957c332e3b48ea93e
- [x] Tải Drive (1LMfnRu0M7Eauo3dk8BsGNFuYWAj_jyYA) + đối chiếu md5 khớp
- [x] Ghi FIX-ios-v5.md
