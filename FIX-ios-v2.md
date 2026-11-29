# FIX-ios-v2 — Sửa lỗi ESign "Có lỗi trong tệp ipa"

**Ngày:** 2026-11-29 · **Lệnh:** Bui báo 10:06 ngày 2026-11-29 (kèm ảnh) nhập IPA v1 vào ESign bị báo "Có lỗi trong tệp ipa".

## Nguyên nhân
Info.plist trong IPA v1 **thiếu khóa bắt buộc**: `CFBundleExecutable`, `CFBundleIdentifier`, `CFBundleShortVersionString`, `CFBundleVersion`, `CFBundleInfoDictionaryVersion`, `CFBundlePackageType`. Dự án đặt `GENERATE_INFOPLIST_FILE = NO` + dùng `TuTienPixel/Info.plist` viết tay (thiếu khóa) nên Xcode dùng nguyên file, không tự sinh khóa. ESign không đọc được Bundle ID + tên executable → báo lỗi tệp IPA. (Cấu trúc zip, binary arm64 thiết bị thật đều đúng từ v1.)

## Đã sửa
- Thêm đủ khóa vào `TuTienPixel/Info.plist` với biến `$(EXECUTABLE_NAME)`, `$(PRODUCT_BUNDLE_IDENTIFIER)`, `$(MARKETING_VERSION)`, `$(CURRENT_PROJECT_VERSION)` (build settings đã có sẵn: `com.traxanhnet.tutienpixel`, 1.0, 1).
- Nâng version: MARKETING_VERSION 1.0 → **1.1**, CURRENT_PROJECT_VERSION 1 → **2**.
- Workflow GitHub Actions thêm cổng kiểm "Verify IPA structure (ESign gate)": giải nén IPA, kiểm đủ khóa Info.plist + executable tồn tại + binary arm64, thiếu là fail build. Tag release đổi `ios-v2-*`.

## Bản dựng v2
- `TuTienPixel-2026-11-29-v2-unsigned.ipa` — 497.477 byte, md5 `4aeb0d1c4ae10c7b9859fd7df8ea1e88`
- Drive: https://drive.google.com/file/d/1Po4xfKueyxrn1dYM5md99coz_k-wWeSk/view?usp=drivesdk (md5Checksum khớp đĩa)
- GitHub Release: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/tag/ios-v2-6 (Actions run 46218961875, commit `9901a5a`)
- Kiểm trên đĩa sau khi tải về: đủ 6 khóa bắt buộc (CFBundleIdentifier = com.traxanhnet.tutienpixel, version 1.1/2), binary Mach-O arm64 platform iOS, zip chỉ có `Payload/` ở gốc.
- Vẫn là IPA **chưa ký** — ESign ký bằng chứng chỉ của Bui khi nhập. **Chưa kiểm chứng trên iPhone thật — chờ Bui cài thử.**

## Cách Bui kiểm lại
1. Tải IPA v2 từ Drive về iPhone (xóa bản v1 trong ESign để khỏi nhầm).
2. Mở ESign → nhập (import) tệp IPA v2 → chọn chứng chỉ → ký (Sign) → cài (Install).
3. Mở app: chọn số ô 2/3/4/6, đăng nhập từng ô, tool tự chạy như bản web.
