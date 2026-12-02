// test-v20-flow.mjs — kiểm tĩnh IPA v20:
// Sửa hiển thị phiên bản tool trong game (Bui báo 14:24 ngày 2026-12-02:
// bảng tool trong game hiện 'vios1'). Nguyên nhân: AccountWebView.swift đặt
// cứng GM_info.script.version = 'ios1'. v20: gmShimJS(toolVersion:) nhận
// @version thật từ ToolManager.shared.toolVersion (suy từ JS đã tải/nhúng).
// Nâng MARKETING_VERSION 2.9 / CURRENT_PROJECT_VERSION 20, nhúng tool
// v2.0.87 thay v2.0.86. Biên dịch thật do GitHub Actions (macos) kiểm khi push.
import fs from 'node:fs';

const base = '/home/hatch/workspace/tutienpixel-ios/';
const awv = fs.readFileSync(base + 'TuTienPixel/AccountWebView.swift', 'utf8');
const tm = fs.readFileSync(base + 'TuTienPixel/ToolManager.swift', 'utf8');
const pbx = fs.readFileSync(base + 'TuTienPixel.xcodeproj/project.pbxproj', 'utf8');
const workflow = fs.readFileSync(base + '.github/workflows/build-ipa.yml', 'utf8');
const toolFallback = fs.readFileSync(base + 'TuTienPixel/tool-fallback.user.js', 'utf8');
const pool = fs.readFileSync(base + 'TuTienPixel/ProxyPool.swift', 'utf8');
const vc = fs.readFileSync(base + 'TuTienPixel/ViewController.swift', 'utf8');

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

// --- 1. Phiên bản + tool nhúng 2.0.87 + tag workflow ---
ok(pbx.includes('MARKETING_VERSION = 2.9;') && !pbx.includes('MARKETING_VERSION = 2.8;'), 'MARKETING_VERSION 2.9');
ok(pbx.includes('CURRENT_PROJECT_VERSION = 20;') && !pbx.includes('CURRENT_PROJECT_VERSION = 19;'), 'CURRENT_PROJECT_VERSION 20');
ok(workflow.includes('tag_name: ios-v20-'), 'workflow: tag release ios-v20-');
ok(toolFallback.includes('// @version      2.0.87'), 'tool-fallback.user.js là v2.0.87');

// --- 2. GM_info dùng @version thật, không còn 'ios1' đặt cứng ---
ok(!awv.includes("version: 'ios1'"), "AccountWebView: không còn version đặt cứng 'ios1'");
ok(awv.includes('static func gmShimJS(toolVersion: String) -> String'), 'AccountWebView: gmShimJS là hàm nhận toolVersion');
ok(awv.includes("version: '\\(safeVersion)'"), 'AccountWebView: GM_info.script.version nội suy safeVersion');
ok(awv.includes('Self.gmShimJS(toolVersion: ToolManager.shared.toolVersion)'), 'AccountWebView: chỗ dùng truyền ToolManager.shared.toolVersion');
const shimBody = body(awv, 'static func gmShimJS(toolVersion: String)', 'static func powerShimJS');
ok(shimBody.includes('replacingOccurrences(of: "\\\\"') && shimBody.includes('replacingOccurrences(of: "\'"'), 'AccountWebView: safeVersion thoát backslash + nháy đơn');
ok(shimBody.includes('window.GM_xmlhttpRequest') && shimBody.includes('window.GM_getValue') && shimBody.includes('window.GM_setValue'), 'AccountWebView: shim GM_* còn nguyên (hồi quy)');
ok(!awv.includes('static let gmShimJS'), 'AccountWebView: bỏ static let gmShimJS cũ');

// --- 3. ToolManager vẫn suy @version thật từ JS (nguồn của toolVersion) ---
ok(tm.includes('static func parseVersion'), 'ToolManager: parseVersion còn');
ok(tm.includes('toolVersion = Self.parseVersion(js)'), 'ToolManager: toolVersion suy từ @version trong JS');
ok(tm.includes('tool-fallback.user'), 'ToolManager: còn đường nạp tool nhúng dự phòng');

// --- 4. Hồi quy tính năng v19 (proxy 1 nút + watchdog) còn nguyên ---
ok(pool.includes('static func findForAllSlots'), 'ProxyPool: findForAllSlots còn (v19)');
ok(pool.includes('static func customCandidates'), 'ProxyPool: danh sách riêng còn (v19)');
ok(vc.includes('ToolManager.shared.toolVersion'), 'ViewController: dòng trạng thái vẫn hiện Tool v<toolVersion>');

// --- 5. Mô phỏng nội suy: version thật 2.0.87 vào GM_info ---
const safe = '2.0.87'.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
ok(`version: '${safe}'` === "version: '2.0.87'", 'mô phỏng: GM_info.version = 2.0.87 (không còn ios1)');
const safeQuote = "2.0.87'x".replace(/\\/g, '\\\\').replace(/'/g, "\\'");
ok(safeQuote === "2.0.87\\'x", 'mô phỏng: nháy đơn trong version được thoát an toàn');

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
