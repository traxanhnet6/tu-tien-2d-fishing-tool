import UIKit

/// v16 (lệnh Bui 13:42 ngày 2026-12-01): màn hình Cài đặt tổ đội —
/// nhập danh sách tên thành viên (tối đa 5, lưu bền) + chọn vai từng ô
/// (đội trưởng/đội viên/tự động). Đây là cài đặt tổ đội DÙNG CHUNG của
/// tool (FIX-v2.0.58: Auto Farm đọc `ruaPartyPlan()` — cùng cài đặt với
/// tổ đội rùa/Yên Lãng/Huyết Xích, không tạo cài đặt trùng): bấm Lưu là
/// áp xuống tool trong từng ô qua cầu native (`ruaNamesSet`/`ruaRoleSet`),
/// tool lưu vào localStorage (`ttpx_rua_names_v1`/`ttpx_rua_role_v1`)
/// để mọi chế độ tổ đội đọc khi chạy. Khác màn hình Tổ đội rùa: không
/// chọn khu farm trong miếu, không tự chạy `startRua()` — chỉ lưu +
/// áp cài đặt. Dùng chung khóa UserDefaults với màn hình Tổ đội rùa
/// (`ttpx.rua.names`, `ttpx.rua.role.<ô>`) nên sửa ở màn nào cũng đồng bộ.
///
/// v17 (lệnh Bui 18:44 ngày 2026-12-01): thêm mục Hẹn giờ ngay dưới
/// phần tổ đội — chọn khung giờ Từ–đến (giờ VN) + bật/tắt từng chức
/// năng, lưu bền UserDefaults `ttpx.hengio.v1` (cùng dạng
/// `{mode:{on,from,to}}` với tool), bấm Lưu là áp xuống tool từng ô
/// qua `window.__ttpxTool.htSet` (API tool v2.0.60+, bản nhúng
/// v2.0.60 — hẹn giờ tắt thì làm theo Lịch trình, chốt Bui 18:45
/// ngày 2026-12-01); ô
/// tải lại tự áp lại (AccountWebView.didFinish). Săn Boss / Côn Bằng /
/// Vận Tiêu / Đại Hội luôn bật theo chốt Bui 18:37–18:39 ngày
/// 2026-12-01 — chỉ hiện ghi chú, hẹn giờ không áp (HT_ALWAYS của tool).
/// Một khung giờ hẹn giờ (chung hoặc riêng theo cảnh giới).
struct HenGioWin {
    var on: Bool
    var from: String
    var to: String
}

struct HenGioCfg {
    var on: Bool
    var from: String
    var to: String
    /// v18: khung riêng Luyện Khí (lk) / Trúc Cơ (tc) — tích (on) để áp
    /// dụng thay khung chung cho nhân vật đúng cảnh giới (tool v2.0.67).
    var lk: HenGioWin
    var tc: HenGioWin

    init(on: Bool, from: String, to: String,
         lk: HenGioWin = HenGioWin(on: false, from: "00:00", to: "23:59"),
         tc: HenGioWin = HenGioWin(on: false, from: "00:00", to: "23:59")) {
        self.on = on
        self.from = from
        self.to = to
        self.lk = lk
        self.tc = tc
    }
}

final class PartySettingsViewController: UIViewController {
    /// (danh sách tên dạng chuỗi tool tự tách, vai từng ô 0..<6,
    /// hẹn giờ từng chức năng theo mã mode của tool)
    var onSave: ((String, [String], [String: HenGioCfg]) -> Void)?

    /// v21 (lệnh Bui 15:04 ngày 2026-12-02: nút Hẹn giờ riêng như APK):
    /// mở từ nút Hẹn giờ trên thanh trên thì cuộn thẳng tới mục Hẹn giờ
    /// và đổi tiêu đề thanh đầu thành "Hẹn giờ". Lưu vẫn dùng chung
    /// onSave (áp tổ đội + hẹn giờ xuống tool từng ô).
    var startAtHenGio = false
    private weak var henGioAnchor: UIView?
    private var didScrollToHenGio = false

    private let namesView = UITextView()
    private var roleControls: [UISegmentedControl] = []
    private let scroll = UIScrollView()

    // MARK: - v17: hẹn giờ theo từng chức năng (tool v2.0.60)

