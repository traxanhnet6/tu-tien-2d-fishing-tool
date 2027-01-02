// Test tĩnh IPA v31 (Bui báo 19:24 ngày 2027-01-02: iPhone kẹt tool
// 2.1.82 không tự cập nhật). Nhúng tool v2.1.89 + cứng hoá tự cập nhật.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };
const tm = read('TuTienPixel/ToolManager.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');
const tool = read('TuTienPixel/tool-fallback.user.js');

check('tool nhúng v2.1.89', tool.includes('// @version      2.1.89'));
check('server raw GitHub tutienpixel-host', tm.includes('raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/'));
check('cache-buster version.txt + tool', (tm.match(/\?t=/g) || []).length >= 2);
check('watchdog lượt kiểm treo 90s', tm.includes('> 90') && tm.includes('checkStartedAt'));
check('thử lại sau 15s khi thất bại', tm.includes('scheduleRetry') && tm.includes('.now() + 15'));
check('so phiên bản dạng số', tm.includes('compareVersion'));
check('bản nhúng mới hơn bản lưu thì dùng bản nhúng', tm.includes('compareVersion(bundledVer, cachedVer) > 0'));
check('chỉ tải khi server mới hơn', tm.includes('compareVersion(remote, self.toolVersion) <= 0'));
check('kiểm @version khớp version.txt mới áp', tm.includes('parseVersion(js) == remoteVersion'));
check('nhịp kiểm 60s + mở app force', tm.includes('throttleInterval: TimeInterval = 60') && tm.includes('checkForUpdate(force: true)'));
check('pbxproj build 31 cả 2 cấu hình', (pbx.match(/CURRENT_PROJECT_VERSION = 31;/g) || []).length === 2);
check('pbxproj marketing 4.0 cả 2 cấu hình', (pbx.match(/MARKETING_VERSION = 4\.0;/g) || []).length === 2);
check('workflow tag ios-v31', wf.includes('tag_name: ios-v31-${{ github.run_number }}'));
check('không còn tag ios-v30', !wf.includes('ios-v30-'));
console.log(`\nIPA v31 (tool 2.1.89 + tự cập nhật cứng hoá): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
