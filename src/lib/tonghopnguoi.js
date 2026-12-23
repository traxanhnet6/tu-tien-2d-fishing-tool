// Tong hop chi tiet ve 1 nguoi: gop ket qua xem chi tay + xem tuong mat
// (+ bat tu neu co ngay sinh) thanh ban tong hop theo tung chu de: tinh cach,
// suc khoe, tinh duyen, cong danh, tai loc, gia dinh, van han theo giai doan
// doi. Loi luan TU SOAN bang tieng Viet doi thuong, dung lai doan luan cua tung
// dac diem da chon trong chitay.js / nhantuong.js va ket qua bat tu trong
// core.js. Chi la quan niem truyen thong de tham khao, khong phai phan quyet.
// File nay THUAN LOGIC (khong dung AsyncStorage/native) de test duoc bang Node.

import { CHI_TAY, chitayLuaChon } from '../data/chitay';
import { NHAN_TUONG, nhantuongLuaChon } from '../data/nhantuong';
import { batTu, dungThan, daiVan, luuNien } from './core';

// Cac chu de tong hop va cac dac diem lien quan (ma trong chitay.js / nhantuong.js)
export const CHU_DE_TONG_HOP = [
  {
    ma: 'tinh-cach', ten: 'Tính cách',
    tay: ['hinh-ban-tay', 'ngon-tay', 'van-tay', 'tri-dao', 'go-tho-tinh', 'go-hoa-tinh-tren', 'go-hoa-tinh-duoi', 'go-nguyet'],
    mat: ['khuon-mat', 'tran', 'may', 'mat'],
  },
  {
    ma: 'suc-khoe', ten: 'Sức khỏe',
    tay: ['sinh-dao', 'suc-khoe', 'duong-suc-khoe', 'mau-long-ban-tay', 'mong-tay', 'dau-hieu-tren-duong'],
    mat: ['nhan-trung', 'tai', 'mat'],
  },
  {
    ma: 'tinh-duyen', ten: 'Tình duyên & hôn nhân',
    tay: ['tam-dao', 'hon-nhan', 'go-kim-tinh', 'anh-huong'],
    mat: ['mieng', 'tuong-phu-nu', 'tam-dinh'],
  },
  {
    ma: 'cong-danh', ten: 'Công danh & sự nghiệp',
    tay: ['van-menh', 'tri-dao', 'go-moc-tinh', 'tham-vong', 'go-thuy-tinh'],
    mat: ['tran', 'luong-quyen', 'mui'],
  },
  {
    ma: 'tai-loc', ten: 'Tài lộc',
    tay: ['tai-loc', 'go-thai-duong'],
    mat: ['mui', 'luong-quyen'],
  },
  {
    ma: 'gia-dinh', ten: 'Gia đình & con cái',
    tay: ['con-cai', 'go-kim-tinh'],
    mat: ['cam', 'nhan-trung', 'tai'],
  },
];

// Mo ta ngan tinh cach theo hanh nhat chu (tu soan, chi la tham khao truyen thong)
const TINH_CACH_NHAT_CHU = {
  'Kim': 'Nhật chủ hành Kim thường được luận là người cương quyết, trọng nguyên tắc, làm việc dứt khoát và đáng tin. Điểm cần giữ là mềm mỏng trong quan hệ để nguyên tắc không thành cứng nhắc.',
  'Mộc': 'Nhật chủ hành Mộc thường được luận là người ham học, linh hoạt, nhiều ý tưởng và thích vươn lên. Điểm cần giữ là kiên trì đi hết một việc thay vì đổi hướng liên tục.',
  'Thủy': 'Nhật chủ hành Thủy thường được luận là người linh hoạt, khéo xoay xở, giàu cảm xúc và trực giác tốt. Điểm cần giữ là kỷ luật trong chi tiêu và công việc để sự linh hoạt thành lợi thế.',
  'Hỏa': 'Nhật chủ hành Hỏa thường được luận là người nhiệt tình, hành động nhanh, thích thử thách và không ngại va chạm. Điểm cần giữ là chậm lại một nhịp trước quyết định lớn để tránh nóng vội.',
  'Thổ': 'Nhật chủ hành Thổ thường được luận là người bền bỉ, thực tế, biết tích lũy và giữ của, càng về sau càng vững. Điểm cần giữ là tránh quá dè dặt khi cơ hội tốt đến.',
};

