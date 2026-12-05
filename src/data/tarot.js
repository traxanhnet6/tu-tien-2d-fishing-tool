// Du lieu boi Tarot 78 la - loi luan TU SOAN bang tieng Viet doi thuong,
// tham khao sach trong thu muc TAI LIEU TAROT tren Drive cua Bui (chi lay ten la
// va y nghia pho thong, khong chep nguyen van loi giai sach hien dai).
// 22 An chinh (n=0..21) + 56 An phu (n=22..77, 4 chat x 14 cap).
// Ma am thanh: tarot-<n>.

const AN_CHINH = [
  ['Kẻ Khờ', 'The Fool', 'khởi đầu, tự do, liều lĩnh', 'Một khởi đầu mới đang mở ra, hãy bước đi với tâm thế nhẹ nhàng và tin vào trực giác.', 'Đừng vội vàng nhảy vào việc chưa hiểu rõ, dễ vấp vì thiếu chuẩn bị.'],
  ['Nhà Ảo Thuật', 'The Magician', 'kỹ năng, chủ động, biến ý tưởng thành thật', 'Bạn đang có đủ công cụ trong tay, hãy chủ động bắt đầu và dùng hết khả năng của mình.', 'Cẩn thận bị phân tán hoặc dùng tài năng sai chỗ, nói nhiều làm ít.'],
  ['Nữ Tư Tế', 'The High Priestess', 'trực giác, bí ẩn, lắng nghe bên trong', 'Hãy lắng nghe trực giác và quan sát lặng lẽ, câu trả lời nằm ở điều chưa nói ra.', 'Đừng phớt lờ linh cảm của mình, cũng đừng để bí mật che mất sự thật.'],
  ['Nữ Hoàng', 'The Empress', 'nuôi dưỡng, sung túc, sáng tạo', 'Việc đang được nuôi dưỡng tốt, hợp chăm sóc, sáng tạo và tận hưởng thành quả.', 'Tránh nuông chiều quá mức hoặc phụ thuộc vào người khác.'],
  ['Hoàng Đế', 'The Emperor', 'kỷ luật, quyền lực, ổn định', 'Cần kỷ luật và trật tự, hãy đứng vững vai trò người dẫn dắt, làm việc có nguyên tắc.', 'Tránh cứng nhắc, kiểm soát quá mức khiến người khác ngột ngạt.'],
  ['Giáo Hoàng', 'The Hierophant', 'truyền thống, học hỏi, người thầy', 'Hợp học theo khuôn phép, tìm người thầy hoặc làm theo cách đã được kiểm chứng.', 'Đừng mù quáng theo lối mòn, hãy tự hỏi điều gì thật sự hợp với mình.'],
  ['Người Yêu', 'The Lovers', 'lựa chọn, tình cảm, hòa hợp', 'Một lựa chọn quan trọng về tình cảm hoặc giá trị sống, hãy chọn bằng cả tim lẫn đầu.', 'Cẩn thận lưỡng lự hoặc chọn theo cảm xúc nhất thời rồi hối tiếc.'],
  ['Cỗ Xe', 'The Chariot', 'tiến lên, ý chí, thắng lợi', 'Hãy nắm chắc dây cương và tiến lên, ý chí mạnh sẽ đưa bạn tới đích.', 'Tránh hấp tấp, mất kiểm soát hoặc chỉ thắng bằng sức mà không có hướng.'],
  ['Sức Mạnh', 'Strength', 'kiên nhẫn, dịu dàng, nội lực', 'Sức mạnh thật nằm ở sự kiên nhẫn và dịu dàng, hãy chế ngự bằng lòng tốt thay vì ép buộc.', 'Đừng để nóng giận hoặc sợ hãi lấn át, cần lấy lại bình tĩnh.'],
  ['Ẩn Sĩ', 'The Hermit', 'tĩnh lặng, chiêm nghiệm, tìm đường', 'Hãy tạm lùi lại, suy ngẫm một mình để tìm ánh sáng cho bước tiếp theo.', 'Đừng tự cô lập quá lâu, cũng đừng né tránh câu hỏi cần đối diện.'],
  ['Bánh Xe Số Phận', 'Wheel of Fortune', 'thay đổi, vận may, chu kỳ', 'Vận đang xoay chuyển, cơ hội bất ngờ có thể đến, hãy sẵn sàng nắm lấy.', 'Đừng chống lại thay đổi, vận xấu rồi cũng qua, giữ bình tĩnh chờ chu kỳ mới.'],
  ['Công Lý', 'Justice', 'công bằng, sự thật, nhân quả', 'Việc cần sự công bằng và rõ ràng, làm đúng thì kết quả sẽ đúng.', 'Cẩn thận thiên vị hoặc né tránh trách nhiệm, sự thật rồi sẽ lộ.'],
  ['Người Treo', 'The Hanged Man', 'hy sinh, góc nhìn mới, chờ đợi', 'Hãy tạm dừng và nhìn việc từ góc khác, sự chờ đợi lúc này là cần thiết.', 'Đừng cố chấp giữ cách cũ, cũng đừng hy sinh vô ích mà không học được gì.'],
  ['Cái Chết', 'Death', 'kết thúc, chuyển hóa, buông bỏ', 'Một giai đoạn đang khép lại để nhường chỗ cho cái mới, hãy buông bỏ nhẹ nhàng.', 'Đừng níu kéo điều đã hết duyên, càng giữ càng mệt.'],
  ['Điều Độ', 'Temperance', 'cân bằng, điều hòa, kiên nhẫn', 'Hãy giữ cân bằng và điều độ, pha trộn khéo léo các yếu tố sẽ cho kết quả tốt.', 'Tránh cực đoan, vội vàng hoặc quá đà ở một phía.'],
  ['Ác Quỷ', 'The Devil', 'ràng buộc, cám dỗ, thói quen xấu', 'Cẩn thận với cám dỗ và những ràng buộc không lành mạnh, hãy nhìn thẳng vào điều đang trói mình.', 'Bạn đang dần thoát khỏi ràng buộc, hãy kiên quyết cắt bỏ thói quen xấu.'],
  ['Tòa Tháp', 'The Tower', 'biến cố, sụp đổ, thức tỉnh', 'Một biến cố bất ngờ có thể làm đổ vỡ nền cũ, nhưng đó là lúc xây lại vững hơn.', 'Đừng cố giữ nền đã mục, biến động nhỏ là lời cảnh báo nên sửa sớm.'],
  ['Ngôi Sao', 'The Star', 'hy vọng, chữa lành, cảm hứng', 'Hy vọng và sự chữa lành đang đến, hãy tin vào tương lai và mở lòng.', 'Đừng đánh mất niềm tin vì mệt mỏi tạm thời, ánh sáng vẫn ở phía trước.'],
  ['Mặt Trăng', 'The Moon', 'mơ hồ, lo âu, tiềm thức', 'Mọi việc còn mơ hồ, hãy tin trực giác nhưng đừng vội kết luận khi chưa rõ.', 'Nỗi lo đang phóng đại sự việc, hãy chờ sự thật sáng tỏ rồi mới quyết.'],
  ['Mặt Trời', 'The Sun', 'vui vẻ, thành công, rõ ràng', 'Niềm vui và thành công đang đến, mọi việc sáng tỏ, hợp tận hưởng và chia sẻ.', 'Đừng chủ quan vì đang thuận lợi, giữ khiêm tốn để niềm vui bền lâu.'],
  ['Phán Xét', 'Judgement', 'thức tỉnh, tổng kết, cơ hội thứ hai', 'Đã đến lúc tổng kết và thức tỉnh, một cơ hội làm lại đang gọi bạn.', 'Đừng tự trách quá mức vì lỗi cũ, hãy rút bài học rồi bước tiếp.'],
  ['Thế Giới', 'The World', 'hoàn thành, trọn vẹn, thành tựu', 'Một chu kỳ sắp hoàn thành trọn vẹn, hãy ghi nhận thành tựu và chuẩn bị vòng mới.', 'Việc còn thiếu một bước cuối, đừng bỏ dở khi đã gần tới đích.'],
];

