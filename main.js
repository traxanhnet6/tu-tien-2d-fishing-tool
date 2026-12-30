// App desktop Electron: 4–6 khung nhìn game Tu Tiên Pixel trong 1 cửa sổ.
// Mỗi khung = 1 WebContentsView với session partition riêng (cookie/localStorage
// tách biệt → đăng nhập acc riêng), proxy riêng theo session (setProxy),
// và tiêm tool Tu Tiên Pixel vào từng khung khi trang game tải.
// Tool tự cập nhật khi mở app (tool-updater.js, mẫu ToolUpdater.kt của APK):
// kiểm version.txt trên server tool, có bản mới thì tải + kiểm chứng @version
// khớp rồi áp cho mọi khung; không tải được thì dùng bản nhúng kèm app.
// v3 (2026-11-29): nút tròn nổi — thanh công cụ trên cùng có nút "Thu nhỏ thành
// nút tròn": cửa sổ chính ẩn đi, hiện nút tròn nhỏ luôn trên cùng (kéo được, nhớ
// vị trí), mọi khung/tài khoản vẫn chạy nền trong nút tròn (backgroundThrottling
// tắt + cờ chống bóp nền của Chromium); bấm nút tròn mở lại lưới như cũ.
// v4 (2026-11-29): cập nhật tool ngay trong app — nút "Cập nhật tool" trên thanh
// công cụ (kiểm ngay, có bản mới áp cho mọi khung + báo phiên bản) + nhịp tự kiểm
// mỗi 60s như iOS/APK; icon riêng cho app + lối tắt Desktop ở lần mở đầu tiên.
// v5 (2026-11-29): khắc phục ngốn CPU — (1) bật tăng tốc phần cứng (GPU) trên máy
// thật thay vì vẽ canvas bằng CPU như v1–v4; (2) bóp nhịp vẽ requestAnimationFrame
// từng khung như APK/iOS: khung đang chọn chạy đủ tốc độ, khung chưa chọn ~10fps,
// khi ẩn vào nút tròn/thu nhỏ mọi khung ~5fps — timer của game + tool không bị bóp
// nên acc vẫn chạy nền, chỉ giảm số khung hình vẽ ra. Tắt được bằng config
// cpuSaver:false; chỉnh nhịp bằng rafThrottleGridMs/rafThrottleHiddenMs.
// v6 (2026-11-29): (1) chọn proxy cho từng tài khoản ngay trong app — cửa sổ Proxy
// trên thanh công cụ: Không dùng / Nhập tay (HTTP/SOCKS5) / Tự động (tự tìm proxy
// sống từ danh sách công khai như APK, proxy-pool.js), áp ngay cho khung đó + lưu
// config; acc Tự động mở app kiểm lại proxy đã lưu, chết thì tự đổi. (2) tự cập
// nhật PHẦN MỀM qua server (app-updater.js): đọc manifest pc-app-version.json trên
// server tool, có bản mới thì tải .exe mới về cạnh bản đang chạy rồi mở bản mới.
// v7 (2026-11-30): nút Tổ đội rùa — cửa sổ riêng nhập tên nhóm + vai từng khung
// + khu farm trong miếu, áp xuống tool rồi bắt đầu tổ đội rùa mọi khung.
// v8 (2026-12-01): nút Cài đặt tổ đội — cửa sổ riêng nhập tên thành viên (tối
// đa 5) + vai từng khung, lưu bền + áp xuống tool mọi khung (ruaNamesSet +
// ruaRoleSet) mà không bắt đầu chế độ nào; cùng cài đặt với Tổ đội rùa, dùng
// chung cho Auto Farm/Lịch trình/Yên Lãng/Huyết Xích (tool đọc qua
// ruaPartyPlan). Đã lưu cài đặt tổ đội thì app tự áp lại cho từng khung mỗi
// lần tiêm tool. Tool nhúng 2.0.58.
// v9 (2026-12-01): mục Hẹn giờ trong cửa sổ Cài đặt tổ đội — chọn khung giờ
// Từ–đến (giờ VN) + bật/tắt từng chức năng, lưu bền appCfg.hengio + áp xuống
// tool mọi khung qua window.__ttpxTool.htSet (tool v2.0.60, localStorage
// ttpx_hengio_v1 trong từng khung), tự áp lại mỗi lần tiêm tool như tổ đội.
// Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội luôn bật — hẹn giờ không áp (chốt Bui
// 18:37–18:39 ngày 2026-12-01), chỉ hiện ghi chú. Tool nhúng 2.0.60 (hẹn giờ TẮT thì làm theo Lịch trình — chốt Bui 18:45 ngày 2026-12-01).
// v10 (2026-12-01): hẹn giờ theo cảnh giới Luyện Khí/Trúc Cơ (khung riêng lk/tc
// thắng khung chung khi đã tích — chốt Bui 23:22). Tool nhúng 2.0.67.
// v11 (2026-12-02): proxy 1 nút cho mọi acc (Bui lệnh 13:58) — trong cửa sổ
// Proxy: dán danh sách proxy riêng (ưu tiên dùng trước proxy miễn phí), nút
// "Gán proxy cho mọi acc" (tự tìm proxy sống khác nhau cho từng acc + chuyển
// mạng ngay), nút "Tắt proxy mọi acc" về mạng trực tiếp; nhịp kiểm proxy tự
// động mỗi 5 phút trong phiên (proxy chết giữa chừng tự đổi). Tool nhúng 2.0.86.
// v12 (2026-12-02): phím nổi Tool + menu tròn chọn chức năng như IPA.
// v13 (2026-12-02): giao diện thanh trên như IPA + cửa sổ Hẹn giờ riêng +
// ô nhập mã khóa trên thanh (điền + bấm mở khóa trong từng khung).
// v14 (2026-12-02, Bui lệnh 15:11): mã khóa tầng app đầy đủ — mã lưu bền
// appCfg.keyCode; áp xuống từng khung bằng cách ghi localStorage ttpx_key_v1
// đúng ngày VN (khớp vnDayStartMs/keyDayKey của tool) + điền #ttpx-key-input
// và bấm #ttpx-key-unlock khi bảng đang khóa; poll #ttpx-key-status tới khi
// mở khóa hoặc báo sai/hết hạn; tự áp lại mỗi lần tiêm tool như tổ đội/hẹn
// giờ; thanh trên báo chưa nhập mã / đã mở N khung / mã sai-hết hạn.
// Tool nhúng 2.0.90.
// v19 (2026-12-04, Bui lệnh 15:06): kho tài khoản + tự đăng nhập từng khung
// áp từ bản điện thoại sang PC/Linux — đạo hiệu + mật khẩu mã hoá
// safeStorage (account-store.js, accounts.enc.json trong userData), cửa sổ
// "Tài khoản" trên thanh công cụ, trang game tải xong thấy biểu mẫu đăng
// nhập (#auth-name/#auth-pass/#auth-terms/#auth-submit) thì tự điền + tích
// điều khoản + bấm Đăng nhập (tối đa 2 lần, thất bại thì nguội 10 phút).
const { app, BrowserWindow, session, ipcMain, Menu, screen, shell, safeStorage } = require('electron');
let ViewClass;
try { ViewClass = require('electron').WebContentsView; } catch (e) {}
if (!ViewClass) ViewClass = require('electron').BrowserView;
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const ToolUpdater = require('./tool-updater.js');
const ProxyPool = require('./proxy-pool.js');
const AppUpdater = require('./app-updater.js');
const AccountStore = require('./account-store.js');
const APP_VERSION = require('./package.json').version || '0.0.0';

const GAME_URL = 'https://tutienpixel.online/?choi';
// Bản đóng gói: tool đi kèm trong app (tool.user.js). Chạy dev bằng npm start: dự phòng thư mục anh em.
const TOOL_CANDIDATES = [
  path.join(__dirname, 'tool.user.js'),
  path.join(__dirname, '..', 'tutienpixel-client', 'tutienpixel-tool.user.js'),
];
const TEST_MODE = process.argv.includes('--test');
const TEST_RESULT_PATH = app.isPackaged
  ? path.join(app.getPath('userData'), 'test-result.json')
  : path.join(__dirname, 'test-result.json');
const GAME_HOST_RE = /tutienpixel\.online|tutien2d\.com/;
const TOOLBAR_H = 148; // chiều cao thanh công cụ trên cùng (v13: giao diện IPA — hàng chọn số ô + 3 hàng nút, cao 148 như thanh IPA 160pt trừ phần an toàn)
const BUBBLE_SIZE = 64; // cạnh cửa sổ nút tròn nổi (px)

// v5: tăng tốc phần cứng (GPU) trên máy thật — v1–v4 tắt hẳn nên mọi khung game
// canvas vẽ bằng CPU, ngốn CPU nặng khi chạy 4–6 khung. Chỉ tắt khi --test (máy ảo
// không GPU) hoặc config đặt hardwareAcceleration:false (máy nào bị đen màn hình).
function peekHardwareAcceleration() {
  try {
    const userCfgPath = path.join(app.getPath('userData'), 'config.json');
    for (const p of [userCfgPath, path.join(__dirname, 'config.json')]) {
      try {
        const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (cfg && cfg.hardwareAcceleration === false) return false;
        if (cfg && cfg.hardwareAcceleration === true) return true;
      } catch (e) { /* thử đường kế */ }
    }
  } catch (e) { /* chưa đọc được config sớm — mặc định bật GPU */ }
  return true;
}
if (TEST_MODE || !peekHardwareAcceleration()) app.disableHardwareAcceleration();
// Giữ mọi khung chạy đủ tốc độ khi cửa sổ chính ẩn sau nút tròn nổi:
// tắt bóp timer/rAF của trang nền (kèm backgroundThrottling:false ở từng khung).
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
// Chỉ ở chế độ kiểm thử trên máy này: proxy egress của VM chặn TLS bằng CA riêng mà
// Chromium không tin → bỏ qua lỗi chứng chỉ để tải được trang game. Máy thật của Bui không cần.
if (TEST_MODE) app.commandLine.appendSwitch('ignore-certificate-errors');

function loadConfig() {
  // Ưu tiên config trong userData (ghi được, Bui sửa proxy từng acc ở đó khi chạy bản .exe);
  // lần đầu chưa có thì đọc config kèm app và chép sang userData để sửa về sau.
  const userCfgPath = path.join(app.getPath('userData'), 'config.json');
  for (const p of [userCfgPath, path.join(__dirname, 'config.json')]) {
    try {
      const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (Array.isArray(cfg.accounts) && cfg.accounts.length >= 1) {
        if (p !== userCfgPath) {
          try { fs.copyFileSync(p, userCfgPath); } catch (e) { /* không chép được thì dùng bản kèm app */ }
        }
        return cfg;
      }
    } catch (e) { /* thử đường kế */ }
  }
  console.error('[multiview] Không đọc được config.json, dùng mặc định 4 acc');
  return { accounts: [{ name: 'Acc 1', proxy: '' }, { name: 'Acc 2', proxy: '' }, { name: 'Acc 3', proxy: '' }, { name: 'Acc 4', proxy: '' }], cols: 2, stripGameCsp: true, autoUpdateTool: true };
}

// ---------- Proxy từng tài khoản (v6) ----------
// Mỗi tài khoản: { name, proxy: 'socks5://host:port'|'', proxyMode: 'off'|'manual'|'auto',
// proxyExitIp, proxyLatencyMs, proxyUpdatedAt }. Config cũ (chỉ có proxy) vẫn đọc được:
// proxy khác rỗng = Nhập tay. Lưu vào config.json trong userData (bản Bui sửa được).
function userConfigPath() { return path.join(app.getPath('userData'), 'config.json'); }

function saveConfig() {
  if (!appCfg) return false;
  try {
    fs.writeFileSync(userConfigPath(), JSON.stringify(appCfg, null, 2));
    return true;
  } catch (e) {
    console.error('[multiview] Lưu config lỗi:', e.message);
    return false;
  }
}

function accountProxyMode(acc) {
  if (acc && (acc.proxyMode === 'off' || acc.proxyMode === 'manual' || acc.proxyMode === 'auto')) return acc.proxyMode;
  return acc && acc.proxy ? 'manual' : 'off';
}

// Danh sách proxy riêng của Bui (dán nhiều dòng trong cửa sổ Proxy, lưu ở
// appCfg.customProxies) — luôn được kiểm + dùng TRƯỚC danh sách công khai.
function customProxyList() {
  return ProxyPool.parseProxyList((appCfg && appCfg.customProxies) || '');
}

function publicAccount(acc, i) {
  return {
    name: acc.name || ('Acc ' + (i + 1)),
    proxy: acc.proxy || '',
    proxyMode: accountProxyMode(acc),
    proxyExitIp: acc.proxyExitIp || '',
    proxyLatencyMs: acc.proxyLatencyMs || null,
  };
}

// Áp proxy cho session của một khung + lưu config + tải lại khung (đăng nhập giữ theo partition).
async function applyAccountProxy(index, patch) {
  const acc = appCfg.accounts[index];
  if (!acc) return { ok: false, message: 'không có tài khoản ' + (index + 1) };
  Object.assign(acc, patch);
  const ses = session.fromPartition('persist:acc' + (index + 1));
  try {
    await ses.setProxy({ proxyRules: acc.proxy || '' });
  } catch (e) {
    return { ok: false, message: 'setProxy lỗi: ' + e.message };
  }
  saveConfig();
  const view = views[index];
  if (view && isGameUrl(view.webContents.getURL())) view.webContents.reload();
  console.log('[multiview] Proxy khung ' + (index + 1) + ' (' + (acc.name || '') + '): ' + (acc.proxy || 'trực tiếp') + ' [' + accountProxyMode(acc) + ']');
  return { ok: true, account: publicAccount(acc, index) };
}

let proxyWindow = null;
function openProxyWindow() {
  if (proxyWindow && !proxyWindow.isDestroyed()) { proxyWindow.focus(); return; }
  proxyWindow = new BrowserWindow({
    width: 600, height: 560,
    title: 'Proxy từng tài khoản — Tu Tiên Pixel',
    icon: path.join(__dirname, 'icon.png'),
    parent: mainWindow || undefined,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'proxy-preload.js'),
    },
  });
  proxyWindow.loadFile(path.join(__dirname, 'proxy.html')).catch((e) => console.error('[multiview] Tải cửa sổ Proxy lỗi:', e.message));
  proxyWindow.on('closed', () => { proxyWindow = null; });
}

// Acc đặt Tự động: mở app kiểm lại proxy đã lưu; chết (hoặc chưa có) thì tự tìm
// proxy sống khác (khác proxy của các acc còn lại) rồi áp + lưu. Chạy nền sau khi
// khung đã tạo, không chặn việc tải game. v11: chạy lại mỗi 5 phút (watchdog).
let proxyWatchBusy = false;
async function refreshAutoProxies() {
  if (!appCfg || TEST_MODE) return;
  for (let i = 0; i < appCfg.accounts.length; i++) {
    const acc = appCfg.accounts[i];
    if (accountProxyMode(acc) !== 'auto') continue;
    const current = acc.proxy ? ProxyPool.parseProxy(acc.proxy) : null;
    let alive = false;
    if (current) {
      const latency = await ProxyPool.testProxy(current, 4000).catch(() => null);
      alive = latency != null;
      if (alive) {
        acc.proxyLatencyMs = latency;
        acc.proxyUpdatedAt = Date.now();
        saveConfig();
        console.log('[multiview] Proxy tự động khung ' + (i + 1) + ' còn sống: ' + acc.proxy + ' (' + latency + 'ms)');
        continue;
      }
      console.log('[multiview] Proxy tự động khung ' + (i + 1) + ' đã chết (' + acc.proxy + ') — tìm proxy khác…');
    }
    const usedKeys = appCfg.accounts
      .filter((a, j) => j !== i && a.proxy)
      .map((a) => { const p = ProxyPool.parseProxy(a.proxy); return p ? ProxyPool.proxyKey(p) : ''; })
      .filter(Boolean);
    const found = await ProxyPool.findLiveProxy(usedKeys, (m) => console.log('[multiview]', m), customProxyList()).catch(() => null);
    if (found) {
      await applyAccountProxy(i, {
        proxy: ProxyPool.proxyRule(found.proxy),
        proxyMode: 'auto',
        proxyExitIp: found.exitIp || '',
        proxyLatencyMs: found.latencyMs,
        proxyUpdatedAt: Date.now(),
      });
    } else {
      console.log('[multiview] Proxy tự động khung ' + (i + 1) + ': chưa tìm được proxy sống — giữ nguyên, thử lại ở nhịp kiểm sau');
    }
  }
}

// ---------- Tự cập nhật phần mềm qua server (v6) ----------
let appUpdateInfo = null; // kết quả kiểm gần nhất {status, version, url, fileName, notes}
let appUpdateDownloadedPath = null; // đường dẫn .exe mới đã tải
let appUpdateBusy = false;

function notifyToolbarAppUpdate(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('app-update', payload);
  }
}

async function checkAppUpdateNow(reason) {
  const result = await AppUpdater.checkAppUpdate({
    currentVersion: APP_VERSION,
    log: (m) => console.log('[multiview]', m),
  });
  appUpdateInfo = result;
  const payload = Object.assign({}, result, { reason: reason || 'manual', at: Date.now() });
  notifyToolbarAppUpdate(payload);
  return payload;
}

function appUpdateDestDir() {
  // Bản portable: thư mục chứa tệp .exe đang chạy; bản dev: thư mục app.
  return process.env.PORTABLE_EXECUTABLE_DIR || (app.isPackaged ? path.dirname(process.execPath) : __dirname);
}

async function downloadAppUpdateNow() {
  if (appUpdateBusy) return { status: 'busy' };
  if (!appUpdateInfo || appUpdateInfo.status !== 'available') {
    const chk = await checkAppUpdateNow('download');
    if (chk.status !== 'available') return chk;
  }
  appUpdateBusy = true;
  try {
    notifyToolbarAppUpdate({ status: 'downloading', percent: 0, version: appUpdateInfo.version, at: Date.now() });
    const dest = await AppUpdater.downloadAppUpdate({
      url: appUpdateInfo.url,
      destDir: appUpdateDestDir(),
      fileName: appUpdateInfo.fileName,
      onProgress: (pct) => notifyToolbarAppUpdate({ status: 'downloading', percent: pct, version: appUpdateInfo.version, at: Date.now() }),
      log: (m) => console.log('[multiview]', m),
    });
    appUpdateDownloadedPath = dest;
    const payload = { status: 'downloaded', version: appUpdateInfo.version, path: dest, at: Date.now() };
    notifyToolbarAppUpdate(payload);
    return payload;
  } catch (e) {
    const payload = { status: 'error', message: e.message, version: appUpdateInfo ? appUpdateInfo.version : APP_VERSION, at: Date.now() };
    notifyToolbarAppUpdate(payload);
    return payload;
  } finally {
    appUpdateBusy = false;
  }
}

