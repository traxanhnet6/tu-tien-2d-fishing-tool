// Cầu nối an toàn cho cửa sổ nút tròn nổi (bubble.html):
// kéo nút, mở/đóng menu nhanh, mở tài khoản, chạy tác vụ, bấm giữ dừng/mở tất cả,
// tự ẩn sát cạnh màn hình, và nhận trạng thái tài khoản từ tiến trình chính.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxBubble', {
  moveTo: (x, y) => ipcRenderer.send('bubble-move', { x, y }),
  restore: () => ipcRenderer.send('bubble-restore'),
  toggleMenu: (open) => ipcRenderer.send('bubble-menu', { open: !!open }),
  menuAction: (action, index) => ipcRenderer.send('bubble-menu-action', { action, index }),
  openAccount: (index) => ipcRenderer.send('bubble-open-account', { index }),
  runTask: (index, fn) => ipcRenderer.send('bubble-run-task', { index, fn }),
  // v12: chạy chế độ tool theo mode (đủ mọi chế độ) — all=true áp mọi khung.
  runMode: (mode, index, all) => ipcRenderer.send('bubble-run-task', { mode, index, all: !!all }),
  toggleAll: () => ipcRenderer.send('bubble-toggle-all'),
  edgeHide: () => ipcRenderer.send('bubble-edge-hide'),
  edgeShow: () => ipcRenderer.send('bubble-edge-show'),
  onStatus: (cb) => ipcRenderer.on('bubble-status', (_e, data) => { try { cb(data); } catch (err) { /* bỏ qua */ } }),
});
