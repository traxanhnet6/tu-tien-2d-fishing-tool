import UIKit

/// Màn hình chính: thanh điều khiển + lưới ô tài khoản (2/3/4/6).
/// Thu nhỏ lưới: ẩn lưới, hiện nút tròn trong app — các webview vẫn sống
/// (iOS không cho cửa sổ nổi đè app khác, và app bị treo khi vào nền).
final class ViewController: UIViewController {

    private var cells: [AccountWebView] = []
    private var cellCount: Int = UserDefaults.standard.integer(forKey: "ttpx.cellCount")
    // Tiết kiệm pin (v3): ô đang chọn chạy đầy đủ, ô khác bóp rAF.
    private var selectedIndex: Int = 0
    private var gridMinimized = false
    private let gridContainer = UIView()
    private let topBar = UIView()
    private let countControl = UISegmentedControl(items: ["2 ô", "3 ô", "4 ô", "6 ô"])
    private let minimizeButton = UIButton(type: .system)
    private let pipButton = UIButton(type: .system)
    private let updateButton = UIButton(type: .system)
    private let reloadButton = UIButton(type: .system)
    private let proxyButton = UIButton(type: .system)
    private let statusLabel = UILabel()
    private let bubbleButton = UIButton(type: .custom)

    private let counts = [2, 3, 4, 6]

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        if !counts.contains(cellCount) { cellCount = 4 }

        setupTopBar()
        setupGrid()
        setupBubble()

        // PiP giữ nền (v3): gắn lớp video 1x1 + nút bật/tắt trên thanh trên.
        PiPManager.shared.attach(to: view)
        PiPManager.shared.onStateChanged = { [weak self] in self?.updatePiPButton() }
        updatePiPButton()

        ToolManager.shared.onToolUpdated = { [weak self] in
            self?.cells.forEach { $0.rebuildWithCurrentTool() }
            self?.updateStatus()
        }
        ToolManager.shared.startAutoUpdate()
        updateStatus()