function mucTheoDiem(diemTB) {
  if (diemTB >= 1.2) return 'khá thuận';
  if (diemTB >= 0.4) return 'thuận vừa';
  if (diemTB >= -0.4) return 'trung hòa';
  if (diemTB >= -1.2) return 'cần chú ý vài điểm';
  return 'nhiều điểm cần bù đắp';
}

function layCacMuc(chonTay, chonMat) {
  const cacMuc = [];
  for (const d of CHI_TAY) {
    const o = chonTay && chonTay[d.ma] ? chitayLuaChon(d.ma, chonTay[d.ma]) : null;
    if (o) cacMuc.push({ nguon: 'tay', dacDiem: d, luaChon: o });
  }
  for (const d of NHAN_TUONG) {
    const o = chonMat && chonMat[d.ma] ? nhantuongLuaChon(d.ma, chonMat[d.ma]) : null;
    if (o) cacMuc.push({ nguon: 'mat', dacDiem: d, luaChon: o });
  }
  return cacMuc;
}

function diemTrungBinh(cacMuc) {
  if (!cacMuc.length) return null;
  return cacMuc.reduce((s, m) => s + m.luaChon.diem, 0) / cacMuc.length;
}

function moDauTheoMuc(tenChuDe, muc, soMuc) {
  if (muc === 'khá thuận') return `Về ${tenChuDe.toLowerCase()}: xét ${soMuc} đặc điểm liên quan bạn đã chọn, phần này đang ở mức khá thuận theo thang tham khảo của app. Chi tiết từng đặc điểm như sau.`;
  if (muc === 'thuận vừa') return `Về ${tenChuDe.toLowerCase()}: xét ${soMuc} đặc điểm liên quan bạn đã chọn, phần này ở mức thuận vừa — có điểm tốt rõ ràng, cũng có chỗ nên giữ gìn. Chi tiết từng đặc điểm như sau.`;
  if (muc === 'trung hòa') return `Về ${tenChuDe.toLowerCase()}: xét ${soMuc} đặc điểm liên quan bạn đã chọn, phần này ở mức trung hòa — không nổi bật hẳn về phía thuận hay phía cần bù đắp. Chi tiết từng đặc điểm như sau.`;
  if (muc === 'cần chú ý vài điểm') return `Về ${tenChuDe.toLowerCase()}: xét ${soMuc} đặc điểm liên quan bạn đã chọn, phần này có vài điểm cần chú ý theo quan niệm xưa. Đây là những chỗ nên bù đắp bằng thói quen sống, không phải điều cố định. Chi tiết từng đặc điểm như sau.`;
  return `Về ${tenChuDe.toLowerCase()}: xét ${soMuc} đặc điểm liên quan bạn đã chọn, phần này có nhiều điểm cần bù đắp theo quan niệm xưa. Hãy đọc kỹ từng đặc điểm dưới đây để biết cách bù đắp cụ thể — quan niệm xưa coi đây là lời nhắc chăm sóc bản thân, không phải phán quyết.`;
}

