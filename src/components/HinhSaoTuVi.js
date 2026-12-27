// Hinh that minh chung cho Xem sao + Tu vi (2.2.0):
// - Xem sao: anh giong that tung hanh tinh + tung cung hoang dao, vong hoang
//   dao ve dung vi tri kinh do tinh duoc luc sinh tren nen troi sao that.
// - Tu vi: anh nguoi that co trang Trung Hoa theo ngon ngu hinh anh Kinh Dich
//   (Am duong, Bat quai, hao que, la ban) cho 12 cung + 14 chinh tinh, kem
//   Han tu dung thuat ngu. Logic an sao van la Tu Vi Dau So, khong doi thanh
//   gieo que Kinh Dich.
// Anh la anh minh hoa giong that (sinh bang cong cu anh), khong phai anh chup
// dung thoi diem sinh; vi tri tren vong la so lieu app tinh gan dung.
import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

export const ANH_HANH_TINH = {
  'Mặt Trời': require('../../assets/sao/mat-troi.jpg'),
  'Mặt Trăng': require('../../assets/sao/mat-trang.jpg'),
  'Sao Thủy': require('../../assets/sao/sao-thuy.jpg'),
  'Sao Kim': require('../../assets/sao/sao-kim.jpg'),
  'Sao Hỏa': require('../../assets/sao/sao-hoa.jpg'),
  'Sao Mộc': require('../../assets/sao/sao-moc.jpg'),
  'Sao Thổ': require('../../assets/sao/sao-tho.jpg'),
  'Cung Mọc': require('../../assets/sao/cung-moc.jpg'),
};

export const ANH_CUNG_HOANG_DAO = {
  'Bạch Dương': require('../../assets/cung-hoang-dao/bach-duong.jpg'),
  'Kim Ngưu': require('../../assets/cung-hoang-dao/kim-nguu.jpg'),
  'Song Tử': require('../../assets/cung-hoang-dao/song-tu.jpg'),
  'Cự Giải': require('../../assets/cung-hoang-dao/cu-giai.jpg'),
  'Sư Tử': require('../../assets/cung-hoang-dao/su-tu.jpg'),
  'Xử Nữ': require('../../assets/cung-hoang-dao/xu-nu.jpg'),
  'Thiên Bình': require('../../assets/cung-hoang-dao/thien-binh.jpg'),
  'Bọ Cạp': require('../../assets/cung-hoang-dao/bo-cap.jpg'),
  'Nhân Mã': require('../../assets/cung-hoang-dao/nhan-ma.jpg'),
  'Ma Kết': require('../../assets/cung-hoang-dao/ma-ket.jpg'),
  'Bảo Bình': require('../../assets/cung-hoang-dao/bao-binh.jpg'),
  'Song Ngư': require('../../assets/cung-hoang-dao/song-ngu.jpg'),
};
export const TEN_CUNG_HD = Object.keys(ANH_CUNG_HOANG_DAO);

export const ANH_CUNG_TU_VI = {
  'Mệnh': require('../../assets/tuvi-trung-hoa/cung/menh.jpg'),
  'Phụ Mẫu': require('../../assets/tuvi-trung-hoa/cung/phu-mau.jpg'),
  'Phúc Đức': require('../../assets/tuvi-trung-hoa/cung/phuc-duc.jpg'),
  'Điền Trạch': require('../../assets/tuvi-trung-hoa/cung/dien-trach.jpg'),
  'Quan Lộc': require('../../assets/tuvi-trung-hoa/cung/quan-loc.jpg'),
  'Nô Bộc': require('../../assets/tuvi-trung-hoa/cung/no-boc.jpg'),
  'Thiên Di': require('../../assets/tuvi-trung-hoa/cung/thien-di.jpg'),
  'Tật Ách': require('../../assets/tuvi-trung-hoa/cung/tat-ach.jpg'),
  'Tài Bạch': require('../../assets/tuvi-trung-hoa/cung/tai-bach.jpg'),
  'Tử Tức': require('../../assets/tuvi-trung-hoa/cung/tu-tuc.jpg'),
  'Phu Thê': require('../../assets/tuvi-trung-hoa/cung/phu-the.jpg'),
  'Huynh Đệ': require('../../assets/tuvi-trung-hoa/cung/huynh-de.jpg'),
};

