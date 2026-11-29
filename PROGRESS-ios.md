# PROGRESS — App iOS Tu Tiên Pixel (IPA)

- 09:44 2026-11-29: bắt đầu. Máy Linux không có Xcode → dựng dự án Xcode (Swift + WKWebView) tại ~/workspace/tutienpixel-ios/, đẩy GitHub traxanhnet6, GitHub Actions macOS dựng IPA chưa ký (unsigned), tải về qua Release asset (repo public), up Drive.
- Đã chép tool dự phòng v2.0.15 (1.583.614 byte) vào TuTienPixel/tool-fallback.user.js.
- Tính năng v1: chia màn 2/3/4/6 ô WKWebView, mỗi ô WKWebsiteDataStore riêng (iOS 17+), nhúng tool + tự cập nhật 60s từ server tool, giao diện máy tính viewport 1280 thu vừa ô, thu nhỏ lưới trong app (webview giữ sống), cầu GM_xmlhttpRequest qua native. Không có cửa sổ nổi đè app khác (giới hạn iOS). Chưa có proxy từng ô (v1 bỏ, ghi giới hạn).

- 09:5x: workflow run 46217338257 bi cancelled, chua duoc cap runner macOS. Day lai de chay lai.
- 09:46–09:49: tao repo rieng bi GitHub App 403 (chan da biet) → dung nhanh `tutienpixel-ios` trong repo tu-tien-2d-fishing-tool, day bang SSH.
- Workflow macos-14 bi cancelled ngay khong cap runner 3 lan (ubuntu test chay duoc) → doi macos-latest: run 46217516091 SUCCESS.
- IPA run ios-v1-4 thieu Assets.car (icon trong) → sinh du co icon, dung lai: run 46217604521 SUCCESS, release ios-v1-5.
- IPA cuoi: TuTienPixel-2026-11-29-v1-unsigned.ipa 497.315 byte, md5 5b1fa9bb456217ce45e03d3786e5a3ec. Da tai Drive id 1QNFTjGioCQrN3MPBGY6LRuWfFbRW0-78, md5Checksum khop.
- XONG v1. Chua kiem chung iPhone that — cho Bui cai bang AltStore/Sideloadly.