function openNewApp() {
  if (!appUpdateDownloadedPath || !fs.existsSync(appUpdateDownloadedPath)) {
    return { ok: false, message: 'chưa tải bản mới' };
  }
  try {
    const child = spawn(appUpdateDownloadedPath, [], { detached: true, stdio: 'ignore' });
    child.unref();
    console.log('[multiview] Đã mở bản phần mềm mới: ' + appUpdateDownloadedPath + ' — thoát bản cũ');
    setTimeout(() => app.quit(), 800);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

function loadBundledToolRaw() {
  const toolPath = TOOL_CANDIDATES.find((p) => fs.existsSync(p));
  if (!toolPath) throw new Error('Không thấy tệp tool ở: ' + TOOL_CANDIDATES.join(' | '));
  return fs.readFileSync(toolPath, 'utf8');
}

let toolSource = null; // mã tool đã bỏ metadata, sẵn sàng tiêm
let toolVersionInUse = '?';
let toolUpdateResult = null; // kết quả kiểm cập nhật lúc mở app (ghi vào test-result.json khi --test)
let bundledToolRaw = null; // mã tool nhúng kèm app (giữ để kiểm cập nhật giữa phiên)
let appCfg = null; // config đã nạp (để biết autoUpdateTool khi kiểm giữa phiên)
let toolCheckBusy = false; // chống 2 lượt kiểm chồng nhau (nút tay + nhịp 60s)
let toolAutoCheckTimer = null; // nhịp tự kiểm cập nhật tool mỗi 60s (như iOS/APK)

function initToolSource(bundledRaw) {
  const best = ToolUpdater.pickBestTool({ bundledRaw, userDataDir: app.getPath('userData') });
  toolSource = ToolUpdater.stripToolMetadata(best.raw);
  toolVersionInUse = best.version;
  console.log('[multiview] Tool đang dùng: v' + toolVersionInUse + ' (nguồn: ' + (best.source === 'downloaded' ? 'đã tải từ server tool' : 'nhúng kèm app') + ', bản nhúng v' + best.bundledVersion + ')');
  return best;
}

// ---------- Cập nhật tool giữa phiên (v4): nút bấm tay + nhịp tự kiểm 60s ----------
// Có bản mới → đổi mã tool đang tiêm + tải lại mọi khung game (phiên đăng nhập giữ
// nguyên theo partition của từng khung; tool tự tiêm lại khi trang tải) + báo phiên
// bản lên thanh công cụ và tiêu đề cửa sổ. Như iOS (dựng lại các ô) / APK (nhịp 60s).
function notifyToolbarToolUpdate(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('tool-update', payload);
  }
}

function applyToolUpdate(result) {
  if (!result || result.status !== 'updated' || !bundledToolRaw) return false;
  try { initToolSource(bundledToolRaw); } catch (e) {
    console.error('[multiview] Áp bản tool mới lỗi:', e.message);
    return false;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setTitle('Tu Tiên Pixel — Nhiều màn hình (tool v' + toolVersionInUse + ')');
  }
  let reloaded = 0;
  for (const v of views) {
    const wc = v.webContents;
    if (isGameUrl(wc.getURL())) { wc.reload(); reloaded++; }
  }
  console.log('[multiview] Đã áp tool v' + toolVersionInUse + ' — tải lại ' + reloaded + ' khung game');
  return true;
}

async function checkToolUpdateNow(opts) {
  const force = !!(opts && opts.force);
  const reason = (opts && opts.reason) || 'auto';
  if (!bundledToolRaw) return { status: 'error', version: toolVersionInUse, message: 'chưa nạp được tool nhúng' };
  if (toolCheckBusy) return { status: 'busy', version: toolVersionInUse };
  toolCheckBusy = true;
  try {
    const result = await ToolUpdater.checkAndUpdateTool({
      userDataDir: app.getPath('userData'),
      bundledRaw: bundledToolRaw,
      enabled: !appCfg || appCfg.autoUpdateTool !== false,
      force,
      log: (m) => console.log('[multiview]', m),
    });
    const applied = applyToolUpdate(result);
    const payload = {
      status: result.status,
      version: toolVersionInUse,
      remoteVersion: result.remoteVersion || null,
      message: result.message || '',
      applied,
      reason,
      at: Date.now(),
    };
    notifyToolbarToolUpdate(payload);
    return Object.assign({}, result, { applied, version: toolVersionInUse });
  } finally {
    toolCheckBusy = false;
  }
}

function startToolAutoCheck() {
  if (toolAutoCheckTimer) return;
  toolAutoCheckTimer = setInterval(() => {
    checkToolUpdateNow({ force: true, reason: 'auto' }).catch(() => {});
  }, 60_000);
  console.log('[multiview] Đã bật nhịp tự kiểm cập nhật tool mỗi 60s');
}

// ---------- Lối tắt Desktop (v4, chỉ Windows) ----------
// Lần mở đầu tiên của bản đóng gói: tạo lối tắt "Tu Tiên Pixel" ngoài Desktop trỏ
// về chính tệp .exe đang chạy (bản portable: PORTABLE_EXECUTABLE_FILE là tệp .exe
// gốc Bui nhấp đúp). Nút "Lối tắt Desktop" trên thanh công cụ tạo lại bất cứ lúc nào.
function ensureDesktopShortcut(force) {
  if (process.platform !== 'win32' || !app.isPackaged) return false;
  const flag = path.join(app.getPath('userData'), 'desktop-shortcut-done.txt');
  if (!force && fs.existsSync(flag)) return false;
  try {
    const target = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
    const linkPath = path.join(app.getPath('desktop'), 'Tu Tiên Pixel.lnk');
    const ok = shell.writeShortcutLink(linkPath, 'create', {
      target,
      cwd: path.dirname(target),
      description: 'Tu Tiên Pixel — Nhiều màn hình (tool tự cập nhật)',
      icon: target,
      iconIndex: 0,
    });
    try { fs.writeFileSync(flag, ok ? 'ok' : 'fail'); } catch (e) { /* bỏ qua */ }
    console.log('[multiview] Lối tắt Desktop:', ok ? 'đã tạo ' + linkPath : 'không tạo được');
    return !!ok;
  } catch (e) {
    console.error('[multiview] Tạo lối tắt Desktop lỗi:', e.message);
    return false;
  }
}

// ---------- Kho tài khoản + tự đăng nhập từng khung (v19) ----------
// Bui lệnh 15:06 ngày 2026-12-04: kho đăng nhập có ở bản điện thoại (APK
// AccountStore + AutoLoginJs) nhưng chưa áp cho PC — bản PC/Linux trước v19
// không có kho mật khẩu, không có tự đăng nhập (nút "Đăng nhập" trên thanh
// công cụ để "không áp dụng"), nên mở app là kẹt ở màn hình đăng nhập.
// Nay áp đúng cơ chế APK sang: đạo hiệu + mật khẩu mã hoá safeStorage
// (account-store.js), trang game tải xong mà thấy biểu mẫu đăng nhập thì
// tự điền + tích điều khoản + bấm Đăng nhập.
// Bằng chứng mã client (bundle 02/12, đã đối chiếu lại 2026-12-04):
// form #auth-name / #auth-pass / #auth-submit / #auth-terms, khung
// #auth-gate (class hidden = đã vào game), #auth-msg (báo lỗi),
// #hud-pos có chữ = đã vào game. Đăng nhập không cần captcha (captcha
// chỉ bắt khi đăng ký) — điền bằng JS + bấm nút chạy như gõ tay.
function buildAutoLoginJs(user, pass) {
  return `(function () {
  if (window.__ttpxAutoLoginStarted) return;
  window.__ttpxAutoLoginStarted = true;
  var USER = ${JSON.stringify(String(user))}, PASS = ${JSON.stringify(String(pass))};
  var A = window.__ttpxAutoLogin = { state: 'wait', msg: 'Đang chờ trang game…', tries: 0 };
  var t0 = Date.now(), submittedAt = 0;
  function q(s) { return document.querySelector(s); }
  function gateVisible() { var g = q('#auth-gate'); return !!(g && !g.classList.contains('hidden')); }
  function hudUp() { var h = q('#hud-pos'); return !!(h && h.textContent && h.textContent.trim().length > 0); }
  function fill(el, v) {
    if (!el) return;
    try { el.focus(); } catch (e) {}
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function log(m) { try { console.log('[TTPX-LOGIN] ' + m); } catch (e) {} }
  function fail(m) { A.state = 'fail'; A.msg = m; log(m); clearInterval(iv); }
  function done(m) { A.state = 'done'; A.msg = m; log(m); clearInterval(iv); }
  var iv = setInterval(function () {
    try {
      var now = Date.now();
      if (now - t0 > 300000) { fail('Quá 5 phút chưa đăng nhập được — kiểm tra lại tài khoản/mạng'); return; }
      // Thứ tự như bản APK: thấy biểu mẫu đăng nhập thì đăng nhập trước —
      // #hud-pos có thể đã có chữ ngay cả khi còn ở màn hình đăng nhập.
      if (!gateVisible()) {
        if (hudUp()) { done('Đã vào game'); return; }
        A.state = 'wait'; return;
      }
      A.state = 'login';
      if (!submittedAt || (now - submittedAt > 20000 && A.tries < 2)) {
        var n = q('#auth-name'), p = q('#auth-pass'), tm = q('#auth-terms'), b = q('#auth-submit');
        if (n && p && b) {
          fill(n, USER); fill(p, PASS);
          if (tm && !tm.checked) { tm.checked = true; tm.dispatchEvent(new Event('change', { bubbles: true })); }
          A.msg = 'Đang tự đăng nhập…';
          log('Đang tự đăng nhập (lần ' + (A.tries + 1) + ')');
          b.click(); A.tries++; submittedAt = now;
        }
      } else if (now - submittedAt > 20000 && A.tries >= 2) {
        var m = q('#auth-msg');
        fail('Đăng nhập chưa được' + (m && m.textContent && m.textContent.trim() ? ': ' + m.textContent.trim() : ' — kiểm tra tài khoản/mật khẩu'));
      }
    } catch (e) { /* lỗi thoáng qua — thử lại nhịp sau */ }
  }, 1000);
})();`;
}

// Khung vừa báo đăng nhập thất bại (sai mật khẩu...) thì không tự thử lại
// trong 10 phút — tránh vòng lặp gửi đăng nhập sai mỗi lần khung tải lại.
const autoLoginFailedAt = {};
const AUTO_LOGIN_FAIL_COOLDOWN_MS = 10 * 60 * 1000;

async function maybeAutoLogin(wc, index) {
  if (typeof index !== 'number' || !wc || wc.isDestroyed()) return false;
  if (!isGameUrl(wc.getURL())) return false;
  const lastFail = autoLoginFailedAt[index] || 0;
  if (Date.now() - lastFail < AUTO_LOGIN_FAIL_COOLDOWN_MS) return false;
  let cred = null;
  try { cred = AccountStore.getForFrame(app.getPath('userData'), index); } catch (e) { cred = null; }
  if (!cred || !cred.auto || !cred.user || !cred.pass) return false;
  try {
    const already = await wc.executeJavaScript('!!window.__ttpxAutoLoginStarted').catch(() => false);
    if (already) return true;
    await wc.executeJavaScript(buildAutoLoginJs(cred.user, cred.pass));
    console.log('[multiview] Tự đăng nhập khung ' + (index + 1) + ' (' + cred.user + '): đã tiêm');
    // Đọc kết quả sau 30s để ghi nhật ký + đặt nguội nếu thất bại.
    setTimeout(async () => {
      try {
        if (wc.isDestroyed()) return;
        const st = await wc.executeJavaScript('window.__ttpxAutoLogin ? (window.__ttpxAutoLogin.state + "|" + window.__ttpxAutoLogin.msg) : ""').catch(() => '');
        if (typeof st === 'string' && st) {
          console.log('[multiview] Tự đăng nhập khung ' + (index + 1) + ': ' + st);
          if (st.indexOf('fail|') === 0) autoLoginFailedAt[index] = Date.now();
        }
      } catch (e) { /* khung đã đóng */ }
    }, 30000);
    return true;
  } catch (e) {
    console.error('[multiview] Tiêm tự đăng nhập lỗi khung ' + (index + 1) + ':', e.message);
    return false;
  }
}

let accountsWindow = null;
function openAccountsWindow() {
  if (accountsWindow && !accountsWindow.isDestroyed()) { accountsWindow.focus(); return; }
  accountsWindow = new BrowserWindow({
    width: 640, height: 620,
    title: 'Tài khoản đăng nhập từng khung — Tu Tiên Pixel',
    icon: path.join(__dirname, 'icon.png'),
    parent: mainWindow || undefined,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'accounts-preload.js'),
    },
  });
  accountsWindow.loadFile(path.join(__dirname, 'accounts.html')).catch((e) => console.error('[multiview] Tải cửa sổ Tài khoản lỗi:', e.message));
  accountsWindow.on('closed', () => { accountsWindow = null; });
}

function isGameUrl(url) { return GAME_HOST_RE.test(url || ''); }

// Gỡ CSP/X-Frame-Options của trang game trong session của app này (chỉ áp cho domain game),
// để tool tải được key.txt/version.txt từ server tool — tương đương cầu native KeyBridge của APK.
function installHeaderStrip(ses) {
  ses.webRequest.onHeadersReceived((details, callback) => {
    if (!isGameUrl(details.url)) { callback({}); return; }
    const headers = Object.assign({}, details.responseHeaders);
    for (const k of Object.keys(headers)) {
      const lk = k.toLowerCase();
      if (lk === 'content-security-policy' || lk === 'x-frame-options') delete headers[k];
    }
    callback({ responseHeaders: headers });
  });
}

async function injectTool(wc, index) {
  if (!toolSource) return false;
  try {
    const already = await wc.executeJavaScript('!!window.__ttpxInjected').catch(() => false);
    if (already) return true;
    await wc.executeJavaScript('window.__ttpxInjected = true;');
    await wc.executeJavaScript(toolSource);
    // v8: đã lưu Cài đặt tổ đội trong app thì tự áp lại cho khung này mỗi lần
    // tiêm tool (mở app/tải lại/cập nhật tool) — tool đọc qua ruaPartyPlan.
    if (typeof index === 'number' && hasSavedPartySettings()) {
      applyPartyToView(index).catch(() => {});
    }
    // v9: đã lưu Hẹn giờ trong app thì tự áp lại cho khung này mỗi lần tiêm
    // tool — tool đọc qua htGet/htDecision (ttpx_hengio_v1).
    if (typeof index === 'number' && hasSavedHengioSettings()) {
      applyHengioToView(index).catch(() => {});
    }
    // v14: đã lưu mã khóa trong app thì tự áp lại cho khung này mỗi lần tiêm
    // tool (ghi ttpx_key_v1 + mở khóa nếu đang khóa) — qua 00:00 VN mã cũ
    // hết hiệu lực, tool tự khóa lại và báo sai/hết hạn trên thanh trên.
    if (false && typeof index === 'number' && hasSavedKeyCode()) { // v21 bỏ mã khoá
      applyKeyToView(index).catch(() => {});
    }
    return true;
  } catch (e) {
    console.error('[multiview] Tiêm tool lỗi:', e.message);
    return false;
  }
}

// ---------- Tiết kiệm CPU (v5): bóp nhịp vẽ requestAnimationFrame từng khung ----------
// Shim đã được raf-shim-preload.js tiêm từ đầu tài liệu; ở đây tiêm lại bằng
// executeJavaScript (phòng CSP chặn inline) rồi đặt nhịp theo trạng thái cửa sổ:
// lưới hiện → khung đang chọn 0ms (đủ tốc độ), khung khác rafGridMs (~10fps);
// ẩn nền (nút tròn/thu nhỏ) → mọi khung rafHiddenMs (~5fps). Chỉ bóp rAF, không
// bóp timer nên logic game + tool vẫn chạy nền như cũ.
const RAF_SHIM_JS = `(function () {
  if (window.__ttpxRafShim) return;
  window.__ttpxRafShim = true;
  var nativeRaf = window.requestAnimationFrame.bind(window);
  var nativeCancel = window.cancelAnimationFrame.bind(window);
  var intervalMs = 0;
  var nextId = 1;
  var pending = {};
  var timer = null;
  var lastFire = 0;
  function fire() {
    timer = null;
    lastFire = performance.now();
    var ids = Object.keys(pending);
    var ts = performance.now();
    for (var i = 0; i < ids.length; i++) {
      var cb = pending[ids[i]];
      delete pending[ids[i]];
      if (cb) { try { cb(ts); } catch (e) {} }
    }
  }
  function schedule() {
    if (timer != null) return;
    var wait = Math.max(0, intervalMs - (performance.now() - lastFire));
    timer = setTimeout(fire, wait);
  }
  window.requestAnimationFrame = function (cb) {
    if (!intervalMs) return nativeRaf(cb);
    var id = nextId++;
    pending[id] = cb;
    schedule();
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    if (!intervalMs) { nativeCancel(id); return; }
    delete pending[id];
  };
  window.__ttpxSetRafRate = function (ms) {
    intervalMs = Math.max(0, ms | 0);
    if (!intervalMs && timer != null) {
      clearTimeout(timer); timer = null;
      var ids = Object.keys(pending);
      for (var i = 0; i < ids.length; i++) { var cb = pending[ids[i]]; delete pending[ids[i]]; if (cb) nativeRaf(cb); }
    }
    return intervalMs;
  };
  window.__ttpxGetRafRate = function () { return intervalMs; };
})();`;

let cpuSaverOn = true; // config cpuSaver (mặc định bật)
let rafGridMs = 100; // nhịp vẽ khung chưa chọn khi lưới hiện (~10fps)
let rafHiddenMs = 200; // nhịp vẽ mọi khung khi ẩn nền (~5fps)
let focusedViewIndex = 0; // khung đang được chọn (chạy đủ tốc độ)

async function injectRafShim(wc) {
  try { await wc.executeJavaScript(RAF_SHIM_JS); } catch (e) { /* trang chưa sẵn sàng — dom-ready sau sẽ tiêm lại */ }
}

function gridVisibleNow() {
  return !!(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible() && !mainWindow.isMinimized());
}

function applyRafRates(reason) {
  if (!cpuSaverOn) return;
  const visible = gridVisibleNow();
  views.forEach((v, i) => {
    const ms = !visible ? rafHiddenMs : (i === focusedViewIndex ? 0 : rafGridMs);
    v.webContents.executeJavaScript('window.__ttpxSetRafRate && window.__ttpxSetRafRate(' + ms + ')').catch(() => {});
  });
  console.log('[multiview] Bóp nhịp vẽ (tiết kiệm CPU): ' + (visible
    ? 'lưới hiện — khung ' + (focusedViewIndex + 1) + ' đủ tốc độ, khung khác ' + rafGridMs + 'ms/khung'
    : 'ẩn nền — mọi khung ' + rafHiddenMs + 'ms/khung') + (reason ? ' (' + reason + ')' : ''));
}

let mainWindow = null;
let bubbleWindow = null;
let accountCount = 0;
let accountNames = [];
const views = [];

// v18 (Bui lệnh 06:40 ngày 2026-12-04): thêm hỗ trợ chạy 1 màn hình —
// bộ chọn số khung hiển thị 1/2/3/4/5/6 trên thanh công cụ (như IPA).
// Khung ngoài số chọn đặt bounds 0 (ẩn) nhưng vẫn chạy nền đầy đủ.
let visibleCount = 0; // 0 = chưa đặt (hiện mọi khung)
function colsForCount(n) {
  if (n === 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 5 || n === 6) return 3;
  return Math.max(1, layoutViews.cols || 2); // 4 + số khác: theo config cols
}
function layoutViews() {
  if (!mainWindow) return;
  const [w, h] = mainWindow.getContentSize();
  const shown = visibleCount > 0 ? Math.min(visibleCount, views.length) : views.length;
  const cols = Math.max(1, colsForCount(shown));
  const rows = Math.max(1, Math.ceil(shown / cols));
  const vw = Math.floor(w / cols);
  const vh = Math.floor(Math.max(0, h - TOOLBAR_H) / rows);
  views.forEach((v, i) => {
    if (i >= shown) { v.setBounds({ x: 0, y: 0, width: 0, height: 0 }); return; }
    const x = (i % cols) * vw;
    const y = TOOLBAR_H + Math.floor(i / cols) * vh;
    v.setBounds({ x, y, width: vw, height: vh });
  });
}