// Tong hop chi tiet ve 1 nguoi.
// chonTay: { <ma dac diem chi tay>: <ma lua chon> }, chonMat: tuong tu cho tuong mat.
// ngaySinh: Date|null, gioSinh: so gio (0..23), gioiTinh: 'nam'|'nu', homNay: Date.
// Tra ve { coDuLieu: { tay, mat, batTu }, muc: [{ ma, ten, diemTB, muc, doan: [..] }], tongKet, diemTB }
export function tongHopMotNguoi({ chonTay = {}, chonMat = {}, ngaySinh = null, gioSinh = 12, gioiTinh = 'nam', homNay = new Date() } = {}) {
  const cacMuc = layCacMuc(chonTay, chonMat);
  const soTay = cacMuc.filter(m => m.nguon === 'tay').length;
  const soMat = cacMuc.filter(m => m.nguon === 'mat').length;

  let bt = null, dt = null, dv = null, ln = null, tuoi = null;
  if (ngaySinh instanceof Date && !isNaN(ngaySinh.getTime())) {
    try {
      bt = batTu(ngaySinh, Number(gioSinh) || 12);
      dt = dungThan(bt);
      dv = daiVan(bt, gioiTinh, ngaySinh);
      ln = luuNien(bt, homNay.getFullYear(), 3);
      tuoi = homNay.getFullYear() - ngaySinh.getFullYear();
    } catch (e) {
      bt = null; dt = null; dv = null; ln = null; tuoi = null;
    }
  }

  const muc = [];

  // --- 6 chu de chinh tu dac diem da chon ---
  for (const cd of CHU_DE_TONG_HOP) {
    const mucChuDe = cacMuc.filter(m =>
      (m.nguon === 'tay' && cd.tay.includes(m.dacDiem.ma)) ||
      (m.nguon === 'mat' && cd.mat.includes(m.dacDiem.ma)));
    const doan = [];
    if (mucChuDe.length === 0) {
      doan.push(`Chưa có dữ liệu cho phần ${cd.ten.toLowerCase()}: bạn chưa chọn đặc điểm nào liên quan ở phần xem chỉ tay / xem tướng mặt. Hãy chọn thêm đặc điểm ở hai phần đó (hoặc chụp ảnh để app gợi ý) rồi quay lại đây, đoạn tổng hợp sẽ đầy đủ hơn.`);
      muc.push({ ma: cd.ma, ten: cd.ten, diemTB: null, muc: 'chưa có dữ liệu', doan });
      continue;
    }
    const tb = diemTrungBinh(mucChuDe);
    doan.push(moDauTheoMuc(cd.ten, mucTheoDiem(tb), mucChuDe.length));
    for (const m of mucChuDe) {
      doan.push(`${m.dacDiem.ten} — ${m.luaChon.ten}: ${m.luaChon.luan}`);
    }
    // Bo sung tu bat tu theo chu de
    if (bt && cd.ma === 'tinh-cach' && TINH_CACH_NHAT_CHU[bt.nhatChu]) {
      doan.push(`Theo bát tự (ngày sinh của bạn): nhật chủ hành ${bt.nhatChu}. ${TINH_CACH_NHAT_CHU[bt.nhatChu]}`);
    }
    if (bt && cd.ma === 'suc-khoe') {
      const entries = Object.entries(bt.dem).sort((a, b) => a[1] - b[1]);
      const yeu = entries[0];
      doan.push(`Theo bát tự: trong 8 chữ của lá số, hành ${yeu[0]} yếu nhất (${yeu[1]} chữ). Quan niệm xưa cho rằng hành yếu là phần nên bổ sung qua sinh hoạt hằng ngày (ăn uống, màu sắc, hướng ở) — chỉ để tham khảo. Sức khỏe thật vẫn phải dựa vào khám bác sĩ, không dựa vào lá số.`);
    }
    if (bt && dv && cd.ma === 'cong-danh' && tuoi !== null) {
      const dvHienTai = dv.danhSach.find(d => tuoi >= d.tuoiTu && tuoi <= d.tuoiDen);
      if (dvHienTai) {
        doan.push(`Theo bát tự: bạn khoảng ${tuoi} tuổi, đang ở đại vận ${dvHienTai.ten} (${dvHienTai.tuoiTu}–${dvHienTai.tuoiDen} tuổi) — so với nhật chủ: ${dvHienTai.quanHe}. Đây là luận cơ bản tự soạn, chỉ để tham khảo khi lên kế hoạch công việc.`);
      }
    }
    if (bt && dt && cd.ma === 'tai-loc') {
      doan.push(`Theo bát tự: nhật chủ hành ${bt.nhatChu} ở mức ${dt.muc}, hành dụng thần gợi ý là ${dt.dungThan.join(', ')}. ${dt.luan}`);
    }
    muc.push({ ma: cd.ma, ten: cd.ten, diemTB: tb, muc: mucTheoDiem(tb), doan });
  }

  // --- Van han theo giai doan doi (tam dinh + dai van + luu nien) ---
  {
    const doan = [];
    const tamDinh = cacMuc.find(m => m.nguon === 'mat' && m.dacDiem.ma === 'tam-dinh');
    if (tamDinh) {
      doan.push(`Theo tam đình trên khuôn mặt — ${tamDinh.luaChon.ten}: ${tamDinh.luaChon.luan}`);
    }
    if (bt && dv) {
      doan.push(`Theo bát tự: hướng đại vận ${dv.huong}, tuổi khởi vận khoảng ${dv.tuoiKhoiVan} tuổi. Các đại vận 10 năm: ${dv.danhSach.map(d => `${d.tuoiTu}–${d.tuoiDen} tuổi vận ${d.ten} (${d.quanHe})`).join('; ')}.`);
    }
    if (bt && ln && ln.length) {
      doan.push(`Lưu niên gần nhất: ${ln.map(l => `năm ${l.nam} (${l.canChi}) — ${l.muc}: ${l.luan}`).join(' ')}`);
    }
    if (!doan.length) {
      doan.push('Chưa có dữ liệu vận hạn: hãy chọn đặc điểm tam đình ở phần xem tướng mặt và nhập ngày sinh để app tính đại vận, lưu niên theo bát tự.');
    }
    muc.push({ ma: 'van-han', ten: 'Vận hạn theo giai đoạn đời', diemTB: null, muc: doan.length && (tamDinh || bt) ? 'đã có dữ liệu' : 'chưa có dữ liệu', doan });
  }

  // --- Diem manh & diem can bu dap (gop ca tay + mat) ---
  {
    const doan = [];
    if (cacMuc.length) {
      const manh = [...cacMuc].sort((a, b) => b.luaChon.diem - a.luaChon.diem).filter(m => m.luaChon.diem > 0).slice(0, 5);
      const yeu = [...cacMuc].sort((a, b) => a.luaChon.diem - b.luaChon.diem).filter(m => m.luaChon.diem < 0).slice(0, 5);
      if (manh.length) {
        doan.push(`Điểm mạnh nổi bật nhất khi gộp cả chỉ tay và tướng mặt: ${manh.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. Đây là những nét quan niệm xưa đánh giá thuận — bạn có thể phát huy trong công việc và đời sống.`);
      }
      if (yeu.length) {
        doan.push(`Điểm cần lưu ý và bù đắp: ${yeu.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. Cách bù đắp cụ thể đã ghi trong từng đoạn luận ở các phần trên — quan niệm xưa coi đây là những chỗ nên chú ý hơn trong sinh hoạt, sức khỏe và cách làm việc, không phải điều cố định không đổi được.`);
      } else {
        doan.push('Không có đặc điểm nào rơi vào nhóm cần bù đắp trong các lựa chọn của bạn — theo quan niệm xưa đây là tổng thể khá cân bằng.');
      }
    } else {
      doan.push('Chưa có đặc điểm nào được chọn nên chưa tổng hợp được điểm mạnh, điểm yếu. Hãy xem chỉ tay và xem tướng mặt trước, rồi quay lại phần này.');
    }
    muc.push({ ma: 'diem-manh-yeu', ten: 'Điểm mạnh & điểm cần bù đắp', diemTB: diemTrungBinh(cacMuc), muc: cacMuc.length ? mucTheoDiem(diemTrungBinh(cacMuc)) : 'chưa có dữ liệu', doan });
  }


  // --- Van han ca doi: 5 giai doan tu thieu nien den hau van ---
  // Gop tam dinh (thuong/trung/ha) + duong chi tay + dai van bat tu chong len
  // tung giai doan tuoi, luan mem thuan tieng Viet, chi tham khao.
  const GIAI_DOAN_CA_DOI = [
    { ten: 'Thiếu niên (1–15 tuổi)', tu: 1, den: 15, tay: ['tri-dao'], mat: ['tran', 'tam-dinh'], y: 'giai đoạn học hành, nền nếp gia đình và sức khỏe ban đầu' },
    { ten: 'Thanh niên lập nghiệp (16–30 tuổi)', tu: 16, den: 30, tay: ['tri-dao', 'van-menh', 'tham-vong'], mat: ['tran', 'may', 'tam-dinh'], y: 'giai đoạn học nghề, lập nghiệp, tình duyên đầu đời và những bước đi đầu tiên' },
    { ten: 'Trung niên phấn đấu (31–45 tuổi)', tu: 31, den: 45, tay: ['van-menh', 'tai-loc', 'tam-dao'], mat: ['mui', 'luong-quyen', 'tam-dinh'], y: 'giai đoạn phấn đấu mạnh nhất về công danh, tài lộc và gánh vác gia đình' },
    { ten: 'Trung hậu tích lũy (46–60 tuổi)', tu: 46, den: 60, tay: ['sinh-dao', 'tam-dao', 'hon-nhan'], mat: ['mieng', 'cam', 'tam-dinh'], y: 'giai đoạn tích lũy, giữ gìn sức khỏe, ổn định gia đình và truyền lại kinh nghiệm' },
    { ten: 'Hậu vận (từ 61 tuổi)', tu: 61, den: 120, tay: ['sinh-dao', 'con-cai'], mat: ['cam', 'tai', 'tam-dinh'], y: 'giai đoạn hưởng phúc, sum vầy con cháu và chăm sóc sức khỏe tuổi già' },
  ];
  const vanHanCaDoi = GIAI_DOAN_CA_DOI.map(gd => {
    const lienQuan = cacMuc.filter(m =>
      (m.nguon === 'tay' && gd.tay.includes(m.dacDiem.ma)) ||
      (m.nguon === 'mat' && gd.mat.includes(m.dacDiem.ma)));
    const dvChong = (bt && dv) ? dv.danhSach.filter(d => d.tuoiDen >= gd.tu && d.tuoiTu <= gd.den) : [];
    const doan = [];
    if (!lienQuan.length && !dvChong.length) {
      doan.push(`Chưa đủ dữ liệu để luận ${gd.y}. Hãy chọn thêm đặc điểm chỉ tay, tướng mặt và nhập ngày sinh, đoạn luận giai đoạn này sẽ đầy đủ hơn.`);
      return { ten: gd.ten, tu: gd.tu, den: gd.den, muc: 'chưa có dữ liệu', doan };
    }
    const tb = lienQuan.length ? diemTrungBinh(lienQuan) : null;
    doan.push(`Đây là ${gd.y}. ${tb !== null ? `Xét ${lienQuan.length} đặc điểm chỉ tay và tướng mặt liên quan bạn đã chọn, giai đoạn này ở mức ${mucTheoDiem(tb)} theo thang tham khảo của app.` : 'Phần này luận chủ yếu theo đại vận bát tự từ ngày sinh của bạn.'}`);
    for (const m of lienQuan) doan.push(`${m.dacDiem.ten} — ${m.luaChon.ten}: ${m.luaChon.luan}`);
    if (dvChong.length) {
      doan.push(`Theo bát tự, giai đoạn này đi qua các đại vận: ${dvChong.map(d => `${d.tuoiTu}–${d.tuoiDen} tuổi vận ${d.ten}, ${d.quanHe}`).join('; ')}. Quan hệ sinh khắc ở đây tính theo ngũ hành như tài liệu bát tự đã nêu; app không tự thêm phán quyết tốt xấu ngoài quan hệ đó.`);
    }
    if (tuoi !== null && tuoi >= gd.tu && tuoi <= gd.den) {
      doan.push(`Bạn đang khoảng ${tuoi} tuổi, tức đang ở chính giai đoạn này. Hãy đọc kỹ đoạn luận trên như một lời nhắc để sắp xếp công việc, sức khỏe và gia đình cho hợp thời, không phải phán quyết cố định.`);
    }
    return { ten: gd.ten, tu: gd.tu, den: gd.den, muc: tb !== null ? mucTheoDiem(tb) : 'đã có dữ liệu', doan };
  });
  muc.push({
    ma: 'van-han-ca-doi', ten: 'Vận hạn cả đời theo từng giai đoạn',
    diemTB: null,
    muc: vanHanCaDoi.some(g => g.muc !== 'chưa có dữ liệu') ? 'đã có dữ liệu' : 'chưa có dữ liệu',
    doan: [
      'Căn cứ luận giải: từng đoạn luận đặc điểm chỉ tay và tướng mặt dưới đây lấy nguyên từ dữ liệu của app, vốn soạn lại từ tài liệu đã cung cấp (sách xem chỉ tay của Hiền Chi Mai, Trang Chấn Tây, Thiệu Vĩ Hoa, Jeanne Dujarric; Nhân Tướng Học của Hy Trương, Ma Y Thần Tướng và hướng dẫn tổng hợp 94 video Cổ Học Ứng Dụng HQ), không chép nguyên văn. Việc tam đình ứng với thời trẻ, trung niên và hậu vận là theo tài liệu nhân tướng đó. Đại vận và quan hệ sinh khắc tính theo bát tự từ ngày sinh, tham khảo Bát Tự Nhập Môn. Riêng cách chia đời người thành 5 mốc tuổi ở mục này chỉ là khung sắp xếp của app để dễ đọc theo từng giai đoạn, không phải một quy tắc riêng trong tài liệu; app không tự nghĩ thêm luận giải ngoài các đoạn luận đặc điểm và đại vận nêu trên.',
      ...vanHanCaDoi.flatMap(g => [`${g.ten} — mức ${g.muc}.`, ...g.doan]),
    ],
  });

  // --- Tong ket chung ---
  const tbChung = diemTrungBinh(cacMuc);
  let tongKet;
  if (!cacMuc.length && !bt) {
    tongKet = 'Bạn chưa có dữ liệu nào để tổng hợp. Hãy làm theo thứ tự: (1) xem chỉ tay — chụp ảnh bàn tay để app gợi ý hoặc tự chọn đặc điểm; (2) xem tướng mặt — chụp ảnh mặt để app đo tam đình và gợi ý ngũ quan, hoặc tự chọn đặc điểm; (3) nhập ngày sinh để app tính thêm bát tự. Xong cả ba, phần tổng hợp này sẽ gộp thành một bản luận chi tiết về bạn theo từng chủ đề: tính cách, sức khỏe, tình duyên, công danh, tài lộc, gia đình và vận hạn.';
  } else {
    const phanDuLieu = [];
    if (soTay) phanDuLieu.push(`${soTay} đặc điểm chỉ tay`);
    if (soMat) phanDuLieu.push(`${soMat} đặc điểm tướng mặt`);
    if (bt) phanDuLieu.push('bát tự theo ngày sinh');
    tongKet = `Bản tổng hợp này gộp từ ${phanDuLieu.join(', ')}. Xét chung theo thang tham khảo của app, tổng thể của bạn ở mức ${tbChung !== null ? mucTheoDiem(tbChung) : 'chưa đủ đặc điểm để chấm'}. `;
    const manh = [...cacMuc].sort((a, b) => b.luaChon.diem - a.luaChon.diem).filter(m => m.luaChon.diem > 0).slice(0, 3);
    const yeu = [...cacMuc].sort((a, b) => a.luaChon.diem - b.luaChon.diem).filter(m => m.luaChon.diem < 0).slice(0, 3);
    if (manh.length) tongKet += `Nét thuận nổi bật nhất: ${manh.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. `;
    if (yeu.length) tongKet += `Nét nên bù đắp: ${yeu.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. `;
    tongKet += 'Đọc chi tiết từng chủ đề ở các mục dưới đây. Nhớ rằng xem chỉ tay, nhân tướng học và bát tự đều là quan niệm truyền thống để tham khảo và tự ngẫm: đường chỉ tay và nét mặt thay đổi theo thời gian, thói quen sống và tuổi tác; điều quyết định kết quả thật vẫn là cách bạn sống, làm việc và chăm sóc bản thân mỗi ngày. Riêng sức khỏe, muốn biết chắc vẫn phải khám bác sĩ.';
  }

  // Ban doc tong hop thuan tieng Viet de nghe lien mach tu dau den cuoi.
  const banDoc = [
    'Bản tổng hợp luận giải xem tướng, chỉ tay và vận hạn cả đời.',
    tongKet,
    ...muc.map(m => `${m.ten}. Mức ${m.muc}. ${m.doan.join(' ')}`),
    'Hết bản tổng hợp. Nội dung trên là quan niệm truyền thống để tham khảo và tự ngẫm, không thay thế tư vấn chuyên môn về sức khỏe, pháp lý hay tài chính.',
  ].join(' ');

  return {
    coDuLieu: { tay: soTay, mat: soMat, batTu: !!bt },
    muc,
    tongKet,
    banDoc,
    vanHanCaDoi,
    diemTB: tbChung,
  };
}
