// Test PC v15: phím nổi thiếu/khó thấy Vận Tiêu (Bui báo 17:02 ngày 2026-12-02).
// Kiểm: Vận Tiêu ở vị trí thứ 3 (sau Lịch trình, Auto Farm) trong TOOL_MODES
// (main.js) và TASKS (bubble.html), đủ 29 mục, nhãn đúng "Vận Tiêu", nút
// #ttpx-vt có thật trong tool 2.0.90; layout menu tròn toolfloat.html 3 vòng,
// cỡ nút tự co, phân bổ nút tỉ lệ chu vi — chạy thật hàm computeRadialLayout
// trích từ toolfloat.html và kiểm hình học: mọi cặp tâm nút cách nhau >= cỡ
// nút (không chồng), nút nằm trong cửa sổ 620x620, vòng chọn ô ít nút thì
// 1 vòng; cơ chế phạm vi Tất cả/Từng ô + vòng chọn ô giữ nguyên; phiên bản
// app 1.15.0 / artifact v15; tool nhúng 2.0.90.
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
const tf = read('toolfloat.html');
const bubble = read('bubble.html');

// 1) TOOL_MODES: đủ 29, Vận Tiêu vị trí 3
const modesBlock = main.slice(main.indexOf('const TOOL_MODES'), main.indexOf('const TOOL_MODE_BY_ID'));
const modeEntries = [...modesBlock.matchAll(/mode: '([a-z]+)', label: '([^']+)', api: '([A-Za-z]*)', btn: '([^']*)'/g)]
  .map((m) => ({ mode: m[1], label: m[2], api: m[3], btn: m[4] }));
check('TOOL_MODES có đúng 29 mục', modeEntries.length === 29);
check('TOOL_MODES[0] = schedule/Lịch trình', modeEntries[0].mode === 'schedule' && modeEntries[0].label === 'Lịch trình');
check('TOOL_MODES[1] = autofarm/Auto Farm', modeEntries[1].mode === 'autofarm' && modeEntries[1].label === 'Auto Farm');
check('TOOL_MODES[2] = vantieu (vị trí thứ 3)', modeEntries[2].mode === 'vantieu');
check('Vận Tiêu nhãn đúng "Vận Tiêu"', modeEntries[2].label === 'Vận Tiêu');
check('Vận Tiêu nút #ttpx-vt', modeEntries[2].btn === '#ttpx-vt');
check('vantieu chỉ xuất hiện 1 lần trong TOOL_MODES', modeEntries.filter((e) => e.mode === 'vantieu').length === 1);
check('không trùng mode nào trong TOOL_MODES', new Set(modeEntries.map((e) => e.mode)).size === 29);
check('mục cuối vẫn là stop/Dừng', modeEntries[28].mode === 'stop' && modeEntries[28].label === 'Dừng');

// 2) Nút/mode Vận Tiêu có thật trong tool 2.0.90
check('tool nhúng @version 2.0.90', /@version\s+2\.0\.90/.test(tool));
check('tool có nút id ttpx-vt', tool.includes('id="ttpx-vt"'));
check('tool nút ttpx-vt gắn data-mode vantieu', tool.includes('id="ttpx-vt" data-mode="vantieu"'));
check("tool có startTool('vantieu') hoặc mode vantieu thật",
  tool.includes("startTool('vantieu'") || tool.includes("mode === 'vantieu'") || tool.includes("vantieu: 'Vận Tiêu'"));

// 3) Bubble TASKS: đủ 29, Vận Tiêu vị trí 3
const tasksBlock = bubble.slice(bubble.indexOf('var TASKS'), bubble.indexOf('var scopeAll'));
const taskEntries = [...tasksBlock.matchAll(/\['([a-z]+)', '([^']+)'\]/g)].map((m) => ({ mode: m[1], label: m[2] }));
check('bubble TASKS có đúng 29 mục', taskEntries.length === 29);
check('bubble TASKS[0..1] = Lịch trình, Auto Farm',
  taskEntries[0].mode === 'schedule' && taskEntries[1].mode === 'autofarm');
check('bubble TASKS[2] = vantieu/Vận Tiêu (vị trí thứ 3)',
  taskEntries[2].mode === 'vantieu' && taskEntries[2].label === 'Vận Tiêu');
check('bubble vantieu chỉ 1 lần', taskEntries.filter((e) => e.mode === 'vantieu').length === 1);
check('bubble đủ cùng tập mode với TOOL_MODES',
  modeEntries.every((e) => taskEntries.some((t) => t.mode === e.mode)));

// 4) Layout menu tròn: chạy thật computeRadialLayout trích từ toolfloat.html
const begin = tf.indexOf('// ==RADIAL-LAYOUT-BEGIN==');
const end = tf.indexOf('// ==RADIAL-LAYOUT-END==');
check('toolfloat có khối RADIAL-LAYOUT', begin >= 0 && end > begin);
const layoutCode = tf.slice(begin, end);
const computeRadialLayout = new Function(layoutCode + '; return computeRadialLayout;')();

function minPairDist(positions) {
  let m = Infinity;
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const dx = positions[i].x - positions[j].x;
      const dy = positions[i].y - positions[j].y;
      m = Math.min(m, Math.hypot(dx, dy));
    }
  }
  return m;
}
function inBounds(lay, w, h) {
  return lay.positions.every((p) =>
    p.x - lay.size / 2 >= 0 && p.x + lay.size / 2 <= w &&
    p.y - lay.size / 2 >= 0 && p.y + lay.size / 2 <= h);
}

