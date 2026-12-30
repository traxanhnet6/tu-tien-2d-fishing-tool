// Test PC v17: trạng thái khóa thật từ tool (Bui báo 18:08 ngày
// 2026-12-02: nhấn lệnh tổng Auto Farm thì mã khóa đang mở lại bị khóa
// lại). Cơ chế gốc phía tool: keyTryAutoUnlock thoát sớm không đồng bộ
// DOM → bảng dựng sau lúc boot tự mở khóa hiện "Đang khóa" cứng → app
// đọc DOM kết luận locked oan → áp mã (ghi đè mất verified) + bấm Mở
// khóa → ttpxKeyUnlock tải lỗi/mã cũ là khóa luôn phiên đang mở.
// Sửa phía app v17: (1) cầu lệnh + áp mã đọc state().keyUnlocked (tool
// ≥2.1.0) thay vì đoán qua DOM; (2) ghi ttpx_key_v1 giữ nguyên bản ghi
// cũ cùng mã/cùng ngày (không làm mất cờ verified).
// Kiểm: khẳng định mã nguồn + chạy thật KEY_APPLY_JS/cầu trong VM giả
// lập tool có state().keyUnlocked.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const main = read('main.js');
const pkg = JSON.parse(read('package.json'));
const tool = read('tool.user.js');

// --- Phiên bản ---
check('app version 1.17.0', pkg.version === '1.17.0');
check('artifact v17', JSON.stringify(pkg.build).includes('TuTienPixel-MultiView-2026-12-02-v17.exe'));
check('tool nhúng 2.1.0', tool.includes('@version      2.1.0'));
check('tool có keyState/keyUnlocked trong state()', tool.includes('keyUnlocked: keyUnlocked') && tool.includes('keyState: function'));

// --- Cầu lệnh đọc trạng thái khóa thật ---
check('cầu: đọc state().keyUnlocked trước khi kết luận locked', main.includes("ks && typeof ks.keyUnlocked === 'boolean'"));
check('cầu: lùi về DOM khi tool cũ không có trường keyUnlocked', main.includes('else if (inp && !inp.disabled) return \'locked\';'));

// --- Áp mã: API trước DOM + giữ bản ghi cũ ---
check('áp mã: state().keyUnlocked === true → already trước khi ghi', main.includes('if (apiSt && apiSt.keyUnlocked === true) return \'already\';'));
check('áp mã: giữ bản ghi cũ cùng mã/cùng ngày (không mất verified)', main.includes("String(old.key || '').trim().toUpperCase() === code && old.day === day"));

// --- Chạy thật KEY_APPLY_JS trong VM ---
function extractKeyApplyJs() {
  const i = main.indexOf('const KEY_APPLY_JS = (code) => `');
  if (i < 0) return null;
  const j = main.indexOf('`;', i);
  return main.slice(i, j + 2);
}
const keyApplySrc = extractKeyApplyJs();
check('trích được KEY_APPLY_JS', !!keyApplySrc);

function runKeyApply({ unlocked, domDisabled, stored }) {
  const store = {};
  if (stored) store['ttpx_key_v1'] = JSON.stringify(stored);
  let clicked = false;
  const inp = { value: '', disabled: domDisabled, dispatchEvent: () => {} };
  const btn = { click: () => { clicked = true; } };
  const sandbox = {
    window: {
      __ttpxTool: {
        buildPanel: () => {},
        state: () => ({ running: false, mode: '', keyUnlocked: unlocked }),
      },
    },
    document: {
      querySelector: (s) => (s === '#ttpx-panel' ? {} : s === '#ttpx-key-input' ? inp : s === '#ttpx-key-unlock' ? btn : null),
    },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
    },
    Event: class { constructor(type) { this.type = type; } },
    JSON, Date, String,
  };
  sandbox.window.window = sandbox.window;
  const fn = vm.runInNewContext(keyApplySrc + '\nKEY_APPLY_JS;', sandbox);
  const js = fn('MAU123');
  const res = vm.runInNewContext(js, sandbox);
  return { res, clicked, store };
}

const vnDay = (() => { const vn = new Date(Date.now() + 7 * 3600 * 1000); return Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), 0, 0, 0) - 7 * 3600 * 1000; })();

// Ca tái hiện lỗi Bui: tool ĐÃ mở khóa nhưng DOM nói dối (ô nhập bật)
const c1 = runKeyApply({ unlocked: true, domDisabled: false, stored: { key: 'MAU123', day: vnDay, verified: true } });
check('ca lỗi 18:08: tool đã mở khóa + DOM nói dối → already, không bấm mở khóa lại', c1.res === 'already' && c1.clicked === false);
check('ca lỗi 18:08: bản ghi verified được giữ nguyên', JSON.parse(c1.store['ttpx_key_v1']).verified === true);

// Tool đang khóa thật + bản ghi cũ cùng mã/cùng ngày có verified → không ghi đè, vẫn bấm mở khóa
const c2 = runKeyApply({ unlocked: false, domDisabled: false, stored: { key: 'MAU123', day: vnDay, verified: true } });
check('đang khóa + bản ghi cũ cùng mã/ngày: giữ verified, bấm mở khóa', c2.res === 'clicked' && c2.clicked === true && JSON.parse(c2.store['ttpx_key_v1']).verified === true);

// Tool đang khóa + chưa có bản ghi → ghi mới + bấm
const c3 = runKeyApply({ unlocked: false, domDisabled: false, stored: null });
check('đang khóa + chưa có bản ghi: ghi mã + bấm mở khóa', c3.res === 'clicked' && JSON.parse(c3.store['ttpx_key_v1']).key === 'MAU123');

// Tool đang khóa + bản ghi mã khác → ghi đè mã app + bấm
const c4 = runKeyApply({ unlocked: false, domDisabled: false, stored: { key: 'XYZ999', day: vnDay, verified: true } });
check('đang khóa + bản ghi mã khác: ghi đè mã app + bấm mở khóa', c4.res === 'clicked' && JSON.parse(c4.store['ttpx_key_v1']).key === 'MAU123');

console.log(`\ntest-v17-keystate: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
