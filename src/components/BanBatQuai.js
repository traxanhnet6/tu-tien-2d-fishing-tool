// Ban Bat quai 12 cung chuyen dong + La ban Bat quai hoat dong that (2.3.0):
// - 12 cung tu vi xep quanh ban Bat quai theo dia chi (Ty o chinh Bac, di
//   theo chieu kim dong ho nhu la ban), dia Bat quai o giua quay cham, vong
//   sang chay lan luot qua 12 cung theo thu tu Menh -> Huynh De, cham vao
//   cung nao thi dung lai xem cung do.
// - La ban dung cam bien tu truong that cua dien thoai (Magnetometer cua
//   expo-sensors): dia 24 son + 8 que Hau Thien tu quay sao cho chu Bac luon
//   chi ve Bac tu truong, kim do co dinh o tren chi huong dinh may dang quay.
//   Ban dung cu chua co cam bien thi keo tay xoay dia de xem thu, ghi ro.
// Goc huong tinh o src/lib/laban.js (co test rieng).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Image, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ANH_CUNG_TU_VI, ANH_LA_BAN_BAT_QUAI, HAN_TU_CUNG_TU_VI, HAN_TU_CHI_TU_VI, DaiChinhTinh } from './HinhSaoTuVi';
import { TAM_HUONG_BAT_QUAI, HAI_MUOI_BON_SON, huongBuNghieng, huongTuDinhVi, lamMuotGoc, gocQuayLienTuc, huongBatQuaiTheoGoc, sonTheoGoc, danhGiaTuTruong, chuanHoaGoc } from '../lib/laban';

// Mat dia dong that (anh giong that chup tu tren xuong): van dong, vong khac,
// thai cuc o tam. Chu so/son/que khac ro net ve de len tren theo dung goc.
const ANH_MAT_DIA_LA_BAN = require('../../assets/tuvi-trung-hoa/mat-dia-la-ban-that.jpg');
// Vach chia do quanh dia: moi 5 do mot vach, dai hon o moi 15/45 do.
const VACH_DO = Array.from({ length: 72 }, (_, i) => i * 5);
const SO_DO = Array.from({ length: 8 }, (_, i) => i * 45); // chi 8 huong chinh cho gon

const THU_TU_CUNG = ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ'];
const VANG = '#e8c476';
const DO = '#c0392b';

// Vi tri quanh ban: chi 0 (Ty) o chinh tren (Bac), tang theo chieu kim dong ho.
function viTriChi(chi, banKinh, tam) {
  const theta = (chi * 30 - 90) * Math.PI / 180;
  return { x: tam + banKinh * Math.cos(theta), y: tam + banKinh * Math.sin(theta) };
}
function viTriGoc(goc, banKinh, tam) {
  const theta = (goc - 90) * Math.PI / 180;
  return { x: tam + banKinh * Math.cos(theta), y: tam + banKinh * Math.sin(theta) };
}

// Ba vach hao cua mot que don, ve tu tren xuong (hao tren -> hao duoi).
function HaoQue({ hao, mau, rong = 22 }) {
  return (
    <View style={{ alignItems: 'center' }}>
      {[...hao].reverse().map((h, i) => h === 1 ? (
        <View key={i} style={{ width: rong, height: 3.5, backgroundColor: mau, marginVertical: 1.2, borderRadius: 1 }} />
      ) : (
        <View key={i} style={{ flexDirection: 'row', width: rong, justifyContent: 'space-between', marginVertical: 1.2 }}>
          <View style={{ width: rong * 0.41, height: 3.5, backgroundColor: mau, borderRadius: 1 }} />
          <View style={{ width: rong * 0.41, height: 3.5, backgroundColor: mau, borderRadius: 1 }} />
        </View>
      ))}
    </View>
  );
}

