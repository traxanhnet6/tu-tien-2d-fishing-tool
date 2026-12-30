// Test PC v14: mã khóa tầng app (Bui lệnh 15:11 ngày 2026-12-02).
// Kiểm: chuẩn hóa mã nghiêm ngặt (trim/viết hoa/đúng 6 ký tự chữ-số, thừa
// ký tự hoặc ký hiệu bị từ chối — không cắt ngắn thầm); ngày VN của
// ttpx_key_v1 khớp vnDayStartMs/keyDayKey của tool 2.0.90; JS áp mã ghi
// localStorage ttpx_key_v1 + điền/bấm mở khóa; poll phân loại đúng trạng
// thái nguyên văn của tool (mở/sai/không còn khớp/không tải được); tự áp
// lại mỗi lần tiêm tool; IPC lưu bền keyCode + summary cho thanh trên;
// toolbar có nút Lưu mã + nhãn chưa nhập/đã mở N khung/sai-hết hạn;
// phiên bản app 1.14.0 / artifact v14; tool nhúng 2.0.90.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const main = read('main.js');
const tool = read('tool.user.js');
const pkg = JSON.parse(read('package.json'));
const toolbar = read('toolbar.html');
const toolbarPre = read('toolbar-preload.js');

// Trích 1 hàm thuần từ main.js để chạy thử thật (không cần Electron).
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('không thấy hàm ' + name);
  const end = src.indexOf('\n}\n', start);
  if (end < 0) throw new Error('không thấy cuối hàm ' + name);
  const code = src.slice(start, end + 3);
  return new Function(code + '; return ' + name + ';')();
}
const normalizeKeyCode = extractFn(main, 'normalizeKeyCode');
const validateKeyCodeInput = extractFn(main, 'validateKeyCodeInput');
const vnDayStartMsNode = extractFn(main, 'vnDayStartMsNode');
const classifyKeyStatus = extractFn(main, 'classifyKeyStatus');

// 1) Chuẩn hóa + cổng đúng 6 ký tự
check('normalize: trim+hoa qua lọc ký tự lạ', normalizeKeyCode(' abc123 ') === 'ABC123');
check('normalize: bỏ ký hiệu', normalizeKeyCode('ab-c12!') === 'ABC12');
check('validate: ABC123 hợp lệ', validateKeyCodeInput('ABC123').ok === true);
check('validate: trim + viết hoa', validateKeyCodeInput(' abc123 ').code === 'ABC123' && validateKeyCodeInput(' abc123 ').ok);
check('validate: chữ thường hợp lệ', validateKeyCodeInput('abc123').ok === true);
check('validate: 5 ký tự bị từ chối', validateKeyCodeInput('ABC12').ok === false);
check('validate: 7 ký tự bị từ chối (không cắt ngắn thầm)', validateKeyCodeInput('ABC1234').ok === false);
check('validate: dấu cách giữa mã bị từ chối', validateKeyCodeInput('AB C12').ok === false);
check('validate: ký hiệu bị từ chối', validateKeyCodeInput('ABC-12').ok === false);
check('validate: rỗng/null bị từ chối', validateKeyCodeInput('').ok === false && validateKeyCodeInput(null).ok === false);

// 2) Ngày VN khớp tool: 00:00 VN = 17:00 UTC hôm trước
check('vnDay: 17:00 VN 02/12 → đầu ngày VN 02/12',
  vnDayStartMsNode(Date.UTC(2026, 11, 2, 10, 0, 0)) === Date.UTC(2026, 11, 1, 17, 0, 0));
check('vnDay: 23:59:59 VN 01/12 → đầu ngày VN 01/12',
  vnDayStartMsNode(Date.UTC(2026, 11, 1, 16, 59, 59)) === Date.UTC(2026, 10, 30, 17, 0, 0));
check('vnDay: đúng 00:00 VN 02/12 → chính nó',
  vnDayStartMsNode(Date.UTC(2026, 11, 1, 17, 0, 0)) === Date.UTC(2026, 11, 1, 17, 0, 0));
