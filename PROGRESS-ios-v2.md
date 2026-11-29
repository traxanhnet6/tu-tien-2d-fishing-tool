# PROGRESS-ios-v2 — Sửa lỗi ESign "Có lỗi trong tệp ipa"

**Ngày:** 2026-11-29 · **Lệnh:** Bui báo 10:06 ngày 2026-11-29 nhập IPA vào ESign bị lỗi.

## Chẩn đoán (đã kiểm trên đĩa)
- IPA v1: `TuTienPixel-2026-11-29-v1-unsigned.ipa`, md5 `5b1fa9bb456217ce45e03d3786e5a3ec`.
- Cấu trúc zip: `Payload/TuTienPixel.app/` đủ binary + Assets.car + PkgInfo + icon. Binary Mach-O arm64, platform iOS (2), không phải simulator. Không có LC_CODE_SIGNATURE (chưa ký — bình thường).
- **Info.plist trong IPA THIẾU khóa bắt buộc:** CFBundleExecutable, CFBundleIdentifier, CFBundleShortVersionString, CFBundleVersion, CFBundleInfoDictionaryVersion, CFBundlePackageType.
- Nguyên nhân: `GENERATE_INFOPLIST_FILE = NO` + `INFOPLIST_FILE = TuTienPixel/Info.plist` (viết tay, thiếu khóa) → Xcode dùng nguyên file, không tự sinh khóa. ESign không đọc được Bundle ID/tên executable → báo "Có lỗi trong tệp ipa".

## Kế hoạch sửa
1. Thêm đủ khóa vào `TuTienPixel/Info.plist` (dùng $(EXECUTABLE_NAME), $(PRODUCT_BUNDLE_IDENTIFIER), $(MARKETING_VERSION), $(CURRENT_PROJECT_VERSION) — build settings đã có sẵn các giá trị này).
2. Nâng version: MARKETING_VERSION 1.0→1.1, CURRENT_PROJECT_VERSION 1→2.
3. Workflow: thêm bước kiểm Info.plist sau khi đóng gói (thiếu khóa là fail build); đổi tag release ios-v2-*.
4. Đẩy nhánh tutienpixel-ios → GitHub Actions dựng → tải IPA về kiểm cấu trúc → tải Drive → đối chiếu md5.

## Tiến độ
- [x] Chẩn đoán xong (10:0x)
- [x] Sửa Info.plist + version (commit 9901a5a)
- [x] Sửa workflow + đẩy GitHub (nhánh tutienpixel-ios)
- [x] Actions dựng xong (run 46218961875 success), tải IPA về kiểm: đủ khóa, arm64 iOS, md5 4aeb0d1c4ae10c7b9859fd7df8ea1e88
- [x] Tải Drive (1Po4xfKueyxrn1dYM5md99coz_k-wWeSk) + đối chiếu md5 khớp
- [x] Ghi FIX-ios-v2.md