// Mot o cung tren ban: anh nguoi that co trang cua cung, nay len khi den luot.
function OCung({ cung, x, y, dangSang, huongDangChi, tre, onPress }) {
  const nay = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(nay, { toValue: 1, friction: 6, tension: 60, delay: tre, useNativeDriver: false }).start();
  }, []);
  const scale = nay.interpolate({ inputRange: [0, 1], outputRange: [0.3, dangSang ? 1.22 : 1] });
  return (
    <Animated.View style={[st.oCung, {
      left: x - 31, top: y - 31, opacity: nay,
      transform: [{ scale }],
      borderColor: dangSang ? DO : huongDangChi ? '#f1c40f' : cung.laMenh ? DO : '#b8862f',
      borderWidth: dangSang || huongDangChi ? 3 : 1.5,
      zIndex: dangSang ? 5 : 2,
    }]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ alignItems: 'center' }}>
        <Image source={ANH_CUNG_TU_VI[cung.cung]} style={st.anhOCung} resizeMode="cover" />
        <Text style={[st.nhanOCung, dangSang && { backgroundColor: DO }]} numberOfLines={1}>
          {cung.cung} · {cung.chiTen}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function BanBatQuai12Cung({ ls, chiLaBan = false }) {
  const S = Math.min(352, Dimensions.get('window').width - 36);
  const tam = S / 2;
  const D = S - 30; // duong kinh dia dong trong khung go
  const R = D / 2;
  const quayDia = useRef(new Animated.Value(0)).current;
  const [luot, setLuot] = useState(0); // chi so trong THU_TU_CUNG dang sang
  const [tuChay, setTuChay] = useState(true);
  const [huong, setHuong] = useState(null); // goc huong la ban (do), null = chua co
  // dang-tim | dinh-vi | tu-truong | tu-choi-quyen | khong-du-lieu | khong-co
  const [camBien, setCamBien] = useState('dang-tim');
  const [doChinhXac, setDoChinhXac] = useState(null); // accuracy 0..3 cua huong he thong
  const [lanThu, setLanThu] = useState(0); // bam "Bat lai la ban" tang len de doc lai cam bien
  const [tuTruong, setTuTruong] = useState(null);
  const [lechChinh, setLechChinh] = useState(0); // hieu chinh tay (do)
  const huongMuot = useRef(null);
  const quayLaBan = useRef(new Animated.Value(0)).current;
  const quayLaBanSo = useRef(0);

  const cungTheoThuTu = useMemo(
    () => (ls ? THU_TU_CUNG.map(ten => ls.cungList.find(c => c.cung === ten)) : []),
    [ls]
  );
  const cungDangXem = cungTheoThuTu[luot];
  const huongHieu = huong == null ? null : chuanHoaGoc(huong + lechChinh);
  const son = huongHieu == null ? null : sonTheoGoc(huongHieu);
  const huongBQ = huongHieu == null ? null : huongBatQuaiTheoGoc(huongHieu);

  // Dia Bat quai o giua quay cham mot vong 90 giay, khong dung.
  useEffect(() => {
    const anim = Animated.loop(Animated.timing(quayDia, {
      toValue: 1, duration: 90000, easing: Easing.linear, useNativeDriver: false,
    }));
    anim.start();
    return () => anim.stop();
  }, []);

  // Vong sang chay lan luot 12 cung khi tuChay.
  useEffect(() => {
    if (!tuChay) return undefined;
    const id = setInterval(() => setLuot(v => (v + 1) % 12), 1600);
    return () => clearInterval(id);
  }, [tuChay]);

  // La ban chay that (2.5.6): uu tien huong he thong cua expo-location
  // (watchHeadingAsync, da bu nghieng san nhu la ban cua may, can quyen vi
  // tri khi dung app — chi doc huong, khong luu/gui vi tri). Khong duoc
  // quyen/khong co thi lui ve tu truong + gia toc bu nghieng (cam nghieng
  // van dung, ban cu chi doc x/y nam ngang nen cam tay la dung/sai huong).
  // Khong nguon nao cho du lieu sau 5 giay thi bao ro + nut bat lai + keo tay.
  useEffect(() => {
    let huy = false;
    let subHeading = null;
    let subMag = null;
    let subAcc = null;
    let coDuLieu = false;
    let giaTocMoi = null;
    setCamBien('dang-tim');
    const capNhatHuong = (goc, nguon) => {
      if (huy || goc == null) return;
      coDuLieu = true;
      huongMuot.current = lamMuotGoc(huongMuot.current, goc, 0.25);
      setHuong(huongMuot.current);
      setCamBien(nguon);
    };
    const docTuTruong = async () => {
      try {
        const { Magnetometer, Accelerometer } = require('expo-sensors');
        const co = await Magnetometer.isAvailableAsync();
        if (huy) return;
        if (!co) { setCamBien('khong-co'); return; }
        Magnetometer.setUpdateInterval(100);
        Accelerometer.setUpdateInterval(100);
        subAcc = Accelerometer.addListener(d => { giaTocMoi = d; });
        subMag = Magnetometer.addListener(d => {
          setTuTruong(danhGiaTuTruong(d.x, d.y, d.z));
          const goc = huongBuNghieng(d, giaTocMoi);
          if (goc != null) capNhatHuong(goc, 'tu-truong');
        });
      } catch (e) {
        if (!huy) setCamBien('khong-co');
      }
    };
    (async () => {
      try {
        const Location = require('expo-location');
        const quyen = await Location.requestForegroundPermissionsAsync();
        if (huy) return;
        if (!quyen.granted) {
          setCamBien('tu-choi-quyen');
          docTuTruong();
          return;
        }
        subHeading = await Location.watchHeadingAsync(ketQua => {
          const chon = huongTuDinhVi(ketQua);
          if (!chon) return;
          setDoChinhXac(chon.accuracy);
          capNhatHuong(chon.huong, 'dinh-vi');
        });
        if (huy && subHeading) subHeading.remove();
      } catch (e) {
        if (!huy) docTuTruong();
      }
    })();
    const henGio = setTimeout(() => {
      if (!huy && !coDuLieu) {
        setCamBien(prev => (prev === 'tu-choi-quyen' ? prev : 'khong-du-lieu'));
        if (!subMag) docTuTruong();
      }
    }, 5000);
    return () => {
      huy = true;
      clearTimeout(henGio);
      if (subHeading) subHeading.remove();
      if (subMag) subMag.remove();
      if (subAcc) subAcc.remove();
    };
  }, [lanThu]);

  // Dia la ban quay nguoc goc huong de chu Bac luon chi ve Bac tu truong.
  useEffect(() => {
    if (huong == null) return;
    const dich = gocQuayLienTuc(quayLaBanSo.current, -(huong + lechChinh));
    quayLaBanSo.current = dich;
    quayLaBan.setValue(dich);
  }, [huong, lechChinh]);

  // Keo tay xoay dia khi khong co cam bien (xem thu) hoac muon doi huong thu.
  const keoRef = useRef(null);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => camBien !== 'dinh-vi' && camBien !== 'tu-truong',
    onMoveShouldSetPanResponder: () => camBien !== 'dinh-vi' && camBien !== 'tu-truong',
    onPanResponderGrant: (e) => {
      const { locationX, locationY } = e.nativeEvent;
      keoRef.current = {
        gocKeo: Math.atan2(locationY - tam, locationX - tam) * 180 / Math.PI,
        huongDau: huongMuot.current || 0,
      };
    },
    onPanResponderMove: (e) => {
      if (!keoRef.current) return;
      const { locationX, locationY } = e.nativeEvent;
      const gocKeo = Math.atan2(locationY - tam, locationX - tam) * 180 / Math.PI;
      const moi = chuanHoaGoc(keoRef.current.huongDau - (gocKeo - keoRef.current.gocKeo));
      huongMuot.current = moi;
      setHuong(moi);
    },
  }), [camBien, tam]);

  const quayDiaDeg = quayDia.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const quayLaBanDeg = quayLaBan.interpolate({
    inputRange: [-720, 720], outputRange: ['-720deg', '720deg'],
  });
  // Chu tren dia quay nguoc lai dung bang goc dia, nen chu luon thang dung
  // de doc o moi huong, khong bao gio bi nguoc o nua duoi dia.
  const quayNguocDeg = quayLaBan.interpolate({
    inputRange: [-720, 720], outputRange: ['720deg', '-720deg'],
  });

  return (
    <View>
      {!chiLaBan && ls ? (
      <View>
      <Text style={st.tieuDe}>Bàn Bát quái 12 cung chuyển động</Text>
      <Text style={st.ghiChu}>
        12 cung xếp quanh bàn Bát quái theo địa chi (Tý ở chính Bắc, đi theo chiều kim đồng hồ như la bàn),
        đĩa Bát quái ở giữa quay chậm, vòng sáng chạy lần lượt từ cung Mệnh. Chạm vào cung nào để dừng xem cung đó.
        Cung viền vàng là cung đóng tại địa chi mà la bàn bên dưới đang chỉ tới.
      </Text>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: S, height: S }}>
          <View style={[st.vongBan, { width: S, height: S, borderRadius: S / 2 }]} />
          <Animated.View style={[st.diaGiua, {
            width: S - 148, height: S - 148, borderRadius: (S - 148) / 2,
            left: 74, top: 74, transform: [{ rotate: quayDiaDeg }],
          }]}>
            <Image source={ANH_LA_BAN_BAT_QUAI} style={{ width: '100%', height: '100%', borderRadius: (S - 148) / 2 }} resizeMode="cover" />
            {TAM_HUONG_BAT_QUAI.map(h => {
              const p = viTriGoc(h.goc, (S - 148) / 2 - 24, (S - 148) / 2);
              return (
                <View key={h.que} style={[st.oQue, { left: p.x - 18, top: p.y - 20 }]}>
                  <HaoQue hao={h.hao} mau="#ffe9b0" />
                  <Text style={st.nhanQue}>{h.que} {h.han}</Text>
                </View>
              );
            })}
          </Animated.View>
          <View style={[st.tamBan, { left: tam - 34, top: tam - 24 }]}>
            <Text style={st.chuTamBan}>紫微斗數</Text>
            <Text style={st.chuTamBanNho}>Mệnh {ls.menhCungTen}</Text>
          </View>
          {ls.cungList.map(c => {
            const p = viTriChi(c.chi, tam - 34, tam);
            return (
              <OCung key={c.chi} cung={c} x={p.x} y={p.y}
                dangSang={cungDangXem && c.cung === cungDangXem.cung}
                huongDangChi={!!(son && son.chi && son.chi === c.chiTen)}
                tre={c.chi * 70}
                onPress={() => { setTuChay(false); setLuot(THU_TU_CUNG.indexOf(c.cung)); }} />
            );
          })}
        </View>
      </View>
      {cungDangXem ? (
        <View style={st.khungCungXem}>
          <Image source={ANH_CUNG_TU_VI[cungDangXem.cung]} style={st.anhCungXem} resizeMode="cover" />
          <View style={{ flex: 1 }}>
            <Text style={st.tenCungXem}>
              Cung {cungDangXem.cung} {HAN_TU_CUNG_TU_VI[cungDangXem.cung]} · {cungDangXem.chiTen} {HAN_TU_CHI_TU_VI[cungDangXem.chiTen]}
              {cungDangXem.laMenh ? ' [Mệnh]' : ''}{cungDangXem.laThan ? ' [Thân]' : ''}
            </Text>
            <DaiChinhTinh saoList={cungDangXem.sao} />
            <Text style={st.luanCungXem}>{cungDangXem.luan}</Text>
          </View>
        </View>
      ) : null}
      <TouchableOpacity style={st.nut} onPress={() => setTuChay(v => !v)}>
        <Text style={st.chuNut}>{tuChay ? 'Dừng vòng sáng tại cung này' : 'Chạy vòng sáng qua 12 cung'}</Text>
      </TouchableOpacity>

      </View>
      ) : null}
      <Text style={[st.tieuDe, { marginTop: chiLaBan ? 0 : 16 }]}>La bàn Bát quái hoạt động thật</Text>
      <Text style={st.ghiChu}>
        {camBien === 'dinh-vi'
          ? `La bàn đang chạy bằng hướng hệ thống của điện thoại (đã bù nghiêng, cầm nghiêng vẫn đúng${doChinhXac != null ? `, độ chính xác mức ${doChinhXac}/3` : ''}). Đỉnh máy quay về hướng cần đo, tránh xa kim loại và nam châm; đĩa tự quay để chữ Bắc chỉ về Bắc, chữ trên đĩa luôn thẳng đứng dễ đọc, sơn/quẻ đang chỉ tới sáng đỏ trên đĩa. Nếu kim lệch, cầm máy xoay hình số 8 vài vòng để hiệu chuẩn.`
          : camBien === 'tu-truong'
            ? 'La bàn đang chạy bằng cảm biến từ trường + gia tốc bù nghiêng của điện thoại. Đỉnh máy quay về hướng cần đo, tránh xa kim loại và nam châm; đĩa tự quay để chữ Bắc chỉ về Bắc từ trường, sơn/quẻ đang chỉ tới sáng đỏ trên đĩa. Nếu kim lệch, cầm máy xoay hình số 8 vài vòng để hiệu chuẩn.'
            : camBien === 'dang-tim'
              ? 'Đang bật la bàn: app sẽ xin quyền vị trí khi dùng app để đọc hướng hệ thống (chỉ đọc hướng, không lưu hay gửi vị trí của bạn). Hãy bấm Cho phép khi máy hỏi.'
              : camBien === 'tu-choi-quyen'
                ? 'Bạn chưa cho quyền vị trí nên la bàn chuyển sang cảm biến từ trường bù nghiêng. Muốn hướng hệ thống chính xác hơn, bấm Bật lại la bàn rồi cho phép, hoặc vào Cài đặt của máy bật quyền vị trí cho app.'
                : camBien === 'khong-du-lieu'
                  ? 'Chưa nhận được dữ liệu hướng từ điện thoại. Hãy bấm Bật lại la bàn, cho phép quyền vị trí/motion khi máy hỏi, cầm máy ra chỗ thoáng tránh kim loại rồi xoay máy hình số 8. Trong lúc chờ, bạn kéo tay xoay đĩa để xem thử 24 sơn và 8 quẻ (kéo tay không phải hướng thật).'
                  : 'Máy này không có cảm biến hướng khả dụng nên la bàn chưa tự quay theo hướng thật được. Bạn kéo tay xoay đĩa để xem thử 24 sơn và 8 quẻ (kéo tay không phải hướng thật).'}
      </Text>
      <View style={{ alignItems: 'center' }}>
        {/* Khung go vuong co dinh nhu la ban phong thuy that; dia dong quay ben trong */}
        <View style={[st.khungGo, { width: S, height: S }]} {...pan.panHandlers}>
          <View style={[st.khungGoTrong, { width: S - 10, height: S - 10 }]} />
          {[[7, 7], [S - 17, 7], [7, S - 17], [S - 17, S - 17]].map(([x, y], i) => (
            <View key={i} style={[st.dinhDong, { left: x, top: y }]} />
          ))}
          <Animated.View style={[st.diaLaBan, {
            width: D, height: D, borderRadius: D / 2, left: (S - D) / 2, top: (S - D) / 2,
            transform: [{ rotate: quayLaBanDeg }],
          }]}>
            <Image source={ANH_MAT_DIA_LA_BAN} style={[st.anhDiaLaBan, { borderRadius: D / 2 }]} resizeMode="cover" />
            {/* Dai vong toi nhu cac tang vong khac tren dia that, giup chu doc ro */}
            {/* Hai dai vong toi lam nen rieng cho vong son va vong que, ke vang phan cach tung vong */}
            <View style={[st.daiVong, { width: D - 68, height: D - 68, borderRadius: (D - 68) / 2, left: 34, top: 34, borderWidth: 32 }]} />
            <View style={[st.daiVong, { width: D - 144, height: D - 144, borderRadius: (D - 144) / 2, left: 72, top: 72, borderWidth: 40, borderColor: 'rgba(24,14,4,0.42)' }]} />
            {[32, 68, 114].map(k => (
              <View key={k} style={[st.vongKe, { width: D - k * 2, height: D - k * 2, borderRadius: (D - k * 2) / 2, left: k, top: k }]} />
            ))}
            {/* Vach chia do 5 do/lan, dai o 15 do, dai nhat o 8 huong chinh */}
            {VACH_DO.map(g => {
              const dai = g % 45 === 0 ? 13 : g % 15 === 0 ? 9 : 5;
              const p = viTriGoc(g, R - 7, R);
              return (
                <View key={g} style={[st.vachDo, {
                  left: p.x - 1, top: p.y - dai / 2, height: dai,
                  backgroundColor: g % 45 === 0 ? '#ffe9b0' : 'rgba(255,233,176,0.75)',
                  transform: [{ rotate: `${g}deg` }],
                }]} />
              );
            })}
            {SO_DO.map(g => {
              const p = viTriGoc(g, R - 22, R);
              return (
                <View key={g} style={[st.oSoDo, { left: p.x - 14, top: p.y - 8, transform: [{ rotate: quayNguocDeg }] }]}>
                  <Text style={st.soDo}>{g}°</Text>
                </View>
              );
            })}
            {/* Vong 24 son */}
            {HAI_MUOI_BON_SON.map(sonx => {
              const p = viTriGoc(sonx.goc, R - 50, R);
              const laChi = !!sonx.chi;
              const dangChi = son && son.ten === sonx.ten;
              return (
                <View key={sonx.ten} style={[st.oSon, {
                  left: p.x - 13.5, top: p.y - 15, transform: [{ rotate: quayNguocDeg }],
                  backgroundColor: dangChi ? 'rgba(192,57,43,0.95)' : 'rgba(20,12,4,0.55)',
                }]}>
                  <Text style={[st.nhanSon, laChi && st.nhanSonChi]}>{sonx.han}</Text>
                  <Text style={st.nhanSonTen}>{sonx.ten}</Text>
                </View>
              );
            })}
            {/* Vong 8 que Bat quai Hau Thien + huong */}
            {TAM_HUONG_BAT_QUAI.map(h => {
              const p = viTriGoc(h.goc, R - 92, R);
              const dangChi = huongBQ && huongBQ.que === h.que;
              return (
                <View key={h.que} style={[st.oQueLaBan, {
                  left: p.x - 24, top: p.y - 19, transform: [{ rotate: quayNguocDeg }],
                  backgroundColor: dangChi ? 'rgba(192,57,43,0.92)' : 'rgba(20,12,4,0.55)',
                }]}>
                  <HaoQue hao={h.hao} rong={26} mau={h.huong === 'Bắc' ? '#ff9a85' : '#ffe9b0'} />
                  <Text style={[st.nhanQueLaBan, h.huong === 'Bắc' && { color: '#ff9a85' }]}>{h.que} {h.han}</Text>
                </View>
              );
            })}
            {/* Kim nam cham o tam: dau do chi Bac tren dia, duoi trang chi Nam */}
            <View style={[st.kimNamCham, { left: R - 6, top: R - 58 }]}>
              <View style={st.kimBac} />
              <View style={st.kimNam} />
            </View>
            <View style={[st.trucKim, { left: R - 10, top: R - 10 }]} />
          </Animated.View>
          {/* Chi do chu thap co dinh tren mat kinh nhu la ban that */}
          <View style={[st.chiDoDoc, { left: tam - 0.75, top: (S - D) / 2, height: D }]} />
          <View style={[st.chiDoNgang, { top: tam - 0.75, left: (S - D) / 2, width: D }]} />
          {/* Bong kinh co dinh (khong quay theo dia) */}
          <View style={[st.bongKinh, { left: tam - D * 0.34, top: (S - D) / 2 + 12 }]} />
          {/* Vach moc do o dinh khung: huong dinh may dang chi toi */}
          <View style={[st.mocDinh, { left: tam - 8, top: 1 }]} />
          <Text style={[st.chuKhungGo, { top: S - 17 }]}>羅盤 · La bàn Bát quái</Text>
        </View>
      </View>
      {huong != null ? (
        <View style={st.hangChip}>
          <View style={[st.chip, st.chipDo]}><Text style={st.chuChipLon}>{Math.round(huongHieu)}°</Text><Text style={st.chuChip}>{huongBQ.huong}</Text></View>
          <View style={st.chip}><Text style={st.chuChipLon}>{huongBQ.han}</Text><Text style={st.chuChip}>Quẻ {huongBQ.que}</Text></View>
          <View style={st.chip}><Text style={st.chuChipLon}>{son.han}</Text><Text style={st.chuChip}>Sơn {son.ten}</Text></View>
        </View>
      ) : null}
      <Text style={st.docLaBan}>
        {huong == null
          ? 'Chưa có hướng: hãy đặt điện thoại nằm ngang và xoay máy, hoặc kéo tay xoay đĩa.'
          : `Đỉnh máy đang chỉ ${huongBQ.huong} ${Math.round(huongHieu)}° — quẻ ${huongBQ.que} ${huongBQ.han}, sơn ${son.ten} ${son.han}${son.chi ? ` (địa chi ${son.chi}${ls ? `, trùng cung ${ls.cungList.find(c => c.chiTen === son.chi)?.cung || ''} trên bàn 12 cung` : ''})` : ''}. Sơn và quẻ đang chỉ tới sáng đỏ trên đĩa.`}
      </Text>
      {tuTruong ? (
        <Text style={[st.ghiChu, tuTruong.nhieu && { color: DO }]}>
          Từ trường đo được: {tuTruong.doLon.toFixed(0)} µT
          {tuTruong.nhieu ? ' — đang nhiễu (gần kim loại/nam châm), kim có thể sai, hãy ra chỗ thoáng và xoay máy hình số 8.' : ' — trong khoảng từ trường Trái Đất, kim đáng tin.'}
          {' '}Hướng là Bắc từ trường, chưa cộng độ lệch từ theo vị trí (ở Việt Nam lệch khoảng 1 độ).
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' }}>
        <TouchableOpacity style={[st.nutNho, { marginRight: 8 }]} onPress={() => { huongMuot.current = null; setLanThu(v => v + 1); }}>
          <Text style={st.chuNut}>Bật lại la bàn</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.nutNho, { marginRight: 8 }]} onPress={() => setLechChinh(v => v - 1)}>
          <Text style={st.chuNut}>Hiệu chỉnh −1°</Text>
        </TouchableOpacity>
        <TouchableOpacity style={st.nutNho} onPress={() => setLechChinh(v => v + 1)}>
          <Text style={st.chuNut}>Hiệu chỉnh +1°{lechChinh ? ` (đang ${lechChinh > 0 ? '+' : ''}${lechChinh}°)` : ''}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// La ban doc lap cho tab rieng: khong can ngay sinh/la so tu vi van mo duoc ngay.
