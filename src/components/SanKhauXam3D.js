// Sân khấu BỐC XĂM Ở CHÙA dựng kiểu 3D giả lập bằng Animated có sẵn:
// cảnh chùa (mái ngói cong, cột, đèn lồng đu đưa, khói nhang, bàn thờ, nến),
// ống xăm tre hình trụ (dải sáng/tối tạo khối tròn, miệng ống elip nhìn từ trên),
// ~26 que xăm có chiều sâu (que sau nhỏ/mờ, que trước to/rõ), lắc ống xóc mạnh,
// một que nhô dần lên rồi bật ra rơi xuống bàn thờ nảy 2 nhịp, cuối phóng to hiện số xăm.
// Không thêm thư viện 3D/native nào nên chạy được cả Android/iOS, không cần mạng.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lacOngXam, queXocTheoOng, queNhoLen, queRoiXuongBan, denLongDu, luaNen } from '../lib/vatly';

const TG_LAC = 3.6; // giây lắc ống (mô phỏng vật lý trong vatly.js)

const VANG = '#e8c476';
const DO = '#c93a2e';
const KEM = '#f7ecd2';

// Que xăm trong ống: x lệch ngang, sau = chiều sâu (0 trước nhất .. 1 sau nhất),
// cao = chiều dài nhô khỏi miệng ống, nghieng = góc tựa.
const QUE = Array.from({ length: 26 }, (_, i) => {
  const t = i / 25;
  const sau = Math.abs(Math.sin(i * 2.39996)); // rải đều kiểu hoa hướng dương
  return {
    x: -58 + t * 116 + Math.sin(i * 12.9898) * 7,
    sau,
    cao: 96 + ((i * 37) % 44),
    nghieng: -13 + ((i * 53) % 27),
    pha: (i % 7) / 7,
    bien: 7 + ((i * 29) % 13),
  };
}).sort((a, b) => b.sau - a.sau); // vẽ que sau trước, que trước đè lên

function DenLong({ trai, anim, day }) {
  // Con lắc thật + gió từng đợt (vatly.denLongDu), không đu đối xứng như máy.
  const đu = anim.interpolate({ inputRange: day.moc, outputRange: day.goc.map(g => `${g}deg`) });
  return (
    <Animated.View style={[styles.denO, trai ? { left: 26 } : { right: 26 }, { transform: [{ rotate: đu }] }]}>
      <View style={styles.denDay} />
      <View style={styles.den}>
        <View style={styles.denQuang} />
        <Text style={styles.denChu}>福</Text>
      </View>
      <View style={styles.denTua} />
    </Animated.View>
  );
}

function KhoiNhang({ x, anim, tre }) {
  const len = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -64] });
  const mo = anim.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.5, 0] });
  const lech = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, tre, -tre] });
  return (
    <Animated.View style={[styles.khoi, { left: x, opacity: mo, transform: [{ translateY: len }, { translateX: lech }] }]} />
  );
}

