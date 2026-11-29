import UIKit

/// Một chế độ tool trong bảng chọn nhanh (v10 — lệnh Bui 00:03 ngày
/// 2026-11-30). `api` là tên hàm bắt đầu chế độ trong `window.__ttpxTool`
/// của tool (tool phơi ra ở page world); `short` là nhãn ngắn trên nút tròn.
struct ToolModeItem {
    let api: String
    let short: String
    let full: String
}

/// Danh sách chế độ tool có hàm bắt đầu trong __ttpxApi của tool v2.0.42.
enum ToolModes {
    static let all: [ToolModeItem] = [
        ToolModeItem(api: "startSchedule", short: "Lịch trình", full: "Lịch trình"),
        ToolModeItem(api: "startAutoFarm", short: "Auto Farm", full: "Auto Farm"),
        ToolModeItem(api: "startFarm", short: "Farm", full: "Farm"),
        ToolModeItem(api: "startDC", short: "Dược Công", full: "Dược Công"),
        ToolModeItem(api: "startFish", short: "Câu cá", full: "Câu cá"),
        ToolModeItem(api: "startConBang", short: "Côn Bằng", full: "Câu Côn Bằng"),
        ToolModeItem(api: "startHoTay", short: "Hồ Tây", full: "Câu cá Hồ Tây"),
        ToolModeItem(api: "startRua", short: "Farm rùa", full: "Tổ đội farm rùa"),
        ToolModeItem(api: "startHuyet", short: "Huyết Xích", full: "Huyết Xích"),
        ToolModeItem(api: "startBoss", short: "Boss", full: "Căn giờ Boss"),
        ToolModeItem(api: "startQuest", short: "Nhiệm vụ", full: "Nhiệm vụ chính"),
        ToolModeItem(api: "startVetNut", short: "Khe Nứt", full: "Khe Nứt"),
        ToolModeItem(api: "startCayCap", short: "Cày cấp", full: "Cày cấp tân thủ"),
        ToolModeItem(api: "startGachaFree", short: "Bí tịch", full: "Rút bí tịch miễn phí"),
        ToolModeItem(api: "startGather", short: "Thu thập", full: "Thu thập"),
        ToolModeItem(api: "startDaiHoi", short: "Đại Hội", full: "Đại Hội"),
        ToolModeItem(api: "startChienTruong", short: "Chiến Trường", full: "Vạn Hoang Chiến Trường"),
        ToolModeItem(api: "startSySach", short: "Sỹ Sách", full: "Sỹ Sách Điện")
    ]
}

/// Nút tròn nổi + menu tròn chọn nhanh chế độ tool (v10, mẫu Bui gửi
/// 00:04 ngày 2026-11-30): chạm nút tròn nổi → nền mờ, nút X xanh ở
/// giữa, các nút chức năng tròn trắng xếp vòng quanh nút trung tâm.
/// Phạm vi áp: "Tất cả các ô" hoặc "Từng ô" (chọn chế độ xong chọn ô).
final class ToolModeRadialMenu: UIView {

    /// Áp chế độ: (api, danh sách slotIndex đích).
    var onApply: ((String, [Int]) -> Void)?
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
    private var pickingSlotForApi: String? = nil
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
        pickingSlotForApi = nil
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
        pickingSlotForApi = nil
        UIView.animate(withDuration: 0.15, animations: { self.overlay.alpha = 0 }) { _ in
            self.overlay.isHidden = true
        }
    }

    @objc private func centerTapped() {
        if pickingSlotForApi != nil {
            // Đang ở vòng chọn ô: nút trung tâm quay lại vòng chế độ.
            pickingSlotForApi = nil
            buildItems()
            layoutMenu()
        } else {
            closeMenu()
        }
    }

    private func buildItems() {
        itemButtons.forEach { $0.removeFromSuperview() }
        itemButtons = []
        if let api = pickingSlotForApi {
            centerButton.setTitle("←", for: .normal)
            let full = ToolModes.all.first { $0.api == api }?.full ?? api
            hintLabel.text = "Áp \"\(full)\" cho ô nào?"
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

    private func layoutMenu() {
        let w = bounds.width, h = bounds.height
        scopeControl.frame = CGRect(x: (w - 240) / 2, y: safeAreaInsets.top + 12, width: 240, height: 32)
        // Tâm vòng tròn: gần nút nổi nhưng kẹp trong màn để vòng không tràn.
        let maxR = min(w, h) / 2 - 44
        let innerR = maxR * 0.58
        var center = floatButton.center
        center.x = min(max(center.x, maxR + 36), w - maxR - 36)
        center.y = min(max(center.y, maxR + 96), h - maxR - 44)
        centerButton.frame = CGRect(x: center.x - 32, y: center.y - 32, width: 64, height: 64)
        hintLabel.frame = CGRect(x: 16, y: center.y + maxR + 44, width: w - 32, height: 36)
        // Hai vòng: vòng trong chứa nửa đầu, vòng ngoài nửa sau (bắt đầu từ đỉnh).
        let half = (itemButtons.count + 1) / 2
        for (i, b) in itemButtons.enumerated() {
            let ring = i < half ? 0 : 1
            let idxInRing = ring == 0 ? i : i - half
            let countInRing = ring == 0 ? half : itemButtons.count - half
            let radius = ring == 0 ? innerR : maxR
            let angle = -Double.pi / 2 + 2 * Double.pi * Double(idxInRing) / Double(max(1, countInRing))
            let cx = center.x + CGFloat(cos(angle)) * radius
            let cy = center.y + CGFloat(sin(angle)) * radius
            b.frame = CGRect(x: cx - 31, y: cy - 31, width: 62, height: 62)
        }
    }

    @objc private func modePicked(_ sender: UIButton) {
        guard ToolModes.all.indices.contains(sender.tag) else { return }
        let mode = ToolModes.all[sender.tag]
        if scopeControl.selectedSegmentIndex == 0 {
            let count = max(1, slotCountProvider?() ?? 4)
            onApply?(mode.api, Array(0..<count))
            closeMenu()
        } else {
            pickingSlotForApi = mode.api
            buildItems()
            layoutMenu()
        }
    }

    @objc private func slotPicked(_ sender: UIButton) {
        guard let api = pickingSlotForApi else { return }
        if sender.tag < 0 {
            let count = max(1, slotCountProvider?() ?? 4)
            onApply?(api, Array(0..<count))
        } else {
            onApply?(api, [sender.tag])
        }
        // Áp xong quay lại vòng chế độ để áp tiếp ô/chế độ khác; chạm nền
        // hoặc nút X để đóng.
        pickingSlotForApi = nil
        buildItems()
        layoutMenu()
    }
}