export const ANH_CHINH_TINH = {
  'Tử Vi': require('../../assets/tuvi-trung-hoa/sao/tu-vi.jpg'),
  'Thiên Cơ': require('../../assets/tuvi-trung-hoa/sao/thien-co.jpg'),
  'Thái Dương': require('../../assets/tuvi-trung-hoa/sao/thai-duong.jpg'),
  'Vũ Khúc': require('../../assets/tuvi-trung-hoa/sao/vu-khuc.jpg'),
  'Thiên Đồng': require('../../assets/tuvi-trung-hoa/sao/thien-dong.jpg'),
  'Liêm Trinh': require('../../assets/tuvi-trung-hoa/sao/liem-trinh.jpg'),
  'Thiên Phủ': require('../../assets/tuvi-trung-hoa/sao/thien-phu.jpg'),
  'Thái Âm': require('../../assets/tuvi-trung-hoa/sao/thai-am.jpg'),
  'Tham Lang': require('../../assets/tuvi-trung-hoa/sao/tham-lang.jpg'),
  'Cự Môn': require('../../assets/tuvi-trung-hoa/sao/cu-mon.jpg'),
  'Thiên Tướng': require('../../assets/tuvi-trung-hoa/sao/thien-tuong.jpg'),
  'Thiên Lương': require('../../assets/tuvi-trung-hoa/sao/thien-luong.jpg'),
  'Thất Sát': require('../../assets/tuvi-trung-hoa/sao/that-sat.jpg'),
  'Phá Quân': require('../../assets/tuvi-trung-hoa/sao/pha-quan.jpg'),
};
export const ANH_LA_SO_CO = require('../../assets/tuvi-trung-hoa/nen-kinh-dich-tu-vi.jpg');
export const ANH_LA_BAN_BAT_QUAI = require('../../assets/tuvi-trung-hoa/la-ban-bat-quai.jpg');

export const HAN_TU_CUNG_TU_VI = {
  'Mệnh': '命宮', 'Phụ Mẫu': '父母宮', 'Phúc Đức': '福德宮', 'Điền Trạch': '田宅宮',
  'Quan Lộc': '官祿宮', 'Nô Bộc': '奴僕宮', 'Thiên Di': '遷移宮', 'Tật Ách': '疾厄宮',
  'Tài Bạch': '財帛宮', 'Tử Tức': '子女宮', 'Phu Thê': '夫妻宮', 'Huynh Đệ': '兄弟宮',
};

export const HAN_TU_CHINH_TINH = {
  'Tử Vi': '紫微', 'Thiên Cơ': '天機', 'Thái Dương': '太陽', 'Vũ Khúc': '武曲',
  'Thiên Đồng': '天同', 'Liêm Trinh': '廉貞', 'Thiên Phủ': '天府', 'Thái Âm': '太陰',
  'Tham Lang': '貪狼', 'Cự Môn': '巨門', 'Thiên Tướng': '天相', 'Thiên Lương': '天梁',
  'Thất Sát': '七殺', 'Phá Quân': '破軍',
};

export const HAN_TU_CHI_TU_VI = {
  'Tý': '子', 'Sửu': '丑', 'Dần': '寅', 'Mão': '卯', 'Thìn': '辰', 'Tỵ': '巳',
  'Ngọ': '午', 'Mùi': '未', 'Thân': '申', 'Dậu': '酉', 'Tuất': '戌', 'Hợi': '亥',
};
const ANH_NEN_SAO = require('../../assets/nen-troi-sao-that.jpg');

// Vi tri tren vong: Cung Moc (asc) o ben trai, kinh do tang dan di nguoc
// chieu kim dong ho xuong duoi nhu la so chiem tinh chuan.
export function viTriTrenVong(kinhDo, ascKinhDo, banKinh, tam) {
  const theta = (180 - (kinhDo - ascKinhDo)) * Math.PI / 180;
  return { x: tam + banKinh * Math.cos(theta), y: tam + banKinh * Math.sin(theta) };
}

const tenNgan = (ten) => ten.replace('Mặt ', 'M.').replace('Sao ', '');

