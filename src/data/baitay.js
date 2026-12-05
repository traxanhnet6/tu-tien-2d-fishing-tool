// Du lieu boi bai Tay 52 la - loi luan TU SOAN bang tieng Viet doi thuong,
// tham khao sach trong thu muc TAI LIEU TAROT tren Drive cua Bui (chi lay y nghia
// pho thong theo chat va so, khong chep nguyen van sach hien dai).
// Ma am thanh: baitay-<chat>-<so>, chat: co/ro/chuon/bich, so: 1..13.

const CHAT = [
  { ma: 'co', ten: 'Cơ', linhVuc: 'tình cảm, gia đình và niềm vui', tinhChat: 'tốt' },
  { ma: 'ro', ten: 'Rô', linhVuc: 'tiền bạc, tin tức và cơ hội làm ăn', tinhChat: 'tốt' },
  { ma: 'chuon', ten: 'Chuồn', linhVuc: 'công việc, học hành và sự cố gắng', tinhChat: 'trung tính' },
  { ma: 'bich', ten: 'Bích', linhVuc: 'thử thách, lo âu và việc cần cẩn thận', tinhChat: 'cần cẩn thận' },
];

const SO = [
  { so: 1, ten: 'Át', y: 'một khởi đầu quan trọng, tin lớn hoặc cơ hội đáng kể' },
  { so: 2, ten: '2', y: 'sự lựa chọn, cân nhắc giữa hai phía' },
  { so: 3, ten: '3', y: 'kết quả bước đầu, có người thứ ba liên quan' },
  { so: 4, ten: '4', y: 'sự ổn định, giữ nguyên hiện trạng' },
  { so: 5, ten: '5', y: 'thay đổi, xáo trộn hoặc tranh cãi nhỏ' },
  { so: 6, ten: '6', y: 'sự giúp đỡ, tiến triển đều và cân bằng' },
  { so: 7, ten: '7', y: 'sự chờ đợi, suy nghĩ kỹ hoặc điều chưa rõ' },
  { so: 8, ten: '8', y: 'tiến triển nhanh, tin tức dồn dập' },
  { so: 9, ten: '9', y: 'gần hoàn thành, mong ước sắp thành' },
  { so: 10, ten: '10', y: 'kết thúc một giai đoạn, thành quả hoặc gánh nặng cuối' },
  { so: 11, ten: 'Bồi', y: 'một người trẻ tuổi hoặc tin nhắn, lời mời' },
  { so: 12, ten: 'Đầm', y: 'một người phụ nữ hoặc sự quan tâm, chăm sóc' },
  { so: 13, ten: 'Già', y: 'một người đàn ông có vị thế hoặc người có kinh nghiệm' },
];

const LOI_THEO_CHAT = {
  co: 'Nhóm Cơ thường báo chuyện vui về tình cảm và gia đình, hãy mở lòng đón nhận.',
  ro: 'Nhóm Rô thường báo chuyện tiền bạc và tin tức tốt, hãy chú ý cơ hội làm ăn.',
  chuon: 'Nhóm Chuồn thường báo chuyện công việc và học hành, cần cố gắng đều đặn.',
  bich: 'Nhóm Bích thường báo việc cần cẩn thận, hãy bình tĩnh và chuẩn bị kỹ.',
};

function buildCards() {
  const cards = [];
  for (const chat of CHAT) {
    for (const s of SO) {
      cards.push({
        chat: chat.ma,
        chatTen: chat.ten,
        so: s.so,
        ten: `${s.ten} ${chat.ten}`,
        tinhChat: chat.tinhChat,
        yNghia: `Lá ${s.ten} ${chat.ten} nói về ${s.y} trong ${chat.linhVuc}. ${LOI_THEO_CHAT[chat.ma]}`,
      });
    }
  }
  return cards;
}

export const BAITAY = buildCards();
export function baitayAudioId(chat, so) { return `baitay-${chat}-${so}`; }
