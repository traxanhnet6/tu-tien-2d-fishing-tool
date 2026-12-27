// Hình trực quan cho từng bài học: sơ đồ nhìn là hiểu, kèm ảnh thật khi có.
import React from 'react';
import { View, Text, Image } from 'react-native';
import { TRIGRAMS } from '../data/hexagrams';

const DO = '#8b1a1a', DEN = '#222', NEN = '#fdf6e3', VIEN = '#d8cbb8';
const hop = { backgroundColor: NEN, borderWidth: 1, borderColor: VIEN, borderRadius: 8, padding: 10, marginVertical: 6, alignItems: 'center' };
const chu = { fontSize: 13, color: DEN, textAlign: 'center', marginTop: 4 };
const dam = { fontSize: 14, fontWeight: 'bold', color: DO, textAlign: 'center' };

function Vach({ lines, w = 54 }) {
  return (
    <View style={{ alignItems: 'center' }}>
      {[...lines].reverse().map((l, i) => l === 1
        ? <View key={i} style={{ width: w, height: 7, backgroundColor: DEN, borderRadius: 2, marginVertical: 2 }} />
        : (
          <View key={i} style={{ flexDirection: 'row', width: w, justifyContent: 'space-between', marginVertical: 2 }}>
            <View style={{ width: w * 0.42, height: 7, backgroundColor: DEN, borderRadius: 2 }} />
            <View style={{ width: w * 0.42, height: 7, backgroundColor: DEN, borderRadius: 2 }} />
          </View>
        ))}
    </View>
  );
}
function MuiTen() { return <Text style={{ fontSize: 18, color: DO, marginHorizontal: 2 }}>→</Text>; }
function O({ t, phu, mau }) {
  return (
    <View style={{ alignItems: 'center', borderWidth: 1, borderColor: mau || VIEN, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, margin: 3, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 15, fontWeight: 'bold', color: mau || DEN }}>{t}</Text>
      {phu ? <Text style={{ fontSize: 11, color: '#555' }}>{phu}</Text> : null}
    </View>
  );
}

