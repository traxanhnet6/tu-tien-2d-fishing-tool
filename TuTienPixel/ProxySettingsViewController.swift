import UIKit

/// Màn hình chọn proxy cho từng ô tài khoản (v6). Mỗi ô một proxy riêng
/// (HTTP/HTTPS/SOCKS5 nhập tay); mật khẩu lưu Keychain. Bấm Lưu: ô nào đổi
/// proxy sẽ được dựng lại để áp proxy mới. Nút "Thử" kiểm tra proxy bằng
/// cách hỏi IP qua chính proxy đó.
final class ProxySettingsViewController: UIViewController {

    /// Gọi sau khi lưu: danh sách ô có proxy thay đổi (cần dựng lại).
    var onSave: (([Int]) -> Void)?

    private let headerBar = UIView()
    private let scrollView = UIScrollView()
    private let contentStack = UIStackView()
    private var forms: [SlotForm] = []
    // v19 (Bui lệnh 13:58 ngày 2026-12-02): khối gán proxy 1 nút cho mọi ô
    // + danh sách proxy riêng (ưu tiên trước proxy miễn phí).
    private let customListView = UITextView()
    private let bulkStatusLabel = UILabel()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        setupHeader()
        setupScroll()
        buildForms()
        buildFooter()

        let tap = UITapGestureRecognizer(target: self, action: #selector(dismissKeyboard))
        tap.cancelsTouchesInView = false
        view.addGestureRecognizer(tap)

        NotificationCenter.default.addObserver(self, selector: #selector(keyboardChanged(_:)),
                                               name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - Dựng giao diện

    private func setupHeader() {
        headerBar.backgroundColor = UIColor(white: 0.12, alpha: 1)
        view.addSubview(headerBar)

        let title = UILabel()
        title.text = "Proxy từng ô"
        title.textColor = .white
        title.font = .systemFont(ofSize: 16, weight: .bold)
        title.textAlignment = .center
        headerBar.addSubview(title)

        let cancel = UIButton(type: .system)
        cancel.setTitle("Hủy", for: .normal)
        cancel.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        headerBar.addSubview(cancel)

        let save = UIButton(type: .system)
        save.setTitle("Lưu", for: .normal)
        save.titleLabel?.font = .systemFont(ofSize: 16, weight: .bold)
        save.addTarget(self, action: #selector(saveTapped), for: .touchUpInside)
        headerBar.addSubview(save)

        headerBar.translatesAutoresizingMaskIntoConstraints = false
        title.translatesAutoresizingMaskIntoConstraints = false
        cancel.translatesAutoresizingMaskIntoConstraints = false
        save.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            headerBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            headerBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            headerBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            headerBar.heightAnchor.constraint(equalToConstant: 48),
            title.centerXAnchor.constraint(equalTo: headerBar.centerXAnchor),
            title.centerYAnchor.constraint(equalTo: headerBar.centerYAnchor),
            cancel.leadingAnchor.constraint(equalTo: headerBar.leadingAnchor, constant: 12),
            cancel.centerYAnchor.constraint(equalTo: headerBar.centerYAnchor),
            save.trailingAnchor.constraint(equalTo: headerBar.trailingAnchor, constant: -12),
            save.centerYAnchor.constraint(equalTo: headerBar.centerYAnchor)
        ])
    }

    private func setupScroll() {
        view.addSubview(scrollView)
        scrollView.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            scrollView.topAnchor.constraint(equalTo: headerBar.bottomAnchor),
            scrollView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            scrollView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            scrollView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        contentStack.axis = .vertical
        contentStack.spacing = 16
        scrollView.addSubview(contentStack)
        contentStack.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            contentStack.topAnchor.constraint(equalTo: scrollView.contentLayoutGuide.topAnchor, constant: 16),
            contentStack.leadingAnchor.constraint(equalTo: scrollView.contentLayoutGuide.leadingAnchor, constant: 16),
            contentStack.trailingAnchor.constraint(equalTo: scrollView.contentLayoutGuide.trailingAnchor, constant: -16),
            contentStack.bottomAnchor.constraint(equalTo: scrollView.contentLayoutGuide.bottomAnchor, constant: -24),
            contentStack.widthAnchor.constraint(equalTo: scrollView.frameLayoutGuide.widthAnchor, constant: -32)
        ])

