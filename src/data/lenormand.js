// Du lieu boi Lenormand 36 la - loi luan TU SOAN bang tieng Viet doi thuong,
// tham khao sach trong thu muc TAI LIEU TAROT tren Drive cua Bui (ten la la kien
// thuc pho thong, y nghia viet lai bang loi tu soan, khong chep nguyen van sach).
// cum: cum tu ngan de ghep cap la ke nhau (la truoc bo nghia la sau).
// tinhChat: tot / xau / trung tinh - dung cho doan tong hop.
// Ma am thanh: lenormand-<1..36>.

const LA = [
  ['Kỵ Sĩ', 'Rider', 'tin tức đến nhanh, người mang tin, sự di chuyển', 'tin tức đến nhanh', 'trung tính'],
  ['Cỏ Ba Lá', 'Clover', 'may mắn nhỏ, cơ hội thoáng qua, niềm vui ngắn', 'may mắn nhỏ', 'tốt'],
  ['Con Tàu', 'Ship', 'đi xa, hành trình, việc buôn bán với nơi xa', 'chuyến đi xa', 'trung tính'],
  ['Ngôi Nhà', 'House', 'gia đình, nhà cửa, sự ổn định và riêng tư', 'gia đình và nhà cửa', 'tốt'],
  ['Cái Cây', 'Tree', 'sức khỏe, sự phát triển chậm mà chắc, cội nguồn', 'sức khỏe và sự lớn lên chậm rãi', 'trung tính'],
  ['Đám Mây', 'Clouds', 'mơ hồ, lo âu, việc chưa rõ ràng', 'sự mơ hồ, chưa rõ', 'xấu'],
  ['Con Rắn', 'Snake', 'sự phức tạp, vòng vèo, cần đề phòng người không thật lòng', 'điều vòng vèo, phức tạp', 'xấu'],
  ['Quan Tài', 'Coffin', 'kết thúc, dừng lại, việc cần khép lại để nhẹ lòng', 'sự kết thúc', 'xấu'],
  ['Bó Hoa', 'Bouquet', 'niềm vui, lời mời, món quà và sự hài lòng', 'niềm vui và lời mời', 'tốt'],
  ['Lưỡi Hái', 'Scythe', 'quyết định dứt khoát, cắt bỏ, việc xảy ra bất ngờ', 'quyết định cắt bỏ dứt khoát', 'xấu'],
  ['Cây Roi', 'Whip', 'tranh cãi, lặp lại, việc gây mệt mỏi', 'tranh cãi lặp đi lặp lại', 'xấu'],
  ['Chim', 'Birds', 'trò chuyện, lo lắng nhỏ, cặp đôi hoặc hai người', 'cuộc trò chuyện và lo lắng nhỏ', 'trung tính'],
  ['Đứa Trẻ', 'Child', 'khởi đầu nhỏ, sự ngây thơ, việc mới còn non', 'khởi đầu nhỏ, còn non nớt', 'trung tính'],
  ['Cáo', 'Fox', 'sự khôn khéo, công việc, cần tỉnh táo trước mưu mẹo', 'sự khôn khéo trong công việc', 'trung tính'],
  ['Gấu', 'Bear', 'sức mạnh, người có quyền, tiền bạc và sự bảo vệ', 'sức mạnh và người có quyền', 'tốt'],
  ['Ngôi Sao', 'Stars', 'hy vọng, ước mơ, hướng đi sáng rõ', 'hy vọng và ước mơ', 'tốt'],
  ['Cò', 'Stork', 'thay đổi, chuyển nhà, việc sắp chuyển biến', 'sự thay đổi, chuyển biến', 'trung tính'],
  ['Con Chó', 'Dog', 'bạn bè trung thành, người tin cậy, sự đồng hành', 'người bạn trung thành', 'tốt'],
  ['Tháp', 'Tower', 'cơ quan, sự cô lập, việc liên quan giấy tờ chính thức', 'cơ quan và sự tách biệt', 'trung tính'],
  ['Khu Vườn', 'Garden', 'gặp gỡ đông người, xã hội, việc công khai', 'buổi gặp gỡ đông người', 'tốt'],
  ['Núi', 'Mountain', 'trở ngại lớn, việc bị chặn, cần kiên nhẫn', 'trở ngại lớn', 'xấu'],
  ['Ngã Ba Đường', 'Crossroads', 'lựa chọn, nhiều hướng đi, quyết định quan trọng', 'sự lựa chọn nhiều hướng', 'trung tính'],
  ['Chuột', 'Mice', 'hao hụt dần, lo âu gặm nhấm, mất mát nhỏ', 'sự hao hụt dần dần', 'xấu'],
  ['Trái Tim', 'Heart', 'tình yêu, tình cảm chân thành, niềm vui trong lòng', 'tình yêu chân thành', 'tốt'],
  ['Nhẫn', 'Ring', 'cam kết, hôn nhân, hợp đồng và vòng lặp', 'cam kết và hợp đồng', 'tốt'],
  ['Cuốn Sách', 'Book', 'bí mật, kiến thức, việc chưa được mở ra', 'bí mật chưa mở', 'trung tính'],
  ['Lá Thư', 'Letter', 'tin nhắn, giấy tờ, văn bản quan trọng', 'lá thư và giấy tờ', 'trung tính'],
  ['Người Đàn Ông', 'Man', 'một người đàn ông liên quan trực tiếp tới việc hỏi', 'người đàn ông liên quan', 'trung tính'],
  ['Người Phụ Nữ', 'Woman', 'một người phụ nữ liên quan trực tiếp tới việc hỏi', 'người phụ nữ liên quan', 'trung tính'],
  ['Hoa Huệ', 'Lily', 'sự yên bình, kinh nghiệm, người lớn tuổi đáng kính', 'sự yên bình và kinh nghiệm', 'tốt'],
  ['Mặt Trời', 'Sun', 'thành công, năng lượng tốt, việc sáng tỏ', 'thành công và năng lượng tốt', 'tốt'],
  ['Mặt Trăng', 'Moon', 'cảm xúc, danh tiếng, việc thay đổi theo tâm trạng', 'cảm xúc và danh tiếng', 'trung tính'],
  ['Chìa Khóa', 'Key', 'giải pháp, điều chắc chắn, việc mở ra được', 'giải pháp chắc chắn', 'tốt'],
  ['Cá', 'Fish', 'tiền bạc, sự dồi dào, việc làm ăn', 'tiền bạc dồi dào', 'tốt'],
  ['Mỏ Neo', 'Anchor', 'sự ổn định, công việc bền vững, điều giữ mình lại', 'sự ổn định bền vững', 'tốt'],
  ['Thập Tự Giá', 'Cross', 'gánh nặng, thử thách, việc mang tính số phận', 'gánh nặng và thử thách', 'xấu'],
];

