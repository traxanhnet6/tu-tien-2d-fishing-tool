// Sân khấu GIEO QUẺ ĐỜI THƯỢNG CỔ bằng cỏ thi (Đại Diễn 50 thẻ):
// cảnh đêm trên đàn đá — trăng, núi, khói nhang, chiếu tre; 49 thẻ cỏ thi
// diễn đúng tam biến mỗi hào: phân nhị (chia hai phần) -> quải nhất (treo 1 thẻ)
// -> lặc tứ (đếm theo 4, thẻ đã đếm mờ dần, số dư sáng lên) -> quy kỳ (bỏ số dư,
// hai phần gộp lại). Chuyển động dùng lò xo có vượt đà + tắt dần như tay người thật,
// số thẻ hiển thị đúng số thật của lần gieo (chiTiet từ core.gieoCoThi).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { rngHat } from '../lib/vatly';

// Ảnh thật: đàn đá đêm trăng + chiếu tre, thẻ cỏ thi khô thật (6 vân khác nhau).
const NEN_DAN_DA = require('../../assets/nen-dan-da-thuong-co.jpg');
const THE_CO_THI = [
  require('../../assets/the-co-thi-1.jpg'), require('../../assets/the-co-thi-2.jpg'),
  require('../../assets/the-co-thi-3.jpg'), require('../../assets/the-co-thi-4.jpg'),
  require('../../assets/the-co-thi-5.jpg'), require('../../assets/the-co-thi-6.jpg'),
];
const VANG = '#e8c476';
const DO = '#e4573d';
const KEM = '#f5ecd7';
const TEN_HAO = { 6: 'lão âm — ĐỘNG', 7: 'thiếu dương', 8: 'thiếu âm', 9: 'lão dương — ĐỘNG' };
const NHIP_BIEN = 700; // ms cho một biến (phân nhị + lặc tứ + quy kỳ)

const SAO = [[7, 8], [16, 18], [28, 6], [42, 13], [57, 7], [71, 16], [84, 8], [93, 20], [12, 30], [88, 32]];

