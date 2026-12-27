// Bo may tinh cua app Kinh Dich Xem Menh - tat ca loi luan tu soan bang tieng Viet doi thuong.
// Nguon tham khao (thu muc TAI LIEU TAROT tren Drive cua Bui): Kinh Dich Tron Bo (Ngo Tat To),
// Kinh Dich Doan 384 Que, Mai Hoa Dich So, Tang Sang Boc Dich, Bat Tu Nhap Mon,
// Chiem Tinh Hoc Co Ban, So Luoc Co Ban Ve Than So Hoc.
import { HEXAGRAMS, TRIGRAMS, hexagramByLines, hexagramByNumber } from '../data/hexagrams';

export const CAN = ['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
export const CHI = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
export const CAN_HANH = ['Mộc','Mộc','Hỏa','Hỏa','Thổ','Thổ','Kim','Kim','Thủy','Thủy'];
export const CHI_HANH = ['Thủy','Thổ','Mộc','Mộc','Thổ','Hỏa','Hỏa','Thổ','Kim','Kim','Thổ','Thủy'];
export const HANH_LIST = ['Kim','Mộc','Thủy','Hỏa','Thổ'];
// Nạp âm 60 hoa giáp (mỗi cặp 2 năm chung 1 nạp âm) - bang chuan co dien
export const NAP_AM = [
  'Hải Trung Kim','Hải Trung Kim','Lư Trung Hỏa','Lư Trung Hỏa','Đại Lâm Mộc','Đại Lâm Mộc','Lộ Bàng Thổ','Lộ Bàng Thổ','Kiếm Phong Kim','Kiếm Phong Kim',
  'Sơn Đầu Hỏa','Sơn Đầu Hỏa','Giản Hạ Thủy','Giản Hạ Thủy','Thành Đầu Thổ','Thành Đầu Thổ','Bạch Lạp Kim','Bạch Lạp Kim','Dương Liễu Mộc','Dương Liễu Mộc',
  'Tuyền Trung Thủy','Tuyền Trung Thủy','Ốc Thượng Thổ','Ốc Thượng Thổ','Tích Lịch Hỏa','Tích Lịch Hỏa','Tùng Bách Mộc','Tùng Bách Mộc','Trường Lưu Thủy','Trường Lưu Thủy',
  'Sa Trung Kim','Sa Trung Kim','Sơn Hạ Hỏa','Sơn Hạ Hỏa','Bình Địa Mộc','Bình Địa Mộc','Bích Thượng Thổ','Bích Thượng Thổ','Kim Bạch Kim','Kim Bạch Kim',
  'Phú Đăng Hỏa','Phú Đăng Hỏa','Thiên Hà Thủy','Thiên Hà Thủy','Đại Dịch Thổ','Đại Dịch Thổ','Thoa Xuyến Kim','Thoa Xuyến Kim','Tang Đố Mộc','Tang Đố Mộc',
  'Đại Khê Thủy','Đại Khê Thủy','Sa Trung Thổ','Sa Trung Thổ','Thiên Thượng Hỏa','Thiên Thượng Hỏa','Thạch Lựu Mộc','Thạch Lựu Mộc','Đại Hải Thủy','Đại Hải Thủy',
];
export function napAmHanh(napAm) {
  for (const h of HANH_LIST) if (napAm.endsWith(h)) return h;
  return 'Thổ';
}
// Tương sinh: Mộc->Hỏa->Thổ->Kim->Thủy->Mộc ; Tương khắc: Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim, Kim khắc Mộc
export const SINH = { 'Mộc':'Hỏa', 'Hỏa':'Thổ', 'Thổ':'Kim', 'Kim':'Thủy', 'Thủy':'Mộc' };
export const KHAC = { 'Mộc':'Thổ', 'Thổ':'Thủy', 'Thủy':'Hỏa', 'Hỏa':'Kim', 'Kim':'Mộc' };
export function quanHeHanh(a, b) {
  if (a === b) return 'cùng hành (bình hòa, hỗ trợ nhau)';
  if (SINH[a] === b) return `${a} sinh ${b} (nuôi dưỡng, thuận lợi)`;
  if (SINH[b] === a) return `${b} sinh ${a} (được nuôi dưỡng, thuận lợi)`;
  if (KHAC[a] === b) return `${a} khắc ${b} (áp chế, cần cẩn thận)`;
  if (KHAC[b] === a) return `${b} khắc ${a} (bị áp chế, cần cẩn thận)`;
  return 'không trực tiếp sinh khắc';
}

export function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const y2 = y + 4800 - a;
  const m2 = m + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}
// Mốc ngày Giáp Tý: 1949-10-01 (thường dùng trong lịch vạn niên)
const JDN_GIAP_TY = 2433191;
export function canChiDay(y, m, d) {
  const idx = ((jdn(y, m, d) - JDN_GIAP_TY) % 60 + 60) % 60;
  return { can: idx % 10, chi: idx % 12, idx, ten: CAN[idx % 10] + ' ' + CHI[idx % 12] };
}
export function canChiYear(year, month, day) {
  // Năm can chi đổi vào Lập Xuân (khoảng 4/2) - dung moc 4/2 de don gian
  let y = year;
  if (month < 2 || (month === 2 && day < 4)) y = year - 1;
  const idx = ((y - 4) % 60 + 60) % 60; // năm 4 SCN = Giáp Tý
  return { can: idx % 10, chi: idx % 12, idx, ten: CAN[idx % 10] + ' ' + CHI[idx % 12], namAm: y };
}
// Tiết khí xấp xỉ: tháng can chi bắt đầu từ các ngày tiết (mốc gần đúng)
const TIET_DATES = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7]; // ngay bat dau thang chi tu thang 1 (Dan)
export function canChiMonth(year, month, day) {
  // Tháng Dần bắt đầu khoảng 4/2; xác định tháng chi theo tiết gần đúng
  let chiMonth;
  // mốc: (tháng dương, ngày tiết) -> chi tháng
  const moc = [[1,6,1],[2,4,2],[3,6,3],[4,5,4],[5,6,5],[6,6,6],[7,7,7],[8,8,8],[9,8,9],[10,8,10],[11,7,11],[12,7,0]];
  chiMonth = 0;
  for (let i = 0; i < 12; i++) {
    const [mm, dd, chi] = moc[i];
    if (month > mm || (month === mm && day >= dd)) chiMonth = chi;
  }
  if (month === 1 && day < 6) chiMonth = 0;
  const yc = canChiYear(year, month, day);
  // Can tháng Dần = (can năm * 2 + 2) % 10 theo quy tắc ngũ hổ độn
  const canDan = (yc.can * 2 + 2) % 10;
  const offset = ((chiMonth - 2) % 12 + 12) % 12;
  const can = (canDan + offset) % 10;
  return { can, chi: chiMonth, ten: CAN[can] + ' ' + CHI[chiMonth] };
}
export function canChiHour(dayCan, hour) {
  const chi = Math.floor(((hour + 1) % 24) / 2);
  const canTy = (dayCan * 2) % 10; // ngũ thử độn: can giờ Tý
  const can = (canTy + chi) % 10;
  return { can, chi, ten: CAN[can] + ' ' + CHI[chi] };
}
export function batTu(date, hour) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  const nam = canChiYear(y, m, d);
  const thang = canChiMonth(y, m, d);
  const ngay = canChiDay(y, m, d);
  const gio = canChiHour(ngay.can, hour);
  const tru = [
    { ten: 'Năm', ...nam }, { ten: 'Tháng', ...thang }, { ten: 'Ngày', ...ngay }, { ten: 'Giờ', ...gio },
  ].map(t => ({ ...t, canTen: CAN[t.can], chiTen: CHI[t.chi], hanhCan: CAN_HANH[t.can], hanhChi: CHI_HANH[t.chi] }));
  const dem = { Kim: 0, Mộc: 0, Thủy: 0, Hỏa: 0, Thổ: 0 };
  tru.forEach(t => { dem[t.hanhCan]++; dem[t.hanhChi]++; });
  const nhatChu = CAN_HANH[ngay.can];
  const napAmNam = NAP_AM[nam.idx];
  return { tru, dem, nhatChu, napAmNam, hanhNam: napAmHanh(napAmNam) };
}

