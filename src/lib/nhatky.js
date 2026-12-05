// Nhat ky van menh: ham thuan (khong dung AsyncStorage truc tiep) de App.js luu
// xuong AsyncStorage va test kiem chung duoc viec luu/doc.
// Moi muc: { id, time (ISO), loai, tieuDe, chiTiet, ghiChuKetQua }

export const NHAT_KY_KEY = 'kinhdich.nhatky.v1';

export function taoMucNhatKy({ loai, tieuDe, chiTiet, time = new Date() }) {
  return {
    id: `${time.getTime()}-${Math.floor(Math.random() * 100000)}`,
    time: time.toISOString(),
    loai: loai || 'Khác',
    tieuDe: tieuDe || '',
    chiTiet: chiTiet || '',
    ghiChuKetQua: '',
  };
}

export function themMucNhatKy(list, muc) {
  return [muc, ...(Array.isArray(list) ? list : [])];
}

export function capNhatGhiChu(list, id, ghiChu) {
  return (Array.isArray(list) ? list : []).map(m => (m.id === id ? { ...m, ghiChuKetQua: ghiChu } : m));
}

export function xoaMucNhatKy(list, id) {
  return (Array.isArray(list) ? list : []).filter(m => m.id !== id);
}

export function locNhatKy(list, loai) {
  const arr = Array.isArray(list) ? list : [];
  return !loai || loai === 'Tất cả' ? arr : arr.filter(m => m.loai === loai);
}

export function serializeNhatKy(list) {
  return JSON.stringify(Array.isArray(list) ? list : []);
}

export function parseNhatKy(str) {
  try {
    const v = JSON.parse(str || '[]');
    return Array.isArray(v) ? v.filter(m => m && m.id && m.time) : [];
  } catch (e) {
    return [];
  }
}
