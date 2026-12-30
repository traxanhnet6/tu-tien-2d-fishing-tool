// Cập nhật tool Tu Tiên Pixel từ server tool (GitHub raw) cho app desktop MultiView.
// Mẫu theo ToolUpdater.kt của APK: khi mở app, kiểm version.txt (kèm ?t= chống đệm CDN),
// có bản mới hơn bản đang dùng thì tự tải tutienpixel-tool.user.js, kiểm chứng
// (@version trong tệp tải về phải khớp version.txt, tệp đủ lớn, chứa __ttpxTool),
// ghi nguyên tử vào thư mục dữ liệu người dùng (userData) rồi dùng cho mọi khung.
// Không tải được / kiểm chứng không đạt → giữ nguyên bản nhúng kèm app (hoặc bản đã tải trước đó).
const fs = require('fs');
const path = require('path');
const https = require('https');

const TOOL_SERVER_BASE =
  'https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel';
const DOWNLOADED_TOOL_NAME = 'tool-downloaded.js';
const DOWNLOADED_TOOL_VERSION_NAME = 'tool-downloaded-version.txt';
const LAST_CHECK_NAME = 'tool-last-check.txt';
const CHECK_THROTTLE_MS = 60_000; // như APK: mở app liên tiếp trong 60s chỉ kiểm server 1 lần
const MIN_TOOL_BYTES = 10000;

function extractToolVersion(raw) {
  if (!raw) return null;
  const m = String(raw).slice(0, 4000).match(/@version\s+(\S+)/);
  return m ? m[1].trim() : null;
}

function stripToolMetadata(raw) {
  return String(raw).replace(/^\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\s*/, '');
}

function isNewerVersion(remote, current) {
  const parts = (v) => String(v || '').trim().split('.').map((x) => parseInt(x, 10) || 0);
  const r = parts(remote);
  const c = parts(current);
  for (let i = 0; i < Math.max(r.length, c.length); i++) {
    const rv = r[i] || 0;
    const cv = c[i] || 0;
    if (rv !== cv) return rv > cv;
  }
  return false;
}

function writeAtomic(target, text) {
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  try {
    fs.renameSync(tmp, target);
  } catch (e) {
    fs.writeFileSync(target, text, 'utf8');
    try { fs.unlinkSync(tmp); } catch (_) { /* bỏ qua */ }
  }
}

function httpGetText(url, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'ToolTuTienPixel-Desktop' } }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error('HTTP ' + res.statusCode));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('hết giờ tải (' + timeoutMs + 'ms)')));
    req.on('error', reject);
  });
}

function readDownloaded(userDataDir) {
  try {
    const file = path.join(userDataDir, DOWNLOADED_TOOL_NAME);
    if (!fs.existsSync(file) || fs.statSync(file).size <= MIN_TOOL_BYTES) return null;
    const raw = fs.readFileSync(file, 'utf8');
    let version = null;
    try {
      const v = fs.readFileSync(path.join(userDataDir, DOWNLOADED_TOOL_VERSION_NAME), 'utf8').trim();
      if (v) version = v;
    } catch (e) { /* dự phòng đọc @version trong mã */ }
    if (!version) version = extractToolVersion(raw);
    if (!version) return null;
    return { raw, version };
  } catch (e) {
    return null;
  }
}

/** Chọn bản tool tốt nhất hiện có trên máy: bản đã tải từ server nếu mới hơn (hoặc bằng) bản nhúng. */
function pickBestTool({ bundledRaw, userDataDir }) {
  const bundledVersion = extractToolVersion(bundledRaw) || '?';
  const downloaded = userDataDir ? readDownloaded(userDataDir) : null;
  if (downloaded && !isNewerVersion(bundledVersion, downloaded.version)) {
    return { raw: downloaded.raw, version: downloaded.version, source: 'downloaded', bundledVersion };
  }
  return { raw: bundledRaw, version: bundledVersion, source: 'bundled', bundledVersion };
}

/**
 * Kiểm tra server tool, có bản mới thì tải + kiểm chứng + ghi nguyên tử vào userData.
 * Trả về { status: 'updated'|'latest'|'error'|'disabled'|'throttled', version, remoteVersion?, message? }.
 * Không ném lỗi ra ngoài — lỗi nào cũng lùi về bản hiện có.
 * fetchText: hàm tải chữ (mặc định httpGetText) — cho phép kiểm thử độc lập.
 */
async function checkAndUpdateTool({ userDataDir, bundledRaw, enabled = true, fetchText = httpGetText, force = false, log = () => {} }) {
  const current = pickBestTool({ bundledRaw, userDataDir });
  if (!enabled) return { status: 'disabled', version: current.version };
  try {
    const stampFile = path.join(userDataDir, LAST_CHECK_NAME);
    if (!force && fs.existsSync(stampFile) && Date.now() - fs.statSync(stampFile).mtimeMs < CHECK_THROTTLE_MS) {
      log('[cập nhật tool] Vừa kiểm tra trong 60s — bỏ qua lượt này, đang dùng v' + current.version);
      return { status: 'throttled', version: current.version };
    }
    try { fs.writeFileSync(stampFile, String(Date.now())); } catch (e) { /* không ghi được dấu thì vẫn kiểm */ }

    const bust = Date.now();
    const remoteVersion = (await fetchText(TOOL_SERVER_BASE + '/version.txt?t=' + bust)).trim();
    if (!remoteVersion || !isNewerVersion(remoteVersion, current.version)) {
      log('[cập nhật tool] Đã là bản mới nhất v' + current.version + ' (server: ' + (remoteVersion || '?') + ')');
      return { status: 'latest', version: current.version, remoteVersion: remoteVersion || null };
    }
    log('[cập nhật tool] Có bản mới v' + remoteVersion + ' (đang dùng v' + current.version + ') — đang tải…');
    const script = await fetchText(TOOL_SERVER_BASE + '/tutienpixel-tool.user.js?t=' + bust, 30000);
    if (!script || script.length < MIN_TOOL_BYTES || !script.includes('__ttpxTool')) {
      throw new Error('tệp tool tải về không hợp lệ');
    }
    const scriptVersion = extractToolVersion(script);
    if (scriptVersion !== remoteVersion) {
      throw new Error('@version trong tệp (' + (scriptVersion || '?') + ') không khớp version.txt (' + remoteVersion + ')');
    }
    writeAtomic(path.join(userDataDir, DOWNLOADED_TOOL_NAME), script);
    writeAtomic(path.join(userDataDir, DOWNLOADED_TOOL_VERSION_NAME), remoteVersion);
    log('[cập nhật tool] Đã tải + kiểm chứng v' + remoteVersion + ' — áp cho mọi khung');
    return { status: 'updated', version: remoteVersion, remoteVersion };
  } catch (e) {
    log('[cập nhật tool] Không cập nhật được (' + e.message + ') — dùng bản hiện có v' + current.version);
    return { status: 'error', version: current.version, message: e.message };
  }
}

module.exports = {
  TOOL_SERVER_BASE,
  DOWNLOADED_TOOL_NAME,
  DOWNLOADED_TOOL_VERSION_NAME,
  extractToolVersion,
  stripToolMetadata,
  isNewerVersion,
  pickBestTool,
  checkAndUpdateTool,
  httpGetText,
};