// ---------- Lập quẻ ----------
export function gieoBaXuChiTiet(rng = Math.random) {
  // Như gieoBaXu nhưng giữ mặt từng đồng xu để sân khấu hình ảnh tung xu đúng mặt thật.
  // Trả về { values: [tổng 6..9 theo hào 1..6], coins: [[mặt 3 xu hào 1], ...] } (ngửa=3, sấp=2).
  const coins = [];
  const values = [];
  for (let i = 0; i < 6; i++) {
    const ba = [0, 1, 2].map(() => (rng() < 0.5 ? 3 : 2));
    coins.push(ba);
    values.push(ba[0] + ba[1] + ba[2]);
  }
  return { values, coins };
}
export function gieoBaXu() {
  // 3 đồng xu: mặt ngửa (dương)=3, mặt sấp=2; tổng 6=lão âm (động), 7=thiếu dương, 8=thiếu âm, 9=lão dương (động)
  return gieoBaXuChiTiet().values; // [hào1..hào6] giá trị 6/7/8/9
}
export function linesToHex(values) {
  const lines = values.map(v => (v === 7 || v === 9) ? 1 : 0);
  const dong = values.map((v, i) => (v === 6 || v === 9) ? i + 1 : 0).filter(Boolean);
  const bienLines = lines.map((l, i) => dong.includes(i + 1) ? 1 - l : l);
  return {
    hex: hexagramByLines(lines),
    bien: dong.length ? hexagramByLines(bienLines) : null,
    dong, lines, bienLines,
  };
}
const SO_TIEN_THIEN = { 'Càn':1,'Đoài':2,'Ly':3,'Chấn':4,'Tốn':5,'Khảm':6,'Cấn':7,'Khôn':8 };
const TRI_BY_SO = { 1:'Càn',2:'Đoài',3:'Ly',4:'Chấn',5:'Tốn',6:'Khảm',7:'Cấn',8:'Khôn' };
function mod8(n) { const r = n % 8; return r === 0 ? 8 : r; }
function mod6(n) { const r = n % 6; return r === 0 ? 6 : r; }
export function maiHoaTheoGio(date) {
  const yc = canChiYear(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const soNam = yc.chi + 1; // Tý=1..Hợi=12
  const thang = date.getMonth() + 1;
  const ngay = date.getDate();
  const gioChi = Math.floor(((date.getHours() + 1) % 24) / 2) + 1;
  const tong1 = soNam + thang + ngay;
  const tong2 = tong1 + gioChi;
  const upper = TRI_BY_SO[mod8(tong1)];
  const lower = TRI_BY_SO[mod8(tong2)];
  const dong = [mod6(tong2)];
  const lines = [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines];
  const bienLines = lines.map((l, i) => dong.includes(i + 1) ? 1 - l : l);
  return { hex: hexagramByLines(lines), bien: hexagramByLines(bienLines), dong, lines, bienLines,
    cach: `Năm ${CHI[yc.chi]} (số ${soNam}) + tháng ${thang} + ngày ${ngay} = ${tong1} → quẻ trên ${upper}; cộng giờ (số ${gioChi}) = ${tong2} → quẻ dưới ${lower}, hào động ${dong[0]}` };
}
export function maiHoaTheoSo(a, b) {
  const upper = TRI_BY_SO[mod8(a)];
  const lower = TRI_BY_SO[mod8(b)];
  const dong = [mod6(a + b)];
  const lines = [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines];
  const bienLines = lines.map((l, i) => dong.includes(i + 1) ? 1 - l : l);
  return { hex: hexagramByLines(lines), bien: hexagramByLines(bienLines), dong, lines, bienLines,
    cach: `Số thứ nhất ${a} → quẻ trên ${upper}; số thứ hai ${b} → quẻ dưới ${lower}; tổng ${a + b} → hào động ${dong[0]}` };
}
export function maiHoaTheoVat(soLuong, soNet) {
  return maiHoaTheoSo(soLuong, soNet);
}
export function bocXam(rng = Math.random) {
  // Bốc xăm ở chùa: lắc ống, một que rơi ra mang số 1..64 ứng với quẻ cùng số.
  const soXam = 1 + Math.floor(rng() * 64);
  const hex = hexagramByNumber(soXam);
  return { hex, bien: null, dong: [], lines: [...hex.lines], bienLines: [...hex.lines], soXam,
    cach: `Bốc xăm ở chùa: lắc ống xăm, que số ${soXam} rơi ra — ứng với Quẻ ${hex.n}: ${hex.name}.` };
}
// Gieo quẻ đời thượng cổ bằng cỏ thi (蓍草) — phép Đại Diễn trong Hệ Từ:
// "Đại Diễn chi số ngũ thập, kỳ dụng tứ thập hữu cửu" — 50 thẻ, gác 1 thẻ Thái Cực
// không dùng, còn 49 thẻ. Mỗi hào làm 3 biến (tam biến thành hào):
//   phân nhị: chia 49 thẻ thành 2 phần tượng trời/đất;
//   quải nhất: treo 1 thẻ ở tay trái tượng tam tài (trời-đất-người);
//   lặc tứ: đếm từng phần theo 4 thẻ một lượt tượng bốn mùa;
//   quy kỳ: gộp số dư hai phần + thẻ treo bỏ đi.
// Biến 1 bỏ 5 hoặc 9 thẻ, biến 2-3 bỏ 4 hoặc 8 thẻ; sau 3 biến còn 24/28/32/36 thẻ,
// chia 4 được 6 (lão âm động), 7 (thiếu dương), 8 (thiếu âm), 9 (lão dương động).
// Xác suất gần cổ pháp: 6 ≈ 1/16, 7 ≈ 5/16, 8 ≈ 7/16, 9 ≈ 3/16 (khác gieo xu đều 2/8 mỗi loại).
export function gieoCoThi(rng = Math.random) {
  const values = [];
  const chiTiet = []; // theo hào 1..6: 3 biến, mỗi biến ghi số thẻ từng bước cho sân khấu diễn lại
  for (let hao = 0; hao < 6; hao++) {
    let con = 49;
    const cacBien = [];
    for (let bien = 0; bien < 3; bien++) {
      // Chia ngẫu nhiên nhưng tránh phần quá ít thẻ (tay người chia không bao giờ 1-2 thẻ).
      const trai = 2 + Math.floor(rng() * (con - 4));
      const phaiTruoc = con - trai;
      const phai = phaiTruoc - 1; // quải nhất: treo 1 thẻ từ phần phải
      const duTrai = trai % 4 === 0 ? 4 : trai % 4; // lặc tứ: dư 1..4
      const duPhai = phai % 4 === 0 ? 4 : phai % 4;
      const boDi = 1 + duTrai + duPhai; // quy kỳ
      con -= boDi;
      cacBien.push({ trai, phai: phaiTruoc, treo: 1, duTrai, duPhai, boDi, conLai: con });
    }
    values.push(con / 4);
    chiTiet.push(cacBien);
  }
  const r = linesToHex(values);
  return {
    ...r, values, coThi: chiTiet,
    cach: 'Gieo quẻ đời thượng cổ bằng cỏ thi (Đại Diễn): 50 thẻ gác 1 thẻ Thái Cực, dùng 49 thẻ; '
      + 'mỗi hào qua 3 biến phân nhị – quải nhất – lặc tứ – quy kỳ, còn 24/28/32/36 thẻ chia 4 thành hào 6/7/8/9. '
      + `Sáu hào được: ${values.join(', ')} (6 = lão âm động, 9 = lão dương động).`,
  };
}
export function nhapTay(lines, dong) {
  const bienLines = lines.map((l, i) => dong.includes(i + 1) ? 1 - l : l);
  return { hex: hexagramByLines(lines), bien: dong.length ? hexagramByLines(bienLines) : null, dong, lines, bienLines };
}

// ---------- Lục Hào nạp giáp (cơ bản) ----------
// Nạp giáp: mỗi quái đơn nạp can chi cho 3 hào nội (dưới) và 3 hào ngoại (trên)
const NAP_GIAP = {
  'Càn': { noi: [['Giáp','Tý'],['Giáp','Dần'],['Giáp','Thìn']], ngoai: [['Nhâm','Ngọ'],['Nhâm','Thân'],['Nhâm','Tuất']] },
  'Khôn': { noi: [['Ất','Mùi'],['Ất','Tỵ'],['Ất','Mão']], ngoai: [['Quý','Sửu'],['Quý','Hợi'],['Quý','Dậu']] },
  'Chấn': { noi: [['Canh','Tý'],['Canh','Dần'],['Canh','Thìn']], ngoai: [['Canh','Ngọ'],['Canh','Thân'],['Canh','Tuất']] },
  'Tốn': { noi: [['Tân','Sửu'],['Tân','Hợi'],['Tân','Dậu']], ngoai: [['Tân','Mùi'],['Tân','Tỵ'],['Tân','Mão']] },
  'Khảm': { noi: [['Mậu','Dần'],['Mậu','Thìn'],['Mậu','Ngọ']], ngoai: [['Mậu','Thân'],['Mậu','Tuất'],['Mậu','Tý']] },
  'Ly': { noi: [['Kỷ','Mão'],['Kỷ','Sửu'],['Kỷ','Hợi']], ngoai: [['Kỷ','Dậu'],['Kỷ','Mùi'],['Kỷ','Tỵ']] },
  'Cấn': { noi: [['Bính','Thìn'],['Bính','Ngọ'],['Bính','Thân']], ngoai: [['Bính','Tuất'],['Bính','Tý'],['Bính','Dần']] },
  'Đoài': { noi: [['Đinh','Tỵ'],['Đinh','Mão'],['Đinh','Sửu']], ngoai: [['Đinh','Hợi'],['Đinh','Dậu'],['Đinh','Mùi']] },
};
// Bát cung: sinh 8 quẻ mỗi cung từ quẻ thuần bằng cách biến hào 1..5, du hồn, quy hồn
function bienHao(lines, pos) { const l = [...lines]; l[pos - 1] = 1 - l[pos - 1]; return l; }
export function batCung() {
  const cung = {};
  for (const tri of Object.keys(TRIGRAMS)) {
    const thuan = [...TRIGRAMS[tri].lines, ...TRIGRAMS[tri].lines];
    let cur = thuan;
    const seq = [{ lines: cur, the: 6, ten: 'Thuần' }];
    for (let p = 1; p <= 5; p++) { cur = bienHao(cur, p); seq.push({ lines: cur, the: p, ten: 'Nhất thế' }); }
    cur = bienHao(cur, 4); seq.push({ lines: cur, the: 4, ten: 'Du hồn' });
    cur = [...thuan.slice(0, 3), ...cur.slice(3)]; seq.push({ lines: cur, the: 3, ten: 'Quy hồn' });
    seq.forEach(s => { cung[s.lines.join('')] = { cung: tri, the: s.the, loai: s.ten }; });
  }
  return cung;
}
const CUNG_MAP = batCung();
export function lucThan(hanhCung, hanhHao) {
  if (hanhHao === hanhCung) return 'Huynh Đệ (anh em, bạn bè, đối thủ ngang hàng)';
  if (SINH[hanhHao] === hanhCung) return 'Phụ Mẫu (cha mẹ, giấy tờ, nhà cửa, người che chở)';
  if (SINH[hanhCung] === hanhHao) return 'Tử Tôn (con cái, phúc thần, sự vui vẻ, thuốc men)';
  if (KHAC[hanhHao] === hanhCung) return 'Quan Quỷ (công việc, chức vụ, áp lực, bệnh tật)';
  if (KHAC[hanhCung] === hanhHao) return 'Thê Tài (tiền bạc, vợ/chồng, tài sản)';
  return '';
}
export function lucHao(hex) {
  const info = CUNG_MAP[hex.lines.join('')] || { cung: hex.upper, the: 6, loai: '' };
  const hanhCung = TRIGRAMS[info.cung].hanh;
  const noi = NAP_GIAP[hex.lower].noi;
  const ngoai = NAP_GIAP[hex.upper].ngoai;
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const [can, chi] = i < 3 ? noi[i] : ngoai[i - 3];
    const hanhHao = CHI_HANH[CHI.indexOf(chi)];
    rows.push({
      hao: i + 1, duong: hex.lines[i] === 1, can, chi, hanhHao,
      lucThan: lucThan(hanhCung, hanhHao),
      laThe: info.the === i + 1,
      laUng: ((info.the + 2) % 6) + 1 === i + 1,
    });
  }
  return { cung: info.cung, hanhCung, the: info.the, loaiCung: info.loai, rows };
}