export function LaBanBatQuai() {
  return <BanBatQuai12Cung chiLaBan />;
}

const st = StyleSheet.create({
  tieuDe: { fontSize: 16, fontWeight: 'bold', color: '#8b1a1a', marginVertical: 6 },
  ghiChu: { fontSize: 12, color: '#666', lineHeight: 17, marginVertical: 4 },
  vongBan: { position: 'absolute', borderWidth: 2, borderColor: '#b8862f', backgroundColor: '#171126' },
  diaGiua: { position: 'absolute', overflow: 'hidden', borderWidth: 1.5, borderColor: VANG },
  oQue: { position: 'absolute', width: 36, alignItems: 'center' },
  nhanQue: { color: '#ffe9b0', fontSize: 9.5, fontWeight: 'bold', backgroundColor: 'rgba(20,12,4,0.65)', borderRadius: 4, paddingHorizontal: 3, overflow: 'hidden', marginTop: 1 },
  tamBan: { position: 'absolute', width: 68, alignItems: 'center', backgroundColor: 'rgba(23,17,38,0.78)', borderRadius: 10, paddingVertical: 4 },
  chuTamBan: { color: '#ffe9b0', fontSize: 15, fontWeight: 'bold' },
  chuTamBanNho: { color: '#fff', fontSize: 10 },
  oCung: { position: 'absolute', width: 62, height: 62, borderRadius: 31, overflow: 'hidden', backgroundColor: '#171126' },
  anhOCung: { width: 62, height: 62 },
  nhanOCung: {
    position: 'absolute', bottom: 3, alignSelf: 'center', color: '#fff', fontSize: 8.5, fontWeight: 'bold',
    backgroundColor: 'rgba(10,6,20,0.78)', borderRadius: 3, paddingHorizontal: 3, overflow: 'hidden',
  },
  khungCungXem: { flexDirection: 'row', marginTop: 10, alignItems: 'flex-start' },
  anhCungXem: { width: 84, height: 112, borderRadius: 10, marginRight: 9, borderWidth: 1.5, borderColor: '#b8862f' },
  tenCungXem: { fontSize: 15, fontWeight: 'bold', color: '#8b1a1a', lineHeight: 20 },
  luanCungXem: { fontSize: 14, color: '#222', lineHeight: 20 },
  nut: { backgroundColor: '#f0e6d6', borderRadius: 8, padding: 10, alignItems: 'center', marginTop: 8 },
  nutNho: { backgroundColor: '#f0e6d6', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center', marginTop: 6 },
  chuNut: { color: '#8b1a1a', fontWeight: 'bold', fontSize: 13 },
  khungGo: {
    backgroundColor: '#4a2a12', borderRadius: 14, borderWidth: 2, borderColor: '#2c1808',
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  khungGoTrong: {
    position: 'absolute', left: 5, top: 5, borderRadius: 11, borderWidth: 1.5,
    borderColor: 'rgba(232,197,120,0.55)', backgroundColor: '#5a3517',
  },
  dinhDong: {
    position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: '#c9973f',
    borderWidth: 1.5, borderColor: '#7a5518', zIndex: 7,
  },
  diaLaBan: {
    position: 'absolute', overflow: 'hidden', borderWidth: 3, borderColor: '#8a6420',
    backgroundColor: '#241708',
  },
  anhDiaLaBan: { position: 'absolute', width: '100%', height: '100%', opacity: 1 },
  daiVong: { position: 'absolute', borderColor: 'rgba(20,12,4,0.55)' },
  vongKe: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(232,197,120,0.5)' },
  vachDo: { position: 'absolute', width: 2, borderRadius: 1 },
  oSoDo: { position: 'absolute', width: 28, alignItems: 'center', backgroundColor: 'rgba(20,12,4,0.6)', borderRadius: 7, paddingVertical: 1 },
  soDo: { color: '#ffe9b0', fontSize: 10, fontWeight: 'bold', textShadowColor: '#000', textShadowRadius: 2 },
  oSon: { position: 'absolute', width: 27, alignItems: 'center', borderRadius: 7, paddingVertical: 2 },
  nhanSon: { color: '#ffe9b0', fontSize: 15, lineHeight: 17, fontWeight: 'bold', textShadowColor: '#000', textShadowRadius: 3 },
  nhanSonChi: { color: '#fff' },
  nhanSonTen: { color: '#f5ecd7', fontSize: 7.5, lineHeight: 9, textShadowColor: '#000', textShadowRadius: 3 },
  oQueLaBan: { position: 'absolute', width: 48, alignItems: 'center', borderRadius: 9, paddingVertical: 3 },
  nhanQueLaBan: { color: '#ffe9b0', fontSize: 11.5, lineHeight: 14, fontWeight: 'bold', textShadowColor: '#000', textShadowRadius: 3, marginTop: 1 },
  nhanHuongLaBan: { color: '#fff', fontSize: 9, textShadowColor: '#000', textShadowRadius: 3 },
  kimNamCham: { position: 'absolute', width: 12, alignItems: 'center', zIndex: 5 },
  kimBac: {
    width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderBottomWidth: 58,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: DO,
  },
  kimNam: {
    width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 46,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: 'rgba(245,240,225,0.95)',
  },
  trucKim: {
    position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: '#c9973f',
    borderWidth: 2.5, borderColor: '#ffe9b0', zIndex: 6,
  },
  chiDoDoc: { position: 'absolute', width: 1.5, backgroundColor: 'rgba(220,40,30,0.75)', zIndex: 8 },
  chiDoNgang: { position: 'absolute', height: 1.5, backgroundColor: 'rgba(220,40,30,0.55)', zIndex: 8 },
  bongKinh: {
    position: 'absolute', width: 150, height: 62, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.10)', transform: [{ rotate: '-24deg' }], zIndex: 9,
  },
  mocDinh: {
    position: 'absolute', width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8,
    borderTopWidth: 15, borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderTopColor: DO, zIndex: 10,
  },
  chuKhungGo: {
    position: 'absolute', left: 0, right: 0, textAlign: 'center', color: '#ffe9b0', fontSize: 10.5,
    fontWeight: 'bold', letterSpacing: 1, zIndex: 7,
  },
  hangChip: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  chip: {
    alignItems: 'center', backgroundColor: '#2a1a08', borderWidth: 1.5, borderColor: '#b8862f',
    borderRadius: 12, paddingVertical: 6, paddingHorizontal: 14, marginHorizontal: 4, minWidth: 86,
  },
  chipDo: { backgroundColor: DO, borderColor: '#7b1d12' },
  chuChipLon: { color: '#ffe9b0', fontSize: 19, fontWeight: 'bold' },
  chuChip: { color: '#fff', fontSize: 11.5, fontWeight: 'bold' },
  docLaBan: { fontSize: 14.5, fontWeight: 'bold', color: '#8b1a1a', lineHeight: 21, marginTop: 8, textAlign: 'center' },
});
