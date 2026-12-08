// Test tĩnh IPA v28 (Bui lệnh 21:57 ngày 2026-12-08: thêm nút farm
// Phong Địa + Thảo Dược vào app IPA/APK/PC — phần IPA). Kiểm: 2 mục
// mới trong ToolModes.all (mode/api/btn/nhãn, đúng vị trí nhóm farm),
// danh sách hẹn giờ có 2 mode mới, version 3.7 (28), workflow tag
// ios-v28-*, giữ nguyên domain tutien2d.com của v27.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const menu = read('TuTienPixel/ToolModeRadialMenu.swift');
const party = read('TuTienPixel/PartySettingsViewController.swift');
const aw = read('TuTienPixel/AccountWebView.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');

// ---------- 1) Hai nút mới trong ToolModes.all ----------
check('nút Phong Địa: mode/api/btn/nhãn đủ',
  menu.includes('ToolModeItem(mode: "phongdia", api: "startPhongDiaCrowded", btn: "#ttpx-phongdia", short: "Phong Địa", full: "Phong Địa khu đông")'));
check('nút Thảo Dược: mode/api/btn/nhãn đủ',
  menu.includes('ToolModeItem(mode: "thaoduoc", api: "startThaoDuocFarm", btn: "#ttpx-thaoduoc", short: "Thảo Dược", full: "Farm Thảo Dược")'));
check('2 nút nằm ngay sau Farm, trước Dược Công (nhóm farm)',
  /short: "Farm"[\s\S]{0,200}mode: "phongdia"[\s\S]{0,200}mode: "thaoduoc"[\s\S]{0,200}mode: "dc"/.test(menu));
check('ToolModes.all đủ 32 mục',
  (menu.match(/ToolModeItem\(mode:/g) || []).length === 32);
check('không trùng mode phongdia/thaoduoc',
  (menu.match(/mode: "phongdia"/g) || []).length === 1 &&
  (menu.match(/mode: "thaoduoc"/g) || []).length === 1);
check('giữ nguyên các nút cũ quanh nhóm farm (Auto Farm/Vận Tiêu/Farm/Dừng)',
  menu.includes('api: "startAutoFarm"') && menu.includes('btn: "#ttpx-vt"') &&
  menu.includes('api: "startFarm"') && menu.includes('mode: "stop"'));

// ---------- 2) Cầu gửi lệnh dùng chung (không cần sửa) ----------
check('AccountWebView gửi lệnh theo item.api/item.btn/item.mode',
  aw.includes('let safeApi = item.api') &&
  aw.includes('item.btn') && aw.includes('let safeMode = item.mode'));

// ---------- 3) Hẹn giờ có 2 mode mới ----------
check('henGioModes có phongdia "Phong Địa khu đông"',
  party.includes('("phongdia", "Phong Địa khu đông")'));
check('henGioModes có thaoduoc "Farm Thảo Dược"',
  party.includes('("thaoduoc", "Farm Thảo Dược")'));
check('2 mode hẹn giờ nằm ngay sau Auto Farm',
  /\("autofarm", "Auto Farm"\),\s*\n\s*\("phongdia", "Phong Địa khu đông"\),\s*\n\s*\("thaoduoc", "Farm Thảo Dược"\)/.test(party));

// ---------- 4) Giữ nguyên v27 ----------
check('gameURL vẫn nạp thẳng tutien2d.com/?choi',
  aw.includes('static let gameURL = URL(string: "https://tutien2d.com/?choi")!'));

// ---------- 5) Phiên bản + workflow ----------
check('pbxproj: CURRENT_PROJECT_VERSION 28 (cả 2 cấu hình)',
  (pbx.match(/CURRENT_PROJECT_VERSION = 28;/g) || []).length === 2);
check('pbxproj: MARKETING_VERSION 3.7 (cả 2 cấu hình)',
  (pbx.match(/MARKETING_VERSION = 3\.7;/g) || []).length === 2);
check('pbxproj: không còn version 27/3.6',
  !pbx.includes('CURRENT_PROJECT_VERSION = 27;') && !pbx.includes('MARKETING_VERSION = 3.6;'));
check('workflow: tag release ios-v28-*',
  wf.includes('tag_name: ios-v28-${{ github.run_number }}'));
check('workflow: không còn tag ios-v27',
  !wf.includes('ios-v27-'));

console.log(`\nIPA v28 (nút Phong Địa + Thảo Dược): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
