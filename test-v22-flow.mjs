// test-v22-flow.mjs — kiểm tĩnh IPA v22:
// Thêm ô nhập mã khóa ở tầng app IPA + tool tự nhập cho các acc (Bui
// lệnh 15:11 ngày 2026-12-02). Nút Mã khóa ở hàng nút thứ 4 cạnh Hẹn
// giờ/Cài đặt tổ đội → hộp nhập mã 6 ký tự + Lưu bền UserDefaults
// ttpx.keycode.v1 (đọc dự phòng khóa cũ ttpx.keyCode) → applyKeyCode
// ghi localStorage ttpx_key_v1 đúng ngày VN (vnDayStartMs) + điền
// #ttpx-key-input + bấm #ttpx-key-unlock + poll #ttpx-key-status tới
// khi mở khóa/mã sai/hết hạn; ô tải lại tự áp lại (didFinish). Dòng
// trạng thái app: chưa nhập mã / đã áp cho N ô / mã sai hoặc hết hạn.
// Nâng MARKETING_VERSION 3.1 / CURRENT_PROJECT_VERSION 22, tool nhúng
// giữ v2.0.90. Biên dịch thật do GitHub Actions (macos) kiểm khi push.
import fs from 'node:fs';

const base = '/home/hatch/workspace/tutienpixel-ios/';
const vc = fs.readFileSync(base + 'TuTienPixel/ViewController.swift', 'utf8');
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
ok(pbx.includes('MARKETING_VERSION = 3.1;') && !pbx.includes('MARKETING_VERSION = 3.0;'), 'MARKETING_VERSION 3.1');
ok(pbx.includes('CURRENT_PROJECT_VERSION = 22;') && !pbx.includes('CURRENT_PROJECT_VERSION = 21;'), 'CURRENT_PROJECT_VERSION 22');
ok(workflow.includes('tag_name: ios-v22-'), 'workflow: tag release ios-v22-');
ok(toolFallback.includes('// @version      2.0.90'), 'tool-fallback.user.js là v2.0.90');
ok(toolFallback.includes("var KEY_STORE = 'ttpx_key_v1';"), 'tool 2.0.90: KEY_STORE ttpx_key_v1 (cơ chế khóa đối chiếu)');
ok(toolFallback.includes("id=\"ttpx-key-input\"") && toolFallback.includes("id=\"ttpx-key-unlock\"") && toolFallback.includes("id=\"ttpx-key-status\""), 'tool 2.0.90: có #ttpx-key-input/#ttpx-key-unlock/#ttpx-key-status');

// --- 2. Nút Mã khóa ở hàng 4 cạnh Hẹn giờ (ViewController) ---
ok(vc.includes('private let keyButton = UIButton(type: .system)'), 'ViewController: có keyButton');
ok(vc.includes('keyButton.addTarget(self, action: #selector(openKeyEntry), for: .touchUpInside)'), 'ViewController: nút nối openKeyEntry');
const row4 = body(vc, 'let row4: [UIButton] = [screenOnButton', 'let bw4');
ok(row4.includes('keyButton') && row4.includes('henGioButton') && row4.includes('partyButton'), 'ViewController: hàng 4 có Mã khóa cạnh Hẹn giờ + Cài đặt tổ đội');
const row2 = body(vc, 'let rowButtons: [(UIButton, CGFloat)] = [', ']');
ok(!row2.includes('keyButton'), 'ViewController: hàng 2 không còn keyButton (đã chuyển xuống hàng 4)');
ok(vc.includes('partyButton, henGioButton, keyButton]'), 'ViewController: keyButton vào nhóm font hàng 3/4');

// --- 3. openKeyEntry: hộp nhập mã + lưu bền + áp mọi ô + đếm kết quả ---
const openKey = body(vc, 'private func openKeyEntry()', 'private func refreshKeyStatus() {');
ok(openKey.includes('UIAlertController(') && openKey.includes('"Mã khóa 6 ký tự"'), 'openKeyEntry: hộp nhập mã 6 ký tự');
ok(openKey.includes('tf.text = AccountWebView.savedKeyCode()'), 'openKeyEntry: điền sẵn mã đã lưu');
ok(openKey.includes('AccountWebView.saveKeyCode(code)'), 'openKeyEntry: lưu bền qua saveKeyCode (ttpx.keycode.v1)');
ok(openKey.includes('cell.applyKeyCode(code) {'), 'openKeyEntry: áp applyKeyCode từng ô có completion đếm kết quả');
ok(openKey.includes('"Mã khóa: mã sai hoặc hết hạn — nhập mã mới của hôm nay"'), 'openKeyEntry: báo mã sai/hết hạn trên dòng trạng thái');
ok(openKey.includes('"Mã khóa: đã áp cho \\(opened) ô — tool đã mở khóa hôm nay"'), 'openKeyEntry: báo đã áp cho N ô');
ok(!openKey.includes('UserDefaults.standard.set(code, forKey: "ttpx.keyCode")'), 'openKeyEntry: không còn ghi thẳng khóa cũ (đi qua saveKeyCode)');

