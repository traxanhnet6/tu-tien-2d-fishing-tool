// Cầu nối an toàn cho thanh công cụ của cửa sổ chính (toolbar.html):
// thu lưới thành nút tròn nổi, cập nhật tool ngay, tạo lối tắt Desktop,
// mở cửa sổ Proxy từng tài khoản, kiểm/tải/mở bản phần mềm mới,
// và nhận kết quả cập nhật tool + phần mềm từ tiến trình chính.
// v13 (Bui lệnh 15:03 ngày 2026-12-02, giao diện IPA): dòng trạng thái
// (Tool vX · N ô · Proxy: ô1,ô2...), mã mở khóa, chụp ô, tên ô, tải lại
// mọi khung, cửa sổ Hẹn giờ riêng (bổ sung 15:04).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxDesktop', {
  collapseToBubble: () => ipcRenderer.send('collapse-to-bubble'),
  updateToolNow: () => ipcRenderer.send('update-tool-now'),
  createDesktopShortcut: () => ipcRenderer.send('create-desktop-shortcut'),
  onToolUpdate: (cb) => {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('tool-update', (_e, payload) => cb(payload));
  },
  openProxy: () => ipcRenderer.send('open-proxy-window'),
  // v19: kho tài khoản + tự đăng nhập từng khung.
  openAccounts: () => ipcRenderer.send('open-accounts-window'),
  openRua: () => ipcRenderer.send('open-rua-window'),
  openParty: () => ipcRenderer.send('open-party-window'),
  checkAppUpdate: () => ipcRenderer.invoke('app-update-check'),
  downloadAppUpdate: () => ipcRenderer.invoke('app-update-download'),
  openNewApp: () => ipcRenderer.invoke('app-update-open'),
  onAppUpdate: (cb) => {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('app-update', (_e, payload) => cb(payload));
  },
  // v13: dòng trạng thái + mã khóa + chụp ô + tên ô + tải lại + Hẹn giờ.
  openHengio: () => ipcRenderer.send('open-hengio-window'),
  statusGet: () => ipcRenderer.invoke('toolbar-status-get'),
  onStatus: (cb) => {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('toolbar-status', (_e, payload) => cb(payload));
  },
  keyApply: (code) => ipcRenderer.invoke('key-apply', { code }),
  keyStatusRead: () => ipcRenderer.invoke('key-status-read'),
  keySaved: () => ipcRenderer.invoke('key-saved'),
  onKeyStatus: (cb) => {
    if (typeof cb !== 'function') return;
    ipcRenderer.on('key-status', (_e, payload) => cb(payload));
  },
  // v18: bộ chọn số khung hiển thị 1/2/3/4/6 (như IPA).
  visibleCountGet: () => ipcRenderer.invoke('visible-count-get'),
  visibleCountSet: (count) => ipcRenderer.invoke('visible-count-set', { count }),
  screenshot: () => ipcRenderer.invoke('screenshot-selected'),
  rename: (name) => ipcRenderer.invoke('rename-selected', { name }),
  reloadAll: () => ipcRenderer.invoke('reload-all'),
});