// 4a) Menu chính 29 nút trong cửa sổ 620x620
const lay29 = computeRadialLayout(29, 620, 620);
check('29 nút: đúng 3 vòng', lay29.rings.length === 3);
check('29 nút: tổng nút 3 vòng = 29', lay29.rings.reduce((a, r) => a + r.count, 0) === 29);
check('29 nút: positions đủ 29', lay29.positions.length === 29);
check('29 nút: phân bổ tỉ lệ chu vi (ngoài > giữa > trong)',
  lay29.rings[2].count > lay29.rings[1].count && lay29.rings[1].count > lay29.rings[0].count);
check('29 nút: cỡ nút >= 50px (thấy rõ, bấm được)', lay29.size >= 50);
check('29 nút: mọi cặp tâm cách nhau >= cỡ nút (không chồng)', minPairDist(lay29.positions) >= lay29.size);
check('29 nút: nút không đè nút giữa (tâm cách >= 32 + cỡ/2)',
  lay29.positions.every((p) => Math.hypot(p.x - lay29.cx, p.y - lay29.cy) >= 32 + lay29.size / 2));
check('29 nút: mọi nút nằm trong cửa sổ 620x620', inBounds(lay29, 620, 620));
check('29 nút: Vận Tiêu (thứ 3) ở vòng trong', lay29.positions[2].ring === 0);
// So với bản cũ: vòng trong cũ 15 nút r=154 -> khoảng cách tâm ~64px sát cỡ 62
const oldChord = 2 * (266 * 0.58) * Math.sin(Math.PI / 15);
check('29 nút: khoảng cách tâm tối thiểu mới > bản cũ (~64px)', minPairDist(lay29.positions) > oldChord);

// 4b) Vòng chọn ô: ít nút thì 1 vòng (Tất cả + N ô)
for (const n of [5, 6, 7]) {
  const lay = computeRadialLayout(n, 620, 620);
  check('chọn ô ' + n + ' nút: 1 vòng', lay.rings.length === 1);
  check('chọn ô ' + n + ' nút: không chồng', minPairDist(lay.positions) >= lay.size);
  check('chọn ô ' + n + ' nút: trong cửa sổ', inBounds(lay, 620, 620));
}

// 4c) Quét mọi số nút 1..29: không chồng ở 620x620
let sweepOk = true, sweepBad = '';
for (let n = 1; n <= 29; n++) {
  const lay = computeRadialLayout(n, 620, 620);
  if (lay.positions.length !== n) { sweepOk = false; sweepBad = 'n=' + n + ' thiếu vị trí'; break; }
  if (n > 1 && minPairDist(lay.positions) < lay.size - 0.01) { sweepOk = false; sweepBad = 'n=' + n + ' chồng'; break; }
  if (!inBounds(lay, 620, 620)) { sweepOk = false; sweepBad = 'n=' + n + ' tràn cửa sổ'; break; }
}
check('quét 1..29 nút: không chồng, không tràn' + (sweepBad ? ' (' + sweepBad + ')' : ''), sweepOk);

// 4d) Cửa sổ nhỏ hơn: cỡ nút tự co, vẫn không chồng
const laySmall = computeRadialLayout(29, 420, 420);
check('cửa sổ 420: cỡ nút tự co nhỏ hơn 62', laySmall.size < 62);
check('cửa sổ 420: 29 nút vẫn không chồng', minPairDist(laySmall.positions) >= laySmall.size - 0.01);

// 5) Cơ chế giữ nguyên: phạm vi Tất cả/Từng ô + vòng chọn ô + áp mode
check('toolfloat giữ nút phạm vi Tất cả các ô / Từng ô', tf.includes('Tất cả các ô') && tf.includes('Từng ô'));
check('toolfloat giữ vòng chọn ô (pickingSlotForMode)', tf.includes('pickingSlotForMode'));
check('toolfloat giữ applyMode qua cầu native', tf.includes('F.applyMode(mode, index, all)'));
check('toolfloat giữ kéo nút Tool + mở menu', tf.includes('float-btn') && tf.includes('openMenu'));
check('main.js giữ IPC toolfloat-apply', main.includes("ipcMain.on('toolfloat-apply'"));
check('main.js cửa sổ menu 620x620', main.includes('TF_MENU_W = 620') && main.includes('TF_MENU_H = 620'));

// 6) Phiên bản + đóng gói + cú pháp
check('app version 1.15.0', pkg.version === '1.15.0');
check('artifact v15', pkg.build.artifactName === 'TuTienPixel-MultiView-2026-12-02-v15.exe');
check('artifact portable v15', pkg.build.portable.artifactName === 'TuTienPixel-MultiView-2026-12-02-v15.exe');
check('package files có toolfloat.html + bubble.html + main.js',
  ['toolfloat.html', 'bubble.html', 'main.js', 'tool.user.js'].every((f) => pkg.build.files.includes(f)));
new Function(main);
check('main.js hợp lệ cú pháp (node --check tương đương)', true);
new Function(tf.match(/<script>([\s\S]*?)<\/script>/)[1]);
check('toolfloat.html script hợp lệ cú pháp', true);
new Function(bubble.match(/<script>([\s\S]*?)<\/script>/)[1]);
check('bubble.html script hợp lệ cú pháp', true);

console.log('PC v15 toolfloat: ' + pass + ' PASS, ' + fail + ' FAIL');
console.log('layout 29 nút @620: size=' + lay29.size + ' rings=' +
  lay29.rings.map((r) => r.count + '@r' + Math.round(r.radius)).join(', ') +
  ' minDist=' + Math.round(minPairDist(lay29.positions) * 10) / 10);
process.exit(fail ? 1 : 0);