async function createViews(cfg) {
  layoutViews.cols = cfg.cols || 2;
  // v18: số khung hiển thị đã lưu (1/2/3/4/5/6); ngoài tập hợp lệ hoặc
  // lớn hơn số tài khoản thì hiện mọi khung.
  visibleCount = [1, 2, 3, 4, 5, 6].includes(cfg.visibleCount) && cfg.visibleCount <= cfg.accounts.length
    ? cfg.visibleCount : cfg.accounts.length;
  accountCount = cfg.accounts.length;
  accountNames = cfg.accounts.map((a, i) => a.name || ('Acc ' + (i + 1)));
  for (let i = 0; i < cfg.accounts.length; i++) {
    const acc = cfg.accounts[i];
    const partition = 'persist:acc' + (i + 1);
    const ses = session.fromPartition(partition);
    if (acc.proxy) {
      try { await ses.setProxy({ proxyRules: acc.proxy }); }
      catch (e) { console.error('[multiview] setProxy lỗi cho', acc.name, e.message); }
    }
    if (cfg.stripGameCsp !== false) installHeaderStrip(ses);

    const view = new ViewClass({
      webPreferences: {
        partition,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: false,
        // v5: preload tiêm shim bóp nhịp vẽ từ đầu tài liệu (tiết kiệm CPU).
        preload: path.join(__dirname, 'raf-shim-preload.js'),
        // Chạy nền trong nút tròn: không bóp timer/rAF khi cửa sổ chính ẩn.
        backgroundThrottling: false,
      },
    });
    mainWindow.contentView.addChildView(view);
    views.push(view);

    const wc = view.webContents;
    wc.on('dom-ready', () => {
      injectRafShim(wc).then(() => applyRafRates('khung ' + (i + 1) + ' tải xong'));
      if (isGameUrl(wc.getURL())) { injectTool(wc, i); maybeAutoLogin(wc, i); }
    });
    wc.on('did-finish-load', () => { if (isGameUrl(wc.getURL())) { injectTool(wc, i); maybeAutoLogin(wc, i); } });
    // v5: khung được bấm chọn chạy đủ tốc độ vẽ, các khung còn lại bóp nhịp.
    wc.on('focus', () => {
      if (focusedViewIndex !== i) {
        focusedViewIndex = i;
        applyRafRates('đổi khung chọn');
      }
    });
    wc.on('console-message', (_e, _level, message) => {
      if (/\[TTPX\]|\[TTPX-LOGIN\]/.test(message)) console.log('[khung ' + (i + 1) + ']', message);
    });
  }
  layoutViews();
}

function createWindow(cfg) {
  mainWindow = new BrowserWindow({
    width: 1600, height: 1000,
    title: 'Tu Tiên Pixel — Nhiều màn hình (tool v' + toolVersionInUse + ')',
    icon: path.join(__dirname, 'icon.png'),
    show: !TEST_MODE,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'toolbar-preload.js'),
    },
  });
  // Thanh công cụ trên cùng (nút "Thu nhỏ thành nút tròn"); các khung game nằm dưới thanh này.
  mainWindow.loadFile(path.join(__dirname, 'toolbar.html'), {
    query: { v: toolVersionInUse, n: String(cfg.accounts.length) },
  }).catch((e) => console.error('[multiview] Tải thanh công cụ lỗi:', e.message));
  mainWindow.on('resize', layoutViews);
  // v5: thu nhỏ/hiện lại cửa sổ → đổi nhịp vẽ mọi khung cho đỡ ngốn CPU.
  // v12: phím nổi Tool hiện/ẩn theo cửa sổ chính.
  mainWindow.on('minimize', () => { applyRafRates('thu nhỏ cửa sổ'); syncToolFloatVisibility(); });
  mainWindow.on('restore', () => { applyRafRates('hiện lại cửa sổ'); syncToolFloatVisibility(); });
  mainWindow.on('hide', () => { applyRafRates('ẩn cửa sổ'); syncToolFloatVisibility(); });
  mainWindow.on('show', () => { applyRafRates('hiện cửa sổ'); syncToolFloatVisibility(); });
  mainWindow.on('closed', () => {
    mainWindow = null;
    // Đóng cửa sổ chính là thoát hẳn — đóng luôn nút tròn để window-all-closed kích hoạt.
    if (bubbleWindow) { try { bubbleWindow.close(); } catch (e) { /* đã đóng */ } }
    if (toolFloatWindow) { try { toolFloatWindow.close(); } catch (e) { /* đã đóng */ } }
    if (hengioWindow) { try { hengioWindow.close(); } catch (e) { /* đã đóng */ } }
  });
}

// ---------- Nút tròn nổi (v3): thu lưới, acc chạy nền, menu nhanh 1–9 ----------
const MENU_W = 252;
const MENU_H = 380;
const EDGE_PEEK = 16; // phần nút còn lộ khi tự ẩn sát cạnh màn hình
// v12 (Bui lệnh 14:43 ngày 2026-12-02): phím nổi "Tool" + menu tròn chọn
// chức năng giống IPA — đủ mọi chế độ tool 2.0.89. `api` là hàm bắt đầu
// trong window.__ttpxTool (tool phơi ra); chế độ không có hàm api thì bấm
// nút tương ứng trên bảng tool (btn) qua cầu native. Áp cho tất cả các
// khung hoặc từng khung như IPA.
// v15 (Bui báo 17:02 ngày 2026-12-02 "Không thấy vận tiêu trong phím nổi"):
// Vận Tiêu đưa lên vị trí thứ 3 (ngay sau Lịch trình, Auto Farm) để thấy
// ngay ở vòng trong của menu tròn; trước đây ở vị trí 18 vòng ngoài, khó thấy.
const TOOL_MODES = [
  { mode: 'schedule', label: 'Lịch trình', api: 'startSchedule', btn: '#ttpx-sched' },
  { mode: 'autofarm', label: 'Auto Farm', api: 'startAutoFarm', btn: '#ttpx-autofarm' },
  { mode: 'phongdia', label: 'Phong Địa khu đông', api: 'startPhongDiaCrowded', btn: '#ttpx-phongdia' },
  { mode: 'thaoduoc', label: 'Farm Thảo Dược', api: 'startThaoDuocFarm', btn: '#ttpx-thaoduoc' },
  { mode: 'vantieu', label: 'Vận Tiêu', api: '', btn: '#ttpx-vt' },
  { mode: 'dc', label: 'Dược Công', api: 'startDC', btn: '#ttpx-dc' },
  { mode: 'fishing', label: 'Câu cá', api: 'startFish', btn: '#ttpx-fish' },
  { mode: 'conbang', label: 'Câu Côn Bằng', api: 'startConBang', btn: '#ttpx-conbang' },
  { mode: 'hotay', label: 'Câu cá Hồ Tây', api: 'startHoTay', btn: '#ttpx-hotay' },
  { mode: 'rua', label: 'Tổ đội farm rùa', api: 'startRua', btn: '#ttpx-rua' },
  { mode: 'huyet', label: 'Huyết Xích', api: 'startHuyet', btn: '#ttpx-hx' },
  { mode: 'boss', label: 'Căn giờ Boss', api: 'startBoss', btn: '#ttpx-bossbtn' },
  { mode: 'quest', label: 'Nhiệm vụ chính', api: 'startQuest', btn: '#ttpx-quest' },
  { mode: 'vetnut', label: 'Khe Nứt', api: 'startVetNut', btn: '#ttpx-vn' },
  { mode: 'caycap', label: 'Cày cấp tân thủ', api: 'startCayCap', btn: '#ttpx-caycap' },
  { mode: 'gachafree', label: 'Rút bí tịch miễn phí', api: 'startGachaFree', btn: '' },
  { mode: 'gather', label: 'Thu thập', api: 'startGather', btn: '#ttpx-gather' },
  { mode: 'daihoi', label: 'Đại Hội', api: 'startDaiHoi', btn: '#ttpx-dh' },
  { mode: 'chientruong', label: 'Vạn Hoang Chiến Trường', api: 'startChienTruong', btn: '#ttpx-ct' },
  { mode: 'sysach', label: 'Sỹ Sách Điện', api: 'startSySach', btn: '#ttpx-ssd' },
  { mode: 'chienbang', label: 'Tán Tu Chiến Bảng', api: '', btn: '#ttpx-cb' },
  { mode: 'tongmonchien', label: 'Tông Môn Chiến', api: '', btn: '#ttpx-tmc' },
  { mode: 'tamma', label: 'Huyền Không Cổ Viện (Tam Ma)', api: '', btn: '#ttpx-tm' },
  { mode: 'yenlang', label: 'Yên Lãng Sơn', api: '', btn: '#ttpx-yl' },
  { mode: 'hacsat', label: 'Hắc Sát Giáo', api: '', btn: '#ttpx-hsg' },
  { mode: 'huthien', label: 'Hư Thiên', api: '', btn: '#ttpx-ht' },
  { mode: 'lamlang', label: 'Bí Cảnh Lãm Làng', api: '', btn: '#ttpx-ll' },
  { mode: 'tamlo', label: 'Tam Lộ Tranh Phong', api: '', btn: '#ttpx-tl' },
  { mode: 'covat', label: 'Cổ Vật Đáy Hồ', api: '', btn: '#ttpx-cv' },
  { mode: 'giftcode', label: 'Nhập Gift Code', api: '', btn: '#ttpx-gc' },
  { mode: 'stop', label: 'Dừng', api: 'stop', btn: '#ttpx-stop' },
];
const TOOL_MODE_BY_ID = {};
TOOL_MODES.forEach((m) => { TOOL_MODE_BY_ID[m.mode] = m; });
// Tên hàm api cũ (tác vụ nhanh bản trước) → mode tương ứng.
const LEGACY_FN_TO_MODE = {
  startSchedule: 'schedule', startQuest: 'quest', startFarm: 'autofarm',
  startAutoFarm: 'autofarm', startPhongDiaCrowded: 'phongdia',
  startThaoDuocFarm: 'thaoduoc', startHuyet: 'huyet', startHoTay: 'hotay',
  startConBang: 'conbang', startDC: 'dc', startBoss: 'boss',
  startGather: 'gather', startCayCap: 'caycap', startFish: 'fishing',
  startRua: 'rua', startVetNut: 'vetnut', startDaiHoi: 'daihoi',
  startChienTruong: 'chientruong', startSySach: 'sysach',
  startGachaFree: 'gachafree', stop: 'stop',
};
const MODE_LABELS = {
  farm: 'Farm', autofarm: 'Auto Farm', phongdia: 'Phong Địa khu đông', thaoduoc: 'Farm Thảo Dược', dc: 'Dược Công', fishing: 'Câu cá', conbang: 'Câu Côn Bằng', hotay: 'Câu Hồ Tây',
  rua: 'Farm rùa', huyet: 'Huyết Xích', boss: 'Săn boss', quest: 'Nhiệm vụ chính', vetnut: 'Vết Nứt',
  schedule: 'Lịch trình', caycap: 'Cày cấp', gachafree: 'Rút bí tịch', gather: 'Thu thập',
  daihoi: 'Đại Hội', chientruong: 'Chiến Trường', sysach: 'Sỹ Sách', vantieu: 'Vận Tiêu',
  chienbang: 'Chiến Bảng', tongmonchien: 'Tông Môn Chiến', tamma: 'Tam Ma', yenlang: 'Yên Lãng Sơn',
  hacsat: 'Hắc Sát Giáo', huthien: 'Hư Thiên', lamlang: 'Lãm Làng', tamlo: 'Tam Lộ',
  covat: 'Cổ Vật Đáy Hồ', giftcode: 'Gift Code',
};

// v16 (Bui báo 18:00 + 18:02 ngày 2026-12-02: "Lệnh tổng bật chức năng ở
// ngoài app làm mà tools không làm theo" + "ấn chức năng ở ngoài app thì
// tool hiện đang khóa"):
// Nguyên nhân gốc (đọc mã tool 2.0.95/2.0.96, hàm startTool):
// 1) Hàm api __ttpxTool.startX() gọi startTool(mode) KHÔNG có {manual:true}
//    → không phải "thao tác tay": tool đang rảnh + hẹn giờ tắt (mặc định)
//    thì htDecision trả 'schedule' → tool chạy Lịch trình thay vì chức
//    năng được chọn. Chỉ nút trên bảng tool bấm mới có {manual:true}
//    (chạy ngay theo người ấn — chốt Bui 19:05 ngày 2026-12-01).
// 2) Tool đang khóa (mã khóa chưa áp/xong) thì startTool trả về im lặng —
//    cầu cũ vẫn báo ok-api nên app tưởng đã gửi, tool không chạy gì.
// 3) Cầu cũ bắn 1 lần: tool chưa nhúng xong ('notool') là mất lệnh,
//    không kiểm chứng lệnh đã áp chưa.
// Sửa: cầu mới (a) dựng bảng nếu chưa có; (b) kiểm khóa qua ô mã khóa
// (#ttpx-key-input bị disable = đã mở khóa) — đang khóa thì áp mã đã lưu
// ở app trước (applyKeyToView) rồi mới gửi lệnh; (c) ƯU TIÊN bấm nút bảng
// (thao tác tay thật), chỉ chế độ không có nút (Rút bí tịch) mới đi api
// kèm mở khung hẹn giờ tạm 00:00–23:59 rồi khôi phục cấu hình cũ;
// (d) chờ tool nhúng (thử lại khi 'notool'); (e) kiểm chứng bằng
// __ttpxTool.state() sau khi gửi, thử lại 1 lần nếu chưa chạy đúng chế độ.
function toolModeBridgeJs(m) {
  const api = /^[A-Za-z]+$/.test(m.api || '') ? m.api : '';
  const btn = /^#ttpx-[a-z0-9-]+$/.test(m.btn || '') ? m.btn : '';
  return `(() => { try {
    const t = window.__ttpxTool; if (!t) return 'notool';
    const mode = ${JSON.stringify(m.mode)};
    const btn = ${JSON.stringify(btn)};
    const api = ${JSON.stringify(api)};
    if (mode !== 'stop') {
      if (!document.querySelector('#ttpx-panel') && typeof t.buildPanel === 'function') { try { t.buildPanel(); } catch (e) {} }
      const inp = document.querySelector('#ttpx-key-input');
      // v17 (Bui báo 18:08 ngày 2026-12-02: nhấn lệnh tổng Auto Farm thì
      // mã khóa đang mở lại bị khóa lại): đọc trạng thái khóa THẬT từ
      // tool (state().keyUnlocked, tool ≥2.1.0) thay vì đoán qua ô nhập
      // — bảng dựng sau lúc boot tự mở khóa từng hiện ô nhập bật + chữ
      // "Đang khóa" cứng khiến lệnh bị kết luận locked oan, rồi áp mã/
      // bấm mở khóa lại làm khóa luôn phiên đang mở. Tool cũ không có
      // trường này thì lùi về cách đọc DOM như v16.
      let ks = null;
      try { ks = (typeof t.state === 'function') ? t.state() : null; } catch (e) {}
      if (ks && typeof ks.keyUnlocked === 'boolean') { if (!ks.keyUnlocked) return 'locked'; }
      else if (inp && !inp.disabled) return 'locked';
    }
    if (btn) {
      let b = document.querySelector(btn);
      if (!b && typeof t.buildPanel === 'function') { try { t.buildPanel(); } catch (e) {} b = document.querySelector(btn); }
      if (b) { b.click(); return 'ok-btn'; }
    }
    if (api && typeof t[api] === 'function') {
      if (mode === 'gachafree') {
        let prev = null;
        try { prev = (typeof t.htGet === 'function') ? t.htGet('gachafree') : null; } catch (e) {}
        try { if (typeof t.htSet === 'function') t.htSet('gachafree', { on: true, from: '00:00', to: '23:59' }); } catch (e) {}
        t[api]();
        let seen = false, tries = 0;
        const iv = setInterval(() => {
          tries++;
          let st = null; try { st = t.state(); } catch (e) {}
          if (st && st.running && st.mode === 'gachafree') seen = true;
          if ((seen && (!st || !st.running || st.mode !== 'gachafree')) || tries > 150) {
            clearInterval(iv);
            try { if (typeof t.htSet === 'function') t.htSet('gachafree', prev || { on: false, from: '00:00', to: '23:59' }); } catch (e) {}
          }
        }, 2000);
        return 'ok-api';
      }
      t[api](); return 'ok-api';
    }
    return 'noapi';
  } catch (e) { return 'err'; } })()`;
}
const TOOL_STATE_JS = `(() => { try { const t = window.__ttpxTool; if (!t || typeof t.state !== 'function') return 'notool'; const s = t.state(); return (s.running ? 'run' : 'idle') + ':' + (s.mode || ''); } catch (e) { return 'err'; } })()`;

// Chạy một chế độ tool trong một khung: chờ tool nhúng + mở khóa (áp mã
// đã lưu ở app khi tool đang khóa) rồi mới gửi lệnh qua cầu v16, sau đó
// kiểm chứng trạng thái thật của tool.
async function runToolModeOnView(view, index, modeId) {
  const m = TOOL_MODE_BY_ID[modeId];
  if (!view || !m) return 'err';
  const js = toolModeBridgeJs(m);
  let r = 'err';
  let keyTried = false;
  for (let attempt = 0; attempt < 8; attempt++) {
    try { r = await execWithTimeout(view.webContents, js, 4000); } catch (e) { r = 'err'; }
    if (r === 'ok-btn' || r === 'ok-api') break;
    if (r === 'locked' && !keyTried) {
      keyTried = true;
      const kr = await applyKeyToView(index).catch(() => null);
      console.log('[multiview] Lệnh ' + m.label + ' khung ' + (index + 1) + ': tool đang khóa — áp mã đã lưu ở app trước: ' + (kr ? kr.state : 'err'));
      if (!kr || kr.state !== 'unlocked') return 'locked';
      continue;
    }
    if (r !== 'notool' && r !== 'locked') break;
    await new Promise((res) => setTimeout(res, 1500));
  }
  if (r !== 'ok-btn' && r !== 'ok-api') return r;
  if (modeId === 'stop') return r;
  // Kiểm chứng: tool có thật sự chạy đúng chế độ được chọn không.
  const verify = async () => {
    await new Promise((res) => setTimeout(res, 1200));
    let st = '';
    try { st = await execWithTimeout(view.webContents, TOOL_STATE_JS, 3000); } catch (e) { st = ''; }
    return typeof st === 'string' ? st : '';
  };
  let st = await verify();
  if (st === 'run:' + modeId) return r + '-verified';
  if (st.indexOf('run:') === 0) return r + '-queued:' + st.slice(4);
  // Chưa chạy (vd khóa vừa mở xong còn race) — gửi lại 1 lần rồi kiểm lại.
  try { r = await execWithTimeout(view.webContents, js, 4000); } catch (e) { r = 'err'; }
  if (r !== 'ok-btn' && r !== 'ok-api') return r;
  st = await verify();
  if (st === 'run:' + modeId) return r + '-verified';
  if (st.indexOf('run:') === 0) return r + '-queued:' + st.slice(4);
  return r + '-unverified:' + (st || 'nostate');
}

function runToolModeOnSlots(modeId, slots) {
  const m = TOOL_MODE_BY_ID[modeId];
  if (!m) return;
  const targets = (slots && slots.length ? slots : views.map((_v, i) => i))
    .filter((i) => views[i]);
  targets.forEach((i) => {
    runToolModeOnView(views[i], i, modeId)
      .then((r) => console.log('[multiview] Chế độ ' + m.label + ' cho khung ' + (i + 1) + ': ' + r))
      .catch(() => {});
  });
  setTimeout(() => { pollBubbleStatus().catch(() => {}); }, 900);
}
// Lịch sự kiện cố định (khớp lịch trình của tool; giờ boss động — xem mục Hoạt Động trong tool).
const FIXED_EVENTS = [
  { name: 'Đại Hội', times: ['09:16', '13:16', '17:16', '20:16'] },
  { name: 'Vận Tiêu', times: ['12:00'] },
  { name: 'Côn Bằng', times: ['12:30', '19:30'] },
  { name: 'Chiến Trường', times: ['21:16'], days: [1, 5] }, // Thứ 2 + Thứ 6
  { name: 'Sỹ Sách / Hư Thiên', times: ['20:16'], days: [4] }, // Thứ 5
  { name: 'Tam Lộ', times: ['21:00'], days: [3, 0] }, // Thứ 4 + Chủ Nhật
  { name: 'Tông Môn Chiến', times: ['21:00'], days: [2, 6] }, // Thứ 3 + Thứ 7
  { name: 'Vết Nứt', times: ['22:00'] },
  { name: 'Tam Ma', times: ['22:30'] },
];