// ---------- Giờ hoàng đạo, trực ngày, quẻ ngày, trạch cát ----------
const THAN_12 = ['Thanh Long','Minh Đường','Thiên Hình','Chu Tước','Kim Quỹ','Thiên Đức','Bạch Hổ','Ngọc Đường','Thiên Lao','Huyền Vũ','Tư Mệnh','Câu Trận'];
const HOANG_DAO = ['Thanh Long','Minh Đường','Kim Quỹ','Thiên Đức','Ngọc Đường','Tư Mệnh'];
export function gioHoangDao(dayChi) {
  const start = (dayChi + 8) % 12; // chi giờ bắt đầu Thanh Long
  const res = [];
  for (let i = 0; i < 12; i++) {
    const chiGio = (start + i) % 12;
    res.push({ chi: CHI[chiGio], than: THAN_12[i], hoangDao: HOANG_DAO.includes(THAN_12[i]) });
  }
  return res.sort((a, b) => CHI.indexOf(a.chi) - CHI.indexOf(b.chi));
}
const TRUC = ['Kiến','Trừ','Mãn','Bình','Định','Chấp','Phá','Nguy','Thành','Thu','Khai','Bế'];
export function trucNgay(date) {
  const mc = canChiMonth(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const dc = canChiDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const idx = ((dc.chi - mc.chi) % 12 + 12) % 12;
  return TRUC[idx];
}
export function queNgay(date) {
  const dc = canChiDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const upper = TRI_BY_SO[mod8(dc.can + dc.chi + 2)];
  const lower = TRI_BY_SO[mod8(dc.idx + 1)];
  const lines = [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines];
  return { hex: hexagramByLines(lines), canChi: dc.ten, truc: trucNgay(date) };
}
const TRACH_CAT_TRUC = {
  'Khai trương': ['Khai','Thành','Mãn','Định'], 'Cưới hỏi': ['Thành','Định','Khai','Mãn'],
  'Động thổ': ['Thành','Khai','Định','Trừ'], 'Xuất hành': ['Khai','Thành','Bình','Định'],
  'Ký hợp đồng': ['Thành','Định','Khai','Thu'], 'Nhập trạch (về nhà mới)': ['Thành','Khai','Định','Mãn'],
};
export function trachCat(mucDich, tuNgay, soNgay = 30) {
  const good = TRACH_CAT_TRUC[mucDich] || ['Khai','Thành','Định'];
  const res = [];
  for (let i = 0; i < soNgay; i++) {
    const d = new Date(tuNgay); d.setDate(d.getDate() + i);
    const dc = canChiDay(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const truc = trucNgay(d);
    const qn = queNgay(d);
    let diem = 0;
    if (good.includes(truc)) diem += 2;
    if (truc === 'Phá' || truc === 'Bế') diem -= 2;
    diem += qn.hex.muc;
    const gioTot = gioHoangDao(dc.chi).filter(g => g.hoangDao).map(g => g.chi).join(', ');
    res.push({ ngay: d, canChi: dc.ten, truc, que: qn.hex, diem, gioTot });
  }
  return res.sort((a, b) => b.diem - a.diem);
}

// ---------- Hợp tuổi, mệnh quái phong thủy, đặt tên ----------
export function hopTuoi(namA, namB) {
  const a = canChiYear(namA, 6, 15), b = canChiYear(namB, 6, 15);
  const na = NAP_AM[a.idx], nb = NAP_AM[b.idx];
  const ha = napAmHanh(na), hb = napAmHanh(nb);
  const tamHop = [[0,4,8],[1,5,9],[2,6,10],[3,7,11]];
  const lucHop = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
  const lucXung = [[0,6],[1,7],[2,8],[3,9],[4,10],[5,11]];
  let diem = 0; const ghi = [];
  if (tamHop.some(g => g.includes(a.chi) && g.includes(b.chi))) { diem += 2; ghi.push('Tam hợp (ba tuổi hợp nhau, hỗ trợ tốt)'); }
  if (lucHop.some(g => g.includes(a.chi) && g.includes(b.chi))) { diem += 2; ghi.push('Lục hợp (cặp tuổi hợp nhau)'); }
  if (lucXung.some(g => g.includes(a.chi) && g.includes(b.chi))) { diem -= 2; ghi.push('Lục xung (hai tuổi đối xung, dễ va chạm)'); }
  if (SINH[ha] === hb || SINH[hb] === ha) { diem += 1; ghi.push(`Ngũ hành nạp âm tương sinh (${ha} - ${hb})`); }
  if (KHAC[ha] === hb || KHAC[hb] === ha) { diem -= 1; ghi.push(`Ngũ hành nạp âm tương khắc (${ha} - ${hb})`); }
  if (ha === hb) { diem += 1; ghi.push(`Cùng hành ${ha} (bình hòa)`); }
  const ket = diem >= 3 ? 'Rất hợp' : diem >= 1 ? 'Hợp' : diem === 0 ? 'Bình thường' : diem >= -2 ? 'Hơi khắc, cần nhường nhịn' : 'Khắc nhiều, cần hóa giải bằng cách nhường nhịn và chọn việc chung hợp hành';
  return { a: { ten: a.ten, napAm: na, hanh: ha }, b: { ten: b.ten, napAm: nb, hanh: hb }, diem, ket, ghi };
}
const QUAI_HUONG = {
  'Khảm': { sinhKhi: 'Đông Nam', thienY: 'Đông', dienNien: 'Nam', phucVi: 'Bắc', nhom: 'Đông tứ mệnh' },
  'Ly': { sinhKhi: 'Đông', thienY: 'Đông Nam', dienNien: 'Bắc', phucVi: 'Nam', nhom: 'Đông tứ mệnh' },
  'Chấn': { sinhKhi: 'Nam', thienY: 'Bắc', dienNien: 'Đông Nam', phucVi: 'Đông', nhom: 'Đông tứ mệnh' },
  'Tốn': { sinhKhi: 'Bắc', thienY: 'Nam', dienNien: 'Đông', phucVi: 'Đông Nam', nhom: 'Đông tứ mệnh' },
  'Càn': { sinhKhi: 'Tây', thienY: 'Đông Bắc', dienNien: 'Tây Nam', phucVi: 'Tây Bắc', nhom: 'Tây tứ mệnh' },
  'Khôn': { sinhKhi: 'Đông Bắc', thienY: 'Tây', dienNien: 'Tây Bắc', phucVi: 'Tây Nam', nhom: 'Tây tứ mệnh' },
  'Cấn': { sinhKhi: 'Tây Nam', thienY: 'Tây Bắc', dienNien: 'Tây', phucVi: 'Đông Bắc', nhom: 'Tây tứ mệnh' },
  'Đoài': { sinhKhi: 'Tây Bắc', thienY: 'Tây Nam', dienNien: 'Đông Bắc', phucVi: 'Tây', nhom: 'Tây tứ mệnh' },
};
export function menhQuai(namSinh, gioiTinh) {
  const yc = canChiYear(namSinh, 6, 15);
  const namAm = yc.namAm;
  let so = String(namAm).split('').reduce((s, c) => s + Number(c), 0);
  while (so > 9) so = String(so).split('').reduce((s, c) => s + Number(c), 0);
  let quaiSo;
  if (gioiTinh === 'nam') quaiSo = namAm < 2000 ? 11 - so : 9 - so;
  else quaiSo = namAm < 2000 ? 4 + so : 6 + so;
  if (quaiSo > 9) quaiSo -= 9;
  if (quaiSo === 5) quaiSo = gioiTinh === 'nam' ? 2 : 8;
  const map = { 1: 'Khảm', 2: 'Khôn', 3: 'Chấn', 4: 'Tốn', 6: 'Càn', 7: 'Đoài', 8: 'Cấn', 9: 'Ly' };
  const quai = map[quaiSo];
  return { quai, so: quaiSo, ...QUAI_HUONG[quai], hanh: TRIGRAMS[quai].hanh };
}
const CHU_THEO_HANH = {
  'Kim': ['Kim','Ngân','Tâm','Tuấn','Thanh','Quang','Sơn','Châu','Duy','Hân'],
  'Mộc': ['Lâm','Mộc','An','Bình','Khang','Nguyên','Gia','Hòa','Phúc','Thịnh'],
  'Thủy': ['Hải','Hà','Giang','Thủy','Vân','Ngọc','Băng','Linh','Tâm','Huyền'],
  'Hỏa': ['Minh','Nhật','Dương','Hồng','Đăng','Hưng','Phát','Tuấn','Anh','Huy'],
  'Thổ': ['Thổ','Sơn','Đức','Hậu','Trung','Kiên','Vĩnh','Trường','Hùng','Tâm'],
};
export function phanTichTen(ten, soNetTungChu) {
  const chu = ten.trim().split(/\s+/).filter(Boolean);
  const nets = soNetTungChu && soNetTungChu.length === chu.length ? soNetTungChu : chu.map(c => c.replace(/[^a-zA-ZÀ-ỹ]/g, '').length + 3);
  const hanhTheoNet = n => { const r = n % 10; return (r === 1 || r === 2) ? 'Mộc' : (r === 3 || r === 4) ? 'Hỏa' : (r === 5 || r === 6) ? 'Thổ' : (r === 7 || r === 8) ? 'Kim' : 'Thủy'; };
  const chiTiet = chu.map((c, i) => ({ chu: c, net: nets[i], hanh: hanhTheoNet(nets[i]) }));
  const tong = nets.reduce((a, b) => a + b, 0);
  return { chiTiet, tongNet: tong, hanhTong: hanhTheoNet(tong) };
}
export function goiYChu(hanhCan) {
  const hanhSinh = Object.keys(SINH).find(k => SINH[k] === hanhCan);
  return { hanh: hanhCan, chuCungHanh: CHU_THEO_HANH[hanhCan], hanhSinh: hanhSinh, chuSinh: CHU_THEO_HANH[hanhSinh] };
}

// ---------- Chiêm tinh (tính gần đúng theo công thức thiên văn cơ bản, luận tự soạn) ----------
export const CUNG_HOANG_DAO = ['Bạch Dương','Kim Ngưu','Song Tử','Cự Giải','Sư Tử','Xử Nữ','Thiên Bình','Bọ Cạp','Nhân Mã','Ma Kết','Bảo Bình','Song Ngư'];
export const CUNG_HANH = ['Hỏa','Thổ','Khí','Nước','Hỏa','Thổ','Khí','Nước','Hỏa','Thổ','Khí','Nước'];
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function norm360(x) { return ((x % 360) + 360) % 360; }
function jdFromDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}
export function sunLongitude(date) {
  const d = jdFromDate(date) - 2451545.0;
  const g = norm360(357.529 + 0.98560028 * d) * D2R;
  const q = norm360(280.459 + 0.98564736 * d);
  const L = q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
  return norm360(L);
}
export function moonLongitude(date) {
  const d = jdFromDate(date) - 2451545.0;
  const L = norm360(218.316 + 13.176396 * d);
  const M = norm360(134.963 + 13.064993 * d) * D2R;
  const F = norm360(93.272 + 13.229350 * d) * D2R;
  return norm360(L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * F - M) + 0.658 * Math.sin(2 * F));
}
// Yếu tố quỹ đạo gần đúng (JPL, dùng cho vị trí hoàng đạo gần đúng)
const PLANETS = {
  'Sao Thủy': { a: 0.38709927, e: 0.20563593, I: 7.00497902, L: 252.25032350, w: 77.45779628, O: 48.33076593, da: 0.00000037, de: 0.00001906, dI: -0.00594749, dL: 149472.67411175, dw: 0.16047689, dO: -0.12534081 },
  'Sao Kim': { a: 0.72333566, e: 0.00677672, I: 3.39467605, L: 181.97909950, w: 131.60246718, O: 76.67984255, da: 0.00000390, de: -0.00004107, dI: -0.00078890, dL: 58517.81538729, dw: 0.00268329, dO: -0.27769418 },
  'Sao Hỏa': { a: 1.52371034, e: 0.09339410, I: 1.84969142, L: -4.55343205, w: -23.94362959, O: 49.55953891, da: 0.00001847, de: 0.00007882, dI: -0.00813131, dL: 19140.30268499, dw: 0.44441088, dO: -0.29257343 },
  'Sao Mộc': { a: 5.20288700, e: 0.04838624, I: 1.30439695, L: 34.39644051, w: 14.72847983, O: 100.47390909, da: -0.00011607, de: -0.00013253, dI: -0.00183714, dL: 3034.74612775, dw: 0.21252668, dO: 0.20469106 },
  'Sao Thổ': { a: 9.53667594, e: 0.05386179, I: 2.48599187, L: 49.95424423, w: 92.59887831, O: 113.66242448, da: -0.00125060, de: -0.00050991, dI: 0.00193609, dL: 1222.49362201, dw: -0.41897216, dO: -0.28867794 },
};
function planetLongitude(p, date) {
  const T = (jdFromDate(date) - 2451545.0) / 36525;
  const a = p.a + p.da * T, e = p.e + p.de * T, I = (p.I + p.dI * T) * D2R;
  const L = norm360(p.L + p.dL * T), w = p.w + p.dw * T, O = (p.O + p.dO * T) * D2R;
  const M = norm360(L - w) * D2R;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 5; i++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv), r = Math.sqrt(xv * xv + yv * yv);
  const wRad = w * D2R;
  const xh = r * (Math.cos(O) * Math.cos(v + wRad - O) - Math.sin(O) * Math.sin(v + wRad - O) * Math.cos(I));
  const yh = r * (Math.sin(O) * Math.cos(v + wRad - O) + Math.cos(O) * Math.sin(v + wRad - O) * Math.cos(I));
  return norm360(Math.atan2(yh, xh) * R2D);
}
export function cungTuKinhDo(lon) {
  const idx = Math.floor(norm360(lon) / 30);
  return { cung: CUNG_HOANG_DAO[idx], idx, do: Math.floor(norm360(lon) % 30), hanh: CUNG_HANH[idx] };
}
export function ascendant(date, lat, lon) {
  const jd = jdFromDate(date);
  const T = (jd - 2451545.0) / 36525;
  let gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T);
  const lst = norm360(gmst + lon);
  const eps = 23.4393 * D2R;
  const ramc = lst * D2R;
  const latR = lat * D2R;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(latR) * Math.sin(eps))) * R2D;
  return norm360(asc);
}
// Danh sach day du 63 tinh/thanh (5 thanh pho truc thuoc trung uong + 58 tinh,
// theo don vi hanh chinh truoc dot sap nhap 2025 — quen thuoc voi nguoi dung va
// toa do sat noi sinh hon). Toa do la toa do tinh ly/thanh pho trung tam cua
// tung tinh, du chinh xac de tinh cung Moc (sai lech trong tinh chi vai phut
// thoi gian). Nguoi dung chon noi sinh trong danh sach nay thay vi nhap toa do.
export const THANH_PHO = [
  { ten: 'Hà Nội', lat: 21.03, lon: 105.85 }, { ten: 'TP. Hồ Chí Minh', lat: 10.82, lon: 106.63 },
  { ten: 'Đà Nẵng', lat: 16.05, lon: 108.22 }, { ten: 'Hải Phòng', lat: 20.86, lon: 106.68 },
  { ten: 'Cần Thơ', lat: 10.03, lon: 105.78 }, { ten: 'Huế', lat: 16.46, lon: 107.59 },
  { ten: 'Nha Trang', lat: 12.24, lon: 109.19 }, { ten: 'Đà Lạt', lat: 11.94, lon: 108.44 },
  { ten: 'An Giang', lat: 10.38, lon: 105.43 }, { ten: 'Bà Rịa - Vũng Tàu', lat: 10.35, lon: 107.07 },
  { ten: 'Bắc Giang', lat: 21.27, lon: 106.20 }, { ten: 'Bắc Kạn', lat: 22.15, lon: 105.83 },
  { ten: 'Bạc Liêu', lat: 9.29, lon: 105.72 }, { ten: 'Bắc Ninh', lat: 21.19, lon: 106.08 },
  { ten: 'Bến Tre', lat: 10.24, lon: 106.38 }, { ten: 'Bình Định', lat: 13.78, lon: 109.22 },
  { ten: 'Bình Dương', lat: 10.98, lon: 106.65 }, { ten: 'Bình Phước', lat: 11.53, lon: 106.88 },
  { ten: 'Bình Thuận', lat: 10.93, lon: 108.10 }, { ten: 'Cà Mau', lat: 9.18, lon: 105.15 },
  { ten: 'Cao Bằng', lat: 22.67, lon: 106.25 }, { ten: 'Đắk Lắk', lat: 12.67, lon: 108.04 },
  { ten: 'Đắk Nông', lat: 12.00, lon: 107.69 }, { ten: 'Điện Biên', lat: 21.39, lon: 103.02 },
  { ten: 'Đồng Nai', lat: 10.96, lon: 106.84 }, { ten: 'Đồng Tháp', lat: 10.46, lon: 105.63 },
  { ten: 'Gia Lai', lat: 13.98, lon: 108.00 }, { ten: 'Hà Giang', lat: 22.82, lon: 104.98 },
  { ten: 'Hà Nam', lat: 20.54, lon: 105.91 }, { ten: 'Hà Tĩnh', lat: 18.34, lon: 105.91 },
  { ten: 'Hải Dương', lat: 20.94, lon: 106.33 }, { ten: 'Hậu Giang', lat: 9.78, lon: 105.47 },
  { ten: 'Hòa Bình', lat: 20.82, lon: 105.34 }, { ten: 'Hưng Yên', lat: 20.65, lon: 106.05 },
  { ten: 'Kiên Giang', lat: 10.01, lon: 105.08 }, { ten: 'Kon Tum', lat: 14.35, lon: 108.00 },
  { ten: 'Lai Châu', lat: 22.40, lon: 103.47 }, { ten: 'Lạng Sơn', lat: 21.85, lon: 106.76 },
  { ten: 'Lào Cai', lat: 22.48, lon: 103.97 }, { ten: 'Long An', lat: 10.54, lon: 106.41 },
  { ten: 'Nam Định', lat: 20.42, lon: 106.17 }, { ten: 'Nghệ An', lat: 18.68, lon: 105.68 },
  { ten: 'Ninh Bình', lat: 20.25, lon: 105.97 }, { ten: 'Ninh Thuận', lat: 11.57, lon: 108.99 },
  { ten: 'Phú Thọ', lat: 21.32, lon: 105.40 }, { ten: 'Phú Yên', lat: 13.09, lon: 109.30 },
  { ten: 'Quảng Bình', lat: 17.47, lon: 106.60 }, { ten: 'Quảng Nam', lat: 15.57, lon: 108.47 },
  { ten: 'Quảng Ngãi', lat: 15.12, lon: 108.80 }, { ten: 'Quảng Ninh', lat: 20.97, lon: 107.04 },
  { ten: 'Quảng Trị', lat: 16.82, lon: 107.10 }, { ten: 'Sóc Trăng', lat: 9.60, lon: 105.97 },
  { ten: 'Sơn La', lat: 21.33, lon: 103.91 }, { ten: 'Tây Ninh', lat: 11.31, lon: 106.10 },
  { ten: 'Thái Bình', lat: 20.45, lon: 106.34 }, { ten: 'Thái Nguyên', lat: 21.59, lon: 105.85 },
  { ten: 'Thanh Hóa', lat: 19.81, lon: 105.78 }, { ten: 'Tiền Giang', lat: 10.36, lon: 106.36 },
  { ten: 'Trà Vinh', lat: 9.93, lon: 106.34 }, { ten: 'Tuyên Quang', lat: 21.82, lon: 105.21 },
  { ten: 'Vĩnh Long', lat: 10.25, lon: 105.97 }, { ten: 'Vĩnh Phúc', lat: 21.31, lon: 105.60 },
  { ten: 'Yên Bái', lat: 21.71, lon: 104.87 },
];
export function banDoSao(date, lat, lon) {
  const bodies = [{ ten: 'Mặt Trời', lon: sunLongitude(date) }, { ten: 'Mặt Trăng', lon: moonLongitude(date) }];
  for (const [ten, p] of Object.entries(PLANETS)) bodies.push({ ten, lon: planetLongitude(p, date) });
  const asc = ascendant(date, lat, lon);
  const ascCung = cungTuKinhDo(asc);
  const rows = bodies.map(b => {
    const c = cungTuKinhDo(b.lon);
    const nha = ((c.idx - ascCung.idx) % 12 + 12) % 12 + 1;
    return { ten: b.ten, kinhDo: Math.round(b.lon * 10) / 10, cung: c.cung, do: c.do, nha, hanh: c.hanh };
  });
  return { rows, asc: { kinhDo: Math.round(asc * 10) / 10, ...ascCung } };
}
const CUNG_TINH_CACH = {
  'Bạch Dương': 'mạnh mẽ, tiên phong, thích hành động nhanh',
  'Kim Ngưu': 'bền bỉ, thực tế, yêu ổn định và hưởng thụ',
  'Song Tử': 'linh hoạt, tò mò, giao tiếp giỏi',
  'Cự Giải': 'nhạy cảm, coi trọng gia đình, trực giác tốt',
  'Sư Tử': 'tự tin, hào phóng, thích được ghi nhận',
  'Xử Nữ': 'cẩn thận, phân tích tốt, chu toàn chi tiết',
  'Thiên Bình': 'hòa nhã, thẩm mỹ tốt, coi trọng cân bằng',
  'Bọ Cạp': 'sâu sắc, quyết liệt, trực giác mạnh',
  'Nhân Mã': 'phóng khoáng, ham học hỏi, thích tự do',
  'Ma Kết': 'kỷ luật, tham vọng, bền bỉ dài hạn',
  'Bảo Bình': 'độc lập, sáng tạo, tư duy khác biệt',
  'Song Ngư': 'mơ mộng, đồng cảm, giàu tưởng tượng',
};
export function luanCung(cung) { return CUNG_TINH_CACH[cung] || ''; }
function gocChieu(a, b) {
  let d = Math.abs(norm360(a) - norm360(b));
  if (d > 180) d = 360 - d;
  if (d < 8) return { ten: 'trùng tụ (hợp nhất, tăng sức)', diem: 1 };
  if (Math.abs(d - 60) < 6) return { ten: 'lục hợp (cơ hội nhẹ nhàng)', diem: 1 };
  if (Math.abs(d - 90) < 7) return { ten: 'vuông góc (căng thẳng, cần điều chỉnh)', diem: -1 };
  if (Math.abs(d - 120) < 8) return { ten: 'tam hợp (thuận lợi, trôi chảy)', diem: 2 };
  if (Math.abs(d - 180) < 8) return { ten: 'đối đỉnh (đối lập, cần cân bằng)', diem: -1 };
  return null;
}
export function vanHomNay(ngaySinh, homNay = new Date()) {
  const sunNatal = sunLongitude(ngaySinh);
  const bodies = [
    { ten: 'Mặt Trời', lon: sunLongitude(homNay), chuDe: 'tổng quan' },
    { ten: 'Mặt Trăng', lon: moonLongitude(homNay), chuDe: 'tình duyên' },
    { ten: 'Sao Thủy', lon: planetLongitude(PLANETS['Sao Thủy'], homNay), chuDe: 'công việc' },
    { ten: 'Sao Kim', lon: planetLongitude(PLANETS['Sao Kim'], homNay), chuDe: 'tình duyên' },
    { ten: 'Sao Hỏa', lon: planetLongitude(PLANETS['Sao Hỏa'], homNay), chuDe: 'sức khỏe' },
    { ten: 'Sao Mộc', lon: planetLongitude(PLANETS['Sao Mộc'], homNay), chuDe: 'tài lộc' },
    { ten: 'Sao Thổ', lon: planetLongitude(PLANETS['Sao Thổ'], homNay), chuDe: 'công việc' },
  ];
  const diemChuDe = { 'tổng quan': 0, 'công việc': 0, 'tài lộc': 0, 'tình duyên': 0, 'sức khỏe': 0 };
  const chiTiet = [];
  for (const b of bodies) {
    const g = gocChieu(b.lon, sunNatal);
    const c = cungTuKinhDo(b.lon);
    if (g) {
      diemChuDe[b.chuDe] += g.diem;
      chiTiet.push(`${b.ten} đang ở cung ${c.cung}, tạo góc ${g.ten} với Mặt Trời lúc sinh của bạn → ảnh hưởng ${g.diem > 0 ? 'thuận' : 'cần cẩn thận'} về ${b.chuDe}.`);
    } else {
      chiTiet.push(`${b.ten} đang ở cung ${c.cung} (${luanCung(c.cung)}) — không tạo góc mạnh với Mặt Trời lúc sinh, ảnh hưởng nhẹ về ${b.chuDe}.`);
    }
  }
  return { diemChuDe, chiTiet, cungMatTroi: cungTuKinhDo(sunNatal).cung };
}
export function vanHanNam(ngaySinh, nam) {
  const sunNatal = sunLongitude(ngaySinh);
  const thang = [];
  for (let m = 0; m < 12; m++) {
    const d = new Date(nam, m, 15, 12);
    let diem = 0;
    for (const p of Object.values(PLANETS)) {
      const g = gocChieu(planetLongitude(p, d), sunNatal);
      if (g) diem += g.diem;
    }
    const gs = gocChieu(sunLongitude(d), sunNatal);
    if (gs) diem += gs.diem;
    thang.push({ thang: m + 1, diem, muc: diem >= 3 ? 'Rất thuận' : diem >= 1 ? 'Thuận' : diem === 0 ? 'Bình thường' : diem >= -2 ? 'Hơi nghịch, nên chậm lại' : 'Nghịch, tránh việc lớn' });
  }
  return thang;
}

