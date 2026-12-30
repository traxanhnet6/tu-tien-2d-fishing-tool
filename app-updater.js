// Tự cập nhật PHẦN MỀM (app .exe) qua server — bổ sung lệnh Bui 12:53 ngày
// 2026-11-29 (v4/v5 mới chỉ tự cập nhật TOOL trong game, chưa cập nhật app).
//
// Cách làm: app đọc manifest `pc-app-version.json` trên server tool (cùng kho
// GitHub với tool — raw.githubusercontent.com/.../tutienpixel-host/tutienpixel/):
//   { "version": "1.5.0", "fileName": "TuTienPixel-MultiView-...-v6.exe",
//     "url": "<link tải trực tiếp>", "notes": "..." }
// Có bản mới hơn bản đang chạy → tải tệp .exe mới về cạnh bản đang chạy
// (thư mục PORTABLE_EXECUTABLE_DIR của bản portable), rồi mở bản mới + thoát
// bản cũ. Bản portable không tự ghi đè chính nó khi đang chạy nên giữ cả hai
// tệp; Bui xóa bản cũ sau khi bản mới chạy ổn.
const https = require('https');
const fs = require('fs');
const path = require('path');

const MANIFEST_URL =
  'https://raw.githubusercontent.com/traxanhnet6/tu-tien-2d-fishing-tool/tutienpixel-host/tutienpixel/pc-app-version.json';

function httpGetText(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'ToolTuTienPixel-Desktop' } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.setTimeout(timeoutMs || 10000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

// So sánh phiên bản dạng x.y.z — trả -1/0/1 (a nhỏ hơn/bằng/lớn hơn b).
function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

// Kiểm bản mới trên server. Trả {status:'latest'|'available'|'error', ...}.
async function checkAppUpdate({ currentVersion, fetchText = httpGetText, log = () => {} }) {
  try {
    const bust = Date.now().toString(36);
    const raw = await fetchText(MANIFEST_URL + '?t=' + bust, 10000);
    const m = JSON.parse(raw);
    if (!m || !m.version || !m.url) return { status: 'error', message: 'manifest thiếu version/url' };
    const newer = compareVersions(m.version, currentVersion) > 0;
    log('Cập nhật phần mềm: bản đang chạy v' + currentVersion + ', server v' + m.version + (newer ? ' — CÓ BẢN MỚI' : ' — đã mới nhất'));
    return {
      status: newer ? 'available' : 'latest',
      version: m.version,
      currentVersion,
      url: m.url,
      fileName: m.fileName || ('TuTienPixel-MultiView-v' + m.version + '.exe'),
      notes: m.notes || '',
    };
  } catch (e) {
    return { status: 'error', message: e.message, currentVersion };
  }
}

// Tải tệp .exe mới (theo redirect của Drive), ghi tạm rồi đổi tên khi xong.
// onProgress(percent) tùy chọn. Trả đường dẫn tệp đã tải.
function downloadAppUpdate({ url, destDir, fileName, onProgress = () => {}, log = () => {} }) {
  return new Promise((resolve, reject) => {
    const dest = path.join(destDir, fileName);
    const tmp = dest + '.part';
    const follow = (u, hops) => {
      if (hops > 6) { reject(new Error('quá nhiều redirect')); return; }
      const req = https.get(u, { headers: { 'User-Agent': 'ToolTuTienPixel-Desktop' } }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          follow(new URL(res.headers.location, u).toString(), hops + 1);
          return;
        }
        if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
        const total = parseInt(res.headers['content-length'] || '0', 10);
        let got = 0;
        let lastPct = -1;
        const out = fs.createWriteStream(tmp);
        res.on('data', (c) => {
          got += c.length;
          if (total > 0) {
            const pct = Math.floor((got / total) * 100);
            if (pct !== lastPct) { lastPct = pct; onProgress(pct); }
          }
        });
        res.pipe(out);
        out.on('finish', () => {
          out.close(() => {
            // Kiểm tra sơ bộ: tệp .exe thật phải lớn (app ~110MB) — nhỏ bất thường là tải lỗi/trang HTML.
            let size = 0;
            try { size = fs.statSync(tmp).size; } catch (e) { /* bỏ qua */ }
            if (size < 10 * 1024 * 1024) {
              try { fs.unlinkSync(tmp); } catch (e) { /* bỏ qua */ }
              reject(new Error('tệp tải về quá nhỏ (' + size + ' byte) — link tải có thể đã đổi'));
              return;
            }
            try { fs.renameSync(tmp, dest); } catch (e) { reject(e); return; }
            log('Cập nhật phần mềm: đã tải xong ' + dest + ' (' + size + ' byte)');
            resolve(dest);
          });
        });
        out.on('error', reject);
        res.on('error', reject);
      });
      req.setTimeout(120000, () => req.destroy(new Error('timeout tải bản mới')));
      req.on('error', reject);
    };
    follow(url, 0);
  });
}

module.exports = { MANIFEST_URL, compareVersions, checkAppUpdate, downloadAppUpdate };
