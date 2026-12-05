// Cơ chế tự cập nhật: tải tệp khai báo bản mới nhất trên server (GitHub raw),
// so phiên bản, nếu mới hơn thì báo trong app + nút tải bản mới.
// Mẫu theo cơ chế kiểm tra version.txt của các app trước của Bui.
import { APP_VERSION, UPDATE_MANIFEST_URL, RELEASES_URL } from './version.js';

// So hai chuỗi phiên bản dạng "1.2.3". Trả về 1 nếu a > b, -1 nếu a < b, 0 nếu bằng.
export function compareVersion(a, b) {
  const pa = String(a || '0').split('.').map(x => parseInt(x, 10) || 0);
  const pb = String(b || '0').split('.').map(x => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

export function isNewerVersion(remote, current) {
  return compareVersion(remote, current) > 0;
}

// Đọc tệp khai báo (JSON) -> { version, notes, url } theo nền tảng.
// platform: 'android' | 'ios'. Thiếu link riêng thì dùng link chung / trang phát hành.
export function parseManifest(json, platform) {
  if (!json || typeof json !== 'object') return null;
  const version = typeof json.version === 'string' ? json.version.trim() : '';
  if (!version) return null;
  const url =
    (platform === 'ios' ? json.ipaUrl : json.apkUrl) || json.url || RELEASES_URL;
  return {
    version,
    notes: typeof json.notes === 'string' ? json.notes : '',
    url,
    fileName: typeof json.fileName === 'string' ? json.fileName : '',
  };
}

// Kiểm tra bản mới. fetchFn cho phép tiêm khi test (mặc định dùng fetch toàn cục).
// Trả về { status: 'update'|'latest'|'error', current, remote?, notes?, url?, message? }.
export async function checkForUpdate({ platform = 'android', fetchFn, manifestUrl = UPDATE_MANIFEST_URL, current = APP_VERSION } = {}) {
  const doFetch = fetchFn || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return { status: 'error', current, message: 'Thiết bị không hỗ trợ tải dữ liệu.' };
  try {
    const bust = manifestUrl.includes('?') ? '&t=' + Date.now() : '?t=' + Date.now();
    const res = await doFetch(manifestUrl + bust);
    if (!res || (res.ok === false)) {
      return { status: 'error', current, message: 'Không tải được thông tin bản mới (máy chủ trả lỗi).' };
    }
    const json = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
    const m = parseManifest(json, platform);
    if (!m) return { status: 'error', current, message: 'Thông tin bản mới trên máy chủ không đúng định dạng.' };
    if (isNewerVersion(m.version, current)) {
      return { status: 'update', current, remote: m.version, notes: m.notes, url: m.url, fileName: m.fileName };
    }
    return { status: 'latest', current, remote: m.version };
  } catch (e) {
    return { status: 'error', current, message: 'Không kết nối được máy chủ cập nhật. Hãy kiểm tra mạng rồi thử lại.' };
  }
}
