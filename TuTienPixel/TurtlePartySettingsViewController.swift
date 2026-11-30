import UIKit

/// v13 (lệnh Bui 07:33 + 07:34 ngày 2026-11-30): màn hình Tổ đội rùa —
/// nhập danh sách tên nhân vật trong nhóm (lưu bền), chọn vai từng ô
/// (đội trưởng/đội viên/tự động), chọn khu farm trong miếu (1–20 hoặc
/// tự động vắng nhất, mặc định Khu 12). Bấm "Bắt đầu" là áp xuống tool
/// trong từng ô qua cầu native (`ruaNamesSet`/`ruaRoleSet`/`ruaZoneSet`/
/// `ruaRallySet('village')` + `startRua()`): các acc tự mời nhau ở làng
/// Khu 15 (chỗ NPC Vạn Bảo Phường), đủ tên trong danh sách mới qua
/// Miếu Ông Trường Con, tổ trưởng chát số khu, thành viên vào đúng khu.
final class TurtlePartySettingsViewController: UIViewController {
    /// (danh sách tên dạng chuỗi tool tự tách, vai từng ô 0..<6, khu farm
    /// 0 = tự động vắng nhất, 1–20 = chọn tay)
    var onStart: ((String, [String], Int) -> Void)?

    private let namesView = UITextView()
    private let zonePicker = UIPickerView()
    private var roleControls: [UISegmentedControl] = []
    private let scroll = UIScrollView()

    static let roles = ["leader", "member", "auto"]
    static let roleTitles = ["Đội trưởng", "Đội viên", "Tự động"]
    static let namesKey = "ttpx.rua.names"
    static let zoneKey = "ttpx.rua.zone"
    static func roleKey(_ slot: Int) -> String { "ttpx.rua.role.\(slot)" }

    /// Khu đã lưu; chưa lưu thì mặc định Khu 12 (lệnh Bui 07:33).
    static var savedZone: Int {
        let v = UserDefaults.standard.integer(forKey: zoneKey)
        return (v >= 0 && v <= 20 && UserDefaults.standard.object(forKey: zoneKey) != nil) ? v : 12
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.1, alpha: 1)

        // Thanh đầu CỐ ĐỊNH luôn thấy (Đóng trái, Bắt đầu phải) như màn
        // hình Tự đăng nhập — bàn phím không che được nút thoát.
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

