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
        intro.text = "Mỗi ô một proxy riêng: bật proxy thì ô đó đi qua proxy (game + tool). Mật khẩu lưu trong Keychain. Lưu xong, ô đổi proxy sẽ tải lại để áp proxy mới."
        intro.textColor = UIColor(white: 0.75, alpha: 1)
        intro.font = .systemFont(ofSize: 12)
        intro.numberOfLines = 0
        contentStack.addArrangedSubview(intro)
    }

    private func buildForms() {
        for slot in 0..<ProxyStore.slotCount {
            let form = SlotForm(slot: slot)
            form.testButton.tag = slot
            form.testButton.addTarget(self, action: #selector(testTapped(_:)), for: .touchUpInside)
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
final class AutoLoginSettingsViewController: UIViewController {
    var onSave: (() -> Void)?
    private var userFields: [UITextField] = []
    private var passFields: [UITextField] = []

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.1, alpha: 1)
        let scroll = UIScrollView()
        scroll.frame = view.bounds
        scroll.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(scroll)

        let title = UILabel()
        title.text = "Tự đăng nhập từng ô (lưu Keychain)"
        title.textColor = .white
        title.font = .systemFont(ofSize: 16, weight: .bold)
        title.frame = CGRect(x: 16, y: 56, width: view.bounds.width - 32, height: 24)
        scroll.addSubview(title)

        var y: CGFloat = 96
        for slot in 0..<6 {
            let label = UILabel()
            label.text = "Ô \(slot + 1)"
            label.textColor = .white
            label.font = .systemFont(ofSize: 14, weight: .semibold)
            label.frame = CGRect(x: 16, y: y, width: view.bounds.width - 32, height: 20)
            scroll.addSubview(label)
            y += 24

            let userField = UITextField()
            userField.placeholder = "Tài khoản / email"
            userField.text = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slot).user") ?? ""
            userField.autocapitalizationType = .none
            userField.autocorrectionType = .no
            userField.backgroundColor = .white
            userField.borderStyle = .roundedRect
            userField.frame = CGRect(x: 16, y: y, width: view.bounds.width - 32, height: 36)
            scroll.addSubview(userField)
            userFields.append(userField)
            y += 44

            let passField = UITextField()
            passField.placeholder = "Mật khẩu"
            passField.isSecureTextEntry = true
            passField.text = KeychainStore.get(service: "ttpx.autologin", account: "slot.\(slot).pass") ?? ""
            passField.autocapitalizationType = .none
            passField.autocorrectionType = .no
            passField.backgroundColor = .white
            passField.borderStyle = .roundedRect
            passField.frame = CGRect(x: 16, y: y, width: view.bounds.width - 32, height: 36)
            scroll.addSubview(passField)
            passFields.append(passField)
            y += 52
        }

        let saveButton = UIButton(type: .system)
        saveButton.setTitle("Lưu", for: .normal)
        saveButton.titleLabel?.font = .systemFont(ofSize: 17, weight: .bold)
        saveButton.frame = CGRect(x: 16, y: y, width: 120, height: 44)
        saveButton.addTarget(self, action: #selector(saveTapped), for: .touchUpInside)
        scroll.addSubview(saveButton)

        let closeButton = UIButton(type: .system)
        closeButton.setTitle("Đóng", for: .normal)
        closeButton.titleLabel?.font = .systemFont(ofSize: 17)
        closeButton.frame = CGRect(x: 152, y: y, width: 120, height: 44)
        closeButton.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)
        scroll.addSubview(closeButton)

        scroll.contentSize = CGSize(width: view.bounds.width, height: y + 80)
    }

    @objc private func saveTapped() {
        for slot in 0..<6 {
            let user = (userFields[slot].text ?? "").trimmingCharacters(in: .whitespaces)
            let pass = passFields[slot].text ?? ""
            if user.isEmpty && pass.isEmpty {
                KeychainStore.delete(service: "ttpx.autologin", account: "slot.\(slot).user")
                KeychainStore.delete(service: "ttpx.autologin", account: "slot.\(slot).pass")
            } else {
                KeychainStore.set(user, service: "ttpx.autologin", account: "slot.\(slot).user")
                KeychainStore.set(pass, service: "ttpx.autologin", account: "slot.\(slot).pass")
            }
        }
        onSave?()
        dismiss(animated: true)
    }

    @objc private func closeTapped() {
        dismiss(animated: true)
    }
}
