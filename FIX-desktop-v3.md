# FIX desktop v3 — Nút tròn nổi cho app PC chia màn hình (2026-11-29)

Lệnh Bui 04:16–04:17 ngày 2026-11-29: app PC chia nhiều màn thu nhỏ thành nút
tròn nổi, tài khoản vẫn chạy nền trong nút tròn. Bổ sung 04:19: áp đủ tính năng
nút tròn mục 1–9 (mục 10 system tray không áp).

## Bản dựng

- Tệp: `dist/TuTienPixel-MultiView-2026-11-29-v3.exe` (portable Windows x64,
  nhấp đúp chạy, không cần cài; SmartScreen hiện thì "More info" → "Run anyway").
- Kích thước + md5: 110.461.022 byte, md5 `fedc1e87df5d452000608ed9ea912e5e`
  (md5Checksum trên Drive khớp md5 trên đĩa).
- Link Drive: https://drive.google.com/file/d/1M0qVEugYffjWa3aAZCUJjX4U4p3GvlMx/view?usp=drivesdk
- Tool nhúng kèm app nâng từ v1.98.0 lên **v2.0.13** (md5 `568468ad…` khớp bản
  gốc ở cây client); app vẫn tự kiểm + tải bản tool mới nhất từ server tool
  khi mở như v2.

## Đã làm

- **Thanh công cụ** trên cùng cửa sổ chính (40px): hiện số tài khoản + phiên bản
  tool và nút **"Thu nhỏ thành nút tròn"**. Các khung game nằm dưới thanh này.
- **Nút tròn nổi** 64px: cửa sổ riêng không viền, trong suốt, luôn trên cùng,
  không hiện trên thanh tác vụ. Bấm nút trên thanh công cụ → cửa sổ chính ẩn đi
  (không đóng), nút tròn hiện; mọi khung/tài khoản vẫn chạy nền vì từng khung
  tắt bóp nền (`backgroundThrottling: false`) + app bật cờ Chromium
  `disable-background-timer-throttling` / `disable-renderer-backgrounding`.
  Kiểm thử đo được: bộ đếm timer trong khung vẫn tăng đủ tốc độ khi cửa sổ ẩn.
- **9 tính năng (mục 1–9):**
  1. **Menu nhanh**: bấm nút tròn mở menu (cửa sổ phình 252×380): *Mở lưới*
     (mở lại cửa sổ chính), *Bảng điều khiển* (mở lưới + mở bảng tool của tài
     khoản đang chọn, chớp viền khung đó), *Thoát lưới* (đóng menu về nút tròn,
     acc vẫn chạy nền). Chuột phải nút tròn: *Mở lại lưới* / *Thoát app*.
  2. **Số tài khoản + trạng thái từng tài khoản**: huy hiệu trên nút tròn hiện
     số acc đang chạy; menu liệt kê từng acc (đang chạy chế độ gì + HP%, đang
     nghỉ, chưa vào game) đọc từ `__ttpxTool.state()` của tool trong từng khung,
     cập nhật mỗi 5 giây.
  3. **Nút tròn đỏ khi acc gục/kẹt**: gục = bảng hồi sinh `#downed` hiện; kẹt =
     khung không phản hồi 2 nhịp liên tiếp (trang đang tải không tính). Nút đỏ
     nhấp nháy; bấm vào mở đúng tài khoản đó (mở lưới + bảng tool + chớp viền).
  4. **Tổng Linh Thạch phiên**: cộng số "Linh Thạch +X" trong dòng thống kê
     phiên (`#ttpx-stats`) của từng khung; chưa chạy chế độ nào thì hiện
     "chưa có số".
  5. **Bấm giữ nút tròn (600ms)**: có acc đang chạy → dừng tất cả; không acc
     nào chạy → mở *Lịch trình* cho tất cả.
  6. **Tự ẩn sát cạnh màn hình**: 5 giây không đụng chuột, nút trượt sát cạnh
     gần nhất còn lộ 16px và mờ đi; rê chuột vào hiện lại nguyên vị trí.
  7. **Tác vụ nhanh**: chọn tài khoản trong menu rồi bấm tác vụ — Lịch trình,
     Nhiệm vụ chính, Farm, Huyết Xích, Câu Hồ Tây, Câu Côn Bằng, Dược Công,
     Săn boss, Thu thập, Cày cấp, Dừng (gọi đúng hàm `start*`/`stop` của tool
     trong khung đó).
  8. **Giờ sự kiện sắp tới**: 3 sự kiện kế tiếp theo lịch cố định (Đại Hội,
     Vận Tiêu, Côn Bằng, Chiến Trường T2/T6, Sỹ Sách/Hư Thiên T5, Tam Lộ
     T4/CN, Tông Môn Chiến T3/T7, Vết Nứt, Tam Ma) kèm thời gian còn lại.
     Giờ boss là giờ động — xem mục Hoạt Động trong tool.
  9. **Nhớ vị trí nút tròn**: lưu `bubble-pos.json` trong thư mục dữ liệu người
     dùng mỗi lần kéo; mở app sau nút hiện đúng chỗ cũ (kẹp trong màn hình).

