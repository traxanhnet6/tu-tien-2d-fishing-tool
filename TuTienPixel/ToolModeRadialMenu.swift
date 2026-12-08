import UIKit

/// Một chế độ tool trong bảng chọn nhanh (v10 — lệnh Bui 00:03 ngày
/// 2026-11-30; v23 — Bui báo 17:02 ngày 2026-12-02 "Không thấy vận
/// tiêu trong phím nổi"). `mode` là mã chế độ của tool (giá trị
/// `startTool(mode)` / `data-mode` trên nút bảng tool); `api` là tên
/// hàm bắt đầu chế độ trong `window.__ttpxTool` của tool (tool phơi
/// ra ở page world, có thể rỗng nếu tool không có hàm cho chế độ
/// này); `btn` là selector nút của chế độ trên bảng tool (vd
/// "#ttpx-vt", có thể rỗng) — đường dự phòng bấm nút như PC/APK khi
/// không có hàm api; `short` là nhãn ngắn trên nút tròn.
struct ToolModeItem {
    let mode: String
    let api: String
    let btn: String
    let short: String
    let full: String
}

/// Danh sách đủ 32 chế độ của bảng tool (v28: thêm Phong Địa khu
/// đông + Farm Thảo Dược, Bui lệnh 21:57 ngày 2026-12-08; v23 đủ 30):
/// 20 chế độ có hàm bắt đầu trong __ttpxApi của tool + 12 chế độ chỉ có nút trên bảng
/// tool (Vận Tiêu, Chiến Bảng, Tông Môn Chiến, Tam Ma, Yên Lãng Sơn,
/// Hắc Sát Giáo, Hư Thiên, Lãm Làng, Tam Lộ, Cổ Vật, Gift Code, Dừng)
/// — v22 trở về trước chỉ liệt kê nhóm có hàm api nên Vận Tiêu và 11
/// chế độ kia thiếu thật trong phím nổi (tool không có
/// `startVanTieu`; Vận Tiêu chỉ chạy qua nút #ttpx-vt → startTool
/// ('vantieu')). Vận Tiêu đứng thứ 3 (sau Lịch trình, Auto Farm).
enum ToolModes {
    static let all: [ToolModeItem] = [
        ToolModeItem(mode: "schedule", api: "startSchedule", btn: "#ttpx-sched", short: "Lịch trình", full: "Lịch trình"),
        ToolModeItem(mode: "autofarm", api: "startAutoFarm", btn: "#ttpx-autofarm", short: "Auto Farm", full: "Auto Farm"),
        ToolModeItem(mode: "vantieu", api: "", btn: "#ttpx-vt", short: "Vận Tiêu", full: "Vận Tiêu"),
        ToolModeItem(mode: "autofarm", api: "startFarm", btn: "#ttpx-autofarm", short: "Farm", full: "Farm"),
        ToolModeItem(mode: "phongdia", api: "startPhongDiaCrowded", btn: "#ttpx-phongdia", short: "Phong Địa", full: "Phong Địa khu đông"),
        ToolModeItem(mode: "thaoduoc", api: "startThaoDuocFarm", btn: "#ttpx-thaoduoc", short: "Thảo Dược", full: "Farm Thảo Dược"),
        ToolModeItem(mode: "dc", api: "startDC", btn: "#ttpx-dc", short: "Dược Công", full: "Dược Công"),
        ToolModeItem(mode: "fishing", api: "startFish", btn: "#ttpx-fish", short: "Câu cá", full: "Câu cá"),
        ToolModeItem(mode: "conbang", api: "startConBang", btn: "#ttpx-conbang", short: "Côn Bằng", full: "Câu Côn Bằng"),
        ToolModeItem(mode: "hotay", api: "startHoTay", btn: "#ttpx-hotay", short: "Hồ Tây", full: "Câu cá Hồ Tây"),
        ToolModeItem(mode: "rua", api: "startRua", btn: "#ttpx-rua", short: "Farm rùa", full: "Tổ đội farm rùa"),
        ToolModeItem(mode: "huyet", api: "startHuyet", btn: "#ttpx-hx", short: "Huyết Xích", full: "Huyết Xích"),
        ToolModeItem(mode: "boss", api: "startBoss", btn: "#ttpx-bossbtn", short: "Boss", full: "Căn giờ Boss"),
        ToolModeItem(mode: "quest", api: "startQuest", btn: "#ttpx-quest", short: "Nhiệm vụ", full: "Nhiệm vụ chính"),
        ToolModeItem(mode: "vetnut", api: "startVetNut", btn: "#ttpx-vn", short: "Khe Nứt", full: "Khe Nứt"),
        ToolModeItem(mode: "caycap", api: "startCayCap", btn: "#ttpx-caycap", short: "Cày cấp", full: "Cày cấp tân thủ"),
        ToolModeItem(mode: "gachafree", api: "startGachaFree", btn: "", short: "Bí tịch", full: "Rút bí tịch miễn phí"),
        ToolModeItem(mode: "gather", api: "startGather", btn: "#ttpx-gather", short: "Thu thập", full: "Thu thập"),
        ToolModeItem(mode: "daihoi", api: "startDaiHoi", btn: "#ttpx-dh", short: "Đại Hội", full: "Đại Hội"),
        ToolModeItem(mode: "chientruong", api: "startChienTruong", btn: "#ttpx-ct", short: "Chiến Trường", full: "Vạn Hoang Chiến Trường"),
        ToolModeItem(mode: "sysach", api: "startSySach", btn: "#ttpx-ssd", short: "Sỹ Sách", full: "Sỹ Sách Điện"),
        ToolModeItem(mode: "chienbang", api: "", btn: "#ttpx-cb", short: "Chiến Bảng", full: "Chiến Bảng"),
        ToolModeItem(mode: "tongmonchien", api: "", btn: "#ttpx-tmc", short: "TM Chiến", full: "Tông Môn Chiến"),
        ToolModeItem(mode: "tamma", api: "", btn: "#ttpx-tm", short: "Tam Ma", full: "Tam Ma"),
        ToolModeItem(mode: "yenlang", api: "", btn: "#ttpx-yl", short: "Yên Lãng", full: "Yên Lãng Sơn"),
        ToolModeItem(mode: "hacsat", api: "", btn: "#ttpx-hsg", short: "Hắc Sát", full: "Hắc Sát Giáo"),
        ToolModeItem(mode: "huthien", api: "", btn: "#ttpx-ht", short: "Hư Thiên", full: "Hư Thiên"),
        ToolModeItem(mode: "lamlang", api: "", btn: "#ttpx-ll", short: "Lãm Làng", full: "Bí Cảnh Lãm Làng"),
        ToolModeItem(mode: "tamlo", api: "", btn: "#ttpx-tl", short: "Tam Lộ", full: "Tam Lộ"),
        ToolModeItem(mode: "covat", api: "", btn: "#ttpx-cv", short: "Cổ Vật", full: "Cổ Vật Đáy Hồ"),
        ToolModeItem(mode: "giftcode", api: "", btn: "#ttpx-gc", short: "Gift Code", full: "Nhập Gift Code"),
        ToolModeItem(mode: "stop", api: "stop", btn: "#ttpx-stop", short: "Dừng", full: "Dừng")
    ]
}

