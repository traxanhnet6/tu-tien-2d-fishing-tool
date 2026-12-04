# Kinh Dịch Xem Mệnh

App lập quẻ xem mệnh Kinh Dịch + xem sao + bát tự, lời luận tiếng Việt đời thường dễ hiểu.
Dựng theo lệnh của Bui ngày 2026-12-04, dựa vào sách trong thư mục Drive "TÀI LIỆU TAROT".

## Chức năng

**Lập quẻ**
- Gieo 3 đồng xu (6 hào, hào động → quẻ biến)
- Mai Hoa Dịch Số: theo giờ, theo số, theo vật
- Nhập quẻ tay
- Hỏi việc cụ thể theo chủ đề (tổng quan, công việc, tài lộc, tình duyên, sức khỏe, học tập, đi xa, kiện tụng)
- Suy diễn luận giải từng bước: quẻ chính → ngũ hành hai quái → hào động → quẻ biến → đối chiếu sao/thần số → kết luận + lời khuyên
- Kết hợp quẻ + sao cùng ngày (bước 5 của suy diễn)

**Tra cứu**
- 64 quẻ đầy đủ: tên quẻ, quẻ từ, Đại Tượng, 6 hào từ, luận 5 chủ đề, tìm kiếm
- Lục Hào nạp giáp cơ bản: nạp can chi + lục thân + Thế/Ứng

**Xem sao**
- Bản đồ sao cá nhân (hành tinh theo cung + cung Mọc, tính gần đúng)
- Vận mệnh hôm nay (hành tinh quá cảnh)
- Vận hạn năm (tháng thuận/nghịch)
- Thần số học: số chủ đạo, số năm/tháng/ngày cá nhân, số tên
- Giờ tốt trong ngày (giờ hoàng đạo theo can chi)

**Bát tự**
- Tứ trụ năm/tháng/ngày/giờ + ngũ hành + nhật chủ + nạp âm

**Thêm**
- Quẻ ngày (quẻ chủ đạo mỗi ngày theo can chi)
- Chọn ngày tốt trạch cát (khai trương, cưới hỏi, động thổ, xuất hành, ký hợp đồng, nhập trạch)
- Xem tuổi hợp (tam hợp, lục hợp, lục xung, ngũ hành nạp âm)
- Đặt tên theo ngũ hành (phân tích số nét + gợi ý chữ hợp mệnh)
- Phong thủy hướng nhà/cửa theo mệnh quái (Sinh Khí, Thiên Y, Diên Niên, Phục Vị)

**Học Kinh Dịch** (v1.1.0)
- 9 bài từ cơ bản: âm dương, bát quái, ngũ hành, hào và quẻ, gieo 3 đồng xu, cách đọc quẻ, Mai Hoa, lục hào nạp giáp, bát tự
- Mỗi bài có trắc nghiệm 3 câu (chấm ngay + giải thích) và thực hành (gieo xu thử, đọc quẻ từng bước, Mai Hoa theo số); tiến độ lưu trên máy

**Nghe đọc giọng Đạt Phi** (v1.1.0)
- Nút nghe đọc ở kết quả lập quẻ, chi tiết quẻ và bài thực hành đọc quẻ: gửi lời luận lên backend TTS của Bui (app TTS PC, cổng 8765, giọng `dat-phi`) rồi phát audio
- Nhập địa chỉ máy chủ ở mục Thêm → Giọng đọc Đạt Phi (điện thoại cùng Wi-Fi/Tailscale với máy chạy backend); không kết nối được thì báo rõ, phần chữ vẫn giữ nguyên

**Tự cập nhật** (v1.1.0)
- App kiểm tra bản mới khi mở (tệp `kinhdich-app-version.json` trên nhánh `kinh-dich-ios`), có bản mới thì hiện băng báo + nút tải; kiểm tra thủ công ở mục Thêm → Cập nhật app

**Lịch sử**: lưu quẻ đã gieo trên máy.

## Dữ liệu và bản quyền

- Kinh văn cổ (64 quẻ, quẻ từ, hào từ, Đại Tượng) trích từ sách *Kinh Dịch Trọn Bộ* (Ngô Tất Tố dịch) trong thư mục Drive của Bui — văn bản cổ thuộc phạm vi công cộng.
- Toàn bộ lời luận (ý nghĩa quẻ, nên làm/nên tránh, suy diễn, luận sao, luận bát tự...) do app tự soạn bằng tiếng Việt đời thường, KHÔNG chép lời giải của sách hiện đại.
- Sách tham khảo: Kinh Dịch Trọn Bộ, Kinh Dịch Đoán 384 Quẻ, Mai Hoa Dịch Số, Tăng Sang Bốc Dịch, Bát Tự Nhập Môn, Chiêm Tinh Học Cơ Bản, Sơ Lược Cơ Bản Về Thần Số Học (thư mục TÀI LIỆU TAROT trên Drive, đã tải 7 cuốn chính về `books/`).

## Kỹ thuật

- React Native + Expo SDK 51 (cấu trúc theo mẫu Chineasy Lab)
- `src/data/hexagrams.js`: dữ liệu 64 quẻ
- `src/lib/core.js`: bộ máy tính (can chi, bát tự, Mai Hoa, lục hào, chiêm tinh, thần số, trạch cát, suy diễn)
- `src/data/lessons.js`: 9 bài học Kinh Dịch (lời giảng tự soạn, trắc nghiệm, thực hành)
- `src/lib/update.js` + `src/lib/version.js`: cơ chế tự kiểm tra bản mới
- `src/lib/tts.js`: nghe đọc giọng Đạt Phi qua backend TTS của Bui
- `App.js`: giao diện 7 tab (Lập quẻ, Tra cứu, Học, Xem sao, Bát tự, Lịch sử, Thêm)
- Test: `node test/run-tests.mjs` (98 kiểm thử)

## Dựng bản cài

- APK: EAS preview (`eas build --platform android --profile preview`) hoặc dựng local bằng Android SDK.
- IPA chưa ký: GitHub Actions macos (`.github/workflows/build-ipa.yml`, nhánh `kinh-dich-ios` của repo tu-tien-2d-fishing-tool), cài bằng ESign/AltStore.
