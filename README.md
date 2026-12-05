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
- Giọng đọc: TTS hệ thống Android ghi ra WAV (offline nếu máy đã tải giọng tiếng Việt).
  VieNeu quá nặng để đóng gói vào điện thoại nên không dùng trong bản APK này.
- Xuất MP4 H.264 + AAC bằng MediaCodec/MediaMuxer, 720p, 24 khung/giây.

## Giới hạn

- Chưa kiểm chứng trên máy thật: tốc độ xuất video, chất lượng giọng TTS tuỳ máy.
- Video 60 giây ≈ 1.440 khung hình, xuất mất vài phút tuỳ cấu hình điện thoại.
- Chỉ Android trong bản đầu; iOS làm sau.

## Dựng APK

GitHub Actions: `.github/workflows/build-apk.yml` (Expo prebuild + Gradle assembleRelease).
Test logic: `node test/run-tests.mjs`.
