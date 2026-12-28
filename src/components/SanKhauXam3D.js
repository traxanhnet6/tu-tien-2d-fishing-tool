// Sân khấu BỐC XĂM Ở CHÙA — hình thật, chuyển động liền mạch một trục thời gian.
//
// HÌNH THẬT (2.5.4): ống xăm là ảnh tre thật (assets/ong-xam-that.jpg, nhãn đỏ
// chữ 籤), từng que xăm cắt trực tiếp từ ảnh que tre thật đầu sơn đỏ
// (assets/que-xam-1..8.jpg, có vân tre + chữ mực), nền chùa thật. Không còn
// dải màu phẳng vẽ ống/que như bản trước.
//
// CHUYỂN ĐỘNG LIỀN MẠCH: bỏ hẳn Animated (đồ thị native từng làm app thoát
// trên iPhone), dùng đồng hồ JS 30fps như sân khấu xu/bài. Cả cảnh chạy trên
// MỘT trục t liên tục: khấn -> lắc ống (que xóc lệch pha, que chọn nhô từng
// nấc theo nhịp xóc) -> que bật ra đúng từ vị trí đang nhô, bay parabol, nảy
// trên bàn, nằm lắc tắt dần -> thẻ xăm lật hiện. Không setTimeout chia pha,
// không nhảy cảnh: mọi transform là hàm liên tục của t, dãy vật lý vatly.js
// (lắc ống mô-men tay, que lò xo riêng, rơi trọng lực + nảy hoàn nguyên).
import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lacOngXam, queXocTheoOng, queNhoLen, queRoiXuongBan } from '../lib/vatly';
import { layMau, useDongHo } from './SanKhauQueBai';

const NEN_CHUA = require('../../assets/nen-chua-xam-that.jpg');
const ONG_XAM = require('../../assets/ong-xam-that.jpg');
const QUE_ANH = [
  require('../../assets/que-xam-1.jpg'), require('../../assets/que-xam-2.jpg'),
  require('../../assets/que-xam-3.jpg'), require('../../assets/que-xam-4.jpg'),
  require('../../assets/que-xam-5.jpg'), require('../../assets/que-xam-6.jpg'),
  require('../../assets/que-xam-7.jpg'), require('../../assets/que-xam-8.jpg'),
];

const VANG = '#e8c476';
const DO = '#c93a2e';
const KEM = '#f7ecd2';
const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Mốc thời gian một cảnh liền mạch (giây).
const T_KHAN = 0.9;            // khấn nguyện, ống yên, khói nhang bay
const TG_LAC = 3.6;            // lắc ống, que chọn nhô dần trong lúc lắc
const T_ROI = T_KHAN + TG_LAC; // que bật ra đúng từ vị trí đang nhô
const TG_ROI = 1.95;           // bay + nảy + nằm lắc tắt dần
const T_THE = T_ROI + TG_ROI;  // thẻ xăm lật hiện
const TONG = T_THE + 0.9;

// Que trong ống: x lệch ngang, sau = chiều sâu (0 trước nhất .. 1 sau nhất),
// cao = chiều dài nhô khỏi miệng ống, nghieng = góc tựa, anh = ảnh que thật.
const QUE = Array.from({ length: 26 }, (_, i) => {
  const t = i / 25;
  const sau = Math.abs(Math.sin(i * 2.39996)); // rải đều kiểu hoa hướng dương
  return {
    x: -64 + t * 128 + Math.sin(i * 12.9898) * 7,
    sau,
    cao: 104 + ((i * 37) % 46),
    nghieng: -12 + ((i * 53) % 25),
    anh: QUE_ANH[i % QUE_ANH.length],
  };
}).sort((a, b) => b.sau - a.sau); // vẽ que sau trước, que trước đè lên

// Lấy mẫu dãy một kênh (queXocTheoOng trả mảng trần) tại tiến độ u.
function layKenh(mang, moc, u) {
  const x = kep(u, 0, 1);
  let i = 0;
  while (i < moc.length - 2 && moc[i + 1] < x) i += 1;
  const a = moc[i]; const b = moc[i + 1] != null ? moc[i + 1] : a;
  const f = b > a ? kep((x - a) / (b - a), 0, 1) : 0;
  const v0 = mang[i] != null ? mang[i] : 0;
  const v1 = mang[i + 1] != null ? mang[i + 1] : v0;
  return v0 + (v1 - v0) * f;
}