// --- 4. Dòng trạng thái app (chưa nhập / đã áp N ô / sai-hết hạn) ---
ok(vc.includes('private var keyStatusLine = "Mã khóa: chưa nhập mã"'), 'ViewController: keyStatusLine mặc định chưa nhập mã');
const upd = body(vc, 'private func updateStatus()', 'statusLabel.text = text');
ok(upd.includes('\\(keyStatusLine)'), 'updateStatus: dòng trạng thái app gồm keyStatusLine');
const refresh = body(vc, 'private func refreshKeyStatus(from index: Int)', 'private func updateKeyButton()');
ok(refresh.includes('text.contains("Đã mở khóa")'), 'refreshKeyStatus: nhận diện đã mở khóa từ chữ tool');
ok(refresh.includes('text.contains("Mã sai") || text.contains("không còn khớp")'), 'refreshKeyStatus: nhận diện mã sai/hết hạn từ chữ tool');
ok(refresh.includes('AccountWebView.savedKeyCode().isEmpty'), 'refreshKeyStatus: phân biệt chưa nhập mã');
ok(refresh.includes('self.refreshKeyStatus(from: index + 1)'), 'refreshKeyStatus: thử lần lượt các ô tới khi có bảng tool');

// --- 5. AccountWebView: khóa lưu bền + applyKeyCode (a) ghi localStorage (b) bấm unlock + poll ---
ok(awv.includes('static let keyCodeKey = "ttpx.keycode.v1"'), 'AccountWebView: khóa lưu bền ttpx.keycode.v1');
ok(awv.includes('static let legacyKeyCodeKey = "ttpx.keyCode"'), 'AccountWebView: đọc dự phòng khóa cũ ttpx.keyCode');
ok(awv.includes('static func savedKeyCode()') && awv.includes('static func saveKeyCode(_ code: String)'), 'AccountWebView: savedKeyCode/saveKeyCode');
const apply = body(awv, 'func applyKeyCode(_ code: String', 'private func pollKeyStatus');
ok(apply.includes("localStorage.setItem('ttpx_key_v1', JSON.stringify({ key: code, day: day }))"), 'applyKeyCode (a): ghi localStorage ttpx_key_v1 {key, day}');
ok(apply.includes('Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), 0, 0, 0) - 7 * 3600 * 1000'), 'applyKeyCode (a): day đúng công thức vnDayStartMs của tool');
ok(apply.includes("document.querySelector('#ttpx-key-input')") && apply.includes("document.querySelector('#ttpx-key-unlock')"), 'applyKeyCode (b): điền #ttpx-key-input + nút #ttpx-key-unlock');
ok(apply.includes('btn.click();'), 'applyKeyCode (b): bấm mở khóa');
ok(apply.includes("return 'already';") && apply.includes('inp.disabled'), 'applyKeyCode: ô đã mở khóa thì không bấm lại (already)');
ok(apply.includes('self.pollKeyStatus(triesLeft: 15, completion: completion)'), 'applyKeyCode: sau khi bấm thì poll trạng thái (15s)');
const poll = body(awv, 'private func pollKeyStatus(triesLeft: Int', 'private func clearStoredKeyCode()');
ok(poll.includes('text.contains("Đã mở khóa")') && poll.includes('completion?("unlocked")'), 'pollKeyStatus: mở khóa → unlocked');
ok(poll.includes('text.contains("Mã sai") || text.contains("không còn khớp")') && poll.includes('completion?("wrong")'), 'pollKeyStatus: mã sai/hết hạn → wrong');
ok(poll.includes('self.clearStoredKeyCode()'), 'pollKeyStatus: mã sai thì xóa mã đã ghi (như keyClear của tool)');
ok(poll.includes('text.contains("Không tải được")') && poll.includes('completion?("neterr")'), 'pollKeyStatus: lỗi mạng → neterr (giữ mã đã ghi)');
ok(poll.includes('completion?("timeout")'), 'pollKeyStatus: hết lượt poll → timeout');
ok(awv.includes("localStorage.removeItem('ttpx_key_v1')"), 'AccountWebView: clearStoredKeyCode xóa ttpx_key_v1');

// --- 6. Tự áp lại khi ô tải lại (didFinish, như hẹn giờ v17) ---
const didFinish = body(awv, 'func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!)', 'func webView(_ webView: WKWebView, didFailProvisionalNavigation');
ok(didFinish.includes('let savedKey = AccountWebView.savedKeyCode()'), 'didFinish: đọc mã đã lưu ở tầng app');
ok(didFinish.includes('self?.applyKeyCode(savedKey)'), 'didFinish: tự áp lại mã khóa khi ô tải xong');
ok(!didFinish.includes('forKey: "ttpx.keyCode"'), 'didFinish: không còn đọc thẳng khóa cũ');

// --- 7. Hồi quy v21: nút Hẹn giờ + cầu htSet còn nguyên ---
ok(vc.includes('private let henGioButton = UIButton(type: .system)'), 'Hồi quy v21: henGioButton còn');
ok(vc.includes('henGioButton.setTitle("Hẹn giờ", for: .normal)'), 'Hồi quy v21: nút Hẹn giờ còn');
ok(awv.includes('func applyHenGio(configs: [String: HenGioCfg]') && awv.includes('a.htSet(m, map[m])'), 'Hồi quy v17/v21: cầu htSet còn');
ok(vc.includes('func applyPartySettings') || awv.includes('func applyPartySettings(names: String, role: String'), 'Hồi quy v16: applyPartySettings còn');

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