        // v6: kiểm tra bản mới của app qua server (có bản mới thì báo +
        // nút mở link tải; mỗi build chỉ báo 1 lần).
        AppUpdateManager.shared.checkForUpdate(force: true)
    }

    private func setupTopBar() {
        topBar.backgroundColor = UIColor(white: 0.12, alpha: 1)
        view.addSubview(topBar)

        countControl.selectedSegmentIndex = counts.firstIndex(of: cellCount) ?? 2
        countControl.addTarget(self, action: #selector(countChanged), for: .valueChanged)
        topBar.addSubview(countControl)

        minimizeButton.setTitle("Thu nhỏ", for: .normal)
        minimizeButton.addTarget(self, action: #selector(minimizeGrid), for: .touchUpInside)
        topBar.addSubview(minimizeButton)

        pipButton.addTarget(self, action: #selector(togglePiP), for: .touchUpInside)
        topBar.addSubview(pipButton)

        updateButton.setTitle("Cập nhật tool", for: .normal)
        updateButton.addTarget(self, action: #selector(updateToolNow), for: .touchUpInside)
        topBar.addSubview(updateButton)

        reloadButton.setTitle("Tải lại", for: .normal)
        reloadButton.addTarget(self, action: #selector(reloadAll), for: .touchUpInside)
        topBar.addSubview(reloadButton)

        // v6: chọn proxy cho từng ô.
        proxyButton.setTitle("Proxy", for: .normal)
        proxyButton.addTarget(self, action: #selector(openProxySettings), for: .touchUpInside)
        topBar.addSubview(proxyButton)

        // Hàng nút thứ 2 chữ nhỏ hơn để vừa 5 nút trên màn hẹp.
        for b in [minimizeButton, pipButton, updateButton, reloadButton, proxyButton] {
            b.titleLabel?.font = .systemFont(ofSize: 14)
            b.titleLabel?.adjustsFontSizeToFitWidth = true
            b.titleLabel?.minimumScaleFactor = 0.8
        }

        statusLabel.textColor = .white
        statusLabel.font = .systemFont(ofSize: 11)
        topBar.addSubview(statusLabel)
    }

    private func setupGrid() {
        view.addSubview(gridContainer)
        rebuildCells()
    }

    private func setupBubble() {
        bubbleButton.backgroundColor = UIColor.systemGreen
        bubbleButton.layer.cornerRadius = 28
        bubbleButton.titleLabel?.font = .systemFont(ofSize: 11, weight: .bold)
        bubbleButton.setTitleColor(.white, for: .normal)
        bubbleButton.isHidden = true
        bubbleButton.addTarget(self, action: #selector(restoreGrid), for: .touchUpInside)
        view.addSubview(bubbleButton)
    }

    private func rebuildCells() {
        cells.forEach { $0.removeFromSuperview() }
        cells = (0..<cellCount).map { i in
            // v4: ô chưa chọn bóp rAF ngay từ khung hình đầu (không chờ chọn
            // mới bóp) + tải lệch nhau 400ms/ô để giảm nóng máy lúc mở app.
            let cell = AccountWebView(slotIndex: i,
                                      initialRafMs: i == selectedIndex ? 0 : 200,
                                      loadDelay: Double(i) * 0.4)
            cell.layer.borderWidth = 0.5
            cell.layer.borderColor = UIColor.darkGray.cgColor
            // Chạm ô để chọn ô (không nuốt chạm của game).
            let tap = UITapGestureRecognizer(target: self, action: #selector(cellTapped(_:)))
            tap.cancelsTouchesInView = false
            cell.addGestureRecognizer(tap)
            gridContainer.addSubview(cell)
            return cell
        }
        if selectedIndex >= cellCount { selectedIndex = 0 }
        applyPowerModes()
        view.setNeedsLayout()
    }

    @objc private func cellTapped(_ recognizer: UITapGestureRecognizer) {
        guard let cell = recognizer.view as? AccountWebView else { return }
        if selectedIndex != cell.slotIndex {
            selectedIndex = cell.slotIndex
            applyPowerModes()
        }
    }

    /// Tiết kiệm pin: ô đang chọn chạy đầy đủ (rAF theo vsync), ô chưa chọn
    /// bóp rAF 200ms (~5fps, v4 mạnh hơn v3 100ms); lưới thu nhỏ thì mọi ô
    /// bóp 1000ms (~1fps — vẽ gần như dừng hẳn nhưng vòng game còn sống để
    /// acc nền không đứng). Ô đang chọn viền xanh.
    private func applyPowerModes() {
        for cell in cells {
            if gridMinimized {
                cell.setPowerMode(rafMs: 1000)
            } else if cell.slotIndex == selectedIndex {
                cell.setPowerMode(rafMs: 0)
            } else {
                cell.setPowerMode(rafMs: 200)
            }
            if !gridMinimized && cell.slotIndex == selectedIndex {
                cell.layer.borderWidth = 2
                cell.layer.borderColor = UIColor.systemGreen.cgColor
            } else {
                cell.layer.borderWidth = 0.5
                cell.layer.borderColor = UIColor.darkGray.cgColor
            }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        let safe = view.safeAreaInsets
        let barH: CGFloat = 84
        topBar.frame = CGRect(x: 0, y: safe.top, width: view.bounds.width, height: barH)

        let w = view.bounds.width
        countControl.frame = CGRect(x: 8, y: 6, width: min(240, w - 16), height: 30)
        statusLabel.frame = CGRect(x: 256, y: 6, width: max(0, w - 264), height: 30)
        // Hàng nút thứ 2 (5 nút) chia theo tỉ lệ để vừa mọi bề rộng màn.
        let rowButtons: [(UIButton, CGFloat)] = [
            (minimizeButton, 72), (pipButton, 80), (updateButton, 100),
            (reloadButton, 56), (proxyButton, 52)
        ]
        let gap: CGFloat = 4
        let totalWeight = rowButtons.reduce(CGFloat(0)) { $0 + $1.1 }
        let avail = w - 16 - gap * CGFloat(rowButtons.count - 1)
        var bx: CGFloat = 8
        for (btn, weight) in rowButtons {
            let bw = avail * weight / totalWeight
            btn.frame = CGRect(x: bx, y: 42, width: bw, height: 34)
            bx += bw + gap
        }

        let gridY = safe.top + barH
        gridContainer.frame = CGRect(x: 0, y: gridY, width: w, height: view.bounds.height - gridY - safe.bottom)
        layoutCells()

        bubbleButton.frame = CGRect(x: w - 72, y: view.bounds.height - safe.bottom - 72, width: 56, height: 56)
    }

    private func layoutCells() {
        guard !cells.isEmpty else { return }
        let size = gridContainer.bounds.size
        let landscape = size.width > size.height
        let cols: Int
        switch cellCount {
        case 2: cols = landscape ? 2 : 1
        case 3: cols = landscape ? 3 : 1
        case 4: cols = 2
        case 6: cols = landscape ? 3 : 2
        default: cols = 2
        }
        let rows = Int(ceil(Double(cellCount) / Double(cols)))
        let cw = size.width / CGFloat(cols)
        let ch = size.height / CGFloat(rows)
        for (i, cell) in cells.enumerated() {
            let r = i / cols, c = i % cols
            cell.frame = CGRect(x: CGFloat(c) * cw, y: CGFloat(r) * ch, width: cw, height: ch)
        }
    }

    // MARK: - Hành động

    @objc private func countChanged() {
        cellCount = counts[countControl.selectedSegmentIndex]
        UserDefaults.standard.set(cellCount, forKey: "ttpx.cellCount")
        rebuildCells()
        updateStatus()
    }

    @objc private func minimizeGrid() {
        gridMinimized = true
        gridContainer.isHidden = true
        topBar.isHidden = true
        bubbleButton.setTitle("\(cellCount) acc", for: .normal)
        bubbleButton.isHidden = false
        applyPowerModes()
    }

    @objc private func restoreGrid() {
        gridMinimized = false
        gridContainer.isHidden = false
        topBar.isHidden = false
        bubbleButton.isHidden = true
        applyPowerModes()
        view.setNeedsLayout()
    }

    @objc private func togglePiP() {
        PiPManager.shared.setEnabled(!PiPManager.shared.isEnabled)
        updatePiPButton()
    }

    private func updatePiPButton() {
        let on = PiPManager.shared.isEnabled
        pipButton.setTitle(on ? "PiP: Bật" : "PiP: Tắt", for: .normal)
        pipButton.setTitleColor(on ? .systemGreen : nil, for: .normal)
    }

    @objc private func updateToolNow() {
        statusLabel.text = "Đang kiểm tra tool…"
        // v5: bấm tay = force (bỏ qua throttle 60s). Áp bản mới do
        // onToolUpdated dựng lại mọi ô (đăng nhập giữ theo data store từng
        // ô) — ở đây chỉ cập nhật dòng trạng thái, không dựng trùng lần 2.
        ToolManager.shared.checkForUpdate(force: true) { [weak self] _ in
            self?.updateStatus()
        }
    }

    @objc private func reloadAll() {
        cells.forEach { $0.reload() }
    }

    // v6: mở màn hình chọn proxy từng ô; lưu xong dựng lại ô nào đổi proxy
    // để áp proxy mới (đăng nhập giữ theo data store từng ô).
    @objc private func openProxySettings() {
        let vc = ProxySettingsViewController()
        vc.modalPresentationStyle = .fullScreen
        vc.onSave = { [weak self] changed in
            guard let self = self else { return }
            for cell in self.cells where changed.contains(cell.slotIndex) {
                cell.rebuildWithCurrentTool()
            }
            self.updateStatus()
        }
        present(vc, animated: true)
    }

    private func updateStatus() {
        var text = "Tool v\(ToolManager.shared.toolVersion) · \(cellCount) ô"
        let proxied = ProxyStore.enabledSlots()
        if !proxied.isEmpty {
            text += " · Proxy: " + proxied.map { "ô\($0 + 1)" }.joined(separator: ",")
        }
        statusLabel.text = text
    }
}
