# FIX IPA v22 — ô nhập mã khóa ở tầng app IPA + tool tự nhập cho các acc (Bui lệnh 15:11 ngày 2026-12-02)

## Bối cảnh
Nút nhập mã khóa đã có từ v12 (nút "Mã khóa" hàng nút thứ 2, lưu UserDefaults `ttpx.keyCode`, `applyKeyCode` chỉ điền `#ttpx-key-input` + bấm `#ttpx-key-unlock`). v22 nâng cấp đúng spec lệnh 15:11: nút cạnh Hẹn giờ/Cài đặt tổ đội, lưu bền `ttpx.keycode.v1`, ghi trước localStorage `ttpx_key_v1` đúng ngày VN, poll trạng thái tới khi có kết quả thật, dòng trạng thái app báo rõ chưa nhập/đã áp N ô/mã sai hoặc hết hạn.

## Đã làm (IPA v22)
1. `ViewController.swift`: nút **Mã khóa** chuyển từ hàng nút thứ 2 xuống **hàng nút thứ 4 cạnh Hẹn giờ + Cài đặt tổ đội** (6 nút chia đều). Bấm mở hộp thoại nhập mã 6 ký tự (điền sẵn mã đã lưu) → Lưu bền UserDefaults **`ttpx.keycode.v1`** (ghi kèm khóa cũ `ttpx.keyCode`, đọc dự phòng khóa cũ để nâng cấp không mất mã) → áp cho mọi ô qua `applyKeyCode`, đếm kết quả từng ô rồi chốt **dòng trạng thái app**: "Mã khóa: chưa nhập mã" / "đã áp cho N ô — tool đã mở khóa hôm nay" / "mã sai hoặc hết hạn — nhập mã mới của hôm nay" / "chưa tải được mã ngày từ server — thử lại sau". Mã này chỉ là mã khóa tool, không liên quan mật khẩu game.
2. `AccountWebView.swift`: `applyKeyCode` nâng cấp theo đúng cơ chế khóa của tool 2.0.90 — (a) ghi trước localStorage **`ttpx_key_v1` = {"key": mã, "day": đầu ngày VN}** với day tính đúng công thức `vnDayStartMs` của tool (`Date.UTC(y,m,d) − 7h`); (b) bảng tool đang khóa thì điền `#ttpx-key-input` + bấm `#ttpx-key-unlock` (tool tự tải key.txt qua cầu native để kiểm); (c) **poll `#ttpx-key-status` mỗi 1s tối đa 15s** tới khi tool báo kết quả thật: "Đã mở khóa…" → `unlocked`, "Mã sai…"/"…không còn khớp…" → `wrong` (xóa mã đã ghi ở (a) như `keyClear()` của tool), "Không tải được…" → `neterr` (giữ mã đã ghi như tool giữ mã đã nhớ khi fetch lỗi), hết lượt → `timeout`. Ô đã mở khóa (`inp.disabled`) → `already`, không bấm lại. Tool chưa sẵn sàng → thử lại tối đa 6 lần cách 2s, cuối cùng trả `stored` (mã đã ghi, tool tự kiểm khi chạy qua `keyVerifySaved()`).
3. Tự áp lại khi ô tải lại: `AccountWebView.didFinish` đọc mã đã lưu ở tầng app (`savedKeyCode()`) và áp lại sau 3s — ô mới dựng/tải lại/dựng lại do cập nhật tool đều không phải nhập lại (như hẹn giờ v17).
4. Nâng version: MARKETING_VERSION 3.0 → **3.1**, CURRENT_PROJECT_VERSION 21 → **22**; workflow tag release `ios-v22-`.
5. Tool nhúng giữ **v2.0.90** (đã khớp md5 bản live từ v21, không cần chép lại).

## Kiểm chứng
- test-v22-flow.mjs: **46 PASS / 0 FAIL** (kiểm tĩnh: phiên bản, tag workflow, tool nhúng 2.0.90 + cơ chế khóa của tool, nút Mã khóa hàng 4 cạnh Hẹn giờ, hộp nhập mã + lưu `ttpx.keycode.v1`, ghi localStorage đúng công thức ngày VN, bấm unlock + poll 15s + xóa mã khi sai, tự áp lại ở didFinish, dòng trạng thái 3 trạng thái, hồi quy v21/v17/v16).
- test-v21-flow.mjs trên cây v22: 22 PASS / 4 FAIL — 4 FAIL đều là thay đổi có chủ đích của v22 (3.0→3.1, 21→22, ios-v21→ios-v22, chuỗi font `partyButton, henGioButton]` → thêm `keyButton`); toàn bộ kiểm tính năng v21 vẫn PASS.
- Biên dịch thật: GitHub Actions (macos-latest, xcodebuild unsigned) khi push nhánh `tutienpixel-ios` — xem mục Kết quả dựng bên dưới.
- **Chưa kiểm chứng máy thật — đã dựng, chờ Bui ký + cài thử.** Không biên dịch Swift trên VM Linux được; chưa kiểm luồng nhập mã thật trên iPhone (hộp thoại, poll trạng thái, tự áp lại sau tải lại ô).

## Kết quả dựng
- GitHub Actions run `46839545360` (head `8e81311`, run_number 29): **completed / success** — biên dịch Swift thật trên macos-latest OK.
- Release `ios-v22-29`: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v22-29/TuTienPixel-unsigned.ipa
- IPA đã tải về đối chiếu: `builds/TuTienPixel-2026-12-02-v22-unsigned.ipa` 941.929 byte, md5 `98e3020b29f68cbcdd133ef21fc2cc99`; trong IPA: version **3.1 (22)**, bundle `com.traxanhnet.tutienpixel`, tool nhúng **v2.0.90** (md5 `08587e35d3125929999e0eca0b673021` khớp bản live); binary có code v22 thật (`pollKeyStatus`, `ttpx_key_v1`, chuỗi "mã sai hoặc hết hạn"/"chưa nhập mã" — bản v21 không có; chuỗi `ttpx.keycode.v1` dài đúng 15 ký tự nên Swift lưu dạng small-string nội tuyến, không hiện trong `strings` là đúng cơ chế).
- Drive: https://drive.google.com/file/d/17_OkJJx0LN7cdvhfhP6rIB5Q8bRU7kOo/view?usp=drivesdk (md5 trên Drive khớp đĩa, đã mở quyền "ai có link đều tải được").
- `ios-app.json` **chưa sửa** (parent làm tập trung theo phân công v22).

## Cách Bui kiểm lại trên máy thật
1. Ký + cài IPA v22 (đè bản cũ, giữ dữ liệu ô + mã đã nhập từ v12–v21 nếu có).
2. Thanh trên hàng dưới cùng có nút **Mã khóa** cạnh Hẹn giờ → bấm: hộp nhập mã 6 ký tự → nhập mã hôm nay → Mở khóa.
3. Dòng trạng thái hiện "Mã khóa: đã áp cho N ô — tool đã mở khóa hôm nay" và nút thành "Mã khóa: Mở"; nhập sai mã thì hiện "mã sai hoặc hết hạn — nhập mã mới".
4. Tải lại một ô (nút Tải lại) → ô tự áp lại mã đã lưu, không phải nhập lại.
