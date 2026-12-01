# FIX iOS v17 — Mục Hẹn giờ + nhúng tool v2.0.60 (lệnh Bui 18:37 ngày 2026-12-01)

## Đã làm

- **Nhúng tool v2.0.60** vào `TuTienPixel/tool-fallback.user.js`
  (md5 `4d38a1b29cbd8d5adcc09f3d6a6ca66b`, khớp bản
  `~/workspace/tutienpixel-client/tutienpixel-tool-v2.0.60.user.js`).
- **Mục Hẹn giờ trong màn Cài đặt tổ đội** (`PartySettingsViewController.swift`):
  khung giờ Từ–đến + bật/tắt từng chức năng, lưu bền UserDefaults
  (`ttpx.hengio.v1`), áp xuống tool qua cầu `htSet` khi Lưu + tự áp lại
  khi ô tải xong. Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội hiện ghi chú
  "luôn bật" (chốt Bui 18:37–18:39 ngày 2026-12-01); săn boss chỉ
  Trúc Cơ trở lên theo cổng cảnh giới của tool.
- **Giữ nguyên:** Cài đặt tổ đội (v16), tự đăng nhập tài khoản đã lưu
  (v15), bỏ bóp khung hình (v14), màn Tổ đội rùa (v13), nút Mã khóa
  (v12), giao diện máy tính 1280 (v10).
- Nâng version 2.5 (16) → 2.6 (17), tag release workflow `ios-v17-`.

## Bản dựng

- IPA: `TuTienPixel-2026-12-01-v17-unsigned.ipa` — 786.587 byte, md5 `b706d09b10ba84ef4b316812d8008fa2`
- Version 2.6 (17) trong project.pbxproj; GitHub Actions run 23 (commit `50efed3`) SUCCESS, release `ios-v17-23`
- Drive: https://drive.google.com/file/d/1ls3CXcle9jud4hdFokvHltrqzvCbyy6Q/view?usp=drivesdk (md5Checksum Drive khớp đĩa)
- `ios-app.json` server tool đã lên build 17 (commit `61f9345`, đối chiếu GitHub API)

## Cách kiểm lại trên iPhone thật

Ký ESign cài đè → mở "Cài đặt tổ đội" → mục Hẹn giờ: bật 1 chức năng +
đặt khung giờ ngoài giờ hiện tại → Lưu → bật chức năng đó: nhật ký tool
"Hẹn giờ: … ngoài khung … chờ tới …", nhân vật đứng yên nhưng boss/khóa
cứng vẫn làm; tới khung tự chạy. Hẹn giờ tắt → làm theo Lịch trình.

## Giới hạn

- Chưa kiểm chứng trên iPhone thật — chờ Bui cài thử.
- Tool trong ô phải mở khóa mã ngày trước khi các chế độ chạy được.