        let startButton = UIButton(type: .system)
        startButton.setTitle("Bắt đầu", for: .normal)
        startButton.titleLabel?.font = .systemFont(ofSize: 17, weight: .bold)
        startButton.translatesAutoresizingMaskIntoConstraints = false
        startButton.addTarget(self, action: #selector(startTapped), for: .touchUpInside)
        header.addSubview(startButton)

        let headerTitle = UILabel()
        headerTitle.text = "Tổ đội rùa"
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
            startButton.trailingAnchor.constraint(equalTo: header.trailingAnchor, constant: -8),
            startButton.centerYAnchor.constraint(equalTo: header.centerYAnchor),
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

        let intro = UILabel()
        intro.text = "Các acc tự mời nhau ở làng Khu 15 (chỗ NPC Vạn Bảo Phường), đủ tên trong danh sách mới qua Miếu Ông Trường Con farm."
        intro.textColor = UIColor(white: 0.85, alpha: 1)
        intro.font = .systemFont(ofSize: 15)
        intro.numberOfLines = 0
        stack.addArrangedSubview(intro)

        let namesLabel = UILabel()
        namesLabel.text = "Tên nhân vật trong nhóm (mỗi tên một dòng, tối đa 5)"
        namesLabel.textColor = .white
        namesLabel.font = .systemFont(ofSize: 16, weight: .semibold)
        namesLabel.numberOfLines = 0
        stack.addArrangedSubview(namesLabel)

        namesView.text = UserDefaults.standard.string(forKey: Self.namesKey) ?? ""
        namesView.font = .systemFont(ofSize: 17)
        namesView.backgroundColor = .white
        namesView.textColor = .black
        namesView.layer.cornerRadius = 8
        namesView.autocapitalizationType = .none
        namesView.autocorrectionType = .no
        namesView.translatesAutoresizingMaskIntoConstraints = false
        namesView.heightAnchor.constraint(equalToConstant: 120).isActive = true
        stack.addArrangedSubview(namesView)

        let zoneLabel = UILabel()
        zoneLabel.text = "Khu farm trong miếu"
        zoneLabel.textColor = .white
        zoneLabel.font = .systemFont(ofSize: 16, weight: .semibold)
        stack.addArrangedSubview(zoneLabel)

        zonePicker.dataSource = self
        zonePicker.delegate = self
        zonePicker.backgroundColor = UIColor(white: 0.18, alpha: 1)
        zonePicker.layer.cornerRadius = 8
        zonePicker.translatesAutoresizingMaskIntoConstraints = false
        zonePicker.heightAnchor.constraint(equalToConstant: 120).isActive = true
        // Hàng 0 = Tự động (0), hàng N = Khu N. Mặc định Khu 12.
        zonePicker.selectRow(Self.savedZone, inComponent: 0, animated: false)
        stack.addArrangedSubview(zonePicker)

        let rolesLabel = UILabel()
        rolesLabel.text = "Vai từng ô"
        rolesLabel.textColor = .white
        rolesLabel.font = .systemFont(ofSize: 16, weight: .semibold)
        stack.addArrangedSubview(rolesLabel)

        for slot in 0..<6 {
            let label = UILabel()
            label.text = "Ô \(slot + 1)"
            label.textColor = .white
            label.font = .systemFont(ofSize: 15, weight: .semibold)
            stack.addArrangedSubview(label)

            let control = UISegmentedControl(items: Self.roleTitles)
            let saved = UserDefaults.standard.string(forKey: Self.roleKey(slot))
            let idx = saved.flatMap { Self.roles.firstIndex(of: $0) } ?? (slot == 0 ? 0 : 1)
            control.selectedSegmentIndex = idx
            stack.addArrangedSubview(control)
            roleControls.append(control)
        }

        let note = UILabel()
        note.text = "Đội trưởng mời đúng các tên đã nhập; đội viên chờ được mời và tự chấp nhận. Bấm Bắt đầu là áp cho mọi ô đang mở."
        note.textColor = UIColor(white: 0.7, alpha: 1)
        note.font = .systemFont(ofSize: 14)
        note.numberOfLines = 0
        stack.addArrangedSubview(note)
    }

    @objc private func dismissKeyboard() {
        view.endEditing(true)
    }

    @objc private func closeTapped() {
        dismiss(animated: true)
    }

    @objc private func startTapped() {
        let names = namesView.text ?? ""
        let zone = zonePicker.selectedRow(inComponent: 0)
        let roles = roleControls.map { Self.roles[max(0, $0.selectedSegmentIndex)] }
        UserDefaults.standard.set(names, forKey: Self.namesKey)
        UserDefaults.standard.set(zone, forKey: Self.zoneKey)
        for (slot, role) in roles.enumerated() {
            UserDefaults.standard.set(role, forKey: Self.roleKey(slot))
        }
        onStart?(names, roles, zone)
        dismiss(animated: true)
    }
}

extension TurtlePartySettingsViewController: UIPickerViewDataSource, UIPickerViewDelegate {
    func numberOfComponents(in pickerView: UIPickerView) -> Int { 1 }

    func pickerView(_ pickerView: UIPickerView, numberOfRowsInComponent component: Int) -> Int { 21 }

    func pickerView(_ pickerView: UIPickerView, titleForRow row: Int, forComponent component: Int) -> String? {
        row == 0 ? "Tự động (khu vắng nhất)" : "Khu \(row)"
    }

    func pickerView(_ pickerView: UIPickerView, attributedTitleForRow row: Int, forComponent component: Int) -> NSAttributedString? {
        NSAttributedString(string: row == 0 ? "Tự động (khu vắng nhất)" : "Khu \(row)",
                           attributes: [.foregroundColor: UIColor.white])
    }
}
