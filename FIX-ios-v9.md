# FIX iOS v9 — Sửa lỗi mở không lên hình + 10 tính năng + giữ nền

Lệnh Bui: 23:41 ngày 2026-11-29 "Ipa mở không lên hình" (báo lỗi v7) + 23:45 thêm hết 10 gợi ý tính năng + 23:47 giữ nền âm thanh im lặng + 23:49 giữ màn hình sáng giảm sáng + 23:50 giữ nền bằng vị trí.

## Bản dựng

- `TuTienPixel-2026-11-29-v9-unsigned.ipa` 660.537 byte, md5 `a0eb731179e80d0db5cd8183dfcbc268`
- Drive: https://drive.google.com/file/d/1OrU4wPRoFsAAIwFktVyMK7Q0nk9J2W_a/view?usp=drivesdk (md5Checksum Drive khớp đĩa)
- Version 1.8 (9); tool dự phòng 2.0.42 (khớp server)
- Dựng qua GitHub Actions run 15 (nhánh tutienpixel-ios, commit `5fa5fa9`), cổng ESign trong workflow đạt; kiểm lại trên đĩa: đủ khóa Info.plist, binary arm64, mã mới có trong binary, UIBackgroundModes = audio + location
- `ios-app.json` trên server tool đã lên v9 (commit `44f9a4f`, đã đối chiếu bản live) — app cũ mở lên sẽ tự báo có bản mới
- **Đã dựng, chờ iPhone thật của Bui** (nhập ESign ký như các bản trước)

## Nguyên nhân lỗi không lên hình (v7) — cơ chế

v7 gắn MutationObserver theo dõi **toàn bộ cây DOM** để giữ meta viewport. Game/tool đổi DOM liên tục nên observer chạy liên tục; mỗi lần chạy lại có thể đặt lại meta với scale tính từ `innerWidth` tại thời điểm đó. Lúc trang đang tải, innerWidth dao động (980 mặc định của WKWebView → 1280 sau khi meta áp → device-width khi meta của trang game thắng), nên viewport bị đặt qua đặt lại đúng lúc game chốt cỡ canvas → canvas bị resize/xóa liên tục, không vẽ được khung hình ổn định → mở lên không thấy hình. didCommit áp lại viewport chen giữa làm tranh chấp thêm. Giả lập screen 1280×720 của v7 cũng thừa (matchMedia đã đủ tắt chế độ điện thoại) và là bề mặt lỗi không cần thiết.

## Đã sửa (phần lỗi không lên hình)

1. **Bỏ MutationObserver toàn cây** — script chỉ khẳng định meta ở mốc có giới hạn (lúc đầu + DOMContentLoaded + 300ms + 1200ms) rồi dừng hẳn.
2. **Bỏ giả lập screen 1280×720** — giữ matchMedia pointer fine/hover + maxTouchPoints = 0 (đủ tắt Quality.phone, giữ giao diện máy tính 1280).
3. **Native chốt cuối ở didFinish** — quên scale đã áp rồi áp lại theo bề rộng ô thật.
4. **Tải lỗi tự tải lại** tối đa 3 lần (didFail/didFailProvisionalNavigation) + nền webview đen khớp app.

## 10 tính năng đã thêm (lệnh 23:45)

1. **Toàn màn hình 1 ô**: chạm đúp ô phóng toàn lưới, chạm đúp nữa về lưới.
2. **Tên + ghi chú từng ô**: nút "Tên ô" (áp cho ô đang chọn), hiện nhãn trên ô, lưu bền.
3. **Pin mạnh**: nút bật/tắt — ô chưa chọn bóp rAF 1000ms (~1fps) thay vì 200ms.
4. **Watchdog đứng hình**: đếm khung hình vẽ (shim rAF), 60s không khung mới → tự tải lại ô.
5. **Chụp ô**: chụp màn hình ô đang chọn lưu vào Ảnh (đã khai quyền Ảnh).
6. **Tự đăng nhập**: màn hình "Đăng nhập" nhập tài khoản/mật khẩu từng ô (chỉ nhập trong app, lưu Keychain) — game hiện form là tự điền + bấm đăng nhập.
7. **Cảnh báo đăng xuất**: đang trong game mà rơi về form đăng nhập → thông báo cục bộ.
8. **Kéo thả sắp xếp ô** (nhấn giữ kéo, lưu thứ tự) + **khóa xoay** Tự/Dọc/Ngang.
9. **Đóng băng ô**: nút "Đóng băng" dừng vẽ hẳn ô đang chọn.
10. **Trạng thái từng ô** trên thanh trên: map · cảnh giới / chưa đăng nhập / đóng băng.

