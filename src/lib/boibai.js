// Logic trai bai va luan tong hop cho Tarot / bai Tay / Lenormand.
// Tat ca loi luan tong hop TU SOAN bang tieng Viet doi thuong, sinh tu to hop la
// (dem An chinh, chat chiem uu the, la xuoi/nguoc...) - khong chep sach nao.
import { TAROT } from '../data/tarot.js';
import { BAITAY } from '../data/baitay.js';
import { LENORMAND, luanCapLenormand } from '../data/lenormand.js';

export function xaoBai(deck, rng = Math.random) {
  const a = [...deck];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Tarot ----------
export const TAROT_TRAI = {
  '1 lá': ['Lá trả lời chính'],
  '3 lá': ['Quá khứ', 'Hiện tại', 'Tương lai'],
  '10 lá (Celtic Cross)': [
    'Hiện tại (tình hình đang diễn ra)',
    'Thử thách (điều đang cản hoặc cần vượt qua)',
    'Gốc rễ (nền tảng, nguyên nhân sâu xa)',
    'Quá khứ gần (việc vừa qua còn ảnh hưởng)',
    'Mục tiêu (điều bạn hướng tới, kết quả tốt nhất có thể)',
    'Tương lai gần (việc sắp đến trong thời gian ngắn)',
    'Bản thân (thái độ và vị thế của chính bạn)',
    'Môi trường (người xung quanh và hoàn cảnh bên ngoài)',
    'Hy vọng và nỗi sợ (điều bạn mong nhất cũng là điều bạn lo nhất)',
    'Kết quả (hướng đi cuối cùng nếu giữ nguyên đà hiện tại)',
  ],
};

export function traiTarot(loai, rng = Math.random) {
  const viTri = TAROT_TRAI[loai] || TAROT_TRAI['1 lá'];
  const deck = xaoBai(TAROT, rng);
  const la = deck.slice(0, viTri.length).map((c, i) => ({
    ...c,
    viTri: viTri[i],
    nguoc: rng() < 0.5,
  }));
  return { loai, la, tongHop: tongHopTarot(la) };
}

export function tongHopTarot(la) {
  const soAnChinh = la.filter(c => c.nhom === 'Ẩn chính').length;
  const soNguoc = la.filter(c => c.nguoc).length;
  const demChat = {};
  la.filter(c => c.chat).forEach(c => { demChat[c.chat] = (demChat[c.chat] || 0) + 1; });
  const chatManh = Object.entries(demChat).sort((a, b) => b[1] - a[1])[0];
  const chatYNghia = {
    'Gậy': 'công việc, hành động và đam mê',
    'Cốc': 'tình cảm và cảm xúc',
    'Kiếm': 'suy nghĩ, lời nói và quyết định',
    'Tiền': 'tiền bạc và việc làm ăn',
  };
  const parts = [];
  if (la.length === 1) {
    const c = la[0];
    parts.push(`Lá ${c.ten} ${c.nguoc ? 'ngược' : 'xuôi'} là câu trả lời chính cho việc bạn hỏi: ${c.nguoc ? c.nguoc : c.xuoi}`);
  } else {
    parts.push(`Trải bài có ${la.length} lá, trong đó ${soAnChinh} lá Ẩn chính (lá lớn, nói về bài học và bước ngoặt quan trọng) và ${la.length - soAnChinh} lá Ẩn phụ (lá nhỏ, nói về việc đời thường).`);
    if (soAnChinh >= Math.ceil(la.length / 2)) {
      parts.push('Số lá Ẩn chính chiếm đa số, nghĩa là việc bạn hỏi mang tính bước ngoặt, ảnh hưởng lâu dài chứ không phải chuyện nhỏ thoáng qua.');
    } else if (soAnChinh === 0) {
      parts.push('Không có lá Ẩn chính nào, nghĩa là việc bạn hỏi chủ yếu nằm trong tầm tay xử lý hằng ngày, chưa phải bước ngoặt lớn.');
    }
    if (chatManh && chatManh[1] >= 2) {
      parts.push(`Chất ${chatManh[0]} xuất hiện nhiều nhất (${chatManh[1]} lá), cho thấy trọng tâm của việc nằm ở ${chatYNghia[chatManh[0]]}.`);
    }
    if (soNguoc === 0) {
      parts.push('Tất cả các lá đều xuôi, năng lượng việc đang chảy thuận, ít bị tắc nghẽn.');
    } else if (soNguoc > la.length / 2) {
      parts.push(`Có ${soNguoc} lá ngược, nghĩa là nhiều mặt của việc đang bị tắc hoặc đi ngược mong muốn, cần gỡ từng điểm một thay vì cố đẩy mạnh.`);
    } else {
      parts.push(`Có ${soNguoc} lá ngược, là những điểm cần chú ý và điều chỉnh trong khi các mặt khác vẫn thuận.`);
    }
    const dau = la[0], cuoi = la[la.length - 1];
    parts.push(`Lá đầu (${dau.viTri}: ${dau.ten}) mở đầu câu chuyện, lá cuối (${cuoi.viTri}: ${cuoi.ten}) cho thấy hướng kết: ${cuoi.nguoc ? cuoi.nguoc : cuoi.xuoi}`);
  }
  return parts.join(' ');
}

// ---------- Bai Tay ----------
export const BAITAY_TRAI = {
  '1 lá': ['Lá trả lời chính'],
  '3 lá': ['Quá khứ', 'Hiện tại', 'Tương lai'],
  '5 lá': ['Hiện tại', 'Điều đang cản trở', 'Điều đang hỗ trợ', 'Lời khuyên', 'Kết quả'],
};

export function traiBaiTay(loai, rng = Math.random) {
  const viTri = BAITAY_TRAI[loai] || BAITAY_TRAI['1 lá'];
  const deck = xaoBai(BAITAY, rng);
  const la = deck.slice(0, viTri.length).map((c, i) => ({ ...c, viTri: viTri[i] }));
  return { loai, la, tongHop: tongHopBaiTay(la) };
}

export function tongHopBaiTay(la) {
  const demChat = {};
  la.forEach(c => { demChat[c.chatTen] = (demChat[c.chatTen] || 0) + 1; });
  const chatManh = Object.entries(demChat).sort((a, b) => b[1] - a[1])[0];
  const chatYNghia = {
    'Cơ': 'tình cảm, gia đình và niềm vui',
    'Rô': 'tiền bạc, tin tức và cơ hội làm ăn',
    'Chuồn': 'công việc, học hành và sự cố gắng',
    'Bích': 'thử thách và việc cần cẩn thận',
  };
  const soBich = la.filter(c => c.chat === 'bich').length;
  const soCoRo = la.filter(c => c.chat === 'co' || c.chat === 'ro').length;
  const parts = [];
  if (la.length === 1) {
    parts.push(`Lá ${la[0].ten} là câu trả lời chính: ${la[0].yNghia}`);
  } else {
    parts.push(`Trải bài có ${la.length} lá. Chất ${chatManh[0]} chiếm nhiều nhất (${chatManh[1]} lá), cho thấy trọng tâm việc nằm ở ${chatYNghia[chatManh[0]]}.`);
    if (soBich > la.length / 2) {
      parts.push('Lá Bích chiếm đa số, báo hiệu giai đoạn cần cẩn thận, nên chậm lại và chuẩn bị kỹ trước khi quyết định.');
    } else if (soCoRo > la.length / 2) {
      parts.push('Lá Cơ và Rô chiếm đa số, báo hiệu tín hiệu thuận về tình cảm hoặc tiền bạc, hợp tiến hành việc đã chuẩn bị.');
    } else {
      parts.push('Các chất khá cân bằng, việc có cả thuận lợi lẫn điểm cần đề phòng, kết quả tùy cách xử lý.');
    }
    const cuoi = la[la.length - 1];
    parts.push(`Lá cuối ở vị trí ${cuoi.viTri} là ${cuoi.ten}: ${cuoi.yNghia}`);
  }
  return parts.join(' ');
}

// ---------- Lenormand ----------
export const LENORMAND_TRAI = {
  '3 lá': ['Lá 1', 'Lá 2 (lá trung tâm)', 'Lá 3'],
  '9 lá (3x3)': [
    'Hàng trên - trái', 'Hàng trên - giữa', 'Hàng trên - phải',
    'Hàng giữa - trái', 'Trung tâm (trọng tâm việc)', 'Hàng giữa - phải',
    'Hàng dưới - trái', 'Hàng dưới - giữa', 'Hàng dưới - phải',
  ],
};

export function traiLenormand(loai, rng = Math.random) {
  const viTri = LENORMAND_TRAI[loai] || LENORMAND_TRAI['3 lá'];
  const deck = xaoBai(LENORMAND, rng);
  const la = deck.slice(0, viTri.length).map((c, i) => ({ ...c, viTri: viTri[i] }));
  const cap = [];
  for (let i = 0; i < la.length - 1; i++) {
    cap.push({ a: la[i], b: la[i + 1], luan: luanCapLenormand(la[i], la[i + 1]) });
  }
  return { loai, la, cap, tongHop: tongHopLenormand(la) };
}

export function tongHopLenormand(la) {
  const soTot = la.filter(c => c.tinhChat === 'tốt').length;
  const soXau = la.filter(c => c.tinhChat === 'xấu').length;
  const trungTam = la[Math.floor(la.length / 2)];
  const parts = [];
  parts.push(`Lá trung tâm là ${trungTam.ten} (${trungTam.yNghia}) — đây là trọng tâm của việc bạn hỏi.`);
  if (soTot > soXau) {
    parts.push(`Trong trải bài có ${soTot} lá tốt và ${soXau} lá xấu, tín hiệu chung nghiêng về thuận lợi.`);
  } else if (soXau > soTot) {
    parts.push(`Trong trải bài có ${soXau} lá xấu và ${soTot} lá tốt, tín hiệu chung báo cần cẩn thận, nên xem kỹ các cặp lá có lá xấu.`);
  } else {
    parts.push(`Số lá tốt (${soTot}) và lá xấu (${soXau}) ngang nhau, việc đang ở thế cân bằng, kết quả tùy cách bạn xử lý các cặp lá.`);
  }
  parts.push('Đọc các cặp lá kề nhau từ trái sang phải (hoặc theo hàng với trải 3x3) để thấy câu chuyện nối tiếp nhau: lá trước bổ nghĩa cho lá sau.');
  return parts.join(' ');
}