        let intro = UILabel()
        intro.text = "Mỗi ô một proxy riêng: bật proxy thì ô đó đi qua proxy (game + tool). Nhập tay hoặc chọn Tự động để app tự tìm proxy miễn phí còn sống (mỗi ô một proxy khác nhau). Mật khẩu lưu trong Keychain. Lưu xong, ô đổi proxy sẽ tải lại để áp proxy mới."
        intro.textColor = UIColor(white: 0.75, alpha: 1)
        intro.font = .systemFont(ofSize: 12)
        intro.numberOfLines = 0
        contentStack.addArrangedSubview(intro)

        buildBulkSection()
    }

    /// v19: gán proxy 1 nút cho mọi ô + danh sách proxy riêng.
    private func buildBulkSection() {
        let card = UIView()
        card.backgroundColor = UIColor(white: 0.14, alpha: 1)
        card.layer.cornerRadius = 10
        let stack = UIStackView()
        stack.axis = .vertical
        stack.spacing = 8
        card.addSubview(stack)
        stack.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: card.topAnchor, constant: 12),
            stack.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 12),
            stack.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -12),
            stack.bottomAnchor.constraint(equalTo: card.bottomAnchor, constant: -12)
        ])

        let title = UILabel()
        title.text = "Gán proxy cho mọi ô (1 nút)"
        title.textColor = .white
        title.font = .systemFont(ofSize: 15, weight: .bold)
        stack.addArrangedSubview(title)

        let hint = UILabel()
        hint.text = "Danh sách proxy riêng (mỗi dòng một proxy, vd socks5://user:pass@host:port) — được kiểm sống và dùng TRƯỚC proxy miễn phí. Proxy miễn phí không ổn định (chết nhanh, chậm) và đi qua proxy lạ có rủi ro tài khoản — khuyến nghị dùng danh sách riêng."
        hint.textColor = UIColor(white: 0.75, alpha: 1)
        hint.font = .systemFont(ofSize: 12)
        hint.numberOfLines = 0
        stack.addArrangedSubview(hint)

        customListView.text = ProxyPool.customListText()
        customListView.textColor = .white
        customListView.backgroundColor = UIColor(white: 0.22, alpha: 1)
        customListView.layer.cornerRadius = 6
        customListView.font = .monospacedSystemFont(ofSize: 13, weight: .regular)
        customListView.autocapitalizationType = .none
        customListView.autocorrectionType = .no
        customListView.heightAnchor.constraint(equalToConstant: 90).isActive = true
        stack.addArrangedSubview(customListView)

        let saveCustom = UIButton(type: .system)
        saveCustom.setTitle("Lưu danh sách riêng", for: .normal)
        saveCustom.contentHorizontalAlignment = .leading
        saveCustom.addTarget(self, action: #selector(saveCustomTapped), for: .touchUpInside)
        stack.addArrangedSubview(saveCustom)

        let assignAll = UIButton(type: .system)
        assignAll.setTitle("Gán proxy cho mọi ô", for: .normal)
        assignAll.titleLabel?.font = .systemFont(ofSize: 15, weight: .bold)
        assignAll.addTarget(self, action: #selector(assignAllTapped), for: .touchUpInside)
        let offAll = UIButton(type: .system)
        offAll.setTitle("Tắt proxy mọi ô", for: .normal)
        offAll.addTarget(self, action: #selector(offAllTapped), for: .touchUpInside)
        let row = UIStackView(arrangedSubviews: [assignAll, offAll])
        row.axis = .horizontal
        row.distribution = .fillEqually
        row.spacing = 8
        stack.addArrangedSubview(row)

        bulkStatusLabel.textColor = UIColor(white: 0.75, alpha: 1)
        bulkStatusLabel.font = .systemFont(ofSize: 12)
        bulkStatusLabel.numberOfLines = 0
        stack.addArrangedSubview(bulkStatusLabel)

        contentStack.addArrangedSubview(card)
    }

    @objc private func saveCustomTapped() {
        let n = ProxyPool.saveCustomListText(customListView.text ?? "")
        bulkStatusLabel.text = "Đã lưu danh sách riêng: \(n) proxy hợp lệ"
    }

    /// 1 nút: tìm proxy sống khác nhau cho mọi ô (danh sách riêng trước),
    /// điền + lưu + dựng lại các ô đổi proxy ngay.
    @objc private func assignAllTapped() {
        ProxyPool.saveCustomListText(customListView.text ?? "")
        bulkStatusLabel.text = "Đang tìm proxy sống cho mọi ô (kiểm tới 2 đích game)…"
        Task { @MainActor in
            let found = await ProxyPool.findForAllSlots()
            var assigned = 0
            for form in forms {
                form.modeControl.selectedSegmentIndex = 1
                form.findButton.isHidden = false
                if let f = found[form.slot] {
                    form.fillFound(f)
                    assigned += 1
                } else if !form.readConfig().0.isUsable {
                    form.enabledSwitch.isOn = false
                    form.resultLabel.text = "Chưa tìm được proxy sống — app tự tìm lại mỗi 5 phút"
                }
            }
            bulkStatusLabel.text = "Đã gán proxy cho \(assigned)/\(forms.count) ô — đang lưu…"
            saveTapped()
        }
    }

    /// 1 nút: tắt proxy mọi ô, về mạng thường ngay.
    @objc private func offAllTapped() {
        for form in forms {
            form.enabledSwitch.isOn = false
            form.modeControl.selectedSegmentIndex = 0
            form.findButton.isHidden = true
        }
        saveTapped()
    }

    private func buildForms() {
        for slot in 0..<ProxyStore.slotCount {
            let form = SlotForm(slot: slot)
            form.testButton.tag = slot
            form.testButton.addTarget(self, action: #selector(testTapped(_:)), for: .touchUpInside)
            form.findButton.tag = slot
            form.findButton.addTarget(self, action: #selector(findTapped(_:)), for: .touchUpInside)
            forms.append(form)
            contentStack.addArrangedSubview(form.cardView)
        }
    }

    private func buildFooter() {
        let version = UILabel()
        version.text = "Bản hiện tại: v\(AppUpdateManager.shared.currentVersion) (\(AppUpdateManager.shared.currentBuild))"
        version.textColor = UIColor(white: 0.75, alpha: 1)
        version.font = .systemFont(ofSize: 12)
        contentStack.addArrangedSubview(version)

        let check = UIButton(type: .system)
        check.setTitle("Kiểm tra bản mới của app", for: .normal)
        check.addTarget(self, action: #selector(checkUpdateTapped), for: .touchUpInside)
        contentStack.addArrangedSubview(check)
    }

    // MARK: - Hành động

    @objc private func cancelTapped() {
        dismiss(animated: true)
    }

    @objc private func saveTapped() {
        var changed: [Int] = []
        for form in forms {
            let (cfg, pw) = form.readConfig()
            if cfg.enabled && !cfg.isUsable {
                showAlert(title: "Ô \(form.slot + 1) chưa đủ thông tin",
                          message: "Đã bật proxy nhưng thiếu host hoặc cổng không hợp lệ (1–65535).")
                return
            }
            let old = ProxyStore.load(slot: form.slot)
            let oldPw = ProxyStore.password(slot: form.slot)
            UserDefaults.standard.set(form.modeControl.selectedSegmentIndex == 1,
                                      forKey: "ttpx.slot.\(form.slot).proxyAuto")
            if cfg != old || pw != oldPw {
                ProxyStore.save(slot: form.slot, config: cfg, password: pw)
                changed.append(form.slot)
            }
        }
        dismiss(animated: true) { [weak self] in
            self?.onSave?(changed)
        }
    }

    @objc private func testTapped(_ sender: UIButton) {
        let form = forms[sender.tag]
        let (cfg, pw) = form.readConfig()
        guard cfg.isUsable else {
            form.resultLabel.text = "Chưa đủ host/cổng để thử"
            return
        }
        form.resultLabel.text = "Đang thử proxy…"
        form.testButton.isEnabled = false
        let session = ProxyStore.makeSession(config: cfg, password: pw)
        var req = URLRequest(url: URL(string: "https://api.ipify.org?format=json")!)
        req.timeoutInterval = 15
        req.cachePolicy = .reloadIgnoringLocalCacheData
        session.dataTask(with: req) { [weak form] data, response, error in
            DispatchQueue.main.async {
                session.invalidateAndCancel()
                form?.testButton.isEnabled = true
                if let error = error {
                    form?.resultLabel.text = "Lỗi: \(error.localizedDescription)"
                } else if let data = data,
                          let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
                          let ip = obj["ip"] as? String {
                    form?.resultLabel.text = "IP qua proxy: \(ip)"
                } else {
                    let code = (response as? HTTPURLResponse)?.statusCode ?? 0
                    form?.resultLabel.text = "Không đọc được IP (HTTP \(code))"
                }
            }
        }.resume()
    }

    @objc private func findTapped(_ sender: UIButton) {
        let form = forms[sender.tag]
        form.resultLabel.text = "Đang tìm proxy miễn phí (kiểm sống tới 2 đích game)…"
        form.findButton.isEnabled = false
        let slot = form.slot
        Task { @MainActor in
            let found = await ProxyPool.findForSlot(slot)
            form.findButton.isEnabled = true
            if let found = found {
                form.fillFound(found)
            } else {
                form.resultLabel.text = "Không tìm được proxy sống — thử lại sau hoặc nhập tay"
            }
        }
    }

    @objc private func checkUpdateTapped() {
        AppUpdateManager.shared.checkForUpdate(force: true) { [weak self] result in
            guard let self = self else { return }
            switch result {
            case .upToDate:
                self.showAlert(title: "Đã là bản mới nhất",
                               message: "Bản hiện tại v\(AppUpdateManager.shared.currentVersion) là bản mới nhất trên server.")
            case .available(let version, let url, let notes):
                AppUpdateManager.shared.presentUpdateAlert(version: version, urlString: url, notes: notes)
            case .failed:
                self.showAlert(title: "Chưa kiểm tra được",
                               message: "Không tải được thông tin bản mới từ server. Kiểm tra mạng rồi thử lại.")
            }
        }
    }

    private func showAlert(title: String, message: String) {
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }

    @objc private func dismissKeyboard() {
        view.endEditing(true)
    }

    @objc private func keyboardChanged(_ note: Notification) {
        guard let frame = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
        let overlap = max(0, view.bounds.height - frame.origin.y)
        scrollView.contentInset.bottom = overlap
        scrollView.verticalScrollIndicatorInsets.bottom = overlap
    }
}

/// Một thẻ cài đặt proxy của một ô.
private final class SlotForm {
    let slot: Int
    let cardView = UIView()
    let enabledSwitch = UISwitch()
    // v10 (lệnh Bui 00:01 ngày 2026-11-30): chế độ Nhập tay / Tự động tìm
    // proxy miễn phí (ProxyPool) — giữ nhập tay như cũ.
    let modeControl = UISegmentedControl(items: ["Nhập tay", "Tự động"])
    let findButton = UIButton(type: .system)
    let kindControl = UISegmentedControl(items: ["HTTP", "HTTPS", "SOCKS5"])
    let hostField = UITextField()
    let portField = UITextField()
    let userField = UITextField()
    let passField = UITextField()
    let testButton = UIButton(type: .system)
    let resultLabel = UILabel()

    init(slot: Int) {
        self.slot = slot
        let cfg = ProxyStore.load(slot: slot)

        cardView.backgroundColor = UIColor(white: 0.14, alpha: 1)
        cardView.layer.cornerRadius = 10

        let stack = UIStackView()
        stack.axis = .vertical
        stack.spacing = 8
        cardView.addSubview(stack)
        stack.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: cardView.topAnchor, constant: 12),
            stack.leadingAnchor.constraint(equalTo: cardView.leadingAnchor, constant: 12),
            stack.trailingAnchor.constraint(equalTo: cardView.trailingAnchor, constant: -12),
            stack.bottomAnchor.constraint(equalTo: cardView.bottomAnchor, constant: -12)
        ])

        // Hàng tiêu đề: Ô N + công tắc bật.
        let title = UILabel()
        title.text = "Ô \(slot + 1)"
        title.textColor = .white
        title.font = .systemFont(ofSize: 15, weight: .bold)
        let titleRow = UIStackView(arrangedSubviews: [title, enabledSwitch])
        titleRow.axis = .horizontal
        titleRow.alignment = .center
        enabledSwitch.isOn = cfg.enabled
        stack.addArrangedSubview(titleRow)

        // Chế độ Tự động: nút Tìm proxy điền sẵn host/cổng/loại, bấm Lưu
        // ở thanh trên là áp dụng (mỗi ô một proxy khác nhau).
        modeControl.selectedSegmentIndex =
            UserDefaults.standard.bool(forKey: "ttpx.slot.\(slot).proxyAuto") ? 1 : 0
        stack.addArrangedSubview(modeControl)
        findButton.setTitle("Tìm proxy miễn phí", for: .normal)
        findButton.contentHorizontalAlignment = .leading
        findButton.isHidden = modeControl.selectedSegmentIndex == 0
        modeControl.addTarget(self, action: #selector(modeChanged), for: .valueChanged)
        stack.addArrangedSubview(findButton)

        kindControl.selectedSegmentIndex = SlotForm.index(for: cfg.kind)
        stack.addArrangedSubview(kindControl)

        style(hostField, placeholder: "Host (vd: proxy.example.com)", text: cfg.host)
        hostField.keyboardType = .URL
        stack.addArrangedSubview(hostField)

        style(portField, placeholder: "Cổng (vd: 8080)", text: cfg.port > 0 ? String(cfg.port) : "")
        portField.keyboardType = .numberPad
        stack.addArrangedSubview(portField)

        style(userField, placeholder: "Tên đăng nhập (nếu proxy cần)", text: cfg.username)
        stack.addArrangedSubview(userField)

        style(passField, placeholder: "Mật khẩu (nếu proxy cần)", text: ProxyStore.password(slot: slot))
        passField.isSecureTextEntry = true
        stack.addArrangedSubview(passField)

        testButton.setTitle("Thử proxy", for: .normal)
        testButton.contentHorizontalAlignment = .leading
        resultLabel.textColor = UIColor(white: 0.75, alpha: 1)
        resultLabel.font = .systemFont(ofSize: 12)
        resultLabel.numberOfLines = 0
        let testRow = UIStackView(arrangedSubviews: [testButton, resultLabel])
        testRow.axis = .horizontal
        testRow.spacing = 8
        testRow.alignment = .center
        stack.addArrangedSubview(testRow)
    }

    private func style(_ field: UITextField, placeholder: String, text: String) {
        field.placeholder = placeholder
        field.text = text
        field.textColor = .white
        field.backgroundColor = UIColor(white: 0.22, alpha: 1)
        field.layer.cornerRadius = 6
        field.autocapitalizationType = .none
        field.autocorrectionType = .no
        field.leftView = UIView(frame: CGRect(x: 0, y: 0, width: 8, height: 1))
        field.leftViewMode = .always
        field.heightAnchor.constraint(equalToConstant: 36).isActive = true
    }

    @objc private func modeChanged() {
        findButton.isHidden = modeControl.selectedSegmentIndex == 0
        if modeControl.selectedSegmentIndex == 1 {
            resultLabel.text = "Bấm \"Tìm proxy miễn phí\" rồi bấm Lưu để áp dụng"
        }
    }

    /// Điền proxy tìm được vào form (chưa lưu — bấm Lưu mới áp dụng).
    func fillFound(_ found: ProxyPool.Found) {
        enabledSwitch.isOn = true
        kindControl.selectedSegmentIndex = SlotForm.index(for: found.config.kind)
        hostField.text = found.config.host
        portField.text = String(found.config.port)
        userField.text = found.config.username
        passField.text = found.password
        let ipText = found.exitIp.map { " · IP ra \($0)" } ?? ""
        resultLabel.text = "Tìm được: \(found.config.host):\(found.config.port) (\(found.latencyMs)ms)\(ipText) — bấm Lưu để áp dụng"
    }

    func readConfig() -> (SlotProxyConfig, String) {
        var cfg = SlotProxyConfig()
        cfg.enabled = enabledSwitch.isOn
        cfg.kind = SlotForm.kind(for: kindControl.selectedSegmentIndex)
        cfg.host = (hostField.text ?? "").trimmingCharacters(in: .whitespaces)
        cfg.port = Int((portField.text ?? "").trimmingCharacters(in: .whitespaces)) ?? 0
        cfg.username = (userField.text ?? "").trimmingCharacters(in: .whitespaces)
        return (cfg, passField.text ?? "")
    }

    private static func index(for kind: SlotProxyConfig.Kind) -> Int {
        switch kind {
        case .http: return 0
        case .https: return 1
        case .socks5: return 2
        }
    }

    private static func kind(for index: Int) -> SlotProxyConfig.Kind {
        switch index {
        case 1: return .https
        case 2: return .socks5
        default: return .http
        }
    }
}


/// v9 tính năng 6: màn hình tự đăng nhập từng ô. Tài khoản/mật khẩu chỉ
/// nhập tại đây (ô nhập trong app, mật khẩu dạng secure) và lưu Keychain
/// — không nhận mật khẩu qua chat. Ô nào có lưu thì AccountWebView tự
/// điền form đăng nhập của game khi trang hiện form.
/// v11 (lệnh Bui 00:20 ngày 2026-11-30): giao diện nhìn rõ mình đã nhập
/// gì — ô nhập chữ lớn 17pt cao 48, mật khẩu có nút hiện/ẩn để kiểm tra,
/// mỗi ô có dòng trạng thái (đã lưu tài khoản nào / chưa nhập trống /
/// chưa lưu), đầu màn hình có danh sách tóm tắt 6 ô, lưu xong hiện bảng
/// báo rõ đã lưu ô nào.
final class AutoLoginSettingsViewController: UIViewController, UITextFieldDelegate {
    var onSave: (() -> Void)?
    private var userFields: [UITextField] = []
    private var passFields: [UITextField] = []
    private var statusLabels: [UILabel] = []
    private var eyeButtons: [UIButton] = []
    private let summaryLabel = UILabel()
    private let scroll = UIScrollView()
    private var activeField: UITextField?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.1, alpha: 1)

        // v10 (lệnh Bui 00:01 ngày 2026-11-30): thanh đầu CỐ ĐỊNH luôn
        // thấy (Đóng trái, Lưu phải) — bản cũ nút Lưu/Đóng nằm cuối danh
        // sách cuộn nên bàn phím che mất, không thoát ra được.
        let header = UIView()
        header.backgroundColor = UIColor(white: 0.16, alpha: 1)
        header.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(header)

        let closeButton = UIButton(type: .system)
        closeButton.setTitle("Đóng", for: .normal)
        closeButton.titleLabel?.font = .systemFont(ofSize: 17)
        closeButton.translatesAutoresizingMaskIntoConstraints = false
        closeButton.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)
        header.addSubview(closeButton)

        let saveButton = UIButton(type: .system)
        saveButton.setTitle("Lưu", for: .normal)
        saveButton.titleLabel?.font = .systemFont(ofSize: 17, weight: .bold)
        saveButton.translatesAutoresizingMaskIntoConstraints = false
        saveButton.addTarget(self, action: #selector(saveTapped), for: .touchUpInside)
        header.addSubview(saveButton)

        let headerTitle = UILabel()
        headerTitle.text = "Tự đăng nhập"
        headerTitle.textColor = .white
        headerTitle.font = .systemFont(ofSize: 16, weight: .bold)
        headerTitle.textAlignment = .center
        headerTitle.translatesAutoresizingMaskIntoConstraints = false
        header.addSubview(headerTitle)

        NSLayoutConstraint.activate([
            header.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            header.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            header.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            header.heightAnchor.constraint(equalToConstant: 52),
            closeButton.leadingAnchor.constraint(equalTo: header.leadingAnchor, constant: 8),
            closeButton.centerYAnchor.constraint(equalTo: header.centerYAnchor),
            saveButton.trailingAnchor.constraint(equalTo: header.trailingAnchor, constant: -8),
            saveButton.centerYAnchor.constraint(equalTo: header.centerYAnchor),
            headerTitle.centerXAnchor.constraint(equalTo: header.centerXAnchor),
            headerTitle.centerYAnchor.constraint(equalTo: header.centerYAnchor)
        ])

        scroll.translatesAutoresizingMaskIntoConstraints = false
        scroll.keyboardDismissMode = .interactive
        view.addSubview(scroll)
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: header.bottomAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        // Chạm ngoài ô nhập là ẩn bàn phím.
        let tap = UITapGestureRecognizer(target: self, action: #selector(dismissKeyboard))
        tap.cancelsTouchesInView = false
        scroll.addGestureRecognizer(tap)

        let stack = UIStackView()
        stack.axis = .vertical
        stack.spacing = 10
        stack.translatesAutoresizingMaskIntoConstraints = false
        scroll.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: scroll.contentLayoutGuide.topAnchor, constant: 12),
            stack.leadingAnchor.constraint(equalTo: scroll.contentLayoutGuide.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: scroll.contentLayoutGuide.trailingAnchor, constant: -16),
            stack.bottomAnchor.constraint(equalTo: scroll.contentLayoutGuide.bottomAnchor, constant: -24),
            stack.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor, constant: -32)
        ])

        let title = UILabel()
        title.text = "Tài khoản/mật khẩu từng ô — lưu Keychain"
        title.textColor = .white
        title.font = .systemFont(ofSize: 16, weight: .bold)
        title.numberOfLines = 0
        stack.addArrangedSubview(title)

        // v11: danh sách tóm tắt đầu màn hình — ô nào đã lưu tài khoản
        // nào, ô nào còn trống, nhìn một lượt là rõ.
        summaryLabel.textColor = UIColor(white: 0.85, alpha: 1)
        summaryLabel.font = .systemFont(ofSize: 15)
        summaryLabel.numberOfLines = 0
        summaryLabel.backgroundColor = UIColor(white: 0.18, alpha: 1)
        summaryLabel.layer.cornerRadius = 8
        summaryLabel.clipsToBounds = true
        stack.addArrangedSubview(summaryLabel)

        for slot in 0..<6 {
            let label = UILabel()
            label.text = "Ô \(slot + 1)"
            label.textColor = .white
            label.font = .systemFont(ofSize: 16, weight: .semibold)
            stack.addArrangedSubview(label)

            // v11: dòng trạng thái từng ô, cập nhật ngay khi gõ.
            let status = UILabel()
            status.font = .systemFont(ofSize: 14)
            status.numberOfLines = 0
            stack.addArrangedSubview(status)
            statusLabels.append(status)

            let userField = UITextField()
            userField.placeholder = "Tài khoản / email"
            userField.text = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slot).user") ?? ""
            userField.autocapitalizationType = .none
            userField.autocorrectionType = .no
            userField.backgroundColor = .white
            userField.textColor = .black
            userField.font = .systemFont(ofSize: 17)
            userField.borderStyle = .roundedRect
            userField.delegate = self
            userField.returnKeyType = .next
            userField.heightAnchor.constraint(equalToConstant: 48).isActive = true
            userField.tag = slot
            userField.addTarget(self, action: #selector(fieldChanged(_:)), for: .editingChanged)
            stack.addArrangedSubview(userField)
            userFields.append(userField)

            let passField = UITextField()
            passField.placeholder = "Mật khẩu"
            passField.isSecureTextEntry = true
            passField.text = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slot).pass") ?? ""
            passField.autocapitalizationType = .none
            passField.autocorrectionType = .no
            passField.backgroundColor = .white
            passField.textColor = .black
            passField.font = .systemFont(ofSize: 17)
            passField.borderStyle = .roundedRect
            passField.delegate = self
            passField.returnKeyType = .done
            passField.heightAnchor.constraint(equalToConstant: 48).isActive = true
            passField.tag = slot
            passField.addTarget(self, action: #selector(fieldChanged(_:)), for: .editingChanged)
            // v11: nút hiện/ẩn mật khẩu để kiểm tra mình đã nhập gì.
            let eye = UIButton(type: .system)
            eye.setTitle("Hiện", for: .normal)
            eye.titleLabel?.font = .systemFont(ofSize: 15, weight: .semibold)
            eye.frame = CGRect(x: 0, y: 0, width: 56, height: 48)
            eye.tag = slot
            eye.addTarget(self, action: #selector(togglePasswordVisible(_:)), for: .touchUpInside)
            passField.rightView = eye
            passField.rightViewMode = .always
            stack.addArrangedSubview(passField)
            passFields.append(passField)
            eyeButtons.append(eye)
        }

        refreshAllStatus()

        // Bàn phím hiện: đẩy nội dung cuộn lên để ô đang nhập không bị che.
        NotificationCenter.default.addObserver(
            self, selector: #selector(keyboardWillShow(_:)),
            name: UIResponder.keyboardWillShowNotification, object: nil)
        NotificationCenter.default.addObserver(
            self, selector: #selector(keyboardWillHide(_:)),
            name: UIResponder.keyboardWillHideNotification, object: nil)
    }

    // MARK: - v11: trạng thái rõ ràng từng ô

    private func savedUser(_ slot: Int) -> String {
        KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slot).user") ?? ""
    }

    private func savedPass(_ slot: Int) -> String {
        KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slot).pass") ?? ""
    }

    private func refreshAllStatus() {
        for slot in 0..<6 { refreshStatus(slot) }
        refreshSummary()
    }

    private func refreshStatus(_ slot: Int) {
        let typedUser = (userFields[slot].text ?? "").trimmingCharacters(in: .whitespaces)
        let typedPass = passFields[slot].text ?? ""
        let savedU = savedUser(slot)
        let savedP = savedPass(slot)
        let status = statusLabels[slot]
        if typedUser.isEmpty && typedPass.isEmpty {
            if savedU.isEmpty && savedP.isEmpty {
                status.text = "Chưa nhập (trống)"
                status.textColor = UIColor(white: 0.6, alpha: 1)
            } else {
                status.text = "Đã lưu: \(savedU.isEmpty ? "(không có tài khoản)" : savedU) — xoá trắng rồi Lưu là xoá khỏi máy"
                status.textColor = .systemOrange
            }
        } else if typedUser == savedU && typedPass == savedP {
            status.text = "Đã lưu: \(typedUser.isEmpty ? "(không có tài khoản)" : typedUser) · mật khẩu \(typedPass.isEmpty ? "trống" : "đã nhập")"
            status.textColor = .systemGreen
        } else {
            status.text = "Chưa lưu: \(typedUser.isEmpty ? "(không có tài khoản)" : typedUser) · mật khẩu \(typedPass.isEmpty ? "trống" : "đã nhập") — bấm Lưu để ghi"
            status.textColor = .systemOrange
        }
    }

    private func refreshSummary() {
        var lines = ["Đã lưu trong máy:"]
        for slot in 0..<6 {
            let u = savedUser(slot)
            let p = savedPass(slot)
            if u.isEmpty && p.isEmpty {
                lines.append("Ô \(slot + 1): trống")
            } else {
                lines.append("Ô \(slot + 1): \(u.isEmpty ? "(không có tài khoản)" : u)")
            }
        }
        summaryLabel.text = lines.joined(separator: "\n")
    }

    @objc private func fieldChanged(_ field: UITextField) {
        refreshStatus(field.tag)
    }

    @objc private func togglePasswordVisible(_ button: UIButton) {
        let slot = button.tag
        passFields[slot].isSecureTextEntry.toggle()
        button.setTitle(passFields[slot].isSecureTextEntry ? "Hiện" : "Ẩn", for: .normal)
        // Ép vẽ lại để chữ hiện/ẩn ngay.
        if passFields[slot].isFirstResponder {
            let text = passFields[slot].text
            passFields[slot].text = nil
            passFields[slot].text = text
        }
    }

    @objc private func dismissKeyboard() {
        view.endEditing(true)
    }

    @objc private func keyboardWillShow(_ note: Notification) {
        guard let frame = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue else { return }
        let overlap = max(0, view.bounds.height - frame.origin.y)
        scroll.contentInset.bottom = overlap + 16
        scroll.verticalScrollIndicatorInsets.bottom = overlap + 16
        if let field = activeField {
            let rect = field.convert(field.bounds, to: scroll)
            scroll.scrollRectToVisible(rect.insetBy(dx: 0, dy: -24), animated: true)
        }
    }

    @objc private func keyboardWillHide(_ note: Notification) {
        scroll.contentInset.bottom = 0
        scroll.verticalScrollIndicatorInsets.bottom = 0
    }

    func textFieldDidBeginEditing(_ textField: UITextField) {
        activeField = textField
    }

    func textFieldDidEndEditing(_ textField: UITextField) {
        if activeField === textField { activeField = nil }
        refreshStatus(textField.tag)
    }

    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        // Next: nhảy sang ô mật khẩu cùng ô; Done: ẩn bàn phím.
        if let idx = userFields.firstIndex(of: textField) {
            passFields[idx].becomeFirstResponder()
        } else {
            textField.resignFirstResponder()
        }
        return true
    }

    @objc private func saveTapped() {
        view.endEditing(true)
        var savedLines: [String] = []
        var emptyLines: [String] = []
        for slot in 0..<6 {
            let user = (userFields[slot].text ?? "").trimmingCharacters(in: .whitespaces)
            let pass = passFields[slot].text ?? ""
            if user.isEmpty && pass.isEmpty {
                KeychainStore.delete(service: "ttpx.autologin", account: "slot.\(slot).user")
                KeychainStore.delete(service: "ttpx.autologin", account: "slot.\(slot).pass")
                emptyLines.append("Ô \(slot + 1)")
            } else {
                KeychainStore.set(user, service: "ttpx.autologin", account: "slot.\(slot).user")
                KeychainStore.set(pass, service: "ttpx.autologin", account: "slot.\(slot).pass")
                savedLines.append("Ô \(slot + 1): \(user.isEmpty ? "(không có tài khoản)" : user)")
            }
        }
        refreshAllStatus()
        onSave?()
        // v11: lưu xong báo rõ đã lưu ô nào, ô nào trống, rồi mới đóng.
        var message = ""
        if savedLines.isEmpty {
            message = "Chưa lưu ô nào (cả 6 ô đều trống)."
        } else {
            message = "Đã lưu:\n" + savedLines.joined(separator: "\n")
        }
        if !emptyLines.isEmpty {
            message += "\n\nÔ trống: " + emptyLines.joined(separator: ", ")
        }
        let alert = UIAlertController(title: "Lưu tài khoản xong", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { [weak self] _ in
            self?.dismiss(animated: true)
        })
        present(alert, animated: true)
    }

    @objc private func closeTapped() {
        view.endEditing(true)
        dismiss(animated: true)
    }
}
