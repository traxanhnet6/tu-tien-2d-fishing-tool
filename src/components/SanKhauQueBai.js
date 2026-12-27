// Sân khấu hình ảnh cho Lập quẻ + Bói bài — dựng như cảnh game 2D:
// nền trời đêm thủy mặc (trăng, sao, sương trôi, núi), thái cực xoay chậm,
// 3 đồng xu tung nảy có bóng đổ, hào vẽ dần từ dưới lên, hào động phát sáng,
// bài xào rồi chia + lật từng lá. Chỉ dùng Animated có sẵn của React Native,
// không thêm thư viện, chạy được cả Android/iOS, không cần mạng.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { xuGieoThat, laBaiRutThat, xaoRiffle } from '../lib/vatly';

// Ảnh thật: nền bàn gỗ + khăn đỏ trong nhà, mặt chữ / mặt sau đồng xu cổ lỗ vuông.
const NEN_BAN = require('../../assets/nen-ban-gieo-xu.jpg');
const XU_MAT_CHU = require('../../assets/xu-mat-chu.png');
const XU_MAT_SAU = require('../../assets/xu-mat-sau.png');
// Ảnh thật: lưng bài đỏ hoa văn vàng, mặt giấy ngà viền vàng.
const BAI_LUNG = require('../../assets/bai-lung-that.jpg');
const BAI_MAT_GIAY = require('../../assets/bai-mat-giay-that.jpg');

const VANG = '#e8c476';
const VANG_DAM = '#b8862e';
const DO = '#e4573d';
const KEM = '#f5ecd7';

const SAO = [
  [8, 6], [18, 14], [30, 5], [44, 11], [58, 6], [70, 15], [82, 7], [92, 13],
  [13, 24], [88, 26], [36, 20], [64, 22], [50, 16], [24, 30], [76, 31],
];

