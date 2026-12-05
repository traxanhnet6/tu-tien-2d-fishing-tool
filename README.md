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
- **Giọng đọc VieNeu v3 Nano chạy offline trên máy** (từ bản 1.1.0): 44 giọng
  (33 giọng của Bui đã enroll sang Nano + 11 preset Nano), phonemize bằng sea-g2p
  (Rust, cùng engine bản desktop), tổng hợp bằng ONNX Runtime. Gói model ~345 MB
  tải một lần trong app (GitHub Release `vieneu-nano-pack-v1`), sau đó offline hoàn toàn.
  Hai mức: Nhanh (8 bước Euler) / Chất lượng (16 bước). TTS hệ thống vẫn giữ làm dự phòng.
- Xuất MP4 H.264 + AAC, 720p, 24 khung/giây (Android: MediaCodec; iOS: AVAssetWriter).

## Giới hạn

- Chưa kiểm chứng trên máy thật: tốc độ xuất video + tốc độ tổng hợp VieNeu tuỳ máy
  (đo trên máy ảo yếu: RTF ~0,21 ở 8 bước — nhanh hơn thời gian thực).
- VieNeu v3 Nano là bản preview: 24 kHz, chất lượng thấp hơn v3 Turbo trên PC, tiếng Anh yếu.
- Video 60 giây ≈ 1.440 khung hình, xuất mất vài phút tuỳ cấu hình điện thoại.
- Android: chỉ arm64-v8a (máy 64-bit), Android 7.0+. iOS: IPA chưa ký, cài qua ESign/AltStore, iOS 13.4+.

## Dựng

GitHub Actions: `build-apk.yml` (APK), `build-ipa.yml` (IPA chưa ký, macos),
`build-model-pack.yml` (phát hành gói model VieNeu, chạy tay bằng workflow_dispatch).
Test logic: `npm test` (gồm test chia chunk VieNeu so với oracle từ SDK Python).
