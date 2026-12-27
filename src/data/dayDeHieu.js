// Dạy dễ hiểu: mỗi bài học có 1 câu chốt, 1 ví dụ đời thường, 1 mẹo nhớ
// và giải thích từ khó bằng lời thường. App tự soạn, không chép sách.
export const DAY_DE_HIEU = {
  'am-duong': {
    motCau: 'Mọi việc đều có hai mặt: mặt mạnh đi tới (dương) và mặt mềm lùi lại (âm), hai mặt luôn đi cùng nhau.',
    viDu: 'Như đạp xe: chân đạp là dương (tiến), tay giữ thăng bằng là âm (giữ). Thiếu một bên là ngã.',
    nho: 'Nhớ nhanh: liền = dương = tiến, đứt = âm = lùi.',
    tuKho: [['Hào dương', 'vạch liền, mặt mạnh'], ['Hào âm', 'vạch đứt, mặt mềm'], ['Đắc vị', 'đứng đúng chỗ của mình']],
  },
  'bat-quai': {
    motCau: 'Bát quái là 8 hình cơ bản, mỗi hình gồm 3 vạch, tượng trưng cho 8 hiện tượng trong trời đất.',
    viDu: 'Như 8 chữ cái đầu tiên: ghép 2 hình lại là ra 64 quẻ, giống ghép chữ thành từ.',
    nho: 'Càn trời, Khôn đất, Chấn sấm, Tốn gió, Khảm nước, Ly lửa, Cấn núi, Đoài đầm.',
    tuKho: [['Quẻ đơn', 'hình 3 vạch'], ['Quẻ kép', '2 hình chồng nhau thành 6 vạch']],
  },
  'ngu-hanh': {
    motCau: 'Ngũ hành là 5 chất Kim, Mộc, Thủy, Hỏa, Thổ; chúng nuôi nhau theo vòng sinh và kìm nhau theo vòng khắc.',
    viDu: 'Như nấu ăn: nước (Thủy) nuôi cây (Mộc), cây cháy sinh lửa (Hỏa), lửa đốt thành tro đất (Thổ).',
    nho: 'Sinh: Thủy→Mộc→Hỏa→Thổ→Kim→Thủy. Khắc: Thủy dập Hỏa, Hỏa nung Kim.',
    tuKho: [['Tương sinh', 'nuôi nhau, giúp nhau lớn'], ['Tương khắc', 'kìm nhau, giữ cân bằng']],
  },
  'hao-va-que': {
    motCau: 'Một quẻ có 6 hào xếp chồng từ dưới lên; đọc quẻ là đọc từ hào 1 ở đáy tới hào 6 ở đỉnh.',
    viDu: 'Như ngôi nhà 6 tầng: tầng 1 là nền móng, tầng 6 là mái; việc mới bắt đầu ở dưới, kết thúc ở trên.',
    nho: 'Đếm hào từ dưới lên, không đếm từ trên xuống.',
    tuKho: [['Hào động', 'hào đang biến, điểm mấu chốt của quẻ'], ['Quẻ biến', 'quẻ mới sau khi hào động đổi mặt']],
  },
  'gieo-ba-xu': {
    motCau: 'Gieo 3 đồng xu 6 lần, mỗi lần được 1 hào; mặt chữ tính 3, mặt sau tính 2, cộng lại ra 6, 7, 8 hoặc 9.',
    viDu: 'Như tung xúc xắc 6 lượt để vẽ dần một bức tranh 6 nét, nét đầu tiên vẽ ở dưới cùng.',
    nho: '6 và 9 là hào động (sẽ biến), 7 và 8 là hào yên.',
    tuKho: [['Lão âm 6', 'âm già, sắp biến thành dương'], ['Lão dương 9', 'dương già, sắp biến thành âm']],
  },
  'doc-que': {
    motCau: 'Đọc quẻ theo thứ tự: xem quẻ chính nói tình hình, hào động nói điểm mấu chốt, quẻ biến nói xu hướng sắp tới.',
    viDu: 'Như xem dự báo thời tiết: hôm nay thế nào, chỗ nào sắp đổi, ngày mai ra sao.',
    nho: 'Chính = hiện tại, động = mấu chốt, biến = tương lai gần.',
    tuKho: [['Quẻ chủ', 'quẻ gieo được đầu tiên'], ['Hào từ', 'lời giảng cho từng hào']],
  },
  'mai-hoa': {
    motCau: 'Mai Hoa lấy số quanh mình (giờ, ngày, số đếm được) chia cho 8 để ra quẻ, không cần gieo xu.',
    viDu: 'Như nhìn đồng hồ và biển số xe rồi suy ra một hình; số nào cũng thành quẻ được.',
    nho: 'Chia 8 lấy dư ra quẻ, chia 6 lấy dư ra hào động.',
    tuKho: [['Thể', 'mình, phía chủ'], ['Dụng', 'việc hoặc người đối diện']],
  },
  'luc-hao': {
    motCau: 'Lục hào gắn mỗi hào với một hành và một vai (cha mẹ, anh em, vợ chồng, con cái, quan quỷ) để xem việc cụ thể.',
    viDu: 'Như chia đội bóng: mỗi cầu thủ một vị trí, nhìn vị trí liên quan tới câu hỏi là biết mạnh yếu.',
    nho: 'Hỏi tiền xem thê tài, hỏi việc xem quan quỷ, hỏi con xem tử tôn.',
    tuKho: [['Nạp giáp', 'gắn can chi vào từng hào'], ['Lục thân', '6 vai quan hệ trong quẻ'], ['Dụng thần', 'hào đại diện cho việc đang hỏi']],
  },
  'bat-tu': {
    motCau: 'Bát tự là 8 chữ can chi của năm, tháng, ngày, giờ sinh; nhìn 8 chữ biết mình mạnh hành nào, thiếu hành nào.',
    viDu: 'Như bản đồ thời tiết ngày bạn sinh: trời lúc đó nhiều nước hay nhiều lửa thì tính cách nghiêng theo.',
    nho: 'Chữ ngày sinh (nhật chủ) là chính mình, 7 chữ còn lại là môi trường quanh mình.',
    tuKho: [['Nhật chủ', 'can của ngày sinh, là bản thân'], ['Tứ trụ', '4 cột năm tháng ngày giờ'], ['Dụng thần', 'hành giúp cân bằng nhất cho mình']],
  },
};