for (const t of [Date.UTC(2026, 0, 1, 0, 0, 0), Date.UTC(2026, 5, 15, 23, 30, 0), Date.UTC(2026, 11, 31, 16, 59, 0)]) {
  const d = vnDayStartMsNode(t);
  check('vnDay: đầu ngày chứa thời điểm ' + new Date(t).toISOString(), d <= t && t < d + 86400000 && ((d + 7 * 3600 * 1000) % 86400000) === 0);
}

// 3) Phân loại trạng thái nguyên văn của tool 2.0.90
check('classify: đã mở (nhập tay)', classifyKeyStatus('Đã mở khóa hôm nay') === 'unlocked');
check('classify: đã mở (mã đã nhớ)', classifyKeyStatus('Đã mở khóa hôm nay (mã đã nhớ)') === 'unlocked');
check('classify: mã sai', classifyKeyStatus('Mã sai — nhập đúng mã khóa 6 ký tự của hôm nay') === 'wrong');
check('classify: không còn khớp (hết hạn)', classifyKeyStatus('Mã đã nhớ không còn khớp mã ngày trên server — nhập mã mới của hôm nay') === 'expired');
check('classify: không tải được mã ngày', classifyKeyStatus('Không tải được mã ngày từ server (lỗi) — bấm Mở khóa để thử lại') === 'server-error');
check('classify: đang kiểm tra', classifyKeyStatus('Đang kiểm tra mã với server…') === 'checking');
check('classify: đang khóa', classifyKeyStatus('Đang khóa — nhập mã khóa 6 ký tự của hôm nay') === 'locked');
check('classify: trống = chưa có bảng', classifyKeyStatus('') === 'nopanel');

// 4) Cơ chế tool thật khớp giả định của app
check('tool @version 2.0.90', /@version\s+2\.0\.90/.test(tool));
check("tool KEY_STORE = 'ttpx_key_v1'", tool.includes("var KEY_STORE = 'ttpx_key_v1'"));
check('tool keyDayKey dùng vnDayStartMs', tool.includes('function keyDayKey(nowMs) { return vnDayStartMs(nowMs || Date.now(), 0); }'));
check('tool keySave ghi {key, day}', tool.includes('JSON.stringify({ key: keyNorm(k), day: keyDayKey(Date.now()) })'));
check('tool có keyVerifySaved + keyMatches + key.txt', tool.includes('function keyVerifySaved()') && tool.includes('function keyMatches(') && tool.includes("'key.txt?t='"));
check('tool có #ttpx-key-input/#ttpx-key-unlock/#ttpx-key-status',
  tool.includes('ttpx-key-input') && tool.includes('ttpx-key-unlock') && tool.includes('ttpx-key-status'));

// 5) main.js: JS áp mã 2 lớp + poll + tự áp lại khi tiêm + IPC
const keyApplyBlock = main.slice(main.indexOf('const KEY_APPLY_JS'), main.indexOf('const KEY_STATUS_JS'));
check('KEY_APPLY_JS ghi localStorage ttpx_key_v1', keyApplyBlock.includes("localStorage.setItem('ttpx_key_v1'"));
check('KEY_APPLY_JS ghi {key, day} ngày VN trong khung', keyApplyBlock.includes('JSON.stringify({ key: code, day: day })') && keyApplyBlock.includes('7 * 3600 * 1000'));
check('KEY_APPLY_JS dựng bảng + điền + bấm mở khóa',
  keyApplyBlock.includes('buildPanel()') && keyApplyBlock.includes('#ttpx-key-input') && keyApplyBlock.includes('#ttpx-key-unlock') && keyApplyBlock.includes('btn.click()'));
check('KEY_APPLY_JS ghi ttpx_key_v1 TRƯỚC buildPanel',
  keyApplyBlock.indexOf('ttpx_key_v1') < keyApplyBlock.indexOf('buildPanel()'));
