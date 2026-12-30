// Test tĩnh PC v12: phím nổi Tool + menu tròn đủ chế độ tool 2.0.89.
// Kiểm: danh sách TOOL_MODES trong main.js khớp mode/nút/hàm api của tool
// 2.0.89 thật; tệp toolfloat tồn tại + nằm trong package.json files;
// tool nhúng = 2.0.89; phiên bản app 1.11.0 / artifact v12.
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

// 1) Tool nhúng 2.0.89
check('tool nhúng @version 2.0.89', /@version\s+2\.0\.89/.test(tool));

// 2) Mọi mode trong TOOL_MODES có nút bảng tool hoặc hàm api trong tool thật
const modesBlock = main.slice(main.indexOf('const TOOL_MODES'), main.indexOf('const TOOL_MODE_BY_ID'));
const modeEntries = [...modesBlock.matchAll(/mode: '([a-z]+)', label: '([^']+)', api: '([A-Za-z]*)', btn: '([^']*)'/g)]
  .map((m) => ({ mode: m[1], label: m[2], api: m[3], btn: m[4] }));
check('TOOL_MODES có 29 mục (28 chế độ + Dừng)', modeEntries.length === 29);
for (const e of modeEntries) {
  if (e.mode === 'stop') { check('stop có api stop', /stop: function/.test(tool)); continue; }
  const hasApi = e.api && new RegExp(e.api + ': function').test(tool);
  const hasBtn = e.btn && tool.includes("'" + e.btn + "'");
  check('mode ' + e.mode + ' có api hoặc nút trong tool', !!(hasApi || hasBtn));
  if (e.api) check('api ' + e.api + ' tồn tại trong tool', !!hasApi);
  if (e.btn) check('nút ' + e.btn + ' tồn tại trong tool', !!hasBtn);
  // mode id phải là mode tool thật (startTool('<mode>') hoặc modeLabel)
  check('mode id ' + e.mode + ' là mode thật của tool',
    tool.includes("startTool('" + e.mode + "'") || tool.includes(e.mode + ": '") || tool.includes("mode === '" + e.mode + "'"));
}

// 3) Cầu chạy chế độ + IPC phím nổi
check('runToolModeOnView có mặt', main.includes('function runToolModeOnView'));
check('runToolModeOnSlots có mặt', main.includes('function runToolModeOnSlots'));
check('IPC toolfloat-apply', main.includes("ipcMain.on('toolfloat-apply'"));
check('IPC toolfloat-move', main.includes("ipcMain.on('toolfloat-move'"));
check('IPC toolfloat-menu', main.includes("ipcMain.on('toolfloat-menu'"));
check('createToolFloatWindow được gọi', main.includes('createToolFloatWindow();'));
check('bubble-run-task nhận mode/all', main.includes('LEGACY_FN_TO_MODE[p.fn]') && main.includes('runToolModeOnSlots(modeId, null)'));

// 4) Tệp phím nổi + đóng gói
check('toolfloat.html tồn tại', fs.existsSync(path.join(root, 'toolfloat.html')));
check('toolfloat-preload.js tồn tại', fs.existsSync(path.join(root, 'toolfloat-preload.js')));
check('package files có toolfloat.html', pkg.build.files.includes('toolfloat.html'));
check('package files có toolfloat-preload.js', pkg.build.files.includes('toolfloat-preload.js'));
const tf = read('toolfloat.html');
check('toolfloat có nút Tool + menu tròn + phạm vi', tf.includes('float-btn') && tf.includes('Tất cả các ô') && tf.includes('Từng ô'));
const tfPre = read('toolfloat-preload.js');
check('toolfloat-preload phơi applyMode', tfPre.includes('applyMode'));

// 5) Bubble: đủ chế độ + phạm vi
const bubble = read('bubble.html');
check('bubble có phạm vi Tất cả acc', bubble.includes('scope-all') && bubble.includes('Tất cả acc'));
check('bubble có mode hacsat/tamlo/vantieu', bubble.includes("'hacsat'") && bubble.includes("'tamlo'") && bubble.includes("'vantieu'"));
const bPre = read('bubble-preload.js');
check('bubble-preload có runMode', bPre.includes('runMode'));

// 6) Phiên bản
check('package version 1.11.0', pkg.version === '1.11.0');
check('artifact v12', pkg.build.portable.artifactName === 'TuTienPixel-MultiView-2026-12-02-v12.exe');

console.log(`test-toolmodes-v12: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