// Một chồng thẻ cỏ thi xòe quạt; khi đếm lặc tứ, thẻ đã đếm mờ dần theo lượt quét,
// số dư cuối cùng sáng vàng. soThe = số thẻ thật, chi ve toi da 18 the dai dien.
function ChongCoThi({ soThe, du, dem, huong, hat }) {
  const the = useMemo(() => {
    const rng = rngHat(hat * 131 + soThe);
    const n = Math.min(18, soThe);
    return Array.from({ length: n }, (_, i) => ({
      goc: (i / Math.max(1, n - 1) - 0.5) * 30 + (rng() - 0.5) * 4,
      cao: 104 + rng() * 26,
      lech: (i - n / 2) * 4.6 + (rng() - 0.5) * 3,
      mau: ['#c9a45c', '#b8934a', '#d9b878', '#a37f42'][i % 4],
    }));
  }, [soThe, hat]);
  const n = the.length;
  return (
    <View style={styles.chong}>
      {the.map((t, i) => {
        // Thẻ thuộc số dư nằm cuối chồng: sáng lên khi đếm xong.
        const laDu = i >= n - du;
        const mo = dem.interpolate({
          inputRange: [0, Math.max(0.01, i / n), Math.min(1, (i + 1) / n), 1],
          outputRange: [1, 1, laDu ? 1 : 0.22, laDu ? 1 : 0.22],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View key={i} style={[styles.theCo, {
            height: t.cao, opacity: mo,
            left: 54 + t.lech,
            transform: [{ rotate: `${t.goc + huong * 4}deg` }],
            borderColor: laDu ? VANG : 'rgba(90,64,28,0.7)',
            borderWidth: laDu ? 1.6 : 0.7,
          }]}>
            <Image source={THE_CO_THI[i % THE_CO_THI.length]} style={styles.theCoAnh} resizeMode="cover" />
            {laDu ? <View style={styles.theCoSang} /> : null}
          </Animated.View>
        );
      })}
    </View>
  );
}

export function SanKhauThuongCo({ hex, bien, lines, dong = [], values, coThi }) {
  // Chuẩn hóa props như sân khấu quẻ (2.5.8): dữ liệu thiếu/xấu không sập cảnh.
  const hexAnToan = hex && hex.name ? hex : { han: '', n: '', name: '', yNghia: '' };
  const linesAnToan = Array.isArray(lines) && lines.length === 6 ? lines : [1, 1, 1, 0, 0, 0];
  const dongAnToan = Array.isArray(dong) ? dong : [];
  const valuesAnToan = Array.isArray(values) && values.length === 6 ? values : linesAnToan.map(l => (l === 1 ? 7 : 8));
  const chiTietMacDinh = { trai: 24, phai: 25, duTrai: 0, duPhai: 0, boDi: 5, conLai: 44 };
  const coThiAnToan = Array.isArray(coThi) && coThi.length === 6
    && coThi.every(h => Array.isArray(h) && h.length === 3 && h.every(b => b && typeof b === 'object'))
    ? coThi
    : Array.from({ length: 6 }, () => [chiTietMacDinh, chiTietMacDinh, chiTietMacDinh]);
  const [luot, setLuot] = useState(0);
  const [buoc, setBuoc] = useState(-1); // -1 khấn, 0..17 biến, 18 xong
  const [phaCon, setPhaCon] = useState(0); // 0 phân nhị, 1 lặc tứ, 2 quy kỳ
  const tach = useRef(new Animated.Value(0)).current;
  const dem = useRef(new Animated.Value(0)).current;
  const treo = useRef(new Animated.Value(0)).current;
  const haoAnim = useRef(linesAnToan.map(() => new Animated.Value(0))).current;
  const tenAnim = useRef(new Animated.Value(0)).current;
  const khoi = useRef(new Animated.Value(0)).current;
  const dungRef = useRef(false);

  const haoHienTai = buoc < 0 ? 0 : Math.min(5, Math.floor(buoc / 3));
  const bienHienTai = buoc < 0 ? 0 : buoc % 3;
  const chiTiet = coThiAnToan[haoHienTai][bienHienTai];
  const haoDaXong = buoc < 0 ? 0 : Math.min(6, Math.floor((buoc + (phaCon === 2 ? 1 : 0)) / 3));

  useEffect(() => {
    dungRef.current = false;
    setBuoc(-1); setPhaCon(0);
    haoAnim.forEach(v => v.setValue(0));
    tenAnim.setValue(0);
    const khoiAnim = Animated.loop(Animated.sequence([
      Animated.timing(khoi, { toValue: 1, duration: 4200, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(khoi, { toValue: 0, duration: 0, useNativeDriver: false }),
    ]));
    khoiAnim.start();
    const hen = [];
    const chayBien = (b) => {
      if (dungRef.current) return;
      if (b >= 18) {
        setBuoc(18);
        Animated.spring(tenAnim, { toValue: 1, friction: 5, tension: 55, useNativeDriver: false }).start();
        return;
      }
      setBuoc(b); setPhaCon(0);
      tach.setValue(0); dem.setValue(0); treo.setValue(0);
      // Phân nhị: hai tay tách chồng thẻ, lò xo vượt đà nhẹ rồi yên.
      Animated.spring(tach, { toValue: 1, friction: 7.5, tension: 62, useNativeDriver: false }).start();
      Animated.spring(treo, { toValue: 1, friction: 6, tension: 70, delay: 140, useNativeDriver: false }).start();
      hen.push(setTimeout(() => {
        if (dungRef.current) return;
        setPhaCon(1);
        // Lặc tứ: quét đếm theo 4, nhanh dần về cuối như tay đã quen nhịp.
        Animated.timing(dem, { toValue: 1, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: false }).start();
      }, 250));
      hen.push(setTimeout(() => {
        if (dungRef.current) return;
        setPhaCon(2);
        // Quy kỳ: gộp hai phần lại, số dư bỏ sang khay.
        Animated.spring(tach, { toValue: 0, friction: 8, tension: 66, useNativeDriver: false }).start();
        Animated.timing(treo, { toValue: 0, duration: 220, useNativeDriver: false }).start();
        if ((b + 1) % 3 === 0) {
          const hao = (b + 1) / 3 - 1;
          Animated.spring(haoAnim[hao], { toValue: 1, friction: 6, tension: 85, delay: 120, useNativeDriver: false }).start();
        }
      }, 560));
      hen.push(setTimeout(() => chayBien(b + 1), NHIP_BIEN));
    };
    hen.push(setTimeout(() => chayBien(0), 850));
    return () => { dungRef.current = true; hen.forEach(clearTimeout); khoiAnim.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [luot, hexAnToan.n]);

  function boQua() {
    dungRef.current = true;
    setBuoc(18); setPhaCon(2);
    haoAnim.forEach(v => v.setValue(1));
    tenAnim.setValue(1);
    tach.setValue(0); dem.setValue(1); treo.setValue(0);
  }

  const trangThai = buoc < 0
    ? 'Đàn đá đêm trăng — gác 1 thẻ Thái Cực, cầm 49 thẻ cỏ thi, thành tâm nghĩ việc muốn hỏi…'
    : buoc >= 18
      ? (dongAnToan.length ? `Hào động: ${dongAnToan.join(', ')} — quẻ biến thành ${bien ? bien.name : ''}` : 'Quẻ tĩnh — không có hào động')
      : phaCon === 0
        ? `Hào ${haoHienTai + 1}/6 · Biến ${bienHienTai + 1}/3 — Phân nhị: trái ${chiTiet.trai} thẻ (trời), phải ${chiTiet.phai} thẻ (đất); quải nhất treo 1 thẻ`
        : phaCon === 1
          ? `Lặc tứ đếm theo 4 — dư trái ${chiTiet.duTrai}, dư phải ${chiTiet.duPhai}`
          : `Quy kỳ: bỏ đi ${chiTiet.boDi} thẻ, còn ${chiTiet.conLai} thẻ${bienHienTai === 2 ? ` → chia 4 được ${valuesAnToan[haoHienTai]} (${TEN_HAO[valuesAnToan[haoHienTai]]})` : ''}`;

  const tachTrai = tach.interpolate({ inputRange: [0, 1], outputRange: [-34, -88] });
  const tachPhai = tach.interpolate({ inputRange: [0, 1], outputRange: [34, 88] });
  const treoY = treo.interpolate({ inputRange: [0, 1], outputRange: [26, -34] });
  const treoXoay = treo.interpolate({ inputRange: [0, 1], outputRange: ['24deg', '4deg'] });

  return (
    <View style={styles.sanKhau}>
      <Image source={NEN_DAN_DA} style={styles.nenDanDa} resizeMode="cover" />
      <View style={styles.nenDanPhu} />
      <Text style={styles.tieuDeBan}>GIEO QUẺ THƯỢNG CỔ — CỎ THI ĐẠI DIỄN</Text>
      <Text style={styles.phuDeBan}>50 thẻ gác 1 Thái Cực · dùng 49 · tam biến thành hào</Text>
      {/* khói nhang bay lên từ lư đồng trong ảnh nền */}
      <Animated.View style={[styles.khoi, {
        opacity: khoi.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.4, 0] }),
        transform: [
          { translateY: khoi.interpolate({ inputRange: [0, 1], outputRange: [0, -72] }) },
          { translateX: khoi.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 9, -7] }) },
        ],
      }]} />

      {/* hai phần cỏ thi + thẻ treo */}
      <View style={styles.khuCoThi}>
        <Animated.View style={[styles.phan, { transform: [{ translateX: tachTrai }] }]}>
          <ChongCoThi soThe={chiTiet.trai} du={chiTiet.duTrai} dem={dem} huong={-1} hat={haoHienTai * 3 + bienHienTai + 1} />
          <Text style={styles.nhanPhan}>TRỜI · {chiTiet.trai}</Text>
        </Animated.View>
        <Animated.View style={[styles.theTreo, {
          opacity: treo,
          transform: [{ translateY: treoY }, { rotate: treoXoay }],
        }]}>
          <Image source={THE_CO_THI[2]} style={styles.theCoAnh} resizeMode="cover" />
          <Text style={styles.theTreoChu}>treo</Text>
        </Animated.View>
        <Animated.View style={[styles.phan, { transform: [{ translateX: tachPhai }] }]}>
          <ChongCoThi soThe={chiTiet.phai - 1} du={chiTiet.duPhai} dem={dem} huong={1} hat={haoHienTai * 3 + bienHienTai + 41} />
          <Text style={styles.nhanPhan}>ĐẤT · {chiTiet.phai - 1}</Text>
        </Animated.View>
      </View>

      <Text style={styles.trangThai}>{trangThai}</Text>

      {/* hào vẽ dần từ dưới lên */}
      <View style={styles.queVe}>
        {[5, 4, 3, 2, 1, 0].map(i => {
          const l = linesAnToan[i];
          const pos = i + 1;
          const laDong = dongAnToan.includes(pos);
          const mau = laDong ? DO : VANG;
          return (
            <Animated.View key={pos} style={[styles.hangHao, {
              opacity: haoAnim[i],
              transform: [
                { translateY: haoAnim[i].interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
                { scaleX: haoAnim[i].interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) },
              ],
            }]}>
              {l === 1
                ? <View style={[styles.vach, { backgroundColor: mau }]} />
                : (
                  <View style={styles.vachDut}>
                    <View style={[styles.vachNua, { backgroundColor: mau }]} />
                    <View style={[styles.vachNua, { backgroundColor: mau }]} />
                  </View>
                )}
              <Text style={[styles.nhanHao, laDong && { color: DO }]}>
                {haoDaXong > i || buoc >= 18 ? `${valuesAnToan[i]} · hào ${pos}${laDong ? ' động' : ''}` : ''}
              </Text>
            </Animated.View>
          );
        })}
      </View>

      <Animated.View style={{
        alignItems: 'center', opacity: tenAnim,
        transform: [{ scale: tenAnim.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }) }],
      }}>
        <Text style={styles.tenQue}>{hexAnToan.han}  Quẻ {hexAnToan.n}: {hexAnToan.name}{bien ? `  →  ${bien.name}` : ''}</Text>
        <Text style={styles.nghiaQue}>{hexAnToan.yNghia}</Text>
      </Animated.View>

      <View style={styles.hangNut}>
        {buoc < 18 ? (
          <TouchableOpacity style={styles.nut} onPress={boQua}>
            <Text style={styles.nutChu}>Bỏ qua cảnh gieo ››</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.nut} onPress={() => setLuot(luot + 1)}>
          <Text style={styles.nutChu}>↻ Xem lại cảnh gieo cỏ thi</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sanKhau: {
    backgroundColor: '#0e1420', borderRadius: 18, borderWidth: 1, borderColor: '#46536b',
    paddingVertical: 16, paddingHorizontal: 12, marginVertical: 10, overflow: 'hidden',
    alignItems: 'center', minHeight: 620,
  },
  quangTrang: { position: 'absolute', top: -40, right: -24, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(232,196,118,0.15)' },
  trang: { position: 'absolute', top: 18, right: 28, width: 46, height: 46, borderRadius: 23, backgroundColor: '#f3e2ae' },
  sao: { position: 'absolute', width: 3, height: 3, borderRadius: 2, backgroundColor: '#ffe9b0', opacity: 0.8 },
  nui: { position: 'absolute', width: 150, height: 150, backgroundColor: '#18253a', transform: [{ rotate: '45deg' }], opacity: 0.9 },
  tieuDe: { color: VANG, fontSize: 15, fontWeight: '800', letterSpacing: 2.5, textAlign: 'center', zIndex: 5 },
  phuDe: { color: '#aebdd2', fontSize: 11.5, marginTop: 3, zIndex: 5 },
  danDa: { position: 'absolute', left: 14, right: 14, bottom: 196, height: 92, alignItems: 'center' },
  matDan: {
    width: '100%', height: 52, backgroundColor: '#39445a', borderRadius: 10,
    borderWidth: 1, borderColor: '#5a6a88',
    transform: [{ perspective: 650 }, { rotateX: '54deg' }],
  },
  chieuTre: {
    position: 'absolute', top: 2, width: '72%', height: 40, borderRadius: 6, overflow: 'hidden',
    backgroundColor: '#8a6f3c', flexDirection: 'row',
    transform: [{ perspective: 650 }, { rotateX: '54deg' }],
  },
  nanChieu: { flex: 1, borderRightWidth: 1, borderColor: 'rgba(70,50,20,0.55)', backgroundColor: 'rgba(217,184,120,0.35)' },
  luDong: { position: 'absolute', right: 34, bottom: 252, alignItems: 'center' },
  luMieng: { width: 40, height: 11, borderRadius: 6, backgroundColor: '#7d6434', borderWidth: 1.5, borderColor: VANG },
  luThan: { width: 30, height: 19, borderBottomLeftRadius: 13, borderBottomRightRadius: 13, backgroundColor: '#5f4c26' },
  khoi: { position: 'absolute', right: 46, bottom: 292, width: 12, height: 36, borderRadius: 6, backgroundColor: '#e8e2d4' },
  khuCoThi: { height: 196, width: '100%', alignItems: 'center', justifyContent: 'flex-end', marginTop: 26 },
  phan: { position: 'absolute', bottom: 0, alignItems: 'center' },
  chong: { width: 112, height: 142 },
  theCo: {
    position: 'absolute', bottom: 0, width: 7.5, borderRadius: 3.5, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 3, shadowOffset: { width: 1, height: 2 },
  },
  theCoDau: { height: 13, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: '#7a4a22' },
  nhanPhan: { color: '#ffe9b8', fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginTop: 4, backgroundColor: 'rgba(8,12,24,0.66)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' },
  theTreo: {
    position: 'absolute', bottom: 96, width: 10, height: 128, overflow: 'hidden', borderRadius: 4,
    backgroundColor: '#ecca8a', borderWidth: 1, borderColor: VANG, alignItems: 'center', zIndex: 6,
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 5, shadowOffset: { width: 2, height: 3 }, elevation: 7,
  },
  theTreoChu: { color: '#7a4a22', fontSize: 9, fontWeight: '800', marginTop: 16, transform: [{ rotate: '90deg' }] },
  trangThai: { color: KEM, fontSize: 13.5, fontWeight: '700', textAlign: 'center', marginVertical: 12, paddingHorizontal: 12, paddingVertical: 8, minHeight: 38, backgroundColor: 'rgba(8,12,24,0.68)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(232,196,118,0.35)', alignSelf: 'stretch', marginHorizontal: 4 },
  queVe: { alignItems: 'center', backgroundColor: 'rgba(8,12,24,0.62)', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 1, borderColor: 'rgba(232,196,118,0.3)' },
  hangHao: { flexDirection: 'row', alignItems: 'center', marginVertical: 3.5 },
  vach: { width: 158, height: 15, borderRadius: 4 },
  vachDut: { width: 158, flexDirection: 'row', justifyContent: 'space-between' },
  vachNua: { width: 68, height: 15, borderRadius: 4 },
  nhanHao: { color: '#aebdd2', fontSize: 11.5, marginLeft: 7, width: 86 },
  tenQue: { color: VANG, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 6, fontSize: 21, fontWeight: '800', textAlign: 'center', marginTop: 12 },
  nghiaQue: { color: KEM, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 5, fontSize: 13.5, textAlign: 'center', marginTop: 3, paddingHorizontal: 14 },
  hangNut: { flexDirection: 'row', marginTop: 12 },
  nut: { backgroundColor: 'rgba(8,12,24,0.72)', borderWidth: 1, borderColor: '#b8862e', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, marginHorizontal: 5 },
  nutChu: { color: VANG, fontSize: 12.5, fontWeight: '700' },
  nenDanDa: { position: 'absolute', left: 0, right: 0, top: -70, width: '100%', height: '116%' },
  nenDanPhu: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(6,10,22,0.16)' },
  tieuDeBan: {
    color: '#ffe9b8', fontSize: 14.5, fontWeight: '800', letterSpacing: 2.2, textAlign: 'center', zIndex: 5,
    backgroundColor: 'rgba(8,12,24,0.66)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6, overflow: 'hidden',
  },
  phuDeBan: {
    color: '#dbe6f5', fontSize: 11.5, marginTop: 6, zIndex: 5,
    backgroundColor: 'rgba(8,12,24,0.55)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3, overflow: 'hidden',
  },
  theCoAnh: { width: '100%', height: '100%' },
  theCoSang: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,214,120,0.34)' },
});
