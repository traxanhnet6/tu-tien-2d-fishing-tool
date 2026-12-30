// Test PC v16: cầu lệnh app→tool (Bui báo 18:00 + 18:02 + 18:03 + 18:04
// ngày 2026-12-02: "Lệnh tổng bật chức năng ở ngoài app làm mà tools không
// làm theo" / "ấn chức năng ở ngoài app thì tool hiện đang khóa" / "tool
// đang mở khóa mà ấn lệnh app lại thành đang khóa" / "lệnh app phải làm
// đúng chức năng đã chọn").
// Kiểm:
// 1) Ánh xạ từng mục TOOL_MODES với tool nhúng thật: nút #ttpx-* bấm ra
//    đúng startTool(mode) tương ứng (đọc listener trong tool), hàm api
//    startX gọi đúng startTool(mode) — chọn chức năng nào chạy đúng đó.
// 2) Cầu mới toolModeBridgeJs: kiểm khóa TRƯỚC (ô mã khóa chưa disable →
//    'locked'), ưu tiên bấm nút bảng (thao tác tay), gachafree đi api kèm
//    khung hẹn giờ tạm + khôi phục, stop bỏ qua kiểm khóa.
// 3) runToolModeOnView: 'locked' → applyKeyToView rồi gửi lại; 'notool'
//    thử lại; kiểm chứng bằng __ttpxTool.state().
// 4) KEY_APPLY_JS: đã mở khóa thì trả 'already' TRƯỚC khi ghi localStorage
//    (không ghi đè mã tool đã nhớ, không bấm Mở khóa lại gây khóa).
// 5) Chạy thật cầu JS trong VM giả lập tool (DOM tối thiểu): các ca
//    locked/unlocked/notool/gachafree/stop cho kết quả đúng.
// 6) Phiên bản app 1.16.0 / artifact v17; tool nhúng 2.0.96.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const main = read('main.js');
const tool = read('tool.user.js');
const pkg = JSON.parse(read('package.json'));

