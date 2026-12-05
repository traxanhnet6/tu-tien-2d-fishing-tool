// Du lieu xem chi tay - loi luan TU SOAN bang tieng Viet doi thuong.
// Nguon tham khao (chi lay kien thuc pho thong ve ten duong/go va cach nhan biet,
// KHONG chep nguyen van cau chu cua sach):
//  - "Cach Xem Chi Tay P1" (Dang Hoang Hai) - books/CACH-XEM-CHI-TAY-P1.pdf
//  - "Ban Tay Ma So Cuoc Doi" (bien dich Hien Chi Mai, NXB Van Hoa - Thong Tin)
//    - books/BAN-TAY-MA-SO-CUOC-DOI-HIEN-CHI-MAI.pdf
//  - "Ban Tay Voi Suc Khoe Con Nguoi" (Trang Chan Tay)
//    - books/BAN-TAY-VOI-SUC-KHOE-CON-NGUOI-TRANG-CHAN-TAY.pdf
//  - "Mat Ma Ban Tay Giai Ma Cuoc Doi" (Thieu Vi Hoa)
//    - books/MAT-MA-BAN-TAY-GIAI-MA-CUOC-DOI-THIEU-VI-HOA.pdf
//  - "Co Gi Bi Mat Trong Ban Tay" (Jeanne Dujarric, dich Ngu Van Bang)
//    - books/CO-GI-BI-MAT-TRONG-BAN-TAY-JEANNE-DUJARRIC.pdf
//  - "Palmistry for All" (Cheiro, sach co pham vi cong cong) - books/PALMISTRY-FOR-ALL-CHEIRO.txt
//  - "Indian Palmistry" (Dale, Project Gutenberg) - books/INDIAN-PALMISTRY-DALE.html
// Ma am thanh: dac diem = chitay-<ma>, tung lua chon = chitay-<ma>-<ma lua chon>.
// diem: -2..+2 dung cho doan tong hop (chi la thang tham khao cua app, khong phai so menh).

export const CHI_TAY_NHOM = ['Đường chính', 'Đường phụ', 'Gò bàn tay', 'Hình dạng bàn tay'];

