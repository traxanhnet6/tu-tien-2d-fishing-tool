// Test tĩnh IPA v26 (Bui lệnh 06:40 ngày 2026-12-04: thêm hỗ trợ chạy
// 1 màn hình / 1 ô). Kiểm: segmented control có "1 ô", counts có 1,
// layoutCells 1 ô = 1 cột (toàn màn), đổi số ô lưu bền + dựng lại ô,
// các mốc cũ 2/3/4/6 giữ nguyên, version 3.5 (26), workflow tag ios-v26-*.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const vc = read('TuTienPixel/ViewController.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');

// ---------- 1) Chọn số ô có 1 ----------
check('ViewController: segmented control có "1 ô" đầu danh sách',
  vc.includes('UISegmentedControl(items: ["1 ô", "2 ô", "3 ô", "4 ô", "6 ô"])'));
check('ViewController: counts = [1, 2, 3, 4, 6]',
  vc.includes('private let counts = [1, 2, 3, 4, 6]'));
check('ViewController: không còn counts = [2, 3, 4, 6] cũ',
  !vc.includes('private let counts = [2, 3, 4, 6]'));
check('ViewController: cellCount ngoài counts thì về 4 (1 hợp lệ nên giữ)',
  vc.includes('if !counts.contains(cellCount) { cellCount = 4 }'));

// ---------- 2) Lưới 1 ô = 1 cột (toàn màn) ----------
check('layoutCells: case 1 -> cols = 1',
  /switch cellCount \{\s*\n\s*case 1: cols = 1/.test(vc));
check('layoutCells: các mốc cũ giữ nguyên (2/3/4/6 cột)',
  vc.includes('case 2: cols = landscape ? 2 : 1') &&
  vc.includes('case 3: cols = landscape ? 3 : 1') &&
  vc.includes('case 4: cols = 2') &&
  vc.includes('case 6: cols = landscape ? 3 : 2'));
check('layoutCells: rows tính từ cellCount/cols (1 ô = 1 hàng)',
  vc.includes('let rows = Int(ceil(Double(cellCount) / Double(cols)))'));
check('countControl nới bề rộng 260 cho 5 mục',
  vc.includes('width: min(260, w - 16)'));

// ---------- 3) Đổi số ô lưu bền + dựng lại ô ----------
check('countChanged: lấy counts[selectedSegmentIndex] + lưu ttpx.cellCount + rebuildCells',
  /cellCount = counts\[countControl\.selectedSegmentIndex\][\s\S]{0,160}set\(cellCount, forKey: "ttpx\.cellCount"\)[\s\S]{0,80}rebuildCells\(\)/.test(vc));
check('rebuildCells: dựng (0..<cellCount) ô — 1 ô là 1 ô',
  vc.includes('cells = (0..<cellCount).map'));
check('rebuildCells: selectedIndex kẹp trong cellCount',
  vc.includes('if selectedIndex >= cellCount { selectedIndex = 0 }'));

// ---------- 4) Phiên bản + workflow ----------
check('pbxproj: CURRENT_PROJECT_VERSION 26 (cả 2 cấu hình)',
  (pbx.match(/CURRENT_PROJECT_VERSION = 26;/g) || []).length === 2);
check('pbxproj: MARKETING_VERSION 3.5 (cả 2 cấu hình)',
  (pbx.match(/MARKETING_VERSION = 3\.5;/g) || []).length === 2);
check('pbxproj: không còn version 25/3.4',
  !pbx.includes('CURRENT_PROJECT_VERSION = 25;') && !pbx.includes('MARKETING_VERSION = 3.4;'));
check('workflow: tag release ios-v26-*',
  wf.includes('tag_name: ios-v26-${{ github.run_number }}'));
check('workflow: không còn tag ios-v25',
  !wf.includes('ios-v25-'));

console.log(`\nIPA v26 (1 ô): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