    static let henGioKey = "ttpx.hengio.v1"

    /// Mọi chức năng của tool (đúng mã mode + tên ở `modeLabel` của
    /// tool v2.0.60), theo thứ tự bảng tool.
    static let henGioModes: [(id: String, label: String)] = [
        ("autofarm", "Auto Farm"),
        ("phongdia", "Phong Địa khu đông"),
        ("thaoduoc", "Farm Thảo Dược"),
        ("schedule", "Lịch trình"),
        ("fishing", "Câu cá"),
        ("hotay", "Câu cá Hồ Tây"),
        ("dc", "Dược Công"),
        ("huyet", "Huyết Xích"),
        ("yenlang", "Yên Lãng Sơn"),
        ("rua", "Tổ đội farm rùa"),
        ("quest", "Nhiệm vụ chính"),
        ("caycap", "Cày cấp tân thủ"),
        ("gather", "Thu thập"),
        ("vetnut", "Khe Nứt"),
        ("chientruong", "Vạn Hoang Chiến Trường"),
        ("sysach", "Sỹ Sách Điện"),
        ("chienbang", "Tán Tu Chiến Bảng"),
        ("tongmonchien", "Tông Môn Chiến"),
        ("tamma", "Huyền Không Cổ Viện (Tam Ma)"),
        ("huthien", "Hư Thiên"),
        ("lamlang", "Bí Cảnh Lãm Làng"),
        ("tamlo", "Tam Lộ Tranh Phong"),
        ("covat", "Cổ Vật Đáy Hồ"),
        ("gachafree", "Rút bí tịch miễn phí"),
        ("giftcode", "Nhập Gift Code"),
        ("boss", "Căn giờ Boss"),
        ("conbang", "Câu Côn Bằng"),
        ("vantieu", "Vận Tiêu"),
        ("daihoi", "Đại Hội")
    ]

    /// 4 nhóm luôn bật — hẹn giờ không áp (HT_ALWAYS của tool).
    static let henGioAlways: Set<String> = ["boss", "conbang", "vantieu", "daihoi"]

    /// Chuẩn hóa giờ "H:mm"/"HH:mm" → "HH:mm"; hỏng thì về mặc định
    /// như htNorm của tool (00:00/23:59).
    static func normHM(_ raw: String, fallback: String) -> String {
        let parts = raw.trimmingCharacters(in: .whitespaces).split(separator: ":")
        guard parts.count == 2, let h = Int(parts[0]), let m = Int(parts[1]),
              (0...23).contains(h), (0...59).contains(m) else { return fallback }
        return String(format: "%02d:%02d", h, m)
    }

