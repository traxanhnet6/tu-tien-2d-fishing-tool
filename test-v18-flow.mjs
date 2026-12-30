// Test tĩnh PC v18 (Bui lệnh 06:40 ngày 2026-12-04: thêm hỗ trợ chạy
// 1 màn hình). Kiểm: bộ chọn số khung hiển thị 1/2/3/4/6 trên toolbar,
// IPC visible-count-get/set lưu bền config visibleCount, layoutViews chỉ
// xếp số khung đang chọn (khung ẩn bounds 0 vẫn chạy nền), cols theo số
// khung (1 ô = 1 cột toàn màn), version 1.18.0/v18.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const main = read('main.js');
const preload = read('toolbar-preload.js');
const toolbar = read('toolbar.html');
const pkg = JSON.parse(read('package.json'));

// ---------- 1) IPC chọn số khung ----------
check("main: có ipcMain.handle('visible-count-get')",
  main.includes("ipcMain.handle('visible-count-get'"));
check("main: có ipcMain.handle('visible-count-set')",
  main.includes("ipcMain.handle('visible-count-set'"));
check('main: visible-count-get trả options lọc theo số khung',
  main.includes("options: [1, 2, 3, 4, 6].filter((n) => n <= views.length)"));
check('main: visible-count-set chỉ nhận 1/2/3/4/6 và không quá số khung',
  main.includes("if (![1, 2, 3, 4, 6].includes(n) || n > views.length)"));
check('main: visible-count-set lưu bền appCfg.visibleCount + saveConfig',
  main.includes('appCfg.visibleCount = n; saveConfig();'));
check('main: visible-count-set xếp lại lưới + báo trạng thái',
  /visibleCount = n;[\s\S]{0,260}layoutViews\(\);[\s\S]{0,60}notifyToolbarStatus\(\);/.test(main));
check('main: khung chọn vượt số hiển thị thì về khung 0',
  main.includes('if (focusedViewIndex >= n) focusedViewIndex = 0;'));

// ---------- 2) layoutViews theo số khung đang chọn ----------
check('main: layoutViews tính shown từ visibleCount',
  main.includes('const shown = visibleCount > 0 ? Math.min(visibleCount, views.length) : views.length;'));
check('main: khung ngoài số chọn đặt bounds 0 (ẩn, vẫn chạy nền)',
  main.includes('if (i >= shown) { v.setBounds({ x: 0, y: 0, width: 0, height: 0 }); return; }'));
check('main: colsForCount 1 ô = 1 cột, 2 = 2, 3 = 3, 6 = 3',
  main.includes('if (n === 1) return 1;') &&
  main.includes('if (n === 2) return 2;') &&
  main.includes('if (n === 3) return 3;') &&
  main.includes('if (n === 6) return 3;'));
check('main: createViews đọc cfg.visibleCount hợp lệ mới áp',
  main.includes('[1, 2, 3, 4, 6].includes(cfg.visibleCount) && cfg.visibleCount <= cfg.accounts.length'));
check('main: dòng trạng thái hiện shown/total khi ẩn bớt khung',
  main.includes("shown < accountCount ? shown + '/' + accountCount : accountCount"));

// ---------- 3) Cầu preload + giao diện toolbar ----------
check('preload: expose visibleCountGet/visibleCountSet',
  preload.includes("visibleCountGet: () => ipcRenderer.invoke('visible-count-get')") &&
  preload.includes("visibleCountSet: (count) => ipcRenderer.invoke('visible-count-set', { count })"));
check('toolbar: có vùng #countsel ở hàng 0',
  toolbar.includes('<div class="countsel" id="countsel"'));
check('toolbar: dựng nút chọn từ visibleCountGet + bấm gọi visibleCountSet',
  toolbar.includes('window.ttpxDesktop.visibleCountGet().then(renderCountSel)') &&
  toolbar.includes('window.ttpxDesktop.visibleCountSet(opt)'));
check('toolbar: nút đang chọn có class active',
  toolbar.includes("if (opt === state.visibleCount) b.className = 'active';"));
check('toolbar: không còn ghi chú cũ "không áp cho PC" về chọn số ô',
  !toolbar.includes('của IPA không áp cho PC'));

// ---------- 4) Phiên bản ----------
check('package.json: version 1.18.0', pkg.version === '1.18.0');
check('package.json: artifactName v18 (cả build + portable)',
  pkg.build.artifactName === 'TuTienPixel-MultiView-2026-12-04-v18.exe' &&
  pkg.build.portable.artifactName === 'TuTienPixel-MultiView-2026-12-04-v18.exe');

console.log(`\nPC v18 (1 màn hình): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