check('có pollKeyStatus + trạng thái kết luận', main.includes('async function pollKeyStatus(') && main.includes('KEY_TERMINAL_STATES'));
check('applyKeyCodeToView poll sau khi áp', main.includes('const polled = await pollKeyStatus(view)'));
check('có applyKeyToView + hasSavedKeyCode + savedKeyCode',
  main.includes('async function applyKeyToView(index)') && main.includes('function hasSavedKeyCode()') && main.includes('function savedKeyCode()'));
const injectBlock = main.slice(main.indexOf('async function injectTool'), main.indexOf('// ---------- Tiết kiệm CPU'));
check('injectTool tự áp lại mã khóa như tổ đội/hẹn giờ',
  injectBlock.includes('hasSavedKeyCode()') && injectBlock.includes('applyKeyToView(index)')
  && injectBlock.includes('applyPartyToView(index)') && injectBlock.includes('applyHengioToView(index)'));
check('key-apply dùng cổng nghiêm ngặt + lưu bền keyCode',
  main.includes('validateKeyCodeInput(p && p.code)') && main.includes('appCfg.keyCode = code'));
check('key-apply trả summary + báo thanh trên', main.includes('notifyKeyStatus(summary)') && main.includes('summarizeKeyStates(states)'));
check('key-status-read trả states từng khung', main.includes("ipcMain.handle('key-status-read'") && main.includes('readKeyStates()'));
check('summary đủ trạng thái nocode/unlocked/partial/wrong',
  main.includes("'nocode'") && main.includes("'partial'") && main.includes("state = 'wrong'") && main.includes("state = 'unlocked'"));
check('IPC key-saved giữ nguyên', main.includes("ipcMain.handle('key-saved'"));

// 6) toolbar: nút Lưu mã + nhãn trạng thái + cổng nghiêm ngặt phía giao diện
check('toolbar có nút Lưu mã', toolbar.includes('id="key-apply-btn">Lưu mã<'));
check('toolbar có ô nhập mã maxlength 6', toolbar.includes('id="key-input" maxlength="6"'));
check('toolbar cổng đúng 6 ký tự nghiêm ngặt', toolbar.includes('/^[A-Z0-9]{6}$/.test(code)'));
check('toolbar nhãn Chưa nhập', toolbar.includes('Mã khóa: Chưa nhập'));
check('toolbar nhãn Sai/hết hạn', toolbar.includes('Mã khóa: Sai/hết hạn'));
check('toolbar nhãn Đã mở N khung', toolbar.includes('Mã khóa: Đã mở ('));
check('toolbar dùng summary từ main', toolbar.includes('r.summary'));
check('toolbar giữ nút Mã khóa ban đầu (v13)', toolbar.includes('>Mã khóa: Khóa</button>'));
check('preload có keyApply/keyStatusRead/keySaved/onKeyStatus',
  ['keyApply:', 'keyStatusRead:', 'keySaved:', 'onKeyStatus:'].every((s) => toolbarPre.includes(s)));

// 7) Đóng gói + cú pháp
check('app version 1.14.0', pkg.version === '1.14.0');
check('artifact portable v14', pkg.build.portable.artifactName === 'TuTienPixel-MultiView-2026-12-02-v14.exe');
check('artifact v14', pkg.build.artifactName === 'TuTienPixel-MultiView-2026-12-02-v14.exe');
check('package files có main.js/toolbar/tool', ['main.js', 'toolbar.html', 'toolbar-preload.js', 'tool.user.js'].every((f) => pkg.build.files.includes(f)));
new Function(main);
check('main.js hợp lệ cú pháp', true);
new Function(toolbar.match(/<script>([\s\S]*?)<\/script>/)[1]);
check('toolbar.html script hợp lệ cú pháp', true);
new Function(toolbarPre);
check('toolbar-preload.js hợp lệ cú pháp', true);

console.log('PC v14 keycode: ' + pass + ' PASS, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