// Vong hoang dao minh chung: 12 anh chom sao that quanh vong, tung hanh tinh
// la anh that cua chinh no dat dung kinh do luc sinh.
export function VongHoangDao({ chart }) {
  const S = 330, tam = S / 2;
  if (!chart || !chart.rows) return null;
  return (
    <View style={{ alignItems: 'center', marginVertical: 6 }}>
      <View style={{ width: S, height: S, borderRadius: S / 2, overflow: 'hidden', backgroundColor: '#060b1e' }}>
        <Image source={ANH_NEN_SAO} style={{ position: 'absolute', width: S, height: S }} resizeMode="cover" />
        <View style={st.vongNgoai} />
        <View style={st.vongTrong} />
        {TEN_CUNG_HD.map((ten, i) => {
          const p = viTriTrenVong(i * 30 + 15, chart.asc.kinhDo, 135, tam);
          return (
            <View key={ten} style={[st.oCung, { left: p.x - 19, top: p.y - 19 }]}>
              <Image source={ANH_CUNG_HOANG_DAO[ten]} style={st.anhCung} resizeMode="cover" />
              <Text style={st.nhanCung}>{ten}</Text>
            </View>
          );
        })}
        {chart.rows.map((r, i) => {
          const p = viTriTrenVong(r.kinhDo, chart.asc.kinhDo, i % 2 ? 84 : 106, tam);
          return (
            <View key={r.ten} style={[st.oSao, { left: p.x - 15, top: p.y - 15 }]}>
              <Image source={ANH_HANH_TINH[r.ten]} style={st.anhSao} resizeMode="cover" />
              <Text style={st.nhanSao}>{tenNgan(r.ten)} {r.do}°</Text>
            </View>
          );
        })}
        <View style={[st.oMoc, { left: 2, top: tam + 16 }]}>
          <Text style={st.nhanMoc}>MỌC{'\n'}{chart.asc.cung}</Text>
        </View>
        <View style={st.tamVong}>
          <Text style={st.chuTam}>Bản đồ sao{'\n'}lúc sinh</Text>
        </View>
      </View>
      <Text style={st.chuThich}>
        Hình minh chứng: 12 ảnh chòm sao thật quanh vòng, mỗi hành tinh là ảnh thật của chính nó
        đặt đúng kinh độ app tính lúc bạn sinh (Cung Mọc ở bên trái). Ảnh là ảnh minh họa giống thật,
        không phải ảnh chụp bầu trời đúng phút sinh; vị trí hành tinh tính gần đúng để tham khảo.
      </Text>
    </View>
  );
}