export function SanKhauXam3D({ hex, soXam }) {
  const [luot, setLuot] = useState(0);
  const [pha, setPha] = useState(0); // 0 khấn, 1 lắc, 2 que nhô, 3 que rơi, 4 hiện xăm
  const lac = useRef(new Animated.Value(0)).current;      // nhịp lắc ống
  const nho = useRef(new Animated.Value(0)).current;      // que chọn nhô lên
  const roi = useRef(new Animated.Value(0)).current;      // que bật ra rơi xuống bàn
  const hien = useRef(new Animated.Value(0)).current;     // thẻ xăm phóng to
  const den = useRef(new Animated.Value(0)).current;
  const khoi = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const nen = useRef(new Animated.Value(0)).current;
  // Dãy vật lý tính sẵn một lần: lắc ống, que nhô từng nhịp, que rơi nảy, đèn, lửa.
  const vatLy = useMemo(() => {
    const lacDay = lacOngXam(TG_LAC);
    return {
      lacDay,
      nhoDay: queNhoLen(lacDay, TG_LAC),
      roiDay: queRoiXuongBan(2.1),
      denTrai: denLongDu(12, 9),
      denPhai: denLongDu(12, 23),
      luaTrai: luaNen(3.6, 5),
      luaPhai: luaNen(3.6, 17),
      queXoc: QUE.map((q, i) => queXocTheoOng(lacDay, TG_LAC, {
        doCung: 95 + (i % 5) * 22, giam: 6.5 + (i % 4) * 1.6,
        heSo: (5.2 + (i % 6) * 0.9) * (1 - q.sau * 0.4),
      })),
    };
  }, []);

  useEffect(() => {
    setPha(0);
    lac.setValue(0); nho.setValue(0); roi.setValue(0); hien.setValue(0);
    den.setValue(0);
    const denAnim = Animated.loop(Animated.timing(den, {
      toValue: 1, duration: 12000, easing: Easing.linear, useNativeDriver: false,
    }));
    const khoiAnim = khoi.map((v, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 900),
      Animated.timing(v, { toValue: 1, duration: 3400, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: false }),
    ])));
    nen.setValue(0);
    const nenAnim = Animated.loop(Animated.timing(nen, {
      toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: false,
    }));
    denAnim.start(); khoiAnim.forEach(a => a.start()); nenAnim.start();

    // Lắc ống theo dãy vật lý (lac chạy 0->1 tuyến tính, hình dáng do mô phỏng quyết định);
    // que chọn nhô cùng một trục thời gian nên khớp từng nhịp xóc.
    const hen = [
      setTimeout(() => setPha(1), 900),
      setTimeout(() => setPha(2), 3300),
      setTimeout(() => setPha(3), 4500),
      setTimeout(() => setPha(4), 6050),
    ];
    const chinh = Animated.sequence([
      Animated.delay(900),
      Animated.timing(lac, { toValue: 1, duration: TG_LAC * 1000, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(roi, { toValue: 1, duration: 1950, easing: Easing.linear, useNativeDriver: false }),
      Animated.spring(hien, { toValue: 1, friction: 5, tension: 55, useNativeDriver: false }),
    ]);
    chinh.start();
    return () => {
      hen.forEach(clearTimeout);
      chinh.stop(); denAnim.stop(); khoiAnim.forEach(a => a.stop()); nenAnim.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [luot, soXam]);

  const { lacDay, nhoDay, roiDay } = vatLy;
  const ongXoay = lac.interpolate({ inputRange: lacDay.moc, outputRange: lacDay.goc.map(g => `${g}deg`) });
  const ongNghieng = lac.interpolate({ inputRange: lacDay.moc, outputRange: lacDay.nghieng.map(g => `${g}deg`) });
  const ongNhay = lac.interpolate({ inputRange: lacDay.moc, outputRange: lacDay.nhay });
  const bongOng = lac.interpolate({
    inputRange: lacDay.moc,
    outputRange: lacDay.nhay.map(y => 1 + y / 55), // ống nhấc lên thì bóng nhỏ/mờ đi
  });

  // Que được chọn: nhô từng nấc theo nhịp xóc, rồi bật ra bay parabol, nảy trên bàn thờ.
  const queNhoY = lac.interpolate({ inputRange: nhoDay.moc, outputRange: nhoDay.cao.map(c => -c) });
  const queRoiX = roi.interpolate({ inputRange: roiDay.moc, outputRange: roiDay.x });
  const queRoiY = roi.interpolate({ inputRange: roiDay.moc, outputRange: roiDay.y });
  const queRoiXoay = roi.interpolate({ inputRange: roiDay.moc, outputRange: roiDay.goc.map(g => `${g}deg`) });

  const trangThai = [
    'Thành tâm khấn nguyện, nghĩ về việc muốn hỏi…',
    'Đang lắc ống xăm — xóc đều tay…',
    'Một que xăm đang nhô dần lên…',
    'Que xăm rơi xuống bàn thờ!',
    `Xăm số ${soXam} — Quẻ ${hex.name}`,
  ][pha];

  return (
    <View style={styles.sanKhau}>
      {/* nền chùa thật: bàn thờ đỏ, đèn lồng, tượng Phật phía sau */}
      <Image source={require('../../assets/nen-chua-xam-that.jpg')} style={styles.nenThat} resizeMode="cover" />
      <Text style={styles.tieuDe}>BỐC XĂM Ở CHÙA</Text>
      {khoi.map((v, i) => <KhoiNhang key={i} x={196 + i * 9} anim={v} tre={8 + i * 5} />)}

      {/* bóng ống trên bàn */}
      <Animated.View style={[styles.bongOng, { opacity: bongOng, transform: [{ scaleX: bongOng }] }]} />

      {/* ống xăm + que: cả cụm lắc, que bên trong xóc lệch pha nhau */}
      <Animated.View style={[styles.cumOng, {
        transform: [
          { perspective: 800 }, { translateY: ongNhay },
          { rotateZ: ongXoay }, { rotateX: ongNghieng },
        ],
      }]}>
        {QUE.map((q, i) => {
          // Mỗi que lò xo riêng đuổi theo ống: trễ pha + vượt đà khác nhau.
          const xoc = lac.interpolate({ inputRange: lacDay.moc, outputRange: vatLy.queXoc[i] });
          const lacNgang = lac.interpolate({
            inputRange: lacDay.moc,
            outputRange: lacDay.goc.map(g => `${q.nghieng - g * 0.42}deg`),
          });
          const sauScale = 1 - q.sau * 0.28;
          return (
            <Animated.View key={i} style={[styles.que, {
              left: 75 + q.x - 3.5, height: q.cao, opacity: 1 - q.sau * 0.35,
              transform: [{ translateY: xoc }, { rotate: lacNgang }, { scale: sauScale }],
            }]}>
              <View style={styles.queDau} />
            </Animated.View>
          );
        })}
        {/* que được chọn (trước nhất, đầu đỏ) */}
        <Animated.View style={[styles.queChon, {
          transform: [
            { translateX: queRoiX },
            { translateY: Animated.add(queNhoY, queRoiY) },
            { rotate: queRoiXoay },
          ],
        }]}>
          <View style={styles.queChonDau} />
          <Text style={styles.queChonSo}>{soXam}</Text>
        </Animated.View>
        {/* thân ống tre hình trụ: dải dọc sáng dần về giữa rồi tối hai mép */}
        <View style={styles.ong}>
          {['#5d3d1e', '#7a5227', '#96682f', '#b07f3a', '#c29247', '#b07f3a', '#96682f', '#7a5227', '#5d3d1e'].map((mau, i) => (
            <View key={i} style={[styles.daiOng, { backgroundColor: mau }]} />
          ))}
          <View style={[styles.dotTre, { top: 42 }]} />
          <View style={[styles.dotTre, { top: 118 }]} />
          <View style={styles.nhanOng}>
            <Text style={styles.nhanChu}>籤</Text>
            <Text style={styles.nhanChuNho}>XĂM</Text>
          </View>
        </View>
        {/* miệng ống elip: vành tre + lòng ống tối */}
        <View style={styles.miengOng}>
          <View style={styles.longOng} />
        </View>
      </Animated.View>

      <Text style={styles.trangThai}>{trangThai}</Text>

      {/* thẻ xăm hiện ra sau khi que rơi */}
      <Animated.View style={[styles.theXam, {
        opacity: hien,
        transform: [
          { perspective: 700 },
          { rotateY: hien.interpolate({ inputRange: [0, 1], outputRange: ['70deg', '0deg'] }) },
          { scale: hien.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
        ],
      }]}>
        <Text style={styles.theXamSo}>XĂM SỐ {soXam}</Text>
        <Text style={styles.theXamQue}>{hex.han}  Quẻ {hex.n}: {hex.name}</Text>
        <Text style={styles.theXamNghia}>{hex.yNghia}</Text>
      </Animated.View>

      <TouchableOpacity style={styles.nutXemLai} onPress={() => setLuot(luot + 1)}>
        <Text style={styles.nutXemLaiChu}>↻ Xem lại cảnh bốc xăm</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  sanKhau: {
    backgroundColor: '#1d1410', borderRadius: 18, borderWidth: 1, borderColor: '#6b4a2a',
    paddingVertical: 14, paddingHorizontal: 10, marginVertical: 10, overflow: 'hidden',
    alignItems: 'center', minHeight: 600,
  },
  nenThat: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' },
  maiChua: {
    position: 'absolute', top: -6, left: 30, right: 30, height: 34,
    backgroundColor: '#3a2418', borderBottomLeftRadius: 60, borderBottomRightRadius: 60,
    borderBottomWidth: 4, borderColor: '#8a5a30',
  },
  maiCong: { position: 'absolute', top: 16, width: 74, height: 16, borderRadius: 8, backgroundColor: '#3a2418' },
  cot: { position: 'absolute', top: 30, bottom: 90, width: 15, backgroundColor: '#5e1f1a', borderRadius: 5 },
  denO: { position: 'absolute', top: 26, alignItems: 'center', zIndex: 5 },
  denDay: { width: 2, height: 26, backgroundColor: '#8a5a30' },
  den: {
    width: 46, height: 54, borderRadius: 23, backgroundColor: '#b33124', borderWidth: 2,
    borderColor: VANG, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#ff9a3c', shadowOpacity: 0.8, shadowRadius: 14, elevation: 8,
  },
  denQuang: { position: 'absolute', width: 30, height: 40, borderRadius: 15, backgroundColor: 'rgba(255,190,90,0.55)' },
  denChu: { color: '#ffe9b0', fontSize: 22, fontWeight: '800' },
  denTua: { width: 3, height: 22, backgroundColor: VANG, marginTop: 2 },
  tieuDe: { color: VANG, fontSize: 16, fontWeight: '800', letterSpacing: 3, marginTop: 40, zIndex: 5 },
  banTho: { position: 'absolute', left: 18, right: 18, bottom: 118, height: 96 },
  matBan: {
    height: 44, backgroundColor: '#6e4525', borderRadius: 8, borderWidth: 1, borderColor: '#96682f',
    transform: [{ perspective: 600 }, { rotateX: '52deg' }],
  },
  thanhBan: { height: 20, backgroundColor: '#4c2e16', borderRadius: 4, marginTop: -12 },
  chanBan: { position: 'absolute', top: 48, width: 14, height: 48, backgroundColor: '#3a2210', borderRadius: 3 },
  luHuong: { position: 'absolute', left: 196, bottom: 196, alignItems: 'center' },
  luMieng: { width: 44, height: 12, borderRadius: 6, backgroundColor: '#8a6a34', borderWidth: 1.5, borderColor: VANG },
  luThan: { width: 34, height: 20, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, backgroundColor: '#6e5426' },
  khoi: { position: 'absolute', bottom: 238, width: 13, height: 34, borderRadius: 7, backgroundColor: '#e8e2d4' },
  nenO: { position: 'absolute', bottom: 178, alignItems: 'center' },
  luaNen: {
    width: 11, height: 20, borderRadius: 6, backgroundColor: '#ffb84d',
    shadowColor: '#ff9a3c', shadowOpacity: 0.9, shadowRadius: 10, elevation: 6,
  },
  thanNen: { width: 13, height: 30, borderRadius: 3, backgroundColor: DO, marginTop: 1 },
  bongOng: {
    position: 'absolute', bottom: 196, alignSelf: 'center', width: 168, height: 26,
    borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.55)',
  },
  cumOng: { width: 150, height: 330, marginTop: 66, alignItems: 'center' },
  que: {
    position: 'absolute', bottom: 168, width: 7, borderRadius: 3,
    backgroundColor: '#d9b878', borderWidth: 0.5, borderColor: '#a37f42',
  },
  queDau: { height: 15, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: DO },
  queChon: {
    position: 'absolute', bottom: 168, left: 88, width: 11, height: 172, borderRadius: 4,
    backgroundColor: '#ecca8a', borderWidth: 1, borderColor: '#a37f42', alignItems: 'center', zIndex: 6,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 5, shadowOffset: { width: 2, height: 3 }, elevation: 7,
  },
  queChonDau: { width: '100%', height: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: DO },
  queChonSo: { color: '#7a1f16', fontSize: 12, fontWeight: '900', marginTop: 5 },
  ong: {
    position: 'absolute', bottom: 0, width: 150, height: 190, flexDirection: 'row',
    borderBottomLeftRadius: 26, borderBottomRightRadius: 26, overflow: 'hidden',
    borderWidth: 1.5, borderColor: '#3f2812',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 9,
  },
  daiOng: { flex: 1, height: '100%' },
  dotTre: { position: 'absolute', left: 0, right: 0, height: 7, backgroundColor: 'rgba(63,40,18,0.55)' },
  nhanOng: {
    position: 'absolute', alignSelf: 'center', top: 58, width: 58, height: 86, borderRadius: 7,
    backgroundColor: '#8e2318', borderWidth: 2, borderColor: VANG, alignItems: 'center', justifyContent: 'center',
  },
  nhanChu: { color: '#ffe9b0', fontSize: 34, fontWeight: '800', lineHeight: 40 },
  nhanChuNho: { color: VANG, fontSize: 12, fontWeight: '800', letterSpacing: 3 },
  miengOng: {
    position: 'absolute', bottom: 176, width: 156, height: 36, borderRadius: 78,
    backgroundColor: '#caa15e', borderWidth: 2, borderColor: '#7a5227',
    alignItems: 'center', justifyContent: 'center', zIndex: 4,
    transform: [{ perspective: 600 }, { rotateX: '38deg' }],
  },
  longOng: { width: 132, height: 24, borderRadius: 66, backgroundColor: '#2a1a0c' },
  trangThai: { color: KEM, fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 10, paddingHorizontal: 10 },
  theXam: {
    marginTop: 10, width: '88%', borderRadius: 14, backgroundColor: '#fbf0d4',
    borderWidth: 2, borderColor: DO, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 5 }, elevation: 8,
  },
  theXamSo: { color: DO, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
  theXamQue: { color: '#4a2f0e', fontSize: 21, fontWeight: '800', textAlign: 'center', marginTop: 4 },
  theXamNghia: { color: '#6b5230', fontSize: 13.5, textAlign: 'center', marginTop: 3 },
  nutXemLai: { marginTop: 12, borderWidth: 1, borderColor: VANG, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  nutXemLaiChu: { color: VANG, fontSize: 12.5, fontWeight: '700' },
});
