// Cầu nối an toàn cho phím nổi Tool (toolfloat.html): kéo nút, mở/đóng
// menu tròn, áp chế độ tool cho tất cả các khung hoặc từng khung, và nhận
// lệnh đóng menu từ tiến trình chính khi cửa sổ chính ẩn/thu nhỏ.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxToolFloat', {
  moveTo: (x, y) => ipcRenderer.send('toolfloat-move', { x, y }),
  toggleMenu: (open) => ipcRenderer.send('toolfloat-menu', { open: !!open }),
  applyMode: (mode, index, all) => ipcRenderer.send('toolfloat-apply', { mode, index, all: !!all }),
  onClose: (cb) => ipcRenderer.on('toolfloat-close', () => { try { cb(); } catch (err) { /* bỏ qua */ } }),
});