function nextEvents(now, count) {
  const out = [];
  for (let add = 0; add <= 7 && out.length < count + 4; add++) {
    for (const ev of FIXED_EVENTS) {
      for (const t of ev.times) {
        const [hh, mm] = t.split(':').map(Number);
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, hh, mm, 0, 0);
        if (ev.days && !ev.days.includes(d.getDay())) continue;
        if (d.getTime() <= now.getTime()) continue;
        out.push({ name: ev.name, at: d });
      }
    }
  }
  out.sort((a, b) => a.at - b.at);
  return out.slice(0, count).map((e) => {
    const mins = Math.round((e.at - now) / 60000);
    const inText = mins < 60 ? 'còn ' + mins + ' phút' : 'còn ' + Math.floor(mins / 60) + ' giờ ' + (mins % 60 ? (mins % 60) + ' phút' : '');
    const hh = String(e.at.getHours()).padStart(2, '0');
    const mm = String(e.at.getMinutes()).padStart(2, '0');
    return { name: e.name, time: hh + ':' + mm, inText: inText.trim() };
  });
}

function bubblePosFile() { return path.join(app.getPath('userData'), 'bubble-pos.json'); }

function loadBubblePos() {
  try {
    const p = JSON.parse(fs.readFileSync(bubblePosFile(), 'utf8'));
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) return { x: p.x, y: p.y };
  } catch (e) { /* chưa có vị trí đã lưu */ }
  return null;
}

function saveBubblePos() {
  if (!bubbleWindow || bubbleMenuOpen || bubbleEdgeHidden) return;
  const [x, y] = bubbleWindow.getPosition();
  try { fs.writeFileSync(bubblePosFile(), JSON.stringify({ x, y })); } catch (e) { /* không ghi được thì bỏ qua */ }
}

function clampBubblePos(x, y, w, h) {
  const wa = screen.getPrimaryDisplay().workArea;
  const bw = w || BUBBLE_SIZE;
  const bh = h || BUBBLE_SIZE;
  return {
    x: Math.min(Math.max(Math.round(x), wa.x), wa.x + wa.width - bw),
    y: Math.min(Math.max(Math.round(y), wa.y), wa.y + wa.height - bh),
  };
}

// ----- Trạng thái tài khoản: đọc từ tool trong từng khung (state/stats/#downed) -----
const STATUS_JS = `(() => {
  const out = { tool: false, running: false, mode: '', status: '', hp: null, downed: false, stones: null };
  try {
    const t = window.__ttpxTool;
    if (t && typeof t.state === 'function') {
      const s = t.state();
      out.tool = true;
      out.running = !!s.running;
      out.mode = s.mode || '';
      out.status = s.status || '';
      out.hp = (typeof s.hp === 'number' && isFinite(s.hp)) ? s.hp : null;
    }
  } catch (e) {}
  try {
    const d = document.querySelector('#downed');
    out.downed = !!(d && d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden');
  } catch (e) {}
  try {
    const el = document.querySelector('#ttpx-stats');
    const txt = el ? el.textContent : '';
    const m = txt.match(/Linh Thạch\\s*([+-]?\\d+)/);
    out.stones = m ? parseInt(m[1], 10) : null;
  } catch (e) {}
  return out;
})()`;

let bubbleMenuOpen = false;
let bubbleEdgeHidden = false;
let bubbleFullPos = null; // vị trí nút tròn đầy đủ gần nhất (không tính lúc ẩn cạnh/mở menu)
let lastBubbleStatus = null;
let bubblePollTimer = null;
const stuckCounts = [];

function execWithTimeout(wc, code, timeoutMs) {
  return Promise.race([
    wc.executeJavaScript(code),
    new Promise((_r, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs)),
  ]);
}

async function pollBubbleStatus() {
  const accounts = [];
  let totalStones = null;
  let runningCount = 0;
  let alertIndex = -1;
  for (let i = 0; i < views.length; i++) {
    const wc = views[i].webContents;
    const name = accountNames[i] || ('Acc ' + (i + 1));
    let s = null;
    try { s = await execWithTimeout(wc, STATUS_JS, 2500); } catch (e) { s = null; }
    if (s) stuckCounts[i] = 0;
    else if (!wc.isLoading()) stuckCounts[i] = (stuckCounts[i] || 0) + 1;
    const stuck = (stuckCounts[i] || 0) >= 2;
    const acc = {
      name,
      tool: !!(s && s.tool),
      running: !!(s && s.running),
      mode: (s && s.mode) || '',
      modeLabel: MODE_LABELS[(s && s.mode) || ''] || '',
      status: (s && s.status) || '',
      hp: s ? s.hp : null,
      downed: !!(s && s.downed),
      stuck,
      stones: s ? s.stones : null,
    };
    if (acc.running) runningCount++;
    if (acc.stones != null) totalStones = (totalStones || 0) + acc.stones;
    if ((acc.downed || acc.stuck) && alertIndex < 0) alertIndex = i;
    accounts.push(acc);
  }
  lastBubbleStatus = {
    accounts,
    runningCount,
    totalStones,
    anyAlert: alertIndex >= 0,
    alertIndex,
    events: nextEvents(new Date(), 3),
    updatedAt: Date.now(),
  };
  if (bubbleWindow && !bubbleWindow.isDestroyed()) {
    bubbleWindow.webContents.send('bubble-status', lastBubbleStatus);
  }
  // v13: dòng trạng thái thanh trên (Tool vX · N ô · Proxy: ô1,ô2...) làm mới theo nhịp này.
  notifyToolbarStatus();
  return lastBubbleStatus;
}

function startBubblePolling() {
  stopBubblePolling();
  pollBubbleStatus().catch(() => {});
  bubblePollTimer = setInterval(() => { pollBubbleStatus().catch(() => {}); }, 5000);
}

function stopBubblePolling() {
  if (bubblePollTimer) { clearInterval(bubblePollTimer); bubblePollTimer = null; }
}

function createBubbleWindow() {
  bubbleWindow = new BrowserWindow({
    width: BUBBLE_SIZE, height: BUBBLE_SIZE,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    hasShadow: false,
    show: false,
    title: 'Tu Tiên Pixel — đang chạy nền',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'bubble-preload.js'),
    },
  });
  bubbleWindow.loadFile(path.join(__dirname, 'bubble.html'), {
    query: { n: String(accountCount || '') },
  }).catch((e) => console.error('[multiview] Tải nút tròn lỗi:', e.message));
  // Vị trí: nhớ lần kéo trước (mục 9); chưa có thì góc dưới-phải vùng làm việc.
  const saved = loadBubblePos();
  const wa = screen.getPrimaryDisplay().workArea;
  const pos = clampBubblePos(
    saved ? saved.x : wa.x + wa.width - BUBBLE_SIZE - 24,
    saved ? saved.y : wa.y + wa.height - BUBBLE_SIZE - 24
  );
  bubbleFullPos = pos;
  bubbleWindow.setPosition(pos.x, pos.y);
  let saveTimer = null;
  bubbleWindow.on('move', () => {
    if (bubbleMenuOpen || bubbleEdgeHidden) return;
    const [x, y] = bubbleWindow.getPosition();
    bubbleFullPos = { x, y };
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveBubblePos, 300);
  });
  bubbleWindow.webContents.on('context-menu', () => {
    Menu.buildFromTemplate([
      { label: 'Mở lại lưới', click: () => restoreFromBubble() },
      { type: 'separator' },
      { label: 'Thoát app', click: () => app.quit() },
    ]).popup({ window: bubbleWindow });
  });
  bubbleWindow.on('closed', () => { bubbleWindow = null; stopBubblePolling(); });
}

function setBubbleMenu(open) {
  if (!bubbleWindow) return;
  bubbleMenuOpen = !!open;
  if (open) {
    if (bubbleEdgeHidden) setBubbleEdgeHidden(false);
    const [x, y] = bubbleWindow.getPosition();
    const pos = clampBubblePos(x, y, MENU_W, MENU_H);
    bubbleWindow.setBounds({ x: pos.x, y: pos.y, width: MENU_W, height: MENU_H });
    pollBubbleStatus().catch(() => {});
  } else {
    const pos = bubbleFullPos || clampBubblePos(0, 0);
    bubbleWindow.setBounds({ x: pos.x, y: pos.y, width: BUBBLE_SIZE, height: BUBBLE_SIZE });
  }
}

function setBubbleEdgeHidden(hidden) {
  if (!bubbleWindow) return;
  const wa = screen.getPrimaryDisplay().workArea;
  if (hidden) {
    if (bubbleMenuOpen) return;
    const [x, y] = bubbleWindow.getPosition();
    bubbleFullPos = { x, y };
    const centerX = x + BUBBLE_SIZE / 2;
    const toLeft = centerX < wa.x + wa.width / 2;
    bubbleEdgeHidden = true;
    bubbleWindow.setPosition(toLeft ? wa.x - (BUBBLE_SIZE - EDGE_PEEK) : wa.x + wa.width - EDGE_PEEK, y);
  } else {
    bubbleEdgeHidden = false;
    const pos = bubbleFullPos || clampBubblePos(0, 0);
    bubbleWindow.setPosition(pos.x, pos.y);
  }
}

function collapseToBubble() {
  if (!mainWindow) return;
  if (!bubbleWindow) createBubbleWindow();
  bubbleWindow.show();
  bubbleWindow.focus();
  saveBubblePos();
  // Chỉ ẨN cửa sổ chính (không đóng) → mọi khung/tài khoản vẫn chạy nền.
  mainWindow.hide();
  syncToolFloatVisibility(); // v12: ẩn phím Tool khi đã thu thành nút tròn
  startBubblePolling();
  console.log('[multiview] Đã thu lưới thành nút tròn nổi — ' + views.length + ' khung vẫn chạy nền');
}

function restoreFromBubble() {
  stopBubblePolling();
  if (bubbleWindow) {
    if (bubbleMenuOpen) setBubbleMenu(false);
    if (bubbleEdgeHidden) setBubbleEdgeHidden(false);
    bubbleWindow.hide();
  }
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
    layoutViews();
  }
  syncToolFloatVisibility(); // v12: hiện lại phím Tool trên lưới
  console.log('[multiview] Đã mở lại lưới từ nút tròn nổi');
}

function openToolPanel(index) {
  const view = views[index];
  if (!view) return;
  const wc = view.webContents;
  wc.executeJavaScript(`(() => { const f = document.querySelector('#ttpx-fab'); if (f) { f.click(); return true; } return false; })()`).catch(() => {});
  // Chớp viền khung được mở để dễ nhận ra tài khoản nào.
  wc.executeJavaScript(`(() => {
    const id = '__ttpxFlash';
    document.getElementById(id)?.remove();
    const d = document.createElement('div');
    d.id = id;
    d.style.cssText = 'position:fixed;inset:0;border:4px solid #f3d67a;pointer-events:none;z-index:2147483647;';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2000);
    return true;
  })()`).catch(() => {});
}

function openAccountFromBubble(index) {
  restoreFromBubble();
  setTimeout(() => openToolPanel(index), 350);
}

async function toggleAllAccounts() {
  const st = await pollBubbleStatus().catch(() => lastBubbleStatus);
  const anyRunning = !!(st && st.accounts.some((a) => a.running));
  // v16: đi qua cầu lệnh v16 (chờ mở khóa + bấm nút bảng + kiểm chứng)
  // thay vì gọi thẳng t.startSchedule()/t.stop() — đường cũ bị khóa im
  // lặng khi tool chưa mở khóa.
  runToolModeOnSlots(anyRunning ? 'stop' : 'schedule', null);
  console.log('[multiview] Bấm giữ nút tròn: ' + (anyRunning ? 'dừng tất cả tài khoản' : 'mở Lịch trình cho tất cả tài khoản'));
  setTimeout(() => { pollBubbleStatus().catch(() => {}); }, 900);
}

