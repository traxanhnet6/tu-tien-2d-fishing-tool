// Test tĩnh PC v13: giao diện thanh trên như IPA (Bui lệnh 15:03 ngày
// 2026-12-02) + nút Hẹn giờ (bổ sung 15:04) + tool nhúng 2.0.90.
// Kiểm: tool nhúng = 2.0.90; toolbar có đủ nút IPA (Thu nhỏ/PiP/Cập nhật
// tool/Tải lại/Proxy/Mã khóa · Chụp ô/Đóng băng/Xoay/Đăng nhập/Tên ô/Giữ
// nền · Sáng màn/Vị trí/Tổ đội rùa/Cài đặt tổ đội/Hẹn giờ) + các nút không
// áp dụng ở trạng thái disabled; IPC mới có mặt (key-apply/key-status-read/
// key-saved/screenshot-selected/rename-selected/reload-all/toolbar-status-
// get/open-hengio-window/hengio-get/hengio-save/hengio-apply); mã khóa dùng
// đúng cơ chế tool thật (#ttpx-key-input/#ttpx-key-unlock/#ttpx-key-status
// + buildPanel); cửa sổ Hẹn giờ riêng dùng cùng htSet/hengio như cửa sổ tổ
// đội; phiên bản app 1.12.0 / artifact v13; tệp mới nằm trong package files.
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
const hengio = read('hengio.html');
const hengioPre = read('hengio-preload.js');

