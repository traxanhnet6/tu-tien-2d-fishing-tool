# FIX IPA v23 — sửa phím nổi THIẾU THẬT Vận Tiêu + dựng IPA v23 (Bui báo 17:02 ngày 2026-12-02: "Không thấy vận tiêu trong phím nổi")

## Nguyên nhân thiếu thật
`ToolModes.all` (TuTienPixel/ToolModeRadialMenu.swift) từ v10 tới v22 chỉ liệt kê 18 chế độ **có hàm api `startX`** trong `window.__ttpxTool` của tool, vì đường áp chế độ cũ (`AccountWebView.startToolMode(apiName:)`) chỉ biết gọi `t[api]()`. Tool 2.0.90 **không có** `startVanTieu` — Vận Tiêu chỉ chạy qua nút `#ttpx-vt` trên bảng tool (click → `startTool('vantieu')`). Cùng cảnh với 11 chế độ khác chỉ có nút bảng: Chiến Bảng, Tông Môn Chiến, Tam Ma, Yên Lãng Sơn, Hắc Sát Giáo, Hư Thiên, Lãm Làng, Tam Lộ, Cổ Vật, Gift Code, Dừng. Cả 12 đều thiếu thật trong phím nổi, không phải lỗi hiển thị.

## Đã làm (IPA v23)
1. `ToolModeRadialMenu.swift`: `ToolModeItem` thêm trường **`mode`** (mã chế độ của tool) + **`btn`** (selector nút bảng tool, có thể rỗng). `ToolModes.all` đủ **30 mục**: giữ nguyên 18 mục cũ (gồm `startFarm` "Farm") + thêm 12 mục thiếu với btn đúng như PC/APK — vantieu `#ttpx-vt`, chienbang `#ttpx-cb`, tongmonchien `#ttpx-tmc`, tamma `#ttpx-tm`, yenlang `#ttpx-yl`, hacsat `#ttpx-hsg`, huthien `#ttpx-ht`, lamlang `#ttpx-ll`, tamlo `#ttpx-tl`, covat `#ttpx-cv`, giftcode `#ttpx-gc`, stop api `stop` (+ btn `#ttpx-stop` dự phòng). **Vận Tiêu đứng thứ 3** (sau Lịch trình, Auto Farm), nhãn ngắn/full đều "Vận Tiêu". Các mục cũ cũng được gắn btn nút bảng tương ứng làm đường dự phòng (trừ Bí tịch — bảng tool không có nút cho gachafree).
2. Đường áp chế độ: `ToolModeRadialMenu.onApply` truyền **cả `ToolModeItem`** (vòng chọn ô giữ item thay vì tên api); `ViewController` gọi `cells[i].startToolMode(item:)`. `AccountWebView.startToolMode(item:)`: **ưu tiên `t[api]()`** nếu có api; không thì đi đường bấm nút như PC/APK — chưa có nút thì `t.buildPanel()` dựng bảng rồi `document.querySelector(btn).click()`. Selector nút phải khớp **`^#ttpx-[a-z0-9-]+$`** (kiểm ở Swift `isValidPanelButtonSelector`) mới được chèn vào JS; tên api chỉ giữ chữ/số như cũ. Giữ `startToolMode(apiName:)` tương thích cũ (tra mục đầy đủ trong ToolModes rồi đi đường item).
3. `layoutMenu`: **3 vòng** (40%/70%/100% bán kính khả dụng), số nút mỗi vòng phân bổ **tỉ lệ chu vi**, cỡ nút **tự co** theo ràng buộc chặt nhất (dây cung cùng vòng / khoảng cách 2 vòng kề / hở nút trung tâm), kẹp [34, 62]pt, vòng lẻ lệch nửa bước góc — 30 nút thấy + bấm được không chồng che trên iPhone (bố cục cũ 2 vòng nút cố định 62pt chỉ vừa 18 nút). Vòng chọn ô ít nút (≤8) thì 1 vòng như cũ.
4. Nâng version: MARKETING_VERSION 3.1 → **3.2**, CURRENT_PROJECT_VERSION 22 → **23** (cả 2 cấu hình); workflow tag release `ios-v23-`.
5. Tool nhúng giữ **v2.0.90** (md5 `08587e35d3125929999e0eca0b673021`, không chép lại).

