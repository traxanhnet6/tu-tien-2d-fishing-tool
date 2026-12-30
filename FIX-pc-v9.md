# FIX-pc-v9 — Hẹn giờ trong Cài đặt tổ đội cho app PC (2026-12-01)

Lệnh Bui 18:37–18:39 ngày 2026-12-01 (hẹn giờ theo từng chức năng; săn boss + sự kiện + Côn Bằng luôn bật; chỉ trong game chọn tắt mới tắt; săn boss chỉ Trúc Cơ trở lên) + chốt bổ sung 18:45 ngày 2026-12-01: "Hẹn giờ không bật thì làm theo lịch trình". Đợt này chờ tool v2.0.60 rồi mới chép vào PC (thay vì 2.0.59).

## Đã làm
- Mục **Hẹn giờ** trong cửa sổ Cài đặt tổ đội (`party.html`, cạnh tổ đội v8): 23 chức năng hẹn giờ được — mỗi chức năng ô tích "Chỉ chạy trong khung giờ" + 2 ô giờ Từ–đến (giờ VN, `<input type="time">`) + nút "Tắt hẹn giờ tất cả". Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội hiện ghi chú luôn bật, không có ô chọn (săn boss ghi thêm chỉ Trúc Cơ trở lên mới săn).
- Lưu bền `appCfg.hengio = { mode: { on, from, to } }` (dùng chung mọi khung), chuẩn hóa khớp `htNorm` của tool (giờ hỏng về 00:00–23:59, bỏ 4 nhóm luôn bật + khóa lạ). "Áp dụng cho mọi khung" ghi xuống tool từng khung qua `window.__ttpxTool.htSet` (localStorage `ttpx_hengio_v1` của khung đó), thử lại tối đa 6 lần cách 2 giây; đã lưu hẹn giờ thì app tự áp lại mỗi lần tiêm tool (mở app/tải lại/cập nhật tool) — chưa từng lưu trong app thì không ghi đè hẹn giờ đã đặt trên bảng tool trong game.
- Giữ nguyên: cài đặt tổ đội, Tổ đội rùa, proxy từng tài khoản, tự cập nhật phần mềm qua server, cập nhật tool, nút tròn.
- Tool nhúng 2.0.58 → **2.0.60** (md5 `4d38a1b29cbd8d5adcc09f3d6a6ca66b`, đối chiếu `@version 2.0.60` trong asar sau khi dựng). API `htSet/htGet/htAll/htDecision/HT_ALWAYS` giữ nguyên từ 2.0.59; 2.0.60 thêm quyết định `'schedule'` khi hẹn giờ tắt (trừ chính Lịch trình).
- Version app 1.7.0 → **1.8.0**, `pc-app-version.json` server tool đã lên 1.8.0 (commit `c358dab`, đối chiếu live qua raw.githubusercontent.com) — app cũ bấm "Bản mới" tự tải bản v9.

## Kiểm chứng
- `node --check` main.js/party-preload.js/toolbar-preload.js/tool.user.js OK; script trong party.html biên dịch OK.
- Test Electron thật trên máy này (`electron . --test`, EXIT=0, `test-result.json` 2026-12-01): mục mới `henGioIpc.dung=true` — áp qua IPC thật xuống tool v2.0.60 trong khung 1: `htGet('autofarm')` = bật 22:00–06:00, `htGet('schedule')` = tắt, giờ hỏng của `fishing` tự về 00:00–23:59, `boss` bị loại khỏi bản đồ lưu + `htDecision('boss')` = run/always; các mục cũ (tổ đội, proxy, cập nhật tool/phần mềm, nút tròn, bóp nhịp vẽ) vẫn PASS. Test xong khôi phục cài đặt gốc (config + tool).
- Lượt test đầu chạm giới hạn 120s trước khi tới mục hẹn giờ (áp tổ đội + hẹn giờ × 4 khung tốn gấp đôi) — đã tối ưu: khung tool chưa sẵn sàng thì không thử lại vòng hẹn giờ nữa (báo luôn, app tự áp lại khi tiêm tool) + nới giới hạn kiểm thử lên 240s, chạy lại PASS sạch (notes rỗng).
- Lưu ý test: khung 2–4 báo "tool chưa sẵn sàng sau 6 lần thử" trong lượt áp của test (khung chưa tải xong game lúc test chạy) — trên máy thật bấm Áp dụng lại khi khung đã tải xong; app cũng tự áp lại mỗi lần tiêm tool.