// ---------- v13 (Bui lệnh 15:03 ngày 2026-12-02): giao diện thanh trên như IPA ----------
// Mã mở khóa tool ngay trên thanh trên (như IPA v12): nhập mã 6 ký tự áp cho
// mọi khung qua đúng cơ chế mã khóa của tool (điền #ttpx-key-input + bấm
// #ttpx-key-unlock; tool tự tải key.txt từ server tool để kiểm, đúng thì tự
// nhớ trong ngày). Mã lưu bền ở config (keyCode) như IPA lưu UserDefaults.
// Chụp ô: chụp khung đang chọn bằng capturePage, lưu PNG vào thư mục Ảnh.
// Tên ô: đổi tên tài khoản của khung đang chọn (accounts[i].name) + lưu config.
// Trạng thái proxy trên dòng trạng thái: các ô đang bật proxy (ô1,ô2...) như IPA.
// Khung đang chọn = focusedViewIndex (bấm vào khung để chọn, như chạm ô ở IPA).
// ---------- v14 (Bui lệnh 15:11 ngày 2026-12-02): mã khóa tầng app đầy đủ ----------
// Áp mã xuống từng khung gồm 2 lớp: (a) ghi localStorage ttpx_key_v1 =
// {key, day} với day = đầu ngày VN (khớp vnDayStartMs/keyDayKey của tool
// 2.0.90) để keyVerifySaved của tool tự mở khi bảng dựng/tải lại; (b) nếu
// bảng tool đã có và đang khóa thì điền #ttpx-key-input + bấm
// #ttpx-key-unlock. Sau khi áp, poll #ttpx-key-status tới khi tool báo đã
// mở khóa hoặc mã sai/không còn khớp (hết hạn) — không đoán theo thời gian
// cố định. Đã lưu mã trong app thì tự áp lại mỗi lần tiêm tool (injectTool)
// như tổ đội/hẹn giờ. Mã chỉ lưu ở appCfg.keyCode trên máy này, không liên
// quan mật khẩu game.
function normalizeKeyCode(raw) {
  return String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
// Cổng lưu nghiêm ngặt (v14): trim + viết hoa, phải đúng 6 ký tự chữ/số —
// mã thừa ký tự hoặc chứa dấu cách/ký hiệu bị từ chối, không cắt ngắn thầm.
function validateKeyCodeInput(raw) {
  const code = String(raw == null ? '' : raw).trim().toUpperCase();
  return { ok: /^[A-Z0-9]{6}$/.test(code), code };
}
// Đầu ngày VN (ms) — chép đúng công thức vnDayStartMs(nowMs, 0) của tool.
function vnDayStartMsNode(nowMs) {
  const vn = new Date(nowMs + 7 * 3600 * 1000);
  return Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), 0, 0, 0) - 7 * 3600 * 1000;
}
function savedKeyCode() {
  const v = validateKeyCodeInput(appCfg && appCfg.keyCode);
  return v.ok ? v.code : '';
}
function hasSavedKeyCode() {
  return savedKeyCode() !== '';
}
// JS tiêm vào khung: ghi ttpx_key_v1 đúng ngày VN (tính bằng Date.now()
// trong khung như tool) TRƯỚC khi dựng bảng để keyVerifySaved thấy mã đã
// nhớ, rồi điền + bấm mở khóa nếu bảng đang khóa. Mã đã qua cổng
// ^[A-Z0-9]{6}$ ở tiến trình chính nên nội suy chuỗi an toàn.
const KEY_APPLY_JS = (code) => `(() => {
  try {
    var a = window.__ttpxTool;
    if (!a) return 'notool';
    var code = ${JSON.stringify(code)};
    // v16 (Bui báo 18:03 ngày 2026-12-02: tool đã mở khóa mà lệnh app làm
    // thành đang khóa): tool ĐÃ mở khóa thì trả 'already' NGAY, không ghi
    // đè localStorage ttpx_key_v1 (mã lưu ở app có thể cũ hơn mã người
    // chơi đã nhập tay trong bảng — ghi đè là lần tải sau tool kiểm mã cũ
    // không khớp → khóa lại) và không bấm Mở khóa lại (ttpxKeyUnlock sai
    // mã là đặt keyUnlocked=false, khóa luôn phiên đang mở).
    if (!document.querySelector('#ttpx-panel')) { try { a.buildPanel(); } catch (e) {} }
    // v17 (Bui báo 18:08 ngày 2026-12-02): đọc trạng thái khóa THẬT từ
    // tool (state().keyUnlocked, tool ≥2.1.0) trước khi đụng mã khóa —
    // DOM bảng có thể chưa đồng bộ (bảng dựng sau lúc boot tự mở khóa
    // từng hiện "Đang khóa" cứng). Tool cũ không có trường này thì lùi
    // về cách đọc DOM như v16.
    var apiSt = null;
    try { apiSt = (typeof a.state === 'function') ? a.state() : null; } catch (e) {}
    if (apiSt && apiSt.keyUnlocked === true) return 'already';
    var inp0 = document.querySelector('#ttpx-key-input');
    if (inp0 && inp0.disabled) return 'already';
    var nowMs = Date.now();
    var vn = new Date(nowMs + 7 * 3600 * 1000);
    var day = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), 0, 0, 0) - 7 * 3600 * 1000;
    var seeded = false;
    // v17: giữ nguyên bản ghi cũ nếu cùng mã + cùng ngày VN — ghi đè
    // {key,day} làm mất cờ verified:true của tool, lần tiêm sau tool
    // phải kiểm lại server (đường verify) thay vì mở ngay.
    var keep = false;
    try {
      var old = JSON.parse(localStorage.getItem('ttpx_key_v1') || 'null');
      if (old && String(old.key || '').trim().toUpperCase() === code && old.day === day) keep = true;
    } catch (e) {}
    if (keep) seeded = true;
    else { try { localStorage.setItem('ttpx_key_v1', JSON.stringify({ key: code, day: day })); seeded = true; } catch (e) {} }
    var inp = document.querySelector('#ttpx-key-input');
    var btn = document.querySelector('#ttpx-key-unlock');
    if (!inp || !btn) return 'nopanel';
    if (inp.disabled) return 'already';
    inp.value = code;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    btn.click();
    return seeded ? 'clicked' : 'clicked-noseed';
  } catch (e) { return 'err'; }
})()`;
const KEY_STATUS_JS = `(() => { var el = document.querySelector('#ttpx-key-status'); return el ? (el.textContent || '').trim() : ''; })()`;
// Phân loại dòng trạng thái mã khóa của tool (nguyên văn tool 2.0.90):
// 'Đã mở khóa hôm nay...' / 'Mã sai — ...' / 'Mã đã nhớ không còn khớp...'
// / 'Không tải được mã ngày...' / 'Đang kiểm tra...' / 'Đang khóa — ...'.
function classifyKeyStatus(text) {
  const t = String(text || '');
  if (!t) return 'nopanel';
  if (t.indexOf('Đã mở khóa') >= 0) return 'unlocked';
  if (t.indexOf('Mã sai') >= 0) return 'wrong';
  if (t.indexOf('không còn khớp') >= 0) return 'expired';
  if (t.indexOf('Không tải được') >= 0) return 'server-error';
  if (t.indexOf('Đang kiểm tra') >= 0) return 'checking';
  if (t.indexOf('đúng 6 ký tự') >= 0) return 'wrong';
  if (t.indexOf('Đang khóa') >= 0) return 'locked';
  return 'unknown';
}
const KEY_TERMINAL_STATES = new Set(['unlocked', 'wrong', 'expired', 'server-error']);
// Poll trạng thái mã khóa của 1 khung tới khi có kết luận (mở/sai/hết hạn/
// lỗi tải mã ngày) hoặc hết hạn chờ — tool kiểm mã qua mạng nên không dùng
// sleep cố định như v13.
async function pollKeyStatus(view, timeoutMs = 15000, intervalMs = 1000) {
  const deadline = Date.now() + timeoutMs;
  let last = { state: 'nopanel', text: '' };
  for (;;) {
    let t = '';
    try { t = await execWithTimeout(view.webContents, KEY_STATUS_JS, 2000); } catch (e) { t = ''; }
    last = { state: classifyKeyStatus(t), text: typeof t === 'string' ? t : '' };
    if (KEY_TERMINAL_STATES.has(last.state)) return last;
    if (Date.now() >= deadline) return last;
    await new Promise((res) => setTimeout(res, intervalMs));
  }
}
async function applyKeyCodeToView(view, code) {
  if (!view) return { result: 'err', state: 'nopanel', text: '' };
  let r = 'err';
  for (let attempt = 0; attempt < 6; attempt++) {
    try { r = await execWithTimeout(view.webContents, KEY_APPLY_JS(code), 3000); } catch (e) { r = 'err'; }
    if (r !== 'notool' && r !== 'nopanel') break;
    await new Promise((res) => setTimeout(res, 2000));
  }
  const polled = await pollKeyStatus(view);
  return { result: r || 'err', state: polled.state, text: polled.text };
}
// Áp mã đã lưu cho 1 khung theo chỉ số (dùng khi tiêm tool) — cùng mẫu
// applyHengioToView/applyPartyToView.
async function applyKeyToView(index) {
  const view = views[index];
  const name = (appCfg && appCfg.accounts[index] && appCfg.accounts[index].name) || ('Acc ' + (index + 1));
  if (!view) return { index, name, message: 'khung chưa mở', state: 'nopanel' };
  const code = savedKeyCode();
  if (!code) return { index, name, message: 'chưa lưu mã khóa trong app', state: 'nocode' };
  const r = await applyKeyCodeToView(view, code);
  const message = r.state === 'unlocked' ? 'mã khóa đã mở'
    : r.state === 'wrong' ? 'mã sai — nhập mã mới của hôm nay'
    : r.state === 'expired' ? 'mã đã hết hạn/không còn khớp mã ngày — nhập mã mới'
    : r.state === 'server-error' ? 'không tải được mã ngày từ server — thử lại sau'
    : 'mã khóa chưa mở được (' + r.state + ')';
  console.log('[multiview] Tự áp mã khóa khung ' + (index + 1) + ' (' + name + '): ' + r.result + ' → ' + r.state);
  readKeyStates().then((states) => notifyKeyStatus(summarizeKeyStates(states))).catch(() => {});
  return { index, name, message, state: r.state };
}
async function readKeyStates() {
  return Promise.all(views.map(async (v, i) => {
    let t = '';
    try { t = await execWithTimeout(v.webContents, KEY_STATUS_JS, 2000); } catch (e) { t = ''; }
    return { index: i, state: classifyKeyStatus(t), text: typeof t === 'string' ? t : '' };
  }));
}
async function readKeyUnlocked() {
  const states = await readKeyStates();
  return states.some((s) => s.state === 'unlocked');
}
// Tổng hợp trạng thái mã khóa cho thanh trên: chưa nhập mã / đã mở N khung /
// mã sai-hết hạn (state: nocode|unlocked|partial|wrong|locked).
function summarizeKeyStates(states) {
  const total = states.length;
  const unlockedCount = states.filter((s) => s.state === 'unlocked').length;
  const wrongCount = states.filter((s) => s.state === 'wrong' || s.state === 'expired').length;
  const hasCode = hasSavedKeyCode();
  let state = 'locked';
  if (!hasCode) state = 'nocode';
  else if (total > 0 && unlockedCount === total) state = 'unlocked';
  else if (unlockedCount > 0) state = 'partial';
  else if (wrongCount > 0) state = 'wrong';
  return { hasCode, total, unlockedCount, wrongCount, state, unlocked: unlockedCount > 0 };
}
function notifyKeyStatus(summary) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('key-status', summary);
  }
}
function toolbarStatusText() {
  const shown = visibleCount > 0 ? Math.min(visibleCount, accountCount) : accountCount;
  let text = 'Tool v' + toolVersionInUse + ' · ' + (shown < accountCount ? shown + '/' + accountCount : accountCount) + ' ô';
  const proxied = (appCfg ? appCfg.accounts : [])
    .map((a, i) => (accountProxyMode(a) !== 'off' ? 'ô' + (i + 1) : null))
    .filter(Boolean);
  if (proxied.length) text += ' · Proxy: ' + proxied.join(',');
  return text;
}
function notifyToolbarStatus() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('toolbar-status', {
      text: toolbarStatusText(),
      toolVersion: toolVersionInUse,
      count: accountCount,
    });
  }
}
ipcMain.handle('key-apply', async (_e, p) => {
  const v = validateKeyCodeInput(p && p.code);
  if (!v.ok) return { ok: false, message: 'Mã khóa phải gồm đúng 6 ký tự chữ/số (không dấu cách/ký hiệu) — chưa lưu' };
  const code = v.code;
  if (appCfg) { appCfg.keyCode = code; saveConfig(); }
  const applied = await Promise.all(views.map((view) => applyKeyCodeToView(view, code)));
  const states = applied.map((r, i) => ({ index: i, state: r.state, text: r.text }));
  const summary = summarizeKeyStates(states);
  console.log('[multiview] Lưu + áp mã khóa cho ' + views.length + ' khung: '
    + applied.map((r) => r.result + ':' + r.state).join(',')
    + ' — đã mở ' + summary.unlockedCount + '/' + summary.total);
  notifyKeyStatus(summary);
  return { ok: true, results: applied.map((r) => r.result), summary };
});
ipcMain.handle('key-status-read', async () => {
  const states = await readKeyStates();
  return Object.assign(summarizeKeyStates(states), { states });
});
ipcMain.handle('key-saved', () => ({ code: (appCfg && appCfg.keyCode) || '' }));
ipcMain.handle('screenshot-selected', async () => {
  const view = views[focusedViewIndex];
  if (!view) return { ok: false, message: 'chưa có khung nào' };
  try {
    const img = await view.webContents.capturePage();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const dir = app.getPath('pictures');
    const file = path.join(dir, 'tutienpixel-o' + (focusedViewIndex + 1) + '-' + stamp + '.png');
    fs.writeFileSync(file, img.toPNG());
    console.log('[multiview] Đã chụp khung ' + (focusedViewIndex + 1) + ' → ' + file);
    return { ok: true, file };
  } catch (e) {
    return { ok: false, message: e.message };
  }
});
ipcMain.handle('rename-selected', (_e, p) => {
  const name = String((p && p.name) || '').replace(/\s+/g, ' ').trim();
  if (!appCfg || !appCfg.accounts[focusedViewIndex]) return { ok: false, message: 'chưa có khung nào' };
  if (!name) return { ok: false, message: 'tên trống — chưa đổi' };
  appCfg.accounts[focusedViewIndex].name = name;
  accountNames[focusedViewIndex] = name;
  const ok = saveConfig();
  console.log('[multiview] Đổi tên khung ' + (focusedViewIndex + 1) + ' → ' + name);
  notifyToolbarStatus();
  return { ok, name, index: focusedViewIndex };
});
ipcMain.handle('reload-all', () => {
  views.forEach((v) => { try { v.webContents.reload(); } catch (e) { /* khung đã đóng */ } });
  return { ok: true };
});
ipcMain.handle('toolbar-status-get', () => ({ text: toolbarStatusText(), toolVersion: toolVersionInUse, count: accountCount }));
// v18: bộ chọn số khung hiển thị 1/2/3/4/5/6 (như IPA) — lưu bền vào
// config (visibleCount); khung ngoài số chọn ẩn (bounds 0) vẫn chạy nền.
ipcMain.handle('visible-count-get', () => ({
  visibleCount: visibleCount > 0 ? Math.min(visibleCount, views.length) : views.length,
  total: views.length,
  options: [1, 2, 3, 4, 5, 6].filter((n) => n <= views.length),
}));
ipcMain.handle('visible-count-set', (_e, p) => {
  const n = Number(p && p.count);
  if (![1, 2, 3, 4, 5, 6].includes(n) || n > views.length) {
    return { ok: false, message: 'số khung không hợp lệ (chọn 1/2/3/4/5/6 và không quá số tài khoản)' };
  }
  visibleCount = n;
  if (appCfg) { appCfg.visibleCount = n; saveConfig(); }
  if (focusedViewIndex >= n) focusedViewIndex = 0;
  layoutViews();
  notifyToolbarStatus();
  console.log('[multiview] Số khung hiển thị: ' + n + '/' + views.length + ' (khung ẩn vẫn chạy nền)');
  return { ok: true, visibleCount: n, total: views.length };
});
ipcMain.on('collapse-to-bubble', () => collapseToBubble());
ipcMain.on('update-tool-now', () => {
  // Nút "Cập nhật tool" trên thanh công cụ: kiểm ngay (bỏ throttle), có bản mới
  // thì áp cho mọi khung + báo phiên bản về thanh công cụ qua kênh 'tool-update'.
  notifyToolbarToolUpdate({ status: 'checking', version: toolVersionInUse, reason: 'manual', at: Date.now() });
  checkToolUpdateNow({ force: true, reason: 'manual' }).catch(() => {});
});
ipcMain.on('create-desktop-shortcut', () => {
  const ok = ensureDesktopShortcut(true);
  notifyToolbarToolUpdate({ status: ok ? 'shortcut-ok' : 'shortcut-fail', version: toolVersionInUse, reason: 'manual', at: Date.now() });
});
// v6: cửa sổ Proxy + IPC đọc/áp/kiểm/tìm proxy từng tài khoản.
// v11: thêm danh sách proxy riêng (dán nhiều dòng, ưu tiên trước proxy free),
// nút gán proxy cho MỌI tài khoản 1 lần + nút tắt proxy mọi tài khoản.
// v19: cửa sổ Tài khoản + IPC kho tài khoản/tự đăng nhập từng khung.
ipcMain.on('open-accounts-window', () => openAccountsWindow());
ipcMain.handle('accounts-get', () => ({
  accounts: AccountStore.publicList(app.getPath('userData'), views.length || (appCfg ? appCfg.accounts.length : 0), accountNames),
  encryptionBackend: AccountStore.encryptionBackend(),
}));
ipcMain.handle('accounts-set', (_e, p) => {
  const index = Number(p && p.index);
  if (!Number.isInteger(index) || index < 0 || index >= (appCfg ? appCfg.accounts.length : 0)) {
    return { ok: false, message: 'khung không hợp lệ' };
  }
  const user = String((p && p.user) || '').trim();
  if (!user) return { ok: false, message: 'chưa nhập đạo hiệu' };
  const r = AccountStore.setForFrame(app.getPath('userData'), index, {
    user,
    pass: p && p.pass != null ? String(p.pass) : '',
    auto: !p || p.auto !== false,
  });
  if (!r.ok) return r;
  const cred = AccountStore.getForFrame(app.getPath('userData'), index);
  if (!cred || !cred.pass) return { ok: false, message: 'chưa có mật khẩu cho khung này — nhập mật khẩu rồi lưu lại' };
  // Lưu xong: khung đang ở trang game thì tự đăng nhập ngay (không chờ mở lại app).
  delete autoLoginFailedAt[index];
  const view = views[index];
  if (view && isGameUrl(view.webContents.getURL())) {
    view.webContents.executeJavaScript('window.__ttpxAutoLoginStarted = false;').catch(() => {});
    maybeAutoLogin(view.webContents, index).catch(() => {});
  }
  console.log('[multiview] Đã lưu tài khoản khung ' + (index + 1) + ' (' + user + ', tự đăng nhập ' + (cred.auto ? 'BẬT' : 'TẮT') + ')');
  return { ok: true };
});
ipcMain.handle('accounts-clear', (_e, p) => {
  const index = Number(p && p.index);
  if (!Number.isInteger(index) || index < 0 || index >= (appCfg ? appCfg.accounts.length : 0)) {
    return { ok: false, message: 'khung không hợp lệ' };
  }
  AccountStore.clearForFrame(app.getPath('userData'), index);
  delete autoLoginFailedAt[index];
  console.log('[multiview] Đã xoá tài khoản đã lưu của khung ' + (index + 1));
  return { ok: true };
});
ipcMain.on('open-proxy-window', () => openProxyWindow());
ipcMain.handle('proxy-get', () => ({
  accounts: (appCfg ? appCfg.accounts : []).map((a, i) => publicAccount(a, i)),
  customProxies: (appCfg && appCfg.customProxies) || '',
  customCount: customProxyList().length,
}));
ipcMain.handle('proxy-custom-save', (_e, p) => {
  if (!appCfg) return { ok: false, message: 'chưa đọc được config' };
  const text = String((p && p.text) || '');
  appCfg.customProxies = text;
  const count = customProxyList().length;
  if (!saveConfig()) return { ok: false, message: 'không ghi được config' };
  console.log('[multiview] Đã lưu danh sách proxy riêng: ' + count + ' proxy hợp lệ');
  return { ok: true, count };
});
// 1 nút: mọi tài khoản chuyển sang Tự động + mỗi acc một proxy sống khác nhau
// (danh sách riêng trước, thiếu mới lấy proxy công khai). Acc nào không tìm
// được proxy sống thì giữ mạng trực tiếp nhưng vẫn ở chế độ Tự động để nhịp
// kiểm 5 phút tự tìm tiếp.
let proxyAssignAllBusy = false;
ipcMain.handle('proxy-assign-all', async () => {
  if (!appCfg) return { ok: false, message: 'chưa đọc được config' };
  if (proxyAssignAllBusy) return { ok: false, message: 'đang gán proxy, chờ xong đã' };
  proxyAssignAllBusy = true;
  try {
    const n = appCfg.accounts.length;
    console.log('[multiview] Gán proxy cho mọi tài khoản (' + n + ' acc)…');
    const found = await ProxyPool.findLiveProxies(n, {
      custom: customProxyList(),
      log: (m) => console.log('[multiview]', m),
    }).catch(() => []);
    const results = [];
    for (let i = 0; i < n; i++) {
      const f = found[i];
      if (f) {
        const r = await applyAccountProxy(i, {
          proxy: ProxyPool.proxyRule(f.proxy),
          proxyMode: 'auto',
          proxyExitIp: f.exitIp || '',
          proxyLatencyMs: f.latencyMs,
          proxyUpdatedAt: Date.now(),
        });
        results.push({ index: i, ok: !!r.ok, proxy: ProxyPool.proxyRule(f.proxy), latencyMs: f.latencyMs, exitIp: f.exitIp || '' });
      } else {
        // Chưa có proxy sống cho acc này: bật Tự động (giữ proxy cũ nếu còn)
        // để nhịp kiểm định kỳ tự tìm tiếp, không ép về trực tiếp.
        const acc = appCfg.accounts[i];
        acc.proxyMode = 'auto';
        acc.proxyUpdatedAt = Date.now();
        saveConfig();
        results.push({ index: i, ok: false, proxy: acc.proxy || '', message: 'chưa tìm được proxy sống — nhịp kiểm 5 phút sẽ tự tìm tiếp' });
      }
    }
    const okCount = results.filter((r) => r.ok).length;
    console.log('[multiview] Gán proxy mọi acc xong: ' + okCount + '/' + n + ' acc có proxy sống');
    return {
      ok: okCount > 0,
      results,
      accounts: appCfg.accounts.map((a, i) => publicAccount(a, i)),
      message: okCount === n ? '' : ('mới gán được ' + okCount + '/' + n + ' acc — acc còn lại nhịp kiểm 5 phút tự tìm tiếp'),
    };
  } finally {
    proxyAssignAllBusy = false;
  }
});
// 1 nút: tắt proxy mọi tài khoản, về mạng trực tiếp.
ipcMain.handle('proxy-off-all', async () => {
  if (!appCfg) return { ok: false, message: 'chưa đọc được config' };
  const results = [];
  for (let i = 0; i < appCfg.accounts.length; i++) {
    const r = await applyAccountProxy(i, { proxy: '', proxyMode: 'off', proxyExitIp: '', proxyLatencyMs: null, proxyUpdatedAt: Date.now() });
    results.push({ index: i, ok: !!r.ok });
  }
  console.log('[multiview] Đã tắt proxy mọi tài khoản — về mạng trực tiếp');
  return { ok: true, results, accounts: appCfg.accounts.map((a, i) => publicAccount(a, i)) };
});
ipcMain.handle('proxy-apply', async (_e, p) => {
  if (!p) return { ok: false, message: 'thiếu dữ liệu' };
  const index = Number(p.index) || 0;
  const mode = p.mode === 'manual' || p.mode === 'auto' ? p.mode : 'off';
  if (mode === 'off') {
    return applyAccountProxy(index, { proxy: '', proxyMode: 'off', proxyExitIp: '', proxyLatencyMs: null, proxyUpdatedAt: Date.now() });
  }
  const parsed = ProxyPool.parseProxy(p.rule || '');
  if (!parsed) return { ok: false, message: 'proxy không đúng dạng — ví dụ: socks5://1.2.3.4:1080 hoặc 1.2.3.4:8080' };
  return applyAccountProxy(index, {
    proxy: ProxyPool.proxyRule(parsed),
    proxyMode: mode,
    proxyUpdatedAt: Date.now(),
  });
});
ipcMain.handle('proxy-test', async (_e, p) => {
  if (!p) return { ok: false, message: 'thiếu dữ liệu' };
  const parsed = ProxyPool.parseProxy(p.rule || '');
  if (!parsed) return { ok: false, message: 'proxy không đúng dạng — ví dụ: socks5://1.2.3.4:1080 hoặc 1.2.3.4:8080' };
  const latency = await ProxyPool.testProxy(parsed, 6000).catch(() => null);
  if (latency == null) return { ok: false, message: 'không kết nối được tới trang game + máy chủ WebSocket qua proxy này' };
  const ip = await ProxyPool.exitIp(parsed).catch(() => null);
  return { ok: true, latencyMs: latency, exitIp: ip, rule: ProxyPool.proxyRule(parsed) };
});
ipcMain.handle('proxy-find-auto', async (_e, p) => {
  const index = Number(p && p.index) || 0;
  const usedKeys = (appCfg ? appCfg.accounts : [])
    .filter((a, j) => j !== index && a.proxy)
    .map((a) => { const pr = ProxyPool.parseProxy(a.proxy); return pr ? ProxyPool.proxyKey(pr) : ''; })
    .filter(Boolean);
  const found = await ProxyPool.findLiveProxy(usedKeys, (m) => console.log('[multiview]', m), customProxyList()).catch(() => null);
  if (!found) return { ok: false, message: 'chưa tìm được proxy sống (danh sách riêng + công khai) — thử lại sau' };
  return { ok: true, rule: ProxyPool.proxyRule(found.proxy), latencyMs: found.latencyMs, exitIp: found.exitIp };
});
// v6: tự cập nhật phần mềm qua server.
ipcMain.handle('app-update-check', () => checkAppUpdateNow('manual'));

