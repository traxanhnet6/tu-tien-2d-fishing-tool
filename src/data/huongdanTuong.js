// Huong dan xem tuong, tu soan. Ban v4 tong hop 94 video Co Hoc Ung Dung HQ, 404787 tu. Ban v3 bo sung chi tiet nghe tron 2 video
// (Thuong Dinh - Quan Loc Cung; Bat Quai long ban tay) va transcript Whisper
// local tu audio cong khai. Khong chep nguyen van. Tham khao/giai tri.

export const HUONG_DAN_TUONG = [
  {
    ma: 'tam-dinh', ten: 'Tam Đình — chia mặt làm ba phần',
    noiDung: 'Thượng Đình từ chân tóc tới đường mày, ứng thời trẻ, học vấn, nền tảng gia đình. Trung Đình từ đường mày tới chân mũi, ứng tuổi trung niên, phấn đấu, mũi và lưỡng quyền. Hạ Đình từ chân mũi tới cằm, ứng hậu vận, miệng và Địa Các. Ba phần gần bằng nhau gọi là cân đối; phần nào dài nhất thì giai đoạn đó nổi hơn, không phải phần ngắn là xấu tuyệt đối vì các đình bù trừ nhau. Trong app: chụp thẳng mặt, chạm 4 điểm chân tóc, đường mày, chân mũi, cằm để đo tỉ lệ.',
  },
  {
    ma: 'thap-nhi-cung', ten: 'Thập Nhị Cung trên khuôn mặt',
    noiDung: 'Mười hai cung gồm Mạng (Ấn Đường), Quan Lộc (giữa trán), Tài Bạch (mũi), Điền Trạch (giữa mày và mắt), Huynh Đệ (lông mày), Tử Tức (dưới mắt), Nô Bộc (cằm), Phu Thê (Gian Môn, đuôi mắt), Tật Ách (sống mũi), Thiên Di (hai góc trán), Phúc Đức (trên đuôi mày), Tướng Mạo (toàn mặt). Xem từng cung phải đặt trong toàn mặt: một cung sáng mà các cung khác lệch thì chỉ luận mềm, không kết luận một chiều.',
  },
  {
    ma: 'quan-loc-an-duong', ten: 'Quan Lộc Cung và Ấn Đường',
    noiDung: 'Quan Lộc Cung nằm giữa trán, còn gọi Chính Trung, ứng công danh, nghề nghiệp, địa vị. Trán giữa đầy, phẳng, sáng, không vết cắt ngang thường được luận thuận cho đường công danh. Ấn Đường là điểm giữa hai đầu mày, thuộc Cung Mạng, ứng khát vọng và học vấn; Ấn Đường rộng, sáng, hai đầu mày không chạm nhau thường được coi là tâm trí thoáng. Khi chụp ảnh, vén tóc khỏi trán, không cau mày, tránh bóng đổ giữa trán để app và mắt người không đọc nhầm vết nhăn tạm thời thành dấu cố định.',
  },
  {
    ma: 'luu-nien-33', ten: 'Lưu niên trên mặt và mốc 33 tuổi',
    noiDung: 'Phép lưu niên gán từng tuổi vào một vị trí trên mặt để xem năm đó vùng nào nổi, vùng nào cần chú ý. Mốc 33 tuổi thường được đối chiếu ở vùng khóe/đuôi mày trái trong hệ phổ thông mà video nhắc tới; khi xem cần nhìn sắc da, độ đầy, vết nhăn, nốt ruồi mới xuất hiện quanh vùng đó và đối chiếu với tuổi thật, sức khỏe, giấc ngủ. Đây là mốc tham khảo theo truyền thống, không phải dự báo chắc chắn cho năm 33 tuổi; nốt ruồi đổi màu, lớn nhanh, ngứa hoặc chảy máu phải khám da liễu.',
  },
  {
    ma: 'phu-the-gian-mon', ten: 'Phu Thê Cung — Gian Môn ở đuôi mắt',
    noiDung: 'Gian Môn là vùng đuôi mắt, ứng hôn nhân và quan hệ vợ chồng. Vùng này đầy, phẳng, sắc tươi, ít nếp nhăn sâu thường được luận quan hệ êm; hõm sâu, nhăn chằng, sẹo hoặc nốt ruồi lớn thường được nhắc nên chú ý giao tiếp, tránh để chuyện nhỏ thành lớn. Khi chụp, mở mắt tự nhiên, không nheo mắt cười quá mạnh vì nếp nhăn biểu cảm dễ bị đọc nhầm thành dấu cố định.',
  },
  {
    ma: 'bat-quai-tay', ten: 'Bát Quái lòng bàn tay',
    noiDung: 'Lòng bàn tay được chia thành các vùng gò mang tên Bát Quái và Ngũ Hành để định vị: vùng dưới ngón cái, dưới từng ngón, giữa lòng bàn tay và cổ tay. Cách dùng đúng là định vị trước, luận sau: xác định vùng đang xem thuộc gò nào, đường nào chạy qua, rồi mới đối chiếu ý nghĩa truyền thống. Tay trái thường xem nền bẩm sinh, tay phải xem quá trình tự tạo; app nên cho chụp cả hai tay và ghi rõ tay nào.',
  },
  {
    ma: 'go-kim-moc', ten: 'Gò Kim Tinh và Gò Mộc Tinh',
    noiDung: 'Gò Kim Tinh là vùng thịt gốc ngón cái, ứng tình cảm, sức sống, sự ấm áp; đầy nở mềm thường được luận giàu tình cảm, lép phẳng thường được luận kín đáo. Gò Mộc Tinh dưới ngón trỏ, ứng chí tiến thủ, khả năng dẫn dắt, công danh; nở rõ thường được luận có tham vọng, lép thường được luận thích yên ổn. Độ đầy gò không đo chắc bằng ảnh 2D vì phụ thuộc ánh sáng và cách xòe tay, nên app chỉ gợi ý, người dùng kiểm tra bằng cách sờ và nhìn nghiêng.',
  },
  {
    ma: 'ba-duong', ten: 'Đường Sinh Mệnh, Tâm, Trí và Vận Mệnh',
    noiDung: 'Đường Sinh Mệnh ôm quanh gò Kim Tinh, ứng sức sống và nhịp đời, không dùng để đoán tuổi thọ. Đường Tâm chạy ngang phần trên lòng bàn tay, ứng tình cảm và cách biểu lộ cảm xúc. Đường Trí chạy ngang giữa lòng bàn tay, ứng tư duy, học tập, cách quyết định. Đường Vận Mệnh chạy dọc giữa lòng bàn tay hướng lên ngón giữa, ứng nghề nghiệp và hướng đi dài hạn; không có đường này là bình thường, không phải xấu. Xem đường phải nhìn độ rõ, độ liền, nhánh phụ và điểm đứt gãy, đối chiếu cả hai tay.',
  },
  {
    ma: 'van-chang-chit', ten: 'Vân chằng chịt, đường phụ và dấu hiệu lạ',
    noiDung: 'Vân chằng chịt là nhiều đường nhỏ đan nhau trên một vùng gò hoặc dọc đường chính. Truyền thống thường luận vùng đó nhiều biến động, nhiều việc phải lo, hoặc cảm xúc/tư duy hoạt động mạnh tùy vị trí. Không nên luận xấu chỉ vì nhiều vân: người lao động tay, da khô, chụp ảnh tương phản cao đều làm vân hiện rõ hơn. Dấu sao, chữ thập, lưới, đảo nhỏ chỉ ghi nhận để đối chiếu thêm, không kết luận từ một dấu hiệu đơn lẻ.',
  },
  {
    ma: 'chup-anh', ten: 'Quy trình chụp ảnh mặt và tay cho app',
    noiDung: 'Ảnh mặt: thẳng mặt, ngang tầm mắt, đủ sáng đều hai bên, vén tóc khỏi trán và đuôi mắt, bỏ kính nếu kính che mày mắt, nét mặt tự nhiên, mặt chiếm phần lớn khung hình. Ảnh tay: xòe tự nhiên không căng cứng, lòng bàn tay hướng thẳng camera, đủ sáng không bóng, chụp riêng tay trái và tay phải, thấy rõ cổ tay tới đầu ngón. Ảnh mờ, nghiêng, bóng đổ hoặc biểu cảm mạnh thì chụp lại trước khi luận.',
  },
  {
    ma: 'doc-mem', ten: 'Cách đọc kết quả mềm, giải trí',
    noiDung: 'Đọc theo thứ tự tổng thể trước, chi tiết sau: Tam Đình và hình mặt, rồi Thập Nhị Cung, rồi gò và đường tay, cuối cùng mới tới dấu hiệu nhỏ. Mỗi luận điểm dùng ngôn ngữ mềm như thường được coi là, có xu hướng, nên chú ý; không phán chắc giàu nghèo, bệnh tật, tuổi thọ, hôn nhân tan hợp. Kết quả chỉ để tham khảo văn hóa và tự ngẫm; sức khỏe, tiền bạc và quan hệ thật vẫn quyết định bởi hành động thật.',
  },
  {
    ma: 'doi-chieu-nguon', ten: 'Nhân tướng đối chiếu — thẻ độ tin cậy nguồn',
    noiDung: 'Mỗi luận điểm trong module này gắn một trong ba mức: (1) Quan sát được trên ảnh — đo tỉ lệ, vị trí, độ rõ đường vân; độ tin cậy cao về mặt mô tả nhưng không suy ra số phận. (2) Truyền thống phổ thông — nhiều sách nhân tướng cùng nói một ý; chỉ luận mềm. (3) Gợi ý từ tiêu đề, mô tả, phụ đề video chưa nghe trọn — độ tin cậy thấp, phải đối chiếu thêm nguồn khác trước khi dùng. Không chép nguyên văn lời giảng; nội dung là tự soạn lại. Khi hai nguồn trái nhau, ghi cả hai và hạ mức tin cậy thay vì chọn một kết luận chắc chắn.',
  },
  {
    ma: 'than-khi-mat-tu-the', ten: 'Thần khí: mắt, sắc diện và tư thế',
    noiDung: 'Thần khí là ấn tượng tổng thể trước khi xét từng bộ vị: mắt có sáng và tập trung không, ánh nhìn ổn định hay đảo liên tục, sắc mặt tươi hay xám mệt, đầu cổ thẳng hay gục, vai mở hay khép, dáng đi và cách ngồi có vững không. Truyền thống coi mắt sáng, thần định, tư thế ngay ngắn là dấu hiệu tinh thần minh mẫn và dễ tạo tin cậy. Nhưng thần khí thay đổi theo giấc ngủ, bệnh, ánh sáng và tâm trạng, nên app chỉ ghi nhận trạng thái lúc chụp, không biến một ảnh mệt mỏi thành luận điểm tính cách lâu dài. Chụp lại khi nghỉ đủ rồi mới so sánh.',
  },
  {
    ma: 'ngu-hanh-hinh-tuong', ten: 'Ngũ hành hình tướng: Kim, Mộc, Thủy, Hỏa, Thổ',
    noiDung: 'Phép phân loại truyền thống gom hình mặt và dáng người thành năm kiểu: Kim thiên về vuông, xương rõ, nét gọn; Mộc thiên về dài, gầy, thẳng; Thủy thiên về tròn, mềm, đầy; Hỏa thiên về nhọn, góc cạnh, trán hoặc cằm nổi; Thổ thiên về dày, chắc, rộng. Mỗi kiểu chỉ gợi ý xu hướng tính cách và nghề hợp theo quan niệm cũ, không phải chẩn đoán. Hầu hết người là kiểu pha trộn, nên app nên chấm điểm từng hành theo nhiều dấu hiệu rồi hiện tỉ lệ pha, tránh ép một nhãn duy nhất. Đối chiếu với thần khí và ngũ quan trước khi luận.',
  },
  {
    ma: 'xoay-toc-gio-sinh', ten: 'Xoáy tóc và giờ sinh — chỉ là dấu hiệu phụ',
    noiDung: 'Một số truyền thống dân gian liên hệ vị trí, số lượng và hướng xoáy tóc với tính cách, thậm chí suy đoán giờ sinh. Đây là nhóm luận điểm độ tin cậy thấp: xoáy tóc hình thành sớm, chịu yếu tố di truyền và không đủ căn cứ để xác định giờ sinh. Trong app chỉ dùng như câu hỏi gợi mở khi người dùng không rõ giờ sinh, luôn ghi rõ cần giấy tờ hoặc lời kể gia đình để xác nhận, không tự điền giờ sinh vào lá số tử vi chỉ từ xoáy tóc. Ảnh chụp đỉnh đầu cần tóc khô, vén rõ, không dùng gel che xoáy.',
  },
  {
    ma: 'luu-nien-mat', ten: 'Lưu niên trên mặt theo tuổi',
    noiDung: 'Lưu niên gán mỗi tuổi một vị trí trên mặt để quan sát vùng ứng với năm hiện tại: sắc da, mụn, vết thương, nốt ruồi mới và độ đầy quanh vị trí đó. Mốc 33 tuổi ở vùng khóe, đuôi mày trái là ví dụ đã nêu. Cách dùng an toàn là tự nhắc chăm sóc vùng mặt và sức khỏe trong năm, đối chiếu với giấc ngủ, công việc và khám sức khỏe thật; không dự báo tai họa hay tài lộc chắc chắn. App nên tô sáng vị trí tuổi hiện tại kèm tuổi lân cận, ghi mức tin cậy thấp và cho người dùng tắt lớp lưu niên.',
  },
  {
    ma: 'hoa-ky-dai-han', ten: 'Hóa Kỵ và đại hạn — cảnh báo mềm',
    noiDung: 'Trong tử vi, Hóa Kỵ thường được luận là điểm dễ vướng mắc, thị phi hoặc việc phải làm lại, còn đại hạn là giai đoạn mười năm với chủ đề nổi bật. Khi đối chiếu nhân tướng, chỉ dùng như lời nhắc mềm: giai đoạn được coi là nhiều Hóa Kỵ thì nên kiểm tra giấy tờ kỹ, nói năng cẩn thận, giữ sức khỏe và tránh quyết định vội. Tuyệt đối không phán bệnh nặng, tai nạn, phá sản hay ly hôn. App phải hiện cảnh báo này dạng gợi ý quản trị rủi ro đời thường, kèm khuyến nghị gặp chuyên gia thật cho vấn đề y tế, pháp lý và tài chính.',
  },
  {
    ma: 'ung-tuong-an-toan', ten: 'Ứng tượng chủ động an toàn',
    noiDung: 'Ứng tượng chủ động là ý tưởng tự tạo một việc nhỏ, vô hại để xả bớt điều đang lo, ví dụ dọn bàn làm việc, sửa một món đồ hỏng, đi khám sức khỏe định kỳ, viết ra kế hoạch dự phòng hoặc làm một việc thiện nhỏ. Chỉ chọn hành động an toàn, hợp pháp, không gây đau, không mất tiền lớn, không làm hại người khác và không thay thế việc thật cần làm. Nếu nỗi lo liên quan bệnh, nợ, bạo lực hoặc khủng hoảng tâm lý, ứng tượng không phải cách chữa; phải tìm hỗ trợ chuyên môn và người thân tin cậy.',
  },
  {
    ma: 'thuong-dinh-chi-tiet', ten: 'Thượng Đình chi tiết: Quan Lộc, Phụ Mẫu, Dịch Mã, Phúc Đức, Mệnh',
    noiDung: 'Thượng Đình tính từ chân tóc xuống chân mày và Ấn Đường. Chính giữa trán là Quan Lộc Cung, ứng công danh và khả năng thăng tiến; vùng này đầy, phẳng, sáng thường được luận thuận, bị lõm gãy khúc hoặc lằn ngang cắt thường được nhắc là đường chức nghiệp nhiều trắc trở. Hai bên Quan Lộc là Phụ Mẫu Cung, bên trái ứng cha, bên phải ứng mẹ; hai bên cao thấp lệch nhau rõ thường được luận quan hệ hoặc sự nâng đỡ từ cha mẹ không đều. Rộng ra hai góc trán là Dịch Mã, còn gọi Thiên Di Cung, ứng đi xa và làm ăn nơi khác; vùng rộng thoáng thường được luận hợp xuất ngoại, hẹp và bị tóc che lấn thường được luận đi xa nhiều vướng mắc. Hai bên thái dương là Phúc Đức Cung, cần đầy tròn, sắc nhuận; lõm sâu thường được luận phúc lộc và sự may mắn bị giảm. Giữa hai đầu mày là Mệnh Cung thuộc Ấn Đường. Khi chụp phải vén tóc lộ trọn trán và hai góc trán, nếu không app không đọc được Dịch Mã và chân tóc.',
  },
  {
    ma: 'chan-toc-ba-mau', ten: 'Chân tóc ba mẫu: mỹ nhân tiêm, lưỡi cưa, lông măng',
    noiDung: 'Mẫu một là mỹ nhân tiêm, còn gọi mũi kim kê: chân tóc giữa trán nhọn thành mũi chỉ xuống. Mẫu hai là chân tóc cứng, cao thấp so le như lưỡi cưa. Mẫu ba là hai bên mé trán mọc lông măng ngắn, từ trẻ tới già vẫn ngắn không dài thành tóc. Truyền thống coi chân tóc tốt là mọc đều, đường viền rõ, không mũi nhọn, không lưỡi cưa, không lông măng lấn trán; chân tóc lưỡi cưa hay được liên hệ với sức khỏe và quan hệ cha mẹ nhiều biến động. Đây là luận điểm truyền thống độ tin cậy thấp, chỉ ghi nhận hình dạng đường chân tóc trên ảnh, không suy ra bệnh hay gia cảnh chắc chắn. Tóc rụng, hói, cấy tóc, tạo kiểu và tuổi tác đều làm đường chân tóc thay đổi.',
  },
  {
    ma: 'may-bay-mau-moc-34', ten: 'Lông mày bảy mẫu và mốc 34 tuổi',
    noiDung: 'Bảy mẫu hay gặp: (1) mày cao xa mắt, (2) mày thấp sát mắt, (3) đầu mày đậm đuôi mày thưa, (4) hai mày một cao một thấp, (5) mày rất đậm và nhiều sợi, (6) mày trùng điệp, sợi đan từng đoạn không đều, (7) mày gãy, đứt đoạn ở giữa. Truyền thống luận mày đầu đậm đuôi thưa là làm việc hăng lúc đầu, khó bền tới cuối, tài lộc trước 34 tuổi chưa tụ, sau 34 mới khá dần; mày thấp sát mắt hay được luận thiếu chí khí hoặc lép vế trong quan hệ; hai mày lệch cao thấp hay được liên hệ gia đình không trọn vẹn; mày trùng điệp hay được luận tình duyên nhiều mối; mày gãy hay được luận sức khỏe và vận trình gián đoạn. Tất cả chỉ là gợi ý mềm: tỉa mày, xăm mày, biểu cảm và góc chụp làm sai lệch rất mạnh, app phải hỏi người dùng mày tự nhiên hay đã can thiệp trước khi luận.',
  },
  {
    ma: 'an-duong-hai-ngon', ten: 'Ấn Đường rộng hai ngón tay',
    noiDung: 'Ấn Đường là khoảng giữa hai đầu mày, thuộc Mệnh Cung. Thước đo truyền thống lấy bề rộng khoảng hai ngón tay đặt vừa giữa hai đầu mày làm chuẩn thoáng; rộng hơn nhiều thường được luận dễ dãi, thiếu tập trung, hẹp hơn nhiều thường được luận nhỏ mọn, hay vướng tranh chấp, vận tới chậm, cưới hỏi và con cái muộn. Ấn Đường sáng, phẳng, không vân dọc cắt, không sẹo và không nốt ruồi phá thường được coi là tâm trí thoáng, phán đoán rõ. Khi đo trên ảnh, app nên chuẩn hóa theo khoảng cách hai đồng tử hoặc bề rộng mặt, không dùng số pixel tuyệt đối; người dùng cau mày, nheo mắt hoặc chụp nghiêng sẽ làm khoảng này hẹp giả tạo.',
  },
  {
    ma: 'tay-trai-minh-duong-bat-quai', ten: 'Tay trái, Minh Đường và tám cung Bát Quái',
    noiDung: 'Xem tướng tay truyền thống ưu tiên tay trái để đọc nền bẩm sinh và phúc phận gốc, tay phải để đối chiếu quá trình tự tạo; app nên chụp cả hai và ghi rõ bên. Giữa lòng bàn tay là Minh Đường, vùng lõm nhẹ ở trung tâm; Minh Đường hơi lõm, bằng phẳng, giữ được khí, đặt vật nhỏ không lăn mất thường được coi là đẹp, lồi cao hoặc lõm sâu quá đều bị luận kém. Quanh Minh Đường chia tám cung Bát Quái: Càn ở phía cổ tay dưới gò Kim Tinh, Khảm ở giữa cổ tay, Cấn ở phía đối diện dưới ngón út, Chấn ở giữa cạnh ngoài, Tốn dưới ngón út, Ly dưới ngón giữa, Khôn dưới ngón trỏ, Đoài ở cạnh trong giữa gò Kim Tinh và ngón trỏ. Định vị cung trước rồi mới luận: cung đầy, sắc nhuận, ít vân rối thường được luận thuận cho lĩnh vực của cung đó; cung lép, tối, sẹo hoặc vân cắt chằng thường được nhắc cần chú ý. Vị trí chính xác thay đổi theo hình bàn tay, app chỉ nên hiện lưới gợi ý để người dùng chỉnh lại.',
  },
  {
    ma: 'van-thien-tru-chang-chit', ten: 'Vân Thiên Trụ và vân chằng chịt',
    noiDung: 'Vân Thiên Trụ là đường dọc chạy thẳng lên giữa lòng bàn tay hướng ngón giữa, gần với đường Vận Mệnh; đường rõ, thẳng, liền, không đứt đoạn thường được luận hướng nghề nghiệp rõ, có trụ cột và khả năng đứng vững. Vân chằng chịt là nhiều đường nhỏ ngang dọc đan nhau khắp lòng bàn tay hoặc tập trung một cung; truyền thống luận người nhiều vân chằng chịt tâm tính mạnh, nhiều lo nghĩ, đời nhiều việc phải xoay xở, trong khi tay ít vân, đường chính rõ thường được luận tính đôn hậu, ít mưu mô. Không được luận xấu tuyệt đối từ mật độ vân: lao động tay, da khô, tuổi tác và tương phản ảnh đều làm vân hiện nhiều hơn. App nên đo mật độ vân phụ theo từng cung và hiện dạng chỉ số mô tả, kèm câu luận mềm.',
  },
  {
    ma: 'trang-khuyet-mong-chi-truy', ten: 'Trăng khuyết móng tay và chỉ tay như trùy',
    noiDung: 'Trăng khuyết là vùng bán nguyệt trắng ở gốc móng; trăng khuyết rõ, đều ở nhiều ngón thường được truyền thống liên hệ sức sống và tuần hoàn tốt, trăng khuyết nhỏ hoặc vắng ở nhiều ngón thường được nhắc nên chú ý nghỉ ngơi và dinh dưỡng. Đây không phải chẩn đoán y khoa: sơn móng, cắt móng sát, ánh sáng và cơ địa làm trăng khuyết khó nhìn. Chỉ tay như trùy là đầu ngón tay thon nhọn dần như mũi trùy; truyền thống luận ngón thon nhọn hợp việc khéo tay, nghệ thuật, tư duy tinh tế, trong khi đầu ngón vuông, đầy thường được luận thực tế và bền bỉ. App chụp tay cần thấy rõ gốc móng và đầu ngón, không sơn móng che trăng khuyết, ngón xòe tự nhiên không ép.',
  },
  {
    ma: 'ky-mon-bat-mon-khi-sac-than', ten: 'Kỳ Môn Bát Môn, khí sắc và thần',
    noiDung: 'Kỳ Môn Bát Môn là cách mượn tám cửa Khai, Hưu, Sinh, Thương, Đỗ, Cảnh, Tử, Kinh để gán trạng thái cát hung cho tám vùng lòng bàn tay và thời điểm xem; cửa Sinh, Khai, Hưu thường được coi là thuận, Thương, Tử, Kinh thường được coi là cần thận trọng. Trong app chỉ dùng như lớp nhãn truyền thống phụ, không thay thế việc đọc Minh Đường, tám cung và đường chính. Khí sắc là màu sắc và độ nhuận của da mặt, lòng bàn tay tại thời điểm chụp: hồng nhuận, sáng đều thường được luận khí huyết và tinh thần tốt; xám, tối, khô, loang màu thường được nhắc mệt mỏi hoặc cần chăm sóc sức khỏe. Thần là ánh mắt, độ tập trung và tư thế tổng thể. Khí sắc và thần thay đổi theo giấc ngủ, bệnh, ánh sáng, máy ảnh và tâm trạng, nên app phải ghi thời điểm chụp, cho chụp lại và không biến một ảnh mệt thành kết luận lâu dài; dấu hiệu sức khỏe bất thường phải khám thật.',
  },
  {
    ma: 'khung-luan-94-video', ten: 'Khung luận 94 video: tiên thiên, hậu thiên, lưu niên',
    noiDung: 'Tổng hợp 94 video Cổ Học Ứng Dụng HQ cho khung luận ba lớp: tiên thiên là nửa đời đầu, hậu thiên là giai đoạn sau khoảng 40 đến 50 tuổi, lưu niên là năm cụ thể và quan trọng nhất khi xem thực tế. Cùng một quẻ hay lá số đặt ở ba lớp cho kết luận khác nhau. Bốn mặt cần xét là thiên đạo, nhân gian đạo, dương trạch và chiếm bốc đồ hình. Mệnh chỉ chiếm một phần ba, nhân hòa và địa lợi chiếm hai phần ba, nên hóa giải bằng hành vi, môi trường sống và thời cơ quan trọng hơn phó mặc số mệnh.',
  },
  {
    ma: 'kinh-dich-que-chu-yeu', ten: 'Kinh Dịch: các quẻ chủ yếu và đạo xử thế',
    noiDung: 'Giải là nạn tháo gỡ, sau đại nạn nên khoan hòa. Tổn là giảm và tiết chế, việc cầu lần hai mới thành. Ích cầu tài cầu quan thuận nhưng phòng hỏa hoạn trộm cắp. Quải hợp võ quan sư phạm, quyết đoán trừ tiểu nhân quang minh. Khốn ít nói giữ tâm an chờ thời. Tiệm tiến từng bước. Phong thịnh phải kiềm chế, hiểu rõ rồi mới quyết. Ký Tế yên vị phòng họa lúc yên, Vị Tế lượng sức giữ vị trí. Thái giao hòa ngoại nhu nội cương, Bĩ hóa giải bằng lễ nghĩa rồi sang Thái.',
  },
  {
    ma: 'tu-vi-dai-han-tu-hoa', ten: 'Tử Vi: đại hạn, lưu niên và Tứ Hóa',
    noiDung: 'Luận lá số xem tam phương tứ chính, xét đại hạn mười năm trước rồi lưu niên từng năm. Mệnh tốt không bằng hạn tốt. Hóa Khoa chủ danh tiếng chuyên môn, Hóa Quyền chủ quyền lực quản lý, Hóa Lộc chủ tài lộc nguồn tiền, Hóa Kỵ chủ bế tắc kiện tụng thị phi. Qua hạn Kỵ mới nên cưới, sinh con, khởi nghiệp lớn. Đại hạn nguy hiểm là khi sát tinh hội tụ, Hóa Kỵ xung chiếu và lưu niên kích hoạt đúng cung xấu; tài tinh mạnh không tự giải tật ách.',
  },
  {
    ma: 'sat-pha-tham-chinh-tinh', ten: 'Sát Phá Tham và các chính tinh',
    noiDung: 'Thất Sát quyết liệt uy quyền, Phá Quân cô độc phá cách chọn cảm giác hơn tiền, Tham Lang đào hoa tài khí ham muốn, ở Tý Hợi mới chính đào hoa. Nhóm này hợp môi trường biến động cạnh tranh võ nghiệp. Tử Vi là đế tinh cô độc cần sao phò tá mới phát huy quyền lực. Thiên Cơ mưu lược hợp giáo viên công chức. Thái Dương võ quan hoành tài, Vũ Khúc tài tinh lớn nóng quyết nhanh, Thiên Phủ văn quan chính tài lương ổn định, Thiên Lương sứ thần giao tế, Thiên Tướng trợ thủ ôn hòa là bạn đời tốt.',
  },
  {
    ma: 'hon-nhan-phu-the-phuc-duc', ten: 'Hôn nhân: Phu Thê, Phúc Đức và Hồng Loan',
    noiDung: 'Luận hôn nhân không chỉ xem cung Phu Thê mà phải xem Phúc Đức, Thân cung và lá số cả hai người. Hồng Loan Thiên Hỉ là sao hỉ sự nhưng phải xét thời điểm hồi vận và Hóa Kỵ chiếu tới. Hợp bát tự chưa chắc hạnh phúc, còn do cung Phu Thê hai lá số và dương trạch. Vị vợ chồng trong nhà, đứng tên công ty và ngủ riêng đều được bài giảng coi là yếu tố ảnh hưởng. Cưới muộn đúng vận tốt hơn cưới sớm vào hạn Kỵ phá quân.',
  },
  {
    ma: 'tai-loc-quan-van-quy-nhan', ten: 'Tài lộc, quan vận, quý nhân, tiểu nhân',
    noiDung: 'Tài tinh phải đắc vị: tài tinh vào Tài Bạch tốt nhất, quan tinh vào Quan Lộc mới đúng chỗ. Hóa Lộc chỉ nguồn tiền, Vũ Khúc Thái Dương Tham Lang là sao tài chính chính. Đại hạn tài tốt mà lưu niên gặp Không Kiếp vẫn có thể lỗ một năm, nên quản trị theo chu kỳ dài. Quan vận mạnh khi Khoa Quyền Lộc hội đủ. Quý nhân là Thiên Khôi Thiên Việt Văn Xương Văn Khúc, cũng là mẹ và vợ trong nhiều quẻ. Tiểu nhân phòng bằng chọn người, trừ quang minh, ngăn từ mầm và pháp luật lỗi nhỏ.',
  },
  {
    ma: 'luc-than-nhan-tuong', ten: 'Lục Thần trong nhân tướng và trắc tự',
    noiDung: 'Thanh Long chủ hỉ sự hanh thông, Bạch Hổ chủ huyết quang tranh chấp, Chu Tước chủ thị phi giấy tờ, Huyền Vũ chủ trộm cắp tiểu nhân, Câu Trần chủ trì trệ dậm chân, Đằng Xà chủ lo âu quanh co. Lục Thần áp dụng đồng thời cho khuôn mặt, chữ viết, chỉ tay và địa hình: cùng một hình tượng xuất hiện ở nhiều hệ thống thì ý nghĩa cát hung tương ứng. Xem tướng phải vọng thần trước: mắt sáng tập trung, khí sắc và tư thế quan trọng hơn đo từng bộ vị rời rạc.',
  },
  {
    ma: 'hoa-giai-thien-nhan-dia', ten: 'Hóa giải: thiên văn, địa lý, nhân sự',
    noiDung: 'Hóa giải không phải bùa chú vật phẩm tràn lan. Ba phần thiên văn, địa lý, nhân sự mỗi phần một phần ba: đổi vị trí sống và làm việc, sửa hành vi, chọn đúng thời cơ mới là hóa giải thật. Gặp Khốn ít nói giữ tâm an, gặp Khảm chí thành hành động, gặp Minh Di ngoài hòa nhã trong sáng suốt, gặp Chấn tự xét lỗi trước. Đại vận xấu thì đi học nâng chuyên môn, tránh quyết định lớn, chờ qua Hóa Kỵ. Không dùng gương Bát Quái chiếu nhà đối diện hay trấn yểm hại người khác.',
  },
  {
    ma: 'phong-thuy-long-mach', ten: 'Phong thủy long mạch và la kinh',
    noiDung: 'Thành cục là thế đất bao bọc khép kín tàng phong nạp khí, dễ sinh quan lớn. Chân long phải có lai long liên tục, mạch tương sinh, kết huyệt rõ; giả long đất khô chỉ có đá xương không phát phúc lâu. Quan tinh hình mũ quan hốt đai ngọc chủ quan lộc. Thủy pháp tốt là nước uốn lượn tụ trước minh đường, nước xiết thấy đến thấy đi là tán tài theo luận cổ. Bát Sát Hoàng Tuyền và la kinh phải đối chiếu chuẩn trước khi tra cứu, transcript còn nhiễu thuật ngữ.',
  },
  {
    ma: 'muoi-hai-con-giap', ten: 'Mười hai con giáp như triết lý thời gian',
    noiDung: 'Mười hai con giáp không chỉ là công cụ bói tuổi mà là hệ phân loại thời gian, nhân cách và cách sống. Chuột đứng đầu vì giờ Tý âm cực dương sinh. Mỗi con giáp ứng một canh giờ và trạng thái sống: hổ mạnh trước bình minh, ngựa dương khí vượng giữa trưa, lợn nghỉ ngơi ban đêm. Không có mèo vì mèo vào Trung Quốc muộn sau khi hệ thống định hình. Câu hỏi ứng dụng là bạn sống thành hình mẫu con giáp nào: chuột nhanh nhạy, trâu bền bỉ, hổ quyết đoán, thỏ mềm mỏng, ngựa có phương hướng, lợn biết dừng đúng lúc.',
  },
];

export function huongDanTuongByMa(ma) {
  return HUONG_DAN_TUONG.find(x => x.ma === ma) || null;
}
