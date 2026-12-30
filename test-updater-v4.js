// Kiểm thử tool-updater.js cho bản PC v4 (2026-11-29) — không cần Electron, không đăng nhập game.
// Ca 1: tải thật từ server tool — bản nhúng giả 2.0.17 → phải tải + kiểm chứng bản live hiện tại.
// Ca 2: @version trong tệp không khớp version.txt → báo error, không ghi tệp.
// Ca 3: lỗi mạng → lùi về bản nhúng, không ném lỗi.
// Ca 4: pickBestTool chọn đúng bản cao hơn.
// Ca 5: throttle 60s + tắt cập nhật.
const fs = require('fs');
const os = require('os');
const path = require('path');
const U = require('./tool-updater.js');

let pass = 0, fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra || ''); }
}

function fakeBundled(version) {
  return '// ==UserScript==\n// @version      ' + version + '\n// ==/UserScript==\nwindow.__ttpxTool = {};\n' + 'x'.repeat(11000);
}

(async () => {
  const liveVersion = (await U.httpGetText(U.TOOL_SERVER_BASE + '/version.txt?t=' + Date.now())).trim();
  console.log('Server tool live:', liveVersion);

  // Ca 1: tải thật (bản nhúng giả cũ hơn bản live)
  const dir1 = fs.mkdtempSync(path.join(os.tmpdir(), 'ttpx-updv4-'));
  const r1 = await U.checkAndUpdateTool({ userDataDir: dir1, bundledRaw: fakeBundled('2.0.17'), force: true, log: (m) => console.log('  ', m) });
  check('Ca1 tải thật: status updated', r1.status === 'updated', JSON.stringify(r1));
  check('Ca1 tải thật: version = bản live ' + liveVersion, r1.version === liveVersion, JSON.stringify(r1));
  const dl = path.join(dir1, U.DOWNLOADED_TOOL_NAME);
  check('Ca1 tải thật: tệp đã ghi + @version khớp', fs.existsSync(dl) && U.extractToolVersion(fs.readFileSync(dl, 'utf8')) === liveVersion);
  const best1 = U.pickBestTool({ bundledRaw: fakeBundled('2.0.17'), userDataDir: dir1 });
  check('Ca4 pickBestTool chọn bản đã tải', best1.source === 'downloaded' && best1.version === liveVersion, JSON.stringify({ s: best1.source, v: best1.version }));
  const best1b = U.pickBestTool({ bundledRaw: fakeBundled('99.0.0'), userDataDir: dir1 });
  check('Ca4 pickBestTool chọn bản nhúng khi nhúng mới hơn', best1b.source === 'bundled' && best1b.version === '99.0.0', JSON.stringify({ s: best1b.source, v: best1b.version }));

  // Ca 1b: đã mới nhất → latest, không tải lại
  const r1b = await U.checkAndUpdateTool({ userDataDir: dir1, bundledRaw: fakeBundled('2.0.17'), force: true, log: (m) => console.log('  ', m) });
  check('Ca1b đã mới nhất: status latest', r1b.status === 'latest' && r1b.version === liveVersion, JSON.stringify(r1b));

  // Ca 2: @version lệch
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ttpx-updv4-'));
  const fakeFetch2 = async (url) => url.includes('version.txt') ? '1.99.0' : fakeBundled('1.98.0');
  const r2 = await U.checkAndUpdateTool({ userDataDir: dir2, bundledRaw: fakeBundled('1.96.0'), force: true, fetchText: fakeFetch2, log: (m) => console.log('  ', m) });
  check('Ca2 @version lệch: status error', r2.status === 'error', JSON.stringify(r2));
  check('Ca2 @version lệch: không ghi tệp downloaded', !fs.existsSync(path.join(dir2, U.DOWNLOADED_TOOL_NAME)));

  // Ca 3: lỗi mạng
  const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'ttpx-updv4-'));
  const fakeFetch3 = async () => { throw new Error('mất mạng giả lập'); };
  const r3 = await U.checkAndUpdateTool({ userDataDir: dir3, bundledRaw: fakeBundled('1.96.0'), force: true, fetchText: fakeFetch3, log: (m) => console.log('  ', m) });
  check('Ca3 lỗi mạng: status error + giữ v1.96.0', r3.status === 'error' && r3.version === '1.96.0', JSON.stringify(r3));

  // Ca 5: tắt cập nhật + throttle
  const dir4 = fs.mkdtempSync(path.join(os.tmpdir(), 'ttpx-updv4-'));
  const fakeFetch4 = async () => '1.96.0';
  const r4 = await U.checkAndUpdateTool({ userDataDir: dir4, bundledRaw: fakeBundled('1.96.0'), force: true, fetchText: fakeFetch4 });
  check('Ca5 đã mới nhất (giả): status latest', r4.status === 'latest', JSON.stringify(r4));
  const r5 = await U.checkAndUpdateTool({ userDataDir: dir4, bundledRaw: fakeBundled('1.96.0'), enabled: false, fetchText: fakeFetch4 });
  check('Ca5 tắt cập nhật: status disabled', r5.status === 'disabled', JSON.stringify(r5));
  const r6 = await U.checkAndUpdateTool({ userDataDir: dir4, bundledRaw: fakeBundled('1.96.0'), fetchText: fakeFetch4 });
  check('Ca5 throttle 60s: status throttled', r6.status === 'throttled', JSON.stringify(r6));

  console.log('TỔNG:', pass, 'PASS /', fail, 'FAIL');
  process.exit(fail ? 1 : 0);
})();