export const LENORMAND = LA.map(([ten, tenAnh, yNghia, cum, tinhChat], i) => ({
  n: i + 1, ten, tenAnh, yNghia, cum, tinhChat,
}));

export function lenormandByN(n) { return LENORMAND[n - 1] || null; }
export function lenormandAudioId(n) { return `lenormand-${n}`; }

// Luan cap la ke nhau: la truoc bo nghia la sau (quy tac ghep y tu soan).
export function luanCapLenormand(a, b) {
  const danhGia = a.tinhChat === 'tốt' && b.tinhChat === 'tốt'
    ? 'Cặp này cho tín hiệu tốt, hai mặt cùng nâng đỡ nhau.'
    : a.tinhChat === 'xấu' && b.tinhChat === 'xấu'
      ? 'Cặp này cho tín hiệu cần cẩn thận, nên chậm lại và chuẩn bị kỹ.'
      : a.tinhChat === 'xấu'
        ? 'Lá trước mang màu khó khăn, nhưng lá sau cho thấy hướng xử lý hoặc kết quả đỡ hơn.'
        : b.tinhChat === 'xấu'
          ? 'Lá trước khá ổn nhưng lá sau cảnh báo điểm cần đề phòng ở cuối việc.'
          : 'Cặp này cho tín hiệu trung tính, kết quả tùy cách bạn xử lý.';
  return `${a.ten} đứng trước ${b.ten}: ${a.cum} gắn với ${b.cum}. Hiểu đơn giản là việc bắt đầu bằng ${a.yNghia}, rồi dẫn tới ${b.yNghia}. ${danhGia}`;
}