// Mot dong hanh tinh: anh hanh tinh that + anh chom sao cua cung no dung.
export function DongHanhTinh({ ten, cung, dongChu }) {
  return (
    <View style={st.dong}>
      {ANH_HANH_TINH[ten] ? <Image source={ANH_HANH_TINH[ten]} style={st.anhDong} resizeMode="cover" /> : null}
      <View style={{ flex: 1 }}>
        <Text style={st.chuDong}>{dongChu}</Text>
        {cung && ANH_CUNG_HOANG_DAO[cung] ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
            <Image source={ANH_CUNG_HOANG_DAO[cung]} style={st.anhNho} resizeMode="cover" />
            <Text style={st.chuNho}>Chòm sao {cung} trên trời thật</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// Dai anh 14 chinh tinh: nguoi that co trang Trung Hoa, sau lung la vong
// Bat quai; nhan gom ten Viet + Han tu de nhin hinh ma nho dung sao.
export function DaiChinhTinh({ saoList }) {
  const ds = (saoList || []).filter(s => ANH_CHINH_TINH[s]);
  if (!ds.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 4 }}>
      {ds.map(s => (
        <View key={s} style={{ alignItems: 'center', marginRight: 8, marginBottom: 6 }}>
          <Image source={ANH_CHINH_TINH[s]} style={st.anhChinhTinh} resizeMode="cover" />
          <Text style={st.nhanChinhTinh}>{s}</Text>
          <Text style={st.nhanHanTu}>{HAN_TU_CHINH_TINH[s]}</Text>
        </View>
      ))}
    </View>
  );
}

// Mot cung tu vi: anh nguoi that co trang Trung Hoa theo hinh Kinh Dich cua
// cung + anh chinh tinh an trong cung + loi luan.
export function DongCungTuVi({ cung, tieuDe, luan }) {
  return (
    <View style={st.dongCung}>
      {ANH_CUNG_TU_VI[cung.cung] ? (
        <View style={st.khungAnhCungTV}>
          <Image source={ANH_CUNG_TU_VI[cung.cung]} style={st.anhCungTV} resizeMode="cover" />
          <Text style={st.anHanTu}>{HAN_TU_CUNG_TU_VI[cung.cung]}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={st.chuDong}><Text style={{ fontWeight: 'bold' }}>{tieuDe}</Text></Text>
        <DaiChinhTinh saoList={cung.sao} />
        <Text style={st.chuDong}>{luan}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  vongNgoai: { position: 'absolute', left: 8, top: 8, width: 314, height: 314, borderRadius: 157, borderWidth: 1.5, borderColor: 'rgba(232,197,120,0.85)' },
  vongTrong: { position: 'absolute', left: 52, top: 52, width: 226, height: 226, borderRadius: 113, borderWidth: 1, borderColor: 'rgba(232,197,120,0.55)' },
  oCung: { position: 'absolute', width: 38, alignItems: 'center' },
  anhCung: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: '#e8c578' },
  nhanCung: { color: '#ffe9b0', fontSize: 7.5, fontWeight: 'bold', textAlign: 'center', backgroundColor: 'rgba(4,8,24,0.72)', borderRadius: 3, paddingHorizontal: 2, overflow: 'hidden' },
  oSao: { position: 'absolute', width: 30, alignItems: 'center' },
  anhSao: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: '#fff3cf' },
  nhanSao: { color: '#ffffff', fontSize: 7.5, fontWeight: 'bold', textAlign: 'center', backgroundColor: 'rgba(4,8,24,0.78)', borderRadius: 3, paddingHorizontal: 2, overflow: 'hidden' },
  oMoc: { position: 'absolute', backgroundColor: 'rgba(139,26,26,0.88)', borderRadius: 5, paddingHorizontal: 4, paddingVertical: 2 },
  nhanMoc: { color: '#fff', fontSize: 8, fontWeight: 'bold', textAlign: 'center' },
  tamVong: { position: 'absolute', left: 125, top: 145, width: 80, alignItems: 'center' },
  chuTam: { color: '#ffe9b0', fontSize: 12, fontWeight: 'bold', textAlign: 'center', textShadowColor: '#000', textShadowRadius: 4 },
  chuThich: { fontSize: 12, color: '#666', lineHeight: 17, marginTop: 6 },
  dong: { flexDirection: 'row', marginVertical: 5, alignItems: 'flex-start' },
  anhDong: { width: 62, height: 62, borderRadius: 10, marginRight: 9, borderWidth: 1, borderColor: '#d8cbb8' },
  chuDong: { fontSize: 14, color: '#222', lineHeight: 20 },
  anhNho: { width: 34, height: 34, borderRadius: 7, marginRight: 6 },
  chuNho: { fontSize: 12, color: '#666' },
  anhChinhTinh: { width: 56, height: 56, borderRadius: 9, borderWidth: 1.5, borderColor: '#b8862f' },
  nhanChinhTinh: { fontSize: 10.5, color: '#333', fontWeight: 'bold', marginTop: 2 },
  nhanHanTu: { fontSize: 12, color: '#8b1a1a', fontWeight: 'bold', marginTop: 1 },
  dongCung: { flexDirection: 'row', marginVertical: 7, alignItems: 'flex-start' },
  khungAnhCungTV: { width: 84, height: 112, marginRight: 9, borderRadius: 10, overflow: 'hidden', borderWidth: 1.5, borderColor: '#b8862f', backgroundColor: '#171126' },
  anhCungTV: { width: '100%', height: '100%' },
  anHanTu: { position: 'absolute', left: 5, bottom: 5, color: '#fff7df', backgroundColor: 'rgba(139,26,26,0.92)', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, fontSize: 13, fontWeight: 'bold', overflow: 'hidden' },
});
