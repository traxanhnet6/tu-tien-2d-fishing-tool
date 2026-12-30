// Cầu nối an toàn cho cửa sổ Tổ đội rùa (rua.html): đọc/lưu cài đặt tổ đội rùa
// (danh sách tên trong nhóm, vai từng khung, khu farm trong miếu) và bắt đầu
// tổ đội rùa cho mọi khung đang mở.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxRua', {
  getConfig: () => ipcRenderer.invoke('rua-get'),
  save: (payload) => ipcRenderer.invoke('rua-save', payload),
  start: (payload) => ipcRenderer.invoke('rua-start', payload),
  stopAll: () => ipcRenderer.invoke('rua-stop-all'),
});