export const CHI_TAY = [
  // ---------- Duong chinh ----------
  {
    ma: 'sinh-dao', ten: 'Đường sinh đạo (đường đời sống)', nhom: 'Đường chính',
    viTri: 'Đường cong ôm quanh gò thịt ở gốc ngón cái, bắt đầu từ khoảng giữa ngón cái và ngón trỏ, vòng xuống cổ tay. Đây là đường dễ thấy nhất trong lòng bàn tay.',
    luaChon: [
      { ma: 'dai-ro', ten: 'Dài, rõ và cong đều', diem: 2, tuKhoa: 'sức sống dồi dào, bền bỉ', luan: 'Theo quan niệm xem chỉ tay, đường sinh đạo dài, rõ và cong đều thường gắn với người có sức sống tốt, làm việc bền bỉ và hồi phục nhanh sau mệt mỏi. Cần nhớ: đường này dài hay ngắn không quyết định tuổi thọ — nó chỉ được dùng để nói về sức sống và nhịp sinh hoạt, muốn biết sức khỏe thật vẫn phải khám bác sĩ.' },
      { ma: 'ngan', ten: 'Ngắn (kết thúc sớm ở giữa lòng bàn tay)', diem: 0, tuKhoa: 'sống nhanh, dễ mệt', luan: 'Đường sinh đạo ngắn thường được hiểu là người sống nhanh, nhiều việc dồn dập, dễ mệt nếu không nghỉ ngơi điều độ. Đây không phải dấu hiệu đoản thọ như nhiều người lầm tưởng; nó chỉ nhắc bạn nên giữ nhịp sống cân bằng, ngủ đủ và đừng ôm việc quá sức.' },
      { ma: 'mo-nhat', ten: 'Mờ, nhạt, khó thấy', diem: -1, tuKhoa: 'sức lực lên xuống, cần bồi bổ', luan: 'Đường mờ nhạt thường được luận là sức lực lên xuống theo thời kỳ, có lúc hăng hái có lúc uể oải. Lời khuyên thực tế là ăn uống điều độ, vận động đều và kiểm tra sức khỏe định kỳ thay vì lo lắng vì một đường chỉ tay.' },
      { ma: 'dut-doan', ten: 'Đứt đoạn hoặc có chỗ gãy', diem: -1, tuKhoa: 'đời sống có bước ngoặt lớn', luan: 'Chỗ đứt trên đường sinh đạo thường được hiểu là một bước ngoặt lớn trong đời sống: đổi việc, chuyển nhà, thay đổi thói quen. Nếu đoạn sau chỗ đứt lại rõ và liền, quan niệm xưa cho rằng sau biến động mọi việc sẽ ổn định dần. Hãy xem đây như lời nhắc chuẩn bị kỹ khi đời sống sắp thay đổi.' },
      { ma: 're-nhanh', ten: 'Rẽ nhánh ở cuối đường', diem: 1, tuKhoa: 'về sau nhiều hướng đi', luan: 'Cuối đường sinh đạo rẽ nhánh thường được luận là càng về sau càng có nhiều hướng đi: có thể là đi xa, đổi môi trường sống hoặc chia sức cho nhiều việc. Người có nét này hợp chuẩn bị sẵn phương án dự phòng thay vì chỉ đi một đường duy nhất.' },
      { ma: 'hai-duong', ten: 'Có đường phụ chạy song song kèm theo (đường kép)', diem: 2, tuKhoa: 'sức đề kháng tốt, có người đỡ đần', luan: 'Đường sinh đạo có thêm một đường phụ chạy song song bên trong thường được quan niệm xưa gọi là đường kép, gắn với người có sức đề kháng tốt, ít khi ốm vặt kéo dài và hay có người đỡ đần lúc khó khăn. Sách xem tay cổ điển coi đây là nét thuận cho sức khỏe và sự nâng đỡ trong đời sống. Vẫn chỉ là tham khảo: sức khỏe thật cần theo dõi bằng khám định kỳ.' },
    ],
  },
  {
    ma: 'tri-dao', ten: 'Đường trí đạo (đường trí tuệ)', nhom: 'Đường chính',
    viTri: 'Đường chạy ngang giữa lòng bàn tay, bắt đầu gần chỗ đường sinh đạo khởi đầu (giữa ngón cái và ngón trỏ) rồi đi về phía ngón út. Đường này nói về cách suy nghĩ.',
    luaChon: [
      { ma: 'dai-thang', ten: 'Dài và khá thẳng', diem: 2, tuKhoa: 'suy nghĩ logic, thực tế', luan: 'Đường trí đạo dài và thẳng thường gắn với lối suy nghĩ logic, thực tế, thích mọi việc rõ ràng có đầu có cuối. Người như vậy hợp các việc cần tính toán, phân tích, làm kỹ thuật hoặc quản lý. Điểm cần giữ là đừng quá cứng nhắc khi việc cần linh hoạt.' },
      { ma: 'cong-xuong', ten: 'Cong xuống phía gò Nguyệt (phía cổ tay bên ngón út)', diem: 1, tuKhoa: 'giàu tưởng tượng, sáng tạo', luan: 'Đường trí đạo cong xuống phía dưới lòng bàn tay thường được luận là người giàu tưởng tượng, nhạy cảm, hợp việc sáng tạo, nghệ thuật, viết lách. Ngược lại, cần chú ý đừng để cảm xúc và mơ mộng lấn át quyết định thực tế.' },
      { ma: 'ngan', ten: 'Ngắn', diem: 0, tuKhoa: 'nghĩ nhanh, quyết nhanh', luan: 'Đường trí đạo ngắn thường được hiểu là người nghĩ nhanh, quyết nhanh, không thích vòng vo. Ưu điểm là xử lý việc gọn; nhược điểm là dễ quyết vội khi chưa đủ thông tin. Việc lớn nên dành thêm một nhịp suy nghĩ trước khi chốt.' },
      { ma: 'dut-doan', ten: 'Đứt đoạn hoặc mờ ở giữa', diem: -1, tuKhoa: 'tập trung thất thường', luan: 'Đường trí đạo đứt đoạn thường được luận là khả năng tập trung lên xuống, dễ bị phân tán khi nhiều việc cùng lúc. Cách bù thực tế là chia việc thành từng phần nhỏ, làm xong phần này mới sang phần khác, tránh ôm đồm.' },
      { ma: 're-nhanh', ten: 'Cuối đường rẽ nhánh (chữ Y)', diem: 1, tuKhoa: 'vừa thực tế vừa sáng tạo', luan: 'Cuối đường trí đạo rẽ thành hai nhánh thường được hiểu là người cân bằng được hai mặt: vừa thực tế vừa có óc tưởng tượng. Nét này hợp những việc vừa cần tính toán vừa cần ý tưởng mới, như kinh doanh, thiết kế, truyền thông.' },
    ],
  },
  {
    ma: 'tam-dao', ten: 'Đường tâm đạo (đường tình cảm)', nhom: 'Đường chính',
    viTri: 'Đường chạy ngang ở phần trên lòng bàn tay, ngay dưới các ngón tay, bắt đầu từ phía ngón út đi về phía ngón trỏ. Đường này nói về tình cảm và cách thể hiện cảm xúc.',
    luaChon: [
      { ma: 'dai-ro', ten: 'Dài, rõ, hơi cong lên', diem: 2, tuKhoa: 'tình cảm ấm áp, dễ gần', luan: 'Đường tâm đạo dài và rõ thường gắn với người tình cảm ấm áp, dễ gần, biết quan tâm người khác. Trong quan hệ, người như vậy thường chân thành và giữ được bạn bè lâu dài. Chỉ cần tránh cho đi quá mức mà quên chăm sóc bản thân.' },
      { ma: 'thang-ngan', ten: 'Thẳng và ngắn', diem: 0, tuKhoa: 'kín đáo, lý trí trong tình cảm', luan: 'Đường tâm đạo thẳng và ngắn thường được luận là người kín đáo, lý trí trong chuyện tình cảm, không dễ bộc lộ. Đây không phải nét xấu; chỉ là người khác cần thời gian mới hiểu được lòng bạn. Thỉnh thoảng nói rõ cảm xúc sẽ giúp quan hệ nhẹ nhàng hơn.' },
      { ma: 'dut-doan', ten: 'Đứt đoạn, có chỗ gãy', diem: -1, tuKhoa: 'tình cảm có lúc trắc trở', luan: 'Chỗ đứt trên đường tâm đạo thường được hiểu là tình cảm từng có lúc trắc trở hoặc thay đổi lớn. Quan niệm xưa không coi đây là điềm xấu cố định, mà nhắc rằng sau mỗi lần vấp ngã, cách yêu thương và chọn người đồng hành sẽ chín chắn hơn.' },
      { ma: 're-nhanh', ten: 'Đầu đường rẽ nhánh', diem: 1, tuKhoa: 'tình cảm phong phú, nhiều mối quan hệ', luan: 'Đầu đường tâm đạo rẽ nhánh thường được luận là người có đời sống tình cảm phong phú, nhiều mối quan hệ xã hội. Ưu điểm là dễ kết nối; điểm cần giữ là phân biệt rõ bạn bè, đồng nghiệp và người thật sự thân thiết để tránh rối lòng.' },
      { ma: 'mo-nhat', ten: 'Mờ, nhạt', diem: -1, tuKhoa: 'khó bộc lộ cảm xúc', luan: 'Đường tâm đạo mờ nhạt thường được hiểu là người khó bộc lộ cảm xúc, hay giữ trong lòng. Lâu dần dễ thành mệt mỏi âm thầm. Học cách chia sẻ vừa phải với người tin cậy sẽ giúp nhẹ lòng hơn nhiều so với việc cố chịu một mình.' },
    ],
  },
  {
    ma: 'van-menh', ten: 'Đường vận mệnh (đường sự nghiệp)', nhom: 'Đường chính',
    viTri: 'Đường chạy dọc từ cổ tay lên giữa lòng bàn tay, hướng về ngón giữa. Không phải ai cũng có đường này rõ; có người chỉ thấy một đoạn ngắn.',
    luaChon: [
      { ma: 'dai-ro', ten: 'Dài, rõ, thẳng từ cổ tay lên', diem: 2, tuKhoa: 'sự nghiệp có hướng rõ ràng', luan: 'Đường vận mệnh rõ và thẳng thường gắn với người có hướng đi sự nghiệp rõ ràng, làm việc có mục tiêu và ít đổi hướng. Quan niệm xưa cho rằng người như vậy dễ đi đường dài trong một nghề. Cần tránh quá cứng nhắc khi hoàn cảnh thay đổi.' },
      { ma: 'dut-doan', ten: 'Đứt đoạn, đổi hướng ở giữa', diem: 0, tuKhoa: 'sự nghiệp có lần chuyển hướng', luan: 'Đường vận mệnh đứt đoạn hoặc lệch hướng thường được luận là sự nghiệp có ít nhất một lần chuyển hướng đáng kể: đổi nghề, đổi nơi làm, hoặc rẽ sang hướng mới. Đây thường là dấu hiệu của thay đổi chứ không hẳn là thất bại; chuẩn bị kỹ năng dự phòng sẽ giúp lần chuyển hướng nhẹ nhàng hơn.' },
      { ma: 'ngan', ten: 'Chỉ có một đoạn ngắn', diem: 0, tuKhoa: 'tự thân vận động, ít dựa dẫm', luan: 'Đường vận mệnh ngắn thường được hiểu là người tự thân vận động, sự nghiệp do chính mình gây dựng từng bước, ít dựa vào may mắn hay người nâng đỡ. Thành quả đến chậm nhưng chắc nếu kiên trì.' },
      { ma: 'khong-co', ten: 'Không thấy đường này', diem: 0, tuKhoa: 'đường đời linh hoạt, nhiều lựa chọn', luan: 'Không có đường vận mệnh rõ không phải là xấu. Nhiều người thành công vẫn không có đường này; quan niệm xưa hiểu rằng đường đời của họ linh hoạt, không bị trói vào một hướng cố định. Điều quan trọng là tự đặt mục tiêu rõ ràng cho từng giai đoạn.' },
      { ma: 're-nhanh', ten: 'Rẽ nhánh lên trên', diem: 1, tuKhoa: 'càng về sau càng mở rộng', luan: 'Đường vận mệnh rẽ nhánh ở phần trên thường được luận là càng về sau công việc càng mở rộng: thêm nghề tay trái, thêm trách nhiệm hoặc thêm nguồn thu. Hợp người biết chia sức hợp lý, tránh ôm quá nhiều việc cùng lúc.' },
    ],
  },
  // ---------- Duong phu ----------
  {
    ma: 'hon-nhan', ten: 'Đường hôn nhân', nhom: 'Đường phụ',
    viTri: 'Những vạch ngang ngắn ở cạnh bàn tay phía ngón út, nằm giữa gốc ngón út và đường tâm đạo. Chỉ tính các vạch rõ, không tính nếp nhăn nhỏ.',
    luaChon: [
      { ma: 'mot-duong-ro', ten: 'Một đường rõ, thẳng', diem: 2, tuKhoa: 'tình duyên rõ ràng, ổn định', luan: 'Một đường hôn nhân rõ và thẳng thường được luận là tình duyên rõ ràng, hướng tới sự ổn định lâu dài. Quan niệm xưa coi đây là nét thuận cho hôn nhân, nhưng hạnh phúc thật vẫn do cách hai người đối xử với nhau mỗi ngày quyết định.' },
      { ma: 'nhieu-duong', ten: 'Nhiều đường (2 đường trở lên)', diem: 0, tuKhoa: 'tình duyên nhiều mối, cần rõ ràng', luan: 'Nhiều vạch hôn nhân thường được hiểu là đời sống tình cảm có nhiều mối quan hệ đáng nhớ, hoặc tình cảm sâu đậm với nhiều người ở các giai đoạn khác nhau. Điều quan trọng là rõ ràng, chung thủy trong từng giai đoạn để tránh rối ren không đáng.' },
      { ma: 'mo-ngan', ten: 'Mờ hoặc rất ngắn', diem: -1, tuKhoa: 'duyên đến muộn hoặc kín đáo', luan: 'Đường hôn nhân mờ hoặc ngắn thường được luận là duyên đến muộn, hoặc chuyện tình cảm khá kín đáo, ít phô bày. Đây không phải dấu hiệu xấu; nhiều người kết hôn muộn lại bền chặt vì đã chín chắn. Đừng vì một vạch chỉ tay mà vội vàng trong chuyện trăm năm.' },
      { ma: 'khong-co', ten: 'Không thấy đường này', diem: 0, tuKhoa: 'tình duyên tùy duyên, không cố định', luan: 'Không thấy đường hôn nhân là chuyện rất thường gặp và không nói lên điều gì cố định về hôn nhân. Quan niệm xưa cũng thừa nhận đường này thay đổi theo thời gian. Hãy xem tình duyên bằng cách sống và cách chọn người, không phải bằng một vạch nhỏ trên tay.' },
      { ma: 'uon-xuong', ten: 'Uốn khúc xuống dưới', diem: -1, tuKhoa: 'dễ bi quan trong tình cảm, cần chia sẻ', luan: 'Đường hôn nhân uốn khúc xuống dưới thường được sách xem tay gắn với người giàu tình cảm nhưng dễ bi quan, hay giữ nỗi buồn trong lòng và dễ bị hiểu lầm là lạnh nhạt. Cách bù thực tế là tập nói ra điều mình nghĩ thay vì giữ trong lòng, để người thương hiểu đúng ý mình.' },
    ],
  },
  {
    ma: 'con-cai', ten: 'Đường con cái', nhom: 'Đường phụ',
    viTri: 'Những vạch dọc rất nhỏ ngay phía trên đường hôn nhân, ở cạnh bàn tay dưới gốc ngón út. Đây là đường khó nhìn nhất, nhiều người không có.',
    luaChon: [
      { ma: 'co-vach-ro', ten: 'Có vài vạch dọc rõ', diem: 1, tuKhoa: 'duyên con cái rõ nét', luan: 'Theo quan niệm xưa, số vạch dọc rõ ở vị trí này được dùng để đoán duyên con cái. App chỉ ghi nhận như một nét tham khảo truyền thống; số con thật sự phụ thuộc vào sức khỏe, hoàn cảnh và lựa chọn của mỗi gia đình, không ai nên quyết định việc sinh con dựa trên chỉ tay.' },
      { ma: 'mo-kho-thay', ten: 'Mờ, khó thấy hoặc không có', diem: 0, tuKhoa: 'duyên con cái tùy hoàn cảnh', luan: 'Không thấy đường con cái là điều bình thường ở rất nhiều người, kể cả người đã có con. Quan niệm xưa cũng coi đường này là đường phụ, độ tin cậy thấp. Nếu quan tâm chuyện con cái, hãy dựa vào sức khỏe và điều kiện thực tế của gia đình.' },
    ],
  },
  {
    ma: 'tai-loc', ten: 'Đường tài lộc (đường Thái Dương)', nhom: 'Đường phụ',
    viTri: 'Đường chạy dọc hướng về ngón áp út, thường bắt đầu từ giữa lòng bàn tay hoặc từ đường vận mệnh đi lên. Không phải ai cũng có.',
    luaChon: [
      { ma: 'ro', ten: 'Rõ, chạy lên tới gốc ngón áp út', diem: 2, tuKhoa: 'có duyên với tiền bạc, danh tiếng', luan: 'Đường tài lộc rõ thường được luận là người có duyên với tiền bạc và danh tiếng trong nghề, làm việc dễ được ghi nhận. Quan niệm xưa coi đây là nét thuận cho tài lộc, nhưng tiền bạc bền vẫn nhờ quản lý chi tiêu và tay nghề thật.' },
      { ma: 'ngan-mo', ten: 'Ngắn hoặc mờ', diem: 0, tuKhoa: 'tài lộc tích lũy dần', luan: 'Đường tài lộc ngắn hoặc mờ thường được hiểu là tài lộc đến theo kiểu tích lũy dần, không phất lên nhanh. Kiểu này hợp làm ăn chắc chắn, tiết kiệm đều đặn; càng về sau càng vững.' },
      { ma: 'khong-co', ten: 'Không thấy đường này', diem: 0, tuKhoa: 'tiền bạc do lao động bền bỉ', luan: 'Không có đường tài lộc không có nghĩa là nghèo. Rất nhiều người khá giả vẫn không có đường này; quan niệm xưa hiểu rằng tài lộc của họ đến từ lao động bền bỉ và tích lũy, không phải may mắn bất ngờ.' },
    ],
  },
  {
    ma: 'suc-khoe', ten: 'Đường sức khỏe', nhom: 'Đường phụ',
    viTri: 'Đường chéo chạy từ phía cổ tay bên ngón út lên hướng ngón trỏ hoặc ngón giữa, cắt ngang lòng bàn tay. Nhiều người không có đường này.',
    luaChon: [
      { ma: 'khong-co', ten: 'Không có đường này', diem: 1, tuKhoa: 'ít lo lắng về sức khỏe theo quan niệm xưa', luan: 'Theo quan niệm xưa, không có đường sức khỏe là nét bình thường, thường gắn với người ít phải bận tâm chuyện ốm đau lặt vặt. Dù vậy, đây chỉ là quan niệm truyền thống; khám sức khỏe định kỳ vẫn là cách chắc chắn nhất.' },
      { ma: 'ro-lien', ten: 'Rõ và liền một mạch', diem: 0, tuKhoa: 'chú ý tiêu hóa, sinh hoạt điều độ', luan: 'Đường sức khỏe rõ và liền thường được luận là nên chú ý hệ tiêu hóa và nhịp sinh hoạt: ăn uống điều độ, ngủ đủ giấc. Hãy hiểu đây như lời nhắc chăm sóc bản thân, không phải chẩn đoán bệnh. Có dấu hiệu bất thường thì đi khám bác sĩ.' },
      { ma: 'dut-doan', ten: 'Đứt đoạn, ngoằn ngoèo', diem: -1, tuKhoa: 'sức khỏe lên xuống theo thời kỳ', luan: 'Đường sức khỏe đứt đoạn thường được hiểu là sức khỏe lên xuống theo thời kỳ, dễ mệt khi căng thẳng kéo dài. Lời khuyên thực tế là giữ nhịp sống đều, tập thể dục vừa sức và đừng bỏ qua các đợt kiểm tra sức khỏe định kỳ.' },
    ],
  },
  // ---------- Go ban tay ----------
  {
    ma: 'go-kim-tinh', ten: 'Gò Kim Tinh (dưới ngón cái)', nhom: 'Gò bàn tay',
    viTri: 'Phần thịt nổi ở gốc ngón cái, chính là vùng được đường sinh đạo ôm quanh. Bóp nhẹ thấy mềm và đầy là gò nở.',
    luaChon: [
      { ma: 'day-no', ten: 'Đầy, nở, mềm', diem: 2, tuKhoa: 'ấm áp, giàu tình cảm, sức sống tốt', luan: 'Gò Kim Tinh đầy nở thường gắn với người ấm áp, giàu tình cảm, yêu đời và có sức sống tốt. Quan niệm xưa coi đây là gò của tình yêu và sinh lực. Người có gò này thường dễ được người xung quanh quý mến.' },
      { ma: 'vua', ten: 'Vừa phải, không nổi rõ', diem: 0, tuKhoa: 'tình cảm cân bằng', luan: 'Gò Kim Tinh vừa phải thường được luận là tình cảm cân bằng: biết yêu thương nhưng không quá đà, biết giữ chừng mực. Đây là nét trung hòa, hợp đời sống gia đình ổn định.' },
      { ma: 'lep', ten: 'Lép, phẳng, ít thịt', diem: -1, tuKhoa: 'kín đáo, ít bộc lộ tình cảm', luan: 'Gò Kim Tinh lép thường được hiểu là người kín đáo, ít bộc lộ tình cảm ra ngoài, đôi khi bị hiểu lầm là lạnh lùng. Thực tế chỉ là cách thể hiện khác nhau; chủ động quan tâm bằng hành động nhỏ sẽ giúp người thân hiểu mình hơn.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 1, tuKhoa: 'tình cảm và sức sống được tăng cường', luan: 'Theo sách xem tay, đường dọc chạy trên một gò thường được coi là làm mạnh thêm tính chất của gò đó. Trên gò Kim Tinh, vạch dọc rõ thường gắn với tình cảm nồng ấm và sức sống tốt được tăng cường. Chỉ tính các vạch rõ nằm ngay trên vùng thịt gốc ngón cái, không tính đường sinh đạo ôm quanh gò.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'tình cảm hay bị cản trở, nên kiên nhẫn', luan: 'Đường ngang cắt qua một gò thường được sách xem tay coi là dấu hiệu cản trở tính chất của gò. Trên gò Kim Tinh, vạch ngang thường được luận là chuyện tình cảm hay gặp trở ngại hoặc chậm trễ, cần kiên nhẫn và rõ ràng trong quan hệ. Đây chỉ là quan niệm tham khảo, không phải phán quyết về tình duyên.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 0, tuKhoa: 'dấu hiệu đặc biệt, cần đối chiếu thêm', luan: 'Ngôi sao, chữ thập hay lưới nhỏ trên gò Kim Tinh là dấu hiệu đặc biệt mà sách xem tay cổ điển nhắc tới với nhiều cách luận khác nhau tùy hình dạng và vị trí chính xác. App không nhận diện được các dấu hiệu này từ ảnh; nếu bạn thấy rõ một dấu hiệu lạ trên gò, hãy ghi nhận như một nét cần đối chiếu thêm cùng các đường chính, đừng vội kết luận tốt xấu chỉ từ một dấu hiệu.' },
    ],
  },
  {
    ma: 'go-moc-tinh', ten: 'Gò Mộc Tinh (dưới ngón trỏ)', nhom: 'Gò bàn tay',
    viTri: 'Phần thịt ngay dưới gốc ngón trỏ. Gò này theo quan niệm xưa liên quan đến tham vọng, khả năng lãnh đạo.',
    luaChon: [
      { ma: 'no-ro', ten: 'Nở rõ, nổi cao', diem: 2, tuKhoa: 'có chí tiến thủ, hợp dẫn dắt', luan: 'Gò Mộc Tinh nở rõ thường gắn với người có chí tiến thủ, thích dẫn dắt và có trách nhiệm với tập thể. Quan niệm xưa coi đây là nét thuận cho đường công danh. Cần giữ khiêm tốn để tham vọng không biến thành áp đặt.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'tiến thủ chừng mực', luan: 'Gò Mộc Tinh vừa phải thường được luận là người có mục tiêu rõ ràng nhưng không quá tham vọng, làm việc theo sức mình. Đây là nét cân bằng, ít gây va chạm trong tập thể.' },
      { ma: 'lep', ten: 'Lép, phẳng', diem: -1, tuKhoa: 'thích yên ổn, ít tranh đua', luan: 'Gò Mộc Tinh lép thường được hiểu là người thích yên ổn, ít tranh đua, không ham đứng đầu. Không phải nét xấu; chỉ là hợp những việc ổn định, chuyên môn sâu hơn là chạy đua vị trí.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 2, tuKhoa: 'tham vọng và khả năng dẫn dắt được tăng cường', luan: 'Đường dọc trên gò Mộc Tinh được sách xem tay coi là dấu hiệu làm mạnh tính chất của gò: chí tiến thủ và khả năng dẫn dắt được tăng cường, thuận cho đường công danh khi đi cùng nỗ lực thật. Chỉ tính vạch rõ ngay dưới gốc ngón trỏ, không tính đường tham vọng chạy từ đường sinh đạo lên.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'đường tiến thân hay bị cản, nên bền bỉ', luan: 'Đường ngang cắt qua gò Mộc Tinh thường được sách xem tay luận là đường tiến thân hay gặp cản trở: cơ hội đến chậm hoặc phải qua nhiều lần thử mới thành. Cách bù thực tế là bền bỉ tích lũy tay nghề và quan hệ, tránh nóng vội khi thấy người khác tiến nhanh hơn.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 1, tuKhoa: 'dấu hiệu đặc biệt về công danh, cần đối chiếu', luan: 'Ngôi sao trên gò Mộc Tinh là dấu hiệu được sách xem tay cổ điển nhắc nhiều, thường gắn với cơ hội nổi bật trong công danh; chữ thập hay lưới nhỏ lại được luận khác nhau tùy sách. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem đây là nét tham khảo thêm bên cạnh đường vận mệnh và đường tham vọng, không phải bảo đảm thành công.' },
    ],
  },
  {
    ma: 'go-tho-tinh', ten: 'Gò Thổ Tinh (dưới ngón giữa)', nhom: 'Gò bàn tay',
    viTri: 'Phần thịt ngay dưới gốc ngón giữa. Theo quan niệm xưa, gò này liên quan đến sự nghiêm túc, trách nhiệm và tính cẩn thận.',
    luaChon: [
      { ma: 'no-ro', ten: 'Nở rõ', diem: 1, tuKhoa: 'nghiêm túc, trách nhiệm, cẩn thận', luan: 'Gò Thổ Tinh nở rõ thường gắn với người nghiêm túc, có trách nhiệm, làm việc cẩn thận và đáng tin. Quan niệm xưa cũng nhắc người có nét này dễ lo xa; học cách buông bớt những việc ngoài tầm tay sẽ nhẹ lòng hơn.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'trách nhiệm cân bằng', luan: 'Gò Thổ Tinh vừa phải thường được luận là người biết lo toan vừa đủ: có trách nhiệm nhưng không tự tạo áp lực quá mức. Đây là nét hài hòa cho cả công việc lẫn đời sống.' },
      { ma: 'lep', ten: 'Lép, phẳng', diem: 0, tuKhoa: 'thoải mái, ít lo xa', luan: 'Gò Thổ Tinh lép thường được hiểu là người thoải mái, ít lo xa, sống nhẹ nhàng. Điểm cần bù là tập thói quen lên kế hoạch cho việc quan trọng, tránh để nước đến chân mới nhảy.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 1, tuKhoa: 'trách nhiệm và sự cẩn thận được tăng cường', luan: 'Đường dọc trên gò Thổ Tinh thường được sách xem tay coi là làm mạnh tính nghiêm túc, trách nhiệm và cẩn thận của gò này. Người có nét này thường được tin cậy giao việc quan trọng. Điểm cần giữ là đừng tự tạo áp lực quá mức; trách nhiệm vừa đủ mới bền.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'hay lo nghĩ, việc quan trọng nên chuẩn bị sớm', luan: 'Đường ngang cắt qua gò Thổ Tinh thường được sách xem tay gắn với xu hướng hay lo nghĩ và những việc quan trọng dễ bị chậm trễ nếu chuẩn bị muộn. Cách bù thực tế là lên kế hoạch sớm, chia việc lớn thành từng bước nhỏ và tránh ôm hết trách nhiệm một mình.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 0, tuKhoa: 'dấu hiệu đặc biệt, nên thư giãn và chia sẻ', luan: 'Dấu hiệu lạ như ngôi sao, chữ thập hay lưới nhỏ trên gò Thổ Tinh được sách xem tay cổ điển nhắc với nhiều cách luận, phần nhiều liên quan đến trách nhiệm nặng và xu hướng khép kín. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem như lời nhắc chủ động thư giãn và chia sẻ với người thân, không phải phán quyết về tính cách.' },
    ],
  },
  {
    ma: 'go-thai-duong', ten: 'Gò Thái Dương (dưới ngón áp út)', nhom: 'Gò bàn tay',
    viTri: 'Phần thịt ngay dưới gốc ngón áp út. Theo quan niệm xưa, gò này liên quan đến nghệ thuật, danh tiếng và tài lộc.',
    luaChon: [
      { ma: 'no-ro', ten: 'Nở rõ', diem: 2, tuKhoa: 'có khiếu nghệ thuật, dễ được ghi nhận', luan: 'Gò Thái Dương nở rõ thường gắn với người có khiếu nghệ thuật, thẩm mỹ tốt và dễ được ghi nhận trong nghề. Quan niệm xưa coi đây là nét thuận cho danh tiếng và tài lộc đến từ tài năng.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'thẩm mỹ chừng mực', luan: 'Gò Thái Dương vừa phải thường được luận là người có mắt thẩm mỹ chừng mực, biết thưởng thức cái đẹp nhưng vẫn thực tế trong chi tiêu và công việc.' },
      { ma: 'lep', ten: 'Lép, phẳng', diem: 0, tuKhoa: 'thực tế, ít ham danh tiếng', luan: 'Gò Thái Dương lép thường được hiểu là người thực tế, ít ham danh tiếng, thích làm việc lặng lẽ. Thành quả của họ thường đến từ chất lượng công việc hơn là sự nổi bật.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 2, tuKhoa: 'tài năng và danh tiếng được tăng cường', luan: 'Đường dọc trên gò Thái Dương thường chính là phần cuối của đường tài lộc chạy lên gốc ngón áp út, được sách xem tay coi là dấu hiệu làm mạnh khiếu nghệ thuật, danh tiếng và tài lộc đến từ tài năng. Chỉ tính vạch rõ ngay dưới gốc ngón áp út; đường càng liền và rõ càng được đánh giá thuận theo quan niệm xưa.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'tài năng dễ bị che khuất, cần chủ động thể hiện', luan: 'Đường ngang cắt qua gò Thái Dương thường được sách xem tay luận là tài năng dễ bị che khuất hoặc chậm được ghi nhận. Cách bù thực tế là chủ động giới thiệu sản phẩm và thành quả của mình đúng lúc, đúng chỗ, thay vì chỉ lặng lẽ làm việc rồi chờ người khác tự thấy.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 1, tuKhoa: 'dấu hiệu đặc biệt về danh tiếng, cần đối chiếu', luan: 'Ngôi sao trên gò Thái Dương được sách xem tay cổ điển nhắc như dấu hiệu dễ được chú ý và ghi nhận trong lĩnh vực của mình; các dấu hiệu khác như chữ thập hay lưới nhỏ được luận tùy sách. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem là nét tham khảo thêm bên cạnh đường tài lộc, cơ hội vẫn cần bạn chủ động nắm lấy.' },
    ],
  },
  {
    ma: 'go-thuy-tinh', ten: 'Gò Thủy Tinh (dưới ngón út)', nhom: 'Gò bàn tay',
    viTri: 'Phần thịt ngay dưới gốc ngón út. Theo quan niệm xưa, gò này liên quan đến ăn nói, giao tiếp và buôn bán.',
    luaChon: [
      { ma: 'no-ro', ten: 'Nở rõ', diem: 2, tuKhoa: 'ăn nói khéo, hợp giao tiếp, buôn bán', luan: 'Gò Thủy Tinh nở rõ thường gắn với người ăn nói khéo léo, nhanh nhạy trong giao tiếp, hợp việc buôn bán, đàm phán, truyền thông. Cần giữ lời nói trung thực để tài ăn nói thành lợi thế lâu dài.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'giao tiếp vừa đủ', luan: 'Gò Thủy Tinh vừa phải thường được luận là người giao tiếp vừa đủ: nói khi cần, nghe khi cần, ít gây hiểu lầm. Đây là nét hài hòa trong quan hệ xã hội.' },
      { ma: 'lep', ten: 'Lép, phẳng', diem: -1, tuKhoa: 'ít nói, ngại giao tiếp', luan: 'Gò Thủy Tinh lép thường được hiểu là người ít nói, ngại giao tiếp đông người, thích làm việc một mình hoặc nhóm nhỏ. Không phải nhược điểm cố định; rèn luyện dần kỹ năng trình bày sẽ giúp công việc thuận hơn.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 1, tuKhoa: 'ăn nói và giao tiếp được tăng cường', luan: 'Đường dọc trên gò Thủy Tinh thường được sách xem tay coi là làm mạnh tài ăn nói, sự nhanh nhạy trong giao tiếp và buôn bán của gò này. Người có nét này thường hợp việc đàm phán, bán hàng, truyền thông. Cần giữ lời nói trung thực để tài ăn nói thành lợi thế lâu dài.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'giao tiếp dễ trục trặc, nên nói rõ ràng', luan: 'Đường ngang cắt qua gò Thủy Tinh thường được sách xem tay gắn với giao tiếp dễ trục trặc: hay bị hiểu lầm hoặc nói chưa rõ ý trong việc quan trọng. Cách bù thực tế là tập trình bày ngắn gọn, xác nhận lại ý chính khi bàn việc và tránh hứa miệng những điều chưa chắc chắn.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 0, tuKhoa: 'dấu hiệu đặc biệt về giao tiếp, cần đối chiếu', luan: 'Dấu hiệu lạ trên gò Thủy Tinh như ngôi sao, chữ thập hay lưới nhỏ được sách xem tay cổ điển nhắc với nhiều cách luận liên quan đến ăn nói và quan hệ xã hội. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem như nét tham khảo thêm và đối chiếu với cách giao tiếp thật của bạn thay vì vội kết luận.' },
    ],
  },
  {
    ma: 'go-hoa-tinh-tren', ten: 'Gò Hỏa Tinh trên (dưới gò Mộc Tinh)', nhom: 'Gò bàn tay',
    viTri: 'Vùng thịt ở phía ngón trỏ, ngay dưới gò Mộc Tinh và phía trên gò Kim Tinh, nằm giữa đường sinh đạo và đường trí đạo. Theo quan niệm xưa, gò Hỏa Tinh trên liên quan đến can đảm chủ động, dám xông pha.',
    luaChon: [
      { ma: 'no-ro', ten: 'Đầy, chắc, nở rõ', diem: 1, tuKhoa: 'can đảm, dám xông pha', luan: 'Gò Hỏa Tinh trên đầy chắc thường gắn với người can đảm, dám xông pha, gặp việc khó không dễ lùi. Quan niệm xưa cũng nhắc người có nét này nên học cách kiềm chế nóng giận để sức mạnh dùng đúng chỗ, tránh biến can đảm thành liều lĩnh.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'bình tĩnh, biết tiến lui', luan: 'Gò Hỏa Tinh trên vừa phải thường được luận là người bình tĩnh, biết lúc nào tiến lúc nào lui, ít khi hành động bốc đồng. Đây là nét cân bằng được đánh giá cao trong quan niệm xưa.' },
      { ma: 'lep', ten: 'Lép, mềm', diem: -1, tuKhoa: 'hiền hòa, ngại va chạm', luan: 'Gò Hỏa Tinh trên lép thường được hiểu là người hiền hòa, ngại va chạm, thích giải quyết bằng lời nói nhẹ nhàng. Điểm cần bù là tập nói rõ quan điểm của mình khi cần thiết, tránh nhịn quá lâu thành ấm ức.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 1, tuKhoa: 'can đảm và sức chịu đựng được tăng cường', luan: 'Đường dọc trên gò Hỏa Tinh trên thường được sách xem tay coi là làm mạnh tính can đảm và sức chịu đựng của gò này. Người có nét này thường bền bỉ khi gặp áp lực. Cần giữ chừng mực để sự cứng rắn không thành cố chấp trong tranh luận.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'dễ nóng vội khi bị cản, nên chậm lại một nhịp', luan: 'Đường ngang cắt qua gò Hỏa Tinh trên thường được sách xem tay gắn với xu hướng dễ nóng vội khi bị cản trở, hay phản ứng nhanh hơn suy nghĩ. Cách bù thực tế là chậm lại một nhịp trước khi đáp trả trong lúc căng thẳng, để can đảm đi cùng bình tĩnh.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 0, tuKhoa: 'dấu hiệu đặc biệt, cần đối chiếu thêm', luan: 'Dấu hiệu lạ trên gò Hỏa Tinh trên như ngôi sao, chữ thập hay lưới nhỏ được sách xem tay cổ điển nhắc với nhiều cách luận liên quan đến can đảm và va chạm trong đời sống. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem như nét tham khảo thêm, không phải phán quyết về tính cách hay số phận.' },
    ],
  },
  {
    ma: 'go-hoa-tinh-duoi', ten: 'Gò Hỏa Tinh dưới (trên gò Thái Âm)', nhom: 'Gò bàn tay',
    viTri: 'Vùng thịt ở phía ngón út, ngay phía trên gò Thái Âm (gò Nguyệt) và phía dưới gò Thủy Tinh, ở cạnh lòng bàn tay gần cổ tay. Theo quan niệm xưa, gò Hỏa Tinh dưới liên quan đến sức chịu đựng, khả năng nhẫn nại khi bị dồn ép.',
    luaChon: [
      { ma: 'no-ro', ten: 'Đầy, chắc, nở rõ', diem: 1, tuKhoa: 'chịu đựng tốt, nhẫn nại', luan: 'Gò Hỏa Tinh dưới đầy chắc thường gắn với người chịu đựng tốt, nhẫn nại, bị dồn ép vẫn giữ được bình tĩnh và không dễ bỏ cuộc. Quan niệm xưa coi đây là nét của người bền bỉ trong nghịch cảnh. Cần tránh nhịn quá mức đến mức thiệt thòi cho bản thân.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'chịu áp lực vừa đủ', luan: 'Gò Hỏa Tinh dưới vừa phải thường được luận là người chịu áp lực vừa đủ: biết nhẫn nại khi cần, biết lên tiếng khi quá giới hạn. Đây là nét cân bằng trong quan hệ và công việc.' },
      { ma: 'lep', ten: 'Lép, mềm', diem: -1, tuKhoa: 'nhạy cảm với áp lực, nên chia sẻ sớm', luan: 'Gò Hỏa Tinh dưới lép thường được hiểu là người nhạy cảm với áp lực, dễ mệt khi bị dồn việc hoặc bị thúc ép kéo dài. Cách bù thực tế là chia sẻ sớm khi quá tải, sắp xếp lại nhịp làm việc thay vì cố chịu một mình.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 1, tuKhoa: 'sức nhẫn nại được tăng cường', luan: 'Đường dọc trên gò Hỏa Tinh dưới thường được sách xem tay coi là làm mạnh sức nhẫn nại và khả năng chịu đựng của gò này. Người có nét này thường đi đường dài tốt trong những việc cần bền bỉ. Cần nhớ nhẫn nại khác với cam chịu; việc quá giới hạn vẫn nên nói rõ.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'sức chịu đựng dễ bị bào mòn theo thời kỳ', luan: 'Đường ngang cắt qua gò Hỏa Tinh dưới thường được sách xem tay gắn với những thời kỳ sức chịu đựng bị bào mòn: dễ mệt, dễ cáu khi áp lực kéo dài. Lời khuyên thực tế là nghỉ ngơi đúng lúc, vận động đều và đừng để căng thẳng tích tụ quá lâu.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 0, tuKhoa: 'dấu hiệu đặc biệt, cần đối chiếu thêm', luan: 'Dấu hiệu lạ trên gò Hỏa Tinh dưới như ngôi sao, chữ thập hay lưới nhỏ được sách xem tay cổ điển nhắc với nhiều cách luận liên quan đến sức chịu đựng và những giai đoạn khó khăn. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem như nét tham khảo thêm bên cạnh các đường chính.' },
    ],
  },
  {
    ma: 'go-nguyet', ten: 'Gò Thái Âm (gò Nguyệt, phía cổ tay bên ngón út)', nhom: 'Gò bàn tay',
    viTri: 'Phần thịt ở phía dưới lòng bàn tay bên ngón út, gần cổ tay. Sách xem tay gọi vùng này là gò Thái Âm, cũng gọi là gò Nguyệt. Theo quan niệm xưa, gò này liên quan đến tưởng tượng, trực giác và duyên đi xa.',
    luaChon: [
      { ma: 'no-ro', ten: 'Nở rõ', diem: 1, tuKhoa: 'giàu tưởng tượng, trực giác tốt, hay đi xa', luan: 'Gò Nguyệt nở rõ thường gắn với người giàu tưởng tượng, trực giác tốt, hay có duyên đi xa hoặc làm việc với người nơi khác. Quan niệm xưa coi đây là nét của người mộng mơ; cần cân bằng với thực tế để ý tưởng thành việc thật.' },
      { ma: 'vua', ten: 'Vừa phải', diem: 0, tuKhoa: 'trực giác cân bằng', luan: 'Gò Nguyệt vừa phải thường được luận là người có trực giác vừa đủ: biết lắng nghe linh cảm nhưng vẫn kiểm chứng bằng lý trí. Đây là nét hài hòa, ít khi quyết định sai vì cảm tính.' },
      { ma: 'lep', ten: 'Lép, phẳng', diem: 0, tuKhoa: 'thực tế, ít mơ mộng', luan: 'Gò Nguyệt lép thường được hiểu là người thực tế, ít mơ mộng, tin vào điều mắt thấy tay làm. Ưu điểm là chắc chắn; nhược điểm là đôi khi bỏ qua linh cảm đúng. Thỉnh thoảng lắng nghe cảm giác đầu tiên cũng có ích.' },
      { ma: 'co-vach-doc', ten: 'Có đường/vạch dọc rõ trên gò', diem: 1, tuKhoa: 'trực giác và duyên đi xa được tăng cường', luan: 'Đường dọc trên gò Thái Âm thường được sách xem tay coi là làm mạnh trực giác, óc tưởng tượng và duyên đi xa của gò này. Người có nét này thường hay có cơ hội đi xa hoặc làm việc với người nơi khác. Cần cân bằng linh cảm với kiểm chứng thực tế trước quyết định lớn.' },
      { ma: 'co-vach-ngang', ten: 'Có đường/vạch ngang cắt qua gò', diem: -1, tuKhoa: 'dễ mơ mộng quá đà, nên kiểm chứng thực tế', luan: 'Đường ngang cắt qua gò Thái Âm thường được sách xem tay gắn với xu hướng mơ mộng quá đà hoặc hay thay đổi ý định theo cảm xúc. Cách bù thực tế là ghi lại kế hoạch cụ thể và kiểm chứng bằng việc thật, để trí tưởng tượng thành lợi thế thay vì làm phân tán.' },
      { ma: 'co-dau-hieu-la', ten: 'Có dấu hiệu lạ trên gò (ngôi sao, chữ thập, lưới...)', diem: 0, tuKhoa: 'dấu hiệu đặc biệt, cần đối chiếu thêm', luan: 'Dấu hiệu lạ trên gò Thái Âm như ngôi sao, chữ thập hay lưới nhỏ được sách xem tay cổ điển nhắc với nhiều cách luận liên quan đến trực giác, mộng mơ và duyên đi xa. App không nhận diện được các dấu hiệu này từ ảnh; nếu thấy rõ, hãy xem như nét tham khảo thêm bên cạnh đường trực giác và đường du lịch.' },
    ],
  },
  // ---------- Hinh dang ban tay ----------
  {
    ma: 'hinh-ban-tay', ten: 'Hình dạng bàn tay', nhom: 'Hình dạng bàn tay',
    viTri: 'Xòe bàn tay, nhìn tổng thể: lòng bàn tay vuông hay dài, ngón tay dài hay ngắn so với lòng bàn tay. Theo quan niệm xưa, hình tay chia theo ngũ hành: Kim, Mộc, Thủy, Hỏa, Thổ.',
    luaChon: [
      { ma: 'vuong', ten: 'Vuông vức, ngón vừa (tay Kim)', diem: 1, tuKhoa: 'thực tế, kỷ luật, đáng tin', luan: 'Bàn tay vuông vức, ngón vừa phải được xếp vào tay Kim theo quan niệm xưa: người thực tế, có kỷ luật, làm việc đáng tin và giữ nguyên tắc. Hợp các nghề cần sự chính xác và bền bỉ. Cần tránh quá cứng nhắc trong quan hệ.' },
      { ma: 'dai-gay', ten: 'Dài, gầy, ngón dài (tay Mộc)', diem: 1, tuKhoa: 'ham học, linh hoạt, nhiều ý tưởng', luan: 'Bàn tay dài, ngón dài được xếp vào tay Mộc: người ham học, linh hoạt, nhiều ý tưởng và thích khám phá. Quan niệm xưa cho rằng tay Mộc hợp việc nghiên cứu, sáng tạo. Điểm cần giữ là kiên trì đi hết một việc thay vì đổi hướng liên tục.' },
      { ma: 'tron-day', ten: 'Tròn đầy, mềm mại (tay Thủy)', diem: 1, tuKhoa: 'nhạy cảm, dễ gần, giàu cảm xúc', luan: 'Bàn tay tròn đầy, mềm mại được xếp vào tay Thủy: người nhạy cảm, dễ gần, giàu cảm xúc và trực giác tốt. Hợp việc liên quan đến con người, chăm sóc, nghệ thuật. Cần chú ý đừng để cảm xúc chi phối quyết định tiền bạc.' },
      { ma: 'thon-nhon', ten: 'Thon, đầu ngón hơi nhọn (tay Hỏa)', diem: 1, tuKhoa: 'nhiệt tình, hành động nhanh', luan: 'Bàn tay thon, đầu ngón hơi nhọn được xếp vào tay Hỏa: người nhiệt tình, hành động nhanh, thích thử thách và không ngại va chạm. Quan niệm xưa nhắc tay Hỏa nên học cách chậm lại một nhịp trước quyết định lớn.' },
      { ma: 'day-chac', ten: 'Dày, chắc, ngón ngắn (tay Thổ)', diem: 1, tuKhoa: 'chăm chỉ, bền bỉ, giữ của', luan: 'Bàn tay dày chắc, ngón ngắn được xếp vào tay Thổ: người chăm chỉ, bền bỉ, thực tế và biết giữ của. Quan niệm xưa coi tay Thổ là nét của người làm ăn chắc chắn, càng về sau càng vững. Cần tránh quá dè dặt khi cơ hội tốt đến.' },
    ],
  },
  {
    ma: 'ngon-tay', ten: 'Ngón tay (độ dài và ngón cái)', nhom: 'Hình dạng bàn tay',
    viTri: 'So độ dài ngón tay với lòng bàn tay, và nhìn ngón cái: ngón cái to chắc hay mềm dẻo, có cong ngược ra sau không. Theo quan niệm xưa, ngón cái nói về ý chí.',
    luaChon: [
      { ma: 'dai-thon', ten: 'Ngón dài, thon', diem: 1, tuKhoa: 'tỉ mỉ, chú ý chi tiết', luan: 'Ngón tay dài và thon thường gắn với người tỉ mỉ, chú ý chi tiết, thích làm việc tinh tế. Quan niệm xưa cho rằng nét này hợp việc cần sự khéo léo và kiên nhẫn. Nhược điểm là dễ sa vào tiểu tiết mà quên việc lớn.' },
      { ma: 'ngan', ten: 'Ngón ngắn', diem: 0, tuKhoa: 'nhanh nhẹn, quyết đoán', luan: 'Ngón tay ngắn thường được luận là người nhanh nhẹn, quyết đoán, thích làm hơn là bàn. Ưu điểm là xử lý việc gọn gàng; nhược điểm là dễ nóng vội. Việc quan trọng nên dành thêm thời gian kiểm tra lại.' },
      { ma: 'ngon-cai-manh', ten: 'Ngón cái to, chắc, thẳng', diem: 2, tuKhoa: 'ý chí mạnh, tự chủ', luan: 'Ngón cái to và chắc thường gắn với ý chí mạnh, tính tự chủ cao, đã quyết là làm tới cùng. Quan niệm xưa coi ngón cái là ngón của ý chí. Cần tránh biến ý chí mạnh thành cố chấp khi hoàn cảnh đã đổi.' },
      { ma: 'ngon-cai-mem', ten: 'Ngón cái mềm, cong ngược ra sau được', diem: 0, tuKhoa: 'linh hoạt, dễ thích nghi', luan: 'Ngón cái mềm, cong ngược ra sau thường được luận là người linh hoạt, dễ thích nghi, khéo xoay xở trong hoàn cảnh mới. Điểm cần bù là giữ vững mục tiêu dài hạn, tránh đổi hướng theo cảm hứng nhất thời.' },
    ],
  },
  {
    ma: 'mong-tay', ten: 'Móng tay', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn móng tay: hình dạng (dài, ngắn, vuông, tròn), màu sắc và độ chắc. Theo quan niệm xưa, móng tay liên quan đến sức khỏe và tính khí — nhưng đây chỉ là quan niệm, không thay thế khám bệnh.',
    luaChon: [
      { ma: 'hong-khoe', ten: 'Hồng hào, chắc khỏe', diem: 1, tuKhoa: 'sinh hoạt điều độ theo quan niệm xưa', luan: 'Móng tay hồng hào, chắc khỏe thường được quan niệm xưa gắn với người sinh hoạt điều độ. Đây chỉ là nét tham khảo truyền thống; màu móng thay đổi bất thường kéo dài thì nên đi khám thay vì đoán qua chỉ tay.' },
      { ma: 'dai', ten: 'Dài, hơi cong', diem: 0, tuKhoa: 'nhạy cảm, thích yên tĩnh', luan: 'Móng tay dài thường được luận là người nhạy cảm, thích yên tĩnh, không hợp môi trường quá ồn ào căng thẳng. Hợp những việc cần sự tập trung và tinh tế.' },
      { ma: 'ngan-vuong', ten: 'Ngắn, vuông', diem: 0, tuKhoa: 'thực tế, thẳng thắn', luan: 'Móng tay ngắn và vuông thường gắn với người thực tế, thẳng thắn, làm việc dứt khoát. Quan niệm xưa cũng nhắc nét này đôi khi nóng tính; giữ bình tĩnh khi tranh luận sẽ có lợi hơn.' },
      { ma: 'mong-de-gay', ten: 'Mỏng, dễ gãy, hay xước', diem: -1, tuKhoa: 'nên chú ý dinh dưỡng, nghỉ ngơi', luan: 'Móng tay mỏng, dễ gãy thường được quan niệm xưa nhắc là nên chú ý dinh dưỡng và nghỉ ngơi. Về mặt thực tế, móng dễ gãy có nhiều nguyên nhân; nếu kèm mệt mỏi kéo dài, hãy đi khám để biết rõ thay vì tự đoán.' },
    ],
  },
  {
    ma: 'duong-suc-khoe', ten: 'Đường sức khỏe (đường Thủy Tinh)', nhom: 'Đường phụ',
    viTri: 'Đường chạy dọc từ gò dưới ngón út (gò Thủy Tinh) xuống phía cổ tay, gần như song song với đường vận mệnh. Nhiều người không có đường này hoặc chỉ có mờ. Theo sách y học bàn tay, đường này liên quan đến tiêu hóa và sức khỏe nói chung — chỉ để tham khảo dân gian, không thay thế khám bệnh.',
    luaChon: [
      { ma: 'khong-co', ten: 'Không có hoặc rất mờ', diem: 1, tuKhoa: 'thường gặp ở người khỏe, tiêu hóa ổn', luan: 'Theo sách y học bàn tay, phần lớn người khỏe mạnh không có đường sức khỏe rõ, hoặc chỉ có rất mờ. Không thấy đường này thường được hiểu là hệ tiêu hóa và thể trạng ổn định, ít khi bị nhắc tới trong các dấu hiệu cần lưu ý. Đây là nét trung tính tốt, không cần lo lắng.' },
      { ma: 'ro-lien-tuc', ten: 'Rõ và liền một mạch', diem: 0, tuKhoa: 'nên giữ ăn uống điều độ', luan: 'Đường sức khỏe rõ và liền mạch thường được sách y học bàn tay nhắc là nên giữ ăn uống điều độ, tránh ăn uống thất thường kéo dài. Hãy hiểu đây là lời nhắc sinh hoạt: ăn đúng bữa, hạn chế rượu bia và thức khuya sẽ tốt cho tiêu hóa hơn bất kỳ đường chỉ tay nào.' },
      { ma: 'dut-doan', ten: 'Đứt đoạn, có chỗ gãy', diem: -1, tuKhoa: 'tiêu hóa dễ thất thường theo thời kỳ', luan: 'Đường sức khỏe đứt đoạn thường được quan niệm y học bàn tay gắn với những thời kỳ tiêu hóa thất thường, ăn uống khó tiêu hoặc mệt mỏi do sinh hoạt đảo lộn. Cách xử lý thực tế là ổn định lại giờ ăn, giờ ngủ và đi khám nếu triệu chứng kéo dài, thay vì tự đoán bệnh qua đường chỉ tay.' },
      { ma: 'day-xich', ten: 'Dạng dây xích (nhiều vòng nhỏ nối nhau)', diem: -1, tuKhoa: 'thể chất mẫn cảm, dễ mệt theo thời tiết', luan: 'Đường dạng dây xích thường được sách xem tay gắn với thể chất mẫn cảm: dễ mệt theo thời tiết, dễ dị ứng hoặc khó chịu trong người khi sinh hoạt thay đổi. Lời khuyên thực tế là giữ ấm, ăn uống thanh đạm và theo dõi sức khỏe định kỳ.' },
    ],
  },
  {
    ma: 'dau-hieu-tren-duong', ten: 'Dấu hiệu đặc biệt trên các đường chính', nhom: 'Đường phụ',
    viTri: 'Nhìn kỹ trên đường sinh đạo, trí đạo và tâm đạo xem có dấu hiệu lạ không: vòng tròn nhỏ như hòn đảo (vân đảo), đoạn như dây xích, dấu chữ thập, hình tứ giác (hình #) hoặc hình ngôi sao. Mỗi dấu hiệu chỉ tính khi thấy rõ trên một đường chính.',
    luaChon: [
      { ma: 'khong-co', ten: 'Không có dấu hiệu lạ, các đường sạch', diem: 1, tuKhoa: 'đời sống ít biến động bất ngờ', luan: 'Các đường chính sạch, không có dấu hiệu lạ thường được quan niệm xưa hiểu là đời sống ít biến động bất ngờ, mọi việc đi theo nhịp ổn định. Đây là nét thuận cho người thích cuộc sống yên ổn, làm ăn chắc chắn.' },
      { ma: 'van-dao', ten: 'Có vân đảo (vòng tròn nhỏ trên đường)', diem: -1, tuKhoa: 'giai đoạn sức lực hoặc tinh thần yếu', luan: 'Vân đảo là vòng tròn nhỏ khép kín xuất hiện trên một đường chính. Sách xem tay thường gắn nó với một giai đoạn sức lực hoặc tinh thần đi xuống, cần nghỉ ngơi và bồi bổ. Nếu sau vân đảo đường lại rõ và liền, quan niệm xưa cho rằng giai đoạn khó sẽ qua và mọi việc ổn định lại.' },
      { ma: 'day-xich', ten: 'Có đoạn dạng dây xích', diem: -1, tuKhoa: 'mẫn cảm, hay lo nghĩ trong một thời kỳ', luan: 'Đoạn đường dạng dây xích thường được gắn với thời kỳ mẫn cảm, hay lo nghĩ hoặc sức khỏe lên xuống. Sách xem tay cổ điển nhắc người có nét này nên tránh ôm đồm quá nhiều việc cùng lúc và giữ sinh hoạt điều độ trong giai đoạn đó.' },
      { ma: 'chu-thap', ten: 'Có dấu chữ thập cắt ngang đường', diem: 0, tuKhoa: 'bước ngoặt, cần cân nhắc kỹ', luan: 'Dấu chữ thập cắt ngang một đường chính thường được hiểu là một bước ngoặt hoặc quyết định quan trọng tại giai đoạn đó. Không hẳn tốt hay xấu: nó nhắc bạn cân nhắc kỹ trước những thay đổi lớn như đổi việc, chuyển nhà, ký kết quan trọng.' },
      { ma: 'tu-giac', ten: 'Có hình tứ giác (hình #) trên đường', diem: 1, tuKhoa: 'gặp khó có người giúp, hóa giải', luan: 'Hình tứ giác nhỏ trên đường chính được sách xem tay coi là dấu hiệu hóa giải: khi gặp khó khăn thường có người giúp đỡ hoặc tự tìm được lối ra, mức độ xấu được giảm nhẹ. Quan niệm xưa gọi đây là nét "gặp hung hóa cát" theo nghĩa tham khảo.' },
      { ma: 'ngoi-sao', ten: 'Có hình ngôi sao (nhiều đường nhỏ giao nhau)', diem: 1, tuKhoa: 'dễ được chú ý, có cơ hội nổi bật', luan: 'Hình ngôi sao trên một đường chính thường được gắn với cơ hội được chú ý hoặc nổi bật trong lĩnh vực mà đường đó đại diện: trên đường trí đạo là học hành, công việc trí óc; trên đường tâm đạo là tình cảm; trên đường sinh đạo là sức khỏe và đời sống. Cơ hội chỉ thành kết quả khi bạn chủ động nắm lấy.' },
    ],
  },
  {
    ma: 'mau-long-ban-tay', ten: 'Màu lòng bàn tay', nhom: 'Hình dạng bàn tay',
    viTri: 'Xòe tay dưới ánh sáng thường, nhìn màu da lòng bàn tay: hồng nhuận, trắng nhạt, đỏ đậm, vàng hay tím nhạt. Sách y học bàn tay dùng màu sắc để tham khảo tình trạng khí huyết — chỉ là quan niệm dân gian, màu tay thay đổi bất thường kèm mệt mỏi thì nên đi khám.',
    luaChon: [
      { ma: 'hong-nhuan', ten: 'Hồng nhuận, ấm', diem: 2, tuKhoa: 'khí huyết lưu thông tốt theo quan niệm xưa', luan: 'Lòng bàn tay hồng nhuận và ấm thường được sách y học bàn tay gắn với khí huyết lưu thông tốt, thể trạng ổn định. Đây là màu tay được đánh giá thuận nhất trong phép xem màu sắc bàn tay. Giữ thói quen vận động và ngủ đủ sẽ duy trì được nét này.' },
      { ma: 'trang-nhat', ten: 'Trắng nhạt, hơi lạnh', diem: -1, tuKhoa: 'nên bồi bổ, giữ ấm, ngủ đủ', luan: 'Lòng bàn tay trắng nhạt thường được quan niệm xưa nhắc là khí huyết chưa đầy đủ, dễ mệt và lạnh tay chân. Cách bù thực tế là ăn uống đủ chất, giữ ấm cơ thể, ngủ đủ giấc; nếu kèm chóng mặt, mệt kéo dài thì nên đi khám để kiểm tra thật, đừng chỉ đoán qua màu tay.' },
      { ma: 'do-dam', ten: 'Đỏ đậm', diem: 0, tuKhoa: 'tính nóng, nên ăn thanh đạm', luan: 'Lòng bàn tay đỏ đậm thường được sách y học bàn tay gắn với người tính nóng, dễ bốc hỏa, nên ăn uống thanh đạm và hạn chế rượu bia, đồ cay nóng. Nếu lòng bàn tay đỏ bất thường kéo dài kèm khó chịu trong người, hãy đi khám thay vì tự luận.' },
      { ma: 'vang', ten: 'Hơi vàng', diem: 0, tuKhoa: 'nên chú ý ăn uống, tiêu hóa', luan: 'Lòng bàn tay hơi vàng thường được quan niệm xưa nhắc là nên chú ý ăn uống và tiêu hóa, tránh ăn quá nhiều đồ dầu mỡ. Nếu da và mắt vàng rõ rệt thì đó là dấu hiệu cần đi khám ngay, không phải chuyện xem chỉ tay.' },
      { ma: 'tim-nhat', ten: 'Tím nhạt, mạch máu nổi rõ', diem: -1, tuKhoa: 'tuần hoàn kém theo quan niệm xưa, nên vận động', luan: 'Lòng bàn tay tím nhạt, mạch máu nổi rõ thường được sách y học bàn tay gắn với tuần hoàn chưa tốt, dễ lạnh tay chân. Vận động đều đặn, ngâm tay nước ấm và tránh ngồi lâu một chỗ là cách cải thiện thực tế; tay tím tái kèm tê bì kéo dài cần đi khám.' },
    ],
  },
  {
    ma: 'van-tay', ten: 'Hoa vân tay (vân trên đầu ngón tay)', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn vân trên đầu các ngón tay (rõ nhất ở ngón cái và ngón trỏ): vân xoáy tròn như hình tròn đồng tâm, vân quai như dòng nước chảy một phía, hay vân vòm như ngọn đồi nhô lên. Mỗi người thường có nhiều ngón khác nhau; hãy chọn loại thấy ở đa số ngón.',
    luaChon: [
      { ma: 'xoay-tron', ten: 'Vân xoáy tròn (hoa tay tròn)', diem: 1, tuKhoa: 'kiên định, có chủ kiến', luan: 'Vân xoáy tròn thường được gắn với người kiên định, có chủ kiến rõ ràng, đã quyết thì khó lay chuyển. Sách xem tay cho rằng nét này hợp người làm việc cần lập trường vững. Điểm cần giữ là biết lắng nghe khi ý kiến của mình chưa đúng.' },
      { ma: 'quai', ten: 'Vân quai (dòng vân chảy về một phía)', diem: 1, tuKhoa: 'linh hoạt, dễ hòa nhập', luan: 'Vân quai là loại phổ biến nhất, thường gắn với người linh hoạt, dễ hòa nhập và thích ứng nhanh với môi trường mới. Quan niệm xem vân tay cho rằng người nhiều vân quai hợp làm việc nhóm và giao tiếp. Cần rèn tính kiên định cho mục tiêu dài hạn.' },
      { ma: 'vom', ten: 'Vân vòm (vân nhô như ngọn đồi)', diem: 0, tuKhoa: 'thực tế, thích yên ổn', luan: 'Vân vòm thường được gắn với người thực tế, thích yên ổn, không ham thay đổi lớn. Nét này hợp những việc ổn định, làm chắc từng bước. Khi cần đổi mới, nên chuẩn bị kỹ để tránh bị động.' },
      { ma: 'hon-hop', ten: 'Nhiều loại vân khác nhau trên các ngón', diem: 0, tuKhoa: 'đa dạng, nhiều mặt', luan: 'Các ngón có nhiều loại vân khác nhau thường được hiểu là người đa dạng về tính cách: lúc kiên định, lúc linh hoạt tùy hoàn cảnh. Đây là trường hợp rất thường gặp; điểm mạnh là thích ứng được nhiều môi trường, điểm cần giữ là nhất quán trong việc quan trọng.' },
    ],
  },
  // ---------- Hoa tay tung ngon (van tay tung ngon) ----------
  {
    ma: 'van-ngon-cai', ten: 'Hoa tay ngón cái', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn vân trên đầu ngón cái: vân xoáy tròn (các đường vân cuộn thành vòng tròn đồng tâm), vân móc (vân chảy về một phía như dòng nước, còn gọi là vân quai), hay vân cung (vân nhô lên như ngọn đồi, còn gọi là vân vòm). Theo quan niệm xưa, ngón cái là ngón của ý chí và sự tự chủ. Muốn nhìn rõ cần chụp cận đầu ngón tay, đủ sáng.',
    luaChon: [
      { ma: 'xoay-tron', ten: 'Vân xoáy tròn (hoa tay tròn)', diem: 2, tuKhoa: 'ý chí mạnh, kiên định, có chủ kiến', luan: 'Vân xoáy tròn trên ngón cái thường được gắn với ý chí mạnh, tính kiên định và chủ kiến rõ ràng: đã quyết là khó lay chuyển. Sách xem vân tay coi ngón cái là ngón của ý chí nên nét này được đánh giá thuận cho người làm việc cần lập trường vững. Điểm cần giữ là biết lắng nghe khi ý kiến của mình chưa đúng.' },
      { ma: 'moc', ten: 'Vân móc (vân quai, chảy về một phía)', diem: 1, tuKhoa: 'ý chí linh hoạt, dễ thích nghi', luan: 'Vân móc trên ngón cái thường được luận là ý chí linh hoạt: có mục tiêu nhưng biết đổi cách làm theo hoàn cảnh, dễ thích nghi với môi trường mới. Đây là nét cân bằng giữa kiên định và mềm dẻo. Cần rèn tính nhất quán cho những mục tiêu dài hạn quan trọng.' },
      { ma: 'cung', ten: 'Vân cung (vân vòm, nhô như ngọn đồi)', diem: 0, tuKhoa: 'ý chí thực tế, thích yên ổn', luan: 'Vân cung trên ngón cái thường được gắn với người thực tế, thích yên ổn, không ham thay đổi lớn trong cách sống và làm việc. Nét này hợp những việc ổn định, làm chắc từng bước. Khi cần đổi mới, nên chuẩn bị kỹ để tránh bị động.' },
    ],
  },
  {
    ma: 'van-ngon-tro', ten: 'Hoa tay ngón trỏ', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn vân trên đầu ngón trỏ: vân xoáy tròn, vân móc (vân quai chảy về một phía) hay vân cung (vân vòm nhô như ngọn đồi). Theo quan niệm xưa, ngón trỏ liên quan đến tham vọng, khả năng lãnh đạo và sự tự tin. Muốn nhìn rõ cần chụp cận đầu ngón tay, đủ sáng.',
    luaChon: [
      { ma: 'xoay-tron', ten: 'Vân xoáy tròn (hoa tay tròn)', diem: 2, tuKhoa: 'tham vọng rõ ràng, hợp dẫn dắt', luan: 'Vân xoáy tròn trên ngón trỏ thường được gắn với tham vọng rõ ràng, sự tự tin và khả năng dẫn dắt người khác. Sách xem vân tay coi ngón trỏ là ngón của chí tiến thủ nên nét này được đánh giá thuận cho đường công danh khi đi cùng nỗ lực thật. Cần giữ khiêm tốn để tham vọng không biến thành áp đặt.' },
      { ma: 'moc', ten: 'Vân móc (vân quai, chảy về một phía)', diem: 1, tuKhoa: 'tiến thủ linh hoạt, khéo phối hợp', luan: 'Vân móc trên ngón trỏ thường được luận là người tiến thủ linh hoạt: có mục tiêu nhưng biết phối hợp với tập thể, không cố chấp một cách làm duy nhất. Nét này hợp môi trường làm việc nhóm. Điểm cần giữ là đừng để sự linh hoạt thành thiếu quyết đoán khi cần chốt việc.' },
      { ma: 'cung', ten: 'Vân cung (vân vòm, nhô như ngọn đồi)', diem: 0, tuKhoa: 'ít tranh đua vị trí, thích yên ổn', luan: 'Vân cung trên ngón trỏ thường được gắn với người ít tranh đua vị trí, thích yên ổn và làm tốt phần việc của mình hơn là đứng đầu. Không phải nét xấu; chỉ là hợp những việc ổn định, chuyên môn sâu. Muốn tiến xa hơn thì đặt mục tiêu cụ thể từng giai đoạn.' },
    ],
  },
  {
    ma: 'van-ngon-giua', ten: 'Hoa tay ngón giữa', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn vân trên đầu ngón giữa: vân xoáy tròn, vân móc (vân quai chảy về một phía) hay vân cung (vân vòm nhô như ngọn đồi). Theo quan niệm xưa, ngón giữa liên quan đến trách nhiệm, sự nghiêm túc và tính cẩn thận. Muốn nhìn rõ cần chụp cận đầu ngón tay, đủ sáng.',
    luaChon: [
      { ma: 'xoay-tron', ten: 'Vân xoáy tròn (hoa tay tròn)', diem: 1, tuKhoa: 'trách nhiệm cao, nghiêm túc, đáng tin', luan: 'Vân xoáy tròn trên ngón giữa thường được gắn với trách nhiệm cao, tính nghiêm túc và sự đáng tin: việc đã nhận là làm đến nơi đến chốn. Sách xem vân tay coi ngón giữa là ngón của trách nhiệm nên nét này được đánh giá thuận cho công việc cần sự cẩn thận. Cần tránh tự tạo áp lực quá mức cho bản thân.' },
      { ma: 'moc', ten: 'Vân móc (vân quai, chảy về một phía)', diem: 1, tuKhoa: 'trách nhiệm cân bằng, linh hoạt', luan: 'Vân móc trên ngón giữa thường được luận là người có trách nhiệm cân bằng: biết lo toan vừa đủ, linh hoạt khi hoàn cảnh thay đổi, không quá cứng nhắc. Đây là nét hài hòa cho cả công việc lẫn đời sống.' },
      { ma: 'cung', ten: 'Vân cung (vân vòm, nhô như ngọn đồi)', diem: 0, tuKhoa: 'thoải mái, ít lo xa', luan: 'Vân cung trên ngón giữa thường được gắn với người thoải mái, ít lo xa, sống nhẹ nhàng. Điểm cần bù là tập thói quen lên kế hoạch cho việc quan trọng, tránh để nước đến chân mới nhảy.' },
    ],
  },
  {
    ma: 'van-ngon-ap-ut', ten: 'Hoa tay ngón áp út', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn vân trên đầu ngón áp út: vân xoáy tròn, vân móc (vân quai chảy về một phía) hay vân cung (vân vòm nhô như ngọn đồi). Theo quan niệm xưa, ngón áp út liên quan đến nghệ thuật, danh tiếng và tình cảm. Muốn nhìn rõ cần chụp cận đầu ngón tay, đủ sáng.',
    luaChon: [
      { ma: 'xoay-tron', ten: 'Vân xoáy tròn (hoa tay tròn)', diem: 2, tuKhoa: 'có khiếu nghệ thuật, dễ được ghi nhận', luan: 'Vân xoáy tròn trên ngón áp út thường được gắn với khiếu nghệ thuật, thẩm mỹ tốt và khả năng được ghi nhận trong lĩnh vực của mình. Sách xem vân tay coi ngón áp út là ngón của nghệ thuật và danh tiếng nên nét này được đánh giá thuận khi bạn chủ động rèn luyện và giới thiệu thành quả của mình.' },
      { ma: 'moc', ten: 'Vân móc (vân quai, chảy về một phía)', diem: 1, tuKhoa: 'thẩm mỹ linh hoạt, dễ hòa nhập', luan: 'Vân móc trên ngón áp út thường được luận là người có thẩm mỹ linh hoạt, dễ hòa nhập và biết thưởng thức cái đẹp nhưng vẫn thực tế. Nét này hợp những việc vừa cần sáng tạo vừa cần phối hợp với người khác.' },
      { ma: 'cung', ten: 'Vân cung (vân vòm, nhô như ngọn đồi)', diem: 0, tuKhoa: 'thực tế, ít ham danh tiếng', luan: 'Vân cung trên ngón áp út thường được gắn với người thực tế, ít ham danh tiếng, thích làm việc lặng lẽ. Thành quả thường đến từ chất lượng công việc hơn là sự nổi bật. Muốn được ghi nhận hơn thì nên chủ động chia sẻ thành quả đúng lúc.' },
    ],
  },
  {
    ma: 'van-ngon-ut', ten: 'Hoa tay ngón út', nhom: 'Hình dạng bàn tay',
    viTri: 'Nhìn vân trên đầu ngón út: vân xoáy tròn, vân móc (vân quai chảy về một phía) hay vân cung (vân vòm nhô như ngọn đồi). Theo quan niệm xưa, ngón út liên quan đến ăn nói, giao tiếp và buôn bán. Muốn nhìn rõ cần chụp cận đầu ngón tay, đủ sáng.',
    luaChon: [
      { ma: 'xoay-tron', ten: 'Vân xoáy tròn (hoa tay tròn)', diem: 2, tuKhoa: 'ăn nói khéo, giao tiếp sắc sảo', luan: 'Vân xoáy tròn trên ngón út thường được gắn với tài ăn nói khéo léo, giao tiếp sắc sảo và nhanh nhạy trong buôn bán, đàm phán. Sách xem vân tay coi ngón út là ngón của giao tiếp nên nét này được đánh giá thuận cho việc cần trình bày và thuyết phục. Cần giữ lời nói trung thực để tài ăn nói thành lợi thế lâu dài.' },
      { ma: 'moc', ten: 'Vân móc (vân quai, chảy về một phía)', diem: 1, tuKhoa: 'giao tiếp linh hoạt, dễ gần', luan: 'Vân móc trên ngón út thường được luận là người giao tiếp linh hoạt, dễ gần, biết nói khi cần và nghe khi cần. Nét này hợp làm việc nhóm và quan hệ xã hội. Điểm cần giữ là rõ ràng trong những thỏa thuận quan trọng, tránh hứa miệng khi chưa chắc chắn.' },
      { ma: 'cung', ten: 'Vân cung (vân vòm, nhô như ngọn đồi)', diem: 0, tuKhoa: 'ít nói, kín đáo trong giao tiếp', luan: 'Vân cung trên ngón út thường được gắn với người ít nói, kín đáo, thích làm việc một mình hoặc nhóm nhỏ hơn là giao tiếp đông người. Không phải nhược điểm cố định; rèn luyện dần kỹ năng trình bày sẽ giúp công việc thuận hơn.' },
    ],
  },
  // ---------- Cac duong phu khac trong sach xem tay ----------
  {
    ma: 'truc-giac', ten: 'Đường trực giác', nhom: 'Đường phụ',
    viTri: 'Đường cong chạy dọc theo mép bàn tay phía ngón út, bắt đầu từ dưới gốc ngón út (gò Thủy Tinh) cong xuống phía gò Nguyệt gần cổ tay. Đường này thường mờ và không phải ai cũng có. Theo sách xem tay cổ điển, đường trực giác liên quan đến linh cảm và khả năng cảm nhận.',
    luaChon: [
      { ma: 'ro-cong', ten: 'Rõ, cong đều dọc mép tay', diem: 1, tuKhoa: 'linh cảm nhạy, trực giác tốt', luan: 'Đường trực giác rõ và cong đều thường được sách xem tay cổ điển gắn với người có linh cảm nhạy, hay đoán đúng ý người khác và cảm nhận được không khí xung quanh. Người có nét này hợp việc cần sự tinh tế như tư vấn, chăm sóc, nghệ thuật. Cần cân bằng linh cảm với kiểm chứng thực tế, tránh quyết định chỉ theo cảm giác nhất thời.' },
      { ma: 'mo', ten: 'Mờ, chỉ có một đoạn ngắn', diem: 0, tuKhoa: 'trực giác vừa phải, thiên về lý trí', luan: 'Đường trực giác mờ hoặc chỉ có một đoạn thường được luận là người thiên về lý trí, tin vào điều nhìn thấy và phân tích được hơn là linh cảm. Đây là nét trung hòa: quyết định chắc chắn, ít bị cảm xúc dẫn dắt. Thỉnh thoảng lắng nghe cảm giác đầu tiên cũng có ích trong quan hệ với người.' },
      { ma: 'khong-co', ten: 'Không thấy đường này', diem: 0, tuKhoa: 'thực tế, ít dựa vào linh cảm', luan: 'Không có đường trực giác là điều rất thường gặp và không nói lên điều gì cố định. Quan niệm xưa hiểu rằng người không có đường này thường dựa vào kinh nghiệm và lý trí khi quyết định. Trực giác hoàn toàn có thể rèn luyện qua quan sát và trải nghiệm sống.' },
    ],
  },
  {
    ma: 'anh-huong', ten: 'Đường ảnh hưởng (đường nhỏ rẽ từ đường sinh đạo)', nhom: 'Đường phụ',
    viTri: 'Những đường nhỏ, mảnh rẽ ra từ đường sinh đạo hướng lên phía đường vận mệnh, đường trí đạo hoặc đường tâm đạo. Đường càng rõ và càng hướng lên trên càng được tính. Theo sách xem tay, các đường này ứng với những người hoặc sự việc có ảnh hưởng lớn trong đời bạn.',
    luaChon: [
      { ma: 'nhieu-ro', ten: 'Nhiều đường nhỏ rẽ lên, khá rõ', diem: 1, tuKhoa: 'nhiều người và sự việc tác động, đời sống phong phú', luan: 'Nhiều đường ảnh hưởng rẽ lên từ đường sinh đạo thường được sách xem tay gắn với người có đời sống phong phú: nhiều người quan trọng đi qua đời, nhiều sự việc tác động đến hướng đi. Quan niệm xưa cho rằng đường rẽ càng lên cao thì ảnh hưởng càng lớn và càng về sau càng rõ. Điểm cần giữ là chọn lọc người và việc đáng để ảnh hưởng đến mình.' },
      { ma: 'it', ten: 'Ít, chỉ 1–2 đường nhỏ', diem: 0, tuKhoa: 'ít mối tác động lớn, đời sống ổn định', luan: 'Chỉ có một hai đường ảnh hưởng nhỏ thường được luận là đời sống tương đối ổn định, ít bị tác động lớn từ bên ngoài, tự mình quyết định phần nhiều. Đây là nét trung hòa, hợp người thích cuộc sống yên ổn, ít biến động.' },
      { ma: 'khong-co', ten: 'Không thấy đường nào rẽ ra', diem: 0, tuKhoa: 'tự chủ, ít phụ thuộc', luan: 'Không thấy đường ảnh hưởng không phải là xấu. Quan niệm xưa hiểu rằng người như vậy tự chủ cao, ít phụ thuộc vào người khác, đường đời do chính mình quyết định. Điều quan trọng là giữ những mối quan hệ tốt thật sự cần thiết.' },
    ],
  },
  {
    ma: 'du-lich', ten: 'Đường du lịch (đường đi xa)', nhom: 'Đường phụ',
    viTri: 'Những vạch ngang ngắn ở mép bàn tay phía ngón út, gần cổ tay, phía dưới gò Nguyệt. Chỉ tính các vạch rõ chạy ngang vào lòng bàn tay. Theo sách xem tay, các vạch này ứng với những chuyến đi xa đáng nhớ.',
    luaChon: [
      { ma: 'co-ro', ten: 'Có vạch rõ (1 vạch trở lên)', diem: 1, tuKhoa: 'có duyên đi xa, hay di chuyển', luan: 'Có đường du lịch rõ ở mép tay gần cổ tay thường được sách xem tay gắn với người có duyên đi xa: hay đi công tác, du lịch hoặc có giai đoạn sống xa quê. Quan niệm xưa cho rằng vạch càng dài và rõ thì chuyến đi càng xa hoặc càng đáng nhớ. Đây chỉ là quan niệm tham khảo, cơ hội đi xa thật vẫn do công việc và điều kiện của bạn quyết định.' },
      { ma: 'khong-co', ten: 'Không thấy vạch nào', diem: 0, tuKhoa: 'ít đi xa, gắn bó nơi ở', luan: 'Không thấy đường du lịch là điều thường gặp, thường được luận là người ít đi xa, gắn bó với nơi ở và môi trường quen thuộc. Không phải nét xấu; nhiều người thành công ngay tại quê hương. Muốn đi xa thì chủ động tạo cơ hội, không cần chờ đường chỉ tay.' },
    ],
  },
  {
    ma: 'tham-vong', ten: 'Đường tham vọng', nhom: 'Đường phụ',
    viTri: 'Đường chạy từ điểm đầu của đường sinh đạo (giữa ngón cái và ngón trỏ) hướng lên phía dưới ngón trỏ (gò Mộc Tinh). Đường này thường mảnh và ngắn. Theo sách xem tay, đường tham vọng ứng với chí tiến thủ và mong muốn vươn lên.',
    luaChon: [
      { ma: 'ro', ten: 'Rõ, chạy lên dưới ngón trỏ', diem: 2, tuKhoa: 'chí tiến thủ mạnh, ham vươn lên', luan: 'Đường tham vọng rõ thường được sách xem tay gắn với người có chí tiến thủ mạnh, không cam chịu đứng yên một chỗ, luôn muốn vươn lên vị trí tốt hơn. Quan niệm xưa coi đây là nét thuận cho đường công danh khi đi cùng nỗ lực thật. Cần giữ chừng mực để tham vọng không biến thành áp lực quá mức lên bản thân và người xung quanh.' },
      { ma: 'mo-ngan', ten: 'Mờ hoặc rất ngắn', diem: 0, tuKhoa: 'tiến thủ chừng mực', luan: 'Đường tham vọng mờ hoặc ngắn thường được luận là người tiến thủ chừng mực: có mục tiêu nhưng không quá ham đua tranh. Đây là nét cân bằng, hợp đời sống ổn định, ít va chạm.' },
      { ma: 'khong-co', ten: 'Không thấy đường này', diem: 0, tuKhoa: 'thích yên ổn, ít tranh đua', luan: 'Không thấy đường tham vọng là điều thường gặp, thường được hiểu là người thích yên ổn, ít tranh đua vị trí. Không phải nét xấu; chỉ là hợp những việc ổn định, chuyên môn sâu hơn là chạy đua thăng tiến. Muốn tiến xa hơn thì đặt mục tiêu cụ thể từng giai đoạn.' },
    ],
  },
  {
    ma: 'vong-kim-tinh', ten: 'Vòng Kim Tinh', nhom: 'Đường phụ',
    viTri: 'Đường cong hình vòng cung ở phần trên lòng bàn tay, bắt đầu từ giữa ngón trỏ và ngón giữa, cong xuống rồi lên tới giữa ngón áp út và ngón út, nằm phía trên đường tâm đạo. Đường này khá hiếm, nhiều người chỉ có một đoạn. Theo sách xem tay cổ điển, vòng Kim Tinh liên quan đến tình cảm và cảm xúc mạnh.',
    luaChon: [
      { ma: 'co', ten: 'Có vòng cong rõ hoặc một đoạn rõ', diem: 0, tuKhoa: 'cảm xúc mạnh, nhạy cảm', luan: 'Vòng Kim Tinh thường được sách xem tay cổ điển gắn với người có cảm xúc mạnh, nhạy cảm và dễ bị tác động bởi không khí xung quanh. Người có nét này thường giàu tình cảm, hợp nghệ thuật và những việc cần sự tinh tế. Điểm cần giữ là học cách ổn định cảm xúc, tránh để tâm trạng lên xuống chi phối quyết định quan trọng. Đây là đường hiếm nên chỉ nên xem như nét tham khảo thêm.' },
      { ma: 'khong-co', ten: 'Không thấy vòng này', diem: 0, tuKhoa: 'cảm xúc ổn định', luan: 'Không có vòng Kim Tinh là trường hợp phổ biến nhất và hoàn toàn bình thường. Quan niệm xưa không coi việc thiếu vòng này là xấu; cảm xúc của bạn được xem qua đường tâm đạo là chính.' },
    ],
  },
  {
    ma: 'vong-tho-tinh', ten: 'Vòng Thổ Tinh', nhom: 'Đường phụ',
    viTri: 'Đường cong hình vòng cung nhỏ ngay dưới gốc ngón giữa (gò Thổ Tinh), ôm lấy chân ngón giữa. Đường này hiếm gặp. Theo sách xem tay cổ điển, vòng Thổ Tinh liên quan đến sự nghiêm túc, trách nhiệm và xu hướng khép kín.',
    luaChon: [
      { ma: 'co', ten: 'Có vòng cong dưới ngón giữa', diem: -1, tuKhoa: 'nghiêm túc, trách nhiệm, dễ khép kín', luan: 'Vòng Thổ Tinh thường được sách xem tay cổ điển gắn với người nghiêm túc, trách nhiệm cao nhưng dễ khép kín, ít chia sẻ và hay tự tạo áp lực. Quan niệm xưa nhắc người có nét này nên chủ động mở lòng với người thân và tập thói quen thư giãn. Đây là đường hiếm, chỉ nên xem như nét tham khảo thêm, không phải phán quyết về tính cách.' },
      { ma: 'khong-co', ten: 'Không thấy vòng này', diem: 0, tuKhoa: 'không có nét khép kín đặc biệt', luan: 'Không có vòng Thổ Tinh là trường hợp phổ biến và hoàn toàn bình thường. Tính nghiêm túc hay cởi mở của bạn được xem qua các gò và đường chính khác, không phụ thuộc vào vòng hiếm này.' },
    ],
  },
];

// Cac duong nguoi dung co the cham danh dau tren anh ban tay de doi chieu
// bang mat. App co the tu nhan dien 3 duong chinh + goi y duong van menh tu anh
// (xem src/lib/palmDetect.js); diem may ve van sua duoc bang tay.
export const DUONG_DANH_DAU = [
  { ma: 'sinh-dao', ten: 'Đường sinh đạo', mau: '#c0392b' },
  { ma: 'tri-dao', ten: 'Đường trí đạo', mau: '#1565c0' },
  { ma: 'tam-dao', ten: 'Đường tâm đạo', mau: '#ad1457' },
  { ma: 'van-menh', ten: 'Đường vận mệnh', mau: '#2e7d32' },
  { ma: 'hon-nhan', ten: 'Đường hôn nhân', mau: '#6a1b9a' },
  { ma: 'tai-loc', ten: 'Đường tài lộc', mau: '#ef6c00' },
  { ma: 'duong-suc-khoe', ten: 'Đường sức khỏe', mau: '#00838f' },
  { ma: 'con-cai', ten: 'Đường con cái', mau: '#7cb342' },
  { ma: 'truc-giac', ten: 'Đường trực giác', mau: '#5e35b1' },
  { ma: 'du-lich', ten: 'Đường du lịch', mau: '#00acc1' },
  { ma: 'tham-vong', ten: 'Đường tham vọng', mau: '#d84315' },
  { ma: 'vong-tho-tinh', ten: 'Vòng Thổ Tinh', mau: '#6d4c41' },
  { ma: 'dau-hieu-tren-duong', ten: 'Dấu hiệu trên đường chính', mau: '#f9a825' },
  { ma: 'go-kim-tinh', ten: 'Gò Kim Tinh', mau: '#e91e63' },
  { ma: 'go-moc-tinh', ten: 'Gò Mộc Tinh', mau: '#43a047' },
  { ma: 'go-tho-tinh', ten: 'Gò Thổ Tinh', mau: '#795548' },
  { ma: 'go-thai-duong', ten: 'Gò Thái Dương', mau: '#fb8c00' },
  { ma: 'go-thuy-tinh', ten: 'Gò Thủy Tinh', mau: '#039be5' },
  { ma: 'go-hoa-tinh-tren', ten: 'Gò Hỏa Tinh trên', mau: '#d32f2f' },
  { ma: 'go-hoa-tinh-duoi', ten: 'Gò Hỏa Tinh dưới', mau: '#c2185b' },
  { ma: 'go-nguyet', ten: 'Gò Thái Âm', mau: '#3949ab' },
  { ma: 'van-ngon-cai', ten: 'Hoa tay ngón cái', mau: '#00897b' },
  { ma: 'van-ngon-tro', ten: 'Hoa tay ngón trỏ', mau: '#7cb342' },
  { ma: 'van-ngon-giua', ten: 'Hoa tay ngón giữa', mau: '#5e35b1' },
  { ma: 'van-ngon-ap-ut', ten: 'Hoa tay ngón áp út', mau: '#fb8c00' },
  { ma: 'van-ngon-ut', ten: 'Hoa tay ngón út', mau: '#00acc1' },
];

// Tham khao bam huyet ban tay (kien thuc dan gian pho thong, tu soan lai).
// Chi de tham khao cham soc suc khoe hang ngay, KHONG thay the dieu tri y te.
// Vi tri mo ta theo cach tim huyet thong dung trong sach y hoc ban tay.
export const BAM_HUYET_BAN_TAY = [
  { ten: 'Hợp Cốc', viTri: 'Chỗ lõm giữa ngón cái và ngón trỏ, khép hai ngón lại thì điểm cao nhất của cơ thịt nhô lên chính là huyệt.', tacDung: 'Thường được dùng khi đau đầu, đau răng, mỏi mắt do làm việc lâu. Day ấn nhẹ 1–2 phút mỗi bên.' },
  { ten: 'Lao Cung', viTri: 'Giữa lòng bàn tay, nắm nhẹ bàn tay lại thì đầu ngón giữa chạm vào đâu, đó là vị trí huyệt.', tacDung: 'Thường được dùng để thư giãn, giảm căng thẳng và hỗ trợ giấc ngủ. Day tròn nhẹ nhàng trước khi ngủ.' },
  { ten: 'Nội Quan', viTri: 'Mặt trong cổ tay, cách nếp gấp cổ tay khoảng 3 ngón tay ngang, giữa hai gân.', tacDung: 'Thường được dùng khi say xe, buồn nôn, hồi hộp. Ấn giữ nhẹ 1–2 phút.' },
  { ten: 'Thần Môn', viTri: 'Nếp gấp cổ tay phía ngón út, chỗ lõm nhỏ cạnh gân.', tacDung: 'Thường được dùng để an thần, hỗ trợ ngủ ngon. Day nhẹ trước khi đi ngủ.' },
  { ten: 'Thiếu Thương', viTri: 'Góc ngoài móng ngón cái, cách chân móng khoảng 2–3 mm.', tacDung: 'Thường được dùng khi đau họng, khản tiếng. Bấm nhẹ bằng móng tay kia vài chục giây.' },
  { ten: 'Thương Dương', viTri: 'Góc ngoài móng ngón trỏ, cách chân móng khoảng 2–3 mm.', tacDung: 'Thường được dùng khi đau răng, sưng lợi. Bấm nhẹ, không day mạnh.' },
  { ten: 'Trung Xung', viTri: 'Đỉnh đầu ngón giữa, ngay giữa đầu ngón.', tacDung: 'Thường được dùng khi mệt mỏi, buồn ngủ giữa buổi làm việc. Bấm nhẹ vài lần để tỉnh táo.' },
  { ten: 'Thiếu Trạch', viTri: 'Góc ngoài móng ngón út, cách chân móng khoảng 2–3 mm.', tacDung: 'Thường được dùng khi mỏi mắt, đau đầu vùng trán. Bấm nhẹ mỗi bên vài chục giây.' },
];

export function chitayByMa(ma) {
  return CHI_TAY.find(d => d.ma === ma) || null;
}

export function chitayLuaChon(ma, maLuaChon) {
  const d = chitayByMa(ma);
  if (!d) return null;
  return d.luaChon.find(o => o.ma === maLuaChon) || null;
}

// Ma am thanh: khong co lua chon -> doan gioi thieu dac diem (cach nhan biet);
// co lua chon -> doan luan cua lua chon do.
export function chitayAudioId(ma, maLuaChon) {
  return maLuaChon ? `chitay-${ma}-${maLuaChon}` : `chitay-${ma}`;
}

function mucTheoDiem(diemTB) {
  if (diemTB >= 1.2) return 'khá thuận';
  if (diemTB >= 0.4) return 'thuận vừa';
  if (diemTB >= -0.4) return 'trung hòa';
  if (diemTB >= -1.2) return 'cần chú ý vài điểm';
  return 'nhiều điểm cần bù đắp';
}

// Ket luan chi tiet: gop TAT CA dac diem da chon theo tung nhom thanh doan
// ket luan hoan chinh, de hieu (mo dau chung -> tung nhom -> diem manh ->
// diem can luu y -> loi nhac cuoi). Van ban do app tu soan theo mau cau co
// san tu tu khoa cua cac lua chon da chon; khong co ma am thanh rieng.
function ketLuanChiTay(cacMuc, theoNhom, diemTB) {
  const doan = [];
  doan.push(`Kết luận chung: dựa trên ${cacMuc.length} đặc điểm bạn đã chọn, bàn tay của bạn ở mức ${mucTheoDiem(diemTB)} theo thang tham khảo của app. Dưới đây là luận giải chi tiết từng nhóm đặc điểm để bạn đối chiếu với chính mình.`);
  for (const n of theoNhom) {
    const mucNhom = cacMuc.filter(m => m.dacDiem.nhom === n.nhom);
    const chiTiet = mucNhom.map(m => `${m.dacDiem.ten} — ${m.luaChon.ten.toLowerCase()} (${m.luaChon.tuKhoa})`).join('; ');
    doan.push(`Về nhóm ${n.nhom} (mức ${n.muc}): ${chiTiet}.`);
    // Luan giai chi tiet tung dac diem trong nhom (nguyen doan luan cua lua chon)
    for (const m of mucNhom) {
      doan.push(`${m.dacDiem.ten} — ${m.luaChon.ten}: ${m.luaChon.luan}`);
    }
  }
  const manh = [...cacMuc].sort((a, b) => b.luaChon.diem - a.luaChon.diem).filter(m => m.luaChon.diem > 0).slice(0, 3);
  if (manh.length) {
    doan.push(`Điểm mạnh nổi bật nhất: ${manh.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. Đây là những nét quan niệm xưa đánh giá thuận, bạn có thể phát huy trong công việc và đời sống.`);
  }
  const yeu = [...cacMuc].sort((a, b) => a.luaChon.diem - b.luaChon.diem).filter(m => m.luaChon.diem < 0).slice(0, 5);
  if (yeu.length) {
    doan.push(`Điểm cần lưu ý và bù đắp: ${yeu.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. Quan niệm xưa coi đây là những chỗ nên chú ý hơn trong sinh hoạt, sức khỏe và cách làm việc — không phải điều cố định không đổi được. Bấm nghe từng đặc điểm ở phần 2 để nghe cách bù đắp cụ thể.`);
  } else {
    doan.push('Không có đặc điểm nào rơi vào nhóm cần bù đắp trong các lựa chọn của bạn — theo quan niệm xưa đây là bàn tay khá cân bằng.');
  }
  doan.push('Lời kết: xem chỉ tay là quan niệm truyền thống để tham khảo và tự ngẫm, không quyết định được tương lai hay sức khỏe. Đường chỉ tay thay đổi dần theo thời gian, thói quen sống và tuổi tác; điều làm nên kết quả thật vẫn là cách bạn sống, làm việc và chăm sóc bản thân mỗi ngày. Riêng phần sức khỏe, muốn biết chắc vẫn phải khám bác sĩ.');
  return doan.join('\n\n');
}

// Luan tong hop tu cac lua chon cua nguoi dung: chon = { <ma dac diem>: <ma lua chon> }.
// Van ban tong hop do app tu soan theo mau cau co san, chi dung tu khoa cua cac
// lua chon da chon; khong phai van ban tinh nen khong co ma am thanh rieng.
export function luanTongHopChiTay(chon) {
  const cacMuc = [];
  for (const d of CHI_TAY) {
    const o = chon && chon[d.ma] ? chitayLuaChon(d.ma, chon[d.ma]) : null;
    if (o) cacMuc.push({ dacDiem: d, luaChon: o });
  }
  if (cacMuc.length === 0) {
    const tongHopRong = 'Bạn chưa chọn đặc điểm nào. Hãy nhìn bàn tay của mình (hoặc ảnh bàn tay trong app) rồi chọn mô tả gần đúng nhất cho từng đường và từng gò. Chọn càng nhiều đặc điểm, đoạn tổng hợp càng đầy đủ. Bạn cũng có thể bấm nút tự nhận diện để app gợi ý 3 đường chính, các đường phụ, độ đầy các gò và hoa tay từng ngón từ ảnh, rồi kiểm tra và sửa lại trước khi luận — các gợi ý này độ tin cậy thấp, phần còn lại vẫn do chính bạn nhìn và chọn.';
    return {
      soChon: 0, tongSo: CHI_TAY.length, cacMuc, diemTB: 0, muc: 'chưa chọn',
      theoNhom: [],
      tongHop: tongHopRong,
      ketLuan: tongHopRong,
    };
  }
  const diemTB = cacMuc.reduce((s, m) => s + m.luaChon.diem, 0) / cacMuc.length;
  const theoNhom = CHI_TAY_NHOM.map(nhom => {
    const mucNhom = cacMuc.filter(m => m.dacDiem.nhom === nhom);
    if (mucNhom.length === 0) return null;
    const tb = mucNhom.reduce((s, m) => s + m.luaChon.diem, 0) / mucNhom.length;
    return { nhom, soChon: mucNhom.length, diemTB: tb, muc: mucTheoDiem(tb) };
  }).filter(Boolean);
  const manh = [...cacMuc].sort((a, b) => b.luaChon.diem - a.luaChon.diem).slice(0, 3);
  const yeu = [...cacMuc].sort((a, b) => a.luaChon.diem - b.luaChon.diem).filter(m => m.luaChon.diem < 0).slice(0, 3);
  const nhomManh = [...theoNhom].sort((a, b) => b.diemTB - a.diemTB)[0];
  const nhomYeu = [...theoNhom].sort((a, b) => a.diemTB - b.diemTB)[0];
  let tongHop = `Bạn đã chọn ${cacMuc.length}/${CHI_TAY.length} đặc điểm. Xét chung theo thang tham khảo của app, bàn tay của bạn ở mức ${mucTheoDiem(diemTB)}. `;
  tongHop += `Điểm nổi bật nhất nằm ở: ${manh.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')}. `;
  if (yeu.length) {
    tongHop += `Điểm nên bù đắp: ${yeu.map(m => `${m.dacDiem.ten} (${m.luaChon.tuKhoa})`).join('; ')} — đây là những chỗ quan niệm xưa nhắc nên chú ý hơn trong sinh hoạt và công việc, không phải điều cố định không đổi được. `;
  }
  if (nhomManh && nhomYeu && nhomManh.nhom !== nhomYeu.nhom) {
    tongHop += `Trong các nhóm, nhóm ${nhomManh.nhom} đang thuận nhất, nhóm ${nhomYeu.nhom} cần chú ý hơn. `;
  }
  tongHop += 'Nhớ rằng xem chỉ tay là quan niệm truyền thống để tham khảo và tự ngẫm, không quyết định được tương lai. Đường chỉ tay cũng thay đổi dần theo thời gian và thói quen sống; điều làm nên kết quả thật vẫn là cách bạn sống và làm việc mỗi ngày.';
  return { soChon: cacMuc.length, tongSo: CHI_TAY.length, cacMuc, diemTB, muc: mucTheoDiem(diemTB), theoNhom, tongHop, ketLuan: ketLuanChiTay(cacMuc, theoNhom, diemTB) };
}
