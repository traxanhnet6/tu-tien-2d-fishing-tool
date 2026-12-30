// Cầu nối an toàn cho cửa sổ Tài khoản (accounts.html): đọc/lưu/xoá tài khoản
// đăng nhập từng khung. Mật khẩu chỉ đi từ giao diện xuống tiến trình chính
// để mã hoá lưu (safeStorage) — giao diện không bao giờ đọc lại mật khẩu đã lưu.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxAccounts', {
  getConfig: () => ipcRenderer.invoke('accounts-get'),
  set: (payload) => ipcRenderer.invoke('accounts-set', payload),
  clear: (payload) => ipcRenderer.invoke('accounts-clear', payload),
});