/// Nút tròn nổi + menu tròn chọn nhanh chế độ tool (v10, mẫu Bui gửi
/// 00:04 ngày 2026-11-30): chạm nút tròn nổi → nền mờ, nút X xanh ở
/// giữa, các nút chức năng tròn trắng xếp vòng quanh nút trung tâm.
/// Phạm vi áp: "Tất cả các ô" hoặc "Từng ô" (chọn chế độ xong chọn ô).
final class ToolModeRadialMenu: UIView {

    /// Áp chế độ: (mục chế độ đầy đủ — mode/api/btn, danh sách
    /// slotIndex đích). v23 truyền cả item thay vì chỉ tên api để các
    /// chế độ không có hàm api (Vận Tiêu...) đi được đường bấm nút
    /// bảng tool.
    var onApply: ((ToolModeItem, [Int]) -> Void)?
    /// Số ô hiện tại (để dựng vòng chọn ô).
    var slotCountProvider: (() -> Int)?

    private let floatButton = UIButton(type: .custom)
    private let overlay = UIView()
    private let blurView = UIVisualEffectView(effect: UIBlurEffect(style: .dark))
    private let centerButton = UIButton(type: .custom)
    private let scopeControl = UISegmentedControl(items: ["Tất cả các ô", "Từng ô"])
    private let hintLabel = UILabel()
    private var itemButtons: [UIButton] = []
    private var menuOpen = false
    private var pickingSlotForItem: ToolModeItem? = nil
    private var dragMoved = false
    private var lastCenter: CGPoint = .zero

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = true
        // Nút tròn nổi "Tool" — kéo được, chạm mở menu tròn.
        floatButton.backgroundColor = UIColor.systemGreen
        floatButton.layer.cornerRadius = 28
        floatButton.layer.shadowColor = UIColor.black.cgColor
        floatButton.layer.shadowOpacity = 0.35
        floatButton.layer.shadowRadius = 6
        floatButton.layer.shadowOffset = CGSize(width: 0, height: 2)
        floatButton.setTitle("Tool", for: .normal)
        floatButton.titleLabel?.font = .systemFont(ofSize: 13, weight: .bold)
        floatButton.setTitleColor(.white, for: .normal)
        floatButton.addTarget(self, action: #selector(floatTapped), for: .touchUpInside)
        let pan = UIPanGestureRecognizer(target: self, action: #selector(floatDragged(_:)))
        floatButton.addGestureRecognizer(pan)
        addSubview(floatButton)

        // Lớp phủ menu tròn: nền mờ + nút trung tâm X + vòng nút chức năng.
        overlay.isHidden = true
        overlay.backgroundColor = UIColor.black.withAlphaComponent(0.35)
        addSubview(overlay)
        overlay.addSubview(blurView)
        let backdropTap = UITapGestureRecognizer(target: self, action: #selector(closeMenu))
        overlay.addGestureRecognizer(backdropTap)

        scopeControl.selectedSegmentIndex = 0
        scopeControl.backgroundColor = UIColor(white: 0.15, alpha: 0.9)
        overlay.addSubview(scopeControl)

        hintLabel.textColor = .white
        hintLabel.font = .systemFont(ofSize: 13, weight: .semibold)
        hintLabel.textAlignment = .center
        hintLabel.numberOfLines = 2
        overlay.addSubview(hintLabel)

        centerButton.backgroundColor = UIColor.systemBlue
        centerButton.layer.cornerRadius = 32
        centerButton.layer.shadowColor = UIColor.black.cgColor
        centerButton.layer.shadowOpacity = 0.35
        centerButton.layer.shadowRadius = 8
        centerButton.titleLabel?.font = .systemFont(ofSize: 24, weight: .bold)
        centerButton.setTitleColor(.white, for: .normal)
        centerButton.addTarget(self, action: #selector(centerTapped), for: .touchUpInside)
        overlay.addSubview(centerButton)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    // View này phủ toàn màn nhưng chỉ nút tròn + menu mới nhận chạm;
    // vùng trống phải xuyên qua để game vẫn chạm được.
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        if menuOpen {
            return super.hitTest(point, with: event)
        }
        let p = convert(point, to: floatButton)
        if floatButton.bounds.contains(p) { return floatButton }
        return nil
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        overlay.frame = bounds
        blurView.frame = overlay.bounds
        if floatButton.frame == .zero {
            floatButton.frame = CGRect(x: bounds.width - 72, y: bounds.height * 0.45, width: 56, height: 56)
        }
        if menuOpen { layoutMenu() }
    }

    // MARK: - Nút tròn nổi

    @objc private func floatTapped() {
        if dragMoved { dragMoved = false; return }
        openMenu()
    }

    @objc private func floatDragged(_ g: UIPanGestureRecognizer) {
        let t = g.translation(in: self)
        switch g.state {
        case .began:
            lastCenter = floatButton.center
            dragMoved = false
        case .changed:
            if hypot(t.x, t.y) > 6 { dragMoved = true }
            var c = CGPoint(x: lastCenter.x + t.x, y: lastCenter.y + t.y)
            c.x = min(max(c.x, 32), bounds.width - 32)
            c.y = min(max(c.y, 32), bounds.height - 32)
            floatButton.center = c
        default:
            break
        }
    }

    // MARK: - Menu tròn

    private func openMenu() {
        menuOpen = true
        pickingSlotForItem = nil
        overlay.isHidden = false
        overlay.alpha = 0
        buildItems()
        layoutMenu()
        UIView.animate(withDuration: 0.18) { self.overlay.alpha = 1 }
        for b in itemButtons {
            b.transform = CGAffineTransform(scaleX: 0.3, y: 0.3)
            b.alpha = 0
        }
        UIView.animate(withDuration: 0.25, delay: 0, usingSpringWithDamping: 0.7,
                       initialSpringVelocity: 0.6, options: []) {
            for b in self.itemButtons { b.transform = .identity; b.alpha = 1 }
        }
    }

    @objc private func closeMenu() {
        menuOpen = false
        pickingSlotForItem = nil
        UIView.animate(withDuration: 0.15, animations: { self.overlay.alpha = 0 }) { _ in
            self.overlay.isHidden = true
        }
    }

    @objc private func centerTapped() {
        if pickingSlotForItem != nil {
            // Đang ở vòng chọn ô: nút trung tâm quay lại vòng chế độ.
            pickingSlotForItem = nil
            buildItems()
            layoutMenu()
        } else {
            closeMenu()
        }
    }

    private func buildItems() {
        itemButtons.forEach { $0.removeFromSuperview() }
        itemButtons = []
        if let item = pickingSlotForItem {
            centerButton.setTitle("←", for: .normal)
            hintLabel.text = "Áp \"\(item.full)\" cho ô nào?"
            let count = max(1, slotCountProvider?() ?? 4)
            let all = makeItemButton(title: "Tất cả", tag: -1)
            all.addTarget(self, action: #selector(slotPicked(_:)), for: .touchUpInside)
            itemButtons.append(all)
            for i in 0..<count {
                let b = makeItemButton(title: "Ô \(i + 1)", tag: i)
                b.addTarget(self, action: #selector(slotPicked(_:)), for: .touchUpInside)
                itemButtons.append(b)
            }
        } else {
            centerButton.setTitle("✕", for: .normal)
            hintLabel.text = "Chọn chế độ tool"
            for (idx, mode) in ToolModes.all.enumerated() {
                let b = makeItemButton(title: mode.short, tag: idx)
                b.addTarget(self, action: #selector(modePicked(_:)), for: .touchUpInside)
                itemButtons.append(b)
            }
        }
        itemButtons.forEach { overlay.addSubview($0) }
    }

    private func makeItemButton(title: String, tag: Int) -> UIButton {
        let b = UIButton(type: .custom)
        b.tag = tag
        b.backgroundColor = .white
        b.layer.cornerRadius = 31
        b.layer.shadowColor = UIColor.black.cgColor
        b.layer.shadowOpacity = 0.25
        b.layer.shadowRadius = 5
        b.layer.shadowOffset = CGSize(width: 0, height: 2)
        b.setTitle(title, for: .normal)
        b.setTitleColor(UIColor(white: 0.15, alpha: 1), for: .normal)
        b.titleLabel?.font = .systemFont(ofSize: 10, weight: .semibold)
        b.titleLabel?.numberOfLines = 2
        b.titleLabel?.textAlignment = .center
        b.titleLabel?.adjustsFontSizeToFitWidth = true
        b.titleLabel?.minimumScaleFactor = 0.7
        b.contentEdgeInsets = UIEdgeInsets(top: 2, left: 4, bottom: 2, right: 4)
        return b
    }

    /// v23 (Bui báo 17:02 ngày 2026-12-02): bố cục 3 vòng cho đủ 30
    /// nút chế độ (v28: 32 nút, cùng bố cục 3 vòng tự co) — bản cũ 2 vòng nút cố định 62pt chỉ vừa 18 nút,
    /// 30 nút sẽ chồng che nhau trên iPhone (vòng trong 15 nút ở bán
    /// kính ~88pt chỉ cách nhau ~37pt). Cách mới: 3 vòng ở 40%/70%/
    /// 100% bán kính khả dụng, số nút mỗi vòng phân bổ tỉ lệ chu vi
    /// (bán kính), cỡ nút tự co theo ràng buộc chặt nhất trong ba
    /// ràng buộc — dây cung giữa 2 nút kề trên cùng vòng, khoảng
    /// cách giữa 2 vòng kề, khoảng hở với nút trung tâm — kẹp trong
    /// [34, 62]pt; góc các vòng lệch nhau nửa bước để nút vòng trong
    /// không thẳng hàng che nút vòng ngoài. Vòng chọn ô ít nút
    /// (≤8: "Tất cả" + tối đa 6 ô) thì 1 vòng như cũ.
    private func layoutMenu() {
        let w = bounds.width, h = bounds.height
        scopeControl.frame = CGRect(x: (w - 240) / 2, y: safeAreaInsets.top + 12, width: 240, height: 32)
        // Tâm vòng tròn: gần nút nổi nhưng kẹp trong màn để vòng không tràn.
        let maxR = min(w, h) / 2 - 44
        var center = floatButton.center
        center.x = min(max(center.x, maxR + 36), w - maxR - 36)
        center.y = min(max(center.y, maxR + 96), h - maxR - 44)
        centerButton.frame = CGRect(x: center.x - 32, y: center.y - 32, width: 64, height: 64)
        let hintY = min(center.y + maxR + 40, h - safeAreaInsets.bottom - 40)
        hintLabel.frame = CGRect(x: 16, y: hintY, width: w - 32, height: 36)
        let n = itemButtons.count
        guard n > 0, maxR > 40 else { return }
        // Bán kính các vòng + số nút từng vòng.
        let radii: [CGFloat]
        var counts: [Int]
        if n <= 8 {
            radii = [maxR * 0.72]
            counts = [n]
        } else {
            radii = [maxR * 0.40, maxR * 0.70, maxR]
            // Phân bổ tỉ lệ chu vi (tỉ lệ bán kính), làm tròn rồi sửa
            // phần dư/thiếu vào vòng ngoài cùng cho đủ n nút.
            let sumR = radii.reduce(0, +)
            counts = radii.map { max(1, Int((CGFloat(n) * $0 / sumR).rounded())) }
            var diff = n - counts.reduce(0, +)
            var ringIdx = counts.count - 1
            while diff != 0 {
                if diff > 0 { counts[ringIdx] += 1; diff -= 1 }
                else if counts[ringIdx] > 1 { counts[ringIdx] -= 1; diff += 1 }
                ringIdx = ringIdx == 0 ? counts.count - 1 : ringIdx - 1
            }
        }
        // Cỡ nút: ràng buộc chặt nhất quyết định, kẹp [34, 62].
        var diameter: CGFloat = 62
        for (ring, radius) in radii.enumerated() where counts[ring] > 1 {
            let chord = 2 * radius * CGFloat(sin(Double.pi / Double(counts[ring])))
            diameter = min(diameter, chord - 4)
        }
        for ring in 1..<radii.count {
            diameter = min(diameter, radii[ring] - radii[ring - 1] - 4)
        }
        // Khoảng hở với nút trung tâm (bán kính 32) ở vòng trong nhất.
        diameter = min(diameter, 2 * (radii[0] - 32 - 2))
        diameter = min(max(diameter, 34), 62)
        let half = diameter / 2
        var idx = 0
        for (ring, radius) in radii.enumerated() {
            let countInRing = counts[ring]
            // Vòng chẵn/lẻ lệch nửa bước góc để không thẳng hàng.
            let offset = ring % 2 == 1 ? Double.pi / Double(max(1, countInRing)) : 0
            for j in 0..<countInRing {
                guard idx < n else { break }
                let b = itemButtons[idx]
                let angle = -Double.pi / 2 + offset + 2 * Double.pi * Double(j) / Double(max(1, countInRing))
                let cx = center.x + CGFloat(cos(angle)) * radius
                let cy = center.y + CGFloat(sin(angle)) * radius
                b.frame = CGRect(x: cx - half, y: cy - half, width: diameter, height: diameter)
                b.layer.cornerRadius = half
                b.titleLabel?.font = .systemFont(ofSize: max(8, diameter * 0.21), weight: .semibold)
                idx += 1
            }
        }
    }

    @objc private func modePicked(_ sender: UIButton) {
        guard ToolModes.all.indices.contains(sender.tag) else { return }
        let mode = ToolModes.all[sender.tag]
        if scopeControl.selectedSegmentIndex == 0 {
            let count = max(1, slotCountProvider?() ?? 4)
            onApply?(mode, Array(0..<count))
            closeMenu()
        } else {
            pickingSlotForItem = mode
            buildItems()
            layoutMenu()
        }
    }

    @objc private func slotPicked(_ sender: UIButton) {
        guard let item = pickingSlotForItem else { return }
        if sender.tag < 0 {
            let count = max(1, slotCountProvider?() ?? 4)
            onApply?(item, Array(0..<count))
        } else {
            onApply?(item, [sender.tag])
        }
        // Áp xong quay lại vòng chế độ để áp tiếp ô/chế độ khác; chạm nền
        // hoặc nút X để đóng.
        pickingSlotForItem = nil
        buildItems()
        layoutMenu()
    }
}