## Kiểm chứng
- test-v23-flow.mjs: **78 PASS / 0 FAIL** (kiểm tĩnh: phiên bản 3.2/23 + tag ios-v23, tool nhúng 2.0.90, bằng chứng nguyên nhân trong tool — không có `startVanTieu`, `#ttpx-vt` → `startTool('vantieu')`, đủ 30 mục + Vận Tiêu thứ 3 + btn `#ttpx-vt`, 11 mục mới đúng btn, Dừng api `stop`, giữ đủ 18 api cũ, mọi btn khớp `^#ttpx-[a-z0-9-]+$` và là nút thật trên bảng tool, onApply truyền item, cơ chế dự phòng buildPanel + bấm nút + kiểm selector, layout 3 vòng + cỡ nút tự co + vòng chọn ô 1 vòng, hồi quy v22/v21/v17).
- test-v22-flow.mjs trên cây v23: 43 PASS / 3 FAIL — 3 FAIL đều là thay đổi có chủ đích của v23 (3.1→3.2, 22→23, ios-v22→ios-v23); toàn bộ kiểm tính năng v22 vẫn PASS.
- Biên dịch thật: GitHub Actions (macos-latest, xcodebuild unsigned) — xem mục Kết quả dựng.
- **Chưa kiểm chứng máy thật — đã dựng, chờ Bui ký + cài thử.** Không biên dịch Swift trên VM Linux được; chưa kiểm luồng bấm Vận Tiêu trong phím nổi trên iPhone thật (menu 3 vòng, bấm nút #ttpx-vt trong ô).

## Kết quả dựng
- GitHub Actions run `46860230114` (head `728e020`, run_number 31): **completed / success** — biên dịch Swift thật trên macos-latest OK. (Run 30 `46857582592` bị cancelled khi còn xếp hàng, chưa chạy bước nào — đã kích hoạt lại bằng commit rỗng `728e020`.)
- Release `ios-v23-31`: https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/ios-v23-31/TuTienPixel-unsigned.ipa
- IPA đã tải về đối chiếu: `builds/TuTienPixel-2026-12-02-v23-unsigned.ipa` 945.670 byte, md5 `4895a76660b882b269ad8b63b3f9adaa`; trong IPA: version **3.2 (23)**, bundle `com.traxanhnet.tutienpixel`, tool nhúng **v2.0.90** (md5 `08587e35d3125929999e0eca0b673021` khớp cây nguồn); binary có code v23 thật (chuỗi "Vận Tiêu" ×4, "Chiến Bảng"/"Tông Môn Chiến"/"Tam Ma"/"Yên Lãng"/"Hắc Sát"/"Hư Thiên"/"Lãm Làng"/"Tam Lộ"/"Cổ Vật"/"Gift Code"/"Dừng", selector `ttpx-vt`, dấu `ok-btn`/`ok-api` của đường dự phòng).
- Drive: **CHƯA up được — Drive vượt quota** (dùng 20.229.180.860 / giới hạn 16.106.127.360 byte, vượt ~4,1 GB; riêng Drive chỉ 4,78 GB, phần còn lại là dịch vụ Google khác dùng chung quota — không tự xóa dữ liệu của Bui để lấy chỗ). Đã xóa vĩnh viễn 3 IPA cũ nhất trên Drive (v1/v2/v3, ~1,5 MB — bản đã bị thay thế tới v23, còn bản sao trên GitHub release + đĩa local) nhưng vẫn chưa đủ chỗ. IPA v23 hiện tải từ GitHub release `ios-v23-31` ở trên; cần Bui dọn Drive (hoặc nâng gói) rồi up lại.
- `ios-app.json` **chưa sửa** (parent làm tập trung theo phân công v23).

## Cách Bui kiểm lại trên máy thật
1. Ký + cài IPA v23 (đè bản cũ, giữ dữ liệu ô).
2. Chạm nút tròn nổi **Tool** → menu tròn 3 vòng đủ 30 nút, **Vận Tiêu** ở vòng trong (thứ 3 sau Lịch trình, Auto Farm) → bấm: ô chạy Vận Tiêu (tool nhận qua nút #ttpx-vt trên bảng).
3. Thử thêm vài nút mới (Chiến Bảng, Yên Lãng, Gift Code, Dừng) ở cả hai phạm vi "Tất cả các ô" và "Từng ô".
