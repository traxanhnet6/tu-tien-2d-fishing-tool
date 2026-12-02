// test-v23-flow.mjs — kiểm tĩnh IPA v23:
// Sửa phím nổi THIẾU THẬT Vận Tiêu (Bui báo 17:02 ngày 2026-12-02:
// "Không thấy vận tiêu trong phím nổi"). Nguyên nhân: ToolModes.all
// chỉ có 18 chế độ có hàm api startX trong tool; Vận Tiêu + 11 chế
// độ khác chỉ có nút trên bảng tool (tool 2.0.90 không có
// startVanTieu — #ttpx-vt click → startTool('vantieu')) nên bị bỏ
// sót. v23: ToolModeItem thêm mode + btn, đủ 30 mục (Vận Tiêu thứ
// 3), áp chế độ ưu tiên t[api]() không thì buildPanel() + bấm nút
// (selector kiểm ^#ttpx-[a-z0-9-]+$), layout 3 vòng cỡ nút tự co.
// Nâng MARKETING_VERSION 3.2 / CURRENT_PROJECT_VERSION 23, tool
// nhúng giữ v2.0.90. Biên dịch thật do GitHub Actions (macos) kiểm.
import fs from 'node:fs';

const base = '/home/hatch/workspace/tutienpixel-ios/';
const vc = fs.readFileSync(base + 'TuTienPixel/ViewController.swift', 'utf8');
const awv = fs.readFileSync(base + 'TuTienPixel/AccountWebView.swift', 'utf8');
const menu = fs.readFileSync(base + 'TuTienPixel/ToolModeRadialMenu.swift', 'utf8');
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
ok(pbx.includes('MARKETING_VERSION = 3.2;') && !pbx.includes('MARKETING_VERSION = 3.1;'), 'MARKETING_VERSION 3.2');
ok(pbx.includes('CURRENT_PROJECT_VERSION = 23;') && !pbx.includes('CURRENT_PROJECT_VERSION = 22;'), 'CURRENT_PROJECT_VERSION 23');
ok(workflow.includes('tag_name: ios-v23-') && !workflow.includes('ios-v22-'), 'workflow: tag release ios-v23-');
ok(toolFallback.includes('// @version      2.0.90'), 'tool-fallback.user.js là v2.0.90');

// --- 2. Bằng chứng nguyên nhân trong tool 2.0.90: không có api Vận Tiêu, chỉ có nút ---
ok(!toolFallback.includes('startVanTieu'), 'tool 2.0.90: KHÔNG có api startVanTieu (nguyên nhân thiếu thật)');
ok(toolFallback.includes("$('#ttpx-vt').addEventListener('click', function () { startTool('vantieu'"), 'tool 2.0.90: Vận Tiêu chạy qua nút #ttpx-vt → startTool(vantieu)');
for (const sel of ['#ttpx-cb', '#ttpx-tmc', '#ttpx-tm', '#ttpx-yl', '#ttpx-hsg', '#ttpx-ht', '#ttpx-ll', '#ttpx-tl', '#ttpx-cv', '#ttpx-gc', '#ttpx-stop']) {
  ok(toolFallback.includes(`id="${sel.slice(1)}"`), `tool 2.0.90: có nút bảng ${sel}`);
}
ok(toolFallback.includes('stop: function () { stopTool('), 'tool 2.0.90: có api stop trong __ttpxTool');
ok(toolFallback.includes('buildPanel: buildPanel'), 'tool 2.0.90: __ttpxTool phơi buildPanel (dựng bảng khi chưa có nút)');

