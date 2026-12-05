// Logic tinh ti le Tam Dinh tu 4 diem moc nguoi dung cham tren anh mat:
// chan toc -> duong may -> chan mui -> cam (theo chieu doc tu tren xuong).
// Chi dung toa do y (chieu cao). App KHONG tu nhan dien khuon mat/diem moc:
// nguoi dung tu cham diem tren anh, ham nay chi tinh ti le tu cac diem do.
// Diem moc co the la toa do chuan hoa 0..1 hoac pixel, mien cung mot he.

// Thu tu cham diem tren anh (tu tren xuong duoi).
export const DIEM_MOC_TAM_DINH = [
  { ma: 'chan-toc', ten: 'Chân tóc (đỉnh trán)', mau: '#c0392b', huongDan: 'Chạm vào điểm cao nhất của trán, ngay chỗ chân tóc bắt đầu.' },
  { ma: 'duong-may', ten: 'Đường mày (giữa hai đầu mày)', mau: '#1565c0', huongDan: 'Chạm vào điểm giữa hai đầu lông mày (ấn đường).' },
  { ma: 'chan-mui', ten: 'Chân mũi (dưới hai cánh mũi)', mau: '#2e7d32', huongDan: 'Chạm vào điểm ngay dưới mũi, chỗ bắt đầu nhân trung.' },
  { ma: 'cam', ten: 'Cằm (điểm thấp nhất)', mau: '#6a1b9a', huongDan: 'Chạm vào điểm thấp nhất của cằm.' },
];

// Chuan hoa diem cham (locationX/locationY trong khung anh hien thi) ve 0..1.
// Tra null neu kich thuoc khong hop le.
export function chuanHoaDiem(locationX, locationY, width, height) {
  if (!width || !height || width <= 0 || height <= 0) return null;
  if (typeof locationX !== 'number' || typeof locationY !== 'number') return null;
  const x = Math.min(1, Math.max(0, locationX / width));
  const y = Math.min(1, Math.max(0, locationY / height));
  return { x, y };
}

// Nguong phan loai: ba phan chenh nhau khong qua 0.12 (12% tong chieu cao mat)
// thi coi la can doi; nguoc lai phan dai nhat la phan "noi".
export const NGUONG_CAN_DOI = 0.12;

function layY(diem, ma) {
  const p = diem ? diem[ma] : null;
  if (!p || typeof p.y !== 'number' || isNaN(p.y)) return null;
  return p.y;
}

// diem: { 'chan-toc': {x,y}, 'duong-may': {x,y}, 'chan-mui': {x,y}, 'cam': {x,y} }
// Tra: { hopLe, lyDo, tiLe: {thuong, trung, ha}, phanTram: {thuong, trung, ha},
//        ma: 'can-doi'|'thuong-noi'|'trung-noi'|'ha-noi'|null, phanDaiNhat, phanNganNhat }
export function tinhTamDinh(diem) {
  const yToc = layY(diem, 'chan-toc');
  const yMay = layY(diem, 'duong-may');
  const yMui = layY(diem, 'chan-mui');
  const yCam = layY(diem, 'cam');
  if (yToc === null || yMay === null || yMui === null || yCam === null) {
    return { hopLe: false, lyDo: 'Chưa đủ 4 điểm mốc. Hãy chạm đủ: chân tóc, đường mày, chân mũi và cằm.', tiLe: null, phanTram: null, ma: null, phanDaiNhat: null, phanNganNhat: null };
  }
  if (!(yToc < yMay && yMay < yMui && yMui < yCam)) {
    return { hopLe: false, lyDo: 'Thứ tự điểm chưa đúng: các điểm phải đi từ trên xuống theo thứ tự chân tóc, đường mày, chân mũi, cằm. Hãy chạm lại.', tiLe: null, phanTram: null, ma: null, phanDaiNhat: null, phanNganNhat: null };
  }
  const tong = yCam - yToc;
  const tiLe = {
    thuong: (yMay - yToc) / tong,
    trung: (yMui - yMay) / tong,
    ha: (yCam - yMui) / tong,
  };
  const phanTram = {
    thuong: Math.round(tiLe.thuong * 100),
    trung: Math.round(tiLe.trung * 100),
    ha: Math.round(tiLe.ha * 100),
  };
  const cacPhan = [
    { ma: 'thuong', ten: 'Thượng đình', tiLe: tiLe.thuong },
    { ma: 'trung', ten: 'Trung đình', tiLe: tiLe.trung },
    { ma: 'ha', ten: 'Hạ đình', tiLe: tiLe.ha },
  ];
  const sapXep = [...cacPhan].sort((a, b) => b.tiLe - a.tiLe);
  const phanDaiNhat = sapXep[0];
  const phanNganNhat = sapXep[2];
  const chenh = phanDaiNhat.tiLe - phanNganNhat.tiLe;
  const ma = chenh <= NGUONG_CAN_DOI ? 'can-doi' : `${phanDaiNhat.ma}-noi`;
  return { hopLe: true, lyDo: '', tiLe, phanTram, ma, phanDaiNhat: phanDaiNhat.ma, phanNganNhat: phanNganNhat.ma };
}