## Giữ game chạy khi tắt màn hình — các cách đã áp + mức chắc chắn

| Cách | Nút | Mức chắc chắn |
|---|---|---|
| **Giữ màn hình luôn sáng + giảm sáng tối thiểu** (isIdleTimerDisabled + brightness 0, ra nền trả lại sáng cũ) | "Sáng màn" | **Chắc nhất** — màn hình không tắt hẳn thì app vẫn tiền cảnh, game chạy tiếp như đang mở. Đổi lại màn hình vẫn sáng mờ, tốn pin màn hình. |
| **Âm thanh im lặng** (AVAudioEngine phát buffer toàn số 0 + nhịp tim 25s chạm JS từng ô) | "Giữ nền" (mặc định bật) | **May rủi** — giữ được tiến trình sống, nhưng iOS vẫn có thể đóng băng vẽ canvas/rAF của WKWebView khi tắt màn hình; timer JS bị throttle. |
| **PiP video giả** (đã có từ v3) | "PiP" | **May rủi** — như trên, giữ tiến trình nhưng webview ngoài màn hình vẫn có thể bị treo. |
| **Vị trí** (UIBackgroundModes location, quyền "Luôn luôn", độ chính xác thấp nhất) | "Vị trí" | **May rủi + tốn pin nhất** — giữ tiến trình sống, vẫn có thể bị đóng băng vẽ như trên. |

Gợi ý thêm cho Bui tự bật nếu muốn khóa app tiền cảnh tuyệt đối: **Guided Access** của iOS (Cài đặt → Trợ năng → Truy cập được hướng dẫn) — bật rồi bấm nút nguồn 3 lần trong app để khóa máy ở app này, màn hình không tắt/lock được vào app khác.

**Không hứa chạy nền hoàn toàn**: trừ cách giữ màn hình sáng (app vẫn tiền cảnh), mọi cách nền đều phụ thuộc iOS/WebKit có đóng băng WKWebView hay không — phải kiểm trên iPhone thật.

## Cách Bui kiểm lại

1. Cài v9 (ESign ký) → mở app: game hiện hình, giao diện máy tính 1280 vừa ô.
2. Chạm đúp ô → toàn màn hình; chạm đúp nữa → về lưới. Nhấn giữ kéo ô → đổi vị trí.
3. Hàng nút 3+4: thử Pin mạnh, Chụp ô (xem trong Ảnh), Đóng băng, Xoay, Đăng nhập (nhập acc/mật khẩu trong app), Tên ô, Giữ nền, Sáng màn, Vị trí.
4. Tắt màn hình 10–15 phút với từng cách giữ nền → mở lại xem nhân vật/tool còn chạy không (cách "Sáng màn" thì màn hình không tắt, chỉ tối thiểu sáng).
5. Mở lại app cũ → tự báo "Có bản mới" v9.

## Điểm yếu / giới hạn

- Chưa chạy trên iPhone thật: mọi tính năng mới + giữ nền cần Bui kiểm tận mắt.
- Tự đăng nhập điền form theo ô mật khẩu nhìn thấy + nút chữ "Đăng nhập"/"Vào game" — nếu game đổi form, cần ảnh chụp để chỉnh.
- Kéo thả ô dùng nhấn giữ 0,5s — có thể chạm nhầm thao tác trong game lúc bắt đầu kéo.
- Giữ nền vị trí cần quyền "Luôn luôn" (iOS hỏi 2 bước); không cấp thì cách này không chạy.