## Bản dựng
- `TuTienPixel-MultiView-2026-12-01-v9.exe` — 113.139.207 byte, md5 `5c4e016ef56c01ce2f8d805d74086391`
- Drive: https://drive.google.com/file/d/164IbVozA36QuLwklh-OYEOVLqPC0P_zG/view?usp=drivesdk (md5Checksum khớp đĩa)
- Dựng bằng `ELECTRON_BUILDER_COMPRESSION_LEVEL=5` như v8 (mức nén mặc định bị OOM trên máy ảo dùng chung).

## Diễn giải chờ Bui xác nhận
- **Hẹn giờ TẮT → làm theo Lịch trình (diễn giải 1 của tool v2.0.60, chờ Bui xác nhận)**: bấm chức năng tay khi hẹn giờ của nó đang tắt thì tool chuyển sang chạy Lịch trình (chức năng đó chạy theo lịch tuần), không chạy riêng mọi giờ nữa. Muốn chạy riêng thì bật hẹn giờ + đặt khung (00:00–23:59 = mọi giờ như cũ). Riêng Nhiệm vụ chính/Cày cấp/Thu thập/Gift Code không nằm trong vòng Lịch trình nên muốn chạy các việc này phải bật hẹn giờ. Nếu anh muốn diễn giải 2 (bấm tay vẫn chạy ngay, Lịch trình chỉ là mặc định khi rảnh) thì chốt lại.
- Hẹn giờ của **Lịch trình** áp cho cả khối lịch trình: ngoài khung thì cả khối chờ; riêng 3 sự kiện khóa cứng (Côn Bằng/Vận Tiêu/Đại Hội) + canh boss nền vẫn chạy trong lúc chờ. Sự kiện thường trong lịch trình chỉ chạy khi Lịch trình đang trong khung hẹn giờ của nó.
- Hẹn giờ trong app là **dùng chung mọi khung** (một bộ khung giờ cho mọi acc, giống danh sách tên tổ đội); muốn hẹn giờ riêng từng acc thì đặt trên bảng tool trong từng khung game (app chưa từng lưu hẹn giờ thì không ghi đè; đã lưu trong app thì app áp lại mỗi lần tiêm tool — đặt tay trong game sẽ bị app ghi đè ở lần tiêm kế).
- Các ô tắt tay sự kiện trên bảng tool giữ nguyên: khóa cứng + PK Chính Ma + boss vẫn luôn bật bỏ qua tắt tay như các bản trước.

## Giới hạn
- Chưa kiểm chứng Windows thật — chờ Bui chạy thử: mở Cài đặt tổ đội → mục Hẹn giờ đặt khung cho một chức năng (vd Auto Farm) → Áp dụng cho mọi khung → (1) hẹn giờ TẮT bấm Auto Farm thấy nhật ký "chưa bật hẹn giờ → chạy theo Lịch trình" và tool chạy Lịch trình; (2) bật hẹn giờ 00:00–23:59 bấm Auto Farm farm riêng như cũ; (3) hẹn giờ bật ngoài khung bấm chạy thấy chờ khung (boss/khóa cứng vẫn làm); (4) đang chạy riêng mà tắt hẹn giờ (trong game hoặc áp từ app) thấy chuyển Lịch trình.
- Tool trong mỗi khung vẫn phải mở khóa mã ngày trong bảng Tool của khung đó thì các chế độ mới chạy (hẹn giờ ghi được cả khi chưa mở khóa vì chỉ ghi localStorage).
