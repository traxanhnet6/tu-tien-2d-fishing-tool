// Test tĩnh IPA v30 (Bui lệnh 19:36 ngày 2026-12-13: sửa client IPA
// theo link game mới https://tutienpixel.online/?choi, nhúng tool v2.1.47).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };
const pool = read('TuTienPixel/ProxyPool.swift');
const aw = read('TuTienPixel/AccountWebView.swift');
const vc = read('TuTienPixel/ViewController.swift');
const menu = read('TuTienPixel/ToolModeRadialMenu.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');
const tool = read('TuTienPixel/tool-fallback.user.js');
const swiftAll = fs.readdirSync(path.join(root, 'TuTienPixel'))
  .filter((f) => f.endsWith('.swift'))
  .map((f) => read('TuTienPixel/' + f)).join('\n');

check('gameURL nạp thẳng tutienpixel.online/?choi',
  aw.includes('static let gameURL = URL(string: "https://tutienpixel.online/?choi")!'));
check('host kiểm proxy: tutienpixel.online + game.tutienpixel.online + ws.tutienpixel.online',
  pool.includes('static let gameHost = "tutienpixel.online"') &&
  pool.includes('static let gameWsHost = "game.tutienpixel.online"') &&
  pool.includes('static let gameWsHostVN = "ws.tutienpixel.online"'));
check('mã Swift sạch tutien2d', !swiftAll.includes('tutien2d'));
check('pbxproj + workflow sạch tutien2d', !pbx.includes('tutien2d') && !wf.includes('tutien2d'));
check('tool nhúng v2.1.47', tool.includes('// @version      2.1.47'));
check('proxy kiểm HTTPS thật giữ nguyên (URLSession + ProxyConfiguration)',
  pool.includes('ProxyStore.makeSession(config: cfg, password: c.pass)') &&
  pool.includes('"https://\\(gameHost)/?choi"'));
check('danh sách đen proxy lỗi 24 giờ giữ nguyên',
  pool.includes('static func markBad(') && pool.includes('24 * 3600'));
check('handleProxyLoadFailure giữ nguyên',
  vc.includes('private func handleProxyLoadFailure(slot: Int)'));
check('ToolModes.all đủ 32 mục, có Phong Địa + Thảo Dược',
  (menu.match(/ToolModeItem\(mode:/g) || []).length === 32 &&
  menu.includes('mode: "phongdia"') && menu.includes('mode: "thaoduoc"'));
check('pbxproj: CURRENT_PROJECT_VERSION 30 (cả 2 cấu hình)',
  (pbx.match(/CURRENT_PROJECT_VERSION = 30;/g) || []).length === 2);
check('pbxproj: MARKETING_VERSION 3.9 (cả 2 cấu hình)',
  (pbx.match(/MARKETING_VERSION = 3\.9;/g) || []).length === 2);
check('pbxproj: không còn version 29/3.8',
  !pbx.includes('CURRENT_PROJECT_VERSION = 29;') && !pbx.includes('MARKETING_VERSION = 3.8;'));
check('workflow: tag release ios-v30-*',
  wf.includes('tag_name: ios-v30-${{ github.run_number }}'));
check('workflow: không còn tag ios-v29', !wf.includes('ios-v29-'));
console.log(`\nIPA v30 (link game mới + tool v2.1.47): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