const CHAT = [
  { ten: 'Gậy', tenAnh: 'Wands', linhVuc: 'công việc, hành động và đam mê', hanh: 'Hỏa' },
  { ten: 'Cốc', tenAnh: 'Cups', linhVuc: 'tình cảm, cảm xúc và quan hệ', hanh: 'Thủy' },
  { ten: 'Kiếm', tenAnh: 'Swords', linhVuc: 'suy nghĩ, lời nói và quyết định', hanh: 'Khí' },
  { ten: 'Tiền', tenAnh: 'Pentacles', linhVuc: 'tiền bạc, sức khỏe và việc làm ăn', hanh: 'Thổ' },
];

const CAP = [
  { ten: 'Át', tenAnh: 'Ace', chuDe: 'một cơ hội mới tinh vừa xuất hiện', xuoi: 'Cơ hội mới đang mở ra, hãy nắm lấy ngay khi nó còn nóng.', nguoc: 'Cơ hội dễ bị bỏ lỡ vì chần chừ, cần quyết đoán hơn.' },
  { ten: 'Hai', tenAnh: 'Two', chuDe: 'sự lựa chọn giữa hai hướng', xuoi: 'Đang đứng trước hai lựa chọn, hãy cân nhắc kỹ rồi chọn một hướng rõ ràng.', nguoc: 'Lưỡng lự kéo dài làm việc đứng yên, cần dứt khoát.' },
  { ten: 'Ba', tenAnh: 'Three', chuDe: 'kết quả bước đầu và sự hợp tác', xuoi: 'Bước đầu đã có kết quả, hợp tác với người khác sẽ giúp việc tiến xa hơn.', nguoc: 'Hợp tác trục trặc hoặc kết quả chậm, cần xem lại cách phối hợp.' },
  { ten: 'Bốn', tenAnh: 'Four', chuDe: 'sự ổn định và giữ gìn nền tảng', xuoi: 'Nền tảng đang ổn định, hãy giữ vững và nghỉ ngơi lấy sức.', nguoc: 'Quá bám vào sự ổn định khiến việc trì trệ, cần mở lòng thay đổi.' },
  { ten: 'Năm', tenAnh: 'Five', chuDe: 'thử thách và va chạm', xuoi: 'Có va chạm hoặc thiếu thốn tạm thời, hãy bình tĩnh xử lý từng việc một.', nguoc: 'Mâu thuẫn đang dịu xuống, hợp hòa giải và bỏ qua chuyện cũ.' },
  { ten: 'Sáu', tenAnh: 'Six', chuDe: 'sự cân bằng và cho đi nhận lại', xuoi: 'Mọi việc dần cân bằng, cho đi đúng lúc sẽ nhận lại điều tốt.', nguoc: 'Cho nhận lệch nhau, cần xem lại sự công bằng trong quan hệ.' },
  { ten: 'Bảy', tenAnh: 'Seven', chuDe: 'đánh giá lại và kiên trì', xuoi: 'Hãy đánh giá lại đường đã đi và kiên trì với lựa chọn đúng.', nguoc: 'Dễ nản lòng hoặc chọn sai hướng, cần nhìn lại mục tiêu ban đầu.' },
  { ten: 'Tám', tenAnh: 'Eight', chuDe: 'tiến triển nhanh và tập trung', xuoi: 'Việc đang tiến triển nhanh, hãy tập trung làm cho tới nơi.', nguoc: 'Tiến độ bị chậm hoặc rối, cần sắp xếp lại thứ tự ưu tiên.' },
  { ten: 'Chín', tenAnh: 'Nine', chuDe: 'gần tới đích và tự lực', xuoi: 'Đã gần tới đích, hãy tự tin dựa vào sức mình để hoàn thành.', nguoc: 'Mệt mỏi ở chặng cuối, đừng bỏ cuộc khi sắp xong.' },
  { ten: 'Mười', tenAnh: 'Ten', chuDe: 'hoàn thành một chu kỳ', xuoi: 'Một chu kỳ sắp trọn vẹn, thành quả đang đến gần.', nguoc: 'Gánh nặng dồn dập ở cuối chu kỳ, hãy san sẻ bớt việc.' },
  { ten: 'Tiểu Đồng', tenAnh: 'Page', chuDe: 'tin tức mới và sự học hỏi', xuoi: 'Có tin tức hoặc cơ hội học hỏi mới, hãy tò mò và bắt đầu tìm hiểu.', nguoc: 'Tin tức chưa chắc chắn, đừng vội tin hay quyết định.' },
  { ten: 'Kỵ Sĩ', tenAnh: 'Knight', chuDe: 'hành động mạnh mẽ và di chuyển', xuoi: 'Hãy hành động quyết liệt và tiến lên, năng lượng đang ở mức cao.', nguoc: 'Hấp tấp dễ hỏng việc, cần chậm lại và kiểm soát tốc độ.' },
  { ten: 'Hoàng Hậu', tenAnh: 'Queen', chuDe: 'sự chín chắn và thấu hiểu', xuoi: 'Hãy xử lý việc bằng sự chín chắn và thấu hiểu, như người từng trải.', nguoc: 'Cảm xúc chi phối quá nhiều, cần lấy lại sự điềm tĩnh.' },
  { ten: 'Vua', tenAnh: 'King', chuDe: 'quyền làm chủ và trách nhiệm', xuoi: 'Hãy đứng ở vị thế làm chủ, quyết định dứt khoát và chịu trách nhiệm.', nguoc: 'Tránh độc đoán hoặc lạm quyền, lắng nghe người khác nhiều hơn.' },
];

function buildCards() {
  const cards = AN_CHINH.map(([ten, tenAnh, tuKhoa, xuoi, nguoc], i) => ({
    n: i, ten, tenAnh, nhom: 'Ẩn chính', chat: null, tuKhoa, xuoi, nguoc,
  }));
  let n = 22;
  for (const chat of CHAT) {
    for (const cap of CAP) {
      cards.push({
        n: n++,
        ten: `${cap.ten} ${chat.ten}`,
        tenAnh: `${cap.tenAnh} of ${chat.tenAnh}`,
        nhom: 'Ẩn phụ',
        chat: chat.ten,
        tuKhoa: `${cap.chuDe} trong ${chat.linhVuc}`,
        xuoi: `Lá ${cap.ten} ${chat.ten} nói về ${cap.chuDe} trong ${chat.linhVuc}. ${cap.xuoi}`,
        nguoc: `Lá ${cap.ten} ${chat.ten} ngược nói về ${cap.chuDe} trong ${chat.linhVuc} đang gặp trục trặc. ${cap.nguoc}`,
      });
    }
  }
  return cards;
}

export const TAROT = buildCards();
export function tarotByN(n) { return TAROT[n] || null; }
export function tarotAudioId(n) { return `tarot-${n}`; }
