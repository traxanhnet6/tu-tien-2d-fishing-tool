// Dữ liệu bài học Kinh Dịch cho tab Học.
// Toàn bộ lời giảng do app tự soạn bằng tiếng Việt đời thường, tham khảo các sách
// nhập môn/đại cương/diễn giảng trong thư mục Drive TÀI LIỆU TAROT của Bui
// (Kinh Dịch Trọn Bộ, Kinh Dịch Đoán 384 Quẻ, Mai Hoa Dịch Số, Tăng Sang Bốc Dịch,
// Bát Tự Nhập Môn) — không chép nguyên văn lời giải của sách hiện đại.
// Kinh văn cổ (quẻ từ, hào từ) thuộc phạm vi công cộng, tra ở tab Tra cứu.
//
// Mỗi bài: { id, tieuDe, gioiThieu, muc: [{tieuDe, noiDung}],
//            tracNghiem: [{cauHoi, luaChon[4], dung (chỉ số đáp án đúng), giaiThich}],
//            thucHanh: null | 'gieo-xu' | 'doc-que' | 'mai-hoa-so' }

export const LESSONS = [
  {
    id: 'am-duong',
    tieuDe: 'Bài 1. Âm dương — hai mặt của mọi việc',
    gioiThieu: 'Kinh Dịch bắt đầu từ một ý rất đơn giản: mọi việc đều có hai mặt đối lập mà nương nhau. Hiểu âm dương là hiểu viên gạch đầu tiên.',
    muc: [
      {
        tieuDe: 'Âm và dương là gì?',
        noiDung: 'Dương là mặt sáng, mạnh, chủ động, đi lên: ngày, nóng, cứng, tiến tới. Âm là mặt tối, mềm, tiếp nhận, đi xuống: đêm, lạnh, mềm, lùi lại. Hai mặt không tách rời: trong ngày có lúc râm mát (âm trong dương), trong đêm có ánh trăng (dương trong âm). Khi âm cực thịnh thì dương bắt đầu sinh, và ngược lại — đó là lý do mọi việc đều biến đổi, không đứng yên mãi.',
      },
      {
        tieuDe: 'Vạch liền và vạch đứt',
        noiDung: 'Trong Kinh Dịch, dương vẽ bằng một vạch liền (—), âm vẽ bằng một vạch đứt (– –). Vạch liền gọi là hào dương, vạch đứt gọi là hào âm. Chỉ với hai loại vạch này, người xưa xếp thành 8 quẻ đơn, rồi 64 quẻ kép — toàn bộ hệ thống Kinh Dịch đều dựng từ hai vạch đó.',
      },
      {
        tieuDe: 'Áp dụng vào việc xem quẻ',
        noiDung: 'Khi gieo quẻ, mỗi hào bạn nhận được hoặc là âm hoặc là dương. Hào dương ở vị trí lẻ (1, 3, 5) và hào âm ở vị trí chẵn (2, 4, 6) được coi là "đắc vị" — đúng chỗ, thuận. Ngược lại là "thất vị" — lệch chỗ, cần cẩn thận. Bạn sẽ gặp lại điều này ở bài đọc quẻ.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Hào dương được vẽ bằng vạch nào?',
        luaChon: ['Vạch đứt', 'Vạch liền', 'Vạch chéo', 'Hai vạch ngắn chồng nhau'],
        dung: 1,
        giaiThich: 'Dương = vạch liền (—), âm = vạch đứt (– –).',
      },
      {
        cauHoi: 'Điều nào đúng về âm dương?',
        luaChon: ['Âm và dương tách rời hẳn nhau', 'Dương luôn tốt, âm luôn xấu', 'Hai mặt nương nhau, cực thịnh thì chuyển hóa', 'Âm dương chỉ có trong tự nhiên'],
        dung: 2,
        giaiThich: 'Âm dương không tốt/xấu tuyệt đối; chúng nương nhau và khi một mặt cực thịnh thì mặt kia bắt đầu sinh.',
      },
      {
        cauHoi: 'Hào âm ở vị trí nào được coi là đắc vị (đúng chỗ)?',
        luaChon: ['Vị trí lẻ 1, 3, 5', 'Vị trí chẵn 2, 4, 6', 'Vị trí 1 và 6', 'Vị trí nào cũng được'],
        dung: 1,
        giaiThich: 'Âm đắc vị ở vị trí chẵn, dương đắc vị ở vị trí lẻ.',
      },
    ],
    thucHanh: null,
  },
  {
    id: 'bat-quai',
    tieuDe: 'Bài 2. Bát quái — 8 quẻ đơn',
    gioiThieu: 'Ba vạch âm/dương xếp chồng lên nhau tạo thành một quẻ đơn. Ba vạch, mỗi vạch 2 khả năng, cho đúng 8 quẻ đơn gọi là bát quái. Đây là 8 "chữ cái" để ghép thành 64 quẻ.',
    muc: [
      {
        tieuDe: 'Tám quẻ đơn và hình tượng',
        noiDung: 'Càn (trời, 3 vạch liền): mạnh mẽ, sáng tạo. Khôn (đất, 3 vạch đứt): mềm mại, nâng đỡ. Chấn (sấm): chuyển động, khởi phát. Tốn (gió): thấm nhuần dần, linh hoạt. Khảm (nước): hiểm trở nhưng chảy không ngừng. Ly (lửa): sáng rõ, bám vào điều đúng. Cấn (núi): dừng lại, vững chãi. Đoài (đầm): vui vẻ, giao tiếp. Mỗi quẻ đơn còn gắn với một hành ngũ hành: Càn và Đoài thuộc Kim, Chấn và Tốn thuộc Mộc, Khảm thuộc Thủy, Ly thuộc Hỏa, Cấn và Khôn thuộc Thổ.',
      },
      {
        tieuDe: 'Thứ tự Tiên Thiên (số của quẻ đơn)',
        noiDung: 'Người xưa đánh số 8 quẻ đơn theo thứ tự Tiên Thiên: Càn 1, Đoài 2, Ly 3, Chấn 4, Tốn 5, Khảm 6, Cấn 7, Khôn 8. Số này dùng khi lập quẻ Mai Hoa: lấy số chia cho 8, dư bao nhiêu thì ứng quẻ đơn bấy nhiêu (dư 0 tính là 8). Bạn sẽ thực hành ở bài Mai Hoa.',
      },
      {
        tieuDe: 'Ghép hai quẻ đơn thành quẻ kép',
        noiDung: 'Chồng một quẻ đơn lên trên một quẻ đơn khác ta được quẻ kép 6 hào: quẻ dưới gọi là nội quái (bên trong, mình), quẻ trên gọi là ngoại quái (bên ngoài, hoàn cảnh). 8 × 8 = 64 quẻ kép — đó là 64 quẻ của Kinh Dịch. Ví dụ: Càn trên Càn dưới là quẻ Càn (thuần trời); Khôn trên Càn dưới là quẻ Thái (đất ở trên trời ở dưới — giao hòa, hanh thông).',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Quẻ đơn nào tượng trưng cho trời?',
        luaChon: ['Khôn', 'Càn', 'Ly', 'Khảm'],
        dung: 1,
        giaiThich: 'Càn là trời (3 vạch liền), Khôn là đất (3 vạch đứt).',
      },
      {
        cauHoi: 'Quẻ kép gồm mấy hào?',
        luaChon: ['3 hào', '4 hào', '6 hào', '8 hào'],
        dung: 2,
        giaiThich: 'Quẻ kép = 2 quẻ đơn chồng nhau, mỗi quẻ đơn 3 hào, tổng 6 hào.',
      },
      {
        cauHoi: 'Trong thứ tự Tiên Thiên, quẻ Khôn mang số mấy?',
        luaChon: ['Số 1', 'Số 5', 'Số 7', 'Số 8'],
        dung: 3,
        giaiThich: 'Thứ tự Tiên Thiên: Càn 1, Đoài 2, Ly 3, Chấn 4, Tốn 5, Khảm 6, Cấn 7, Khôn 8.',
      },
    ],
    thucHanh: null,
  },
  {
    id: 'ngu-hanh',
    tieuDe: 'Bài 3. Ngũ hành — sinh và khắc',
    gioiThieu: 'Ngũ hành là 5 loại khí: Kim, Mộc, Thủy, Hỏa, Thổ. Chúng nuôi nhau (tương sinh) và chế nhau (tương khắc). Hiểu hai vòng này là hiểu được vì sao quẻ này hợp việc này mà không hợp việc kia.',
    muc: [
      {
        tieuDe: 'Vòng tương sinh (nuôi nhau)',
        noiDung: 'Mộc sinh Hỏa (củi cháy thành lửa), Hỏa sinh Thổ (lửa cháy thành tro đất), Thổ sinh Kim (đất chứa quặng kim loại), Kim sinh Thủy (kim loại nung chảy thành dạng lỏng như nước, theo quan niệm cổ), Thủy sinh Mộc (nước nuôi cây). Hành sinh ra mình gọi là "mẹ", hành mình sinh ra gọi là "con". Gặp hành mẹ là được nâng đỡ.',
      },
      {
        tieuDe: 'Vòng tương khắc (chế nhau)',
        noiDung: 'Mộc khắc Thổ (rễ cây xới đất), Thổ khắc Thủy (đất đắp đê ngăn nước), Thủy khắc Hỏa (nước dập lửa), Hỏa khắc Kim (lửa nung chảy kim loại), Kim khắc Mộc (dao rìu chặt cây). Bị khắc không hẳn là xấu: khắc vừa phải là rèn giũa, khắc quá mạnh mới thành hại. Khi luận quẻ, người ta xem hành của quẻ chính sinh hay khắc hành của việc hỏi.',
      },
      {
        tieuDe: 'Ngũ hành trong quẻ và trong bát tự',
        noiDung: 'Mỗi quẻ đơn mang một hành, nên quẻ kép có hai hành (trên và dưới) sinh khắc nhau — app đã tự tính ở bước 2 của phần suy diễn. Trong bát tự (lá số ngày giờ sinh), mỗi chữ can chi cũng mang một hành; đếm xem hành nào nhiều, hành nào thiếu để biết mình vượng hay nhược. Bạn sẽ học bát tự ở bài cuối.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Hành nào sinh ra Hỏa?',
        luaChon: ['Kim', 'Thủy', 'Mộc', 'Thổ'],
        dung: 2,
        giaiThich: 'Mộc sinh Hỏa: củi cháy thành lửa.',
      },
      {
        cauHoi: 'Thủy khắc hành nào?',
        luaChon: ['Hỏa', 'Kim', 'Mộc', 'Thổ'],
        dung: 0,
        giaiThich: 'Thủy khắc Hỏa: nước dập lửa.',
      },
      {
        cauHoi: 'Hành "mẹ" của Kim là hành nào (hành sinh ra Kim)?',
        luaChon: ['Mộc', 'Thổ', 'Hỏa', 'Thủy'],
        dung: 1,
        giaiThich: 'Thổ sinh Kim: đất chứa quặng kim loại, nên Thổ là mẹ của Kim.',
      },
    ],
    thucHanh: null,
  },
  {
    id: 'hao-va-que',
    tieuDe: 'Bài 4. Hào và quẻ — cách xếp 6 hào',
    gioiThieu: 'Một quẻ có 6 hào xếp từ dưới lên. Hào dưới cùng là hào 1 (Sơ), trên cùng là hào 6 (Thượng). Biết cách đọc thứ tự hào là bước đầu để đọc được quẻ.',
    muc: [
      {
        tieuDe: 'Thứ tự hào từ dưới lên',
        noiDung: 'Quẻ luôn xếp từ dưới lên trên: hào 1 ở dưới cùng (gọi là Sơ), rồi hào 2, 3, 4, 5, và hào 6 trên cùng (gọi là Thượng). Ba hào dưới (1-3) là nội quái — phía mình, bên trong. Ba hào trên (4-6) là ngoại quái — hoàn cảnh, phía bên kia. Hào 2 và hào 5 là hai hào "trung" (ở giữa mỗi quái), thường quan trọng vì ở vị trí cân bằng.',
      },
      {
        tieuDe: 'Hào động là gì?',
        noiDung: 'Khi gieo quẻ bằng 3 đồng xu, mỗi hào nhận một con số: 6 (lão âm), 7 (thiếu dương), 8 (thiếu âm), 9 (lão dương). Hào 7 và 8 là hào tĩnh — giữ nguyên. Hào 6 và 9 là hào động — hào "già" sắp biến thành hào ngược lại: lão dương (9) biến thành âm, lão âm (6) biến thành dương. Hào động chỉ điểm thay đổi của việc bạn hỏi, là phần quan trọng nhất khi đọc quẻ.',
      },
      {
        tieuDe: 'Quẻ biến',
        noiDung: 'Đổi tất cả hào động thành hào ngược lại, ta được quẻ biến (quẻ chi). Quẻ chính nói tình hình hiện tại, quẻ biến nói xu hướng sẽ thành. Không có hào động nào thì không có quẻ biến — việc đang yên, đọc quẻ chính là đủ. Có nhiều hào động thì việc đang biến chuyển mạnh.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Hào 1 nằm ở đâu trong quẻ?',
        luaChon: ['Trên cùng', 'Dưới cùng', 'Ở giữa', 'Bên trái'],
        dung: 1,
        giaiThich: 'Quẻ xếp từ dưới lên: hào 1 (Sơ) ở dưới cùng, hào 6 (Thượng) ở trên cùng.',
      },
      {
        cauHoi: 'Số nào là hào động khi gieo 3 đồng xu?',
        luaChon: ['7 và 8', '6 và 9', 'Chỉ số 9', 'Chỉ số 6'],
        dung: 1,
        giaiThich: '6 (lão âm) và 9 (lão dương) là hào động; 7 và 8 là hào tĩnh.',
      },
      {
        cauHoi: 'Quẻ biến cho biết điều gì?',
        luaChon: ['Tình hình hiện tại', 'Việc đã qua', 'Xu hướng việc sẽ thành', 'Tên của quẻ chính'],
        dung: 2,
        giaiThich: 'Quẻ chính = hiện tại, quẻ biến = xu hướng tương lai sau khi hào động biến đổi.',
      },
    ],
    thucHanh: null,
  },
  {
    id: 'gieo-ba-xu',
    tieuDe: 'Bài 5. Lập quẻ bằng 3 đồng xu',
    gioiThieu: 'Cách lập quẻ cổ điển và dễ nhất: gieo 3 đồng xu 6 lần. Bài này hướng dẫn từng bước, rồi bạn thực hành gieo thử ngay trong app.',
    muc: [
      {
        tieuDe: 'Chuẩn bị và cách tính điểm',
        noiDung: 'Chuẩn bị 3 đồng xu giống nhau. Quy ước: mặt ngửa (mặt có chữ/hình) tính 3 điểm, mặt sấp tính 2 điểm. Gieo cả 3 đồng cùng lúc, cộng điểm: 3 đồng ngửa = 9 (lão dương, hào động), 2 ngửa 1 sấp = 8 (thiếu âm, tĩnh), 1 ngửa 2 sấp = 7 (thiếu dương, tĩnh), 3 đồng sấp = 6 (lão âm, hào động). Gieo 6 lần, lần đầu là hào 1 (dưới cùng), lần cuối là hào 6 (trên cùng).',
      },
      {
        tieuDe: 'Nguyên tắc khi gieo',
        noiDung: 'Nghĩ rõ một câu hỏi cụ thể trước khi gieo (ví dụ: "Tháng này có nên đổi việc không?" thay vì hỏi chung chung). Gieo trong lúc tâm tĩnh, một việc chỉ gieo một lần trong ngày — gieo đi gieo lại cùng một việc thì quẻ mất linh. Ghi lại 6 con số theo thứ tự từ dưới lên.',
      },
      {
        tieuDe: 'Ví dụ một lần gieo',
        noiDung: 'Giả sử 6 lần gieo cho điểm lần lượt: 7, 8, 9, 7, 7, 8. Hào 1 = 7 (dương tĩnh), hào 2 = 8 (âm tĩnh), hào 3 = 9 (dương động), hào 4 = 7 (dương tĩnh), hào 5 = 7 (dương tĩnh), hào 6 = 8 (âm tĩnh). Ba hào dưới: dương, âm, dương = quẻ Ly (lửa). Ba hào trên: dương, dương, âm = quẻ Đoài (đầm). Quẻ chính là Đoài trên Ly dưới — quẻ Cách. Hào 3 động nên quẻ biến đổi hào 3 thành âm: ba hào dưới thành dương, âm, âm = Chấn (sấm); quẻ biến là Đoài trên Chấn dưới — quẻ Tùy. Giờ bạn hãy tự gieo thử ở phần thực hành bên dưới.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Gieo 3 đồng xu được 2 mặt ngửa, 1 mặt sấp thì tổng điểm là mấy?',
        luaChon: ['6', '7', '8', '9'],
        dung: 2,
        giaiThich: 'Ngửa = 3, sấp = 2. Hai ngửa một sấp: 3 + 3 + 2 = 8 (thiếu âm, hào tĩnh).',
      },
      {
        cauHoi: 'Lần gieo đầu tiên ứng với hào nào?',
        luaChon: ['Hào 6 trên cùng', 'Hào 1 dưới cùng', 'Hào 3 ở giữa', 'Hào nào cũng được'],
        dung: 1,
        giaiThich: 'Gieo từ dưới lên: lần đầu là hào 1, lần cuối là hào 6.',
      },
      {
        cauHoi: 'Nguyên tắc nào đúng khi gieo quẻ?',
        luaChon: ['Gieo nhiều lần lấy quẻ đẹp nhất', 'Một việc gieo một lần, hỏi rõ ràng', 'Hỏi càng chung chung càng tốt', 'Gieo lúc đang vội cũng được'],
        dung: 1,
        giaiThich: 'Một việc một lần gieo, câu hỏi cụ thể, tâm tĩnh — gieo lại nhiều lần thì quẻ mất linh.',
      },
    ],
    thucHanh: 'gieo-xu',
  },
  {
    id: 'doc-que',
    tieuDe: 'Bài 6. Cách đọc quẻ từng bước',
    gioiThieu: 'Có quẻ rồi thì đọc thế nào? Bài này dạy trình tự đọc quẻ: quẻ chính → hào động → quẻ biến → kết luận. Đây cũng là trình tự phần suy diễn của app đang dùng.',
    muc: [
      {
        tieuDe: 'Bước 1: Đọc quẻ chính',
        noiDung: 'Xem tên quẻ và ý nghĩa tổng thể của nó (app hiện sẵn ở tab Tra cứu). Quẻ chính nói tình hình hiện tại của việc bạn hỏi. Đồng thời xem ngũ hành hai quái trên/dưới sinh khắc nhau thế nào: quái dưới (mình) được quái trên (hoàn cảnh) sinh là được nâng đỡ; bị khắc là đang chịu áp lực.',
      },
      {
        tieuDe: 'Bước 2: Đọc hào động',
        noiDung: 'Hào động là điểm then chốt. Đọc lời hào từ của hào động (dịch nghĩa ở tab Tra cứu) — nó nói cụ thể điều gì sắp thay đổi và nên ứng xử ra sao. Một hào động: đọc kỹ hào đó. Hai hào động: hào trên quan trọng hơn. Ba hào động trở lên: việc biến chuyển lớn, chú ý thêm quẻ biến. Không có hào động: đọc quẻ chính là đủ.',
      },
      {
        tieuDe: 'Bước 3: Đọc quẻ biến và kết luận',
        noiDung: 'Quẻ biến cho biết việc sẽ đi về đâu. Nếu quẻ chính tốt mà quẻ biến xấu: đang thuận nhưng về sau cần đề phòng. Quẻ chính khó mà quẻ biến tốt: khó trước dễ sau, kiên nhẫn sẽ qua. Cuối cùng, đối chiếu với chủ đề bạn hỏi (công việc, tài lộc...) và rút ra việc nên làm, nên tránh. Ở phần thực hành, app sẽ gieo một quẻ và dẫn bạn đọc từng bước như trên.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Khi đọc quẻ, phần nào chỉ điểm thay đổi của việc?',
        luaChon: ['Tên quẻ', 'Hào động', 'Hào tĩnh', 'Số thứ tự quẻ'],
        dung: 1,
        giaiThich: 'Hào động là hào sắp biến đổi — điểm thay đổi then chốt của việc.',
      },
      {
        cauHoi: 'Quẻ chính khó khăn nhưng quẻ biến tốt thì hiểu thế nào?',
        luaChon: ['Việc hỏng hẳn', 'Khó trước dễ sau, kiên nhẫn sẽ qua', 'Không nên làm gì nữa', 'Quẻ sai, gieo lại'],
        dung: 1,
        giaiThich: 'Quẻ chính = hiện tại khó, quẻ biến = xu hướng tốt dần: khó trước dễ sau.',
      },
      {
        cauHoi: 'Không có hào động nào thì đọc quẻ ra sao?',
        luaChon: ['Gieo lại quẻ khác', 'Đọc quẻ biến', 'Đọc quẻ chính là đủ', 'Không đọc được'],
        dung: 2,
        giaiThich: 'Không hào động thì không có quẻ biến; việc đang yên, đọc quẻ chính là đủ.',
      },
    ],
    thucHanh: 'doc-que',
  },
  {
    id: 'mai-hoa',
    tieuDe: 'Bài 7. Mai Hoa Dịch Số cơ bản',
    gioiThieu: 'Mai Hoa Dịch Số là cách lập quẻ không cần gieo xu: lấy số từ giờ giấc, con số bạn nghĩ đến, hoặc vật bạn nhìn thấy để tính ra quẻ. Nhanh và hợp khi muốn xem việc ngay lúc đó.',
    muc: [
      {
        tieuDe: 'Nguyên tắc chung: số chia 8 lấy quẻ đơn',
        noiDung: 'Lấy một con số bất kỳ chia cho 8, phần dư ứng với quẻ đơn theo thứ tự Tiên Thiên (Càn 1, Đoài 2, Ly 3, Chấn 4, Tốn 5, Khảm 6, Cấn 7, Khôn 8; dư 0 tính là 8). Cần hai số: số thứ nhất làm quẻ trên, số thứ hai làm quẻ dưới. Cộng hai số chia cho 6, dư bao nhiêu thì hào bấy nhiêu là hào động (dư 0 tính là 6).',
      },
      {
        tieuDe: 'Ba cách lấy số thường dùng',
        noiDung: 'Theo giờ: cộng số năm (theo địa chi), tháng, ngày âm lịch làm quẻ trên; cộng thêm giờ làm quẻ dưới. Theo số: hai con số bạn chợt nghĩ đến hoặc nhìn thấy (biển số xe, số nhà...). Theo vật: đếm số lượng vật làm quẻ trên, số nét chữ của tên vật làm quẻ dưới. Cả ba cách app đều đã tính sẵn ở tab Lập quẻ.',
      },
      {
        tieuDe: 'Ví dụ tính tay',
        noiDung: 'Bạn nghĩ đến hai số 7 và 12. Số 7 chia 8 dư 7 → quẻ trên là Cấn (núi). Số 12 chia 8 dư 4 → quẻ dưới là Chấn (sấm). Quẻ chính: Cấn trên Chấn dưới. Tổng hai số 19 chia 6 dư 1 → hào 1 động. Đổi hào 1 (dương của Chấn) thành âm: quẻ dưới thành Khôn, quẻ biến là Cấn trên Khôn. Hãy thử nhập hai số của bạn ở phần thực hành.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Số 13 chia 8 dư 5 ứng với quẻ đơn nào?',
        luaChon: ['Ly', 'Chấn', 'Tốn', 'Khảm'],
        dung: 2,
        giaiThich: 'Thứ tự Tiên Thiên số 5 là Tốn (gió).',
      },
      {
        cauHoi: 'Hào động trong Mai Hoa tính bằng cách nào?',
        luaChon: ['Tổng hai số chia 6 lấy dư', 'Số lớn chia 8 lấy dư', 'Đếm số nét chữ', 'Theo giờ gieo'],
        dung: 0,
        giaiThich: 'Cộng hai số, chia 6, dư bao nhiêu thì hào bấy nhiêu động (dư 0 tính là 6).',
      },
      {
        cauHoi: 'Số chia 8 dư 0 thì ứng quẻ đơn nào?',
        luaChon: ['Càn (số 1)', 'Khôn (số 8)', 'Không có quẻ', 'Tính lại số khác'],
        dung: 1,
        giaiThich: 'Dư 0 tính là 8 — quẻ Khôn.',
      },
    ],
    thucHanh: 'mai-hoa-so',
  },
  {
    id: 'luc-hao',
    tieuDe: 'Bài 8. Lục hào nạp giáp cơ bản',
    gioiThieu: 'Lục hào nạp giáp là cách "gắn nhãn" cho từng hào: mỗi hào được gắn một can chi, một hành, và một lục thân. Nhờ đó, thay vì chỉ đọc lời quẻ chung chung, bạn biết hào nào đại diện cho mình, hào nào là tiền bạc, hào nào là đối thủ.',
    muc: [
      {
        tieuDe: 'Nạp giáp: gắn can chi vào hào',
        noiDung: 'Mỗi quẻ thuộc một "cung" (một trong 8 quẻ đơn thuần, ví dụ quẻ Càn thuộc cung Càn). Theo quy tắc cố định, 6 hào của quẻ được gắn 6 cặp can chi (như Giáp Tý, Bính Dần...). Mỗi cặp can chi mang một hành ngũ hành. App đã tính sẵn bảng này — bạn xem ở mục Lục Hào trong tab Tra cứu hoặc khi lập quẻ.',
      },
      {
        tieuDe: 'Lục thân: quan hệ của hào với mình',
        noiDung: 'So hành của hào với hành của cung quẻ: cùng hành là Huynh Đệ (anh em, bạn bè, đối thủ ngang hàng); hành sinh ra cung là Phụ Mẫu (cha mẹ, giấy tờ, nhà cửa); hành được cung sinh ra là Tử Tôn (con cháu, phúc đức, thuốc men); hành khắc cung là Quan Quỷ (công việc, cấp trên, bệnh tật); hành bị cung khắc là Thê Tài (tiền bạc, vợ/chồng). Muốn hỏi việc gì thì tìm hào lục thân tương ứng mà xem nó vượng hay suy.',
      },
      {
        tieuDe: 'Hào Thế và hào Ứng',
        noiDung: 'Mỗi quẻ có một hào Thế — đại diện cho chính bạn (người hỏi), và một hào Ứng — đại diện cho phía bên kia (đối tác, đối thủ, việc được hỏi). Thế và Ứng luôn cách nhau 3 hào. Xem quan hệ ngũ hành giữa Thế và Ứng (sinh nhau hay khắc nhau) cho biết hai phía hợp hay xung. Ví dụ Thế sinh Ứng: mình cho đi nhiều hơn nhận lại; Ứng sinh Thế: được phía kia nâng đỡ.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Hào có hành khắc hành của cung quẻ là lục thân nào?',
        luaChon: ['Huynh Đệ', 'Phụ Mẫu', 'Quan Quỷ', 'Tử Tôn'],
        dung: 2,
        giaiThich: 'Hành khắc cung = Quan Quỷ (công việc, cấp trên, bệnh tật).',
      },
      {
        cauHoi: 'Muốn hỏi về tiền bạc thì xem hào lục thân nào?',
        luaChon: ['Thê Tài', 'Phụ Mẫu', 'Huynh Đệ', 'Tử Tôn'],
        dung: 0,
        giaiThich: 'Thê Tài là hào tiền bạc (và vợ/chồng).',
      },
      {
        cauHoi: 'Hào Thế đại diện cho ai?',
        luaChon: ['Đối thủ', 'Chính người hỏi', 'Cha mẹ', 'Con cháu'],
        dung: 1,
        giaiThich: 'Thế = mình (người hỏi), Ứng = phía bên kia.',
      },
    ],
    thucHanh: null,
  },
  {
    id: 'bat-tu',
    tieuDe: 'Bài 9. Bát tự cơ bản — tứ trụ ngày giờ sinh',
    gioiThieu: 'Bát tự là lá số gồm 8 chữ, lấy từ năm, tháng, ngày, giờ sinh của bạn. Đây là nền để xem mệnh lâu dài, khác với gieo quẻ là xem từng việc cụ thể.',
    muc: [
      {
        tieuDe: 'Tứ trụ: bốn cột can chi',
        noiDung: 'Năm sinh, tháng sinh, ngày sinh, giờ sinh — mỗi cột gồm 1 Thiên Can (10 can: Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý) và 1 Địa Chi (12 chi: Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi), tổng 8 chữ nên gọi là bát tự. Cột năm đổi theo Lập Xuân (khoảng 4/2) chứ không theo Tết Nguyên Đán. App tự tính ở tab Bát tự.',
      },
      {
        tieuDe: 'Nhật chủ và ngũ hành trong lá số',
        noiDung: 'Can của ngày sinh gọi là nhật chủ — đại diện cho chính bạn, mang một hành (ví dụ nhật chủ Giáp là hành Mộc). Đếm 8 chữ xem hành nào nhiều, hành nào ít: nhiều chữ cùng hành với nhật chủ hoặc sinh cho nhật chủ thì nhật chủ vượng (khỏe, tự lập); ít thì nhật chủ nhược (cần được nâng đỡ). Hành còn thiếu thường là hành nên bổ sung trong sinh hoạt (màu sắc, hướng, nghề nghiệp).',
      },
      {
        tieuDe: 'Nạp âm năm sinh',
        noiDung: 'Mỗi cặp can chi năm sinh ứng với một nạp âm (ví dụ Giáp Tý là Hải Trung Kim — vàng trong biển). Nạp âm cho biết hành bản mệnh theo năm sinh, hay dùng khi xem tuổi hợp (tam hợp, lục hợp, lục xung) ở mục Thêm của app. Luận bát tự sâu hơn còn có đại vận (chu kỳ 10 năm) và thập thần — ngoài phạm vi bài cơ bản này.',
      },
    ],
    tracNghiem: [
      {
        cauHoi: 'Bát tự gồm mấy cột?',
        luaChon: ['2 cột', '3 cột', '4 cột', '6 cột'],
        dung: 2,
        giaiThich: 'Tứ trụ = 4 cột: năm, tháng, ngày, giờ — mỗi cột 2 chữ, tổng 8 chữ.',
      },
      {
        cauHoi: 'Nhật chủ là gì?',
        luaChon: ['Can của năm sinh', 'Can của ngày sinh', 'Chi của giờ sinh', 'Hành nhiều nhất'],
        dung: 1,
        giaiThich: 'Nhật chủ = Thiên Can của ngày sinh, đại diện cho chính mình.',
      },
      {
        cauHoi: 'Cột năm trong bát tự đổi vào thời điểm nào?',
        luaChon: ['Tết Nguyên Đán', 'Lập Xuân (khoảng 4/2)', 'Ngày 1/1 dương lịch', 'Rằm tháng Giêng'],
        dung: 1,
        giaiThich: 'Bát tự tính năm theo tiết Lập Xuân, không theo Tết Nguyên Đán.',
      },
    ],
    thucHanh: null,
  },
];

export function lessonById(id) {
  return LESSONS.find(l => l.id === id) || null;
}
