// Test tĩnh PC v20: thêm 2 nút "Phong Địa khu đông" + "Farm Thảo Dược"
// (Bui lệnh 21:57 ngày 2026-12-08). Kiểm TOOL_MODES/LEGACY_FN_TO_MODE/
// MODE_LABELS/HENGIO_MODES trong main.js + danh sách riêng bubble.html,
// hengio.html, party.html (toolfloat.html nhận modes từ main.js qua query,
// toolbar.html không có danh sách chế độ) + phiên bản 1.20.0 / artifact v20.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const main = read('main.js');
const pkg = JSON.parse(read('package.json'));

// 1) TOOL_MODES: 2 mục đúng mode/label/api/btn, ngay sau Auto Farm
const modesBlock = main.slice(main.indexOf('const TOOL_MODES'), main.indexOf('const TOOL_MODE_BY_ID'));
const entries = [...modesBlock.matchAll(/mode: '([a-z]+)', label: '([^']+)', api: '([A-Za-z]*)', btn: '([^']*)'/g)]
  .map((m) => ({ mode: m[1], label: m[2], api: m[3], btn: m[4] }));
check('TOOL_MODES có 31 mục (29 cũ + 2 mới)', entries.length === 31);
const idxAuto = entries.findIndex((e) => e.mode === 'autofarm');
const pd = entries[idxAuto + 1] || {};
const td = entries[idxAuto + 2] || {};
check('phongdia ngay sau Auto Farm, đúng label/api/btn',
  pd.mode === 'phongdia' && pd.label === 'Phong Địa khu đông' &&
  pd.api === 'startPhongDiaCrowded' && pd.btn === '#ttpx-phongdia');
check('thaoduoc kế tiếp, đúng label/api/btn',
  td.mode === 'thaoduoc' && td.label === 'Farm Thảo Dược' &&
  td.api === 'startThaoDuocFarm' && td.btn === '#ttpx-thaoduoc');
check('không trùng mode', new Set(entries.map((e) => e.mode)).size === entries.length);

// 2) LEGACY_FN_TO_MODE + MODE_LABELS + HENGIO_MODES khớp
check('LEGACY startPhongDiaCrowded→phongdia', main.includes("startPhongDiaCrowded: 'phongdia'"));
check('LEGACY startThaoDuocFarm→thaoduoc', main.includes("startThaoDuocFarm: 'thaoduoc'"));
check('MODE_LABELS phongdia', main.includes("phongdia: 'Phong Địa khu đông'"));
check('MODE_LABELS thaoduoc', main.includes("thaoduoc: 'Farm Thảo Dược'"));
const hengioBlock = main.slice(main.indexOf('const HENGIO_MODES'), main.indexOf('const HENGIO_ALWAYS_MODES'));
check('HENGIO_MODES có phongdia', hengioBlock.includes("{ id: 'phongdia', label: 'Phong Địa khu đông' }"));
check('HENGIO_MODES có thaoduoc', hengioBlock.includes("{ id: 'thaoduoc', label: 'Farm Thảo Dược' }"));

// 3) Danh sách riêng ở các trang phụ khớp; toolfloat nhận modes từ main.js
const bubble = read('bubble.html');
check('bubble TASKS có 2 nút sau Auto Farm',
  bubble.includes("['autofarm', 'Auto Farm'], ['phongdia', 'Phong Địa khu đông'], ['thaoduoc', 'Farm Thảo Dược']"));
for (const f of ['hengio.html', 'party.html']) {
  const t = read(f);
  check(f + ' fallback hẹn giờ có phongdia+thaoduoc',
    t.includes("{ id: 'phongdia', label: 'Phong Địa khu đông' }") &&
    t.includes("{ id: 'thaoduoc', label: 'Farm Thảo Dược' }"));
}
check('toolfloat nhận modes qua query (không danh sách riêng)',
  read('toolfloat.html').includes("q.get('modes')") &&
  main.includes('modes: JSON.stringify(TOOL_MODES.map'));

// 4) Cầu bấm nút bảng + kiểm khóa giữ nguyên (lệnh cứng qua nút bảng)
check('toolModeBridgeJs còn nguyên', main.includes('function toolModeBridgeJs'));

// 5) Phiên bản + artifact v20 (PC + Linux)
check('package version 1.20.0', pkg.version === '1.20.0');
check('artifact exe v20', pkg.build.artifactName === 'TuTienPixel-MultiView-2026-12-08-v20.exe' &&
  pkg.build.portable.artifactName === 'TuTienPixel-MultiView-2026-12-08-v20.exe');
check('artifact AppImage v20', pkg.build.linux.artifactName === 'TuTienPixel-MultiView-2026-12-08-v20-linux.AppImage');

console.log(`test-v20-farmbuttons: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
