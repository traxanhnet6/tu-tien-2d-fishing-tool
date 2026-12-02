// test-v19-flow.mjs — kiểm tĩnh IPA v19:
// Proxy 1 nút cho mọi ô (Bui lệnh 13:58 ngày 2026-12-02): nút "Gán proxy cho
// mọi ô" (tự tìm proxy sống khác nhau cho từng ô, danh sách proxy riêng được
// ưu tiên trước proxy miễn phí), nút "Tắt proxy mọi ô" về mạng thường, ô dán
// danh sách proxy riêng, watchdog 5 phút tự đổi proxy chết. Nhúng tool
// v2.0.86 thay v2.0.67. Biên dịch thật do GitHub Actions (macos) kiểm khi push.
import fs from 'node:fs';

const base = '/home/hatch/workspace/tutienpixel-ios/';
const pool = fs.readFileSync(base + 'TuTienPixel/ProxyPool.swift', 'utf8');
const vc = fs.readFileSync(base + 'TuTienPixel/ViewController.swift', 'utf8');
const settings = fs.readFileSync(base + 'TuTienPixel/ProxySettingsViewController.swift', 'utf8');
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

// --- 1. Phiên bản + tool nhúng 2.0.86 + tag workflow ---
ok(pbx.includes('MARKETING_VERSION = 2.8;') && !pbx.includes('MARKETING_VERSION = 2.7;'), 'MARKETING_VERSION 2.8');
ok(pbx.includes('CURRENT_PROJECT_VERSION = 19;') && !pbx.includes('CURRENT_PROJECT_VERSION = 18;'), 'CURRENT_PROJECT_VERSION 19');
ok(workflow.includes('tag_name: ios-v19-'), 'workflow: tag release ios-v19-');
ok(toolFallback.includes('// @version      2.0.86'), 'tool-fallback.user.js là v2.0.86');

// --- 2. ProxyPool: danh sách riêng + gán mọi ô + kiểm cấu hình ---
ok(pool.includes('ttpx.proxy.customList'), 'ProxyPool: lưu danh sách riêng bền (UserDefaults)');
ok(pool.includes('static func parseCustomLine') && pool.includes('static func parseCustomList'), 'ProxyPool: phân tích danh sách riêng nhiều dòng');
ok(pool.includes('static func customCandidates'), 'ProxyPool: ứng viên từ danh sách riêng');
ok(pool.includes('static func findForAllSlots'), 'ProxyPool: findForAllSlots gán mọi ô cùng lúc');
const findAll = body(pool, 'static func findForAllSlots', 'static func testConfig');
ok(findAll.indexOf('customCandidates') >= 0 &&
   findAll.indexOf('customCandidates') < findAll.indexOf('fetchCandidates'),
   'findForAllSlots: danh sách riêng TRƯỚC danh sách công khai');
ok(findAll.includes('excluded.insert'), 'findForAllSlots: mỗi ô một proxy khác nhau (loại key đã gán)');
const findOne = body(pool, 'static func findForSlot', 'static func findForAllSlots');
ok(findOne.indexOf('customCandidates') >= 0 &&
   findOne.indexOf('customCandidates') < findOne.indexOf('fetchCandidates'),
   'findForSlot: danh sách riêng trước danh sách công khai');
ok(pool.includes('static func testConfig'), 'ProxyPool: testConfig kiểm sống cấu hình đã lưu (watchdog)');
ok(pool.includes('static func testBatch'), 'ProxyPool: testBatch kiểm song song dùng chung');
ok(pool.includes('Proxy-Authorization: Basic'), 'HTTP CONNECT: có Proxy-Authorization khi proxy cần tài khoản');
ok(pool.includes('0x02') && pool.includes('RFC 1929'), 'SOCKS5: có xác thực user/pass (RFC 1929)');
ok(pool.includes('password: String = ""'), 'Found: mang mật khẩu proxy riêng về form');

// --- 3. Màn hình Proxy: khối 1 nút + cảnh báo rủi ro ---
ok(settings.includes('Gán proxy cho mọi ô (1 nút)'), 'settings: khối Gán proxy cho mọi ô');
ok(settings.includes('customListView') && settings.includes('ProxyPool.customListText()'), 'settings: ô dán danh sách riêng điền sẵn bản đã lưu');
ok(settings.includes('saveCustomTapped') && settings.includes('ProxyPool.saveCustomListText'), 'settings: nút Lưu danh sách riêng');
ok(settings.includes('assignAllTapped') && settings.includes('ProxyPool.findForAllSlots()'), 'settings: nút Gán proxy cho mọi ô');
ok(settings.includes('offAllTapped'), 'settings: nút Tắt proxy mọi ô');
ok(settings.includes('không ổn định') && settings.includes('rủi ro tài khoản') && settings.includes('khuyến nghị dùng danh sách riêng'),
   'settings: cảnh báo proxy miễn phí không ổn định + rủi ro tài khoản + khuyến nghị danh sách riêng');
ok(settings.includes('userField.text = found.config.username') && settings.includes('passField.text = found.password'),
   'fillFound: điền cả tài khoản/mật khẩu của proxy riêng');

// --- 4. Watchdog 5 phút trong ViewController ---
ok(vc.includes('proxyWatchTimer = Timer.scheduledTimer(withTimeInterval: 300'), 'ViewController: watchdog 5 phút');
const watch = body(vc, 'private func checkAutoProxies()', 'private func openProxySettings()');
ok(watch.includes('proxyAuto') && watch.includes('ProxyPool.testConfig') && watch.includes('ProxyPool.findForSlot'),
   'watchdog: ô tự động chết proxy → tự tìm proxy khác');
ok(watch.includes('rebuildWithCurrentTool'), 'watchdog: dựng lại ô đổi proxy');
ok(wc_proxyWatchBusy(vc), 'watchdog: cờ chống chạy chồng');
function wc_proxyWatchBusy(s) { return s.includes('proxyWatchBusy'); }

// --- 5. Hồi quy: cơ chế cũ còn nguyên ---
ok(settings.includes('func saveTapped') && settings.includes('Tìm proxy miễn phí'), 'còn Lưu + Tìm proxy từng ô');
ok(vc.includes('openProxySettings') && vc.includes('onSave'), 'còn mở màn hình Proxy + dựng lại ô đổi proxy');

console.log(`\n=== ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
