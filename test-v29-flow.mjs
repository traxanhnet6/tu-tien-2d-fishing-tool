// Test tĩnh IPA v29 (Bui báo 06:02 ngày 2026-12-09: 4 ô lỗi tải trang
// chứng nhận/URL/timeout do proxy; 06:03 nhấn mạnh sửa lại client).
// Kiểm: kiểm sống proxy bằng HTTPS kiểm chứng nhận tới tutien2d.com +
// game.tutien2d.online (không còn CONNECT thô), danh sách đen proxy
// lỗi, lỗi chứng nhận/URL đổi proxy ngay, timeout 2 lần mới đổi,
// fallback mạng thường, watchdog proxy chết về mạng thường, mã khóa
// không chặn tải trang, giữ 32 nút Tool + Phong Địa/Thảo Dược,
// version 3.8 (29), tag ios-v29-*.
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
const ps = read('TuTienPixel/ProxySettings.swift');
const menu = read('TuTienPixel/ToolModeRadialMenu.swift');
const pbx = read('TuTienPixel.xcodeproj/project.pbxproj');
const wf = read('.github/workflows/build-ipa.yml');

// ---------- 1) Client live / host kiểm proxy ----------
check('gameURL nạp thẳng tutien2d.com/?choi',
  aw.includes('static let gameURL = URL(string: "https://tutien2d.com/?choi")!'));
check('host kiểm proxy: tutien2d.com + game.tutien2d.online',
  pool.includes('static let gameHost = "tutien2d.com"') &&
  pool.includes('static let gameWsHost = "game.tutien2d.online"'));
check('không còn host kiểm proxy cũ tutienpixel.online trong ProxyPool',
  !pool.includes('tutienpixel.online'));
check('kiểm sống bằng HTTPS qua URLSession + ProxyConfiguration (kiểm chứng nhận)',
  pool.includes('ProxyStore.makeSession(config: cfg, password: c.pass)') &&
  pool.includes('"https://\\(gameHost)/?choi"') &&
  pool.includes('"https://\\(gameWsHost)/"') &&
  pool.includes('resp is HTTPURLResponse'));
check('không còn kiểm CONNECT thô NWConnection',
  !pool.includes('NWConnection') && !pool.includes('CONNECT \\(host)'));
check('testProxy dùng đúng trường Candidate.user (run 82 lỗi biên dịch c.username)',
  !pool.includes('c.username') && pool.includes('cfg.username = c.user'));
check('không bỏ qua kiểm chứng nhận TLS (không có trust bypass)',
  !/SecTrust|didReceive.*challenge|serverTrust|allowInvalid|insecure/i.test(pool + aw + ps));
check('allowFailover vẫn false (failover do app chủ động đổi, không rò IP lặng)',
  ps.includes('proxy.allowFailover = false'));

// ---------- 2) Danh sách đen proxy lỗi ----------
check('markBad + badKeys TTL 24 giờ',
  pool.includes('static func markBad(') && pool.includes('static func badKeys()') &&
  pool.includes('24 * 3600'));
check('findForSlot loại proxy trong danh sách đen',
  pool.includes('let bad = badKeys()') && pool.includes('!bad.contains($0.key)'));
check('findForAllSlots loại proxy trong danh sách đen',
  pool.includes('var excluded = badKeys()'));

// ---------- 3) Phân loại lỗi + đổi proxy ngay ----------
check('lỗi chứng nhận đổi proxy ngay (đủ mã -1200..-1206)',
  ['NSURLErrorSecureConnectionFailed', 'NSURLErrorServerCertificateHasBadDate',
   'NSURLErrorServerCertificateUntrusted', 'NSURLErrorServerCertificateHasUnknownRoot',
   'NSURLErrorServerCertificateNotYetValid', 'NSURLErrorClientCertificateRejected',
   'NSURLErrorClientCertificateRequired'].every((c) => aw.includes(c)));
check('URL không hợp lệ + không tìm thấy host đổi proxy ngay',
  aw.includes('NSURLErrorBadURL') && aw.includes('NSURLErrorCannotFindHost'));
check('timeout/không kết nối: 2 lần liên tiếp mới đổi (loadFailRetries >= 1)',
  aw.includes('NSURLErrorTimedOut') && aw.includes('NSURLErrorCannotConnectToHost') &&
  aw.includes('return loadFailRetries >= 1'));
