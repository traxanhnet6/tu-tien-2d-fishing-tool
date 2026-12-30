// Kho tài khoản đăng nhập game cho từng khung (v19 — Bui lệnh 15:06 ngày
// 2026-12-04: kho đăng nhập có ở bản điện thoại nhưng chưa áp cho PC/Linux).
// Đạo hiệu + mật khẩu được mã hoá bằng Electron safeStorage (Windows: DPAPI,
// macOS: Keychain, Linux: libsecret/kwallet). Máy Linux không có kho khoá
// hệ thống (kiểm thật 2026-12-04 trên máy dựng: safeStorage báo
// "unavailable") thì lùi về mã hoá dự phòng AES-256-GCM với khoá ngẫu nhiên
// riêng của máy (tệp fallback-key.bin trong userData, quyền 600) — chống
// đọc trộm tệp thông thường, yếu hơn kho khoá hệ điều hành; cửa sổ Tài
// khoản báo rõ đang dùng lớp nào. Tệp lưu: accounts.enc.json trong
// userData — KHÔNG lưu mật khẩu dạng chữ rõ ở bất kỳ đâu (config.json vẫn
// chỉ chứa tên hiển thị + proxy như cũ).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { safeStorage } = require('electron');

function storePath(userDataDir) {
  return path.join(userDataDir, 'accounts.enc.json');
}

function fallbackKeyPath(userDataDir) {
  return path.join(userDataDir, 'fallback-key.bin');
}

function safeStorageReady() {
  try { return safeStorage.isEncryptionAvailable(); } catch (e) { return false; }
}

// Lớp mã hoá đang dùng: 'safeStorage:<backend>' hoặc 'fallback-aes'.
function encryptionBackend() {
  try {
    if (safeStorageReady()) {
      if (typeof safeStorage.getSelectedStorageBackend === 'function') {
        return 'safeStorage:' + safeStorage.getSelectedStorageBackend();
      }
      return 'safeStorage:' + (process.platform === 'linux' ? 'unknown' : 'os-keystore');
    }
  } catch (e) { /* lùi về dự phòng */ }
  return 'fallback-aes';
}

function fallbackKey(userDataDir) {
  const p = fallbackKeyPath(userDataDir);
  try {
    const k = fs.readFileSync(p);
    if (k.length === 32) return k;
  } catch (e) { /* chưa có khoá — tạo mới */ }
  const k = crypto.randomBytes(32);
  fs.writeFileSync(p, k, { mode: 0o600 });
  return k;
}

// Định dạng lưu: "s1:<base64 safeStorage>" hoặc "f1:<base64 iv|tag|cipher>".
function enc(userDataDir, text) {
  if (!text) return '';
  if (safeStorageReady()) {
    return 's1:' + safeStorage.encryptString(String(text)).toString('base64');
  }
  const key = fallbackKey(userDataDir);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(String(text), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return 'f1:' + Buffer.concat([iv, tag, ct]).toString('base64');
}

function dec(userDataDir, stored) {
  if (!stored) return '';
  try {
    const s = String(stored);
    if (s.startsWith('s1:')) {
      return safeStorage.decryptString(Buffer.from(s.slice(3), 'base64'));
    }
    if (s.startsWith('f1:')) {
      const buf = Buffer.from(s.slice(3), 'base64');
      const iv = buf.subarray(0, 12);
      const tag = buf.subarray(12, 28);
      const ct = buf.subarray(28);
      const decipher = crypto.createDecipheriv('aes-256-gcm', fallbackKey(userDataDir), iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
    }
    // Định dạng cũ (chỉ base64 safeStorage, không tiền tố) — đọc tương thích.
    return safeStorage.decryptString(Buffer.from(s, 'base64'));
  } catch (e) {
    return '';
  }
}

// Đọc toàn bộ kho: { frames: { "1": {userEnc, passEnc, auto, updatedAt}, ... } }
function loadRaw(userDataDir) {
  try {
    const raw = JSON.parse(fs.readFileSync(storePath(userDataDir), 'utf8'));
    if (raw && raw.frames && typeof raw.frames === 'object') return raw;
  } catch (e) { /* chưa có kho */ }
  return { frames: {} };
}

function saveRaw(userDataDir, data) {
  const p = storePath(userDataDir);
  const tmp = p + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, p);
  return true;
}

// Tài khoản của khung index (0-based). Trả null nếu chưa lưu.
function getForFrame(userDataDir, index) {
  const raw = loadRaw(userDataDir);
  const f = raw.frames[String(index + 1)];
  if (!f) return null;
  const user = dec(userDataDir, f.userEnc);
  const pass = dec(userDataDir, f.passEnc);
  if (!user && !pass) return null;
  return { user, pass, auto: f.auto !== false, updatedAt: f.updatedAt || 0 };
}

// Thông tin công khai cho giao diện (không lộ mật khẩu): đạo hiệu + đã lưu mật khẩu chưa.
function publicList(userDataDir, count, names) {
  const raw = loadRaw(userDataDir);
  const out = [];
  for (let i = 0; i < count; i++) {
    const f = raw.frames[String(i + 1)];
    out.push({
      index: i,
      name: (names && names[i]) || ('Acc ' + (i + 1)),
      user: f ? dec(userDataDir, f.userEnc) : '',
      hasPass: !!(f && f.passEnc),
      auto: f ? f.auto !== false : true,
      saved: !!f,
    });
  }
  return out;
}

// Lưu/cập nhật tài khoản cho khung index. pass rỗng = giữ mật khẩu cũ (nếu có).
function setForFrame(userDataDir, index, { user, pass, auto }) {
  const raw = loadRaw(userDataDir);
  const key = String(index + 1);
  const prev = raw.frames[key] || {};
  const nextUser = String(user || '').trim();
  const nextPass = pass != null && String(pass) !== '' ? String(pass) : dec(userDataDir, prev.passEnc);
  if (!nextUser && !nextPass) {
    delete raw.frames[key];
    saveRaw(userDataDir, raw);
    return { ok: true, cleared: true };
  }
  raw.frames[key] = {
    userEnc: enc(userDataDir, nextUser),
    passEnc: enc(userDataDir, nextPass),
    auto: auto !== false,
    updatedAt: Date.now(),
  };
  saveRaw(userDataDir, raw);
  return { ok: true };
}

function clearForFrame(userDataDir, index) {
  const raw = loadRaw(userDataDir);
  delete raw.frames[String(index + 1)];
  saveRaw(userDataDir, raw);
  return { ok: true };
}

module.exports = {
  encryptionBackend,
  getForFrame,
  publicList,
  setForFrame,
  clearForFrame,
};
