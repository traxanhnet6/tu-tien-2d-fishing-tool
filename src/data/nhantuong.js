// Du lieu xem tuong (nhan tuong hoc) - loi luan TU SOAN bang tieng Viet doi thuong.
// Nguon tham khao (chi lay kien thuc pho thong ve Tam Dinh, Ngu Quan, Ngu Nhac,
// ngu hanh hinh tuong va vi tri not ruoi, KHONG chep nguyen van cau chu cua sach):
//  - "Nhan Tuong Hoc" (Hy Truong) - books/NHAN-TUONG-HOC.pdf
//  - "Nhan Tuong Hoc" (Hy Truong, ban 433 trang khoahoctamlinh.vn - nguon cho
//    thap nhi cung, not ruoi, tuong phu nu) - books/NHAN-TUONG-HOC-HY-TRUONG-KHOAHOCTAMLINH.pdf
//  - "Ma Y Than Tuong" (astrology.vn) - books/MA-Y-THAN-TUONG.html
//  - "Mat Ma Ban Tay Giai Ma Cuoc Doi" (Thieu Vi Hoa) - phan tuong mat/tai
//    - books/MAT-MA-BAN-TAY-GIAI-MA-CUOC-DOI-THIEU-VI-HOA.pdf
// Ma am thanh: dac diem = tuong-<ma>, tung lua chon = tuong-<ma>-<ma lua chon>.
// dinh: 'thuong' | 'trung' | 'ha' | null - phan Tam Dinh ma dac diem thuoc ve,
// dung cho doan tong hop theo Tam Dinh / Ngu Quan.
// diem: -2..+2 dung cho doan tong hop (chi la thang tham khao cua app).

export const NHAN_TUONG_NHOM = ['Khuôn mặt & tam đình', 'Ngũ quan', 'Nốt ruồi'];