check('không đổ lỗi proxy khi máy không có mạng hẳn',
  !aw.includes('case NSURLErrorNotConnectedToInternet'));
check('chỉ nghi proxy khi ô đang bật proxy dùng được',
  aw.includes('guard ProxyStore.load(slot: slotIndex).isUsable else { return false }'));
check('lỗi proxy báo lên ViewController, không retry cùng proxy',
  aw.includes('onProxyLoadFailure?(slotIndex)') &&
  /if isProxySuspectError\(nsError\) \{\s*\n\s*reportProxyFailure/.test(aw));
check('báo lỗi proxy đúng 1 lần/lượt tải (proxyFailureReported)',
  aw.includes('guard !proxyFailureReported else { return }'));
check('watchdog tải treo qua proxy thì đổi proxy, không nạp lại proxy treo',
  aw.includes('reportProxyFailure(reason: "tải trang quá lâu qua proxy")'));
check('lớp phủ lỗi + nút Tải lại vẫn giữ cho lỗi thật',
  aw.includes('errorOverlay') && aw.includes('retryButton.setTitle("Tải lại"') &&
  aw.includes('Không tải được trang game (lần'));

// ---------- 4) ViewController đổi proxy / fallback ----------
check('handleProxyLoadFailure: đánh dấu đen + hàng đợi tuần tự',
  vc.includes('private func handleProxyLoadFailure(slot: Int)') &&
  vc.includes('ProxyPool.markBad(') && vc.includes('proxyRotationQueue'));
check('chế độ Tự động tìm proxy thay đã kiểm TLS',
  vc.includes('if auto, let found = await ProxyPool.findForSlot(slot)'));
check('không có proxy thay / proxy nhập tay lỗi: tắt proxy về mạng thường + dựng lại ô',
  vc.includes('off.enabled = false') && vc.includes('cell.rebuildWithCurrentTool()'));
check('watchdog proxy tự động chết, không có proxy thay: tạm về mạng thường',
  vc.includes('chưa tìm được proxy') || vc.includes('tạm tắt proxy về mạng thường'));
check('cell nối onProxyLoadFailure vào ViewController',
  vc.includes('cell.onProxyLoadFailure = { [weak self] slot in'));

// ---------- 5) Mã khóa không chặn tải trang ----------
check('loadGame nạp trang vô điều kiện (không chờ mã khóa)',
  /private func loadGame\(\) \{\s*\n\s*loadStartedAt = Date\(\)\s*\n\s*webView\.load\(URLRequest\(url: Self\.gameURL\)\)/.test(aw));
check('mã khóa chỉ áp sau didFinish (tool khóa, trang vẫn tải)',
  aw.indexOf('func webView(_ webView: WKWebView, didFinish') <
  aw.indexOf('let savedKey = AccountWebView.savedKeyCode()'));

// ---------- 6) Giữ nguyên tính năng v28 ----------
check('ToolModes.all đủ 32 mục, có Phong Địa + Thảo Dược',
  (menu.match(/ToolModeItem\(mode:/g) || []).length === 32 &&
  menu.includes('mode: "phongdia"') && menu.includes('mode: "thaoduoc"'));

// ---------- 7) Phiên bản + workflow ----------
check('pbxproj: CURRENT_PROJECT_VERSION 29 (cả 2 cấu hình)',
  (pbx.match(/CURRENT_PROJECT_VERSION = 29;/g) || []).length === 2);
check('pbxproj: MARKETING_VERSION 3.8 (cả 2 cấu hình)',
  (pbx.match(/MARKETING_VERSION = 3\.8;/g) || []).length === 2);
check('pbxproj: không còn version 28/3.7',
  !pbx.includes('CURRENT_PROJECT_VERSION = 28;') && !pbx.includes('MARKETING_VERSION = 3.7;'));
check('workflow: tag release ios-v29-*',
  wf.includes('tag_name: ios-v29-${{ github.run_number }}'));
check('workflow: không còn tag ios-v28',
  !wf.includes('ios-v28-'));

console.log(`\nIPA v29 (proxy kiểm TLS + đổi proxy khi lỗi tải trang): ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
