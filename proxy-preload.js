// Cầu nối an toàn cho cửa sổ Proxy (proxy.html): đọc/áp/kiểm/tìm proxy từng tài khoản.
// v11: thêm lưu danh sách proxy riêng + gán proxy mọi acc + tắt proxy mọi acc.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxProxy', {
  getConfig: () => ipcRenderer.invoke('proxy-get'),
  apply: (payload) => ipcRenderer.invoke('proxy-apply', payload),
  test: (payload) => ipcRenderer.invoke('proxy-test', payload),
  findAuto: (payload) => ipcRenderer.invoke('proxy-find-auto', payload),
  saveCustom: (payload) => ipcRenderer.invoke('proxy-custom-save', payload),
  assignAll: () => ipcRenderer.invoke('proxy-assign-all'),
  offAll: () => ipcRenderer.invoke('proxy-off-all'),
});