const easeOutBack = (x) => {
  const c = 1.70158; const u = kep(x, 0, 1) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

export function SanKhauXam3D({ hex, soXam }) {
  // Chuẩn hóa props (2.5.8): hex/soXam thiếu hoặc xấu không làm sập cảnh.
  const hexAnToan = hex && hex.name ? hex : { han: '', n: '', name: '', yNghia: '' };
  const soXamAnToan = Number.isFinite(soXam) ? Math.max(1, Math.min(64, Math.round(soXam))) : 1;
  const [luot, setLuot] = useState(0);
  const [t, boQua] = useDongHo(TONG, luot);

  // Dãy vật lý tính một lần: lắc ống, que nhô, que rơi, từng que xóc riêng.
  const vatLy = useMemo(() => {
    const lacDay = lacOngXam(TG_LAC);
    return {
      lacDay,
      nhoDay: queNhoLen(lacDay, TG_LAC),
      roiDay: queRoiXuongBan(2.1),
      queXoc: QUE.map((q, i) => queXocTheoOng(lacDay, TG_LAC, {
        doCung: 95 + (i % 5) * 22, giam: 6.5 + (i % 4) * 1.6,
        heSo: (5.2 + (i % 6) * 0.9) * (1 - q.sau * 0.4),
      })),
    };
  }, []);
  const { lacDay, nhoDay, roiDay } = vatLy;

  // Mọi trạng thái suy thẳng từ t — liên tục qua các mốc, không nhảy pha.
  const lacU = kep((t - T_KHAN) / TG_LAC, 0, 1);
  const roiU = kep((t - T_ROI) / TG_ROI, 0, 1);
  const lac = layMau(lacDay, lacU);
  const nho = layMau(nhoDay, lacU).cao;
  const roi = layMau(roiDay, roiU);
  const theP = easeOutBack((t - T_THE) / 0.7);
  // Sau khi que bật ra, ống lắng dần về thẳng (không đóng băng ở góc lắc cuối).
  const onDinh = t < T_ROI ? 1 : Math.exp(-(t - T_ROI) * 3);
  const gocOng = lac.goc * onDinh;
  const nghiengOng = lac.nghieng * onDinh;
  const nhayOng = lac.nhay * onDinh;
  // Góc que chọn bắt đầu từ 0 đúng lúc bật ra rồi mới quay theo quỹ đạo rơi.
  const gocQue = roiU === 0 ? 0 : roi.goc - 5 * Math.exp(-roiU * 8);
  const pha = t < T_KHAN ? 0 : t < T_KHAN + 2.4 ? 1 : t < T_ROI ? 2 : t < T_THE ? 3 : 4;
  const trangThai = [
    'Thành tâm khấn nguyện, nghĩ về việc muốn hỏi…',
    'Đang lắc ống xăm — xóc đều tay…',
    'Một que xăm đang nhô dần lên…',
    'Que xăm rơi xuống bàn thờ!',
    `Xăm số ${soXamAnToan} — Quẻ ${hexAnToan.name}`,
  ][pha];

  // Ánh nến hắt lên ống: sáng tối theo nhịp lắc + lửa chập chờn nhẹ.
  const sangOng = kep(0.16 + lac.bienDo * 0.1 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 3.1), 0, 0.4);
  // Khói nhang: ba vệt mềm bay lên liên tục, lệch pha nhau.
  const khoi = [0, 1, 2].map((i) => {
    const u = ((t / 3.4) + i / 3) % 1;
    return { u, x: Math.sin(u * 5.2 + i * 2.1) * 10, mo: Math.sin(Math.PI * u) * 0.32 };
  });

  return (
    <View style={styles.sanKhau}>
      <Image source={NEN_CHUA} style={styles.nenThat} resizeMode="cover" />
      <View style={styles.nenPhu} />
      <Text style={styles.tieuDe}>BỐC XĂM Ở CHÙA</Text>

      {khoi.map((k, i) => (
        <View key={i} style={[styles.khoi, {
          left: 196 + i * 9, opacity: k.mo,
          transform: [{ translateY: -64 * k.u }, { translateX: k.x }, { scaleX: 1 + k.u * 1.6 }],
        }]} />
      ))}

      {/* bóng ống trên bàn: ống nhấc lên thì bóng nhỏ/mờ đi, liên tục theo nhay */}
      <View style={[styles.bongOng, {
        opacity: kep(0.62 + nhayOng / 60, 0.3, 0.7),
        transform: [{ scaleX: kep(1 + nhayOng / 70, 0.8, 1.05) }],
      }]} />

      {/* cả cụm ống + que lắc cùng nhau; que bên trong xóc lệch pha riêng */}
      <View style={[styles.cumOng, {
        transform: [
          { perspective: 800 }, { translateY: nhayOng },
          { rotateZ: `${gocOng}deg` }, { rotateX: `${nghiengOng}deg` },
        ],
      }]}>
        {QUE.map((q, i) => {
          const xoc = layKenh(vatLy.queXoc[i], lacDay.moc, lacU);
          const sauScale = 1 - q.sau * 0.26;
          return (
            <View key={i} style={[styles.que, {
              left: 84 + q.x - 5, height: q.cao, opacity: 1 - q.sau * 0.32,
              transform: [
                { translateY: xoc },
                { rotate: `${q.nghieng - gocOng * 0.42}deg` },
                { scale: sauScale },
              ],
            }]}>
              <Image source={q.anh} style={styles.queAnh} resizeMode="cover" />
              <View style={[styles.queToi, { opacity: q.sau * 0.38 }]} />
            </View>
          );
        })}

        {/* que được chọn: nhô từng nấc khi lắc, bật ra đúng từ chỗ đang nhô,
            bay parabol, nảy trên bàn, nằm lắc tắt dần — một quỹ đạo liên tục */}
        <View style={[styles.queChon, {
          transform: [
            { translateX: roi.x },
            { translateY: -nho + roi.y },
            { rotate: `${gocQue}deg` },
          ],
        }]}>
          <Image source={QUE_ANH[(soXamAnToan - 1) % QUE_ANH.length]} style={styles.queAnh} resizeMode="cover" />
          <View style={styles.queChonSoBang}>
            <Text style={styles.queChonSo}>{soXamAnToan}</Text>
          </View>
        </View>
        {/* bóng que chọn khi đã rời ống */}
        {roiU > 0 ? (
          <View style={[styles.bongQue, {
            opacity: roi.bong * 0.5,
            transform: [{ translateX: roi.x + 30 }, { scaleX: roi.bong }],
          }]} />
        ) : null}

        {/* thân ống tre thật + ánh nến quét theo nhịp lắc */}
        <View style={styles.ong}>
          <Image source={ONG_XAM} style={styles.ongAnh} resizeMode="cover" />
          <View style={[styles.ongSang, { opacity: sangOng }]} />
        </View>
        {/* miệng ống: vành tre thật (cắt từ ảnh ống) + lòng ống tối sâu */}
        <View style={styles.miengOng}>
          <Image source={ONG_XAM} style={styles.miengAnh} resizeMode="cover" />
          <View style={styles.longOng} />
        </View>
      </View>

      <Text style={styles.trangThai}>{trangThai}</Text>

      {/* thẻ xăm lật hiện liền sau khi que nằm yên */}
      <View style={[styles.theXam, {
        opacity: kep(theP, 0, 1),
        transform: [
          { perspective: 700 },
          { rotateY: `${70 * (1 - kep(theP, 0, 1))}deg` },
          { scale: 0.6 + 0.4 * theP },
        ],
      }]}>
        <Text style={styles.theXamSo}>XĂM SỐ {soXamAnToan}</Text>
        <Text style={styles.theXamQue}>{hexAnToan.han}  Quẻ {hexAnToan.n}: {hexAnToan.name}</Text>
        <Text style={styles.theXamNghia}>{hexAnToan.yNghia}</Text>
      </View>

      <View style={styles.hangNut}>
        {pha < 4 ? (
          <TouchableOpacity style={styles.nut} onPress={boQua}>
            <Text style={styles.nutChu}>Bỏ qua cảnh bốc xăm</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.nut} onPress={() => setLuot(luot + 1)}>
          <Text style={styles.nutChu}>↻ Xem lại cảnh bốc xăm</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sanKhau: {
    backgroundColor: '#1d1410', borderRadius: 18, borderWidth: 1, borderColor: '#6b4a2a',
    paddingVertical: 14, paddingHorizontal: 10, marginVertical: 10, overflow: 'hidden',
    alignItems: 'center', minHeight: 620,
  },
  nenThat: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' },
  nenPhu: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,10,5,0.18)' },
  tieuDe: {
    color: '#ffe9b8', fontSize: 16, fontWeight: '800', letterSpacing: 3, marginTop: 34, zIndex: 5,
    backgroundColor: 'rgba(30,16,8,0.62)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6,
    overflow: 'hidden',
  },
  khoi: {
    position: 'absolute', bottom: 252, width: 13, height: 36, borderRadius: 7,
    backgroundColor: '#e8e2d4',
  },
  bongOng: {
    position: 'absolute', bottom: 202, alignSelf: 'center', width: 182, height: 27,
    borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.6)',
  },
  cumOng: { width: 168, height: 348, marginTop: 58, alignItems: 'center' },
  que: {
    position: 'absolute', bottom: 184, width: 10, borderRadius: 2, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 3,
    shadowOffset: { width: 1.5, height: 2 }, elevation: 4,
  },
  queAnh: { position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: '100%' },
  queToi: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#1c0f04' },
  queChon: {
    position: 'absolute', bottom: 184, left: 98, width: 14, height: 186, borderRadius: 3,
    overflow: 'hidden', zIndex: 6,
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 5,
    shadowOffset: { width: 2, height: 3 }, elevation: 7,
  },
  queChonSoBang: {
    position: 'absolute', left: 0, right: 0, top: 26, alignItems: 'center',
    backgroundColor: 'rgba(247,236,210,0.88)', paddingVertical: 1,
  },
  queChonSo: { color: '#7a1f16', fontSize: 11, fontWeight: '900' },
  bongQue: {
    position: 'absolute', bottom: 52, left: 70, width: 120, height: 16, borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 3,
  },
  ong: {
    position: 'absolute', bottom: 0, width: 168, height: 202,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 9,
    shadowOffset: { width: 0, height: 6 }, elevation: 9,
  },
  ongAnh: { position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: '100%' },
  ongSang: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#ffca7a' },
  miengOng: {
    position: 'absolute', bottom: 188, width: 174, height: 38, borderRadius: 87,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center', zIndex: 4,
    transform: [{ perspective: 600 }, { rotateX: '38deg' }],
  },
  miengAnh: { position: 'absolute', left: 0, right: 0, top: -6, width: '100%', height: 60 },
  longOng: {
    width: 146, height: 25, borderRadius: 73, backgroundColor: '#160d05',
    borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.65)',
  },
  trangThai: {
    color: KEM, fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 10,
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, overflow: 'hidden',
    backgroundColor: 'rgba(30,16,8,0.55)',
  },
  theXam: {
    marginTop: 10, width: '88%', borderRadius: 14, backgroundColor: '#fbf0d4',
    borderWidth: 2, borderColor: DO, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 5 }, elevation: 8,
  },
  theXamSo: { color: DO, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
  theXamQue: { color: '#4a2f0e', fontSize: 21, fontWeight: '800', textAlign: 'center', marginTop: 4 },
  theXamNghia: { color: '#6b5230', fontSize: 13.5, textAlign: 'center', marginTop: 3 },
  hangNut: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  nut: {
    marginHorizontal: 5, borderWidth: 1, borderColor: VANG, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 6, backgroundColor: 'rgba(30,16,8,0.72)',
  },
  nutChu: { color: '#ffe9b8', fontSize: 12.5, fontWeight: '700' },
});