// --- 3. ToolModeItem mở rộng mode + btn; đủ 30 mục, Vận Tiêu thứ 3 ---
ok(menu.includes('let mode: String') && menu.includes('let api: String') && menu.includes('let btn: String'), 'ToolModeItem: có mode + api + btn');
const modesBlock = body(menu, 'static let all: [ToolModeItem] = [', '\n    ]\n}');
const items = [...modesBlock.matchAll(/ToolModeItem\(mode: "([^"]*)", api: "([^"]*)", btn: "([^"]*)", short: "([^"]*)", full: "([^"]*)"\)/g)]
  .map(m => ({ mode: m[1], api: m[2], btn: m[3], short: m[4], full: m[5] }));
ok(items.length === 30, `ToolModes.all đủ 30 mục (đếm được ${items.length})`);
ok(items[0]?.short === 'Lịch trình' && items[1]?.short === 'Auto Farm', 'thứ tự: 1 Lịch trình, 2 Auto Farm');
ok(items[2]?.mode === 'vantieu' && items[2]?.btn === '#ttpx-vt' && items[2]?.short === 'Vận Tiêu' && items[2]?.full === 'Vận Tiêu', 'Vận Tiêu vị trí thứ 3 + btn #ttpx-vt + nhãn Vận Tiêu');
const expectNew = {
  vantieu: '#ttpx-vt', chienbang: '#ttpx-cb', tongmonchien: '#ttpx-tmc', tamma: '#ttpx-tm',
  yenlang: '#ttpx-yl', hacsat: '#ttpx-hsg', huthien: '#ttpx-ht', lamlang: '#ttpx-ll',
  tamlo: '#ttpx-tl', covat: '#ttpx-cv', giftcode: '#ttpx-gc'
};
for (const [mode, btn] of Object.entries(expectNew)) {
  const it = items.find(i => i.mode === mode);
  ok(!!it && it.btn === btn && it.api === '', `mục mới ${mode}: btn ${btn}, không api (đi đường bấm nút)`);
}
const stop = items.find(i => i.mode === 'stop');
ok(!!stop && stop.api === 'stop' && stop.short === 'Dừng', 'mục Dừng: api stop');
const oldApis = ['startSchedule', 'startAutoFarm', 'startFarm', 'startDC', 'startFish', 'startConBang', 'startHoTay', 'startRua', 'startHuyet', 'startBoss', 'startQuest', 'startVetNut', 'startCayCap', 'startGachaFree', 'startGather', 'startDaiHoi', 'startChienTruong', 'startSySach'];
for (const api of oldApis) {
  ok(items.some(i => i.api === api), `giữ 18 mục cũ: còn ${api}`);
}
ok(items.find(i => i.api === 'startFarm')?.short === 'Farm', 'giữ startFarm nhãn Farm');
ok(items.every(i => i.btn === '' || /^#ttpx-[a-z0-9-]+$/.test(i.btn)), 'mọi btn đều khớp ^#ttpx-[a-z0-9-]+$ hoặc rỗng');
ok(items.every(i => toolFallback.includes(`id="${i.btn.slice(1)}"`) || i.btn === ''), 'mọi btn đều là nút thật trên bảng tool 2.0.90');

// --- 4. Đường áp chế độ: onApply truyền item, ViewController startToolMode(item:) ---
ok(menu.includes('var onApply: ((ToolModeItem, [Int]) -> Void)?'), 'ToolModeRadialMenu: onApply truyền ToolModeItem');
ok(menu.includes('pickingSlotForItem') && !menu.includes('pickingSlotForApi'), 'ToolModeRadialMenu: vòng chọn ô giữ item (không còn api String)');
ok(menu.includes('onApply?(mode, Array(0..<count))') && menu.includes('onApply?(item, [sender.tag])'), 'ToolModeRadialMenu: modePicked/slotPicked truyền item');
ok(vc.includes('self.cells[i].startToolMode(item: item)'), 'ViewController: áp qua startToolMode(item:)');
ok(!vc.includes('startToolMode(apiName: api)'), 'ViewController: không còn đường cũ startToolMode(apiName:) trong onApply');

// --- 5. AccountWebView: ưu tiên api, dự phòng buildPanel + bấm nút, giữ đường cũ ---
const stm = body(awv, 'func startToolMode(item: ToolModeItem)', 'func applyTurtleParty');
ok(stm.includes("if (t && api && typeof t[api] === 'function') { t[api](); return 'ok-api'; }"), 'startToolMode(item:): ưu tiên t[api]() nếu có api');
ok(stm.includes("if (!el && t && typeof t.buildPanel === 'function') { t.buildPanel(); el = document.querySelector(btn); }"), 'startToolMode(item:): chưa có nút thì buildPanel() rồi query lại');
ok(stm.includes("if (el) { el.click(); return 'ok-btn'; }"), 'startToolMode(item:): bấm nút bảng tool (cơ chế PC/APK)');
ok(awv.includes('private static func isValidPanelButtonSelector(_ s: String) -> Bool'), 'AccountWebView: có kiểm selector nút trước khi chèn JS');
ok(awv.includes('guard s.hasPrefix("#ttpx-"), s.count > 6 else { return false }'), 'isValidPanelButtonSelector: bắt buộc tiền tố #ttpx-');
ok(awv.includes('func startToolMode(apiName: String)'), 'AccountWebView: giữ startToolMode(apiName:) tương thích cũ');
ok(awv.includes('ToolModes.all.first { $0.api == apiName }'), 'startToolMode(apiName:): tra mục đầy đủ rồi đi đường item');

// --- 6. Layout 3 vòng, cỡ nút tự co; vòng chọn ô 1 vòng ---
const layout = body(menu, 'private func layoutMenu()', 'private func modePicked');
ok(layout.includes('radii = [maxR * 0.40, maxR * 0.70, maxR]'), 'layoutMenu: 3 vòng 40%/70%/100% bán kính khả dụng');
ok(layout.includes('if n <= 8') && layout.includes('radii = [maxR * 0.72]'), 'layoutMenu: vòng chọn ô ≤8 nút thì 1 vòng');
ok(layout.includes('let chord = 2 * radius * CGFloat(sin(Double.pi / Double(counts[ring])))'), 'layoutMenu: cỡ nút theo dây cung vòng');
ok(layout.includes('diameter = min(max(diameter, 34), 62)'), 'layoutMenu: cỡ nút tự co kẹp [34, 62]');
ok(layout.includes('counts = radii.map { max(1, Int((CGFloat(n) * $0 / sumR).rounded())) }'), 'layoutMenu: phân bổ số nút tỉ lệ chu vi');
ok(!layout.includes('let half = (itemButtons.count + 1) / 2'), 'layoutMenu: bỏ bố cục 2 vòng nửa/nửa cũ');

// --- 7. Hồi quy v22: mã khóa + hẹn giờ còn nguyên ---
ok(awv.includes('static let keyCodeKey = "ttpx.keycode.v1"'), 'Hồi quy v22: khóa lưu bền ttpx.keycode.v1 còn');
ok(awv.includes('func applyKeyCode(_ code: String') && awv.includes('self.pollKeyStatus(triesLeft: 15, completion: completion)'), 'Hồi quy v22: applyKeyCode + poll còn');
ok(vc.includes('private let henGioButton = UIButton(type: .system)') && vc.includes('henGioButton.setTitle("Hẹn giờ", for: .normal)'), 'Hồi quy v21: nút Hẹn giờ còn');
ok(awv.includes('func applyHenGio(configs: [String: HenGioCfg]') && awv.includes('a.htSet(m, map[m])'), 'Hồi quy v17/v21: cầu htSet còn');

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
