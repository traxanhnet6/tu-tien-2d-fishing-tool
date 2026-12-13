import UIKit
import UserNotifications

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
    // v26 (Bui lệnh 06:40 ngày 2026-12-04): thêm chạy 1 màn hình (1 ô).
    private let countControl = UISegmentedControl(items: ["1 ô", "2 ô", "3 ô", "4 ô", "6 ô"])
    private let minimizeButton = UIButton(type: .system)
    private let pipButton = UIButton(type: .system)
    private let updateButton = UIButton(type: .system)
    private let reloadButton = UIButton(type: .system)
    private let proxyButton = UIButton(type: .system)
    // v12 (lệnh Bui 00:43 ngày 2026-11-30): nút nhập mã mở khóa tool ngay
    // trên thanh trên màn hình chính + hiện trạng thái đã mở/chưa.
    // v22 (lệnh Bui 15:11 ngày 2026-12-02): nút Mã khóa chuyển xuống
    // hàng nút thứ 4 cạnh nút Hẹn giờ/Cài đặt tổ đội; mã lưu bền
    // UserDefaults `ttpx.keycode.v1` (đọc dự phòng khóa cũ v12), áp
    // xuống từng ô qua applyKeyCode (ghi localStorage + bấm mở khóa +
    // poll trạng thái), dòng trạng thái app báo chưa nhập/đã áp N ô/
    // mã sai hoặc hết hạn.
    private let keyButton = UIButton(type: .system)
    private var keyUnlocked = false
    private var keyStatusLine = "Mã khóa: chưa nhập mã"
    private let statusLabel = UILabel()
    private let bubbleButton = UIButton(type: .custom)
    // v9: hàng nút thứ 3 (10 tính năng Bui chọn 23:45 ngày 2026-11-29).
    // v14 (lệnh Bui 08:17 ngày 2026-11-30): bỏ nút "Pin mạnh" — bỏ hẳn bóp
    // khung hình, mọi ô chạy tốc độ gốc như trước khi thêm bóp.
    private let shotButton = UIButton(type: .system)
    private let freezeButton = UIButton(type: .system)
    private let rotateButton = UIButton(type: .system)
    private let loginButton = UIButton(type: .system)
    private let nameButton = UIButton(type: .system)
    private let keepAliveButton = UIButton(type: .system)
    private let screenOnButton = UIButton(type: .system)
    private let locationButton = UIButton(type: .system)
    // v13 (lệnh Bui 07:33 ngày 2026-11-30): nút mở màn hình Tổ đội rùa.
    private let turtleButton = UIButton(type: .system)
    // v16 (lệnh Bui 13:42 ngày 2026-12-01): nút mở màn hình Cài đặt tổ đội
    // (cài đặt dùng chung cho Auto Farm/Lịch trình/tổ đội rùa/Yên Lãng/Huyết Xích).
    private let partyButton = UIButton(type: .system)
    // v21 (lệnh Bui 15:04 ngày 2026-12-02: "Thêm nút hẹn giờ như trong
    // bản apk"): nút Hẹn giờ riêng trên thanh trên như APK — mở thẳng
    // mục Hẹn giờ (khung giờ Từ–đến + khung riêng Luyện Khí/Trúc Cơ từng
    // chức năng, áp xuống tool qua htSet) trong màn hình Cài đặt tổ đội.
    private let henGioButton = UIButton(type: .system)
    private var screenKeepOn = UserDefaults.standard.bool(forKey: "ttpx.screenKeepOn")
    private var savedBrightness: CGFloat = 0.5
    // v9: trạng thái tính năng mới. (v14: bỏ strongSave/pin mạnh cùng bóp khung hình.)
    private var fullscreenSlot: Int? = nil
    private var cellOrder: [Int] = (UserDefaults.standard.array(forKey: "ttpx.cellOrder") as? [Int]) ?? []
    private var frozenSlots: Set<Int> = Set((UserDefaults.standard.array(forKey: "ttpx.frozenSlots") as? [Int]) ?? [])
    private var orientationMode = UserDefaults.standard.integer(forKey: "ttpx.orientationMode") // 0 tự, 1 dọc, 2 ngang
    private var statusTimer: Timer?
    // v19 (Bui lệnh 13:58 ngày 2026-12-02): watchdog proxy 5 phút — ô nào ở
    // chế độ Tự động mà proxy chết (hoặc chưa có proxy) thì tự tìm proxy sống
    // khác (danh sách riêng trước) + dựng lại ô đó.
    private var proxyWatchTimer: Timer?
    private var proxyWatchBusy = false
    // v29: hàng đợi đổi proxy khi ô báo lỗi tải trang do proxy — xử lý
    // tuần tự từng ô để 4 ô lỗi cùng lúc không giành nhau một proxy.
    private var proxyRotationQueue: [Int] = []
    private var proxyRotationBusy = false
    private var dragStartCenter: CGPoint = .zero
    // v10: nút tròn nổi + menu tròn chọn nhanh chế độ tool.
    private let toolMenu = ToolModeRadialMenu()

    private let counts = [1, 2, 3, 4, 6]

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        if !counts.contains(cellCount) { cellCount = 4 }

        setupTopBar()
        setupGrid()
        setupBubble()

        // v10 (lệnh Bui 00:03 ngày 2026-11-30): nút tròn nổi "Tool" — chạm
        // hiện menu tròn chọn chế độ, áp cho tất cả các ô hoặc từng ô.
        toolMenu.frame = view.bounds
        toolMenu.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        toolMenu.slotCountProvider = { [weak self] in self?.cells.count ?? 4 }
        toolMenu.onApply = { [weak self] item, slots in
            guard let self = self else { return }
            for i in slots where self.cells.indices.contains(i) {
                self.cells[i].startToolMode(item: item)
            }
        }
        view.addSubview(toolMenu)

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

        // v9: xin quyền thông báo (cảnh báo ô bị đăng xuất) + áp khóa xoay
        // đã lưu + nhịp làm mới dòng trạng thái từng ô trên thanh trên.
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
        applyOrientationLock()
        updateRotateButton()
        statusTimer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in
            self?.updateStatus()
        }
        proxyWatchTimer = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in
            self?.checkAutoProxies()
        }
        // v9 (lệnh 23:47): giữ nền bằng âm thanh im lặng + nhịp tim cho tool.
        KeepAliveManager.shared.onHeartbeat = { [weak self] in
            self?.cells.forEach { $0.heartbeatPoke() }
        }
        KeepAliveManager.shared.startIfEnabled()
        updateKeepAliveButton()
        // v9 (lệnh 23:49 + 23:50): giữ màn hình sáng + giảm sáng tối thiểu
        // (cách chắc nhất — app vẫn tiền cảnh) và giữ nền bằng vị trí.
        savedBrightness = UIScreen.main.brightness
        applyScreenKeepOn()
        updateScreenOnButton()
        LocationKeepAlive.shared.startIfEnabled()
        updateLocationButton()
        NotificationCenter.default.addObserver(
            self, selector: #selector(appWillResignActive),
            name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(
            self, selector: #selector(appDidBecomeActive),
            name: UIApplication.didBecomeActiveNotification, object: nil)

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

        // v12 (lệnh Bui 00:43 ngày 2026-11-30) + v22 (lệnh 15:11 ngày
        // 2026-12-02): nhập mã mở khóa tool ngay bên ngoài (thanh trên,
        // hàng nút thứ 4 cạnh Hẹn giờ/Cài đặt tổ đội) — chạm là hiện hộp
        // nhập mã 6 ký tự, lưu bền + áp cho mọi ô; tiêu đề nút hiện
        // trạng thái đã mở khóa/chưa.
        keyButton.addTarget(self, action: #selector(openKeyEntry), for: .touchUpInside)
        topBar.addSubview(keyButton)
        updateKeyButton()

        // Hàng nút thứ 2 chữ nhỏ hơn để vừa 5 nút trên màn hẹp (v22: nút
        // Mã khóa chuyển xuống hàng 4 cạnh Hẹn giờ).
        for b in [minimizeButton, pipButton, updateButton, reloadButton, proxyButton] {
            b.titleLabel?.font = .systemFont(ofSize: 14)
            b.titleLabel?.adjustsFontSizeToFitWidth = true
            b.titleLabel?.minimumScaleFactor = 0.8
        }

        // v9: hàng nút thứ 3 — chụp ô / đóng băng / xoay / đăng nhập tự
        // động / tên ô. (v14: bỏ nút pin mạnh.)
        shotButton.setTitle("Chụp ô", for: .normal)
        shotButton.addTarget(self, action: #selector(screenshotSelected), for: .touchUpInside)
        freezeButton.setTitle("Đóng băng", for: .normal)
        freezeButton.addTarget(self, action: #selector(toggleFreeze), for: .touchUpInside)
        rotateButton.addTarget(self, action: #selector(cycleOrientation), for: .touchUpInside)
        loginButton.setTitle("Đăng nhập", for: .normal)
        loginButton.addTarget(self, action: #selector(openLoginSettings), for: .touchUpInside)
        nameButton.setTitle("Tên ô", for: .normal)
        nameButton.addTarget(self, action: #selector(editNameNote), for: .touchUpInside)
        keepAliveButton.addTarget(self, action: #selector(toggleKeepAlive), for: .touchUpInside)
        screenOnButton.addTarget(self, action: #selector(toggleScreenKeepOn), for: .touchUpInside)
        locationButton.addTarget(self, action: #selector(toggleLocationKeepAlive), for: .touchUpInside)
        turtleButton.setTitle("Tổ đội rùa", for: .normal)
        turtleButton.addTarget(self, action: #selector(openTurtlePartySettings), for: .touchUpInside)
        partyButton.setTitle("Cài đặt tổ đội", for: .normal)
        partyButton.addTarget(self, action: #selector(openPartySettings), for: .touchUpInside)
        // v21: nút Hẹn giờ riêng (như APK) — mở thẳng mục Hẹn giờ.
        henGioButton.setTitle("Hẹn giờ", for: .normal)
        henGioButton.addTarget(self, action: #selector(openHenGioSettings), for: .touchUpInside)
        for b in [shotButton, freezeButton, rotateButton, loginButton, nameButton, keepAliveButton, screenOnButton, locationButton, turtleButton, partyButton, henGioButton, keyButton] {
            b.titleLabel?.font = .systemFont(ofSize: 12)
            b.titleLabel?.adjustsFontSizeToFitWidth = true
            b.titleLabel?.minimumScaleFactor = 0.7
            topBar.addSubview(b)
        }

        statusLabel.textColor = .white
        statusLabel.font = .systemFont(ofSize: 10)
        statusLabel.numberOfLines = 2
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
            // v14 (lệnh Bui 08:17 ngày 2026-11-30): bỏ bóp khung hình —
            // mọi ô chạy tốc độ gốc ngay từ khung hình đầu; tải lệch nhau
            // 400ms/ô để giảm đỉnh tải lúc mở app.
            let cell = AccountWebView(slotIndex: i,
                                      initialRafMs: 0,
                                      loadDelay: Double(i) * 0.4)
            cell.layer.borderWidth = 0.5
            cell.layer.borderColor = UIColor.darkGray.cgColor
            // Chạm ô để chọn ô (không nuốt chạm của game).
            let tap = UITapGestureRecognizer(target: self, action: #selector(cellTapped(_:)))
            tap.cancelsTouchesInView = false
            // v9 tính năng 1: chạm đúp phóng ô toàn màn / chạm đúp nữa về lưới.
            let doubleTap = UITapGestureRecognizer(target: self, action: #selector(cellDoubleTapped(_:)))
            doubleTap.numberOfTapsRequired = 2
            doubleTap.cancelsTouchesInView = false
            tap.require(toFail: doubleTap)
            cell.addGestureRecognizer(tap)
            cell.addGestureRecognizer(doubleTap)
            // v9 tính năng 8: nhấn giữ kéo thả sắp xếp thứ tự ô.
            let drag = UILongPressGestureRecognizer(target: self, action: #selector(cellDragged(_:)))
            drag.minimumPressDuration = 0.5
            drag.cancelsTouchesInView = false
            cell.addGestureRecognizer(drag)
            // v9 tính năng 2 + 9 + 10: tên/ghi chú đã lưu, đóng băng, trạng thái.
            let savedName = UserDefaults.standard.string(forKey: "ttpx.slot.\(i).name") ?? ""
            let savedNote = UserDefaults.standard.string(forKey: "ttpx.slot.\(i).note") ?? ""
            cell.setNameNote(name: savedName, note: savedNote)
            if frozenSlots.contains(i) { cell.setFrozen(true) }
            cell.onStatusChanged = { [weak self] in self?.updateStatus() }
            cell.onProxyLoadFailure = { [weak self] slot in
                self?.handleProxyLoadFailure(slot: slot)
            }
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

    /// v14 (lệnh Bui 08:17 ngày 2026-11-30): bỏ hẳn bóp khung hình — mọi ô
    /// chạy tốc độ gốc (rAF theo vsync) như trước khi thêm bóp, kể cả ô
    /// chưa chọn và khi lưới thu nhỏ. Chỉ ô người dùng tự đóng băng mới
    /// dừng vẽ (tính năng 9, bật/tắt tay từng ô). Ô đang chọn viền xanh.
    private func applyPowerModes() {
        for cell in cells {
            if frozenSlots.contains(cell.slotIndex) {
                cell.setPowerMode(rafMs: -1)
            } else {
                cell.setPowerMode(rafMs: 0)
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
        // v9: thanh trên cao hơn để chứa hàng nút thứ 3 + 4.
        let barH: CGFloat = 160
        topBar.frame = CGRect(x: 0, y: safe.top, width: view.bounds.width, height: barH)

        let w = view.bounds.width
        // v26: 5 mục chọn số ô (thêm "1 ô") nên nới bề rộng 240 -> 260.
        countControl.frame = CGRect(x: 8, y: 6, width: min(260, w - 16), height: 30)
        statusLabel.frame = CGRect(x: 276, y: 6, width: max(0, w - 284), height: 30)
        // Hàng nút thứ 2 (5 nút; v22 nút Mã khóa chuyển xuống hàng 4)
        // chia theo tỉ lệ để vừa mọi bề rộng màn.
        let rowButtons: [(UIButton, CGFloat)] = [
            (minimizeButton, 64), (pipButton, 72), (updateButton, 92),
            (reloadButton, 50), (proxyButton, 48)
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
        // v9: hàng nút thứ 3 (6 nút, v14 bỏ pin mạnh) chia đều.
        let row3: [UIButton] = [shotButton, freezeButton, rotateButton, loginButton, nameButton, keepAliveButton]
        let bw3 = (w - 16 - gap * CGFloat(row3.count - 1)) / CGFloat(row3.count)
        for (idx, btn) in row3.enumerated() {
            btn.frame = CGRect(x: 8 + CGFloat(idx) * (bw3 + gap), y: 80, width: bw3, height: 34)
        }
        // v9 (lệnh 23:49 + 23:50): hàng nút thứ 4 — giữ màn hình sáng +
        // giữ nền bằng vị trí. v13: thêm nút Tổ đội rùa. v16: thêm nút
        // Cài đặt tổ đội (4 nút chia đều như cũ). v21: thêm nút Hẹn giờ
        // riêng như APK (5 nút chia đều). v22: thêm nút Mã khóa cạnh
        // Hẹn giờ/Cài đặt tổ đội (6 nút chia đều).
        let row4: [UIButton] = [screenOnButton, locationButton, turtleButton, partyButton, henGioButton, keyButton]
        let bw4 = (w - 16 - gap * CGFloat(row4.count - 1)) / CGFloat(row4.count)
        for (idx, btn) in row4.enumerated() {
            btn.frame = CGRect(x: 8 + CGFloat(idx) * (bw4 + gap), y: 118, width: bw4, height: 34)
        }

        let gridY = safe.top + barH
        gridContainer.frame = CGRect(x: 0, y: gridY, width: w, height: view.bounds.height - gridY - safe.bottom)
        layoutCells()

        bubbleButton.frame = CGRect(x: w - 72, y: view.bounds.height - safe.bottom - 72, width: 56, height: 56)
    }

    /// Thứ tự hiển thị các ô (tính năng 8: kéo thả sắp xếp, lưu bền).
    /// cellOrder chứa slotIndex theo vị trí hiển thị; thiếu/thừa thì chuẩn hoá.
    private func displayOrder() -> [Int] {
        var order = cellOrder.filter { $0 >= 0 && $0 < cellCount }
        for i in 0..<cellCount where !order.contains(i) { order.append(i) }
        return order
    }

    private func layoutCells() {
        guard !cells.isEmpty else { return }
        let size = gridContainer.bounds.size
        // v9 tính năng 1: ô toàn màn hình chiếm trọn lưới, ô khác ẩn
        // (webview vẫn sống, chỉ không hiện).
        if let fs = fullscreenSlot, let cell = cells.first(where: { $0.slotIndex == fs }) {
            for c in cells { c.isHidden = c.slotIndex != fs }
            cell.frame = CGRect(origin: .zero, size: size)
            return
        }
        for c in cells { c.isHidden = false }
        let landscape = size.width > size.height
        let cols: Int
        switch cellCount {
        case 1: cols = 1
        case 2: cols = landscape ? 2 : 1
        case 3: cols = landscape ? 3 : 1
        case 4: cols = 2
        case 6: cols = landscape ? 3 : 2
        default: cols = 2
        }
        let rows = Int(ceil(Double(cellCount) / Double(cols)))
        let cw = size.width / CGFloat(cols)
        let ch = size.height / CGFloat(rows)
        let order = displayOrder()
        for (pos, slot) in order.enumerated() {
            guard let cell = cells.first(where: { $0.slotIndex == slot }) else { continue }
            let r = pos / cols, c = pos % cols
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

    // v19: watchdog proxy — mỗi 5 phút kiểm lại proxy các ô đang ở chế độ
    // Tự động; chết (hoặc chưa có proxy dùng được) thì tự tìm proxy sống
    // khác (danh sách riêng trước) rồi dựng lại ô đó. Proxy miễn phí chết
    // nhanh nên vòng này là đường giữ mạng cho các ô tự động.
    private func checkAutoProxies() {
        guard !proxyWatchBusy else { return }
        proxyWatchBusy = true
        Task { @MainActor in
            defer { self.proxyWatchBusy = false }
            for slot in 0..<ProxyStore.slotCount {
                guard UserDefaults.standard.bool(forKey: "ttpx.slot.\(slot).proxyAuto") else { continue }
                let cfg = ProxyStore.load(slot: slot)
                var needNew = !cfg.isUsable
                if !needNew {
                    let alive = await ProxyPool.testConfig(cfg, password: ProxyStore.password(slot: slot))
                    needNew = alive == nil
                }
                guard needNew else { continue }
                if let found = await ProxyPool.findForSlot(slot) {
                    ProxyStore.save(slot: slot, config: found.config, password: found.password)
                } else if cfg.isUsable {
                    // v29: proxy tự động đã chết mà chưa tìm được proxy
                    // thay — tạm tắt proxy về mạng thường cho ô tải được
                    // trang, watchdog vòng sau (cờ Tự động vẫn bật) tìm
                    // proxy mới gán lại. Không để ô kẹt lớp phủ lỗi.
                    var off = cfg
                    off.enabled = false
                    ProxyStore.save(slot: slot, config: off, password: ProxyStore.password(slot: slot))
                } else {
                    continue
                }
                for cell in self.cells where cell.slotIndex == slot {
                    cell.rebuildWithCurrentTool()
                }
            }
            self.updateStatus()
        }
    }

    // v29 (Bui báo 06:02 ngày 2026-12-09: 4 ô lỗi chứng nhận/URL/timeout
    // do proxy): ô báo lỗi tải trang nghi do proxy thì loại proxy đó
    // (danh sách đen 24 giờ) rồi: chế độ Tự động tìm proxy sống khác
    // (đã kiểm TLS tới tutienpixel.online + game.tutienpixel.online), không tìm
    // được thì tạm về mạng thường; proxy nhập tay thì tắt proxy (giữ
    // host/cổng đã nhập) về mạng thường. Mọi đường đều dựng lại ô để
    // nạp trang ngay, không kẹt lớp phủ lỗi. Xử lý tuần tự từng ô.
    private func handleProxyLoadFailure(slot: Int) {
        if !proxyRotationQueue.contains(slot) {
            proxyRotationQueue.append(slot)
        }
        guard !proxyRotationBusy else { return }
        proxyRotationBusy = true
        Task { @MainActor in
            defer { self.proxyRotationBusy = false }
            while !self.proxyRotationQueue.isEmpty {
                let slot = self.proxyRotationQueue.removeFirst()
                let cfg = ProxyStore.load(slot: slot)
                guard cfg.isUsable else { continue }
                ProxyPool.markBad(kind: cfg.kind, host: cfg.host, port: cfg.port)
                let auto = UserDefaults.standard.bool(forKey: "ttpx.slot.\(slot).proxyAuto")
                var note = ""
                if auto, let found = await ProxyPool.findForSlot(slot) {
                    ProxyStore.save(slot: slot, config: found.config, password: found.password)
                    note = "ô\(slot + 1): proxy lỗi, đã đổi proxy khác"
                } else {
                    var off = cfg
                    off.enabled = false
                    ProxyStore.save(slot: slot, config: off, password: ProxyStore.password(slot: slot))
                    note = auto
                        ? "ô\(slot + 1): proxy lỗi, chưa có proxy thay — tạm về mạng thường"
                        : "ô\(slot + 1): proxy nhập tay lỗi, đã tắt proxy về mạng thường"
                }
                for cell in self.cells where cell.slotIndex == slot {
                    cell.rebuildWithCurrentTool()
                }
                self.updateStatus()
                self.statusLabel.text = note
            }
        }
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

    // MARK: - v12/v22: mã mở khóa tool ở tầng app (lệnh Bui 00:43 ngày 2026-11-30; v22 lệnh 15:11 ngày 2026-12-02)

    /// Nút "Mã khóa" trên thanh trên (hàng 4 cạnh Hẹn giờ/Cài đặt tổ
    /// đội): chạm là hiện hộp nhập mã 6 ký tự (điền sẵn mã đã lưu nếu
    /// có). Bấm Mở khóa → lưu mã bền ở tầng app (UserDefaults
    /// `ttpx.keycode.v1`, ghi kèm khóa cũ `ttpx.keyCode`) rồi áp cho
    /// MỌI ô qua `applyKeyCode` (ghi localStorage `ttpx_key_v1` đúng
    /// ngày VN + điền #ttpx-key-input + bấm #ttpx-key-unlock + poll
    /// #ttpx-key-status; tool tự tải key.txt từ server tool qua cầu
    /// native để kiểm). Đếm kết quả từng ô rồi báo trên dòng trạng thái
    /// app: đã áp cho N ô / mã sai hoặc hết hạn — nhập mã mới / chưa tải
    /// được mã ngày. Mã này chỉ là mã khóa tool, không liên quan mật
    /// khẩu game. Ô tải lại tự áp lại mã đã lưu (AccountWebView.didFinish).
    @objc private func openKeyEntry() {
        let alert = UIAlertController(
            title: "Mã mở khóa tool",
            message: "Nhập mã khóa 6 ký tự của hôm nay — áp cho tất cả các ô",
            preferredStyle: .alert)
        alert.addTextField { tf in
            tf.placeholder = "Mã khóa 6 ký tự"
            tf.text = AccountWebView.savedKeyCode()
            tf.autocapitalizationType = .allCharacters
            tf.autocorrectionType = .no
            tf.font = .systemFont(ofSize: 20, weight: .bold)
            tf.textAlignment = .center
        }
        alert.addAction(UIAlertAction(title: "Hủy", style: .cancel))
        alert.addAction(UIAlertAction(title: "Mở khóa", style: .default) { [weak self] _ in
            guard let self = self else { return }
            let code = AccountWebView.normalizeKeyCode(alert.textFields?[0].text ?? "")
            guard code.count == 6 else {
                self.keyStatusLine = "Mã khóa: phải gồm đúng 6 ký tự (chữ/số) — chưa áp"
                self.updateStatus()
                return
            }
            AccountWebView.saveKeyCode(code)
            let total = self.cells.count
            self.keyStatusLine = "Mã khóa: đang áp cho \(total) ô — tool tự kiểm với server…"
            self.updateStatus()
            // Đếm kết quả từng ô (applyKeyCode poll trạng thái thật của
            // tool) rồi chốt dòng trạng thái app theo kết quả thật.
            var done = 0, opened = 0, wrong = 0, neterr = 0, stored = 0
            for cell in self.cells {
                cell.applyKeyCode(code) { [weak self] r in
                    guard let self = self else { return }
                    done += 1
                    switch r {
                    case "unlocked", "already": opened += 1
                    case "wrong": wrong += 1
                    case "neterr": neterr += 1
                    case "stored": stored += 1
                    default: break
                    }
                    guard done >= total else { return }
                    if wrong > 0 {
                        self.keyUnlocked = false
                        self.keyStatusLine = "Mã khóa: mã sai hoặc hết hạn — nhập mã mới của hôm nay"
                    } else if opened > 0 {
                        self.keyUnlocked = true
                        self.keyStatusLine = "Mã khóa: đã áp cho \(opened) ô — tool đã mở khóa hôm nay"
                    } else if neterr > 0 {
                        self.keyStatusLine = "Mã khóa: chưa tải được mã ngày từ server — thử lại sau"
                    } else if stored > 0 {
                        self.keyStatusLine = "Mã khóa: đã lưu, sẽ tự áp khi ô tải xong (\(stored) ô)"
                    } else {
                        self.keyStatusLine = "Mã khóa: chưa rõ kết quả — xem bảng tool trong ô"
                    }
                    self.updateKeyButton()
                    self.updateStatus()
                }
            }
        })
        present(alert, animated: true)
    }

    /// Đọc trạng thái mã khóa thật từ bảng tool trong ô (chữ ở
    /// #ttpx-key-status do tool vẽ) — "Đã mở khóa..." là đã mở. Thử lần
    /// lượt các ô tới khi có ô trả chữ (bảng đã dựng); chưa ô nào có
    /// bảng thì giữ trạng thái cũ. Cập nhật cả nút lẫn dòng trạng thái
    /// app (chưa nhập mã / đã áp / mã sai hoặc hết hạn).
    private func refreshKeyStatus() {
        refreshKeyStatus(from: 0)
    }

    private func refreshKeyStatus(from index: Int) {
        guard cells.indices.contains(index) else { return }
        cells[index].readKeyStatus { [weak self] text in
            guard let self = self else { return }
            if text.isEmpty {
                self.refreshKeyStatus(from: index + 1)
                return
            }
            self.keyUnlocked = text.contains("Đã mở khóa")
            if text.contains("Đã mở khóa") {
                self.keyStatusLine = "Mã khóa: đã áp cho \(self.cells.count) ô — tool đã mở khóa hôm nay"
            } else if text.contains("Mã sai") || text.contains("không còn khớp") {
                self.keyStatusLine = "Mã khóa: mã sai hoặc hết hạn — nhập mã mới của hôm nay"
            } else if text.contains("Không tải được") {
                self.keyStatusLine = "Mã khóa: chưa tải được mã ngày từ server — thử lại sau"
            } else if text.contains("Đang kiểm tra") {
                self.keyStatusLine = "Mã khóa: đang kiểm tra mã với server…"
            } else if AccountWebView.savedKeyCode().isEmpty {
                self.keyStatusLine = "Mã khóa: chưa nhập mã"
            }
            self.updateKeyButton()
        }
    }

    private func updateKeyButton() {
        keyButton.setTitle(keyUnlocked ? "Mã khóa: Mở" : "Mã khóa: Khóa", for: .normal)
        keyButton.setTitleColor(keyUnlocked ? .systemGreen : nil, for: .normal)
    }

    // MARK: - v9: hành động tính năng mới

    @objc private func cellDoubleTapped(_ recognizer: UITapGestureRecognizer) {
        guard let cell = recognizer.view as? AccountWebView else { return }
        fullscreenSlot = (fullscreenSlot == cell.slotIndex) ? nil : cell.slotIndex
        selectedIndex = cell.slotIndex
        applyPowerModes()
        view.setNeedsLayout()
    }

    @objc private func cellDragged(_ recognizer: UILongPressGestureRecognizer) {
        guard let cell = recognizer.view as? AccountWebView, fullscreenSlot == nil else { return }
        let loc = recognizer.location(in: gridContainer)
        switch recognizer.state {
        case .began:
            dragStartCenter = cell.center
            gridContainer.bringSubviewToFront(cell)
            cell.transform = CGAffineTransform(scaleX: 1.04, y: 1.04)
        case .changed:
            cell.center = loc
        case .ended, .cancelled, .failed:
            cell.transform = .identity
            // Thả vào ô gần nhất → đổi chỗ trong thứ tự hiển thị, lưu bền.
            var order = displayOrder()
            var bestPos: Int? = nil
            var bestDist = CGFloat.greatestFiniteMagnitude
            for (pos, slot) in order.enumerated() where slot != cell.slotIndex {
                guard let other = cells.first(where: { $0.slotIndex == slot }) else { continue }
                let d = hypot(other.center.x - loc.x, other.center.y - loc.y)
                if d < bestDist { bestDist = d; bestPos = pos }
            }
            if let target = bestPos, let from = order.firstIndex(of: cell.slotIndex), target != from {
                order.remove(at: from)
                order.insert(cell.slotIndex, at: target)
                cellOrder = order
                UserDefaults.standard.set(order, forKey: "ttpx.cellOrder")
            }
            UIView.animate(withDuration: 0.2) { self.layoutCells() }
        default:
            break
        }
    }

    @objc private func screenshotSelected() {
        guard let cell = cells.first(where: { $0.slotIndex == selectedIndex }) else { return }
        cell.snapshot { [weak self] img in
            guard let self = self, let img = img else {
                self?.statusLabel.text = "Chụp ô thất bại"
                return
            }
            UIImageWriteToSavedPhotosAlbum(img, self, #selector(self.imageSaved(_:didFinishSavingWithError:contextInfo:)), nil)
        }
    }

    @objc private func imageSaved(_ image: UIImage, didFinishSavingWithError error: Error?, contextInfo: UnsafeRawPointer?) {
        statusLabel.text = error == nil ? "Đã lưu ảnh ô \(selectedIndex + 1) vào Ảnh" : "Lưu ảnh lỗi: \(error!.localizedDescription)"
    }

    @objc private func toggleFreeze() {
        if frozenSlots.contains(selectedIndex) {
            frozenSlots.remove(selectedIndex)
        } else {
            frozenSlots.insert(selectedIndex)
        }
        UserDefaults.standard.set(Array(frozenSlots), forKey: "ttpx.frozenSlots")
        cells.first(where: { $0.slotIndex == selectedIndex })?.setFrozen(frozenSlots.contains(selectedIndex))
        applyPowerModes()
        updateStatus()
    }

    @objc private func cycleOrientation() {
        orientationMode = (orientationMode + 1) % 3
        UserDefaults.standard.set(orientationMode, forKey: "ttpx.orientationMode")
        updateRotateButton()
        applyOrientationLock()
    }

    private func updateRotateButton() {
        let names = ["Xoay: Tự", "Xoay: Dọc", "Xoay: Ngang"]
        rotateButton.setTitle(names[orientationMode], for: .normal)
    }

    private func applyOrientationLock() {
        switch orientationMode {
        case 1: AppDelegate.orientationLock = .portrait
        case 2: AppDelegate.orientationLock = .landscape
        default: AppDelegate.orientationLock = .allButUpsideDown
        }
        if #available(iOS 16.0, *), let scene = view.window?.windowScene {
            let mask: UIInterfaceOrientationMask = AppDelegate.orientationLock
            scene.requestGeometryUpdate(.iOS(interfaceOrientations: mask)) { _ in }
        }
        setNeedsUpdateOfSupportedInterfaceOrientations()
    }

    @objc private func openLoginSettings() {
        let vc = AutoLoginSettingsViewController()
        vc.modalPresentationStyle = .fullScreen
        vc.onSave = { [weak self] in
            // v15: vừa lưu tài khoản mới → đặt lại bộ đếm rồi thử đăng
            // nhập ngay với thông tin mới (kể cả ô trước đó đã lỗi).
            self?.cells.forEach { $0.resetAutoLogin(); $0.tryAutoLogin() }
        }
        present(vc, animated: true)
    }

    // v13 (lệnh Bui 07:33 + 07:34 ngày 2026-11-30): màn hình Tổ đội rùa
    // — nhập tên nhóm + vai từng ô + khu farm; Bắt đầu áp xuống tool
    // từng ô (điểm neo làng Khu 15 cạnh NPC Vạn Bảo Phường) rồi chạy.
    @objc private func openTurtlePartySettings() {
        let vc = TurtlePartySettingsViewController()
        vc.modalPresentationStyle = .fullScreen
        vc.onStart = { [weak self] names, roles, zone in
            guard let self = self else { return }
            for cell in self.cells {
                let role = cell.slotIndex < roles.count ? roles[cell.slotIndex] : "auto"
                cell.applyTurtleParty(names: names, role: role, zone: zone, start: true)
            }
            self.statusLabel.text = "Tổ đội rùa: đã áp cho \(self.cells.count) ô — tập hợp làng Khu 15"
        }
        present(vc, animated: true)
    }

    // v16 (lệnh Bui 13:42 ngày 2026-12-01): màn hình Cài đặt tổ đội —
    // nhập tên thành viên (tối đa 5) + vai từng ô; Lưu áp xuống tool
    // từng ô (ruaNamesSet/ruaRoleSet, không tự chạy chế độ nào). Tool
    // đọc qua ruaPartyPlan() khi chạy Auto Farm/Lịch trình/tổ đội
    // rùa/Yên Lãng/Huyết Xích (FIX-v2.0.58); ô tải lại tự áp lại cài
    // đặt đã lưu (AccountWebView.didFinish).
    @objc private func openPartySettings() {
        let vc = PartySettingsViewController()
        vc.modalPresentationStyle = .fullScreen
        vc.onSave = { [weak self] names, roles, henGio in
            guard let self = self else { return }
            for cell in self.cells {
                let role = cell.slotIndex < roles.count ? roles[cell.slotIndex] : "auto"
                cell.applyPartySettings(names: names, role: role)
                // v17: áp luôn hẹn giờ từng chức năng (htSet, tool v2.0.60).
                cell.applyHenGio(configs: henGio)
            }
            self.statusLabel.text = "Cài đặt tổ đội · Hẹn giờ: đã áp cho \(self.cells.count) ô — tool đọc khi chạy Auto Farm/Lịch trình/tổ đội"
        }
        present(vc, animated: true)
    }

    // v21 (lệnh Bui 15:04 ngày 2026-12-02: "Thêm nút hẹn giờ như trong
    // bản apk"): nút Hẹn giờ riêng trên thanh trên — mở màn hình Cài
    // đặt tổ đội nhưng cuộn thẳng tới mục Hẹn giờ (khung giờ Từ–đến +
    // khung riêng Luyện Khí/Trúc Cơ từng chức năng, cùng bộ cài đặt
    // hẹn giờ của tool v2.0.67+). Lưu áp xuống tool từng ô qua htSet
    // (cầu native applyHenGio); ô tải lại tự áp lại cài đặt đã lưu
    // (AccountWebView.didFinish). Giống APK: chỉ áp cài đặt, không tự
    // chạy chế độ nào.
    @objc private func openHenGioSettings() {
        let vc = PartySettingsViewController()
        vc.startAtHenGio = true
        vc.modalPresentationStyle = .fullScreen
        vc.onSave = { [weak self] names, roles, henGio in
            guard let self = self else { return }
            for cell in self.cells {
                let role = cell.slotIndex < roles.count ? roles[cell.slotIndex] : "auto"
                cell.applyPartySettings(names: names, role: role)
                cell.applyHenGio(configs: henGio)
            }
            self.statusLabel.text = "Hẹn giờ: đã áp cho \(self.cells.count) ô — ngoài khung chức năng chờ tới khung kế"
        }
        present(vc, animated: true)
    }

    @objc private func editNameNote() {
        let slot = selectedIndex
        let alert = UIAlertController(title: "Tên ô \(slot + 1)", message: "Đặt tên + ghi chú cho ô này", preferredStyle: .alert)
        alert.addTextField { tf in
            tf.placeholder = "Tên nhân vật / tên ô"
            tf.text = UserDefaults.standard.string(forKey: "ttpx.slot.\(slot).name") ?? ""
        }
        alert.addTextField { tf in
            tf.placeholder = "Ghi chú"
            tf.text = UserDefaults.standard.string(forKey: "ttpx.slot.\(slot).note") ?? ""
        }
        alert.addAction(UIAlertAction(title: "Hủy", style: .cancel))
        alert.addAction(UIAlertAction(title: "Lưu", style: .default) { [weak self] _ in
            guard let self = self else { return }
            let name = alert.textFields?[0].text ?? ""
            let note = alert.textFields?[1].text ?? ""
            UserDefaults.standard.set(name, forKey: "ttpx.slot.\(slot).name")
            UserDefaults.standard.set(note, forKey: "ttpx.slot.\(slot).note")
            self.cells.first(where: { $0.slotIndex == slot })?.setNameNote(name: name, note: note)
        })
        present(alert, animated: true)
    }

    @objc private func toggleKeepAlive() {
        KeepAliveManager.shared.setEnabled(!KeepAliveManager.shared.isEnabled)
        updateKeepAliveButton()
    }

    // v9 (lệnh 23:49): giữ màn hình luôn sáng + giảm độ sáng xuống thấp
    // nhất — màn hình không tắt hẳn thì app vẫn tiền cảnh, game chạy tiếp
    // (cách chắc nhất trên iOS). Ra nền thì trả lại độ sáng cũ để không
    // làm tối cả máy; quay lại tiền cảnh thì giảm sáng lại.
    @objc private func toggleScreenKeepOn() {
        screenKeepOn.toggle()
        UserDefaults.standard.set(screenKeepOn, forKey: "ttpx.screenKeepOn")
        if screenKeepOn { savedBrightness = UIScreen.main.brightness }
        applyScreenKeepOn()
        updateScreenOnButton()
    }

    private func applyScreenKeepOn() {
        UIApplication.shared.isIdleTimerDisabled = screenKeepOn
        if screenKeepOn {
            UIScreen.main.brightness = 0.0
        } else {
            UIScreen.main.brightness = savedBrightness
        }
    }

    private func updateScreenOnButton() {
        screenOnButton.setTitle(screenKeepOn ? "Sáng màn: Bật" : "Sáng màn: Tắt", for: .normal)
        screenOnButton.setTitleColor(screenKeepOn ? .systemGreen : nil, for: .normal)
    }

    @objc private func appWillResignActive() {
        if screenKeepOn { UIScreen.main.brightness = savedBrightness }
    }

    @objc private func appDidBecomeActive() {
        if screenKeepOn {
            UIApplication.shared.isIdleTimerDisabled = true
            UIScreen.main.brightness = 0.0
        }
    }

    // v9 (lệnh 23:50): giữ nền bằng vị trí (tốn pin, cần quyền "Luôn luôn").
    @objc private func toggleLocationKeepAlive() {
        LocationKeepAlive.shared.setEnabled(!LocationKeepAlive.shared.isEnabled)
        updateLocationButton()
    }

    private func updateLocationButton() {
        let on = LocationKeepAlive.shared.isEnabled
        locationButton.setTitle(on ? "Vị trí: Bật" : "Vị trí: Tắt", for: .normal)
        locationButton.setTitleColor(on ? .systemGreen : nil, for: .normal)
    }

    private func updateKeepAliveButton() {
        let on = KeepAliveManager.shared.isEnabled
        keepAliveButton.setTitle(on ? "Giữ nền: Bật" : "Giữ nền: Tắt", for: .normal)
        keepAliveButton.setTitleColor(on ? .systemGreen : nil, for: .normal)
    }

    private func updateStatus() {
        // v12/v22: trạng thái mã khóa trên nút + dòng trạng thái app đọc
        // theo nhịp 5s (cùng nhịp statusTimer) từ bảng tool thật:
        // chưa nhập mã / đã áp cho N ô / mã sai hoặc hết hạn.
        refreshKeyStatus()
        var text = "Tool v\(ToolManager.shared.toolVersion) · \(cellCount) ô · \(keyStatusLine)"
        let proxied = ProxyStore.enabledSlots()
        if !proxied.isEmpty {
            text += " · Proxy: " + proxied.map { "ô\($0 + 1)" }.joined(separator: ",")
        }
        // v9 tính năng 10: trạng thái từng ô (map · cảnh giới / chưa đăng
        // nhập / đóng băng) do watchdog của ô cập nhật.
        if !cells.isEmpty {
            let perCell = displayOrder().compactMap { slot -> String? in
                guard let cell = cells.first(where: { $0.slotIndex == slot }) else { return nil }
                return "ô\(slot + 1): \(cell.statusText)"
            }
            text += "\n" + perCell.joined(separator: " | ")
        }
        statusLabel.text = text
    }
}