function NenTroi({ children, cao }) {
  const xoay = useRef(new Animated.Value(0)).current;
  const suong = useRef(new Animated.Value(0)).current;
  const nhapNhay = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const a1 = Animated.loop(Animated.timing(xoay, { toValue: 1, duration: 26000, easing: Easing.linear, useNativeDriver: true }));
    const a2 = Animated.loop(Animated.sequence([
      Animated.timing(suong, { toValue: 1, duration: 5200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(suong, { toValue: 0, duration: 5200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    const a3 = Animated.loop(Animated.sequence([
      Animated.timing(nhapNhay, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(nhapNhay, { toValue: 0.35, duration: 1400, useNativeDriver: true }),
    ]));
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [xoay, suong, nhapNhay]);
  const goc = xoay.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const suongX = suong.interpolate({ inputRange: [0, 1], outputRange: [-26, 26] });
  return (
    <View style={[styles.sanKhau, { minHeight: cao }]}>
      {/* trăng + quầng sáng */}
      <View style={styles.quangTrang} />
      <View style={styles.trang} />
      {SAO.map(([x, y], i) => (
        <Animated.View key={i} style={[styles.sao, { left: `${x}%`, top: `${y}%`, opacity: i % 2 ? nhapNhay : 0.75 }]} />
      ))}
      {/* thái cực xoay chậm sau lưng quẻ/bài */}
      <Animated.View style={[styles.thaiCuc, { transform: [{ rotate: goc }] }]}>
        <View style={styles.thaiCucNuaDen} />
        <View style={[styles.thaiCucCham, { top: 16, backgroundColor: '#10151f' }]} />
        <View style={[styles.thaiCucCham, { bottom: 16, backgroundColor: KEM }]} />
      </Animated.View>
      {/* núi xa + sương trôi */}
      <View style={[styles.nui, { left: -40, bottom: 26 }]} />
      <View style={[styles.nui, { right: -50, bottom: 40, transform: [{ rotate: '45deg' }, { scale: 1.25 }] }]} />
      <Animated.View style={[styles.suong, { bottom: 54, transform: [{ translateX: suongX }] }]} />
      <Animated.View style={[styles.suong, { bottom: 18, opacity: 0.16, transform: [{ translateX: Animated.multiply(suongX, -1) }] }]} />
      {children}
    </View>
  );
}

function DongXu({ mat, anim, lech, hat }) {
  // Đồng xu cổ thật hai mặt: mặt chữ 乾隆通寶 (ngửa = 3), mặt sau trơn (sấp = 2).
  // Xóc chụm trong tay -> hất xuống khăn -> nảy, trượt, lắc nằm đúng mặt đã gieo
  // (dãy vật lý xuGieoThat: số nửa vòng lật chẵn/lẻ chốt mặt cuối).
  const day = useMemo(() => xuGieoThat({ mat, lech, hat }), [mat, lech, hat]);
  const noi = (arr, deg) => anim.interpolate({
    inputRange: day.moc, outputRange: deg ? arr.map(g => `${g}deg`) : arr,
  });
  const x = noi(day.x); const y = noi(day.y);
  const lat = noi(day.lat, true);
  const latSau = anim.interpolate({ inputRange: day.moc, outputRange: day.lat.map(g => `${g + 180}deg`) });
  const xoay = noi(day.xoay, true); const lechZ = noi(day.lechZ, true);
  const tiLe = noi(day.tiLe);
  const bong = noi(day.bong); const bongX = noi(day.bongX); const bongY = noi(day.bongY);
  const sang = anim.interpolate({ inputRange: day.moc, outputRange: day.sang.map(v => v * 0.22) });
  const dayCanh = noi(day.day);
  const dichX = lech * 88; const dichY = -lech * 24;
  const nhan = anim.interpolate({ inputRange: [0, 0.84, 0.94, 1], outputRange: [0, 0, 1, 1] });
  return (
    <View style={styles.xuLop} pointerEvents="none">
      {/* bóng đổ trên khăn: càng bay cao bóng càng nhỏ, mờ và lệch theo sáng cửa sổ */}
      <Animated.View style={[styles.xuBongThat, {
        opacity: anim.interpolate({ inputRange: day.moc, outputRange: day.bong.map(v => v * 0.62) }),
        transform: [{ translateX: bongX }, { translateY: bongY }, { scaleX: bong }, { scaleY: bong }],
      }]} />
      {/* cạnh đồng xu lộ ra khi xu dựng đứng giữa vòng lật */}
      <Animated.View style={[styles.xuCanh, {
        opacity: dayCanh,
        transform: [{ translateX: x }, { translateY: y }, { rotateZ: lechZ }, { scale: tiLe }],
      }]} />
      <Animated.View style={[styles.xuThat, {
        transform: [
          { perspective: 700 }, { translateX: x }, { translateY: y },
          { rotateZ: lechZ }, { scale: tiLe },
        ],
      }]}>
        <Animated.View style={[styles.xuMatThat, { transform: [{ perspective: 700 }, { rotateX: lat }, { rotateZ: xoay }] }]}>
          <Image source={XU_MAT_CHU} style={styles.xuAnh} resizeMode="contain" />
          <Animated.View style={[styles.xuSang, { opacity: sang }]} />
        </Animated.View>
        <Animated.View style={[styles.xuMatThat, { transform: [{ perspective: 700 }, { rotateX: latSau }, { rotateZ: xoay }] }]}>
          <Image source={XU_MAT_SAU} style={styles.xuAnh} resizeMode="contain" />
          <Animated.View style={[styles.xuSang, { opacity: sang }]} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.xuNhan, {
        opacity: nhan,
        transform: [{ translateX: dichX }, { translateY: dichY + 56 }],
      }]}>
        <Text style={styles.xuNhanChu}>{mat === 3 ? 'NGỬA · 3' : 'SẤP · 2'}</Text>
      </Animated.View>
    </View>
  );
}

const TEN_TONG = { 6: 'lão âm — hào âm ĐỘNG', 7: 'thiếu dương', 8: 'thiếu âm', 9: 'lão dương — hào dương ĐỘNG' };

export function SanKhauQue({ hex, bien, lines, dong = [], coins = null, gieoXu = true }) {
  const [luot, setLuot] = useState(0);
  const [pha, setPha] = useState(0); // 0..6: số hào đã hiện
  const [luotGieo, setLuotGieo] = useState(0); // hào đang gieo (mặt xu theo lượt này)
  const [dangChay, setDangChay] = useState(true);
  const xuAnim = useRef([new Animated.Value(1), new Animated.Value(1), new Animated.Value(1)]).current;
  const haoAnim = useRef(lines.map(() => new Animated.Value(0))).current;
  const tenAnim = useRef(new Animated.Value(0)).current;
  const nhipDong = useRef(new Animated.Value(0.55)).current;
  const boQuaRef = useRef(false);

  const matXu = useMemo(() => {
    if (coins && coins.length === 6) return coins;
    return lines.map(l => (l === 1 ? [3, 3, 2] : [2, 2, 3]));
  }, [coins, lines]);
  const tong = matXu.map(c => c.reduce((a, b) => a + b, 0));

  useEffect(() => {
    boQuaRef.current = false;
    setPha(0); setLuotGieo(0); setDangChay(true);
    haoAnim.forEach(v => v.setValue(0));
    tenAnim.setValue(0);
    let huy = false;
    const hen = [];
    for (let i = 0; i < 6; i++) {
      hen.push(setTimeout(() => {
        if (huy || boQuaRef.current) return;
        setLuotGieo(i);
        xuAnim.forEach((v, j) => {
          v.setValue(0);
          Animated.timing(v, { toValue: 1, duration: 1900, delay: j * 70, easing: Easing.linear, useNativeDriver: true }).start();
        });
        hen.push(setTimeout(() => {
          if (huy || boQuaRef.current) return;
          setPha(i + 1);
          Animated.spring(haoAnim[i], { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
          if (i === 5) {
            setDangChay(false);
            Animated.spring(tenAnim, { toValue: 1, friction: 5, tension: 60, delay: 260, useNativeDriver: true }).start();
          }
        }, 1980));
      }, 350 + i * 2240));
    }
    const nhip = Animated.loop(Animated.sequence([
      Animated.timing(nhipDong, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(nhipDong, { toValue: 0.55, duration: 650, useNativeDriver: true }),
    ]));
    nhip.start();
    return () => { huy = true; hen.forEach(clearTimeout); nhip.stop();
      xuAnim.forEach(v => v.stopAnimation()); haoAnim.forEach(v => v.stopAnimation());
      tenAnim.stopAnimation(); nhipDong.stopAnimation(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [luot, hex && hex.n]);

  const boQua = () => {
    boQuaRef.current = true;
    xuAnim.forEach(v => v.stopAnimation()); haoAnim.forEach(v => v.stopAnimation()); tenAnim.stopAnimation();
    setLuotGieo(5); setPha(6); setDangChay(false);
    xuAnim.forEach(v => v.setValue(1));
    haoAnim.forEach(v => v.setValue(1));
    tenAnim.setValue(1);
  };

  const dangGieo = Math.min(pha + 1, 6);
  const trangThai = pha >= 6
    ? (dong.length ? `Hào động: ${dong.join(', ')} — quẻ biến thành ${bien ? bien.name : ''}` : 'Quẻ tĩnh — không có hào động')
    : gieoXu
      ? `Xóc ba đồng xu, gieo hào ${dangGieo}/6${pha > 0 ? ` — hào ${pha}: tổng ${tong[pha - 1]} (${TEN_TONG[tong[pha - 1]]})` : '…'}`
      : `Khí tượng đang kết thành hào ${dangGieo}/6…`;

  return (
    <View style={styles.sanBanThat}>
      <Image source={NEN_BAN} style={styles.nenBanAnh} resizeMode="cover" />
      <View style={styles.nenBanPhu} />
      <Text style={styles.tieuDeBan}>{gieoXu ? 'GIEO BA ĐỒNG XU' : 'KẾT QUẺ'}</Text>
      <View style={styles.khuXuThat}>
        {[0, 1, 2].map(j => (
          <DongXu
            key={`${luot}-${j}`}
            mat={matXu[luotGieo][j]}
            anim={xuAnim[j]}
            lech={j - 1}
            hat={luotGieo * 3 + j + 1}
          />
        ))}
      </View>
      <View style={styles.bangQueBan}>
        <Text style={styles.trangThaiBan}>{trangThai}</Text>
        <View style={styles.queVe}>
          {[...lines].map((l, i) => i).reverse().map(i => {
            const pos = i + 1;
            const laDong = dong.includes(pos);
            const mau = laDong ? DO : VANG;
            const vach = l === 1
              ? <View style={[styles.vach, { backgroundColor: mau }]} />
              : (
                <View style={styles.vachDut}>
                  <View style={[styles.vachNua, { backgroundColor: mau }]} />
                  <View style={[styles.vachNua, { backgroundColor: mau }]} />
                </View>
              );
            return (
              <Animated.View
                key={pos}
                style={[
                  styles.hangHao,
                  {
                    opacity: haoAnim[i],
                    transform: [
                      { translateY: haoAnim[i].interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
                      { scaleX: haoAnim[i].interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
                    ],
                  },
                ]}
              >
                {vach}
                {laDong ? <Animated.View style={[styles.chamDong, { opacity: nhipDong }]} /> : null}
                <Text style={[styles.nhanHao, laDong && { color: DO }]}>{laDong ? `hào ${pos} động` : `hào ${pos}`}</Text>
              </Animated.View>
            );
          })}
        </View>
        <Animated.View style={{
          alignItems: 'center', opacity: tenAnim,
          transform: [{ scale: tenAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
        }}>
          <Text style={styles.tenQue}>{hex.han}  Quẻ {hex.n}: {hex.name}{bien ? `  →  ${bien.name}` : ''}</Text>
          <Text style={styles.nghiaQue}>{hex.yNghia}</Text>
        </Animated.View>
        <View style={styles.hangNutBan}>
          {dangChay ? (
            <TouchableOpacity style={styles.nutBan} onPress={boQua}>
              <Text style={styles.nutBanChu}>Bỏ qua cảnh gieo</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.nutBan} onPress={() => setLuot(luot + 1)}>
            <Text style={styles.nutBanChu}>↻ Xem lại cảnh gieo quẻ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function bieuTuongLa(bo, c) {
  if (bo === 'Bài Tây') return { co: '♥', ro: '♦', chuon: '♣', bich: '♠' }[c.chat] || '♠';
  if (bo === 'Lenormand') return '☾';
  if (c.chat === 'Gậy') return '♣';
  if (c.chat === 'Cốc') return '♥';
  if (c.chat === 'Kiếm') return '♠';
  if (c.chat === 'Tiền') return '◎';
  return '★';
}
function mauLa(bo, c) {
  if (bo === 'Bài Tây') return (c.chat === 'co' || c.chat === 'ro') ? '#c0392b' : '#22252d';
  if (bo === 'Tarot' && c.nhom === 'Ẩn chính') return VANG_DAM;
  return '#5b3a8e';
}

const PIP_VI_TRI = {
  1: [[50, 50]], 2: [[50, 22], [50, 78]], 3: [[50, 20], [50, 50], [50, 80]],
  4: [[30, 24], [70, 24], [30, 76], [70, 76]],
  5: [[30, 24], [70, 24], [50, 50], [30, 76], [70, 76]],
  6: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 78], [70, 78]],
  7: [[30, 20], [70, 20], [50, 35], [30, 50], [70, 50], [30, 80], [70, 80]],
  8: [[30, 20], [70, 20], [30, 40], [70, 40], [30, 60], [70, 60], [30, 80], [70, 80]],
  9: [[30, 18], [70, 18], [30, 39], [70, 39], [50, 50], [30, 61], [70, 61], [30, 82], [70, 82]],
  10: [[30, 16], [70, 16], [50, 27], [30, 38], [70, 38], [30, 62], [70, 62], [50, 73], [30, 84], [70, 84]],
};
function hangLa(bo, c) {
  if (bo !== 'Bài Tây') return '';
  return { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[c.so] || String(c.so);
}

function LaBai({ bo, c, anim, nho, thuTu, tongLa }) {
  // Rút như ngoài đời: lá trượt ra khỏi bộ, nhấc lên bay vòng cung, lật mặt
  // giữa đường, chạm khăn nảy thấp rồi nằm lệch tự nhiên (vatly.laBaiRutThat).
  const tuX = Math.max(-230, Math.min(230, ((tongLa - 1) / 2 - thuTu) * (nho ? 80 : 112)));
  const day = useMemo(() => laBaiRutThat({ tuX, hat: thuTu + 1 }), [tuX, thuTu]);
  const noi = (arr, deg) => anim.interpolate({
    inputRange: day.moc, outputRange: deg ? arr.map(g => `${g}deg`) : arr,
  });
  const lat = noi(day.lat, true);
  const latTruoc = anim.interpolate({ inputRange: day.moc, outputRange: day.lat.map(g => `${g + 180}deg`) });
  const ngua = noi(day.ngua, true); const lechZ = noi(day.lechZ, true);
  const bayY = noi(day.y); const bayX = noi(day.x);
  const tiLe = noi(day.tiLe); const cong = noi(day.cong, true);
  const bong = noi(day.bong); const bongX = noi(day.bongX);
  const sang = anim.interpolate({ inputRange: day.moc, outputRange: day.sang.map(v => v * 0.35) });
  const mau = mauLa(bo, c);
  const bieu = bieuTuongLa(bo, c);
  const hang = hangLa(bo, c);
  const pips = bo === 'Bài Tây' && c.so <= 10 ? PIP_VI_TRI[c.so] : null;
  return (
    <View style={[styles.laO, nho && styles.laONho]}>
      <Animated.View style={[styles.laBongThat, nho && styles.laBongNho, {
        opacity: anim.interpolate({ inputRange: day.moc, outputRange: day.bong.map(v => v * 0.55) }),
        transform: [{ translateX: bongX }, { scaleX: bong }, { scaleY: bong }],
      }]} />
      <Animated.View style={[styles.la, nho && styles.laNho, {
        transform: [
          { perspective: 850 }, { translateX: bayX }, { translateY: bayY },
          { rotateX: ngua }, { rotateZ: Animated.add(lechZ, cong) }, { scale: tiLe },
        ],
      }]}>
        <Animated.View style={[styles.matLaThat, { transform: [{ perspective: 850 }, { rotateY: lat }] }]}>
          <Image source={BAI_LUNG} style={styles.laAnhThat} resizeMode="cover" />
          <Animated.View style={[styles.laSang, { opacity: sang }]} />
        </Animated.View>
        <Animated.View style={[styles.matLaThat, { transform: [{ perspective: 850 }, { rotateY: latTruoc }] }]}>
          <Image source={BAI_MAT_GIAY} style={styles.laAnhThat} resizeMode="cover" />
          <View style={[styles.laNoiDung, c.nguoc && { transform: [{ rotate: '180deg' }] }]}>
            {hang ? (
              <>
                <View style={styles.laGocTren}>
                  <Text style={[styles.laHang, { color: mau }, nho && { fontSize: 11 }]}>{hang}</Text>
                  <Text style={[styles.laGocBieu, { color: mau }, nho && { fontSize: 10 }]}>{bieu}</Text>
                </View>
                <View style={[styles.laGocDuoi, { transform: [{ rotate: '180deg' }] }]}>
                  <Text style={[styles.laHang, { color: mau }, nho && { fontSize: 11 }]}>{hang}</Text>
                  <Text style={[styles.laGocBieu, { color: mau }, nho && { fontSize: 10 }]}>{bieu}</Text>
                </View>
              </>
            ) : null}
            {pips ? pips.map(([px, py], i) => (
              <Text key={i} style={[styles.laPip, {
                color: mau, left: `${px - 9}%`, top: `${py - 8}%`,
                fontSize: c.so === 1 ? (nho ? 34 : 52) : (nho ? 15 : 21),
                transform: py > 55 ? [{ rotate: '180deg' }] : [],
              }]}>{bieu}</Text>
            )) : (
              <View style={styles.laTrungTam}>
                <Text style={[styles.laBieuTuong, { color: mau }, nho && { fontSize: 26 }]}>{bieu}</Text>
              </View>
            )}
            <View style={styles.laTenBang}>
              <Text style={[styles.laTen, nho && { fontSize: 9.5 }]} numberOfLines={2}>{c.ten}</Text>
              {c.tenAnh ? <Text style={[styles.laTenAnh, nho && { fontSize: 7.5 }]} numberOfLines={1}>{c.tenAnh}</Text> : null}
            </View>
          </View>
          {c.nguoc ? <Text style={styles.laNguoc}>NGƯỢC</Text> : null}
          <Animated.View style={[styles.laSang, { opacity: sang }]} />
        </Animated.View>
      </Animated.View>
      <Text style={[styles.laViTri, nho && { fontSize: 9 }]} numberOfLines={2}>{c.viTri}</Text>
    </View>
  );
}

// Nửa bộ bài khi xào riffle: chồng lá nghiêng 3D, các lá mỏng đổ xuống xen kẽ.
function NuaBoBai({ trai, xao }) {
  // Riffle vật lý: nửa bộ tách nghiêng có lò xo, từng lá tuột xuống theo trọng lực
  // (thời điểm tuột không đều, hai nửa lệch nhau), rồi ép gộp lại.
  const day = useMemo(() => xaoRiffle({ trai, hat: trai ? 11 : 29 }), [trai]);
  const nghieng = xao.interpolate({ inputRange: day.moc, outputRange: day.goc.map(g => `${g}deg`) });
  const tach = xao.interpolate({ inputRange: day.moc, outputRange: day.tach });
  const nang = xao.interpolate({ inputRange: day.moc, outputRange: day.nang });
  return (
    <Animated.View style={[styles.nuaBo, {
      transform: [{ perspective: 700 }, { translateX: tach }, { translateY: nang }, { rotateY: nghieng }, { rotateX: '18deg' }],
    }]}>
      {[0, 1, 2, 3, 4, 5, 6].map(i => {
        const doXuong = xao.interpolate({ inputRange: day.moc, outputRange: day[`la${i}Y`] });
        const xoayLa = xao.interpolate({ inputRange: day.moc, outputRange: day[`la${i}G`].map(g => `${g}deg`) });
        return (
          <Animated.View key={i} style={[styles.laMong, {
            left: i * 1.8, top: -i * 1.8,
            transform: [{ translateY: doXuong }, { rotate: xoayLa }],
          }]}>
            <Image source={BAI_LUNG} style={styles.laMongAnh} resizeMode="cover" />
          </Animated.View>
        );
      })}
    </Animated.View>
  );
}

export function SanKhauBai({ bo, la }) {
  const [luot, setLuot] = useState(0);
  const [pha, setPha] = useState(0); // 0 xào, 1 cắt bài, 2 rút lật, 3 xong
  const anims = useRef(la.map(() => new Animated.Value(0))).current;
  const xao = useRef(new Animated.Value(0)).current;
  const cat = useRef(new Animated.Value(0)).current;
  const dungRef = useRef(false);
  const nho = la.length > 5;

  useEffect(() => {
    dungRef.current = false;
    setPha(0);
    anims.forEach(v => v.setValue(0));
    xao.setValue(0); cat.setValue(0);
    const hen = [
      setTimeout(() => { if (!dungRef.current) setPha(1); }, 2320),
      setTimeout(() => { if (!dungRef.current) setPha(2); }, 3080),
    ];
    // Xào riffle 2 lượt trên khăn đỏ, cắt bài, rồi rút từng lá như ngoài đời.
    const motLuotXao = Animated.sequence([
      Animated.timing(xao, { toValue: 1, duration: 1050, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(xao, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]);
    const chia = Animated.stagger(520, anims.map(v =>
      Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true })));
    const tatCa = Animated.sequence([
      motLuotXao, Animated.delay(120), motLuotXao,
      Animated.sequence([
        Animated.spring(cat, { toValue: 1, friction: 7, tension: 80, useNativeDriver: true }),
        Animated.spring(cat, { toValue: 0, friction: 8, tension: 70, useNativeDriver: true }),
      ]),
      Animated.delay(140), chia,
    ]);
    tatCa.start(({ finished }) => { if (finished && !dungRef.current) setPha(3); });
    return () => { dungRef.current = true; hen.forEach(clearTimeout); tatCa.stop();
      anims.forEach(v => v.stopAnimation()); xao.stopAnimation(); cat.stopAnimation(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [luot, la.length, bo]);

  const boQua = () => {
    dungRef.current = true;
    anims.forEach(v => v.stopAnimation()); xao.stopAnimation(); cat.stopAnimation();
    setPha(3);
    anims.forEach(v => v.setValue(1));
    xao.setValue(0); cat.setValue(0);
  };

  const catX = cat.interpolate({ inputRange: [0, 1], outputRange: [0, 58] });
  const catY = cat.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
  const trangThai = [
    'Đang xào bài trên khăn — tách đôi, lá đổ xen kẽ…',
    'Cắt bài…',
    'Rút từng lá khỏi bộ, lật mặt…',
    'Bài đã mở trên bàn — đọc luận giải bên dưới',
  ][pha];
  return (
    <View style={styles.sanBanThat}>
      <Image source={NEN_BAN} style={styles.nenBanAnh} resizeMode="cover" />
      <View style={styles.nenBanPhu} />
      <Text style={styles.tieuDeBan}>XÀO BÀI — RÚT {bo.toUpperCase()}</Text>
      <View style={styles.khuBoBai}>
        <View style={styles.boBaiBong} />
        <NuaBoBai trai xao={xao} />
        <Animated.View style={{ transform: [{ translateX: catX }, { translateY: catY }] }}>
          <NuaBoBai xao={xao} />
        </Animated.View>
      </View>
      <View style={styles.hangBai}>
        {la.map((c, i) => <LaBai key={i} bo={bo} c={c} anim={anims[i]} nho={nho} thuTu={i} tongLa={la.length} />)}
      </View>
      <View style={styles.bangBaiBan}>
        <Text style={styles.trangThaiBan}>{trangThai}</Text>
        <View style={styles.hangNutBan}>
          {pha < 3 ? (
            <TouchableOpacity style={styles.nutBan} onPress={boQua}>
              <Text style={styles.nutBanChu}>Bỏ qua cảnh rút bài</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.nutBan} onPress={() => setLuot(luot + 1)}>
            <Text style={styles.nutBanChu}>↻ Xem lại cảnh xào rút bài</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sanBanThat: {
    borderRadius: 18, borderWidth: 1, borderColor: '#5a3a22', marginVertical: 10,
    overflow: 'hidden', alignItems: 'center', paddingTop: 14, paddingBottom: 12,
  },
  nenBanAnh: { position: 'absolute', left: 0, right: 0, top: -86, width: '100%', height: '118%' },
  nenBanPhu: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(24,12,6,0.14)' },
  tieuDeBan: {
    color: '#ffe9b8', fontSize: 15, fontWeight: '800', letterSpacing: 3,
    backgroundColor: 'rgba(30,16,8,0.62)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6,
    overflow: 'hidden',
  },
  khuXuThat: { height: 272, width: '100%', alignItems: 'center', justifyContent: 'center' },
  xuLop: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  xuBongThat: {
    position: 'absolute', left: -42, top: -9, width: 84, height: 18, borderRadius: 9,
    backgroundColor: 'rgba(10,4,2,0.85)',
  },
  xuCanh: {
    position: 'absolute', left: -44, top: -4, width: 88, height: 8, borderRadius: 4,
    backgroundColor: '#6e4a26', borderWidth: 1, borderColor: '#a97c46',
  },
  xuThat: { position: 'absolute', left: -44, top: -44, width: 88, height: 88 },
  xuMatThat: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    backfaceVisibility: 'hidden', alignItems: 'center', justifyContent: 'center',
  },
  xuAnh: { width: 88, height: 88 },
  xuSang: {
    position: 'absolute', left: 4, right: 4, top: 4, bottom: 4, borderRadius: 44,
    backgroundColor: '#fff3d0',
  },
  xuNhan: {
    position: 'absolute', left: -36, top: -11, width: 72, alignItems: 'center',
    backgroundColor: 'rgba(30,16,8,0.78)', borderRadius: 999, paddingVertical: 3,
    borderWidth: 1, borderColor: 'rgba(232,196,118,0.75)',
  },
  xuNhanChu: { color: '#ffe9b8', fontSize: 10.5, fontWeight: '800', letterSpacing: 1 },
  bangQueBan: {
    alignSelf: 'stretch', marginHorizontal: 12, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 10,
    backgroundColor: 'rgba(22,12,7,0.66)', borderWidth: 1, borderColor: 'rgba(232,196,118,0.4)',
    alignItems: 'center',
  },
  trangThaiBan: { color: KEM, fontSize: 13.5, textAlign: 'center', marginBottom: 8, paddingHorizontal: 8 },
  hangNutBan: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  nutBan: {
    marginHorizontal: 5, borderWidth: 1, borderColor: VANG, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 6, backgroundColor: 'rgba(30,16,8,0.72)',
  },
  nutBanChu: { color: '#ffe9b8', fontSize: 12.5, fontWeight: '700' },

  sanKhau: {
    backgroundColor: '#101826', borderRadius: 18, borderWidth: 1, borderColor: '#3a4a63',
    paddingVertical: 16, paddingHorizontal: 12, marginVertical: 10, overflow: 'hidden', alignItems: 'center',
  },
  quangTrang: { position: 'absolute', top: -34, right: -20, width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(232,196,118,0.16)' },
  trang: { position: 'absolute', top: 16, right: 26, width: 44, height: 44, borderRadius: 22, backgroundColor: '#f3e2ae' },
  sao: { position: 'absolute', width: 3, height: 3, borderRadius: 2, backgroundColor: '#ffe9b0' },
  thaiCuc: {
    position: 'absolute', top: 92, alignSelf: 'center', width: 190, height: 190, borderRadius: 95,
    backgroundColor: KEM, opacity: 0.13, overflow: 'hidden',
  },
  thaiCucNuaDen: { position: 'absolute', left: 0, top: 0, width: 95, height: 190, backgroundColor: '#05070c' },
  thaiCucCham: { position: 'absolute', alignSelf: 'center', left: 79, width: 32, height: 32, borderRadius: 16 },
  nui: { position: 'absolute', width: 150, height: 150, backgroundColor: '#1b2a3f', transform: [{ rotate: '45deg' }], opacity: 0.85 },
  suong: { position: 'absolute', left: 10, right: 10, height: 26, borderRadius: 13, backgroundColor: '#cfe0f2', opacity: 0.22 },
  tieuDeSanKhau: { color: VANG, fontSize: 15, fontWeight: '800', letterSpacing: 3, marginBottom: 8 },
  hangXu: { flexDirection: 'row', justifyContent: 'center', marginTop: 34, marginBottom: 4 },
  xuO: { width: 92, alignItems: 'center' },
  xuBong: { position: 'absolute', bottom: -8, width: 62, height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.55)' },
  xu: {
    width: 72, height: 72, borderRadius: 36, borderWidth: 3, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  xuDuong: { backgroundColor: '#d9a441', borderColor: '#f2d488' },
  xuAm: { backgroundColor: '#9a7b52', borderColor: '#c8ab7d' },
  xuChu: { fontSize: 24, fontWeight: '800', color: '#4a2f0e', lineHeight: 28 },
  xuLo: { width: 13, height: 13, backgroundColor: '#101826', borderWidth: 1.5, borderColor: 'rgba(74,47,14,0.65)', marginVertical: 1 },
  xuMat: { fontSize: 9, fontWeight: '800', letterSpacing: 1.5, color: '#4a2f0e' },
  trangThai: { color: KEM, fontSize: 13.5, textAlign: 'center', marginVertical: 10, paddingHorizontal: 8 },
  queVe: { alignItems: 'center', marginTop: 2 },
  hangHao: { flexDirection: 'row', alignItems: 'center', marginVertical: 3.5 },
  vach: { width: 168, height: 15, borderRadius: 4 },
  vachDut: { width: 168, flexDirection: 'row', justifyContent: 'space-between' },
  vachNua: { width: 72, height: 15, borderRadius: 4 },
  chamDong: { width: 11, height: 11, borderRadius: 6, backgroundColor: DO, marginLeft: 8 },
  nhanHao: { color: '#aebdd2', fontSize: 11.5, marginLeft: 7, width: 64 },
  tenQue: { color: VANG, fontSize: 21, fontWeight: '800', textAlign: 'center', marginTop: 12 },
  nghiaQue: { color: KEM, fontSize: 13.5, textAlign: 'center', marginTop: 3, paddingHorizontal: 14 },
  nutXemLai: { marginTop: 12, borderWidth: 1, borderColor: VANG_DAM, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  nutXemLaiChu: { color: VANG, fontSize: 12.5, fontWeight: '700' },
  boBai: {
    width: 54, height: 78, borderRadius: 8, backgroundColor: '#5e1f1f', borderWidth: 2, borderColor: VANG,
    alignItems: 'center', justifyContent: 'center', marginVertical: 8,
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 7, shadowOffset: { width: 3, height: 5 }, elevation: 7,
  },
  boBaiChu: { color: VANG, fontSize: 30 },
  hangBai: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 },
  khuBoBai: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 118, marginTop: 6 },
  boBaiBong: {
    position: 'absolute', bottom: 2, width: 150, height: 20, borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  nuaBo: { width: 62, height: 92, marginHorizontal: 3 },
  laMong: {
    position: 'absolute', width: 58, height: 86, borderRadius: 8, backgroundColor: '#5e1f1f',
    borderWidth: 1.5, borderColor: VANG, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 5, shadowOffset: { width: 2, height: 4 }, elevation: 6,
  },
  laBong: {
    position: 'absolute', bottom: 26, width: 82, height: 14, borderRadius: 7,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  laBongNho: { width: 56, bottom: 22 },
  laO: { width: 104, alignItems: 'center', marginHorizontal: 4, marginVertical: 6 },
  laONho: { width: 72 },
  la: { width: 96, height: 144 },
  laNho: { width: 66, height: 99 },
  matLa: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', padding: 6, backfaceVisibility: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  lungLa: { backgroundColor: '#5e1f1f', borderWidth: 2, borderColor: VANG },
  lungVien: { position: 'absolute', left: 6, right: 6, top: 6, bottom: 6, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(232,196,118,0.65)' },
  lungChu: { color: VANG, fontSize: 40 },
  matTruoc: { backgroundColor: '#fbf5e6', borderWidth: 2.5 },
  laBieuTuong: { fontSize: 40, lineHeight: 46 },
  laTen: { fontSize: 13.5, fontWeight: '800', color: '#2b2418', textAlign: 'center', marginTop: 4 },
  laTenAnh: { fontSize: 10, color: '#8a7a5c', textAlign: 'center' },
  laNguoc: { position: 'absolute', bottom: 6, fontSize: 9.5, fontWeight: '800', letterSpacing: 1.5, color: DO },
  laViTri: { color: '#ffe9b8', backgroundColor: 'rgba(30,16,8,0.62)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden', fontSize: 11, textAlign: 'center', marginTop: 6 },
  bangBaiBan: {
    alignSelf: 'stretch', marginHorizontal: 12, marginTop: 6, borderRadius: 14,
    paddingVertical: 10, paddingHorizontal: 10, alignItems: 'center',
    backgroundColor: 'rgba(22,12,7,0.66)', borderWidth: 1, borderColor: 'rgba(232,196,118,0.4)',
  },
  laMongAnh: { width: '100%', height: '100%', borderRadius: 8 },
  laBongThat: {
    position: 'absolute', bottom: 24, width: 88, height: 16, borderRadius: 8,
    backgroundColor: 'rgba(10,4,2,0.85)',
  },
  matLaThat: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 10,
    overflow: 'hidden', backfaceVisibility: 'hidden', backgroundColor: '#f5ecd7',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  laAnhThat: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' },
  laSang: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#fff3d0' },
  laNoiDung: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  laGocTren: { position: 'absolute', left: 7, top: 5, alignItems: 'center' },
  laGocDuoi: { position: 'absolute', right: 7, bottom: 5, alignItems: 'center' },
  laHang: { fontSize: 15, fontWeight: '800', lineHeight: 17 },
  laGocBieu: { fontSize: 13, lineHeight: 15 },
  laPip: { position: 'absolute', width: '18%', textAlign: 'center' },
  laTrungTam: { position: 'absolute', left: 0, right: 0, top: '26%', alignItems: 'center' },
  laTenBang: { position: 'absolute', left: 8, right: 8, bottom: 9, alignItems: 'center' },
});