    /// Hẹn giờ đã lưu (chưa lưu thì mọi chức năng tắt — tool làm theo
    /// Lịch trình, riêng Lịch trình chạy lịch tuần như cũ).
    static func savedHenGio() -> [String: HenGioCfg] {
        var out: [String: HenGioCfg] = [:]
        if let raw = UserDefaults.standard.string(forKey: henGioKey),
           let data = raw.data(using: .utf8),
           let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: [String: Any]] {
            func win(_ v: Any?) -> HenGioWin {
                let c = v as? [String: Any] ?? [:]
                return HenGioWin(on: (c["on"] as? NSNumber)?.boolValue ?? false,
                                 from: normHM(c["from"] as? String ?? "", fallback: "00:00"),
                                 to: normHM(c["to"] as? String ?? "", fallback: "23:59"))
            }
            for (mode, cfg) in obj {
                out[mode] = HenGioCfg(on: (cfg["on"] as? NSNumber)?.boolValue ?? false,
                                      from: normHM(cfg["from"] as? String ?? "", fallback: "00:00"),
                                      to: normHM(cfg["to"] as? String ?? "", fallback: "23:59"),
                                      lk: win(cfg["lk"]),
                                      tc: win(cfg["tc"]))
            }
        }
        return out
    }

    private var henGioSwitches: [String: UISwitch] = [:]
    private var henGioFromFields: [String: UITextField] = [:]
    private var henGioToFields: [String: UITextField] = [:]
    // v18: khung riêng theo cảnh giới — khóa "\(mode)|lk" / "\(mode)|tc".
    private var henGioRealmSwitches: [String: UISwitch] = [:]
    private var henGioRealmFromFields: [String: UITextField] = [:]
    private var henGioRealmToFields: [String: UITextField] = [:]

    /// Tên đã lưu (dùng chung với màn hình Tổ đội rùa).
    static var savedNames: String {
        UserDefaults.standard.string(forKey: TurtlePartySettingsViewController.namesKey) ?? ""
    }

    /// Vai đã lưu của một ô (dùng chung với màn hình Tổ đội rùa);
    /// chưa lưu thì ô 1 đội trưởng, còn lại đội viên như màn Tổ đội rùa.
    static func savedRole(_ slot: Int) -> String {
        let saved = UserDefaults.standard.string(forKey: TurtlePartySettingsViewController.roleKey(slot))
        if let saved = saved, TurtlePartySettingsViewController.roles.contains(saved) { return saved }
        return slot == 0 ? "leader" : "member"
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.1, alpha: 1)

        // Thanh đầu CỐ ĐỊNH luôn thấy (Đóng trái, Lưu phải) như màn
        // hình Tổ đội rùa — bàn phím không che được nút thoát.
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
        headerTitle.text = startAtHenGio ? "Hẹn giờ" : "Cài đặt tổ đội · Hẹn giờ"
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
        intro.text = "Cài đặt tổ đội dùng chung cho Auto Farm, Lịch trình, Tổ đội rùa, Yên Lãng và Huyết Xích: có danh sách tên thì các acc tự tới điểm mời nhau ô (11,21) làng Khu 15 mời nhau, đủ đội mới qua khu farm. Bỏ trống danh sách tên thì farm một mình như cũ."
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

        namesView.text = Self.savedNames
        namesView.font = .systemFont(ofSize: 17)
        namesView.backgroundColor = .white
        namesView.textColor = .black
        namesView.layer.cornerRadius = 8
        namesView.autocapitalizationType = .none
        namesView.autocorrectionType = .no
        namesView.translatesAutoresizingMaskIntoConstraints = false
        namesView.heightAnchor.constraint(equalToConstant: 120).isActive = true
        stack.addArrangedSubview(namesView)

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

            let control = UISegmentedControl(items: TurtlePartySettingsViewController.roleTitles)
            let idx = TurtlePartySettingsViewController.roles.firstIndex(of: Self.savedRole(slot)) ?? 2
            control.selectedSegmentIndex = idx
            stack.addArrangedSubview(control)
            roleControls.append(control)
        }

        let note = UILabel()
        note.text = "Đội trưởng mời đúng các tên đã nhập; đội viên chờ được mời và tự chấp nhận; tự động mời người gần + tự chấp nhận. Bấm Lưu là áp cho mọi ô đang mở (không tự chạy chế độ nào). Ô tải lại sau này cũng tự áp lại cài đặt này."
        note.textColor = UIColor(white: 0.7, alpha: 1)
        note.font = .systemFont(ofSize: 14)
        note.numberOfLines = 0
        stack.addArrangedSubview(note)

        // v17: mục Hẹn giờ — bật "Chỉ chạy trong khung giờ" + khung
        // Từ–đến (giờ VN, dạng HH:mm; khung qua đêm vd 22:00–06:00
        // được, Từ = đến coi như cả ngày — đúng luật tool v2.0.60).
        // Ngoài khung chức năng đứng chờ tới khung kế; săn boss + 3
        // sự kiện khóa cứng vẫn làm trong lúc chờ. Bấm Lưu áp xuống
        // tool mọi ô qua htSet.
        let htTitle = UILabel()
        htTitle.text = "Hẹn giờ"
        htTitle.textColor = .white
        htTitle.font = .systemFont(ofSize: 18, weight: .bold)
        stack.addArrangedSubview(htTitle)
        henGioAnchor = htTitle

        let htIntro = UILabel()
        htIntro.text = "Bật từng chức năng để chỉ chạy trong khung giờ Từ–đến (giờ VN). Ngoài khung, chức năng chờ tới khung kế (săn boss + Côn Bằng/Vận Tiêu/Đại Hội vẫn làm trong lúc chờ). Mỗi chức năng còn có khung riêng Luyện Khí / Trúc Cơ — bật để áp dụng cho nhân vật đúng cảnh giới (thắng khung chung), không bật thì dùng khung chung. Hẹn giờ tắt thì chức năng không chạy riêng — làm theo Lịch trình (riêng Lịch trình tắt hẹn giờ là chạy lịch tuần như cũ)."
        htIntro.textColor = UIColor(white: 0.85, alpha: 1)
        htIntro.font = .systemFont(ofSize: 15)
        htIntro.numberOfLines = 0
        stack.addArrangedSubview(htIntro)

        let saved = Self.savedHenGio()
        for mode in Self.henGioModes {
            if Self.henGioAlways.contains(mode.id) {
                let always = UILabel()
                always.text = "\(mode.label): luôn bật — hẹn giờ không áp (chốt Bui 18:37–18:39 ngày 2026-12-01; săn boss chỉ Trúc Cơ trở lên mới săn)."
                always.textColor = UIColor(white: 0.7, alpha: 1)
                always.font = .systemFont(ofSize: 14)
                always.numberOfLines = 0
                stack.addArrangedSubview(always)
                continue
            }
            let cfg = saved[mode.id] ?? HenGioCfg(on: false, from: "00:00", to: "23:59")

            let row = UIStackView()
            row.axis = .horizontal
            row.spacing = 8
            row.alignment = .center

            let label = UILabel()
            label.text = mode.label
            label.textColor = .white
            label.font = .systemFont(ofSize: 15, weight: .semibold)
            label.numberOfLines = 0
            row.addArrangedSubview(label)

            let sw = UISwitch()
            sw.isOn = cfg.on
            sw.accessibilityLabel = "Chỉ chạy trong khung giờ — \(mode.label)"
            row.addArrangedSubview(sw)
            henGioSwitches[mode.id] = sw

            func timeField(_ value: String, _ placeholder: String) -> UITextField {
                let f = UITextField()
                f.text = value
                f.placeholder = placeholder
                f.font = .systemFont(ofSize: 15)
                f.backgroundColor = .white
                f.textColor = .black
                f.layer.cornerRadius = 6
                f.keyboardType = .numbersAndPunctuation
                f.autocapitalizationType = .none
                f.autocorrectionType = .no
                f.textAlignment = .center
                f.widthAnchor.constraint(equalToConstant: 64).isActive = true
                return f
            }
            let fromField = timeField(cfg.from, "00:00")
            let toField = timeField(cfg.to, "23:59")
            henGioFromFields[mode.id] = fromField
            henGioToFields[mode.id] = toField

            let dash = UILabel()
            dash.text = "–"
            dash.textColor = .white
            row.addArrangedSubview(fromField)
            row.addArrangedSubview(dash)
            row.addArrangedSubview(toField)
            stack.addArrangedSubview(row)

            // v18: khung riêng theo cảnh giới — Luyện Khí / Trúc Cơ, tích
            // để áp dụng thay khung chung cho nhân vật đúng cảnh giới
            // (tool v2.0.67 đọc theo cảnh giới; không tích thì chung).
            for (rk, rlabel) in [("lk", "Luyện Khí:"), ("tc", "Trúc Cơ:")] {
                let sub = rk == "lk" ? cfg.lk : cfg.tc
                let srow = UIStackView()
                srow.axis = .horizontal
                srow.spacing = 8
                srow.alignment = .center
                srow.layoutMargins = UIEdgeInsets(top: 0, left: 18, bottom: 0, right: 0)
                srow.isLayoutMarginsRelativeArrangement = true

                let slabel = UILabel()
                slabel.text = rlabel
                slabel.textColor = UIColor(white: 0.85, alpha: 1)
                slabel.font = .systemFont(ofSize: 14)
                srow.addArrangedSubview(slabel)

                let ssw = UISwitch()
                ssw.isOn = sub.on
                ssw.accessibilityLabel = "Khung \(rlabel) \(mode.label)"
                srow.addArrangedSubview(ssw)
                henGioRealmSwitches["\(mode.id)|\(rk)"] = ssw

                let sFrom = timeField(sub.from, "00:00")
                let sTo = timeField(sub.to, "23:59")
                henGioRealmFromFields["\(mode.id)|\(rk)"] = sFrom
                henGioRealmToFields["\(mode.id)|\(rk)"] = sTo

                let sdash = UILabel()
                sdash.text = "–"
                sdash.textColor = .white
                srow.addArrangedSubview(sFrom)
                srow.addArrangedSubview(sdash)
                srow.addArrangedSubview(sTo)
                stack.addArrangedSubview(srow)
            }
        }

        let htNote = UILabel()
        htNote.text = "Giờ gõ dạng HH:mm (vd 22:00). Bấm Lưu là áp hẹn giờ cho mọi ô đang mở; ô tải lại sau này cũng tự áp lại. Hẹn giờ cũng đặt được ngay trên bảng tool trong game — hai nơi dùng chung một cài đặt trong tool."
        htNote.textColor = UIColor(white: 0.7, alpha: 1)
        htNote.font = .systemFont(ofSize: 14)
        htNote.numberOfLines = 0
        stack.addArrangedSubview(htNote)
    }

    /// v21: mở từ nút Hẹn giờ riêng → cuộn thẳng tới mục Hẹn giờ (một
    /// lần, sau khi bố cục xong). Mở từ nút Cài đặt tổ đội thì giữ
    /// nguyên ở đầu màn hình như cũ.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard startAtHenGio, !didScrollToHenGio,
              let anchor = henGioAnchor, let stack = anchor.superview else { return }
        didScrollToHenGio = true
        view.layoutIfNeeded()
        let targetY = stack.frame.origin.y + anchor.frame.origin.y - 8
        let maxY = max(0, scroll.contentSize.height - scroll.bounds.height)
        scroll.setContentOffset(CGPoint(x: 0, y: min(max(0, targetY), maxY)), animated: false)
    }

    @objc private func dismissKeyboard() {
        view.endEditing(true)
    }

    @objc private func closeTapped() {
        dismiss(animated: true)
    }

    @objc private func saveTapped() {
        let names = namesView.text ?? ""
        let roles = roleControls.map { TurtlePartySettingsViewController.roles[max(0, $0.selectedSegmentIndex)] }
        UserDefaults.standard.set(names, forKey: TurtlePartySettingsViewController.namesKey)
        for (slot, role) in roles.enumerated() {
            UserDefaults.standard.set(role, forKey: TurtlePartySettingsViewController.roleKey(slot))
        }
        // v17: thu hẹn giờ từng chức năng (bỏ 4 nhóm luôn bật), lưu
        // bền cùng dạng {mode:{on,from,to}} với tool rồi giao cho
        // ViewController áp xuống tool từng ô qua htSet.
        var henGio: [String: HenGioCfg] = [:]
        var jsonObj: [String: [String: Any]] = [:]
        for mode in Self.henGioModes where !Self.henGioAlways.contains(mode.id) {
            func realmWin(_ rk: String) -> HenGioWin {
                HenGioWin(on: henGioRealmSwitches["\(mode.id)|\(rk)"]?.isOn ?? false,
                          from: Self.normHM(henGioRealmFromFields["\(mode.id)|\(rk)"]?.text ?? "", fallback: "00:00"),
                          to: Self.normHM(henGioRealmToFields["\(mode.id)|\(rk)"]?.text ?? "", fallback: "23:59"))
            }
            let cfg = HenGioCfg(on: henGioSwitches[mode.id]?.isOn ?? false,
                                from: Self.normHM(henGioFromFields[mode.id]?.text ?? "", fallback: "00:00"),
                                to: Self.normHM(henGioToFields[mode.id]?.text ?? "", fallback: "23:59"),
                                lk: realmWin("lk"),
                                tc: realmWin("tc"))
            henGio[mode.id] = cfg
            jsonObj[mode.id] = ["on": cfg.on, "from": cfg.from, "to": cfg.to,
                                "lk": ["on": cfg.lk.on, "from": cfg.lk.from, "to": cfg.lk.to],
                                "tc": ["on": cfg.tc.on, "from": cfg.tc.from, "to": cfg.tc.to]]
        }
        if let data = try? JSONSerialization.data(withJSONObject: jsonObj),
           let text = String(data: data, encoding: .utf8) {
            UserDefaults.standard.set(text, forKey: Self.henGioKey)
        }
        onSave?(names, roles, henGio)
        dismiss(animated: true)
    }
}