// 1) Tool nhúng 2.0.90 + cơ chế mã khóa của tool thật
check('tool nhúng @version 2.0.90', /@version\s+2\.0\.90/.test(tool));
check('tool có #ttpx-key-input', tool.includes('ttpx-key-input'));
check('tool có #ttpx-key-unlock', tool.includes('ttpx-key-unlock'));
check('tool có #ttpx-key-status + Đã mở khóa', tool.includes('ttpx-key-status') && tool.includes('Đã mở khóa'));
check('tool có buildPanel', /buildPanel\s*\(/.test(tool) && tool.includes("buildPanel === 'function'"));
check('tool có htSet/htGet', /function htSet\(/.test(tool) && /htGet\(mode\)\s*\{/.test(tool));

// 2) main.js: IPC mới v13
for (const ch of ['key-apply', 'key-status-read', 'key-saved', 'screenshot-selected',
  'rename-selected', 'reload-all', 'toolbar-status-get']) {
  check('IPC ' + ch, main.includes("ipcMain.handle('" + ch + "'"));
}
check('IPC open-hengio-window', main.includes("ipcMain.on('open-hengio-window'"));
check('IPC hengio-get', main.includes("ipcMain.handle('hengio-get'"));
check('IPC hengio-save', main.includes("ipcMain.handle('hengio-save'"));
check('IPC hengio-apply', main.includes("ipcMain.handle('hengio-apply'"));
check('KEY_APPLY_JS điền #ttpx-key-input + bấm unlock',
  main.includes('#ttpx-key-input') && main.includes('#ttpx-key-unlock') && main.includes('buildPanel()'));
check('normalizeKeyCode 6 ký tự', main.includes('function normalizeKeyCode') && main.includes('.slice(0, 6)'));
check('mã khóa lưu bền config keyCode', main.includes('appCfg.keyCode = code'));
check('toolbarStatusText có Proxy: ô', main.includes('toolbarStatusText') && main.includes("' · Proxy: '"));
check('chụp ô dùng capturePage + thư mục Ảnh', main.includes('capturePage()') && main.includes("app.getPath('pictures')"));
check('tên ô ghi accounts[i].name', main.includes('appCfg.accounts[focusedViewIndex].name = name'));
check('TOOLBAR_H = 148', main.includes('const TOOLBAR_H = 148'));
check('cửa sổ Hẹn giờ dùng applyHengioToView', main.includes('results.push(await applyHengioToView(i))'));
check('hengioWindow đóng theo cửa sổ chính', main.includes('hengioWindow.close()'));
check('notifyToolbarStatus trong pollBubbleStatus', main.includes('notifyToolbarStatus();'));

// 3) toolbar.html: đủ nút IPA + nút không áp dụng disabled + Hẹn giờ
for (const label of ['Thu nhỏ', 'PiP: không áp dụng', 'Cập nhật tool', 'Tải lại', 'Proxy',
  'Mã khóa: Khóa', 'Chụp ô', 'Đóng băng: không áp dụng', 'Xoay: không áp dụng',
  'Đăng nhập: không áp dụng', 'Tên ô', 'Giữ nền: không áp dụng', 'Sáng màn: không áp dụng',
  'Vị trí: không áp dụng', 'Tổ đội rùa', 'Cài đặt tổ đội', 'Hẹn giờ', 'Bản mới', 'Lối tắt Desktop']) {
  check('toolbar có nút "' + label + '"', toolbar.includes('>' + label) || toolbar.includes('>' + label.replace(/: không áp dụng$/, '') + ': không áp dụng') || toolbar.includes(label));
}
const naCount = (toolbar.match(/class="na" disabled/g) || []).length;
check('7 nút không áp dụng disabled (PiP/Đóng băng/Xoay/Đăng nhập/Giữ nền/Sáng màn/Vị trí)', naCount === 7);
check('toolbar có dòng trạng thái', toolbar.includes('id="status-line"'));
check('toolbar có lớp nhập mã khóa', toolbar.includes('id="key-overlay"') && toolbar.includes('id="key-input"'));
check('toolbar có lớp nhập tên ô', toolbar.includes('id="rename-overlay"'));
check('toolbar giữ ttpxDesktop (cũ) + ttpxDesktop.keyApply', toolbar.includes('window.ttpxDesktop.keyApply') && toolbar.includes('window.ttpxDesktop.openHengio'));
check('toolbar giữ nút Bản mới + Lối tắt Desktop (PC cũ)', toolbar.includes('btn-app-update') && toolbar.includes('btn-shortcut'));
check('toolbar giữ phím nổi? (bubble collapse)', toolbar.includes('collapseToBubble'));

// 4) toolbar-preload: phơi đủ cầu nối v13, giữ tên cũ ttpxDesktop
check('preload phơi ttpxDesktop', toolbarPre.includes("exposeInMainWorld('ttpxDesktop'"));
for (const fn of ['openHengio', 'statusGet', 'onStatus', 'keyApply', 'keyStatusRead', 'keySaved', 'onKeyStatus', 'screenshot', 'rename', 'reloadAll']) {
  check('preload có ' + fn, toolbarPre.includes(fn + ':'));
}

// 5) Cửa sổ Hẹn giờ riêng: cùng dữ liệu htSet như cửa sổ tổ đội
check('hengio.html có mục hẹn giờ', hengio.includes('id="hengio"') && hengio.includes('Hẹn giờ theo từng chức năng'));
check('hengio.html có khung Luyện Khí/Trúc Cơ', hengio.includes("['lk', 'Luyện Khí:']") && hengio.includes("['tc', 'Trúc Cơ:']"));
check('hengio.html có 4 nhóm luôn bật', hengio.includes('Căn giờ Boss') && hengio.includes('Câu Côn Bằng') && hengio.includes('Vận Tiêu') && hengio.includes('Đại Hội'));
check('hengio.html dùng ttpxHengio.apply', hengio.includes('window.ttpxHengio.apply'));
check('hengio-preload phơi ttpxHengio', hengioPre.includes("exposeInMainWorld('ttpxHengio'") && hengioPre.includes("'hengio-apply'"));

// 6) Đóng gói: phiên bản + artifact + files
check('app version 1.12.0', pkg.version === '1.12.0');
check('artifact v13', pkg.build.artifactName.includes('-v13.exe'));
check('package files có hengio.html', pkg.build.files.includes('hengio.html'));
check('package files có hengio-preload.js', pkg.build.files.includes('hengio-preload.js'));

// 7) Cú pháp: main.js + preload + script trong html
new Function(toolbar.match(/<script>([\s\S]*?)<\/script>/)[1]);
check('toolbar.html script hợp lệ cú pháp', true);
new Function(hengio.match(/<script>([\s\S]*?)<\/script>/)[1]);
check('hengio.html script hợp lệ cú pháp', true);
new Function(main);
check('main.js hợp lệ cú pháp', true);

console.log('PC v13 IPA-UI: ' + pass + ' PASS, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
