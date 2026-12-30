// Cầu nối an toàn cho cửa sổ Hẹn giờ riêng (hengio.html, v13): đọc/lưu cài
// đặt hẹn giờ theo từng chức năng (khung giờ Từ–đến giờ VN + bật/tắt + khung
// riêng Luyện Khí/Trúc Cơ) và áp xuống tool trong mọi khung qua htSet —
// cùng cài đặt với cửa sổ Cài đặt tổ đội (appCfg.hengio, ttpx_hengio_v1 của
// tool), như hộp thoại Hẹn giờ của APK.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxHengio', {
  getConfig: () => ipcRenderer.invoke('hengio-get'),
  save: (payload) => ipcRenderer.invoke('hengio-save', payload),
  apply: (payload) => ipcRenderer.invoke('hengio-apply', payload),
});