## Kiểm chứng (2026-11-29, xvfb trên máy này, không đăng nhập game)

`test-result.json` — mọi kiểm đạt: cách ly partition, proxy riêng từng khung,
tải trang game + hiện nút Tool, nút tròn hiện + luôn trên cùng + cửa sổ chính
ẩn, timer trong khung chạy nền đủ tốc độ khi ẩn (2→9 trong 1,5 giây), đọc trạng
thái 4 tài khoản + tính 3 sự kiện sắp tới, menu phình 252×380 rồi đóng về
64×64, tự ẩn cạnh/hiện lại đúng vùng, mở lại lưới.

## Cách Bui kiểm lại trên Windows thật

1. Tải bản v3 từ Drive, nhấp đúp chạy, đăng nhập từng khung như cũ.
2. Bấm **"Thu nhỏ thành nút tròn"** trên thanh trên cùng → lưới ẩn, nút tròn
   hiện góc dưới-phải; kéo nút đi chỗ khác, tắt mở lại app xem nút có nhớ vị trí.
3. Để yên 5 giây → nút tự ẩn sát cạnh; rê chuột vào → hiện lại.
4. Bấm nút tròn → menu nhanh: xem trạng thái từng acc, Linh Thạch phiên, sự
   kiện sắp tới; chọn 1 acc rồi bấm tác vụ nhanh (ví dụ Farm) xem acc đó chạy.
5. Bấm giữ nút tròn → dừng tất cả; bấm giữ lần nữa → mở Lịch trình tất cả.
6. Cho 1 acc gục (hoặc chờ acc gục khi farm) → nút tròn đỏ; bấm vào → mở đúng
   khung acc đó.
7. Quan trọng nhất: để nút tròn chạy nền 10–15 phút rồi mở lại lưới — các acc
   phải vẫn đang farm/chạy như lúc thu, không đứng hình.

## Điểm yếu / chưa kiểm

- Chưa kiểm chứng trên Windows thật (máy này không đăng nhập game được —
  Supabase treo): cần Bui chạy thử, nhất là acc chạy nền lâu trong nút tròn và
  nút đỏ khi acc gục thật.
- "Thoát lưới" trong menu nhanh = đóng menu về nút tròn (acc vẫn chạy nền);
  muốn tắt hẳn app thì chuột phải nút tròn → "Thoát app" hoặc đóng cửa sổ chính.
- Bấm giữ mở lại tất cả = mở *Lịch trình* cho mọi acc (không nhớ chế độ cũ
  từng acc).
- Kẹt = khung không phản hồi 2 nhịp 5 giây; acc chết mà tool tự hồi sinh tại
  chỗ (v2.0.13) thì bảng gục chỉ hiện thoáng qua nên nút đỏ có thể không kịp
  hiện — đúng thiết kế (acc tự sống lại, không cần can thiệp).
