# FIX PC v4 — Cập nhật tool ngay trong app .exe + icon + lối tắt Desktop (2026-11-29)

Lệnh Bui 10:17 ngày 2026-11-29: "Thêm chức năng cập nhập tools nay trên bản pc exe".
Bổ sung 10:18: exe hiện icon trên màn hình (icon riêng + lối tắt ngoài Desktop).

## Bản dựng

- Tệp: `dist/TuTienPixel-MultiView-2026-11-29-v4.exe` (portable Windows x64,
  nhấp đúp chạy, không cần cài; SmartScreen hiện thì "More info" → "Run anyway").
- Kích thước + md5: 110.599.666 byte, md5 `b65cf69fb7e5566ae660279490fa7f9a`
  (md5Checksum trên Drive khớp md5 trên đĩa).
- Link Drive: https://drive.google.com/file/d/1LYO9T1gF3P2ATsNtLHaI02kA5ZnyWRGq/view?usp=drivesdk
- Tool nhúng kèm app nâng từ v2.0.13 lên **v2.0.18** (md5 `12ae1510…` khớp bản
  gốc ở cây client — làm dự phòng khi không tải được từ server).

## Đã làm

- **Nút "Cập nhật tool"** trên thanh công cụ trên cùng: bấm là kiểm ngay
  (bỏ throttle 60s) version.txt trên server tool; có bản mới thì tải +
  kiểm chứng @version khớp, áp cho **mọi khung** (đổi mã tool đang tiêm +
  tải lại các khung game — đăng nhập giữ nguyên theo session từng khung,
  tool tự tiêm lại khi trang tải), đồng thời báo phiên bản lên thanh công
  cụ ("Đã cập nhật tool lên vX — đã áp cho mọi khung") + tiêu đề cửa sổ.
  Không có bản mới thì báo "Tool đã là bản mới nhất"; lỗi mạng thì báo rõ
  và giữ bản đang dùng.
- **Nhịp tự kiểm mỗi 60 giây** trong lúc app chạy (như iOS/APK): có bản mới
  là tự áp như trên, không cần bấm nút. Tắt được bằng `autoUpdateTool: false`
  trong config.json (mặc định bật).
- Kiểm tra tool-updater.js của v2/v3 vẫn hoạt động trong v4: test thật tải
  v2.0.18 từ server với bản nhúng giả 2.0.17 — 12 PASS (test-updater-v4.js).
- **Icon riêng cho app**: vòng vàng "TP" trên nền nâu đen (icon.png/icon.ico,
  đủ cỡ 16–256). Đã gắn vào tệp .exe (kiểm tài nguyên icon trong cả exe
  portable lẫn exe app bên trong: 8 mục icon) → hiện ở Explorer, taskbar,
  cửa sổ app và lối tắt.
- **Lối tắt Desktop**: lần mở đầu tiên của bản .exe, app tự tạo lối tắt
  "Tu Tiên Pixel" ngoài màn hình Desktop (chỉ Windows; chỉ tạo 1 lần).
  Trên thanh công cụ có thêm nút **"Lối tắt Desktop"** để tạo lại bất cứ
  lúc nào (ví dụ lỡ xóa lối tắt).
- Gói vẫn là **portable** (1 tệp .exe, không phải bộ cài) nên không có bước
  cài đặt tạo lối tắt như phần mềm cài đặt. Ngoài cách tự tạo ở trên, Bui
  ghim tay được: chuột phải tệp .exe → **Send to → Desktop (create shortcut)**,
  hoặc chuột phải → **Pin to taskbar** để ghim vào thanh tác vụ.

## Kiểm chứng (2026-11-29, xvfb trên máy này, không đăng nhập game)

- test-updater-v4.js: **12 PASS / 0 FAIL** (tải thật v2.0.18 từ server tool,
  ca @version lệch, ca lỗi mạng, throttle 60s, chọn bản cao hơn).
- electron --test (test-result.json): mọi kiểm đạt — nút "Cập nhật tool" +
  nút "Lối tắt Desktop" có trên thanh công cụ; kiểm tay trả "latest 2.0.18";
  đường áp bản mới: khung game tải lại + tool tiêm lại thành công; cách ly
  session, proxy riêng, nút tròn nổi, acc chạy nền như v3.
- Asar trong gói chứa tool v2.0.18 + mã cập nhật mới + icon.png; tệp .exe
  có tài nguyên icon riêng (kiểm bằng resedit).

## Cách Bui kiểm lại trên Windows thật

1. Tải bản v4 từ Drive, nhấp đúp chạy (SmartScreen: "More info" → "Run anyway").
2. Nhìn tệp .exe + taskbar: phải thấy icon vòng vàng "TP" thay icon Electron mặc định.
3. Mở app lần đầu → ra Desktop xem có lối tắt "Tu Tiên Pixel" không; nhấp đúp
   lối tắt phải mở được app. Lỡ xóa thì bấm nút "Lối tắt Desktop" trên thanh
   công cụ để tạo lại.
4. Thanh công cụ trên cùng phải hiện "tool v2.0.18". Bấm **"Cập nhật tool"** →
   dòng trạng thái báo "Tool đã là bản mới nhất (v2.0.18)".
5. Khi có bản tool mới trên server (bản sau v2.0.18): để app chạy ~1 phút →
   app tự cập nhật + các khung game tải lại + thanh công cụ báo phiên bản mới;
   hoặc bấm "Cập nhật tool" để áp ngay. Đăng nhập từng khung phải còn nguyên
   sau khi khung tải lại.

## Điểm yếu / chưa kiểm

- Chưa kiểm chứng trên Windows thật (máy này không đăng nhập game được —
  Supabase treo): cần Bui chạy thử, nhất là lối tắt Desktop tự tạo ở lần mở
  đầu tiên và khung tải lại khi có bản tool mới giữa phiên.
- Khi áp bản tool mới, các khung game **tải lại trang** (như iOS dựng lại ô):
  chế độ tool đang chạy trong khung sẽ dừng, cần bấm chạy lại sau khi tải
  xong. Đăng nhập + dữ liệu tool lưu trong từng khung giữ nguyên.
- Nhịp tự kiểm 60s áp bản mới ngay khi thấy (không hỏi). Muốn tự bấm tay mới
  cập nhật thì đặt `autoUpdateTool: false` trong config.json ở thư mục dữ
  liệu của app.
- Tệp .exe chưa ký số (như các bản trước) — SmartScreen cảnh báo lần đầu.
