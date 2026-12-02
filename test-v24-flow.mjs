// Test tĩnh IPA v24: sửa cầu lệnh app→tool (Bui báo 18:00 + 18:02 +
// 18:03 + 18:04 ngày 2026-12-02: "Lệnh tổng bật chức năng ở ngoài app làm
// mà tools không làm theo" / "ấn chức năng ở ngoài app thì tool hiện đang
// khóa" / "tool đang mở khóa mà ấn lệnh app lại thành đang khóa" / "lệnh
// app phải làm đúng chức năng đã chọn").
// Kiểm: ánh xạ từng mục ToolModes (ToolModeRadialMenu.swift) với tool
// nhúng 2.0.96 (nút #ttpx-* bấm ra đúng startTool(mode), api startX gọi
// đúng startTool(mode)); cầu startToolMode kiểm khóa trước + ưu tiên nút
// bảng + gachafree mở khung tạm rồi khôi phục + thử lại + kiểm chứng
// state; 'locked' → applyKeyCode(mã đã lưu) rồi gửi lại; applyKeyCode
// kiểm "đã mở khóa" TRƯỚC khi ghi localStorage; applyTurtleParty bắt đầu
// qua nút #ttpx-rua; version 3.3 (24); workflow tag ios-v24-*; tool
// nhúng 2.0.96; hồi quy v23 (Vận Tiêu vị trí 3 + selector hợp lệ).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const tool = read('TuTienPixel/tool-fallback.user.js');
const acc = read('TuTienPixel/AccountWebView.swift');
const menu = read('TuTienPixel/ToolModeRadialMenu.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');

// ---------- 1) Ánh xạ ToolModes ↔ tool nhúng ----------
const btnMode = {};
for (const m of tool.matchAll(/\$\('#(ttpx-[a-z0-9-]+)'\)\.addEventListener\('click', function \(\) \{ startTool\('([a-z]+)'/g)) btnMode['#' + m[1]] = m[2];
const apiMode = {};
for (const m of tool.matchAll(/^\s{4}(start[A-Za-z]+): function \(\) \{ startTool\('([a-z]+)'/gm)) apiMode[m[1]] = m[2];
const entries = [...menu.matchAll(/ToolModeItem\(mode: "([a-z]+)", api: "([A-Za-z]*)", btn: "([^"]*)"/g)]
  .map((m) => ({ mode: m[1], api: m[2], btn: m[3] }));
check('ToolModes có 30 mục (kèm mục Farm trùng autofarm từ v23)', entries.length === 30);
const uniqModes = new Set(entries.map((e) => e.mode));
check('29 mode duy nhất', uniqModes.size === 29);
for (const e of entries) {
  if (e.mode === 'stop') {
    check('stop: nút #ttpx-stop có thật trong tool', tool.includes('id="ttpx-stop"'));
    check('stop: api stop có trong __ttpxApi', /^\s{4}stop: function/m.test(tool));
    continue;
  }
  if (e.btn) check(e.mode + ': nút ' + e.btn + ' bấm ra đúng startTool(' + e.mode + ')', btnMode[e.btn] === e.mode);
  if (e.api) check(e.mode + ': api ' + e.api + ' gọi đúng startTool(' + e.mode + ')', apiMode[e.api] === e.mode);
  check(e.mode + ': có ít nhất 1 đường chạy (nút hoặc api)', !!(e.btn || e.api));
}
check('gachafree là mục duy nhất không có nút (đi api)', [...new Set(entries.filter((e) => !e.btn && e.mode !== 'stop').map((e) => e.mode))].join() === 'gachafree');
check('Vận Tiêu ở vị trí 3 (hồi quy v23)', entries[2] && entries[2].mode === 'vantieu');
check('tool nhúng @version 2.0.96', /@version\s+2\.0\.96/.test(tool));
check('tool có state() để kiểm chứng', tool.includes('state: function () { return { running: S.running, mode: S.mode'));

// ---------- 2) Cầu startToolMode v24 ----------
check('cầu kiểm khóa qua #ttpx-key-input', acc.includes("document.querySelector('#ttpx-key-input')") && acc.includes("return 'locked'"));
check('cầu ưu tiên bấm nút bảng trước api', acc.indexOf("if (el) { el.click(); return 'ok-btn'; }") > 0 && acc.indexOf("if (el) { el.click(); return 'ok-btn'; }") < acc.indexOf("if (api && typeof t[api] === 'function')"));
check('cầu gachafree mở khung tạm + khôi phục', acc.includes("t.htSet('gachafree', { on: true, from: '00:00', to: '23:59' })") && acc.includes("t.htSet('gachafree', prev || { on: false, from: '00:00', to: '23:59' })"));
check('cầu stop bỏ qua kiểm khóa', acc.includes("if (mode !== 'stop')"));
check('cầu có completion + thử lại (không còn completionHandler nil)', acc.includes('attemptsLeft: 4, keyTried: false') && !acc.includes('webView.evaluateJavaScript(js, completionHandler: nil)\n    }\n\n    /// Kiểm selector'));
check("'locked' → applyKeyCode(mã đã lưu) rồi gửi lại", acc.includes('self.applyKeyCode(Self.savedKeyCode())') && acc.includes('keyTried: true'));
check('kiểm chứng bằng __ttpxTool.state()', acc.includes("t.state()") && acc.includes("return (s.running?'run':'idle')+':'+(s.mode||'')"));

// ---------- 3) applyKeyCode không ghi đè khi đã mở khóa ----------
const keyFn = acc.slice(acc.indexOf('func applyKeyCode'), acc.indexOf('func applyKeyCode') + 3500);
const idxAlready = keyFn.indexOf("if (inp.disabled) return 'already';");
const idxSeedCall = keyFn.indexOf('seed();\n            inp.value');
check('applyKeyCode: kiểm already TRƯỚC khi ghi localStorage (seed)', idxAlready > 0 && idxSeedCall > idxAlready);

// ---------- 4) applyTurtleParty qua nút bảng ----------
check('applyTurtleParty bấm #ttpx-rua', acc.includes("document.querySelector('#ttpx-rua')") && acc.includes("if (b) { b.click(); } else { a.startRua(); }"));

// ---------- 5) Phiên bản + workflow ----------
check('MARKETING_VERSION 3.3 (2 cấu hình)', (pbx.match(/MARKETING_VERSION = 3\.3;/g) || []).length === 2);
check('CURRENT_PROJECT_VERSION 24 (2 cấu hình)', (pbx.match(/CURRENT_PROJECT_VERSION = 24;/g) || []).length === 2);
check('workflow tag ios-v24-*', wf.includes('tag_name: ios-v24-${{ github.run_number }}'));
check('selector nút bảng còn kiểm hợp lệ (hồi quy v23)', acc.includes('isValidPanelButtonSelector'));

console.log('IPA v24 flow: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