// ---------- Thần số học ----------
function rutGon(n, giuMaster = true) {
  while (n > 9 && !(giuMaster && (n === 11 || n === 22 || n === 33))) {
    n = String(n).split('').reduce((s, c) => s + Number(c), 0);
  }
  return n;
}
export function soChuDao(date) {
  const s = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return rutGon(s.split('').reduce((a, c) => a + Number(c), 0));
}
export function soNgayCaNhan(date, homNay = new Date()) {
  const ngay = rutGon(date.getDate(), false);
  const thang = rutGon(date.getMonth() + 1, false);
  const namCaNhan = rutGon(ngay + thang + rutGon(homNay.getFullYear(), false), false);
  const thangCaNhan = rutGon(namCaNhan + rutGon(homNay.getMonth() + 1, false), false);
  const ngayCaNhan = rutGon(thangCaNhan + rutGon(homNay.getDate(), false), false);
  return { namCaNhan, thangCaNhan, ngayCaNhan };
}
const SO_Y_NGHIA = {
  1: 'khởi đầu, độc lập, tiên phong — hợp bắt đầu việc mới, tự quyết',
  2: 'hòa hợp, nhạy cảm, hợp tác — hợp làm việc nhóm, lắng nghe',
  3: 'sáng tạo, giao tiếp, vui vẻ — hợp trình bày, kết nối, sáng tác',
  4: 'ổn định, kỷ luật, xây nền — hợp làm việc tỉ mỉ, sắp xếp lại',
  5: 'thay đổi, tự do, trải nghiệm — hợp thử cái mới, đi lại',
  6: 'trách nhiệm, gia đình, chăm sóc — hợp việc nhà, giúp người thân',
  7: 'chiêm nghiệm, học hỏi, tĩnh lặng — hợp nghiên cứu, nghỉ ngơi sâu',
  8: 'tài lộc, quyền lực, thành tựu — hợp việc tiền bạc, đàm phán',
  9: 'hoàn thiện, bao dung, kết thúc chu kỳ — hợp tổng kết, buông bỏ',
  11: 'số chủ (master) — trực giác mạnh, truyền cảm hứng',
  22: 'số chủ (master) — xây dựng lớn, biến ý tưởng thành hiện thực',
  33: 'số chủ (master) — chữa lành, phụng sự, yêu thương',
};
export function yNghiaSo(n) { return SO_Y_NGHIA[n] || ''; }
export function soTen(ten) {
  const bang = { a:1,b:2,c:3,d:4,e:5,f:6,g:7,h:8,i:9,j:1,k:2,l:3,m:4,n:5,o:6,p:7,q:8,r:9,s:1,t:2,u:3,v:4,w:5,x:6,y:7,z:8 };
  const boDau = ten.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  let tong = 0;
  for (const ch of boDau) if (bang[ch]) tong += bang[ch];
  return rutGon(tong);
}

