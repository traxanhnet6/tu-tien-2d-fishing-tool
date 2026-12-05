// Tu vi dau so CO BAN (an sao 12 cung muc rut gon) - loi luan TU SOAN bang tieng
// Viet doi thuong. Chi an 14 chinh tinh theo quy tac an sao chuan rut gon, chua
// an phu tinh/tuan triet/dai han. Ghi ro trong app: ban co ban tham khao.
import { duongSangAm } from './lunar.js';

export const CHI_TUVI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const CAN_TUVI = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CAN_HANH_TV = ['Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
const CHI_HANH_TV = ['Thủy', 'Thổ', 'Mộc', 'Mộc', 'Thổ', 'Hỏa', 'Hỏa', 'Thổ', 'Kim', 'Kim', 'Thổ', 'Thủy'];
const NAP_AM_TV = [
  'Hải Trung Kim', 'Hải Trung Kim', 'Lư Trung Hỏa', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Kiếm Phong Kim',
  'Sơn Đầu Hỏa', 'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Bạch Lạp Kim', 'Dương Liễu Mộc', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Trường Lưu Thủy',
  'Sa Trung Kim', 'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Bích Thượng Thổ', 'Kim Bạch Kim', 'Kim Bạch Kim',
  'Phú Đăng Hỏa', 'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Thiên Hà Thủy', 'Đại Dịch Thổ', 'Đại Dịch Thổ', 'Thoa Xuyến Kim', 'Thoa Xuyến Kim', 'Tang Đố Mộc', 'Tang Đố Mộc',
  'Đại Khê Thủy', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Thạch Lựu Mộc', 'Đại Hải Thủy', 'Đại Hải Thủy',
];

export const CUNG_TUVI = [
  { ten: 'Mệnh', luan: 'Cung Mệnh nói về tính cách, tài năng và hướng đi chung của cuộc đời.' },
  { ten: 'Phụ Mẫu', luan: 'Cung Phụ Mẫu nói về cha mẹ, bề trên và giấy tờ, học vấn.' },
  { ten: 'Phúc Đức', luan: 'Cung Phúc Đức nói về phúc phần, đời sống tinh thần và họ hàng.' },
  { ten: 'Điền Trạch', luan: 'Cung Điền Trạch nói về nhà cửa, đất đai và nơi ở.' },
  { ten: 'Quan Lộc', luan: 'Cung Quan Lộc nói về công việc, sự nghiệp và danh vị.' },
  { ten: 'Nô Bộc', luan: 'Cung Nô Bộc nói về bạn bè, cấp dưới và người giúp việc.' },
  { ten: 'Thiên Di', luan: 'Cung Thiên Di nói về việc đi xa, ra ngoài và quan hệ xã hội.' },
  { ten: 'Tật Ách', luan: 'Cung Tật Ách nói về sức khỏe và những trở ngại cần đề phòng.' },
  { ten: 'Tài Bạch', luan: 'Cung Tài Bạch nói về tiền bạc, cách kiếm tiền và giữ tiền.' },
  { ten: 'Tử Tức', luan: 'Cung Tử Tức nói về con cái và học trò, người kế thừa.' },
  { ten: 'Phu Thê', luan: 'Cung Phu Thê nói về hôn nhân và người bạn đời.' },
  { ten: 'Huynh Đệ', luan: 'Cung Huynh Đệ nói về anh chị em và bạn bè thân thiết.' },
];

export const CHINH_TINH = {
  'Tử Vi': 'sao chủ của lá số, tượng trưng quyền uy và vị thế, hợp làm người dẫn đầu.',
  'Thiên Cơ': 'sao trí tuệ và mưu lược, hợp nghề cần suy nghĩ, tính toán.',
  'Thái Dương': 'sao ánh sáng và danh tiếng, hợp việc công khai, được nhiều người biết đến.',
  'Vũ Khúc': 'sao tài lộc và quyết đoán, hợp việc tiền bạc, tài chính.',
  'Thiên Đồng': 'sao phúc khí và hưởng thụ, tính hiền hòa, dễ được giúp đỡ.',
  'Liêm Trinh': 'sao đào hoa và nguyên tắc, hợp việc cần giao tiếp nhưng phải giữ chừng mực.',
  'Thiên Phủ': 'sao kho tàng và ổn định, hợp tích lũy, quản lý tài sản.',
  'Thái Âm': 'sao dịu dàng và tích lũy lặng lẽ, hợp việc bền bỉ, chăm sóc.',
  'Tham Lang': 'sao ham muốn và giao tế, nhiều tài lẻ nhưng cần kiềm chế lòng tham.',
  'Cự Môn': 'sao ăn nói và tranh luận, hợp nghề dùng lời nói nhưng dễ vướng thị phi.',
  'Thiên Tướng': 'sao ấn tín và phò tá, hợp làm người hỗ trợ đắc lực cho cấp trên.',
  'Thiên Lương': 'sao che chở và phúc thọ, tính hiền lành, hợp việc giúp người.',
  'Thất Sát': 'sao uy quyền và quyết liệt, hợp việc cần bản lĩnh nhưng tránh nóng vội.',
  'Phá Quân': 'sao phá cách và đổi mới, hợp tiên phong nhưng cần tránh phá hoại.',
};

function napAmHanhTV(napAm) {
  for (const h of ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']) if (napAm.endsWith(h)) return h;
  return 'Thổ';
}

// An sao Tu Vi theo cuc va ngay am (quy tac rut gon chuan):
// tim so nho nhat >= ngay chia het cho cuc; thuong la so cung dem tu Dan,
// so du le thi lui, so du chan thi tien them so du cung.
export function anTuVi(cuc, ngayAm) {
  let n = ngayAm;
  while (n % cuc !== 0) n++;
  const thuong = n / cuc;
  const du = n - ngayAm;
  let pos = 2 + (thuong - 1); // Dan = 2
  if (du > 0) pos += du % 2 === 1 ? -du : du;
  return ((pos % 12) + 12) % 12;
}

export function lapLaSoTuVi(date, gio) {
  const am = duongSangAm(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const gioChi = Math.floor(((gio + 1) % 24) / 2);
  // Menh cung: khoi Dan thang 1, thuan toi thang sinh, nghich toi gio sinh.
  const menhChi = ((2 + (am.thang - 1) - gioChi) % 12 + 12) % 12;
  // Than cung: khoi Dan thang 1, thuan toi thang sinh, thuan toi gio sinh.
  const thanChi = (2 + (am.thang - 1) + gioChi) % 12;
  // Can nam am lich (nam 4 SCN = Giap Ty)
  const namIdx = ((am.nam - 4) % 60 + 60) % 60;
  const canNam = namIdx % 10;
  // Can cung Menh theo ngu ho don: can thang Dan = (can nam * 2 + 2) % 10
  const canDan = (canNam * 2 + 2) % 10;
  const canMenh = (canDan + ((menhChi - 2) % 12 + 12) % 12) % 10;
  // Cuc theo nap am cua can chi cung Menh
  const menhIdx60 = (() => {
    for (let i = 0; i < 60; i++) if (i % 10 === canMenh && i % 12 === menhChi) return i;
    return 0;
  })();
  const napAmMenh = NAP_AM_TV[menhIdx60];
  const hanhCuc = napAmHanhTV(napAmMenh);
  const cucSo = { 'Thủy': 2, 'Mộc': 3, 'Kim': 4, 'Thổ': 5, 'Hỏa': 6 }[hanhCuc];
  const cucTen = { 2: 'Thủy nhị cục', 3: 'Mộc tam cục', 4: 'Kim tứ cục', 5: 'Thổ ngũ cục', 6: 'Hỏa lục cục' }[cucSo];

  const tuVi = anTuVi(cucSo, am.ngay);
  const sao = {}; // chi -> [ten sao]
  const dat = (ten, chi) => { const c = ((chi % 12) + 12) % 12; (sao[c] = sao[c] || []).push(ten); };
  // He Tu Vi (nghich)
  dat('Tử Vi', tuVi);
  dat('Thiên Cơ', tuVi - 1);
  dat('Thái Dương', tuVi - 3);
  dat('Vũ Khúc', tuVi - 4);
  dat('Thiên Đồng', tuVi - 5);
  dat('Liêm Trinh', tuVi - 8);
  // He Thien Phu (doi xung qua truc Dan-Than, roi thuan)
  const thienPhu = ((10 - tuVi) % 12 + 12) % 12;
  dat('Thiên Phủ', thienPhu);
  dat('Thái Âm', thienPhu + 1);
  dat('Tham Lang', thienPhu + 2);
  dat('Cự Môn', thienPhu + 3);
  dat('Thiên Tướng', thienPhu + 4);
  dat('Thiên Lương', thienPhu + 5);
  dat('Thất Sát', thienPhu + 6);
  dat('Phá Quân', thienPhu + 10);

  // 12 cung: tu Menh di nghich (giam chi) qua Phu Mau, Phuc Duc...
  const cungTheoChi = {};
  CUNG_TUVI.forEach((c, i) => { cungTheoChi[((menhChi - i) % 12 + 12) % 12] = c; });
  const cungList = [];
  for (let chi = 0; chi < 12; chi++) {
    const c = cungTheoChi[chi];
    const saoCung = sao[chi] || [];
    const luanSao = saoCung.length
      ? saoCung.map(s => `${s} — ${CHINH_TINH[s]}`).join(' ')
      : 'Cung này không có chính tinh tọa thủ (vô chính diệu), luận theo cung đối diện và các sao phụ — bản cơ bản này chỉ ghi nhận, chưa luận sâu.';
    cungList.push({
      chi, chiTen: CHI_TUVI[chi], cung: c.ten, laMenh: chi === menhChi, laThan: chi === thanChi,
      sao: saoCung, luan: `${c.luan} ${luanSao}`,
    });
  }
  const menhCung = cungList[menhChi];
  return {
    amLich: am,
    gioChi: CHI_TUVI[gioChi],
    menhChi, thanChi,
    menhCungTen: `${CAN_TUVI[canMenh]} ${CHI_TUVI[menhChi]}`,
    cucTen, cucSo,
    cungList,
    luanMenh: `Mệnh cung đóng tại ${CHI_TUVI[menhChi]} (${menhCung.sao.length ? 'có sao ' + menhCung.sao.join(', ') : 'vô chính diệu'}), Thân cung đóng tại ${CHI_TUVI[thanChi]}. ${menhCung.luan}`,
    ghiChu: 'Đây là bản tử vi đẩu số cơ bản: chỉ an Mệnh/Thân cung, Cục và 14 chính tinh theo quy tắc rút gọn, chưa an phụ tinh, Tuần/Triệt và đại hạn. Nội dung chỉ để tham khảo.',
  };
}
