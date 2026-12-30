// Cầu nối an toàn cho cửa sổ Cài đặt tổ đội + Hẹn giờ (party.html): đọc/lưu
// cài đặt tổ đội dùng chung (danh sách tên thành viên tối đa 5 + vai từng
// khung) và hẹn giờ theo từng chức năng (khung giờ Từ–đến giờ VN + bật/tắt),
// áp xuống tool trong mọi khung qua window.__ttpxTool (ruaNamesSet +
// ruaRoleSet + htSet) — cùng cài đặt với Tổ đội rùa/Auto Farm/Lịch trình/Yên
// Lãng/Huyết Xích của tool (ruaPartyPlan) và hẹn giờ ttpx_hengio_v1 của tool.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ttpxParty', {
  getConfig: () => ipcRenderer.invoke('party-get'),
  save: (payload) => ipcRenderer.invoke('party-save', payload),
  apply: (payload) => ipcRenderer.invoke('party-apply', payload),
});
