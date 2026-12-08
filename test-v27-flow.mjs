// Test tĩnh IPA v27 (Bui báo 18:43 ngày 2026-12-08: màn hình client
// không load trang; duyệt dựng 18:51). Kiểm: nạp thẳng domain mới
// tutien2d.com, lớp phủ lỗi + nút Tải lại, thử lại giãn cách không dừng
// ở 3 lần, watchdog cứu trang chưa tải xong, version 3.6 (27),
// workflow tag ios-v27-*.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok) => { if (ok) { pass++; } else { fail++; console.log('FAIL:', name); } };

const aw = read('TuTienPixel/AccountWebView.swift');
const pp = read('TuTienPixel/ProxyPool.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');

// ---------- 1) Domain mới ----------
check('gameURL nạp thẳng tutien2d.com/?choi',
  aw.includes('static let gameURL = URL(string: "https://tutien2d.com/?choi")!'));
check('không còn nạp tutienpixel.online/?choi',
  !aw.includes('https://tutienpixel.online/?choi'));
check('ProxyPool kiểm sống theo host mới tutien2d.com',
  pp.includes('static let gameHost = "tutien2d.com"'));

// ---------- 2) Lớp phủ lỗi + nút Tải lại ----------
check('có errorOverlay + errorLabel + retryButton',
  aw.includes('private let errorOverlay = UIView()') &&
  aw.includes('private let errorLabel = UILabel()') &&
  aw.includes('private let retryButton = UIButton(type: .system)'));
check('nút Tải lại gắn retryLoadTapped',
  aw.includes('retryButton.addTarget(self, action: #selector(retryLoadTapped)'));
check('overlay nằm trên webview (addSubview sau nhãn)',
  /addSubview\(frozenLabel\)\s*\n\s*addSubview\(errorOverlay\)/.test(aw));
check('overlay phủ kín ô trong layoutSubviews',
  aw.includes('errorOverlay.frame = bounds'));
check('tải lỗi hiện overlay kèm nguyên nhân',
  aw.includes('errorOverlay.isHidden = false') &&
  aw.includes('nsError.localizedDescription'));
check('tải xong ẩn overlay',
  /didFinish[\s\S]{0,200}errorOverlay\.isHidden = true/.test(aw));
check('bấm Tải lại đặt lại bộ đếm + nạp ngay',
  /retryLoadTapped\(\) \{\s*\n\s*loadFailRetries = 0[\s\S]{0,160}loadGame\(\)/.test(aw));

// ---------- 3) Thử lại giãn cách, không dừng ở 3 lần ----------
check('không còn trần loadFailRetries < 3',
  !aw.includes('loadFailRetries < 3'));
check('giãn cách 2/4/8/15/30 rồi lặp 30',
  aw.includes('let delays: [TimeInterval] = [2, 4, 8, 15, 30]') &&
  aw.includes('delays[min(loadFailRetries - 1, delays.count - 1)]'));
check('lỗi hủy điều hướng không tính lỗi tải trang',
  aw.includes('nsError.code == NSURLErrorCancelled'));
check('thử lại chỉ khi chưa tải xong + đúng lượt lỗi',
  aw.includes('self.loadFailRetries == attempt, !self.pageLoaded'));

// ---------- 4) Watchdog cứu trang chưa tải xong ----------
check('watchdog không còn chặn cứng pageLoaded',
  !aw.includes('guard pageLoaded, !isFrozen else { return }'));
check('chưa tải xong quá 60s không còn tải / treo quá 120s thì nạp lại',
  aw.includes('(elapsed > 60 && !webView.isLoading) || elapsed > 120'));
check('loadGame ghi mốc loadStartedAt',
  /private func loadGame\(\) \{\s*\n\s*loadStartedAt = Date\(\)/.test(aw));
check('reload() chưa có trang thì nạp thẳng game',
  aw.includes('if webView.url == nil'));

// ---------- 5) Phiên bản + workflow ----------
check('pbxproj: CURRENT_PROJECT_VERSION 27 (cả 2 cấu hình)',
  (pbx.match(/CURRENT_PROJECT_VERSION = 27;/g) || []).length === 2);
check('pbxproj: MARKETING_VERSION 3.6 (cả 2 cấu hình)',
  (pbx.match(/MARKETING_VERSION = 3\.6;/g) || []).length === 2);
check('pbxproj: không còn version 26/3.5',
  !pbx.includes('CURRENT_PROJECT_VERSION = 26;') && !pbx.includes('MARKETING_VERSION = 3.5;'));
check('workflow: tag release ios-v27-*',
  wf.includes('tag_name: ios-v27-${{ github.run_number }}'));
check('workflow: không còn tag ios-v26',
  !wf.includes('ios-v26-'));

console.log(`\nIPA v27 (domain mới + lớp phủ lỗi): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
