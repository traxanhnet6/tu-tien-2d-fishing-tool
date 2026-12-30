# Facebook PiP (iOS, unsigned IPA)
Dán link Reel/video Facebook công khai -> AVPlayer PiP + audio nền + điều khiển khóa màn hình.
Lọc host quảng cáo/tracker trong app, xoá tham số tracking fbclid/utm.
Chỉ video công khai / link mp4,m3u8 trực tiếp. Không mod Facebook, không bypass đăng nhập/DRM.
URL scheme: fbpip://play?url=<link đã encode>

v1.1.0: giao diện feed (header, tab Trang chủ/Video/Đã phát/Cài đặt, ô dán link như composer, thẻ bài viết avatar/tên/thời gian/caption/video, Thích/Bình luận/Chia sẻ). Hình/chữ tự vẽ, không dùng logo/tài sản Facebook gốc. PiP/nền/lọc host giữ nguyên.

v1.2.0: tab Đăng nhập mở facebook.com chính thức trong WKWebView, Bui tự nhập, app không lưu mật khẩu, cookie phiên giữ lại, nút Lấy video PiP, đăng xuất xoá dữ liệu Facebook.

v1.3.0: tab Reels dọc toàn màn hình, vuốt lên/xuống chuyển video trong lịch sử, overlay tên/caption/âm thanh dưới trái, tim/bình luận/chia sẻ/lưu/PiP bên phải, chạm video tạm dừng/phát. Bình luận/lưu chỉ trên máy. PiP/nền/lọc host/đăng nhập giữ nguyên.

v1.4.0: mở app vào thẳng Reels, bỏ ô mở app; tab dưới Trang chủ/Reels/Marketplace/Hẹn hò/Thông báo/Menu đều mở đúng trang Facebook trong app hoặc Menu thật; Thích/Bình luận/Chia sẻ/Lưu/PiP dùng được; vuốt lên chuyển video khác, vuốt xuống video trước; nút Tải xuống lưu video công khai (mp4/mov trực tiếp, HLS xuất mp4) vào Thư viện ảnh, xin quyền Ảnh. PiP/nền/đăng nhập/lọc host giữ nguyên.

v1.5.0: nhúng PiP vào giao diện web — inject JS nút PiP nổi trên từng video Facebook + nút PiP cố định, bấm lấy luồng phát AVPlayer mini-player trong web rồi PiP/nền, tự PiP khi rời app nếu video web/AVPlayer đang phát, tải xuống chọn Video (Thư viện ảnh) hoặc Âm thanh MP3/M4A (xuất .m4a, iOS không có bộ mã hoá MP3 gốc) qua chia sẻ/Files. Mọi nút/vuốt Reels giữ nguyên.

v1.6.0: tab Reels mở trang Reels web Facebook thật (facebook.com/reels) trong cùng phiên đăng nhập WKWebView, vuốt video thật; nút PiP + Tải xuống inject trên từng video web và nút cố định; chặn quảng cáo nhúng trong web (ẩn bài Được tài trợ/Sponsored + iframe quảng cáo, chặn điều hướng host quảng cáo/tracker); tự PiP khi rời app, tải chọn Video/Âm thanh giữ nguyên.

v1.7.0: chặn quảng cáo mạnh — CSS ẩn iframe/link quảng cáo, quét 500ms + MutationObserver nhận diện nhãn Được tài trợ/Sponsored/Quảng cáo kể cả tách span/aria-label/link /ads/about, ẩn thẻ bài/Reels quảng cáo gần nhất (không ẩn bài thường/root), tạm dừng video quảng cáo; Reels web/PiP/tải/tự PiP giữ nguyên.

v1.8.0: web Facebook toàn màn hình — xoá header "fb pip", xoá nút Đăng nhập/Đăng xuất và thanh công cụ thừa, ẩn banner "Open app"/link mở app trên web; tự bỏ qua Reel quảng cáo nhãn Ad/Sponsored/Được tài trợ (tạm dừng + cuộn sang Reel thường, không để trang đen), ẩn bài tài trợ trên feed; PiP/tải/chặn quảng cáo giữ nguyên.

v1.9.0: PiP/mini-player xem toàn màn hình — nút phóng toàn màn hình ở mini-player/thẻ bài viết/Reels/Menu, video hết màn hình dọc hoặc xoay ngang, điều khiển play/tua ±15 giây/thanh tua, nút Thu nhỏ về mini-player (vuốt xuống cũng thu), nút PiP từ toàn màn hình ra PiP hệ thống, tải xuống ngay trong toàn màn hình; chặn quảng cáo Ad/Open app, tự PiP khi rời app giữ nguyên.

v2.0.0: sửa trang đen/trắng chỉ còn nút PiP/Tải — nguyên nhân bộ chặn quảng cáo ẩn nhầm container feed/Reels lớn (data-pagelet/article không kiểm kích thước). Nay chỉ ẩn thẻ nhỏ 1 video/1 bài, không ẩn container lớn/nhiều video/nav/root, không ẩn nội dung duy nhất đang hiện, watchdog tự khôi phục + tắt ẩn quảng cáo nếu trang trống, inject chỉ main frame, quét giãn 700ms/1,5s. PiP toàn màn hình/tải/Open app giữ nguyên.

v2.1.0: Reels + lịch sử đã xem — Reel đang phát trong tab Reels web tự lưu (link /reel/ riêng, tiêu đề/tác giả, ảnh poster, mốc đã xem/thời lượng, tối đa 100 mục); Menu "Lịch sử đã xem" mở lại Reel trong web, xem tiếp PiP từ mốc đã xem, xoá từng mục hoặc xoá hết. Chặn quảng cáo Ad/PiP/tải/toàn màn hình/sửa trang đen giữ nguyên như v2.0.

- v2.2.0: tab Lịch sử riêng, lưới thumbnail Reel đã xem (ảnh/tên/tác giả/tiến độ), chạm mở lại, giữ lâu xem tiếp PiP/xoá; thumbnail lấy poster/og:image/ảnh thẻ Reel, tự bổ sung og:image cho mục cũ thiếu ảnh.

- v2.3.0: xoá hẳn nút/banner "Open app" (quét theo chữ hiện + aria-label mọi thẻ, chạy độc lập watchdog chống trang trắng, ẩn vĩnh viễn không bị khôi phục, không ẩn header Reels); sửa lịch sử không thấy hình — lấy thumbnail từ ảnh preview/background trong thẻ Reel (og:image chỉ dùng ở trang Reel riêng), tải và lưu thumbnail vào máy (URL fbcdn ký hết hạn), bổ sung thumbnail mục cũ bằng cookie đăng nhập WKWebView + og:image cả hai thứ tự thuộc tính, ô lịch sử hiện ảnh đúng khung 9:16.
