# Solare Touch — điều khiển màn hình PC/VPS bằng cảm ứng

App iPhone (IPA) + Android (APK) xem màn hình máy Linux/VPS và chạm điều khiển
như chuột thật, đủ chơi game: chạm = click, kéo = giữ chuột kéo, nhấn giữ =
chuột phải, chạm 2 ngón = chuột phải, vuốt 2 ngón = cuộn, chụm 2 ngón =
phóng to vùng màn hình (máy chủ cắt vùng, nét hơn), chạm đúp = phóng 2x,
kéo 2 ngón khi đang phóng = dời vùng, bàn phím + phím đặc biệt.

## Nhiều máy
Nút **🖥 Máy**: danh sách máy đã lưu, thêm/sửa/xoá, chạm là nối. Mỗi máy gồm
tên, IP Tailscale, cổng, mật khẩu. Mặc định sẵn máy Solare.

## Máy chủ (mỗi PC/VPS Linux một bản)
Cần: màn hình X11 (Xvfb hoặc desktop), Tailscale cùng tài khoản với điện thoại.
Cài: `bash server/install.sh [mật-khẩu]` — chỉ nghe trên IP Tailscale, cổng 6081.
Máy Windows chưa hỗ trợ (dùng RealVNC như cũ).

## Dựng app
GitHub Actions nhánh `solare-touch`: job iOS dựng IPA unsigned (ký AltStore/
SideStore), job Android dựng APK ký debug (cài thẳng).
