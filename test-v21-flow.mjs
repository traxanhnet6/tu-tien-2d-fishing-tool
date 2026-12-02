// test-v21-flow.mjs — kiểm tĩnh IPA v21:
// Thêm nút Hẹn giờ riêng trên thanh trên như APK (Bui lệnh 15:04 ngày
// 2026-12-02: "Thêm nút hẹn giờ như trong bản apk"). Nút mở màn hình
// Cài đặt tổ đội nhưng cuộn thẳng tới mục Hẹn giờ (startAtHenGio) —
// cùng bộ hẹn giờ từng chức năng + khung riêng Luyện Khí/Trúc Cơ, áp
// xuống tool từng ô qua htSet (cầu native applyHenGio, tool v2.0.67+).
// Nâng MARKETING_VERSION 3.0 / CURRENT_PROJECT_VERSION 21, nhúng tool
// v2.0.90 thay v2.0.87. Biên dịch thật do GitHub Actions (macos) kiểm khi push.
import fs from 'node:fs';

const base = '/home/hatch/workspace/tutienpixel-ios/';
const vc = fs.readFileSync(base + 'TuTienPixel/ViewController.swift', 'utf8');
const party = fs.readFileSync(base + 'TuTienPixel/PartySettingsViewController.swift', 'utf8');
const awv = fs.readFileSync(base + 'TuTienPixel/AccountWebView.swift', 'utf8');
const pbx = fs.readFileSync(base + 'TuTienPixel.xcodeproj/project.pbxproj', 'utf8');
const workflow = fs.readFileSync(base + '.github/workflows/build-ipa.yml', 'utf8');
const toolFallback = fs.readFileSync(base + 'TuTienPixel/tool-fallback.user.js', 'utf8');

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name); }
}
function body(src, from, to) {
  const a = src.indexOf(from);
  const b = to ? src.indexOf(to, a + 1) : src.length;
  return a >= 0 ? src.slice(a, b > a ? b : src.length) : '';
}

// --- 1. Phiên bản + tool nhúng 2.0.90 + tag workflow ---
ok(pbx.includes('MARKETING_VERSION = 3.0;') && !pbx.includes('MARKETING_VERSION = 2.9;'), 'MARKETING_VERSION 3.0');
ok(pbx.includes('CURRENT_PROJECT_VERSION = 21;') && !pbx.includes('CURRENT_PROJECT_VERSION = 20;'), 'CURRENT_PROJECT_VERSION 21');
ok(workflow.includes('tag_name: ios-v21-'), 'workflow: tag release ios-v21-');
ok(toolFallback.includes('// @version      2.0.90'), 'tool-fallback.user.js là v2.0.90');

// --- 2. Nút Hẹn giờ trên thanh trên (ViewController) ---
ok(vc.includes('private let henGioButton = UIButton(type: .system)'), 'ViewController: có henGioButton');
ok(vc.includes('henGioButton.setTitle("Hẹn giờ", for: .normal)'), 'ViewController: nút tiêu đề "Hẹn giờ"');
ok(vc.includes('henGioButton.addTarget(self, action: #selector(openHenGioSettings), for: .touchUpInside)'), 'ViewController: nút nối openHenGioSettings');
ok(vc.includes('partyButton, henGioButton]'), 'ViewController: henGioButton vào hàng nút (font + topBar)');
const row4 = body(vc, 'let row4: [UIButton] = [screenOnButton', 'let bw4');
ok(row4.includes('henGioButton') && row4.includes('partyButton'), 'ViewController: hàng 4 có cả Cài đặt tổ đội + Hẹn giờ');

// --- 3. openHenGioSettings: mở thẳng mục Hẹn giờ + áp htSet ---
const openHG = body(vc, 'private func openHenGioSettings()', '@objc private func editNameNote()');
ok(openHG.includes('vc.startAtHenGio = true'), 'openHenGioSettings: đặt startAtHenGio = true');
ok(openHG.includes('cell.applyHenGio(configs: henGio)'), 'openHenGioSettings: áp hẹn giờ xuống tool từng ô (htSet)');
ok(openHG.includes('cell.applyPartySettings(names: names, role: role)'), 'openHenGioSettings: vẫn áp cài đặt tổ đội dùng chung');
ok(openHG.includes('present(vc, animated: true)'), 'openHenGioSettings: trình màn hình toàn màn');
ok(!openHG.includes('startToolMode'), 'openHenGioSettings: không tự chạy chế độ nào (chỉ áp cài đặt, như APK)');

// --- 4. Hồi quy: nút Cài đặt tổ đội cũ không đổi hành vi ---
const openParty = body(vc, 'private func openPartySettings()', '@objc private func openHenGioSettings()');
ok(openParty.includes('PartySettingsViewController()') && !openParty.includes('startAtHenGio = true'), 'openPartySettings: vẫn mở từ đầu màn hình (không startAtHenGio)');
ok(openParty.includes('cell.applyHenGio(configs: henGio)'), 'openPartySettings: vẫn áp hẹn giờ khi Lưu (hồi quy v17)');

// --- 5. PartySettingsViewController: cuộn tới mục Hẹn giờ ---
ok(party.includes('var startAtHenGio = false'), 'PartySettings: có startAtHenGio');
ok(party.includes('headerTitle.text = startAtHenGio ? "Hẹn giờ"'), 'PartySettings: tiêu đề đổi theo startAtHenGio');
ok(party.includes('henGioAnchor = htTitle'), 'PartySettings: neo cuộn = tiêu đề mục Hẹn giờ');
const didAppear = body(party, 'override func viewDidAppear', '@objc private func dismissKeyboard()');
ok(didAppear.includes('guard startAtHenGio, !didScrollToHenGio'), 'viewDidAppear: chỉ cuộn khi mở từ nút Hẹn giờ, một lần');
ok(didAppear.includes('scroll.setContentOffset'), 'viewDidAppear: cuộn scroll tới mục Hẹn giờ');
ok(party.includes('static let henGioKey = "ttpx.hengio.v1"'), 'PartySettings: khóa lưu bền hẹn giờ còn (hồi quy v17)');
ok(party.includes('"lk"') && party.includes('"tc"'), 'PartySettings: khung riêng Luyện Khí/Trúc Cơ còn (hồi quy v18)');

// --- 6. Cầu htSet phía AccountWebView còn nguyên ---
ok(awv.includes('func applyHenGio(configs: [String: HenGioCfg]'), 'AccountWebView: applyHenGio còn');
ok(awv.includes("a.htSet(m, map[m])"), 'AccountWebView: gọi __ttpxTool.htSet từng mode');
ok(awv.includes('PartySettingsViewController.henGioAlways'), 'AccountWebView: bỏ 4 nhóm luôn bật khi áp (HT_ALWAYS)');

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