// ---------- Tổ đội rùa (v7) ----------
// Cài đặt lưu trong config: appCfg.ruaParty = { names: 'a, b', zone: 12 (0 = tự
// động vắng nhất) } + accounts[i].ruaRole = 'leader'|'member'|'auto'. Bắt đầu:
// áp xuống tool trong từng khung qua window.__ttpxTool (ruaNamesSet + ruaRoleSet
// + ruaZoneSet + ruaRallySet('village') + startRua) — tool tự tập hợp điểm neo
// làng Khu 15 cạnh NPC Vạn Bảo Phường mời nhau, đủ đội qua Miếu Ông Trường Con
// vào đúng khu farm. Tool chưa sẵn sàng thì thử lại tối đa 6 lần cách 2 giây.
let ruaWindow = null;
function openRuaWindow() {
  if (ruaWindow && !ruaWindow.isDestroyed()) { ruaWindow.focus(); return; }
  ruaWindow = new BrowserWindow({
    width: 560,
    height: 640,
    title: 'Tổ đội rùa — Tu Tiên Pixel',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'rua-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  ruaWindow.loadFile(path.join(__dirname, 'rua.html')).catch((e) => console.error('[multiview] Tải cửa sổ Tổ đội rùa lỗi:', e.message));
  ruaWindow.on('closed', () => { ruaWindow = null; });
}

function ruaRoleOf(acc, i) {
  const v = acc && acc.ruaRole;
  if (v === 'leader' || v === 'member' || v === 'auto') return v;
  return i === 0 ? 'leader' : 'member';
}

function ruaPartyCfg() {
  const rp = (appCfg && appCfg.ruaParty) || {};
  const zone = Number(rp.zone);
  return {
    names: typeof rp.names === 'string' ? rp.names : '',
    zone: (Number.isFinite(zone) && zone >= 0 && zone <= 20) ? Math.floor(zone) : 12,
  };
}

function saveRuaSettings(p) {
  if (!appCfg || !p) return { ok: false, message: 'thiếu dữ liệu' };
  const zone = Number(p.zone);
  appCfg.ruaParty = {
    // v8: chuẩn hóa danh sách tên (tối đa 5, bỏ trùng) dùng chung với cửa sổ
    // Cài đặt tổ đội — tool cũng tự cắt ở RUA_NAMES_MAX khi đọc.
    names: parsePartyNames(p.names).join(', '),
    zone: (Number.isFinite(zone) && zone >= 0 && zone <= 20) ? Math.floor(zone) : 12,
  };
  const roles = Array.isArray(p.roles) ? p.roles : [];
  appCfg.accounts.forEach((acc, i) => {
    const v = roles[i];
    if (v === 'leader' || v === 'member' || v === 'auto') acc.ruaRole = v;
  });
  return saveConfig() ? { ok: true } : { ok: false, message: 'không ghi được config' };
}

const RUA_APPLY_JS = (names, role, zone) => `(() => {
  const t = window.__ttpxTool;
  if (!t || typeof t.startRua !== 'function') return 'tool-chua-san-sang';
  try {
    if (typeof t.ruaNamesSet === 'function') t.ruaNamesSet(${JSON.stringify(names)});
    if (typeof t.ruaRoleSet === 'function') t.ruaRoleSet(${JSON.stringify(role)});
    if (typeof t.ruaZoneSet === 'function') t.ruaZoneSet(${JSON.stringify(zone)});
    if (typeof t.ruaRallySet === 'function') t.ruaRallySet('village');
    // v16: bắt đầu qua nút bảng #ttpx-rua (thao tác tay thật) thay vì
    // t.startRua() (không manual → hẹn giờ tắt là chuyển Lịch trình);
    // tool đang khóa thì báo 'locked' để app áp mã đã lưu trước.
    if (!document.querySelector('#ttpx-panel') && typeof t.buildPanel === 'function') { try { t.buildPanel(); } catch (e) {} }
    const inp = document.querySelector('#ttpx-key-input');
    if (inp && !inp.disabled) return 'locked';
    const b = document.querySelector('#ttpx-rua');
    if (b) { b.click(); return 'da-bat-dau'; }
    t.startRua();
    return 'da-bat-dau';
  } catch (e) { return 'loi:' + e.message; }
})()`;

async function applyRuaToView(index, names, role, zone) {
  const view = views[index];
  const name = (appCfg.accounts[index] && appCfg.accounts[index].name) || ('Acc ' + (index + 1));
  if (!view) return { index, name, message: 'khung chưa mở' };
  let keyTried = false;
  for (let attempt = 0; attempt < 6; attempt++) {
    let res = null;
    try { res = await execWithTimeout(view.webContents, RUA_APPLY_JS(names, role, zone), 3000); } catch (e) { res = null; }
    if (res === 'da-bat-dau') return { index, name, message: 'đã bắt đầu tổ đội rùa (vai ' + role + ')' };
    if (typeof res === 'string' && res.indexOf('loi:') === 0) return { index, name, message: res };
    if (res === 'locked' && !keyTried) {
      keyTried = true;
      const kr = await applyKeyToView(index).catch(() => null);
      if (!kr || kr.state !== 'unlocked') return { index, name, message: 'tool đang khóa — áp mã đã lưu chưa mở được (' + (kr ? kr.state : 'err') + '), nhập mã mới ở app' };
      continue;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return { index, name, message: 'tool chưa sẵn sàng sau 6 lần thử — mở khóa mã ngày trong bảng Tool rồi bấm Bắt đầu lại' };
}

ipcMain.on('open-rua-window', () => openRuaWindow());
ipcMain.handle('rua-get', () => ({
  ...ruaPartyCfg(),
  accounts: (appCfg ? appCfg.accounts : []).map((a, i) => ({
    name: a.name || ('Acc ' + (i + 1)),
    ruaRole: ruaRoleOf(a, i),
  })),
}));
ipcMain.handle('rua-save', (_e, p) => saveRuaSettings(p));
ipcMain.handle('rua-start', async (_e, p) => {
  const saved = saveRuaSettings(p);
  if (!saved.ok) return saved;
  const { names, zone } = ruaPartyCfg();
  const results = [];
  for (let i = 0; i < views.length; i++) {
    results.push(await applyRuaToView(i, names, ruaRoleOf(appCfg.accounts[i], i), zone));
  }
  console.log('[multiview] Tổ đội rùa: ' + results.map((r) => 'khung ' + (r.index + 1) + ' ' + r.message).join('; '));
  return { ok: true, results };
});
ipcMain.handle('rua-stop-all', () => {
  for (const v of views) {
    v.webContents.executeJavaScript(`(() => { const t = window.__ttpxTool; if (t && typeof t.stop === 'function') { t.stop(); return true; } return false; })()`).catch(() => {});
  }
  return { ok: true };
});

// ---------- Cài đặt tổ đội dùng chung (v8) ----------
// Cùng một cài đặt với Tổ đội rùa ở trên (appCfg.ruaParty.names +
// accounts[i].ruaRole) — tool đọc qua ruaPartyPlan() cho Auto Farm (v2.0.58:
// có danh sách tên thì tới điểm mời nhau ô (11,21) làng Khu 15 tập hợp đủ đội
// mới qua khu farm, dồn đánh chung một con), Lịch trình, Yên Lãng, Huyết
// Xích và Tổ đội rùa. Khác cửa sổ Tổ đội rùa: ở đây chỉ LƯU + ÁP cài đặt
// xuống tool (ruaNamesSet + ruaRoleSet, ghi localStorage ttpx_rua_names_v1 /
// ttpx_rua_role_v1 trong từng khung), KHÔNG bắt đầu chế độ nào — người dùng
// tự bấm Auto Farm/Lịch trình/Tổ đội rùa sau. Danh sách tên tối đa 5 (khớp
// RUA_NAMES_MAX của tool), trùng tên bị loại. Khu farm trong miếu (zone) chỉ
// cửa sổ Tổ đội rùa sửa — lưu ở đây giữ nguyên zone đã lưu.
const PARTY_NAMES_MAX = 5;

function parsePartyNames(str) {
  const out = [];
  const seen = new Set();
  String(str || '').split(/[,;\n]/).forEach((s) => {
    const t = s.replace(/\s+/g, ' ').trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    if (out.length < PARTY_NAMES_MAX) out.push(t);
  });
  return out;
}

function hasSavedPartySettings() {
  if (!appCfg) return false;
  if (parsePartyNames(ruaPartyCfg().names).length) return true;
  return (appCfg.accounts || []).some((a) => a && (a.ruaRole === 'leader' || a.ruaRole === 'member' || a.ruaRole === 'auto'));
}

function savePartySettings(p) {
  if (!appCfg || !p) return { ok: false, message: 'thiếu dữ liệu' };
  const names = parsePartyNames(p.names).join(', ');
  appCfg.ruaParty = { names, zone: ruaPartyCfg().zone };
  const roles = Array.isArray(p.roles) ? p.roles : [];
  appCfg.accounts.forEach((acc, i) => {
    const v = roles[i];
    if (v === 'leader' || v === 'member' || v === 'auto') acc.ruaRole = v;
  });
  // v9: Hẹn giờ đi kèm payload của cửa sổ Cài đặt tổ đội — chỉ ghi khi payload
  // có trường hengio (lượt khôi phục test/cửa sổ cũ không gửi thì giữ nguyên).
  if (p.hengio && typeof p.hengio === 'object') {
    appCfg.hengio = normHengioMap(p.hengio);
  }
  return saveConfig() ? { ok: true, names, hengio: hengioCfg() } : { ok: false, message: 'không ghi được config' };
}

const PARTY_APPLY_JS = (names, role) => `(() => {
  const t = window.__ttpxTool;
  if (!t || typeof t.ruaNamesSet !== 'function' || typeof t.ruaRoleSet !== 'function') return 'tool-chua-san-sang';
  try {
    const applied = t.ruaNamesSet(${JSON.stringify(names)});
    t.ruaRoleSet(${JSON.stringify(role)});
    const back = (typeof t.ruaNamesGet === 'function') ? t.ruaNamesGet() : applied;
    return 'da-ap:' + (Array.isArray(back) ? back.join(', ') : '');
  } catch (e) { return 'loi:' + e.message; }
})()`;

async function applyPartyToView(index) {
  const view = views[index];
  const name = (appCfg.accounts[index] && appCfg.accounts[index].name) || ('Acc ' + (index + 1));
  if (!view) return { index, name, message: 'khung chưa mở' };
  const { names } = ruaPartyCfg();
  const role = ruaRoleOf(appCfg.accounts[index], index);
  for (let attempt = 0; attempt < 6; attempt++) {
    let res = null;
    try { res = await execWithTimeout(view.webContents, PARTY_APPLY_JS(names, role), 3000); } catch (e) { res = null; }
    if (typeof res === 'string' && res.indexOf('da-ap:') === 0) {
      const back = res.slice('da-ap:'.length);
      return { index, name, message: 'đã áp (vai ' + role + ', tên: ' + (back || 'trống — farm một mình') + ')' };
    }
    if (typeof res === 'string' && res.indexOf('loi:') === 0) return { index, name, message: res };
    await new Promise((r) => setTimeout(r, 2000));
  }
  return { index, name, message: 'tool chưa sẵn sàng sau 6 lần thử — chờ khung tải xong rồi bấm Áp dụng lại' };
}

// ---------- Hẹn giờ theo từng chức năng (v9, tool v2.0.60) ----------
// Cùng cửa sổ Cài đặt tổ đội: chọn khung giờ Từ–đến (giờ VN) + bật/tắt từng
// chức năng, lưu bền appCfg.hengio = { mode: { on, from, to } } (dùng chung
// mọi khung) + áp xuống tool trong từng khung qua window.__ttpxTool.htSet
// (ghi localStorage ttpx_hengio_v1 của khung đó) — tool tự quyết chạy/chờ
// qua htDecision ở startTool. Chuẩn hóa giống htNorm của tool: giờ hỏng về
// 00:00–23:59. Săn Boss/Côn Bằng/Vận Tiêu/Đại Hội luôn bật (HT_ALWAYS của
// tool, chốt Bui 18:37–18:39 ngày 2026-12-01) — app không gửi hẹn giờ cho 4
// nhóm này, cửa sổ chỉ hiện ghi chú. Chưa từng lưu hẹn giờ trong app thì app
// không ghi đè hẹn giờ đã đặt trên bảng tool trong game.
// v10 (Bui lệnh 23:22 ngày 2026-12-01, tool v2.0.67): mỗi chức năng thêm
// khung riêng Luyện Khí (lk) / Trúc Cơ (tc) — tích để áp dụng cho nhân vật
// đúng cảnh giới, không tích thì khung chung; appCfg.hengio =
// { mode: { on, from, to, lk:{on,from,to}, tc:{on,from,to} } }.
const HENGIO_MODES = [
  { id: 'autofarm', label: 'Auto Farm' },
  { id: 'phongdia', label: 'Phong Địa khu đông' },
  { id: 'thaoduoc', label: 'Farm Thảo Dược' },
  { id: 'dc', label: 'Dược Công' },
  { id: 'quest', label: 'Nhiệm vụ chính' },
  { id: 'schedule', label: 'Lịch trình' },
  { id: 'caycap', label: 'Cày cấp tân thủ' },
  { id: 'fishing', label: 'Câu cá' },
  { id: 'hotay', label: 'Câu cá Hồ Tây' },
  { id: 'huyet', label: 'Huyết Xích' },
  { id: 'vetnut', label: 'Khe Nứt' },
  { id: 'gather', label: 'Thu thập' },
  { id: 'rua', label: 'Tổ đội farm rùa' },
  { id: 'chientruong', label: 'Chiến Trường' },
  { id: 'sysach', label: 'Sỹ Sách Điện' },
  { id: 'chienbang', label: 'Chiến Bảng' },
  { id: 'tongmonchien', label: 'Tông Môn Chiến' },
  { id: 'tamma', label: 'Tam Ma' },
  { id: 'yenlang', label: 'Yên Lãng Sơn' },
  { id: 'huthien', label: 'Hư Thiên' },
  { id: 'lamlang', label: 'Bí Cảnh Lãm Làng' },
  { id: 'tamlo', label: 'Tam Lộ' },
  { id: 'covat', label: 'Cổ Vật Đáy Hồ' },
  { id: 'giftcode', label: 'Gift Code' },
  { id: 'gachafree', label: 'Rút bí tịch miễn phí' },
];
const HENGIO_ALWAYS_MODES = [
  { id: 'boss', label: 'Căn giờ Boss (Săn Boss)', note: 'Luôn bật — hẹn giờ không áp. Chỉ Trúc Cơ trở lên mới săn.' },
  { id: 'conbang', label: 'Câu Côn Bằng', note: 'Luôn bật — hẹn giờ không áp (khóa cứng 12:30/19:30).' },
  { id: 'vantieu', label: 'Vận Tiêu', note: 'Luôn bật — hẹn giờ không áp (khóa cứng 12:00).' },
  { id: 'daihoi', label: 'Đại Hội', note: 'Luôn bật — hẹn giờ không áp (khóa cứng, đến giờ phải đi ngay).' },
];
const HENGIO_IDS = new Set(HENGIO_MODES.map((m) => m.id));

function htParseHM(str) {
  const m = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(String(str == null ? '' : str));
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mi = parseInt(m[2], 10);
  if (isNaN(h) || isNaN(mi) || h < 0 || h > 23 || mi < 0 || mi > 59) return null;
  return h * 60 + mi;
}

function htFmtHM(min) {
  const h = Math.floor(min / 60);
  const mi = min % 60;
  return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
}

// Chuẩn hóa 1 mục hẹn giờ — khớp htNorm của tool v2.0.60.
// v10 (Bui lệnh 23:22 ngày 2026-12-01): kèm khung riêng theo cảnh giới
// lk (Luyện Khí) / tc (Trúc Cơ) — mỗi khung một ô tích áp dụng, khớp
// htNormFull của tool v2.0.67; tool đọc theo cảnh giới nhân vật.
function normHengioOne(cfg) {
  const c = cfg || {};
  const f = htParseHM(c.from);
  const t = htParseHM(c.to);
  const one = (sub) => {
    const s = sub || {};
    const sf = htParseHM(s.from);
    const st = htParseHM(s.to);
    return { on: !!s.on, from: sf == null ? '00:00' : htFmtHM(sf), to: st == null ? '23:59' : htFmtHM(st) };
  };
  return { on: !!c.on, from: f == null ? '00:00' : htFmtHM(f), to: t == null ? '23:59' : htFmtHM(t), lk: one(c.lk), tc: one(c.tc) };
}

// Chuẩn hóa cả bản đồ hẹn giờ từ payload/config: chỉ giữ chức năng hẹn giờ
// được (bỏ 4 nhóm luôn bật + khóa lạ), mọi giá trị qua normHengioOne.
function normHengioMap(map) {
  const out = {};
  if (!map || typeof map !== 'object') return out;
  for (const id of Object.keys(map)) {
    if (!HENGIO_IDS.has(id)) continue;
    out[id] = normHengioOne(map[id]);
  }
  return out;
}

function hengioCfg() {
  return normHengioMap(appCfg && appCfg.hengio);
}

function hasSavedHengioSettings() {
  if (!appCfg || !appCfg.hengio || typeof appCfg.hengio !== 'object') return false;
  return Object.keys(normHengioMap(appCfg.hengio)).length > 0;
}

const HENGIO_APPLY_JS = (map) => `(() => {
  const t = window.__ttpxTool;
  if (!t || typeof t.htSet !== 'function' || typeof t.htGet !== 'function') return 'tool-chua-san-sang';
  try {
    const map = ${JSON.stringify(map)};
    const ids = Object.keys(map);
    for (let i = 0; i < ids.length; i++) t.htSet(ids[i], map[ids[i]]);
    const back = {};
    for (let i = 0; i < ids.length; i++) back[ids[i]] = t.htGet(ids[i]);
    return 'da-ap:' + JSON.stringify(back);
  } catch (e) { return 'loi:' + e.message; }
})()`;

async function applyHengioToView(index) {
  const view = views[index];
  const name = (appCfg.accounts[index] && appCfg.accounts[index].name) || ('Acc ' + (index + 1));
  if (!view) return { index, name, message: 'khung chưa mở' };
  const map = hengioCfg();
  const onCount = Object.keys(map).filter((id) => map[id].on || (map[id].lk && map[id].lk.on) || (map[id].tc && map[id].tc.on)).length;
  for (let attempt = 0; attempt < 6; attempt++) {
    let res = null;
    try { res = await execWithTimeout(view.webContents, HENGIO_APPLY_JS(map), 3000); } catch (e) { res = null; }
    if (typeof res === 'string' && res.indexOf('da-ap:') === 0) {
      return { index, name, message: 'hẹn giờ đã áp (' + onCount + ' chức năng bật hẹn giờ)' };
    }
    if (typeof res === 'string' && res.indexOf('loi:') === 0) return { index, name, message: res };
    await new Promise((r) => setTimeout(r, 2000));
  }
  return { index, name, message: 'hẹn giờ: tool chưa sẵn sàng sau 6 lần thử — chờ khung tải xong rồi bấm Áp dụng lại' };
}

let partyWindow = null;
function openPartyWindow() {
  if (partyWindow && !partyWindow.isDestroyed()) { partyWindow.focus(); return; }
  partyWindow = new BrowserWindow({
    width: 600,
    height: 760,
    title: 'Cài đặt tổ đội + Hẹn giờ — Tu Tiên Pixel',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'party-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  partyWindow.loadFile(path.join(__dirname, 'party.html')).catch((e) => console.error('[multiview] Tải cửa sổ Cài đặt tổ đội lỗi:', e.message));
  partyWindow.on('closed', () => { partyWindow = null; });
}

// v13 (Bui lệnh bổ sung 15:04 ngày 2026-12-02): cửa sổ Hẹn giờ RIÊNG trên
// thanh trên (như hộp thoại Hẹn giờ của APK) — cùng cài đặt hẹn giờ với
// cửa sổ Cài đặt tổ đội (appCfg.hengio, htSet), chỉ tách cửa sổ cho dễ mở.
// "Áp dụng cho mọi khung" áp hẹn giờ xuống tool mọi khung qua htSet.
let hengioWindow = null;
function openHengioWindow() {
  if (hengioWindow && !hengioWindow.isDestroyed()) { hengioWindow.focus(); return; }
  hengioWindow = new BrowserWindow({
    width: 600,
    height: 760,
    title: 'Hẹn giờ — Tu Tiên Pixel',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'hengio-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  hengioWindow.loadFile(path.join(__dirname, 'hengio.html')).catch((e) => console.error('[multiview] Tải cửa sổ Hẹn giờ lỗi:', e.message));
  hengioWindow.on('closed', () => { hengioWindow = null; });
}
ipcMain.on('open-hengio-window', () => openHengioWindow());
ipcMain.handle('hengio-get', () => ({
  hengio: hengioCfg(),
  hengioModes: HENGIO_MODES,
  hengioAlwaysModes: HENGIO_ALWAYS_MODES,
}));
ipcMain.handle('hengio-save', (_e, p) => {
  if (!appCfg) return { ok: false, message: 'chưa đọc được config' };
  if (p && p.hengio && typeof p.hengio === 'object') appCfg.hengio = normHengioMap(p.hengio);
  return saveConfig() ? { ok: true, hengio: hengioCfg() } : { ok: false, message: 'không ghi được config' };
});
ipcMain.handle('hengio-apply', async (_e, p) => {
  if (!appCfg) return { ok: false, message: 'chưa đọc được config' };
  if (p && p.hengio && typeof p.hengio === 'object') appCfg.hengio = normHengioMap(p.hengio);
  if (!saveConfig()) return { ok: false, message: 'không ghi được config' };
  const results = [];
  for (let i = 0; i < views.length; i++) {
    results.push(await applyHengioToView(i));
  }
  console.log('[multiview] Hẹn giờ: ' + results.map((r) => 'khung ' + (r.index + 1) + ' ' + r.message).join('; '));
  return { ok: true, hengio: hengioCfg(), results };
});
ipcMain.on('open-party-window', () => openPartyWindow());
ipcMain.handle('party-get', () => ({
  names: ruaPartyCfg().names,
  accounts: (appCfg ? appCfg.accounts : []).map((a, i) => ({
    name: a.name || ('Acc ' + (i + 1)),
    ruaRole: ruaRoleOf(a, i),
  })),
  hengio: hengioCfg(),
  hengioModes: HENGIO_MODES,
  hengioAlwaysModes: HENGIO_ALWAYS_MODES,
}));
ipcMain.handle('party-save', (_e, p) => savePartySettings(p));
ipcMain.handle('party-apply', async (_e, p) => {
  const saved = savePartySettings(p);
  if (!saved.ok) return saved;
  const results = [];
  for (let i = 0; i < views.length; i++) {
    const partyRes = await applyPartyToView(i);
    // v9: áp kèm Hẹn giờ xuống cùng khung (htSet) — gộp thông báo 2 phần.
    // Khung tool chưa sẵn sàng thì hẹn giờ cũng chưa áp được — báo luôn,
    // không thử lại vòng nữa (app tự áp lại mỗi lần tiêm tool).
    let message = partyRes.message;
    if (hasSavedHengioSettings()) {
      if (partyRes.message.indexOf('tool chưa sẵn sàng') === 0) {
        message += '; hẹn giờ chưa áp (tool chưa sẵn sàng)';
      } else {
        const htRes = await applyHengioToView(i);
        message += '; ' + htRes.message;
      }
    }
    results.push({ index: partyRes.index, name: partyRes.name, message });
  }
  console.log('[multiview] Cài đặt tổ đội: ' + results.map((r) => 'khung ' + (r.index + 1) + ' ' + r.message).join('; '));
  return { ok: true, names: saved.names, hengio: saved.hengio, results };
});
ipcMain.handle('app-update-download', () => downloadAppUpdateNow());
ipcMain.handle('app-update-open', () => openNewApp());
ipcMain.on('bubble-restore', () => restoreFromBubble());
ipcMain.on('bubble-move', (_e, p) => {
  if (!bubbleWindow || !p) return;
  const pos = clampBubblePos(Number(p.x) || 0, Number(p.y) || 0);
  bubbleWindow.setPosition(pos.x, pos.y);
});
ipcMain.on('bubble-menu', (_e, p) => setBubbleMenu(!!(p && p.open)));
ipcMain.on('bubble-menu-action', (_e, p) => {
  if (!p) return;
  if (p.action === 'open-grid') restoreFromBubble();
  else if (p.action === 'control-panel') openAccountFromBubble(Number(p.index) || 0);
  // 'exit-grid' do renderer tự đóng menu về nút tròn (acc vẫn chạy nền).
});
ipcMain.on('bubble-open-account', (_e, p) => openAccountFromBubble(Number(p && p.index) || 0));
ipcMain.on('bubble-run-task', (_e, p) => {
  if (!p) return;
  // v12: nhận {mode, index|all} (menu tròn + tác vụ nhanh đủ chế độ);
  // giữ tương thích {fn, index} của bản trước.
  const modeId = TOOL_MODE_BY_ID[p.mode] ? p.mode : LEGACY_FN_TO_MODE[p.fn];
  if (!modeId) return;
  if (p.all) runToolModeOnSlots(modeId, null);
  else runToolModeOnSlots(modeId, [Number(p.index) || 0]);
});

// v12 (Bui lệnh 14:43 ngày 2026-12-02): phím nổi "Tool" trên lưới giống
// IPA — nút tròn xanh kéo được, chạm mở menu tròn chọn chức năng (đủ mọi
// chế độ tool), phạm vi "Tất cả các ô" hoặc "Từng ô". Hiện khi cửa sổ
// chính đang hiện; ẩn khi thu lưới thành nút tròn / thu nhỏ / ẩn cửa sổ.
const TF_SIZE = 64;
const TF_MENU_W = 620;
const TF_MENU_H = 620;
let toolFloatWindow = null;
let toolFloatMenuOpen = false;
let toolFloatPos = null; // vị trí nút (góc trên-trái cửa sổ khi đóng menu)

function toolFloatPosFile() { return path.join(app.getPath('userData'), 'toolfloat-pos.json'); }

function loadToolFloatPos() {
  try {
    const p = JSON.parse(fs.readFileSync(toolFloatPosFile(), 'utf8'));
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) return { x: p.x, y: p.y };
  } catch (e) { /* chưa có vị trí đã lưu */ }
  return null;
}

function saveToolFloatPos() {
  if (!toolFloatPos) return;
  try { fs.writeFileSync(toolFloatPosFile(), JSON.stringify(toolFloatPos)); } catch (e) { /* không ghi được thì bỏ qua */ }
}

function clampToolFloatPos(x, y, w, h) {
  const wa = screen.getPrimaryDisplay().workArea;
  const bw = w || TF_SIZE;
  const bh = h || TF_SIZE;
  return {
    x: Math.min(Math.max(Math.round(x), wa.x), wa.x + wa.width - bw),
    y: Math.min(Math.max(Math.round(y), wa.y), wa.y + wa.height - bh),
  };
}

function createToolFloatWindow() {
  toolFloatWindow = new BrowserWindow({
    width: TF_SIZE, height: TF_SIZE,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    hasShadow: false,
    show: false,
    title: 'Tu Tiên Pixel — phím Tool',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'toolfloat-preload.js'),
    },
  });
  toolFloatWindow.loadFile(path.join(__dirname, 'toolfloat.html'), {
    query: { n: String(accountCount || ''), modes: JSON.stringify(TOOL_MODES.map((m) => ({ mode: m.mode, label: m.label }))) },
  }).catch((e) => console.error('[multiview] Tải phím Tool lỗi:', e.message));
  const saved = loadToolFloatPos();
  if (saved) toolFloatPos = clampToolFloatPos(saved.x, saved.y);
  else if (mainWindow) {
    const b = mainWindow.getBounds();
    toolFloatPos = clampToolFloatPos(b.x + b.width - TF_SIZE - 24, b.y + Math.round(b.height * 0.45));
  } else {
    const wa = screen.getPrimaryDisplay().workArea;
    toolFloatPos = clampToolFloatPos(wa.x + wa.width - TF_SIZE - 24, wa.y + Math.round(wa.height * 0.45));
  }
  toolFloatWindow.setPosition(toolFloatPos.x, toolFloatPos.y);
  toolFloatWindow.on('closed', () => { toolFloatWindow = null; });
}

function setToolFloatMenu(open) {
  if (!toolFloatWindow) return;
  toolFloatMenuOpen = !!open;
  if (open) {
    const cx = toolFloatPos.x + TF_SIZE / 2;
    const cy = toolFloatPos.y + TF_SIZE / 2;
    const pos = clampToolFloatPos(cx - TF_MENU_W / 2, cy - TF_MENU_H / 2, TF_MENU_W, TF_MENU_H);
    toolFloatWindow.setBounds({ x: pos.x, y: pos.y, width: TF_MENU_W, height: TF_MENU_H });
  } else {
    toolFloatWindow.setBounds({ x: toolFloatPos.x, y: toolFloatPos.y, width: TF_SIZE, height: TF_SIZE });
  }
}

function syncToolFloatVisibility() {
  if (!toolFloatWindow || toolFloatWindow.isDestroyed()) return;
  const showIt = !!(mainWindow && mainWindow.isVisible() && !mainWindow.isMinimized()
    && !(bubbleWindow && bubbleWindow.isVisible()));
  if (showIt) {
    if (!toolFloatWindow.isVisible()) toolFloatWindow.showInactive();
  } else if (toolFloatWindow.isVisible()) {
    if (toolFloatMenuOpen) { toolFloatMenuOpen = false; toolFloatWindow.webContents.send('toolfloat-close'); }
    toolFloatWindow.hide();
  }
}

ipcMain.on('toolfloat-move', (_e, p) => {
  if (!toolFloatWindow || !p || toolFloatMenuOpen) return;
  toolFloatPos = clampToolFloatPos(Number(p.x) || 0, Number(p.y) || 0);
  toolFloatWindow.setPosition(toolFloatPos.x, toolFloatPos.y);
  saveToolFloatPos();
});
ipcMain.on('toolfloat-menu', (_e, p) => setToolFloatMenu(!!(p && p.open)));
ipcMain.on('toolfloat-apply', (_e, p) => {
  if (!p || !TOOL_MODE_BY_ID[p.mode]) return;
  if (p.all) runToolModeOnSlots(p.mode, null);
  else runToolModeOnSlots(p.mode, [Number(p.index) || 0]);
});
ipcMain.on('bubble-toggle-all', () => { toggleAllAccounts().catch(() => {}); });
ipcMain.on('bubble-edge-hide', () => setBubbleEdgeHidden(true));
ipcMain.on('bubble-edge-show', () => setBubbleEdgeHidden(false));

// ---------- Chế độ kiểm thử (--test): không đăng nhập game ----------
async function runTests(cfg) {
  const result = { startedAt: new Date().toISOString(), checks: {}, notes: [] };
  const done = () => {
    result.finishedAt = new Date().toISOString();
    fs.writeFileSync(TEST_RESULT_PATH, JSON.stringify(result, null, 2));
    console.log('[test] Đã ghi', TEST_RESULT_PATH);
    app.quit();
  };
  const timeout = setTimeout(() => { result.notes.push('Hết giờ kiểm thử 240s — ghi kết quả một phần'); done(); }, 240000);

  try {
    // 0) Cập nhật tool tự động đã chạy lúc mở app (trước khi tạo khung) — ghi kết quả vào đây
    result.checks.toolUpdate = toolUpdateResult;
    result.checks.toolVersionInUse = toolVersionInUse;

    // Máy chủ HTTP cục bộ phục vụ trang kiểm (localStorage theo origin http://127.0.0.1:port)
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><title>kiem</title><body>trang kiem cach ly</body>');
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const testUrl = 'http://127.0.0.1:' + port + '/';
    result.checks.testServer = testUrl;

    // 1) Cách ly partition: mỗi khung ghi localStorage riêng rồi đọc lại
    const marks = [];
    for (let i = 0; i < views.length; i++) {
      const wc = views[i].webContents;
      await wc.loadURL(testUrl);
      await wc.executeJavaScript("localStorage.setItem('accmark', 'acc" + (i + 1) + "')");
    }
    for (let i = 0; i < views.length; i++) {
      const wc = views[i].webContents;
      await wc.loadURL(testUrl); // tải lại để chắc chắn đọc từ lưu trữ của partition
      const val = await wc.executeJavaScript("localStorage.getItem('accmark')");
      marks.push(val);
    }
    result.checks.partitionLocalStorage = marks;
    result.checks.partitionIsolated = marks.every((v, i) => v === 'acc' + (i + 1));

    // 2) Proxy riêng theo session: đặt proxy cho khung 2, kiểm bằng resolveProxy
    const ses2 = session.fromPartition('persist:acc2');
    await ses2.setProxy({ proxyRules: 'http://127.0.0.1:18099' });
    const resolved2 = await ses2.resolveProxy('https://tutienpixel.online/');
    const ses1 = session.fromPartition('persist:acc1');
    const resolved1 = await ses1.resolveProxy('https://tutienpixel.online/');
    result.checks.proxyKhung2 = resolved2;
    result.checks.proxyKhung1 = resolved1;
    result.checks.proxyRieng = /18099/.test(resolved2) && !/18099/.test(resolved1);
    await ses2.setProxy({ proxyRules: '' }); // trả lại trực tiếp sau kiểm

    // 3) Tải trang game ở khung 1 + tiêm tool (KHÔNG đăng nhập) — kiểm nút Tool #ttpx-fab
    const wc1 = views[0].webContents;
    await wc1.loadURL(GAME_URL).catch((e) => { result.notes.push('loadURL game lỗi: ' + e.message); });
    let fabFound = false;
    for (let t = 0; t < 30 && !fabFound; t++) {
      await new Promise((r) => setTimeout(r, 1000));
      fabFound = await wc1.executeJavaScript("!!document.querySelector('#ttpx-fab')").catch(() => false);
    }
    result.checks.gameUrl = wc1.getURL();
    result.checks.gameTitle = await wc1.executeJavaScript('document.title').catch(() => '');
    result.checks.toolFabHien = fabFound;

    // 4) Nút tròn nổi: thu lưới vào nút tròn, acc vẫn chạy nền, menu nhanh,
    // trạng thái tài khoản, tự ẩn cạnh màn hình, mở lại lưới.
    // Bộ đếm timer trong khung 1 chứng minh JS vẫn chạy khi cửa sổ chính ẩn.
    await wc1.executeJavaScript('window.__bgCount = 0; window.__bgTimer = setInterval(() => { window.__bgCount++; }, 200);');
    collapseToBubble();
    await new Promise((r) => setTimeout(r, 400));
    result.checks.bubbleHien = !!(bubbleWindow && bubbleWindow.isVisible());
    result.checks.bubbleAlwaysOnTop = !!(bubbleWindow && bubbleWindow.isAlwaysOnTop());
    result.checks.cuaSoChinhAn = !(mainWindow && mainWindow.isVisible());
    result.checks.bubblePosFile = fs.existsSync(bubblePosFile());
    const bg1 = await wc1.executeJavaScript('window.__bgCount').catch(() => -1);
    await new Promise((r) => setTimeout(r, 1500));
    const bg2 = await wc1.executeJavaScript('window.__bgCount').catch(() => -1);
    result.checks.timerChayNen = { truoc: bg1, sau: bg2, tang: bg2 > bg1 };

    // Trạng thái tài khoản đọc từ tool trong từng khung
    const st = await pollBubbleStatus();
    result.checks.bubbleStatus = {
      soTaiKhoan: st.accounts.length,
      khopSoKhung: st.accounts.length === views.length,
      coToolKhung1: st.accounts[0] ? st.accounts[0].tool : false,
      totalStones: st.totalStones,
      suKienSapToi: st.events.length,
    };

    // Menu nhanh: mở → cửa sổ phình ra; đóng → về nút tròn 64px
    setBubbleMenu(true);
    await new Promise((r) => setTimeout(r, 300));
    const menuSize = bubbleWindow.getSize();
    result.checks.menuMo = { rong: menuSize[0], cao: menuSize[1], phinhRa: menuSize[0] > BUBBLE_SIZE };
    setBubbleMenu(false);
    await new Promise((r) => setTimeout(r, 300));
    const circleSize = bubbleWindow.getSize();
    result.checks.menuDong = { rong: circleSize[0], cao: circleSize[1], veNutTron: circleSize[0] === BUBBLE_SIZE && circleSize[1] === BUBBLE_SIZE };

    // Tự ẩn sát cạnh màn hình: nút trượt một phần ra ngoài vùng làm việc rồi hiện lại
    const wa = screen.getPrimaryDisplay().workArea;
    setBubbleEdgeHidden(true);
    await new Promise((r) => setTimeout(r, 200));
    const [hx] = bubbleWindow.getPosition();
    result.checks.anCanh = { x: hx, motPhanNgoai: hx < wa.x || hx + BUBBLE_SIZE > wa.x + wa.width };
    setBubbleEdgeHidden(false);
    await new Promise((r) => setTimeout(r, 200));
    const [sx] = bubbleWindow.getPosition();
    result.checks.hienLai = { x: sx, trongVung: sx >= wa.x && sx + BUBBLE_SIZE <= wa.x + wa.width };

    restoreFromBubble();
    await new Promise((r) => setTimeout(r, 400));
    result.checks.moLaiLuoi = !!(mainWindow && mainWindow.isVisible()) && !(bubbleWindow && bubbleWindow.isVisible());
    await wc1.executeJavaScript('clearInterval(window.__bgTimer);').catch(() => {});

    // 5) Cập nhật tool giữa phiên (v4): nút trên thanh công cụ + kiểm tay + đường áp bản mới
    result.checks.nutCapNhatTool = await mainWindow.webContents.executeJavaScript("!!document.querySelector('#btn-update-tool')").catch(() => false);
    result.checks.nutLoiTatDesktop = await mainWindow.webContents.executeJavaScript("!!document.querySelector('#btn-shortcut')").catch(() => false);
    const manual = await checkToolUpdateNow({ force: true, reason: 'test' });
    result.checks.kiemTayCapNhat = { status: manual.status, version: manual.version, applied: !!manual.applied };
    // Đường áp bản mới: giả lập kết quả 'updated' → khung game phải tải lại + tool tiêm lại
    let reloadSeen = false;
    wc1.once('did-start-loading', () => { reloadSeen = true; });
    const appliedFake = applyToolUpdate({ status: 'updated', version: toolVersionInUse });
    await new Promise((r) => setTimeout(r, 3000));
    let fabAfterReload = false;
    for (let t = 0; t < 20 && !fabAfterReload; t++) {
      fabAfterReload = await wc1.executeJavaScript("!!document.querySelector('#ttpx-fab')").catch(() => false);
      if (!fabAfterReload) await new Promise((r) => setTimeout(r, 1000));
    }
    result.checks.apBanMoi = { applied: appliedFake, khungTaiLai: reloadSeen, toolTiemLai: fabAfterReload, version: toolVersionInUse };
    // Icon app + lối tắt Desktop (lối tắt chỉ tạo thật trên Windows)
    result.checks.iconFile = fs.existsSync(path.join(__dirname, 'icon.ico'));
    result.checks.loiTatDesktop = process.platform === 'win32' ? ensureDesktopShortcut(true) : 'bỏ qua — không phải Windows';

    // 6) Tiết kiệm CPU (v5): shim bóp nhịp vẽ có mặt + đặt nhịp được + đếm khung hình thật
    result.checks.shimBopVe = await wc1.executeJavaScript("!!window.__ttpxRafShim && typeof window.__ttpxSetRafRate === 'function'").catch(() => false);
    await wc1.executeJavaScript('window.__ttpxSetRafRate(200); window.__rafCount = 0; window.__rafLoop = function () { window.__rafCount++; requestAnimationFrame(window.__rafLoop); }; requestAnimationFrame(window.__rafLoop);').catch(() => {});
    await new Promise((r) => setTimeout(r, 1100));
    const rafCham = await wc1.executeJavaScript('window.__rafCount').catch(() => -1);
    await wc1.executeJavaScript('window.__ttpxSetRafRate(0); window.__rafCount = 0;').catch(() => {});
    await new Promise((r) => setTimeout(r, 1100));
    const rafNhanh = await wc1.executeJavaScript('window.__rafCount').catch(() => -1);
    await wc1.executeJavaScript('window.__rafLoop = function () {};').catch(() => {});
    result.checks.nhipVe = { cham200ms: rafCham, duTocDo: rafNhanh, bopDuoc: rafCham >= 0 && rafCham <= 12 && rafNhanh > rafCham * 2 };
    // Ẩn vào nút tròn → mọi khung về nhịp ẩn nền; mở lại → khung chọn đủ tốc độ, khung khác nhịp lưới
    collapseToBubble();
    await new Promise((r) => setTimeout(r, 500));
    const rateAn = await wc1.executeJavaScript('window.__ttpxGetRafRate && window.__ttpxGetRafRate()').catch(() => -1);
    restoreFromBubble();
    await new Promise((r) => setTimeout(r, 500));
    const rateHien1 = await wc1.executeJavaScript('window.__ttpxGetRafRate && window.__ttpxGetRafRate()').catch(() => -1);
    const wc2 = views[1] ? views[1].webContents : null;
    const rateHien2 = wc2 ? await wc2.executeJavaScript('window.__ttpxGetRafRate && window.__ttpxGetRafRate()').catch(() => -1) : null;
    result.checks.nhipTheoTrangThai = { anNen: rateAn, hienKhungChon: rateHien1, hienKhungKhac: rateHien2, dung: rateAn === rafHiddenMs && rateHien1 === 0 && (rateHien2 === rafGridMs || rateHien2 === null) };
    // 7) Proxy từng tài khoản (v6): phân tích proxy, tải danh sách, kiểm proxy chết,
    // cửa sổ Proxy + IPC áp proxy cho khung 2 rồi gỡ.
    result.checks.nutProxy = await mainWindow.webContents.executeJavaScript("!!document.querySelector('#btn-proxy')").catch(() => false);
    const pSocks = ProxyPool.parseProxy('socks5://user:pass@1.2.3.4:1080');
    const pBare = ProxyPool.parseProxy('5.6.7.8:8080');
    const pBad = ProxyPool.parseProxy('khong-phai-proxy');
    result.checks.phanTichProxy = {
      socks5: pSocks ? ProxyPool.proxyRule(pSocks) : null,
      bare: pBare ? ProxyPool.proxyRule(pBare) : null,
      bad: pBad,
      dung: !!pSocks && pSocks.scheme === 'socks5' && pSocks.user === 'user' && !!pBare && pBare.scheme === 'http' && pBad === null,
    };
    let candCount = -1;
    try {
      candCount = await Promise.race([
        ProxyPool.fetchCandidates().then((a) => a.length),
        new Promise((r) => setTimeout(() => r(-2), 30000)),
      ]);
    } catch (e) { candCount = -1; }
    result.checks.danhSachProxy = { soUngVien: candCount, taiDuoc: candCount > 0 };
    const deadLatency = await ProxyPool.testProxy({ scheme: 'http', host: '127.0.0.1', port: 9, user: '', pass: '' }, 3000).catch(() => 'err');
    result.checks.proxyChet = { latency: deadLatency, dung: deadLatency === null };
    openProxyWindow();
    await new Promise((r) => setTimeout(r, 800));
    result.checks.cuaSoProxy = !!(proxyWindow && !proxyWindow.isDestroyed() && proxyWindow.isVisible());
    let ipcCfg = null;
    if (result.checks.cuaSoProxy) {
      ipcCfg = await proxyWindow.webContents.executeJavaScript('window.ttpxProxy.getConfig()').catch(() => null);
    }
    result.checks.proxyIpcDoc = {
      soTaiKhoan: ipcCfg && ipcCfg.accounts ? ipcCfg.accounts.length : -1,
      khopSoKhung: !!(ipcCfg && ipcCfg.accounts && ipcCfg.accounts.length === views.length),
    };
    let appliedOk = false;
    let resolvedAfter = '';
    let clearedOk = false;
    if (result.checks.cuaSoProxy) {
      const ap = await proxyWindow.webContents.executeJavaScript("window.ttpxProxy.apply({index:1, mode:'manual', rule:'http://127.0.0.1:18098'})").catch(() => null);
      appliedOk = !!(ap && ap.ok);
      resolvedAfter = await ses2.resolveProxy('https://tutienpixel.online/');
      const cl = await proxyWindow.webContents.executeJavaScript("window.ttpxProxy.apply({index:1, mode:'off', rule:''})").catch(() => null);
      const resolvedCleared = await ses2.resolveProxy('https://tutienpixel.online/');
      clearedOk = !!(cl && cl.ok) && !/18098/.test(resolvedCleared);
    }
    result.checks.proxyApKhung2 = { applied: appliedOk, resolved: resolvedAfter, coProxy: /18098/.test(resolvedAfter), goDuoc: clearedOk };
    if (proxyWindow && !proxyWindow.isDestroyed()) proxyWindow.close();

    // 8) Tự cập nhật phần mềm qua server (v6): so sánh phiên bản + kiểm manifest thật.
    result.checks.nutBanMoi = await mainWindow.webContents.executeJavaScript("!!document.querySelector('#btn-app-update')").catch(() => false);
    result.checks.soPhienBan = {
      dung: AppUpdater.compareVersions('1.5.0', '1.4.0') === 1
        && AppUpdater.compareVersions('1.5.0', '1.5.0') === 0
        && AppUpdater.compareVersions('1.4.9', '1.5.0') === -1,
    };
    const appChk = await checkAppUpdateNow('test');
    result.checks.kiemBanMoi = {
      status: appChk.status,
      version: appChk.version || null,
      currentVersion: APP_VERSION,
      hopLe: ['latest', 'available', 'error'].includes(appChk.status),
    };

    // 9) Cài đặt tổ đội dùng chung (v8): nút trên thanh công cụ + cửa sổ +
    // IPC đọc/lưu/áp xuống tool thật trong khung 1 (ruaNamesGet/ruaRoleGet
    // của tool phải khớp), danh sách bị cắt tối đa 5 tên, xong khôi phục
    // cài đặt gốc của người dùng.
    result.checks.nutToDoi = await mainWindow.webContents.executeJavaScript("!!document.querySelector('#btn-party')").catch(() => false);
    const partyOrig = {
      names: ruaPartyCfg().names,
      roles: (appCfg.accounts || []).map((a, i) => ruaRoleOf(a, i)),
      hengio: hengioCfg(),
    };
    openPartyWindow();
    await new Promise((r) => setTimeout(r, 800));
    result.checks.cuaSoToDoi = !!(partyWindow && !partyWindow.isDestroyed() && partyWindow.isVisible());
    let partyIpcCfg = null;
    let partyApplied = null;
    let toolNamesBack = null;
    let toolRoleBack = null;
    if (result.checks.cuaSoToDoi) {
      partyIpcCfg = await partyWindow.webContents.executeJavaScript('window.ttpxParty.getConfig()').catch(() => null);
      partyApplied = await partyWindow.webContents.executeJavaScript(
        "window.ttpxParty.apply({names: 'TenMot, TenHai\\nTenBa, TenMot, TenBon, TenNam, TenSau', roles: ['member', 'leader', 'auto', 'member']})"
      ).catch(() => null);
      toolNamesBack = await wc1.executeJavaScript("(() => { const t = window.__ttpxTool; return (t && typeof t.ruaNamesGet === 'function') ? t.ruaNamesGet() : null; })()").catch(() => null);
      toolRoleBack = await wc1.executeJavaScript("(() => { const t = window.__ttpxTool; return (t && typeof t.ruaRoleGet === 'function') ? t.ruaRoleGet() : null; })()").catch(() => null);
    }
    result.checks.toDoiIpc = {
      soTaiKhoan: partyIpcCfg && partyIpcCfg.accounts ? partyIpcCfg.accounts.length : -1,
      khopSoKhung: !!(partyIpcCfg && partyIpcCfg.accounts && partyIpcCfg.accounts.length === views.length),
      apOk: !!(partyApplied && partyApplied.ok),
      tenDaLuu: partyApplied ? partyApplied.names : null,
      tenTrongToolKhung1: toolNamesBack,
      vaiTrongToolKhung1: toolRoleBack,
      dung: !!(partyApplied && partyApplied.ok)
        && partyApplied.names === 'TenMot, TenHai, TenBa, TenBon, TenNam'
        && Array.isArray(toolNamesBack) && toolNamesBack.join(', ') === 'TenMot, TenHai, TenBa, TenBon, TenNam'
        && toolRoleBack === 'member',
    };
    // 9b) Hẹn giờ (v9): áp qua IPC thật xuống tool trong khung 1 (htGet của
    // tool phải khớp), giờ hỏng tự về 00:00–23:59, nhóm luôn bật (boss) bị
    // loại khỏi bản đồ lưu + htDecision vẫn 'run', xong khôi phục gốc.
    let htApplied = null;
    let htBack = null;
    if (result.checks.cuaSoToDoi) {
      htApplied = await partyWindow.webContents.executeJavaScript(
        "window.ttpxParty.apply({names: 'TenMot, TenHai', roles: ['leader', 'member', 'auto', 'member'], hengio: {autofarm: {on: true, from: '22:00', to: '06:00'}, schedule: {on: false, from: '08:00', to: '20:00'}, fishing: {on: true, from: '99:99', to: 'abc'}, boss: {on: true, from: '00:00', to: '01:00'}}})"
      ).catch(() => null);
      htBack = await wc1.executeJavaScript("(() => { const t = window.__ttpxTool; if (!t || typeof t.htGet !== 'function') return null; return { autofarm: t.htGet('autofarm'), schedule: t.htGet('schedule'), fishing: t.htGet('fishing'), bossDecision: (typeof t.htDecision === 'function') ? t.htDecision('boss', Date.now()) : null, allKeys: (typeof t.htAll === 'function') ? Object.keys(t.htAll()) : null }; })()").catch(() => null);
    }
    const htSaved = (htApplied && htApplied.hengio) || {};
    result.checks.henGioIpc = {
      apOk: !!(htApplied && htApplied.ok),
      daLuu: htSaved,
      trongToolKhung1: htBack,
      dung: !!(htApplied && htApplied.ok)
        && htSaved.autofarm && htSaved.autofarm.on === true && htSaved.autofarm.from === '22:00' && htSaved.autofarm.to === '06:00'
        && htSaved.schedule && htSaved.schedule.on === false
        && htSaved.fishing && htSaved.fishing.on === true && htSaved.fishing.from === '00:00' && htSaved.fishing.to === '23:59'
        && !('boss' in htSaved)
        && htBack && htBack.autofarm && htBack.autofarm.on === true && htBack.autofarm.from === '22:00' && htBack.autofarm.to === '06:00'
        && htBack.schedule && htBack.schedule.on === false
        && htBack.fishing && htBack.fishing.from === '00:00' && htBack.fishing.to === '23:59'
        && htBack.bossDecision && htBack.bossDecision.action === 'run',
    };
    // Khôi phục cài đặt tổ đội + hẹn giờ gốc (config + tool mọi khung) sau kiểm thử.
    savePartySettings(partyOrig);
    for (let i = 0; i < views.length; i++) { await applyPartyToView(i).catch(() => {}); }
    if (hasSavedHengioSettings()) {
      for (let i = 0; i < views.length; i++) { await applyHengioToView(i).catch(() => {}); }
    } else {
      // Gốc chưa từng lưu hẹn giờ: gỡ 3 mục test khỏi tool (về TẮT mặc định).
      for (let i = 0; i < views.length; i++) {
        await views[i].webContents.executeJavaScript("(() => { const t = window.__ttpxTool; if (t && typeof t.htSet === 'function') { t.htSet('autofarm', {on: false, from: '00:00', to: '23:59'}); t.htSet('schedule', {on: false, from: '00:00', to: '23:59'}); t.htSet('fishing', {on: false, from: '00:00', to: '23:59'}); return true; } return false; })()").catch(() => {});
      }
    }
    if (partyWindow && !partyWindow.isDestroyed()) partyWindow.close();
    // 10) Kho tài khoản + tự đăng nhập (v19): lưu tài khoản thử (mã hoá
    // safeStorage) → đọc lại khớp, tệp kho + config không chứa mật khẩu
    // chữ rõ → tải lại trang game khung 1: tự đăng nhập phải điền form
    // (#auth-name/#auth-pass/#auth-terms) + bấm Đăng nhập (tài khoản thử
    // không tồn tại nên máy chủ trả lỗi ở #auth-msg — đó là bằng chứng
    // điền + gửi thật). Xong xoá tài khoản thử, khôi phục trạng thái gốc.
    result.checks.nutTaiKhoan = await mainWindow.webContents.executeJavaScript("!!document.querySelector('#btn-accounts')").catch(() => false);
    const TEST_USER = 'ttpx_test_000';
    const TEST_PASS = 'test123456';
    const prevCred1 = AccountStore.getForFrame(app.getPath('userData'), 0);
    const setRes = AccountStore.setForFrame(app.getPath('userData'), 0, { user: TEST_USER, pass: TEST_PASS, auto: true });
    const backCred = AccountStore.getForFrame(app.getPath('userData'), 0);
    let storeRawText = '';
    try { storeRawText = fs.readFileSync(path.join(app.getPath('userData'), 'accounts.enc.json'), 'utf8'); } catch (e) { storeRawText = ''; }
    let cfgRawText = '';
    try { cfgRawText = fs.readFileSync(userConfigPath(), 'utf8'); } catch (e) { cfgRawText = ''; }
    result.checks.khoTaiKhoan = {
      luuOk: !!(setRes && setRes.ok),
      docLaiKhop: !!(backCred && backCred.user === TEST_USER && backCred.pass === TEST_PASS && backCred.auto === true),
      backend: AccountStore.encryptionBackend(),
      khongChuRoTrongKho: storeRawText.length > 0 && !storeRawText.includes(TEST_PASS),
      khongChuRoTrongConfig: !cfgRawText.includes(TEST_PASS),
    };
    openAccountsWindow();
    await new Promise((r) => setTimeout(r, 800));
    result.checks.cuaSoTaiKhoan = !!(accountsWindow && !accountsWindow.isDestroyed() && accountsWindow.isVisible());
    let accIpcCfg = null;
    if (result.checks.cuaSoTaiKhoan) {
      accIpcCfg = await accountsWindow.webContents.executeJavaScript('window.ttpxAccounts.getConfig()').catch(() => null);
    }
    result.checks.taiKhoanIpcDoc = {
      soKhung: accIpcCfg && accIpcCfg.accounts ? accIpcCfg.accounts.length : -1,
      khopSoKhung: !!(accIpcCfg && accIpcCfg.accounts && accIpcCfg.accounts.length === views.length),
      khung1DaLuu: !!(accIpcCfg && accIpcCfg.accounts && accIpcCfg.accounts[0] && accIpcCfg.accounts[0].saved && accIpcCfg.accounts[0].hasPass),
      khongLoMatKhau: !JSON.stringify(accIpcCfg || {}).includes(TEST_PASS),
    };
    if (accountsWindow && !accountsWindow.isDestroyed()) accountsWindow.close();
    // Tải lại trang game: dom-ready/did-finish-load phải tiêm tự đăng nhập.
    await wc1.loadURL(GAME_URL).catch((e) => { result.notes.push('loadURL game (tự đăng nhập) lỗi: ' + e.message); });
    let loginProbe = null;
    for (let t = 0; t < 75; t++) {
      await new Promise((r) => setTimeout(r, 1000));
      loginProbe = await wc1.executeJavaScript(`(() => {
        const A = window.__ttpxAutoLogin || null;
        const n = document.querySelector('#auth-name');
        const tm = document.querySelector('#auth-terms');
        const m = document.querySelector('#auth-msg');
        return {
          started: !!window.__ttpxAutoLoginStarted,
          state: A ? A.state : '',
          msg: A ? A.msg : '',
          tries: A ? A.tries : 0,
          nameFilled: n ? n.value : '',
          termsChecked: tm ? !!tm.checked : false,
          authMsg: m ? (m.textContent || '').trim() : '',
        };
      })()`).catch(() => null);
      if (loginProbe && loginProbe.tries >= 1 && (loginProbe.state === 'fail' || loginProbe.state === 'done' || loginProbe.authMsg)) break;
    }
    result.checks.tuDangNhap = {
      daTiem: !!(loginProbe && loginProbe.started),
      daDienDaoHieu: !!(loginProbe && loginProbe.nameFilled === TEST_USER),
      daTichDieuKhoan: !!(loginProbe && loginProbe.termsChecked),
      soLanGui: loginProbe ? loginProbe.tries : 0,
      trangThai: loginProbe ? loginProbe.state : '',
      loiMayChu: loginProbe ? loginProbe.authMsg : '',
      dung: !!(loginProbe && loginProbe.started && loginProbe.nameFilled === TEST_USER && loginProbe.termsChecked && loginProbe.tries >= 1),
    };
    // Xoá tài khoản thử + khôi phục tài khoản gốc của khung 1 (nếu có).
    if (prevCred1) {
      AccountStore.setForFrame(app.getPath('userData'), 0, { user: prevCred1.user, pass: prevCred1.pass, auto: prevCred1.auto });
    } else {
      AccountStore.clearForFrame(app.getPath('userData'), 0);
    }
    delete autoLoginFailedAt[0];
    server.close();
  } catch (e) {
    result.notes.push('Lỗi kiểm thử: ' + e.message);
  }
  clearTimeout(timeout);
  done();
}

app.whenReady().then(async () => {
  const cfg = loadConfig();
  appCfg = cfg;
  // v5: tiết kiệm CPU — đọc cờ + nhịp vẽ từ config (thiếu thì dùng mặc định).
  cpuSaverOn = cfg.cpuSaver !== false;
  rafGridMs = Number(cfg.rafThrottleGridMs) > 0 ? Number(cfg.rafThrottleGridMs) : 100;
  rafHiddenMs = Number(cfg.rafThrottleHiddenMs) > 0 ? Number(cfg.rafThrottleHiddenMs) : 200;
  console.log('[multiview] Tiết kiệm CPU: ' + (cpuSaverOn ? 'BẬT (khung chưa chọn ' + rafGridMs + 'ms/khung, ẩn nền ' + rafHiddenMs + 'ms/khung)' : 'TẮT theo config') + ' — tăng tốc phần cứng: ' + (TEST_MODE || !peekHardwareAcceleration() ? 'tắt' : 'bật'));
  // Cập nhật tool tự động TRƯỚC khi tạo khung/tải game → mọi khung dùng bản mới nhất.
  // Lỗi mạng/kiểm chứng không đạt thì lùi về bản đã tải trước đó hoặc bản nhúng kèm app.
  let bundledRaw = null;
  try { bundledRaw = loadBundledToolRaw(); } catch (e) { console.error('[multiview] Không đọc được tool nhúng:', e.message); }
  bundledToolRaw = bundledRaw;
  if (bundledRaw) {
    toolUpdateResult = await ToolUpdater.checkAndUpdateTool({
      userDataDir: app.getPath('userData'),
      bundledRaw,
      enabled: cfg.autoUpdateTool !== false,
      force: TEST_MODE, // chế độ kiểm thử: bỏ throttle 60s để kiểm thật mỗi lượt chạy
      log: (m) => console.log('[multiview]', m),
    }).catch((e) => ({ status: 'error', version: ToolUpdater.extractToolVersion(bundledRaw) || '?', message: e.message }));
    try { initToolSource(bundledRaw); } catch (e) { console.error('[multiview] Không khởi tạo được tool:', e.message); }
  }
  createWindow(cfg);
  await createViews(cfg);
  // v12: phím nổi Tool trên lưới (giống IPA) — tạo sau khi có cửa sổ chính.
  createToolFloatWindow();
  syncToolFloatVisibility();
  if (TEST_MODE) {
    await runTests(cfg);
  } else {
    views.forEach((v) => v.webContents.loadURL(GAME_URL));
    // v4: nhịp tự kiểm cập nhật tool mỗi 60s + lối tắt Desktop ở lần mở đầu tiên.
    startToolAutoCheck();
    ensureDesktopShortcut();
    // v6: kiểm lại proxy tự động từng acc (chết thì tự đổi) + kiểm bản phần mềm mới trên server.
    refreshAutoProxies().catch(() => {});
    // v11: nhịp kiểm proxy tự động mỗi 5 phút trong phiên chạy — proxy chết
    // giữa chừng thì tự đổi sang proxy sống khác (danh sách riêng trước).
    setInterval(() => {
      if (proxyWatchBusy) return;
      proxyWatchBusy = true;
      refreshAutoProxies().catch(() => {}).finally(() => { proxyWatchBusy = false; });
    }, 5 * 60 * 1000);
    checkAppUpdateNow('startup').catch(() => {});
  }
});

app.on('window-all-closed', () => app.quit());