export function HinhTrucQuan({ lessonId }) {
  if (lessonId === 'am-duong') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: hai mặt âm — dương</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <View style={{ alignItems: 'center', marginHorizontal: 14 }}><Vach lines={[1]} w={70} /><Text style={chu}>DƯƠNG{'\n'}vạch liền · tiến · mạnh</Text></View>
        <View style={{ alignItems: 'center', marginHorizontal: 14 }}><Vach lines={[0]} w={70} /><Text style={chu}>ÂM{'\n'}vạch đứt · lùi · mềm</Text></View>
      </View>
      <Text style={chu}>Ngày (dương) ↔ Đêm (âm) · Nóng ↔ Lạnh · Cứng ↔ Mềm</Text>
    </View>
  );
  if (lessonId === 'bat-quai') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: 8 quẻ đơn (bát quái)</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        {Object.entries(TRIGRAMS).map(([ten, q]) => (
          <View key={ten} style={{ alignItems: 'center', width: '25%', marginVertical: 5 }}>
            <Vach lines={q.lines} w={44} />
            <Text style={chu}>{ten} {q.han}{'\n'}{q.tuong}</Text>
          </View>
        ))}
      </View>
      <Text style={chu}>Ghép 2 quẻ đơn chồng nhau → 1 quẻ kép 6 hào (8 × 8 = 64 quẻ)</Text>
    </View>
  );
  if (lessonId === 'ngu-hanh') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: vòng tương sinh (nuôi nhau)</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        <O t="Thủy" phu="nước" mau="#1565c0" /><MuiTen /><O t="Mộc" phu="cây" mau="#2e7d32" /><MuiTen />
        <O t="Hỏa" phu="lửa" mau="#c62828" /><MuiTen /><O t="Thổ" phu="đất" mau="#8d6e00" /><MuiTen />
        <O t="Kim" phu="kim loại" mau="#616161" /><MuiTen /><O t="Thủy" phu="nước" mau="#1565c0" />
      </View>
      <Text style={chu}>Vòng tương khắc (kìm nhau): Thủy dập Hỏa · Hỏa nung Kim · Kim chặt Mộc · Mộc hút Thổ · Thổ ngăn Thủy</Text>
    </View>
  );
  if (lessonId === 'hao-va-que') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: quẻ 6 hào, đếm từ dưới lên</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
        <Vach lines={[1, 0, 1, 0, 1, 0]} w={90} />
        <View style={{ marginLeft: 12 }}>
          {[6, 5, 4, 3, 2, 1].map(n => <Text key={n} style={{ fontSize: 12, color: n === 1 ? DO : '#555', lineHeight: 15 }}>← hào {n}{n === 6 ? ' (đỉnh, kết thúc)' : n === 1 ? ' (đáy, bắt đầu)' : ''}</Text>)}
        </View>
      </View>
    </View>
  );
  if (lessonId === 'gieo-ba-xu') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: 3 đồng xu thật, mặt chữ = 3, mặt sau = 2</Text>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        <View style={{ alignItems: 'center', marginHorizontal: 8 }}>
          <Image source={require('../../assets/xu-mat-chu.png')} style={{ width: 74, height: 74 }} resizeMode="contain" />
          <Text style={chu}>Mặt chữ{'\n'}= 3 điểm</Text>
        </View>
        <View style={{ alignItems: 'center', marginHorizontal: 8 }}>
          <Image source={require('../../assets/xu-mat-sau.png')} style={{ width: 74, height: 74 }} resizeMode="contain" />
          <Text style={chu}>Mặt sau{'\n'}= 2 điểm</Text>
        </View>
      </View>
      <Text style={chu}>Cộng 3 xu: 6 = âm động · 7 = dương yên · 8 = âm yên · 9 = dương động. Gieo 6 lần được 6 hào.</Text>
    </View>
  );
  if (lessonId === 'doc-que') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: đọc quẻ 3 bước</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        <O t="1. Quẻ chính" phu="hiện tại ra sao" /><MuiTen />
        <O t="2. Hào động" phu="điểm mấu chốt" mau={DO} /><MuiTen />
        <O t="3. Quẻ biến" phu="sắp tới thế nào" />
      </View>
    </View>
  );
  if (lessonId === 'mai-hoa') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: lấy số quanh mình chia ra quẻ</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        <O t="Số đếm được" phu="giờ · ngày · vật" /><MuiTen />
        <O t="Chia 8" phu="dư → quẻ trên/dưới" /><MuiTen />
        <O t="Chia 6" phu="dư → hào động" mau={DO} />
      </View>
      <Text style={chu}>Ví dụ: dư 1 = Càn (trời), dư 8 hoặc hết dư = Khôn (đất)</Text>
    </View>
  );
  if (lessonId === 'luc-hao') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: 6 vai (lục thân) trong quẻ</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
        <O t="Phụ mẫu" phu="cha mẹ · giấy tờ" /><O t="Huynh đệ" phu="anh em · bạn bè" />
        <O t="Thê tài" phu="tiền · vợ" mau={DO} /><O t="Quan quỷ" phu="việc · bệnh" />
        <O t="Tử tôn" phu="con cái · thuốc" /><O t="Thế / Ứng" phu="mình / đối phương" />
      </View>
      <Text style={chu}>Hỏi việc gì thì nhìn vai đó trước: hỏi tiền nhìn Thê tài, hỏi việc nhìn Quan quỷ.</Text>
    </View>
  );
  if (lessonId === 'bat-tu') return (
    <View style={hop}>
      <Text style={dam}>Hình trực quan: bát tự = 4 cột, 8 chữ</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 6 }}>
        {[['Năm', 'gốc rễ'], ['Tháng', 'cha mẹ'], ['Ngày', 'CHÍNH MÌNH'], ['Giờ', 'con cái']].map(([t, phu]) => (
          <View key={t} style={{ alignItems: 'center', borderWidth: 1, borderColor: t === 'Ngày' ? DO : VIEN, borderRadius: 8, padding: 8, margin: 3, backgroundColor: '#fff' }}>
            <Text style={{ fontSize: 14, fontWeight: 'bold', color: t === 'Ngày' ? DO : DEN }}>{t}</Text>
            <Text style={{ fontSize: 13 }}>can{'\n'}chi</Text>
            <Text style={{ fontSize: 11, color: '#555' }}>{phu}</Text>
          </View>
        ))}
      </View>
      <Text style={chu}>Mỗi cột 2 chữ (can + chi) → 4 cột × 2 = 8 chữ. Cột Ngày là mình.</Text>
    </View>
  );
  return null;
}
