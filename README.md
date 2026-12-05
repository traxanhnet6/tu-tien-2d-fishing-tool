# Loc Video Offline

Phần mềm tạo video người que chạy **offline hoàn toàn trên điện thoại Android** (APK).
Nhập kịch bản → app đọc giọng bằng TTS hệ thống của máy → vẽ cảnh bằng canvas →
ghép thành MP4 9:16 hoặc 16:9 ngay trên máy, không cần mạng.

## Tính năng

- **8 phong cách**: 5 phong cách Lộc (emerald, ember, arctic, sakura, retro) + Cổ Trang + Blueprint + Bản Đồ.
- **4 chế độ cảnh**: Người que, Cổ trang (mái cong, đèn lồng), Sơ đồ (blueprint), Bản đồ (tuyến đường + đếm km).
- Chia kịch bản thành cảnh tự động: cảnh đầu là hook, cảnh ~70% là pivot, cảnh cuối payoff
  (phương pháp Animated Shorts + RicksClips, áp ý tưởng bằng mã tự viết).
- Chú thích nguyên văn lời đọc, tối đa 64 ký tự/dòng (nguyên tắc Cổ Trang 2D).
- Hiệu ứng: bụi, mưa, chớp sáng, hạt pixel, tia lửa (mã tự viết).
- **Lớp hiệu ứng cảnh (VFX) lấy cảm hứng 00GameDevs**: 31 hiệu ứng theo 10 nhóm
  (đạn bay, tia, vùng, nổ, xoáy, khói, khiên, cổng, môi trường, màn hình) —
  cầu lửa, băng, sét, tia năng lượng, vòng ma pháp, nổ, xoáy, khói, khiên, cổng,
  kiếm giáng, mưa tên, thiên thạch, chữa lành, khung va chạm, cánh hoa…
  Chọn trong app: Tự động (theo nội dung + nhịp hook/pivot/payoff), Không,
  hoặc một hiệu ứng cố định theo nhóm. Xem mục "Hiệu ứng 00GameDevs" bên dưới.
- **Giọng đọc VieNeu v3 Nano chạy offline trên máy** (từ bản 1.1.0): 44 giọng
  (33 giọng của Bui đã enroll sang Nano + 11 preset Nano), phonemize bằng sea-g2p
  (Rust, cùng engine bản desktop), tổng hợp bằng ONNX Runtime. Gói model ~345 MB
  tải một lần trong app (GitHub Release `vieneu-nano-pack-v2`), sau đó offline hoàn toàn.
  Hai mức: Nhanh (8 bước Euler) / Chất lượng (16 bước). TTS hệ thống vẫn giữ làm dự phòng.
- Xuất MP4 H.264 + AAC, 720p, 24 khung/giây (Android: MediaCodec; iOS: AVAssetWriter).

## Hiệu ứng 00GameDevs

- **Nguồn cảm hứng**: 00GameDevs — Three.js VFX Library
  (https://00gamedevs.com/en/, 88 hiệu ứng Three.js, truy cập 2026-12-06).
  Trang ghi: "Exported assets are free to use commercially and modify"
  (tài sản xuất ra được dùng thương mại và chỉnh sửa tự do).
- **Giới hạn trung thực**: mã hiệu ứng trong app hiện tại là **canvas 2D tự viết**
  lấy cảm hứng theo nhóm/tên hiệu ứng của 00GameDevs — **chưa phải mã gốc
  Three.js của họ**. Trang hiệu ứng là JS-driven, cần trình duyệt thật để bấm
  Download/Copy; phiên dựng lớp này không có trình duyệt thật nên chưa tải
  được mã gốc. Danh mục + ánh xạ nằm ở `src/lib/vfxCatalog.js`.
- **Cách thay mã gốc sau này**: tải tệp module Three.js từ trang bằng trình
  duyệt thật, đặt vào `src/lib/vfx-original/` (xem README trong thư mục đó),
  thêm lớp canvas WebGL trong engine và nối qua API đã chừa sẵn
  `window.LV.registerVfx(kind, fn)`.

## Giới hạn

- Chưa kiểm chứng trên máy thật: tốc độ xuất video + tốc độ tổng hợp VieNeu tuỳ máy
  (đo trên máy ảo yếu: RTF ~0,21 ở 8 bước — nhanh hơn thời gian thực).
- Lớp VFX mới chưa kiểm chứng trên máy thật (chưa cài APK/IPA thật): hiệu ứng là
  bản canvas 2D tự viết lấy cảm hứng 00GameDevs, chưa phải mã gốc; cần trình
  duyệt thật để tải mã gốc Three.js từ trang.
- VieNeu v3 Nano là bản preview: 24 kHz, chất lượng thấp hơn v3 Turbo trên PC, tiếng Anh yếu.
- Video 60 giây ≈ 1.440 khung hình, xuất mất vài phút tuỳ cấu hình điện thoại.
- Android: chỉ arm64-v8a (máy 64-bit), Android 7.0+. iOS: IPA chưa ký, cài qua ESign/AltStore, iOS 15.1+ (ONNX Runtime 1.23).

## Dựng

GitHub Actions: `build-apk.yml` (APK), `build-ipa.yml` (IPA chưa ký, macos),
`build-model-pack.yml` (phát hành gói model VieNeu, chạy tay bằng workflow_dispatch).
Test logic: `npm test` (gồm test chia chunk VieNeu so với oracle từ SDK Python).