// ---------- 1) Ánh xạ TOOL_MODES ↔ tool thật ----------
const btnMode = {};
for (const m of tool.matchAll(/\$\('#(ttpx-[a-z0-9-]+)'\)\.addEventListener\('click', function \(\) \{ startTool\('([a-z]+)'/g)) btnMode['#' + m[1]] = m[2];
const apiMode = {};
for (const m of tool.matchAll(/^\s{4}(start[A-Za-z]+): function \(\) \{ startTool\('([a-z]+)'/gm)) apiMode[m[1]] = m[2];

const modesBlock = main.slice(main.indexOf('const TOOL_MODES'), main.indexOf('const TOOL_MODE_BY_ID'));
const modeEntries = [...modesBlock.matchAll(/mode: '([a-z]+)', label: '([^']+)', api: '([A-Za-z]*)', btn: '([^']*)'/g)]
  .map((m) => ({ mode: m[1], label: m[2], api: m[3], btn: m[4] }));
check('TOOL_MODES có đúng 29 mục', modeEntries.length === 29);
check('không trùng mode nào', new Set(modeEntries.map((e) => e.mode)).size === 29);
for (const e of modeEntries) {
  if (e.mode === 'stop') {
    check('stop: nút #ttpx-stop có thật trong tool', tool.includes('id="ttpx-stop"'));
    check('stop: api stop có trong __ttpxApi', /^\s{4}stop: function/m.test(tool));
    continue;
  }
  if (e.btn) check(e.mode + ': nút ' + e.btn + ' bấm ra đúng startTool(' + e.mode + ')', btnMode[e.btn] === e.mode);
  if (e.api) check(e.mode + ': api ' + e.api + ' gọi đúng startTool(' + e.mode + ')', apiMode[e.api] === e.mode);
  check(e.mode + ': có ít nhất 1 đường chạy (nút hoặc api)', !!(e.btn || e.api));
}
check('gachafree là mục duy nhất không có nút (đi api)', modeEntries.filter((e) => !e.btn && e.mode !== 'stop').map((e) => e.mode).join() === 'gachafree');
check('tool nhúng @version 2.1.0', /@version\s+2\.1\.0/.test(tool));
check('tool có __ttpxTool.state() để kiểm chứng', tool.includes('state: function () { return { running: S.running, mode: S.mode'));

// ---------- 2) Cầu mới trong main.js ----------
check('có toolModeBridgeJs', main.includes('function toolModeBridgeJs(m)'));
check('cầu kiểm khóa qua #ttpx-key-input disabled', main.includes("document.querySelector('#ttpx-key-input')") && main.includes("return 'locked'"));
check('cầu ưu tiên bấm nút bảng trước api', main.indexOf("if (b) { b.click(); return 'ok-btn'; }") > 0 && main.indexOf("if (b) { b.click(); return 'ok-btn'; }") < main.indexOf("if (api && typeof t[api] === 'function')"));
check('cầu gachafree mở khung tạm + khôi phục htSet', main.includes("t.htSet('gachafree', { on: true, from: '00:00', to: '23:59' })") && main.includes("t.htSet('gachafree', prev ||"));
check('cầu stop bỏ qua kiểm khóa', main.includes("if (mode !== 'stop')"));
check('có TOOL_STATE_JS đọc __ttpxTool.state()', main.includes('TOOL_STATE_JS') && main.includes('t.state()'));
check('runToolModeOnView: locked → applyKeyToView rồi gửi lại', main.includes("if (r === 'locked' && !keyTried)") && main.includes('applyKeyToView(index)'));
check('runToolModeOnView: kiểm chứng verified/queued', main.includes("'-verified'") && main.includes("'-queued:'"));
check('runToolModeOnSlots truyền index', main.includes('runToolModeOnView(views[i], i, modeId)'));

// ---------- 3) KEY_APPLY_JS không ghi đè khi đã mở khóa ----------
const keyApply = main.slice(main.indexOf('const KEY_APPLY_JS'), main.indexOf('const KEY_STATUS_JS'));
const idxAlready = keyApply.indexOf("if (inp0 && inp0.disabled) return 'already';");
const idxWrite = keyApply.indexOf("localStorage.setItem('ttpx_key_v1'");
check('KEY_APPLY_JS: kiểm already TRƯỚC khi ghi localStorage', idxAlready > 0 && idxWrite > idxAlready);

// ---------- 4) Chạy thật cầu JS trong VM ----------
function extractBridge() {
  const start = main.indexOf('function toolModeBridgeJs(m) {');
  const end = main.indexOf('const TOOL_STATE_JS');
  const src = main.slice(start, end);
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(src + '\nthis.__f = toolModeBridgeJs;', sandbox);
  return sandbox.__f;
}
const bridge = extractBridge();
function runBridge(modeEntry, fakeTool, fakeDoc) {
  const js = bridge(modeEntry);
  const sandbox = { window: { __ttpxTool: fakeTool }, document: fakeDoc, setInterval: () => 1, clearInterval: () => {} };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  return vm.runInContext(js, sandbox);
}
function mkDoc(els) {
  return { querySelector: (s) => els[s] || null };
}
const autofarm = modeEntries.find((e) => e.mode === 'autofarm');
const gachafree = modeEntries.find((e) => e.mode === 'gachafree');
const stopE = modeEntries.find((e) => e.mode === 'stop');

// ca: chưa có tool
check('VM: chưa có tool → notool', runBridge(autofarm, undefined, mkDoc({})) === 'notool');
// ca: đang khóa (ô mã khóa chưa disable) → locked, không bấm nút
{
  let clicked = false;
  const doc = mkDoc({
    '#ttpx-panel': {},
    '#ttpx-key-input': { disabled: false },
    '#ttpx-autofarm': { click: () => { clicked = true; } },
  });
  const r = runBridge(autofarm, { buildPanel: () => {} }, doc);
  check('VM: đang khóa → locked, không bấm nút', r === 'locked' && !clicked);
}
// ca: đã mở khóa (ô mã khóa disabled) → bấm nút bảng, không gọi api
{
  let clicked = false, apiCalled = false;
  const doc = mkDoc({
    '#ttpx-panel': {},
    '#ttpx-key-input': { disabled: true },
    '#ttpx-autofarm': { click: () => { clicked = true; } },
  });
  const r = runBridge(autofarm, { buildPanel: () => {}, startAutoFarm: () => { apiCalled = true; } }, doc);
  check('VM: đã mở khóa → ok-btn (bấm nút, không api)', r === 'ok-btn' && clicked && !apiCalled);
}
// ca: bảng chưa dựng → buildPanel rồi bấm
{
  let built = false, clicked = false;
  const els = { '#ttpx-key-input': { disabled: true } };
  const doc = { querySelector: (s) => els[s] || null };
  const fakeTool = { buildPanel: () => { built = true; els['#ttpx-panel'] = {}; els['#ttpx-autofarm'] = { click: () => { clicked = true; } }; } };
  const r = runBridge(autofarm, fakeTool, doc);
  check('VM: bảng chưa dựng → buildPanel + bấm nút', r === 'ok-btn' && built && clicked);
}
// ca: gachafree → api + htSet khung tạm
{
  let apiCalled = false; const htSets = [];
  const doc = mkDoc({ '#ttpx-panel': {}, '#ttpx-key-input': { disabled: true } });
  const fakeTool = {
    buildPanel: () => {},
    startGachaFree: () => { apiCalled = true; },
    htGet: () => ({ on: false, from: '00:00', to: '23:59' }),
    htSet: (m, c) => { htSets.push([m, c]); },
    state: () => ({ running: false, mode: '' }),
  };
  const r = runBridge(gachafree, fakeTool, doc);
  check('VM: gachafree → ok-api + htSet mở khung tạm', r === 'ok-api' && apiCalled && htSets.length === 1 && htSets[0][1].on === true);
}
// ca: stop khi đang khóa vẫn bấm được nút Dừng
{
  let clicked = false;
  const doc = mkDoc({ '#ttpx-key-input': { disabled: false }, '#ttpx-stop': { click: () => { clicked = true; } } });
  const r = runBridge(stopE, { buildPanel: () => {}, stop: () => {} }, doc);
  check('VM: stop bỏ qua kiểm khóa → ok-btn', r === 'ok-btn' && clicked);
}

// ---------- 5) Phiên bản ----------
check('app version 1.17.0', pkg.version === '1.17.0');
check('artifact v17', pkg.build.artifactName === 'TuTienPixel-MultiView-2026-12-02-v17.exe' && pkg.build.portable.artifactName === 'TuTienPixel-MultiView-2026-12-02-v17.exe');

console.log('test-v16-bridge: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