export const NHAN_TUONG = [
  // ---------- Khuon mat & tam dinh ----------
  {
    ma: 'khuon-mat', ten: 'Hình dáng khuôn mặt', nhom: 'Khuôn mặt & tam đình', dinh: null,
    viTri: 'Nhìn tổng thể khuôn mặt trong gương: mặt vuông, tròn, dài, trái xoan hay tam giác. Theo quan niệm xưa, hình mặt được xếp theo ngũ hành: Kim, Mộc, Thủy, Hỏa, Thổ.',
    luaChon: [
      { ma: 'vuong', ten: 'Vuông vức, góc cạnh rõ (hình Kim)', diem: 1, tuKhoa: 'cương quyết, nguyên tắc', luan: 'Mặt vuông vức, góc cạnh rõ được xếp vào hình Kim theo quan niệm xưa: người cương quyết, có nguyên tắc, làm việc dứt khoát và đáng tin. Hợp những việc cần kỷ luật và trách nhiệm. Cần tránh quá cứng nhắc khi cần nhường nhịn.' },
      { ma: 'dai', ten: 'Dài, gầy (hình Mộc)', diem: 1, tuKhoa: 'ham học, linh hoạt', luan: 'Mặt dài, gầy được xếp vào hình Mộc: người ham học, linh hoạt, nhiều ý tưởng. Quan niệm xưa cho rằng hình Mộc hợp việc học thuật, nghiên cứu, sáng tạo. Điểm cần giữ là kiên trì và chăm sóc sức khỏe, tránh lao lực quá mức.' },
      { ma: 'tron-day', ten: 'Tròn đầy, mềm mại (hình Thủy)', diem: 1, tuKhoa: 'dễ gần, giàu cảm xúc', luan: 'Mặt tròn đầy, mềm mại được xếp vào hình Thủy: người dễ gần, giàu cảm xúc, khéo giao tiếp và hay được lòng người xung quanh. Hợp việc liên quan đến con người. Cần chú ý giữ kỷ luật trong chi tiêu và công việc.' },
      { ma: 'nhon', ten: 'Nhọn dần xuống cằm (hình Hỏa)', diem: 0, tuKhoa: 'nhanh nhạy, nhiệt tình', luan: 'Mặt nhọn dần xuống cằm, trán rộng hơn cằm được xếp vào hình Hỏa: người nhanh nhạy, nhiệt tình, hành động nhanh và thích thử thách. Quan niệm xưa nhắc hình Hỏa nên học cách chậm lại trước quyết định lớn để tránh nóng vội.' },
      { ma: 'vuong-day', ten: 'Vuông đầy, phúc hậu (hình Thổ)', diem: 2, tuKhoa: 'phúc hậu, bền bỉ, giữ của', luan: 'Mặt vuông đầy, phúc hậu được xếp vào hình Thổ: người bền bỉ, thực tế, biết tích lũy và giữ của. Quan niệm xưa coi hình Thổ là nét của người làm ăn chắc chắn, càng về sau càng vững. Cần tránh quá dè dặt khi cơ hội tốt đến.' },
      { ma: 'trai-xoan', ten: 'Trái xoan, cân đối', diem: 2, tuKhoa: 'cân đối, hài hòa', luan: 'Mặt trái xoan, các phần cân đối được quan niệm xưa đánh giá là hài hòa: người dễ thích nghi, cân bằng giữa lý trí và tình cảm. Đây là nét trung hòa, hợp nhiều hoàn cảnh khác nhau.' },
    ],
  },
  {
    ma: 'tam-dinh', ten: 'Tam đình (ba phần của khuôn mặt)', nhom: 'Khuôn mặt & tam đình', dinh: null,
    viTri: 'Chia khuôn mặt thành 3 phần theo chiều dọc: Thượng đình từ chân tóc đến đường mày, Trung đình từ đường mày đến chân mũi, Hạ đình từ chân mũi đến cằm. Bạn có thể tự ước lượng trong gương, hoặc chụp ảnh mặt trong app rồi chạm 4 điểm mốc để app tính tỉ lệ giúp.',
    luaChon: [
      { ma: 'can-doi', ten: 'Ba phần cân đối, gần bằng nhau', diem: 2, tuKhoa: 'tam đình bình ổn, đời sống cân bằng', luan: 'Ba phần của khuôn mặt gần bằng nhau được quan niệm xưa gọi là tam đình bình ổn: người cân bằng giữa suy nghĩ, hành động và kết quả, đời sống ít khi thiếu thốn cơm áo. Thượng đình ứng với thời trẻ và trí tuệ, trung đình ứng với thời trung niên và sự phấn đấu, hạ đình ứng với hậu vận. Cân đối cả ba là nét được đánh giá cao nhất trong phép xem tam đình.' },
      { ma: 'thuong-noi', ten: 'Thượng đình dài nhất (trán cao, rộng)', diem: 1, tuKhoa: 'trí tuệ, thời trẻ thuận lợi', luan: 'Thượng đình dài nhất, tức trán cao và rộng, thường được luận là người có trí tuệ, học hành thuận lợi, thời trẻ được nâng đỡ nhiều. Quan niệm xưa coi trán là phần ứng với trời và thời niên thiếu. Điểm cần bù là biến hiểu biết thành hành động cụ thể ở trung đình, tránh chỉ giỏi lý thuyết.' },
      { ma: 'trung-noi', ten: 'Trung đình dài nhất (mũi và gò má nổi)', diem: 1, tuKhoa: 'phấn đấu, tháo vát ở tuổi trung niên', luan: 'Trung đình dài nhất, với mũi và lưỡng quyền nổi, thường được luận là người tháo vát, giỏi xoay xở, thời trung niên là giai đoạn phấn đấu mạnh nhất và dễ gặt kết quả. Quan niệm xưa cho rằng trung đình tốt có thể bù cho thượng đình chưa đầy đủ nhờ nỗ lực cá nhân.' },
      { ma: 'ha-noi', ten: 'Hạ đình dài nhất (cằm và hàm đầy)', diem: 1, tuKhoa: 'hậu vận sung túc, bền bỉ', luan: 'Hạ đình dài nhất, với cằm và hàm đầy đặn, thường được luận là người bền bỉ, hậu vận sung túc, càng về sau càng ổn định. Quan niệm xưa coi hạ đình là kết quả tổng hợp của cả đời phấn đấu. Điểm cần giữ là chăm sóc sức khỏe để hưởng trọn hậu vận.' },
    ],
  },
  {
    ma: 'tran', ten: 'Trán', nhom: 'Ngũ quan', dinh: 'thuong',
    viTri: 'Phần từ chân tóc xuống đến lông mày. Nhìn độ cao, độ rộng và độ đầy của trán. Trán là bộ phận chính của thượng đình.',
    luaChon: [
      { ma: 'cao-rong', ten: 'Cao và rộng', diem: 2, tuKhoa: 'thông minh, học hành thuận lợi', luan: 'Trán cao và rộng thường gắn với người thông minh, học hành thuận lợi, tư duy mở. Quan niệm xưa coi trán cao rộng là nét quý của thượng đình, ứng với thời trẻ được nhiều thuận lợi. Cần dùng trí tuệ vào việc cụ thể, tránh kiêu căng.' },
      { ma: 'phang-vua', ten: 'Phẳng, vừa phải', diem: 0, tuKhoa: 'tư duy cân bằng', luan: 'Trán phẳng, vừa phải thường được luận là người tư duy cân bằng, không quá mơ mộng cũng không quá cứng nhắc. Đây là nét trung hòa, hợp nhiều loại công việc.' },
      { ma: 'thap-hep', ten: 'Thấp hoặc hẹp (tóc mọc thấp)', diem: -1, tuKhoa: 'thời trẻ vất vả, tự lực nhiều', luan: 'Trán thấp hoặc hẹp thường được quan niệm xưa luận là thời trẻ vất vả, ít được nâng đỡ, phải tự lực nhiều. Đây không phải điều cố định: rất nhiều người thành công nhờ nỗ lực ở trung đình bù lại. Học thêm kỹ năng thực tế là cách bù tốt nhất.' },
      { ma: 'loi', ten: 'Lồi rõ ở giữa trán', diem: 0, tuKhoa: 'giàu ý tưởng, cá tính mạnh', luan: 'Trán lồi rõ thường gắn với người giàu ý tưởng, cá tính mạnh, thích làm theo cách riêng. Quan niệm xưa nhắc nét này dễ thành bướng bỉnh; biết lắng nghe góp ý sẽ giúp ý tưởng đi xa hơn.' },
    ],
  },
  {
    ma: 'may', ten: 'Lông mày (Bảo thọ quan)', nhom: 'Ngũ quan', dinh: 'trung',
    viTri: 'Hai hàng lông mày trên mắt. Nhìn độ đậm nhạt, độ dài, hình dáng cong hay thẳng, hai đầu mày có chạm nhau không. Trong ngũ quan, mày được gọi là Bảo thọ quan.',
    luaChon: [
      { ma: 'dam-ro', ten: 'Đậm, rõ, sợi đều', diem: 2, tuKhoa: 'tính tình rõ ràng, có uy', luan: 'Lông mày đậm, rõ, sợi đều thường gắn với người tính tình rõ ràng, có uy và quyết đoán. Quan niệm xưa coi mày là Bảo thọ quan, liên quan đến sức khỏe và tuổi thọ theo nghĩa tham khảo. Người có mày đẹp thường tạo cảm giác đáng tin khi giao tiếp.' },
      { ma: 'cong-dep', ten: 'Cong đẹp như trăng non', diem: 1, tuKhoa: 'hiền hòa, khéo léo', luan: 'Lông mày cong đẹp thường được luận là người hiền hòa, khéo léo, biết giữ hòa khí. Nét này hợp việc giao tiếp, chăm sóc và làm việc nhóm.' },
      { ma: 'ngang-thang', ten: 'Ngang, thẳng', diem: 1, tuKhoa: 'thẳng thắn, thực tế', luan: 'Lông mày ngang, thẳng thường gắn với người thẳng thắn, thực tế, nói là làm. Quan niệm xưa nhắc nét này đôi khi quá thẳng khiến người khác khó nghe; mềm mỏng một chút trong lời nói sẽ được việc hơn.' },
      { ma: 'thua-nhat', ten: 'Thưa, nhạt', diem: -1, tuKhoa: 'kín đáo, ít bộc lộ', luan: 'Lông mày thưa, nhạt thường được luận là người kín đáo, ít bộc lộ cảm xúc, hay giữ trong lòng. Không phải nét xấu; chỉ cần chú ý chia sẻ khi cần và chăm sóc sức khỏe đều đặn.' },
      { ma: 'giao-nhau', ten: 'Hai đầu mày chạm nhau ở giữa', diem: -1, tuKhoa: 'hay lo nghĩ, cần thư giãn', luan: 'Hai đầu mày chạm nhau ở ấn đường thường được quan niệm xưa luận là người hay lo nghĩ, dễ căng thẳng. Cách bù thực tế là tập thói quen thư giãn, ngủ đủ và chia sẻ bớt gánh nặng thay vì giữ hết trong đầu.' },
      { ma: 'ngan', ten: 'Ngắn (mày ngắn hơn mắt)', diem: 0, tuKhoa: 'nhanh nhẹn, ít kiên nhẫn', luan: 'Lông mày ngắn thường gắn với người nhanh nhẹn nhưng ít kiên nhẫn, thích kết quả nhanh. Quan niệm xưa nhắc nên rèn tính bền bỉ cho những việc dài hạn.' },
    ],
  },
  {
    ma: 'mat', ten: 'Mắt (Giám sát quan)', nhom: 'Ngũ quan', dinh: 'trung',
    viTri: 'Nhìn hình dáng mắt (to, nhỏ, dài, tròn), ánh mắt có sáng và có thần không, lòng đen lòng trắng có phân minh không. Trong ngũ quan, mắt được gọi là Giám sát quan.',
    luaChon: [
      { ma: 'sang-co-than', ten: 'Sáng, có thần, đen trắng phân minh', diem: 2, tuKhoa: 'tinh thần minh mẫn, đáng tin', luan: 'Mắt sáng, có thần, lòng đen lòng trắng phân minh được quan niệm xưa đánh giá cao nhất trong ngũ quan: người tinh thần minh mẫn, nhìn việc rõ ràng và tạo cảm giác đáng tin. Ánh mắt cũng là nơi thể hiện thần khí rõ nhất trên khuôn mặt.' },
      { ma: 'to-tron', ten: 'To, tròn', diem: 1, tuKhoa: 'cởi mở, giàu cảm xúc', luan: 'Mắt to, tròn thường gắn với người cởi mở, giàu cảm xúc, dễ gần và biểu cảm phong phú. Hợp việc giao tiếp, nghệ thuật. Cần chú ý đừng để cảm xúc lấn át khi quyết định việc quan trọng.' },
      { ma: 'dai-hep', ten: 'Dài, hẹp', diem: 1, tuKhoa: 'sâu sắc, kín đáo', luan: 'Mắt dài, hẹp thường được luận là người sâu sắc, kín đáo, quan sát kỹ trước khi hành động. Quan niệm xưa coi nét này hợp việc cần sự tinh tế và kiên nhẫn.' },
      { ma: 'nho', ten: 'Nhỏ', diem: 0, tuKhoa: 'cẩn thận, tập trung', luan: 'Mắt nhỏ thường gắn với người cẩn thận, tập trung, ít phô bày. Đây là nét trung tính; ưu điểm là làm việc chắc chắn, nhược điểm là đôi khi bị hiểu lầm là khó gần.' },
      { ma: 'loi', ten: 'Lồi rõ', diem: -1, tuKhoa: 'nóng tính, cần kiềm chế', luan: 'Mắt lồi rõ thường được quan niệm xưa luận là người nóng tính, phản ứng nhanh. Cách bù là tập thói quen dừng lại một nhịp trước khi phản ứng, nhất là trong tranh luận.' },
      { ma: 'sau', ten: 'Sâu (hốc mắt sâu)', diem: 0, tuKhoa: 'suy tư, nhiều trăn trở', luan: 'Mắt sâu thường gắn với người hay suy tư, nhiều trăn trở, nhìn việc có chiều sâu. Quan niệm xưa nhắc nét này nên cân bằng giữa suy nghĩ và nghỉ ngơi, tránh ôm hết lo âu một mình.' },
    ],
  },
  {
    ma: 'mui', ten: 'Mũi (Thẩm biện quan, Trung Nhạc)', nhom: 'Ngũ quan', dinh: 'trung',
    viTri: 'Nhìn sống mũi thẳng hay gãy, đầu mũi tròn đầy hay nhọn, hai cánh mũi có đầy và cân xứng không, lỗ mũi có lộ rõ không. Mũi là trung tâm khuôn mặt, trong Ngũ Nhạc gọi là Trung Nhạc.',
    luaChon: [
      { ma: 'cao-thang', ten: 'Sống mũi cao, thẳng, đầu mũi tròn đầy', diem: 2, tuKhoa: 'tài vận thuận, có uy tín', luan: 'Sống mũi cao thẳng, đầu mũi tròn đầy, hai cánh mũi cân xứng được quan niệm xưa đánh giá là mũi đắc cách: người có tài vận thuận lợi, uy tín và khả năng gánh vác. Mũi là Trung Nhạc, trung tâm của Ngũ Nhạc, nên mũi tốt được coi là nền cho cả khuôn mặt.' },
      { ma: 'vua-phai', ten: 'Vừa phải, cân đối', diem: 0, tuKhoa: 'tài vận ổn định', luan: 'Mũi vừa phải, cân đối thường được luận là tài vận ổn định, làm ăn chắc chắn, không phất nhanh nhưng bền. Đây là nét trung hòa, hợp đời sống bình ổn.' },
      { ma: 'thap', ten: 'Thấp, sống mũi xẹp', diem: -1, tuKhoa: 'tự lực gây dựng, cần kiên trì', luan: 'Sống mũi thấp, xẹp thường được quan niệm xưa luận là người phải tự lực gây dựng, tài vận đến chậm. Đây không phải điều cố định; nhiều người mũi thấp vẫn khá giả nhờ tay nghề và tích lũy. Kiên trì và quản lý tiền bạc chặt chẽ là cách bù tốt nhất.' },
      { ma: 'gat', ten: 'Sống mũi gãy/gồ (có đốt gồ lên)', diem: -1, tuKhoa: 'đời sống có bước ngoặt, tính mạnh', luan: 'Sống mũi gãy hoặc gồ lên thường được luận là đời sống có bước ngoặt đáng kể ở tuổi trung niên, tính tình mạnh và khó bị thuyết phục. Quan niệm xưa nhắc nên mềm mỏng trong quan hệ để bước ngoặt thành cơ hội thay vì va chạm.' },
      { ma: 'lo-mui-lo', ten: 'Lỗ mũi lộ rõ, hếch lên', diem: -1, tuKhoa: 'dễ hao tài, cần giữ tiền', luan: 'Lỗ mũi lộ rõ, hếch lên thường được quan niệm xưa luận là dễ hao tài, tiền vào rồi lại ra. Cách bù thực tế là tập thói quen tiết kiệm có mục đích, tránh chi tiêu theo cảm hứng.' },
      { ma: 'lech', ten: 'Mũi hơi lệch', diem: -1, tuKhoa: 'đường đời quanh co, cần kiên định', luan: 'Mũi hơi lệch thường được luận là đường đời quanh co, ít khi đi thẳng một mạch. Quan niệm xưa không coi đây là điềm xấu nặng, chỉ nhắc nên kiên định với mục tiêu dài hạn thay vì đổi hướng liên tục.' },
    ],
  },
  {
    ma: 'luong-quyen', ten: 'Lưỡng quyền (gò má)', nhom: 'Ngũ quan', dinh: 'trung',
    viTri: 'Hai gò má hai bên mặt. Nhìn gò má cao hay thấp, có cân xứng với mũi không. Trong Ngũ Nhạc, hai quyền là Đông Nhạc và Tây Nhạc, cần triều củng (hướng về) mũi ở giữa.',
    luaChon: [
      { ma: 'cao-can-doi', ten: 'Cao vừa, cân xứng hai bên, hợp với mũi', diem: 2, tuKhoa: 'có thế, được người hỗ trợ', luan: 'Lưỡng quyền cao vừa, cân xứng và hợp thế với mũi được quan niệm xưa gọi là triều củng: người có thế, dễ được người xung quanh hỗ trợ khi làm việc. Đây là nét thuận cho công danh và quan hệ xã hội.' },
      { ma: 'vua', ten: 'Vừa phải, không nổi rõ', diem: 0, tuKhoa: 'hài hòa, ít va chạm', luan: 'Gò má vừa phải thường được luận là người hài hòa, ít va chạm, làm việc theo sức mình. Nét trung hòa này hợp đời sống ổn định.' },
      { ma: 'qua-cao', ten: 'Quá cao, nổi bật hơn mũi', diem: -1, tuKhoa: 'cá tính mạnh, dễ va chạm', luan: 'Gò má quá cao, lấn át mũi thường được quan niệm xưa luận là cá tính mạnh, dễ va chạm với người xung quanh, nhất là khi tranh quyền quyết định. Học cách nhường một bước trong tranh luận sẽ giúp giữ được quan hệ lâu dài.' },
      { ma: 'thap', ten: 'Thấp, lép', diem: -1, tuKhoa: 'ít được nâng đỡ, tự lực nhiều', luan: 'Gò má thấp, lép thường được luận là ít được nâng đỡ, phải tự lực nhiều trong công việc. Cách bù là xây dựng quan hệ tốt với đồng nghiệp và người đi trước, vì sự hỗ trợ có thể tạo ra bằng cách sống.' },
    ],
  },
  {
    ma: 'mieng', ten: 'Miệng và môi (Xuất nạp quan)', nhom: 'Ngũ quan', dinh: 'ha',
    viTri: 'Nhìn miệng rộng hay hẹp, môi dày hay mỏng, khóe miệng hướng lên hay xuống. Trong ngũ quan, miệng được gọi là Xuất nạp quan — vừa ăn uống vừa nói năng.',
    luaChon: [
      { ma: 'rong-vua', ten: 'Rộng vừa, môi cân đối, khóe miệng hơi hướng lên', diem: 2, tuKhoa: 'ăn nói có duyên, hậu vận tốt', luan: 'Miệng rộng vừa, môi cân đối, khóe miệng hơi hướng lên được quan niệm xưa đánh giá là miệng đắc cách: người ăn nói có duyên, dễ được lòng người và hậu vận tốt. Miệng thuộc hạ đình nên còn liên quan đến phúc lộc về sau.' },
      { ma: 'moi-day', ten: 'Môi dày', diem: 1, tuKhoa: 'tình cảm nồng hậu, trọng tình nghĩa', luan: 'Môi dày thường gắn với người tình cảm nồng hậu, trọng tình nghĩa, sống hết lòng với người thân. Quan niệm xưa nhắc nên cân bằng giữa tình cảm và lý trí khi quyết định việc tiền bạc.' },
      { ma: 'moi-mong', ten: 'Môi mỏng', diem: 0, tuKhoa: 'ăn nói sắc sảo, lý trí', luan: 'Môi mỏng thường được luận là người ăn nói sắc sảo, lý trí, ít để cảm xúc chi phối. Ưu điểm là rõ ràng; nhược điểm là lời nói đôi khi quá thẳng. Mềm mỏng một chút sẽ giữ được hòa khí.' },
      { ma: 'hep', ten: 'Miệng hẹp', diem: -1, tuKhoa: 'kín đáo, ít nói', luan: 'Miệng hẹp thường gắn với người kín đáo, ít nói, hay giữ ý trong lòng. Quan niệm xưa nhắc nên tập chia sẻ vừa phải, nhất là trong gia đình, để tránh hiểu lầm không đáng.' },
      { ma: 'khoe-xuong', ten: 'Khóe miệng trề xuống', diem: -1, tuKhoa: 'hay lo nghĩ, cần thư giãn', luan: 'Khóe miệng trề xuống thường được quan niệm xưa luận là người hay lo nghĩ, dễ buồn phiền. Cách bù thực tế là giữ thói quen sinh hoạt vui vẻ, vận động và nghỉ ngơi đủ; nét mặt cũng thay đổi theo tâm trạng lâu ngày.' },
    ],
  },
  {
    ma: 'nhan-trung', ten: 'Nhân trung', nhom: 'Ngũ quan', dinh: 'ha',
    viTri: 'Rãnh lõm chạy từ dưới mũi xuống giữa môi trên. Nhìn độ sâu và độ dài của rãnh này. Theo quan niệm xưa, nhân trung là mạch chính nối các phần của khuôn mặt.',
    luaChon: [
      { ma: 'sau-dai', ten: 'Sâu và dài, rõ ràng', diem: 2, tuKhoa: 'sinh lực tốt, hậu vận bền', luan: 'Nhân trung sâu và dài được quan niệm xưa đánh giá cao: người có sinh lực tốt, đời sống bền bỉ và hậu vận ổn định. Đây là một trong những nét được coi trọng ở hạ đình.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'sinh hoạt cân bằng', luan: 'Nhân trung vừa phải thường được luận là sinh hoạt cân bằng, không có gì đáng lo theo quan niệm xưa. Nét trung hòa này không cần bù đắp gì thêm.' },
      { ma: 'nong-ngan', ten: 'Nông, ngắn hoặc phẳng', diem: -1, tuKhoa: 'nên chú ý sức khỏe, nghỉ ngơi', luan: 'Nhân trung nông, ngắn thường được quan niệm xưa nhắc là nên chú ý sức khỏe và nhịp sinh hoạt. Hãy hiểu đây như lời nhắc sống điều độ, không phải chẩn đoán. Có vấn đề sức khỏe thì đi khám bác sĩ.' },
    ],
  },
  {
    ma: 'tai', ten: 'Tai (Thám thính quan)', nhom: 'Ngũ quan', dinh: 'trung',
    viTri: 'Nhìn tai to hay nhỏ, vành tai rõ hay mờ, dái tai dày hay mỏng, tai cao hay thấp so với mày và mũi. Trong ngũ quan, tai được gọi là Thám thính quan.',
    luaChon: [
      { ma: 'to-day', ten: 'To, đầy, vành tai rõ, dái tai dày', diem: 2, tuKhoa: 'phúc hậu, nghe tốt, sống thọ theo quan niệm xưa', luan: 'Tai to, đầy, vành tai rõ và dái tai dày được quan niệm xưa đánh giá là tai đắc cách: người phúc hậu, biết lắng nghe và được hưởng phúc. Tai cũng được coi là nơi thể hiện sự thông minh tháo vát trong quan niệm xưa.' },
      { ma: 'vua', ten: 'Vừa phải, cân đối', diem: 0, tuKhoa: 'cân bằng, dễ hòa nhập', luan: 'Tai vừa phải, cân đối thường được luận là người cân bằng, dễ hòa nhập, biết nghe và biết nói đúng lúc. Nét trung hòa, không cần bù đắp.' },
      { ma: 'nho', ten: 'Nhỏ', diem: -1, tuKhoa: 'tự lực nhiều, ít dựa dẫm', luan: 'Tai nhỏ thường được quan niệm xưa luận là người phải tự lực nhiều, ít được hưởng sẵn phúc phần gia đình. Cách bù là tự xây dựng nền tảng bằng học tập và tay nghề, điều mà rất nhiều người tai nhỏ đã làm thành công.' },
      { ma: 'dai-tai-mong', ten: 'Dái tai mỏng, tai vểnh', diem: 0, tuKhoa: 'nhanh nhạy, thích tự do', luan: 'Dái tai mỏng, tai vểnh thường gắn với người nhanh nhạy, thích tự do, không thích bị ràng buộc. Quan niệm xưa nhắc nên cân bằng giữa tự do cá nhân và trách nhiệm với gia đình, tập thể.' },
      { ma: 'thap', ten: 'Tai thấp (dưới đường mày nhiều)', diem: -1, tuKhoa: 'nên giữ gìn nền tảng gia đình', luan: 'Tai thấp hơn đường mày nhiều thường được quan niệm xưa nhắc là nên giữ gìn nền tảng gia đình, tránh phá vỡ những gì đã gây dựng. Hãy hiểu đây là lời nhắc trân trọng gia đình, không phải điều cố định.' },
    ],
  },
  {
    ma: 'cam', ten: 'Cằm (Địa Các, Bắc Nhạc)', nhom: 'Ngũ quan', dinh: 'ha',
    viTri: 'Phần dưới cùng của khuôn mặt. Nhìn cằm vuông hay nhọn, đầy hay lép, có lệch không. Cằm là bộ phận chính của hạ đình, trong Ngũ Nhạc gọi là Bắc Nhạc.',
    luaChon: [
      { ma: 'vuong-day', ten: 'Vuông, đầy đặn', diem: 2, tuKhoa: 'hậu vận sung túc, bền bỉ', luan: 'Cằm vuông, đầy đặn được quan niệm xưa đánh giá cao: người bền bỉ, hậu vận sung túc, càng về già càng ổn định. Cằm là Bắc Nhạc, ứng với đất — đất đầy đặn vuông vức được coi là tốt. Đây là nét thuận cho tuổi già an nhàn.' },
      { ma: 'tron-vua', ten: 'Tròn, vừa phải', diem: 0, tuKhoa: 'hậu vận ổn định', luan: 'Cằm tròn, vừa phải thường được luận là hậu vận ổn định, đời sống cân bằng. Nét trung hòa này hợp với người sống điều độ, biết tích lũy dần.' },
      { ma: 'nhon', ten: 'Nhọn, dài', diem: -1, tuKhoa: 'về già nên chuẩn bị nền tảng', luan: 'Cằm nhọn, dài thường được quan niệm xưa luận là về già dễ lênh đênh nếu không chuẩn bị nền tảng từ sớm. Cách bù thực tế là tích lũy tài chính và giữ gìn sức khỏe ngay từ tuổi trung niên.' },
      { ma: 'ngan-lep', ten: 'Ngắn, lép hoặc lẹm', diem: -1, tuKhoa: 'nên chú ý sức khỏe, tích lũy sớm', luan: 'Cằm ngắn, lép thường được quan niệm xưa nhắc là nên chú ý sức khỏe và tích lũy sớm cho hậu vận. Hãy hiểu đây là lời nhắc chuẩn bị cho tương lai, không phải phán quyết về tuổi thọ.' },
    ],
  },
  // ---------- Not ruoi ----------
  {
    ma: 'not-ruoi', ten: 'Nốt ruồi (vị trí nổi bật nhất)', nhom: 'Nốt ruồi', dinh: null,
    viTri: 'Chọn vị trí nốt ruồi rõ nhất trên mặt bạn (nếu có nhiều, chọn cái nổi bật nhất). Theo quan niệm xưa, ý nghĩa nốt ruồi phụ thuộc chủ yếu vào vị trí, sau đó mới đến màu sắc và hình dạng; nốt ruồi sống (nổi, đen huyền hoặc đỏ sậm, tròn đều) thường được đánh giá khác nốt ruồi chết (phẳng, mờ, méo). Nốt ruồi thay đổi bất thường về kích thước, màu sắc thì nên đi khám da liễu, không nên đoán qua tướng số.',
    luaChon: [
      { ma: 'tren-tran', ten: 'Trên trán', diem: 0, tuKhoa: 'nổi bật, cần giữ chừng mực', luan: 'Nốt ruồi trên trán theo quan niệm xưa được coi là vị trí dễ thấy nên ý nghĩa phụ thuộc nhiều vào hình dạng: tròn đều, đen huyền thường được luận là người có chí, dễ nổi bật; méo lệch, mờ thì nhắc nên giữ chừng mực trong công việc. Đây chỉ là quan niệm tham khảo.' },
      { ma: 'giua-hai-may', ten: 'Giữa hai đầu mày (ấn đường)', diem: 1, tuKhoa: 'thông minh, nhanh nhạy', luan: 'Nốt ruồi ở ấn đường, giữa hai đầu mày, thường được quan niệm xưa luận là người thông minh, nhanh nhạy, có tài bắt chước và học nhanh. Ấn đường sáng sủa, không bị che lấp được coi là nét tốt cho đường công danh.' },
      { ma: 'song-mui', ten: 'Trên sống mũi', diem: -1, tuKhoa: 'đời sống có lúc bôn ba, cần kiên định', luan: 'Nốt ruồi trên sống mũi thường được quan niệm xưa luận là đời sống có lúc bôn ba, thay đổi chỗ ở hoặc công việc. Cách bù là giữ kiên định với mục tiêu dài hạn và chuẩn bị kỹ trước mỗi lần thay đổi.' },
      { ma: 'dau-mui', ten: 'Ở đầu mũi hoặc cánh mũi', diem: -1, tuKhoa: 'chú ý tiền bạc, giữ của', luan: 'Nốt ruồi ở đầu mũi hoặc cánh mũi thường được quan niệm xưa nhắc là nên chú ý tiền bạc, tránh hao tài vì chi tiêu bốc đồng. Mũi là nơi xem tài vận nên nốt ruồi ở đây được coi là điểm cần giữ gìn.' },
      { ma: 'duoi-mat', ten: 'Dưới mắt', diem: -1, tuKhoa: 'chú ý quan hệ gia đình', luan: 'Nốt ruồi dưới mắt thường được quan niệm xưa luận là nên chú ý quan hệ trong gia đình, tránh để chuyện nhỏ thành lớn. Cách bù thực tế là lắng nghe và nhường nhịn trong nhà.' },
      { ma: 'ma', ten: 'Trên má', diem: 0, tuKhoa: 'giao tiếp rộng, nhiều quan hệ', luan: 'Nốt ruồi trên má thường được luận là người giao tiếp rộng, nhiều quan hệ xã hội. Quan niệm xưa coi má là vùng của quan hệ; nốt ruồi tròn đẹp ở đây không bị coi là xấu, chỉ nhắc nên chọn bạn mà chơi.' },
      { ma: 'quanh-mieng', ten: 'Quanh miệng', diem: 1, tuKhoa: 'có lộc ăn uống, ăn nói có duyên', luan: 'Nốt ruồi quanh miệng thường được quan niệm xưa luận là người có lộc ăn uống, ăn nói có duyên, ít khi thiếu thốn chuyện cơm áo. Đây là một trong những vị trí được coi là thuận theo quan niệm xưa.' },
      { ma: 'cam', ten: 'Trên cằm', diem: 0, tuKhoa: 'hậu vận tùy hình dạng nốt ruồi', luan: 'Nốt ruồi trên cằm theo quan niệm xưa liên quan đến hậu vận: nốt tròn đều, đen huyền thường được luận là về sau ổn định; nốt méo, mờ thì nhắc nên tích lũy sớm cho tuổi già. Chỉ là quan niệm tham khảo.' },
      { ma: 'tai', ten: 'Trong tai hoặc trên tai', diem: 1, tuKhoa: 'thông minh, phúc hậu theo quan niệm xưa', luan: 'Nốt ruồi trong tai, rõ và đẹp, thường được quan niệm xưa luận là người thông minh, phúc hậu. Đây là vị trí khuất, được coi là nốt ruồi ẩn tàng — quan niệm xưa cho rằng nốt ruồi ẩn thường tốt hơn nốt ruồi lộ.' },
      { ma: 'khong-co', ten: 'Không có nốt ruồi nổi bật', diem: 0, tuKhoa: 'khuôn mặt sạch, không điểm nhấn', luan: 'Không có nốt ruồi nổi bật là điều bình thường và không nói lên điều gì cố định. Quan niệm xưa cũng thừa nhận nốt ruồi chỉ là một nét phụ, phải xét cùng toàn bộ khuôn mặt mới có ý nghĩa.' },
    ],
  },
  {
    ma: 'tuong-phu-nu', ten: 'Tướng phụ nữ (chỉ dành cho nữ)', nhom: 'Khuôn mặt & tam đình', dinh: null,
    viTri: 'Phần này chỉ dành cho người nữ, theo quan niệm tướng học xưa về tướng phụ nữ: mũi được coi là ứng với người chồng (phu tinh), miệng và môi ứng với con cái, mắt ứng với tinh thần. Nhìn tổng thể khuôn mặt: đầy đặn phúc hậu, hiền hòa, sắc sảo hay gầy lộ xương. Đây là quan niệm truyền thống để tham khảo, không phải thước đo giá trị của một người phụ nữ.',
    luaChon: [
      { ma: 'phuc-hau', ten: 'Khuôn mặt đầy đặn, phúc hậu, ngũ quan cân đối', diem: 2, tuKhoa: 'vượng phu ích tử theo quan niệm xưa', luan: 'Theo quan niệm tướng học xưa, phụ nữ có khuôn mặt đầy đặn phúc hậu, mũi ngay ngắn đầy đặn, miệng vừa phải, lưỡng quyền bằng phẳng không quá cao, da mặt hồng nhuận thường được gọi là tướng vượng phu ích tử: gia đình êm ấm, công việc của chồng dễ hanh thông nhờ sự hậu thuẫn trong nhà. Sách xưa coi đây là cát tướng của phụ nữ. Hãy hiểu theo nghĩa tham khảo văn hóa: hạnh phúc gia đình thật vẫn do hai người cùng vun đắp.' },
      { ma: 'on-nhu', ten: 'Nét mặt hiền hòa, ánh mắt ôn nhu', diem: 1, tuKhoa: 'dịu dàng, được lòng người', luan: 'Nét mặt hiền hòa, ánh mắt ôn nhu thường được quan niệm xưa gắn với người phụ nữ dịu dàng, biết giữ hòa khí trong gia đình và được lòng người xung quanh. Sách tướng học coi thần thái ôn hòa là điểm quý ở nữ giới, giúp đời sống gia đình ít sóng gió.' },
      { ma: 'sac-sao', ten: 'Nét mặt sắc sảo, cá tính mạnh', diem: 0, tuKhoa: 'bản lĩnh, tự lập', luan: 'Nét mặt sắc sảo, cá tính mạnh ở phụ nữ ngày nay thường gắn với người bản lĩnh, tự lập, giỏi việc ngoài xã hội. Quan niệm xưa khắt khe hơn với nét này, nhưng đó là quan niệm của thời xưa; trong đời sống hiện đại, cá tính mạnh là lợi thế khi biết cân bằng với sự mềm mỏng trong gia đình.' },
      { ma: 'gay-xuong', ten: 'Mặt gầy, xương lộ rõ, sắc mặt kém tươi', diem: -1, tuKhoa: 'nên bồi bổ sức khỏe, giữ tinh thần', luan: 'Khuôn mặt gầy, xương lộ rõ, sắc mặt kém tươi thường được quan niệm xưa nhắc là nên bồi bổ sức khỏe và giữ tinh thần thoải mái. Về mặt thực tế, đây thường là dấu hiệu mệt mỏi, thiếu ngủ hoặc ăn uống chưa đủ chất — chăm sóc sức khỏe thật quan trọng hơn bất kỳ luận đoán nào.' },
    ],
  },
];

// Thap nhi cung tren khuon mat (kien thuc pho thong trong tuong hoc, tu soan lai
// theo sach "Nhan Tuong Hoc" cua Hy Truong). Moi cung ung voi mot khu vuc tren
// mat va mot linh vuc doi song theo quan niem xua — chi de tham khao.
export const THAP_NHI_CUNG = [
  { ten: 'Cung Mạng', viTri: 'Ấn đường — điểm giữa hai đầu lông mày', yNghia: 'Ứng với khát vọng và học vấn. Ấn đường sáng sủa, rộng rãi thường được coi là nét thuận cho học hành và công danh.' },
  { ten: 'Cung Quan Lộc', viTri: 'Chính Trung — điểm giữa trán', yNghia: 'Ứng với địa vị và nghề nghiệp. Vùng giữa trán đầy đặn, sáng sủa thường được coi là thuận cho đường công danh.' },
  { ten: 'Cung Tài Bạch', viTri: 'Toàn bộ mũi (đối với nữ, mũi còn được coi là phu tinh)', yNghia: 'Ứng với tiền bạc, của cải. Mũi ngay ngắn, đầy đặn, cánh mũi không hở thường được coi là giữ được của.' },
  { ten: 'Cung Điền Trạch', viTri: 'Khoảng giữa lông mày và mắt (có thuyết coi là cặp mắt)', yNghia: 'Ứng với nhà cửa, ruộng vườn, di sản. Vùng này rộng rãi, sáng sủa thường được coi là dễ có nhà đất hoặc được hưởng di sản.' },
  { ten: 'Cung Huynh Đệ', viTri: 'Cặp lông mày', yNghia: 'Ứng với anh em và bạn bè thân thiết. Mày rõ, đều, không đứt đoạn thường được coi là anh em hòa thuận, có bạn tốt.' },
  { ten: 'Cung Tử Tức', viTri: 'Lệ đường — vùng ngay dưới mắt', yNghia: 'Ứng với con cái. Vùng dưới mắt đầy đặn, tươi sáng thường được coi là thuận cho đường con cái.' },
  { ten: 'Cung Nô Bộc', viTri: 'Địa Các — cằm', yNghia: 'Ứng với người dưới quyền, người giúp việc và sự nâng đỡ từ người xung quanh. Cằm đầy đặn, cân xứng thường được coi là được người hỗ trợ.' },
  { ten: 'Cung Thê Thiếp (Phu Thê)', viTri: 'Gian môn — hai đuôi mắt', yNghia: 'Ứng với vợ chồng, hôn nhân. Đuôi mắt đầy đặn, không hõm thường được coi là hôn nhân êm ấm.' },
  { ten: 'Cung Tật Ách', viTri: 'Sống mũi (Sơn Căn, Niên Thượng, Thọ Thượng)', yNghia: 'Ứng với sức khỏe và tai ách. Sống mũi thẳng, đầy đặn thường được coi là sức khỏe ổn định, ít gặp trắc trở bất ngờ.' },
  { ten: 'Cung Thiên Di', viTri: 'Hai bên phía trên góc trán (dịch mã)', yNghia: 'Ứng với việc đi xa, di chuyển, xuất ngoại. Vùng này đầy đặn, sáng sủa thường được coi là thuận cho việc đi xa làm ăn.' },
  { ten: 'Cung Phúc Đức', viTri: 'Phía trên đuôi lông mày (thiên khố)', yNghia: 'Ứng với phúc phần và may rủi bất định trong tài vận. Vùng này có thịt, sắc tươi thường được coi là phúc đức tốt, gặp may nhiều hơn rủi.' },
  { ten: 'Cung Tướng Mạo', viTri: 'Toàn bộ khuôn mặt', yNghia: 'Tổng hợp tất cả các cung: nét trội nhất trên mặt thuộc cung nào thì chiều hướng đời sống thường nghiêng về lĩnh vực đó.' },
];

export function nhantuongByMa(ma) {
  return NHAN_TUONG.find(d => d.ma === ma) || null;
}

export function nhantuongLuaChon(ma, maLuaChon) {
  const d = nhantuongByMa(ma);
  if (!d) return null;
  return d.luaChon.find(o => o.ma === maLuaChon) || null;
}

// Ma am thanh: khong co lua chon -> doan gioi thieu dac diem (cach nhan biet);
// co lua chon -> doan luan cua lua chon do.
export function tuongAudioId(ma, maLuaChon) {
  return maLuaChon ? `tuong-${ma}-${maLuaChon}` : `tuong-${ma}`;
}

function mucTheoDiem(diemTB) {
  if (diemTB >= 1.2) return 'khá thuận';
  if (diemTB >= 0.4) return 'thuận vừa';
  if (diemTB >= -0.4) return 'trung hòa';
  if (diemTB >= -1.2) return 'cần chú ý vài điểm';
  return 'nhiều điểm cần bù đắp';
}

const TEN_DINH = { thuong: 'Thượng đình (trán — thời trẻ, trí tuệ)', trung: 'Trung đình (mày, mắt, mũi, quyền, tai — thời trung niên, phấn đấu)', ha: 'Hạ đình (miệng, nhân trung, cằm — hậu vận)' };

// Ket luan chi tiet: gop TAT CA dac diem da chon theo tung dinh thanh doan
// ket luan hoan chinh, de hieu (mo dau chung -> tung dinh -> diem manh ->
// diem can luu y -> loi nhac cuoi). Van ban do app tu soan theo mau cau co
// san tu tu khoa cua cac lua chon da chon; khong co ma am thanh rieng.
function ketLuanNhanTuong(cacMuc, theoDinh, diemTB) {
  const doan = [];
  doan.push(`Kết luận chung: dựa trên ${cacMuc.length} đặc điểm bạn đã chọn, khuôn mặt của bạn ở mức ${mucTheoDiem(diemTB)} theo thang tham khảo của app. Dưới đây là luận giải chi tiết theo từng đình để bạn đối chiếu với chính mình.`);
  for (const n of theoDinh) {
    const mucDinh = cacMuc.filter(m => m.dacDiem.dinh === n.dinh);
    const chiTiet = mucDinh.map(m => `${m.dacDiem.ten} — ${m.luaChon.ten.toLowerCase()} (${m.luaChon.tuKhoa})`).join('; ');
    doan.push(`Về ${n.ten} (mức ${n.muc}): ${chiTiet}.`);
    // Luan giai chi tiet tung dac diem trong dinh (nguyen doan luan cua lua chon)
    for (const m of mucDinh) {
      doan.push(`${m.dacDiem.ten} — ${m.luaChon.ten}: ${m.luaChon.luan}`);
    }
  }
  const khac = cacMuc.filter(m => !['thuong', 'trung', 'ha'].includes(m.dacDiem.dinh));
  if (khac.length) {
    doan.push(`Các đặc điểm khác: ${khac.map(m => `${m.dacDiem.ten} — ${m.luaChon.ten.toLowerCase()} (${m.luaChon.tuKhoa})`).join('; ')}.`);
    for (const m of khac) {
      doan.push(`${m.dacDiem.ten} — ${m.luaChon.ten}: ${m.luaChon.luan}`);
    }
  }
  const manh = [...cacMuc].sort((a, b) => b.luaChon.diem - a.luaChon.diem).filter(m => m.luaChon.diem > 0).slice(0, 3);
  if (manh.length) {
    doan.push(`Điểm mạnh nổi bật nhất: ${manh.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. Đây là những nét quan niệm xưa đánh giá thuận.`);
  }
  const yeu = [...cacMuc].sort((a, b) => a.luaChon.diem - b.luaChon.diem).filter(m => m.luaChon.diem < 0).slice(0, 5);
  if (yeu.length) {
    doan.push(`Điểm cần lưu ý và bù đắp: ${yeu.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. Quan niệm xưa cho rằng các đình bù trừ cho nhau được, và nỗ lực cá nhân quyết định phần lớn kết quả — đây không phải điều cố định. Bấm nghe từng đặc điểm ở phần 2 để nghe cách bù đắp cụ thể.`);
  } else {
    doan.push('Không có đặc điểm nào rơi vào nhóm cần bù đắp trong các lựa chọn của bạn — theo quan niệm xưa đây là khuôn mặt khá cân bằng.');
  }
  doan.push('Lời kết: nhân tướng học là quan niệm truyền thống để tham khảo và tự ngẫm. Tướng tùy tâm sinh: nét mặt thay đổi theo tâm trạng, sức khỏe và cách sống lâu ngày; điều quyết định kết quả thật vẫn là cách bạn sống và đối xử với người xung quanh.');
  return doan.join('\n\n');
}

// Luan tong hop theo Tam Dinh / Ngu Quan tu cac lua chon cua nguoi dung:
// chon = { <ma dac diem>: <ma lua chon> }. Van ban tong hop do app tu soan theo
// mau cau co san; khong phai van ban tinh nen khong co ma am thanh rieng.
export function luanTongHopNhanTuong(chon) {
  const cacMuc = [];
  for (const d of NHAN_TUONG) {
    const o = chon && chon[d.ma] ? nhantuongLuaChon(d.ma, chon[d.ma]) : null;
    if (o) cacMuc.push({ dacDiem: d, luaChon: o });
  }
  if (cacMuc.length === 0) {
    const tongHopRong = 'Bạn chưa chọn đặc điểm nào. Hãy nhìn khuôn mặt của mình trong gương (hoặc ảnh mặt trong app) rồi chọn mô tả gần đúng nhất cho từng bộ phận: khuôn mặt, tam đình, trán, mày, mắt, mũi, gò má, miệng, nhân trung, tai, cằm và nốt ruồi. Bạn cũng có thể bấm nút tự nhận diện để app đo tỉ lệ tam đình và gợi ý đặc điểm ngũ quan từ ảnh, rồi kiểm tra và sửa lại trước khi luận — tai, nốt ruồi và thần thái mắt vẫn do chính bạn nhìn và chọn.';
    return {
      soChon: 0, tongSo: NHAN_TUONG.length, cacMuc, diemTB: 0, muc: 'chưa chọn',
      theoDinh: [], tongHop: tongHopRong, ketLuan: tongHopRong,
    };
  }
  const diemTB = cacMuc.reduce((s, m) => s + m.luaChon.diem, 0) / cacMuc.length;
  const theoDinh = ['thuong', 'trung', 'ha'].map(dinh => {
    const mucDinh = cacMuc.filter(m => m.dacDiem.dinh === dinh);
    if (mucDinh.length === 0) return null;
    const tb = mucDinh.reduce((s, m) => s + m.luaChon.diem, 0) / mucDinh.length;
    return { dinh, ten: TEN_DINH[dinh], soChon: mucDinh.length, diemTB: tb, muc: mucTheoDiem(tb) };
  }).filter(Boolean);
  const manh = [...cacMuc].sort((a, b) => b.luaChon.diem - a.luaChon.diem).slice(0, 3);
  const yeu = [...cacMuc].sort((a, b) => a.luaChon.diem - b.luaChon.diem).filter(m => m.luaChon.diem < 0).slice(0, 3);
  const tamDinhChon = cacMuc.find(m => m.dacDiem.ma === 'tam-dinh');
  let tongHop = `Bạn đã chọn ${cacMuc.length}/${NHAN_TUONG.length} đặc điểm. Xét chung theo thang tham khảo của app, khuôn mặt của bạn ở mức ${mucTheoDiem(diemTB)}. `;
  if (tamDinhChon) {
    tongHop += `Về tam đình: ${tamDinhChon.luaChon.ten.toLowerCase()} — ${tamDinhChon.luaChon.tuKhoa}. `;
  }
  if (theoDinh.length) {
    const dinhManh = [...theoDinh].sort((a, b) => b.diemTB - a.diemTB)[0];
    const dinhYeu = [...theoDinh].sort((a, b) => a.diemTB - b.diemTB)[0];
    tongHop += `Xét theo từng đình, ${dinhManh.ten} đang thuận nhất`;
    tongHop += dinhYeu.dinh !== dinhManh.dinh ? `, còn ${dinhYeu.ten} cần chú ý hơn. ` : '. ';
    tongHop += 'Quan niệm xưa cho rằng các đình bù trừ cho nhau được: trung đình tốt có thể bù thượng đình, và nỗ lực cá nhân ở tuổi trung niên quyết định phần lớn hậu vận ở hạ đình. ';
  }
  tongHop += `Điểm nổi bật nhất nằm ở: ${manh.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. `;
  if (yeu.length) {
    tongHop += `Điểm nên bù đắp: ${yeu.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')} — đây là những chỗ quan niệm xưa nhắc nên chú ý hơn, không phải điều cố định. `;
  }
  tongHop += 'Nhớ rằng nhân tướng học là quan niệm truyền thống để tham khảo và tự ngẫm. Tướng tùy tâm sinh: nét mặt thay đổi theo tâm trạng, sức khỏe và cách sống lâu ngày; điều quyết định kết quả thật vẫn là cách bạn sống và đối xử với người xung quanh.';
  return { soChon: cacMuc.length, tongSo: NHAN_TUONG.length, cacMuc, diemTB, muc: mucTheoDiem(diemTB), theoDinh, tongHop, ketLuan: ketLuanNhanTuong(cacMuc, theoDinh, diemTB) };
}