// ---------- Suy diễn luận giải (từng bước, tiếng Việt đời thường) ----------
export const CHU_DE = ['Tổng quan', 'Công việc', 'Tài lộc', 'Tình duyên', 'Sức khỏe', 'Học tập - thi cử', 'Đi xa - xuất hành', 'Kiện tụng - tranh chấp'];
const HAO_VI_TRI = {
  1: 'Hào 1 là bước khởi đầu, lúc mọi việc mới nhen nhóm, còn yếu và chưa rõ ràng.',
  2: 'Hào 2 là lúc việc đã vào guồng bên trong, cần giữ trung dung và làm chắc phần nền.',
  3: 'Hào 3 là chỗ chuyển tiếp đầy rủi ro: cuối phần dưới, sắp bước sang phần trên, dễ nóng vội.',
  4: 'Hào 4 là lúc vừa bước vào vị trí cao hơn, gần người có quyền, cần thận trọng và biết nương theo.',
  5: 'Hào 5 là vị trí trung tâm và tốt nhất của quẻ, tượng trưng người/việc ở thế chủ đạo, sáng suốt.',
  6: 'Hào 6 là cuối cùng, việc đã đến cực điểm, dễ quá đà và cần biết dừng.',
};
const CHU_DE_GOC = {
  'Tổng quan': 'nhìn toàn cảnh việc bạn hỏi',
  'Công việc': 'công việc, sự nghiệp, quan hệ với cấp trên và đồng nghiệp',
  'Tài lộc': 'tiền bạc, đầu tư, mua bán',
  'Tình duyên': 'tình cảm, hôn nhân, quan hệ gần gũi',
  'Sức khỏe': 'sức khỏe thể chất và tinh thần (chỉ tham khảo, không thay khám chữa bệnh)',
  'Học tập - thi cử': 'học tập, thi cử, giấy tờ học vấn',
  'Đi xa - xuất hành': 'đi xa, xuất hành, thay đổi nơi ở/nơi làm',
  'Kiện tụng - tranh chấp': 'tranh chấp, kiện tụng, bất đồng',
};
function mucText(muc) {
  return muc >= 2 ? 'rất thuận lợi' : muc === 1 ? 'thuận lợi' : muc === 0 ? 'bình thường, tùy cách làm' : muc === -1 ? 'hơi khó khăn' : 'khó khăn, cần thận trọng';
}
// Luận tổng hợp giải quẻ đọc bằng giọng Đạt Phi sinh sẵn đóng gói trong app
// (Bui chốt 27/12/2026): văn bản luận là động (ghép theo quẻ/hào động/quẻ biến/
// chủ đề/vận sao) nên app ghép nối tiếp các đoạn mp3 Đạt Phi dùng lại được —
// đoạn quẻ + chủ đề có sẵn, đoạn bước luận/ngũ hành/hào động/quẻ biến/vận sao/
// kết luận sinh sẵn bằng clone datphi (tools/texts-luan.json). Không dùng giọng
// TTS của điện thoại cho phần luận tổng hợp này. Câu hỏi riêng của người dùng và
// lời hào chi tiết vẫn hiện ở phần chữ (không sinh sẵn được từng câu hỏi).
function slugAudio(s) {
  return String(s).replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export function suyDien({ hex, dong, bien, topic, question, ngaySinh, homNay = new Date() }) {
  const buoc = [];
  const chuDe = topic || 'Tổng quan';
  const ci = Math.max(0, CHU_DE.indexOf(chuDe));
  const queId = n => `que-${String(n).padStart(2, '0')}`;
  const chuDeId = n => `chude-${String(n).padStart(2, '0')}-${ci}`;
  const audioIds = ['luan-mo-dau', 'luan-buoc-1', queId(hex.n), chuDeId(hex.n)];
  // Bước 1: quẻ chính là gì
  buoc.push({
    tieuDe: 'Bước 1 — Quẻ chính nói gì?',
    noiDung: `Bạn gieo được quẻ ${hex.name} (${hex.han}), quẻ số ${hex.n} trong 64 quẻ. Quẻ này gồm quẻ trên là ${hex.upper} (${TRIGRAMS[hex.upper].tuong} — ${TRIGRAMS[hex.upper].giaiThich}) và quẻ dưới là ${hex.lower} (${TRIGRAMS[hex.lower].tuong} — ${TRIGRAMS[hex.lower].giaiThich}). ` +
      `Ý nghĩa cốt lõi của quẻ ${hex.name} là: ${hex.yNghia}. Lời quẻ gốc (quẻ từ — câu tổng kết của quẻ) dịch nghĩa là: “${hex.queTu.nghia}”. ` +
      `Xét về ${CHU_DE_GOC[chuDe]}, quẻ này cho thấy tình hình đang ở mức ${mucText(hex.muc)}.`,
  });
  // Bước 2: ngũ hành hai quái
  const hanhTren = TRIGRAMS[hex.upper].hanh, hanhDuoi = TRIGRAMS[hex.lower].hanh;
  audioIds.push('luan-buoc-2', `luan-hanh-${slugAudio(hanhTren)}-${slugAudio(hanhDuoi)}`, 'luan-buoc-3');
  if (dong && dong.length) dong.forEach(pos => audioIds.push(`luan-hao-dong-${pos}`));
  else audioIds.push('luan-hao-tinh');
  if (bien) audioIds.push('luan-buoc-4', queId(bien.n),
    bien.muc > hex.muc ? 'luan-bien-tot' : bien.muc < hex.muc ? 'luan-bien-kem' : 'luan-bien-ngang');
  buoc.push({
    tieuDe: 'Bước 2 — Hai phần của quẻ hợp hay khắc nhau?',
    noiDung: `Quẻ trên thuộc hành ${hanhTren}, quẻ dưới thuộc hành ${hanhDuoi}. Quan hệ của hai hành này là: ${quanHeHanh(hanhDuoi, hanhTren)}. ` +
      (SINH[hanhDuoi] === hanhTren ? 'Phần dưới nuôi phần trên, nghĩa là nền tảng của bạn đang hỗ trợ tốt cho hướng đi phía trước.' :
       SINH[hanhTren] === hanhDuoi ? 'Phần trên nuôi phần dưới, nghĩa là có sự hỗ trợ từ bên ngoài/cấp trên đổ về nền tảng của bạn.' :
       KHAC[hanhDuoi] === hanhTren || KHAC[hanhTren] === hanhDuoi ? 'Hai phần có phần xung khắc, nghĩa là trong việc này có lực cản nội tại, cần hòa giải thay vì đối đầu.' :
       hanhTren === hanhDuoi ? 'Hai phần cùng hành, nghĩa là trong ngoài đồng nhất, việc đi theo một hướng rõ ràng.' :
       'Hai phần không trực tiếp sinh khắc, việc diễn tiến theo nhịp riêng của nó.'),
  });
  // Bước 3: hào động
  if (dong && dong.length) {
    const parts = dong.map(pos => {
      const hao = hex.haoTu[pos - 1];
      return `${HAO_VI_TRI[pos]} Hào ${pos} ${hex.lines[pos - 1] === 1 ? 'dương (vạch liền)' : 'âm (vạch đứt)'} đang động, lời hào dịch nghĩa là: “${hao.nghia}”. Hào động nghĩa là điểm này đang thay đổi, là chỗ việc sẽ chuyển biến mạnh nhất.`;
    });
    buoc.push({ tieuDe: 'Bước 3 — Hào động (điểm đang thay đổi) nghĩa là gì?', noiDung: parts.join(' ') });
  } else {
    buoc.push({ tieuDe: 'Bước 3 — Hào động', noiDung: 'Quẻ này không có hào động (không hào nào thay đổi), nghĩa là tình hình tương đối ổn định, chưa có bước ngoặt lớn. Khi không có hào động, ta luận chủ yếu theo quẻ chính.' });
  }
  // Bước 4: quẻ biến
  if (bien) {
    buoc.push({
      tieuDe: 'Bước 4 — Quẻ biến báo điều gì sắp tới?',
      noiDung: `Sau khi hào động thay đổi, quẻ ${hex.name} biến thành quẻ ${bien.name} (${bien.han}). Quẻ biến cho thấy hướng đi sắp tới của việc: ${bien.yNghia}. Lời quẻ biến dịch nghĩa là: “${bien.queTu.nghia}”. ` +
        (bien.muc > hex.muc ? 'Quẻ biến tốt hơn quẻ chính, nghĩa là việc đang đi theo hướng sáng dần lên nếu bạn xử lý đúng điểm hào động ở bước 3.' :
         bien.muc < hex.muc ? 'Quẻ biến kém hơn quẻ chính, nghĩa là nếu cứ để việc trôi theo đà hiện tại thì sẽ khó dần; cần chủ động sửa ở điểm hào động.' :
         'Quẻ biến ngang mức quẻ chính, nghĩa là tình hình giữ nguyên tính chất, thay đổi chủ yếu ở hình thức.'),
    });
  }
  // Bước 5: đối chiếu sao + thần số (nếu có ngày sinh)
  let diemSao = 0;
  if (ngaySinh) {
    const van = vanHomNay(ngaySinh, homNay);
    const key = chuDe === 'Tổng quan' ? 'tổng quan' : chuDe === 'Công việc' ? 'công việc' : chuDe === 'Tài lộc' ? 'tài lộc' : chuDe === 'Tình duyên' ? 'tình duyên' : chuDe === 'Sức khỏe' ? 'sức khỏe' : 'tổng quan';
    diemSao = van.diemChuDe[key] || 0;
    const soNgay = soNgayCaNhan(ngaySinh, homNay);
    audioIds.push('luan-buoc-5', `luan-cung-${slugAudio(van.cungMatTroi)}`,
      diemSao > 0 ? 'luan-sao-thuan' : diemSao < 0 ? 'luan-sao-can-than' : 'luan-sao-trung-tinh',
      `luan-so-ngay-${soNgay.ngayCaNhan}`,
      diemSao > 0 && hex.muc >= 0 ? 'luan-sao-que-thuan'
        : diemSao < 0 && hex.muc < 0 ? 'luan-sao-que-can-than' : 'luan-sao-que-trai-chieu');
    buoc.push({
      tieuDe: 'Bước 5 — Đối chiếu với vận sao và số ngày hôm nay',
      noiDung: `Cung Mặt Trời lúc sinh của bạn là ${van.cungMatTroi} (${luanCung(van.cungMatTroi)}). Hôm nay, xét riêng về ${key}, các hành tinh quá cảnh (hành tinh đang di chuyển trên trời hôm nay) cho điểm ${diemSao > 0 ? 'thuận' : diemSao < 0 ? 'cần cẩn thận' : 'trung tính'} (${diemSao}). ` +
        `Số ngày cá nhân hôm nay của bạn là ${soNgay.ngayCaNhan} — ${yNghiaSo(soNgay.ngayCaNhan)}. ` +
        (diemSao > 0 && hex.muc >= 0 ? 'Cả quẻ và sao đều thuận, hai nguồn cùng ủng hộ việc này.' :
         diemSao < 0 && hex.muc < 0 ? 'Cả quẻ và sao đều báo cần thận trọng, nên chậm lại và chuẩn bị kỹ hơn.' :
         'Quẻ và sao cho tín hiệu trái chiều, nghĩa là việc có cả cơ hội lẫn lực cản; quyết định cuối cùng nên dựa vào hào động ở bước 3.'),
    });
  }
  // Kết luận
  const tongDiem = hex.muc + (bien ? bien.muc : 0) + (diemSao > 0 ? 1 : diemSao < 0 ? -1 : 0);
  const ketLuan = tongDiem >= 3 ? 'Tổng thể rất thuận lợi. Việc bạn hỏi đang có nền tốt và hướng đi sáng.' :
    tongDiem >= 1 ? 'Tổng thể thuận lợi. Việc có thể tiến hành, chú ý điểm hào động để giữ đà tốt.' :
    tongDiem === 0 ? 'Tổng thể bình thường. Việc thành hay bại chủ yếu do cách bạn làm, không có lực cản lớn cũng không có trợ lực mạnh.' :
    tongDiem >= -2 ? 'Tổng thể hơi khó khăn. Nên chậm lại, chuẩn bị kỹ và xử lý điểm hào động trước khi tiến.' :
    'Tổng thể khó khăn. Nên giữ sức, tránh quyết định lớn lúc này và chờ thời điểm tốt hơn.';
  buoc.push({
    tieuDe: 'Kết luận và lời khuyên',
    noiDung: `${ketLuan} Về ${CHU_DE_GOC[chuDe]}: nên làm — ${hex.nenLam}. Nên tránh — ${hex.nenTranh}.` +
      (bien ? ` Khi việc chuyển sang giai đoạn quẻ ${bien.name}: nên làm — ${bien.nenLam}; nên tránh — ${bien.nenTranh}.` : '') +
      (question ? ` (Câu hỏi của bạn: “${question}”)` : ''),
  });
  audioIds.push('luan-ket-luan',
    tongDiem >= 3 ? 'luan-ket-rat-thuan' : tongDiem >= 1 ? 'luan-ket-thuan'
      : tongDiem === 0 ? 'luan-ket-binh-thuong' : tongDiem >= -2 ? 'luan-ket-hoi-kho' : 'luan-ket-kho');
  if (bien) audioIds.push(chuDeId(bien.n));
  return { buoc, tongDiem, ketLuan, audioIds };
}
export function luanTheoChuDe(hex, chuDe) {
  const goc = CHU_DE_GOC[chuDe] || CHU_DE_GOC['Tổng quan'];
  return `Xét về ${goc}: quẻ ${hex.name} (${hex.yNghia}) cho thấy tình hình ${mucText(hex.muc)}. Lời quẻ gốc: “${hex.queTu.nghia}”. Nên làm: ${hex.nenLam}. Nên tránh: ${hex.nenTranh}.`;
}

// ---------- Bat tu nang cao: dai van, luu nien, dung than (loi luan tu soan) ----------
// Moc tiet khi gan dung (thang duong, ngay tiet) - dung de tinh tuoi khoi van xap xi.
const MOC_TIET = [[1, 6], [2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7]];
function ngayTietKeCan(date, thuan) {
  const y = date.getFullYear();
  const mocList = [];
  for (const yy of [y - 1, y, y + 1]) {
    for (const [mm, dd] of MOC_TIET) mocList.push(new Date(yy, mm - 1, dd));
  }
  mocList.sort((a, b) => a - b);
  if (thuan) return mocList.find(d => d > date) || mocList[mocList.length - 1];
  const truoc = mocList.filter(d => d <= date);
  return truoc[truoc.length - 1] || mocList[0];
}
export function daiVan(bt, gioiTinh, ngaySinh) {
  const canNam = bt.tru[0].can;
  const canNamDuong = canNam % 2 === 0; // Giap Binh Mau Canh Nham la can duong
  const thuan = (gioiTinh === 'nam' && canNamDuong) || (gioiTinh !== 'nam' && !canNamDuong);
  const moc = ngayTietKeCan(ngaySinh, thuan);
  const soNgay = Math.abs(Math.round((moc - ngaySinh) / 86400000));
  const tuoiKhoiVan = Math.max(1, Math.round(soNgay / 3)); // quy tac: 3 ngay = 1 tuoi
  const thang = bt.tru[1];
  const danhSach = [];
  for (let i = 1; i <= 8; i++) {
    const buoc = thuan ? i : -i;
    const can = ((thang.can + buoc) % 10 + 10) % 10;
    const chi = ((thang.chi + buoc) % 12 + 12) % 12;
    const tuoiTu = tuoiKhoiVan + (i - 1) * 10;
    danhSach.push({
      tuoiTu, tuoiDen: tuoiTu + 9, can, chi,
      ten: CAN[can] + ' ' + CHI[chi],
      hanhCan: CAN_HANH[can], hanhChi: CHI_HANH[chi],
      quanHe: quanHeHanh(bt.nhatChu, CAN_HANH[can]),
    });
  }
  return {
    huong: thuan ? 'thuận (đi tới)' : 'nghịch (đi lui)',
    tuoiKhoiVan,
    ghiChu: `Hướng đại vận tính theo giới tính và can năm sinh (nam can dương / nữ can âm thì đi thuận, ngược lại đi nghịch). Tuổi khởi vận tính xấp xỉ: từ ngày sinh tới tiết khí ${thuan ? 'kế tiếp' : 'gần nhất phía trước'} khoảng ${soNgay} ngày, quy đổi 3 ngày thành 1 tuổi nên khởi vận khoảng ${tuoiKhoiVan} tuổi. Con số này là xấp xỉ vì mốc tiết khí trong app là mốc gần đúng, không phải giờ tiết chính xác.`,
    danhSach,
  };
}
const TAM_HOP_CHI = [[0, 4, 8], [1, 5, 9], [2, 6, 10], [3, 7, 11]];
const LUC_HOP_CHI = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const LUC_XUNG_CHI = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
function quanHeChi(a, b) {
  if (a === b) return { ten: 'trùng chi', diem: 0 };
  if (TAM_HOP_CHI.some(g => g.includes(a) && g.includes(b))) return { ten: 'tam hợp (hỗ trợ tốt)', diem: 2 };
  if (LUC_HOP_CHI.some(g => g.includes(a) && g.includes(b))) return { ten: 'lục hợp (hợp nhau)', diem: 2 };
  if (LUC_XUNG_CHI.some(g => g.includes(a) && g.includes(b))) return { ten: 'lục xung (đối xung, dễ biến động)', diem: -2 };
  return { ten: 'bình thường', diem: 0 };
}
export function luuNien(bt, tuNam, soNam = 10) {
  const nhatChi = bt.tru[2].chi;
  const res = [];
  for (let i = 0; i < soNam; i++) {
    const nam = tuNam + i;
    const yc = canChiYear(nam, 6, 15);
    const hanhNam = CAN_HANH[yc.can];
    let diem = 0;
    if (hanhNam === bt.nhatChu) diem += 1;
    else if (SINH[hanhNam] === bt.nhatChu) diem += 2;
    else if (SINH[bt.nhatChu] === hanhNam) diem -= 1;
    else if (KHAC[hanhNam] === bt.nhatChu) diem -= 2;
    else if (KHAC[bt.nhatChu] === hanhNam) diem += 1;
    const qc = quanHeChi(yc.chi, nhatChi);
    diem += qc.diem;
    const muc = diem >= 3 ? 'rất thuận' : diem >= 1 ? 'thuận' : diem === 0 ? 'bình thường' : diem >= -2 ? 'hơi nghịch, nên chậm lại' : 'nghịch, tránh việc lớn';
    res.push({
      nam, canChi: yc.ten, hanhNam,
      quanHe: `Can năm hành ${hanhNam} so với nhật chủ ${bt.nhatChu}: ${quanHeHanh(bt.nhatChu, hanhNam)}. Chi năm ${CHI[yc.chi]} so với chi ngày sinh ${CHI[nhatChi]}: ${qc.ten}.`,
      diem, muc,
      luan: `Năm ${nam} (${yc.ten}) đối với bạn ở mức ${muc}. ${diem >= 1 ? 'Hợp tiến hành việc đã chuẩn bị, tranh thủ cơ hội.' : diem <= -1 ? 'Nên giữ sức, tránh quyết định lớn, chú ý sức khỏe và giấy tờ.' : 'Năm bình thường, việc thành bại do cách làm.'}`,
    });
  }
  return res;
}
export function dungThan(bt) {
  const nc = bt.nhatChu;
  const sinhCho = Object.keys(SINH).find(k => SINH[k] === nc); // hanh sinh nhat chu
  const khacNc = Object.keys(KHAC).find(k => KHAC[k] === nc); // hanh khac nhat chu
  const ncSinh = SINH[nc]; // hanh nhat chu sinh ra (hao luc)
  const ncKhac = KHAC[nc]; // hanh nhat chu khac (tai)
  let diem = bt.dem[nc] + bt.dem[sinhCho] - bt.dem[khacNc] - 0.5 * bt.dem[ncSinh] - 0.5 * bt.dem[ncKhac];
  const hanhChiThang = bt.tru[1].hanhChi;
  let muaGhi = '';
  if (hanhChiThang === sinhCho || hanhChiThang === nc) { diem += 1; muaGhi = `Sinh vào tháng có chi hành ${hanhChiThang} nâng đỡ nhật chủ, được mùa sinh hỗ trợ.`; }
  else if (hanhChiThang === khacNc) { diem -= 1; muaGhi = `Sinh vào tháng có chi hành ${hanhChiThang} khắc nhật chủ, mùa sinh không thuận.`; }
  else muaGhi = `Tháng sinh có chi hành ${hanhChiThang}, không trực tiếp nâng đỡ hay khắc nhật chủ.`;
  const muc = diem >= 3 ? 'vượng' : diem <= 0 ? 'nhược' : 'trung bình';
  let dungThanList, luan;
  if (muc === 'vượng') {
    dungThanList = [khacNc, ncSinh];
    luan = `Nhật chủ ${nc} khá vượng (điểm ${diem}). Hành dụng thần nên chọn ${khacNc} (khắc bớt sự vượng) và ${ncSinh} (tiết hao, dùng sức vào việc sinh ra thành quả). Trong sinh hoạt, hợp với màu sắc, hướng và nghề nghiệp thuộc hai hành này.`;
  } else if (muc === 'nhược') {
    dungThanList = [sinhCho, nc];
    luan = `Nhật chủ ${nc} khá nhược (điểm ${diem}). Hành dụng thần nên chọn ${sinhCho} (sinh cho nhật chủ, nuôi dưỡng) và ${nc} (cùng hành, tăng lực). Trong sinh hoạt, nên bổ sung hai hành này qua màu sắc, hướng và môi trường sống.`;
  } else {
    const yeuNhat = Object.entries(bt.dem).sort((a, b) => a[1] - b[1])[0][0];
    dungThanList = [yeuNhat];
    luan = `Nhật chủ ${nc} ở mức trung bình (điểm ${diem}), không quá vượng cũng không quá nhược. Dụng thần gợi ý theo hành đang yếu nhất trong lá số là ${yeuNhat}, bổ sung hành này giúp ngũ hành cân bằng hơn.`;
  }
  return { muc, diem, dungThan: dungThanList, luan: `${muaGhi} ${luan} Đây là cách xác định vượng nhược đơn giản theo mùa sinh và số chữ ngũ hành trong tứ trụ, chỉ để tham khảo.` };
}

// ---------- Xem tuoi vo chong / doi tac nang cao: so bat tu hai nguoi ----------
export function hopBatTu(btA, btB) {
  let diem = 0;
  const ghi = [];
  const qhNc = quanHeHanh(btA.nhatChu, btB.nhatChu);
  if (btA.nhatChu === btB.nhatChu) { diem += 1; ghi.push(`Hai nhật chủ cùng hành ${btA.nhatChu}: dễ hiểu nhau, bình hòa.`); }
  else if (SINH[btA.nhatChu] === btB.nhatChu) { diem += 2; ghi.push(`Nhật chủ người 1 (${btA.nhatChu}) sinh nhật chủ người 2 (${btB.nhatChu}): người 1 thường nâng đỡ, nuôi dưỡng người 2.`); }
  else if (SINH[btB.nhatChu] === btA.nhatChu) { diem += 2; ghi.push(`Nhật chủ người 2 (${btB.nhatChu}) sinh nhật chủ người 1 (${btA.nhatChu}): người 2 thường nâng đỡ, nuôi dưỡng người 1.`); }
  else if (KHAC[btA.nhatChu] === btB.nhatChu || KHAC[btB.nhatChu] === btA.nhatChu) { diem -= 2; ghi.push(`Hai nhật chủ tương khắc (${qhNc}): dễ va chạm tính cách, cần nhường nhịn và phân vai rõ ràng.`); }
  const qcNgay = quanHeChi(btA.tru[2].chi, btB.tru[2].chi);
  diem += qcNgay.diem;
  ghi.push(`Chi ngày sinh của hai người (${CHI[btA.tru[2].chi]} - ${CHI[btB.tru[2].chi]}): ${qcNgay.ten}.`);
  const qcNam = quanHeChi(btA.tru[0].chi, btB.tru[0].chi);
  diem += qcNam.diem;
  ghi.push(`Chi năm sinh của hai người (${CHI[btA.tru[0].chi]} - ${CHI[btB.tru[0].chi]}): ${qcNam.ten}.`);
  const qhNapAm = quanHeHanh(btA.hanhNam, btB.hanhNam);
  if (SINH[btA.hanhNam] === btB.hanhNam || SINH[btB.hanhNam] === btA.hanhNam) diem += 1;
  else if (KHAC[btA.hanhNam] === btB.hanhNam || KHAC[btB.hanhNam] === btA.hanhNam) diem -= 1;
  ghi.push(`Ngũ hành nạp âm năm sinh (${btA.hanhNam} - ${btB.hanhNam}): ${qhNapAm}.`);
  const buTru = [];
  for (const h of HANH_LIST) {
    if (btA.dem[h] === 0 && btB.dem[h] > 0) buTru.push(`Người 1 thiếu hành ${h}, người 2 có ${btB.dem[h]} chữ ${h} bù vào.`);
    if (btB.dem[h] === 0 && btA.dem[h] > 0) buTru.push(`Người 2 thiếu hành ${h}, người 1 có ${btA.dem[h]} chữ ${h} bù vào.`);
  }
  if (buTru.length) { diem += 1; ghi.push('Hai lá số bù trừ ngũ hành cho nhau: ' + buTru.join(' ')); }
  const ket = diem >= 4 ? 'Rất hợp: hai lá số nâng đỡ nhau nhiều mặt, hợp gắn bó lâu dài và cùng làm việc lớn.'
    : diem >= 2 ? 'Hợp: nền tảng tốt, chỉ cần chú ý điểm khắc nhỏ đã ghi ở trên.'
    : diem >= 0 ? 'Bình thường: không xung khắc lớn, hợp hay không chủ yếu do cách hai người đối xử với nhau.'
    : diem >= -2 ? 'Hơi khắc: có vài điểm va chạm, cần nhường nhịn, phân vai rõ ràng và tránh tranh thắng thua.'
    : 'Khắc nhiều: hai lá số đối xung ở nhiều mặt, nếu gắn bó cần hóa giải bằng cách nhường nhịn, chọn việc chung hợp hành và tôn trọng khoảng riêng của nhau.';
  return { diem, ghi, ket };
}

// ---------- Dat ten con theo bat tu: chu bu hanh (danh sach tu soan) ----------
export const CHU_TEN_BE = {
  'Kim': [
    { chu: 'Kim', nghia: 'vàng, quý giá và bền vững' }, { chu: 'Ngân', nghia: 'bạc, sáng và thanh khiết' },
    { chu: 'Tuấn', nghia: 'tuấn tú, tài giỏi' }, { chu: 'Thanh', nghia: 'trong trẻo, thanh cao' },
    { chu: 'Quang', nghia: 'ánh sáng, rạng rỡ' }, { chu: 'Châu', nghia: 'ngọc châu, quý báu' },
    { chu: 'Duy', nghia: 'duy nhất, có chủ kiến' }, { chu: 'Hân', nghia: 'vui mừng, hân hoan' },
  ],
  'Mộc': [
    { chu: 'Lâm', nghia: 'rừng cây, sum suê' }, { chu: 'An', nghia: 'bình an, yên ổn' },
    { chu: 'Bình', nghia: 'bình hòa, êm đềm' }, { chu: 'Khang', nghia: 'khỏe mạnh, an khang' },
    { chu: 'Nguyên', nghia: 'nguyên vẹn, khởi nguồn' }, { chu: 'Gia', nghia: 'gia đình, ấm êm' },
    { chu: 'Hòa', nghia: 'hòa thuận, êm ấm' }, { chu: 'Phúc', nghia: 'phúc đức, may mắn' },
  ],
  'Thủy': [
    { chu: 'Hải', nghia: 'biển lớn, bao dung' }, { chu: 'Hà', nghia: 'dòng sông, hiền hòa' },
    { chu: 'Giang', nghia: 'sông dài, vững chãi' }, { chu: 'Vân', nghia: 'mây, nhẹ nhàng bay bổng' },
    { chu: 'Ngọc', nghia: 'ngọc quý, trong sáng' }, { chu: 'Linh', nghia: 'linh thiêng, nhanh nhẹn' },
    { chu: 'Huyền', nghia: 'huyền diệu, sâu sắc' }, { chu: 'Băng', nghia: 'băng trong, thanh khiết' },
  ],
  'Hỏa': [
    { chu: 'Minh', nghia: 'sáng suốt, minh mẫn' }, { chu: 'Nhật', nghia: 'mặt trời, rạng rỡ' },
    { chu: 'Dương', nghia: 'ánh dương, ấm áp' }, { chu: 'Hồng', nghia: 'hồng hào, may mắn' },
    { chu: 'Đăng', nghia: 'đèn sáng, soi đường' }, { chu: 'Hưng', nghia: 'hưng thịnh, phát đạt' },
    { chu: 'Anh', nghia: 'anh tài, xuất chúng' }, { chu: 'Huy', nghia: 'huy hoàng, rực rỡ' },
  ],
  'Thổ': [
    { chu: 'Sơn', nghia: 'núi, vững chãi' }, { chu: 'Đức', nghia: 'đức độ, nhân hậu' },
    { chu: 'Hậu', nghia: 'hậu hĩnh, phúc hậu' }, { chu: 'Trung', nghia: 'trung thành, chính trực' },
    { chu: 'Kiên', nghia: 'kiên cường, bền bỉ' }, { chu: 'Vĩnh', nghia: 'vĩnh cửu, bền lâu' },
    { chu: 'Trường', nghia: 'trường thọ, lâu bền' }, { chu: 'Hùng', nghia: 'hùng mạnh, bản lĩnh' },
  ],
};
export function datTenBe(bt) {
  const entries = Object.entries(bt.dem).sort((a, b) => a[1] - b[1]);
  const hanhThieu = entries.filter(([, n]) => n === 0).map(([h]) => h);
  const hanhYeu = entries[0][0];
  const canBu = hanhThieu.length ? hanhThieu : [hanhYeu];
  const goiY = canBu.map(h => {
    const sinhCho = Object.keys(SINH).find(k => SINH[k] === h);
    return { hanh: h, chuCungHanh: CHU_TEN_BE[h], hanhSinh: sinhCho, chuSinh: CHU_TEN_BE[sinhCho] };
  });
  const demText = HANH_LIST.map(h => `${h} ${bt.dem[h]} chữ`).join(', ');
  const luan = `Tứ trụ của bé có ngũ hành: ${demText}. ` +
    (hanhThieu.length
      ? `Hành đang thiếu hẳn là ${hanhThieu.join(', ')}, nên chọn chữ tên thuộc hành này (hoặc hành sinh cho nó) để bù vào.`
      : `Không hành nào thiếu hẳn, hành yếu nhất là ${hanhYeu} (${bt.dem[hanhYeu]} chữ), nên ưu tiên chữ thuộc hành ${hanhYeu} hoặc hành sinh cho ${hanhYeu} để cân bằng.`) +
    ' Danh sách chữ dưới đây do app tự soạn kèm nghĩa ngắn, cha mẹ chọn chữ nào thấy hợp tai và hợp họ tên gia đình.';
  return { hanhThieu, hanhYeu, goiY, luan };
}

// ---------- Phong thuy nha o: mo rong menh quai (loi luan tu soan) ----------
const CHI_HUONG = ['Bắc', 'Đông Bắc', 'Đông', 'Đông', 'Đông Nam', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây', 'Tây Bắc', 'Tây Bắc'];
const TAM_SAT_HUONG = { 0: 'Nam', 4: 'Nam', 8: 'Nam', 2: 'Tây', 6: 'Tây', 10: 'Tây', 1: 'Đông', 5: 'Đông', 9: 'Đông', 3: 'Bắc', 7: 'Bắc', 11: 'Bắc' };
export function phongThuyNha(mq, namHienTai) {
  const yc = canChiYear(namHienTai, 6, 15);
  const thaiTue = CHI_HUONG[yc.chi];
  const tamSat = TAM_SAT_HUONG[yc.chi];
  return {
    cuaChinh: { huong: mq.sinhKhi, luan: `Cửa chính nên mở về hướng Sinh Khí (${mq.sinhKhi}) của mệnh quái ${mq.quai}, đây là hướng tốt nhất để đón khí tốt vào nhà, hợp người trụ cột.` },
    bep: { huong: mq.thienY, luan: `Bếp nên đặt ở góc ít dùng trong nhà và quay miệng bếp (hướng người nấu nhìn) về hướng Thiên Y (${mq.thienY}) hoặc Sinh Khí (${mq.sinhKhi}), tượng trưng đốt điều xấu, đón điều tốt cho sức khỏe gia đình.` },
    giuongNgu: { huong: mq.thienY, luan: `Giường ngủ nên kê đầu giường về hướng Thiên Y (${mq.thienY}) để tốt cho sức khỏe; vợ chồng có thể cân nhắc hướng Diên Niên (${mq.dienNien}) để hòa thuận.` },
    banTho: { huong: mq.phucVi, luan: `Bàn thờ nên đặt ở vị trí trang trọng, hướng Phục Vị (${mq.phucVi}) hoặc Sinh Khí (${mq.sinhKhi}), lưng bàn thờ tựa tường vững, tránh đặt đối diện nhà vệ sinh và dưới xà ngang.` },
    banLamViec: { huong: mq.sinhKhi, luan: `Bàn học và bàn làm việc nên quay mặt về hướng Sinh Khí (${mq.sinhKhi}) hoặc Phục Vị (${mq.phucVi}) để tập trung và thuận đường công danh.` },
    nam: {
      canChi: yc.ten, thaiTue, tamSat,
      luan: `Năm ${namHienTai} là năm ${yc.ten}. Hướng ${thaiTue} là hướng Thái Tuế của năm (hướng của chi năm), hướng ${tamSat} là hướng Tam Sát. Theo cách xem truyền thống rút gọn, trong năm nên tránh động thổ, sửa chữa lớn hoặc đào bới ở hai hướng này; nếu bắt buộc phải làm thì nên chọn ngày tốt và làm nhẹ nhàng. Đây là gợi ý tự soạn rút gọn, chỉ để tham khảo.`,
    },
  };
}

// ---------- Xem ngay gio tot chi tiet: truc ngay + sao tot/xau + diem tong hop ----------
// Bang sao theo chi ngay (rut gon, tu soan): moi chi ngay co 2 sao tot, 2 sao xau.
const SAO_TOT_CHI = [
  ['Thiên Đức', 'Thiên Ân'], ['Nguyệt Đức', 'Phúc Sinh'], ['Thiên Hỷ', 'Lộc Mã'],
  ['Thiên Đức', 'Phúc Sinh'], ['Nguyệt Đức', 'Thiên Ân'], ['Lộc Mã', 'Thiên Hỷ'],
  ['Thiên Đức', 'Lộc Mã'], ['Nguyệt Đức', 'Thiên Hỷ'], ['Thiên Ân', 'Phúc Sinh'],
  ['Thiên Đức', 'Thiên Hỷ'], ['Nguyệt Đức', 'Lộc Mã'], ['Thiên Ân', 'Thiên Đức'],
];
const SAO_XAU_CHI = [
  ['Kiếp Sát', 'Câu Trận'], ['Tai Sát', 'Bạch Hổ'], ['Thiên Hình', 'Huyền Vũ'],
  ['Kiếp Sát', 'Bạch Hổ'], ['Tai Sát', 'Câu Trận'], ['Thiên Hình', 'Kiếp Sát'],
  ['Huyền Vũ', 'Tai Sát'], ['Bạch Hổ', 'Thiên Hình'], ['Câu Trận', 'Kiếp Sát'],
  ['Tai Sát', 'Huyền Vũ'], ['Thiên Hình', 'Bạch Hổ'], ['Kiếp Sát', 'Tai Sát'],
];
const TRUC_DIEM = { 'Kiến': 0, 'Trừ': 1, 'Mãn': 1, 'Bình': 0, 'Định': 2, 'Chấp': 0, 'Phá': -2, 'Nguy': -1, 'Thành': 2, 'Thu': 0, 'Khai': 2, 'Bế': -2 };
const TRUC_LUAN = {
  'Kiến': 'hợp khởi đầu việc mới, gặp gỡ, khai trương nhỏ.',
  'Trừ': 'hợp dọn dẹp, chữa bệnh, bỏ điều cũ.',
  'Mãn': 'hợp việc cần đầy đủ, cầu tài, nhập kho.',
  'Bình': 'hợp việc thường ngày, san bằng, hòa giải.',
  'Định': 'hợp ký kết, cưới hỏi, việc cần ổn định lâu dài.',
  'Chấp': 'hợp giữ gìn, tu sửa, việc cần kiên trì.',
  'Phá': 'nên tránh việc lớn, chỉ hợp phá dỡ, bỏ điều xấu.',
  'Nguy': 'nên cẩn thận, tránh mạo hiểm và đi xa.',
  'Thành': 'hợp mọi việc quan trọng, nhất là khai trương, cưới hỏi, ký kết.',
  'Thu': 'hợp thu hoạch, nhận tiền, cất giữ.',
  'Khai': 'hợp mở đầu, khai trương, xuất hành, bắt đầu việc mới.',
  'Bế': 'nên nghỉ ngơi, tránh khởi sự việc lớn.',
};
export function chiTietNgay(date) {
  const dc = canChiDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const truc = trucNgay(date);
  const gio = gioHoangDao(dc.chi);
  const gioTot = gio.filter(g => g.hoangDao).map(g => g.chi);
  const saoTot = SAO_TOT_CHI[dc.chi];
  const saoXau = SAO_XAU_CHI[dc.chi];
  const diem = (TRUC_DIEM[truc] || 0) + saoTot.length - saoXau.length + gioTot.length - 6;
  const muc = diem >= 3 ? 'ngày rất tốt' : diem >= 1 ? 'ngày tốt' : diem === 0 ? 'ngày bình thường' : diem >= -2 ? 'ngày hơi xấu, nên chọn việc nhẹ' : 'ngày xấu, tránh việc lớn';
  return {
    canChi: dc.ten, truc, saoTot, saoXau, gioTot, gio, diem, muc,
    luan: `Ngày ${dc.ten}, trực ${truc} — trực này ${TRUC_LUAN[truc]} Sao tốt trong ngày: ${saoTot.join(', ')} (hỗ trợ việc lành). Sao xấu trong ngày: ${saoXau.join(', ')} (cần đề phòng, tránh khởi sự việc lớn vào giờ xấu). Giờ hoàng đạo (giờ tốt) trong ngày: ${gioTot.join(', ')}. Điểm tổng hợp ${diem} — ${muc}. Bảng sao theo ngày can chi ở đây là bản rút gọn tự soạn, chỉ để tham khảo khi chọn ngày.`,
  };
}

