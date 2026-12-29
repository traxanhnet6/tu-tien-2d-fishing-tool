// Sân khấu hình ảnh cho Lập quẻ + Bói bài — cảnh bàn gỗ khăn đỏ, ảnh thật,
// chuyển động theo dãy vật lý (src/lib/vatly.js).
//
// SỬA CRASH 2.5.3 (video Bui gửi 27/12/2026, iPhone v2.5.2): gieo xu hiện
// "Cảnh chuyển động tạm không hiện được" (hàng rào lỗi bắt được), rút bài
// thoát hẳn ra màn hình chính. Cả hai cảnh đều dựng hàng chục nút nội suy
// Animated native-driver (58 mốc/xu, rotateX/rotateY lồng 2 lớp + perspective).
// Bản này BỎ HẲN Animated khỏi sân khấu quẻ/bài: đồng hồ JS 30fps tính thẳng
// transform từng khung từ dãy vật lý — không còn đồ thị animation native để sập,
// transform tĩnh từng khung iOS/Android đều vẽ bình thường.
//
// SỬA 2.5.7 (ảnh iPhone Bui 28/12/2026, v2.5.6 vẫn hiện hộp lỗi cảnh gieo xu):
// bản 2.5.3 tuy bỏ Animated nhưng vẫn giữ transform 3D lồng nhau
// (perspective + rotateX góc lật tích lũy tới >1600 độ + backfaceVisibility,
// 9 lớp cạnh/xu) — iOS thật vẫn sập cảnh, hàng rào lỗi nuốt mất sân khấu.
// Bản này bỏ HẲN perspective/rotateX/rotateY/backfaceVisibility khỏi quẻ+bài:
// xu lật 2.5D nhẹ — mặt hiện chọn theo cos(góc lật) nên nghỉ đúng mặt đã gieo,
// độ dẹt scaleY = |cos(góc lật)| (nằm xiên thành elip, dựng đứng thành cạnh),
// 2 lớp vành cạnh đồng cho độ dày, tối mặt theo góc, bóng theo độ cao.
// Đồng hồ đổi sang setInterval 33ms, mọi số qua chốt hữu hạn, props được
// chuẩn hóa trước khi vẽ — dữ liệu xấu cũng không làm sập cảnh.
//
// SỬA 2.5.8 (ảnh iPhone Bui 19:44 28/12/2026, v2.5.7 hộp lỗi
// "Property 'l' doesn't exist" — chữ L thường, Hermes báo biến chưa khai báo):
// hàng hào vẽ bằng [...lines].map((l,i)=>i).reverse().map(i=>...) rồi dùng
// `l` trong map thứ hai, mà `l` chỉ sống trong map thứ nhất — lỗi phạm vi
// thật, không phải transform/Hermes. Test logic cũ không render component nên
// không bắt được. Nay lấy thẳng `const l = linesAnToan[i]` trong map vẽ, và
// sửa cùng mẫu lỗi ở SanKhauThuongCo (cảnh cỏ thi). Harness render thật mọi
// cảnh (quẻ 64/64, bài, xăm, cỏ thi, la bàn) trong Node + mock react-native
// tái hiện đúng lỗi trước sửa và xanh sau sửa.
//
// ÂM THANH 2.5.9: tiếng xu leng keng mỗi lượt gieo hào + tiếng xào/lật bài
// tổng hợp offline (src/lib/sfx.js, assets/sfx/*.wav) phát theo đúng mốc
// animation, nút Âm thanh Bật/Tắt lưu bền, Bỏ qua cảnh là cắt tiếng ngay.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { xuGieoThat, laBaiRutThat, xaoRiffle } from '../lib/vatly';
import { lichAmThanhXu, lichAmThanhBai } from '../lib/sfxLich';
import { useAmThanhCanh } from '../lib/sfx';

const NEN_BAN = require('../../assets/nen-ban-gieo-xu.jpg');
const XU_MAT_CHU = require('../../assets/xu-mat-chu.png');
const XU_MAT_SAU = require('../../assets/xu-mat-sau.png');
const BAI_LUNG = require('../../assets/bai-lung-that.jpg');
const BAI_MAT_GIAY = require('../../assets/bai-mat-giay-that.jpg');

const VANG = '#e8c476';
const VANG_DAM = '#b8862e';
const DO = '#e4573d';
const KEM = '#f5ecd7';

const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Lấy mẫu dãy vật lý tại tiến độ u (0..1): nội suy tuyến tính từng kênh trong JS.
export function layMau(day, u) {
  const moc = day.moc;
  const x = kep(u, 0, 1);
  let i = 0;
  while (i < moc.length - 2 && moc[i + 1] < x) i += 1;
  const a = moc[i]; const b = moc[i + 1] != null ? moc[i + 1] : a;
  const f = b > a ? kep((x - a) / (b - a), 0, 1) : 0;
  const ra = {};
  for (const k of Object.keys(day)) {
    if (k === 'moc') continue;
    const arr = day[k];
    const v0 = arr[i] != null ? arr[i] : 0;
    const v1 = arr[i + 1] != null ? arr[i + 1] : v0;
    const v = v0 + (v1 - v0) * f;
    ra[k] = Number.isFinite(v) ? v : 0;
  }
  return ra;
}

// Đồng hồ cảnh: chạy 30fps bằng setInterval, trả giây đã trôi.
// Bỏ qua = nhảy tới cuối; xem lại = tăng luot để chạy lại từ đầu.
export function useDongHo(tongGiay, luot) {
  const [t, setT] = useState(0);
  const dungRef = useRef(false);
  useEffect(() => {
    dungRef.current = false;
    setT(0);
    const batDau = Date.now();
    const id = setInterval(() => {
      if (dungRef.current) return;
      const giay = (Date.now() - batDau) / 1000;
      setT(Math.min(giay, tongGiay));
      if (giay >= tongGiay) clearInterval(id);
    }, 33);
    return () => { dungRef.current = true; clearInterval(id); };
  }, [tongGiay, luot]);
  const boQua = () => { dungRef.current = true; setT(tongGiay); };
  return [t, boQua];
}

const MAU_CANH_XU = ['#5c3d1a', '#7d5628'];

function DongXu3D({ mat, lech, hat, u }) {
  const day = useMemo(() => xuGieoThat({ mat, lech, hat }), [mat, lech, hat]);
  const s = layMau(day, u);
  const latRad = (s.lat * Math.PI) / 180;
  const cosLat = Math.cos(latRad);
  // Mặt chữ hiện khi cos(góc lật) >= 0; nghỉ ở 58 độ (ngửa=3) hoặc 238 độ
  // (sấp=2) nên mặt nghỉ luôn đúng mặt đã gieo.
  const anhMat = cosLat >= 0 ? XU_MAT_CHU : XU_MAT_SAU;
  const depMat = Math.max(0.06, Math.abs(cosLat)); // nằm xiên elip, dựng đứng cạnh mỏng
  const doDay = 3 + 8 * Math.abs(Math.sin(latRad)); // cạnh đồng lộ khi dựng đứng
  const toi = 0.3 * (1 - Math.abs(Math.cos(((s.lat - 58) * Math.PI) / 180)));
  const dichX = lech * 88; const dichY = -lech * 24;
  const nhan = kep((u - 0.88) / 0.08, 0, 1);
  return (
    <View style={styles.xuLop} pointerEvents="none">
      <View style={[styles.xuBongThat, {
        opacity: s.bong * 0.62,
        transform: [{ translateX: s.bongX }, { translateY: s.bongY }, { scaleX: s.bong }, { scaleY: s.bong }],
      }]} />
      <View style={[styles.xuThat, {
        transform: [
          { translateX: s.x }, { translateY: s.y },
          { rotateZ: `${s.lechZ}deg` }, { scale: s.tiLe },
        ],
      }]}>
        {MAU_CANH_XU.map((mau, i) => (
          <View key={i} style={[styles.xuLopCanh, {
            borderColor: mau,
            transform: [{ translateY: (i + 1) * doDay * 0.45 }, { scaleY: depMat }],
          }]} />
        ))}
        <View style={[styles.xuMatThat, { transform: [{ scaleY: depMat }] }]}>
          <View style={[styles.xuXoayMat, { transform: [{ rotateZ: `${s.xoay}deg` }] }]}>
            <Image source={anhMat} style={styles.xuAnh} resizeMode="contain" />
          </View>
          <View style={[styles.xuToiMat, { opacity: toi }]} />
          <View style={[styles.xuSang, { opacity: s.sang * 0.2 }]} />
          <View style={styles.xuVienMat} />
        </View>
      </View>
      <View style={[styles.xuNhan, {
        opacity: nhan,
        transform: [{ translateX: dichX }, { translateY: dichY + 56 }],
      }]}>
        <Text style={styles.xuNhanChu}>{mat === 3 ? 'NGỬA · 3' : 'SẤP · 2'}</Text>
      </View>
    </View>
  );
}

const TEN_TONG = { 6: 'lão âm — hào âm ĐỘNG', 7: 'thiếu dương', 8: 'thiếu âm', 9: 'lão dương — hào dương ĐỘNG' };
const BAT_DAU = 0.35;
const MOI_LUOT = 2.24;

export function SanKhauQue({ hex, bien, lines, dong = [], coins = null, gieoXu = true }) {
  const hexAnToan = hex && hex.name ? hex : { han: '', n: '', name: '', yNghia: '' };
  const linesAnToan = Array.isArray(lines) && lines.length === 6 ? lines : [1, 1, 1, 0, 0, 0];
  const dongAnToan = Array.isArray(dong) ? dong : [];
  const [luot, setLuot] = useState(0);
  const tongGiay = BAT_DAU + 6 * MOI_LUOT + 0.4;
  const [t, boQua] = useDongHo(tongGiay, luot);
  const lichTieng = useMemo(
    () => (gieoXu ? lichAmThanhXu({ batDau: BAT_DAU, moiLuot: MOI_LUOT }) : []),
    [gieoXu],
  );
  const [tiengBat, doiTieng, dungTieng] = useAmThanhCanh(lichTieng, luot);

  const matXu = useMemo(() => {
    const hopLe = Array.isArray(coins) && coins.length === 6
      && coins.every(c => Array.isArray(c) && c.length === 3 && c.every(m => m === 2 || m === 3));
    if (hopLe) return coins;
    return linesAnToan.map(l => (l === 1 ? [3, 3, 2] : [2, 2, 3]));
  }, [coins, linesAnToan]);
  const tong = matXu.map(c => c.reduce((a, b) => a + b, 0));

  const luotGieo = kep(Math.floor((t - BAT_DAU) / MOI_LUOT), 0, 5);
  let pha = 0;
  for (let i = 0; i < 6; i++) if (t >= BAT_DAU + i * MOI_LUOT + 1.98) pha = i + 1;
  const dangChay = pha < 6;
  const nhipDong = 0.55 + 0.45 * Math.abs(Math.sin(t * 4.8));
  const tenP = kep((t - (BAT_DAU + 5 * MOI_LUOT + 2.24)) / 0.4, 0, 1);

  const dangGieo = Math.min(pha + 1, 6);
  const trangThai = pha >= 6
    ? (dongAnToan.length ? `Hào động: ${dongAnToan.join(', ')} — quẻ biến thành ${bien ? bien.name : ''}` : 'Quẻ tĩnh — không có hào động')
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
          <DongXu3D
            key={`${luot}-${j}`}
            mat={matXu[luotGieo][j]}
            u={kep((t - BAT_DAU - luotGieo * MOI_LUOT - j * 0.07) / 1.9, 0, 1)}
            lech={j - 1}
            hat={luotGieo * 3 + j + 1}
          />
        ))}
      </View>
      <View style={styles.bangQueBan}>
        <Text style={styles.trangThaiBan}>{trangThai}</Text>
        <View style={styles.queVe}>
          {[5, 4, 3, 2, 1, 0].map(i => {
            const l = linesAnToan[i];
            const pos = i + 1;
            const laDong = dongAnToan.includes(pos);
            const mau = laDong ? DO : VANG;
            const p = kep((t - (BAT_DAU + i * MOI_LUOT + 1.98)) / 0.35, 0, 1);
            const vach = l === 1
              ? <View style={[styles.vach, { backgroundColor: mau }]} />
              : (
                <View style={styles.vachDut}>
                  <View style={[styles.vachNua, { backgroundColor: mau }]} />
                  <View style={[styles.vachNua, { backgroundColor: mau }]} />
                </View>
              );
            return (
              <View
                key={pos}
                style={[styles.hangHao, {
                  opacity: p,
                  transform: [{ translateY: 16 * (1 - p) }, { scaleX: 0.4 + 0.6 * p }],
                }]}
              >
                {vach}
                {laDong ? <View style={[styles.chamDong, { opacity: nhipDong }]} /> : null}
                <Text style={[styles.nhanHao, laDong && { color: DO }]}>{laDong ? `hào ${pos} động` : `hào ${pos}`}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ alignItems: 'center', opacity: tenP, transform: [{ scale: 0.7 + 0.3 * tenP }] }}>
          <Text style={styles.tenQue}>{hexAnToan.han}  Quẻ {hexAnToan.n}: {hexAnToan.name}{bien ? `  →  ${bien.name}` : ''}</Text>
          <Text style={styles.nghiaQue}>{hexAnToan.yNghia}</Text>
        </View>
        <View style={styles.hangNutBan}>
          {dangChay ? (
            <TouchableOpacity style={styles.nutBan} onPress={() => { dungTieng(); boQua(); }}>
              <Text style={styles.nutBanChu}>Bỏ qua cảnh gieo</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.nutBan} onPress={() => setLuot(luot + 1)}>
            <Text style={styles.nutBanChu}>↻ Xem lại cảnh gieo quẻ</Text>
          </TouchableOpacity>
          {gieoXu ? (
            <TouchableOpacity style={styles.nutBan} onPress={doiTieng}>
              <Text style={styles.nutBanChu}>{tiengBat === false ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật'}</Text>
            </TouchableOpacity>
          ) : null}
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


function LaBai({ bo, c, u, nho, thuTu, tongLa }) {
  const tuX = Math.max(-230, Math.min(230, ((tongLa - 1) / 2 - thuTu) * (nho ? 80 : 112)));
  const day = useMemo(() => laBaiRutThat({ tuX, hat: thuTu + 1 }), [tuX, thuTu]);
  const s = layMau(day, u);
  const mau = mauLa(bo, c);
  const bieu = bieuTuongLa(bo, c);
  const hang = hangLa(bo, c);
  const pips = bo === 'Bài Tây' && c.so <= 10 ? PIP_VI_TRI[c.so] : null;
  return (
    <View style={[styles.laO, nho && styles.laONho]}>
      <View style={[styles.laBongThat, nho && styles.laBongNho, {
        opacity: s.bong * 0.55,
        transform: [{ translateX: s.bongX }, { scaleX: s.bong }, { scaleY: s.bong }],
      }]} />
      <View style={[styles.la, nho && styles.laNho, {
        transform: [
          { translateX: s.x }, { translateY: s.y },
          { rotateZ: `${s.xoayZ}deg` }, { scale: s.tiLe },
        ],
      }]}>
        {Math.cos((s.lat * Math.PI) / 180) >= 0 ? (
        <View style={[styles.matLaThat, { transform: [{ scaleX: Math.max(0.06, Math.abs(Math.cos((s.lat * Math.PI) / 180))) }] }]}>
          <Image source={BAI_LUNG} style={styles.laAnhThat} resizeMode="cover" />
          <View style={[styles.laSang, { opacity: s.sang * 0.35 }]} />
        </View>
        ) : (
        <View style={[styles.matLaThat, { transform: [{ scaleX: Math.max(0.06, Math.abs(Math.cos((s.lat * Math.PI) / 180))) }] }]}>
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
          <View style={[styles.laSang, { opacity: s.sang * 0.35 }]} />
        </View>
        )}
      </View>
      <Text style={[styles.laViTri, nho && { fontSize: 9 }]} numberOfLines={2}>{c.viTri}</Text>
    </View>
  );
}

function NuaBoBai({ trai, u }) {
  const day = useMemo(() => xaoRiffle({ trai, hat: trai ? 11 : 29 }), [trai]);
  const s = layMau(day, u);
  return (
    <View style={[styles.nuaBo, {
      transform: [{ translateX: s.tach }, { translateY: s.nang }, { rotateZ: `${s.goc * 0.35}deg` }, { scaleX: Math.max(0.35, Math.abs(Math.cos((s.goc * Math.PI) / 180))) }],
    }]}>
      {[0, 1, 2, 3, 4, 5, 6].map(i => (
        <View key={i} style={[styles.laMong, {
          left: i * 1.8, top: -i * 1.8,
          transform: [{ translateY: s[`la${i}Y`] }, { rotate: `${s[`la${i}G`]}deg` }],
        }]}>
          <Image source={BAI_LUNG} style={styles.laMongAnh} resizeMode="cover" />
        </View>
      ))}
    </View>
  );
}

export function SanKhauBai({ bo, la }) {
  // Chuẩn hóa props (2.5.8): la/bo thiếu hoặc xấu không làm sập cảnh.
  const boAnToan = typeof bo === 'string' && bo ? bo : 'Tarot';
  const laAnToan = (Array.isArray(la) ? la : [])
    .filter(c => c && typeof c === 'object')
    .map(c => ({ ten: '', viTri: '', ...c }));
  const [luot, setLuot] = useState(0);
  const nho = laAnToan.length > 5;
  const RUT_BAT_DAU = 3.12;
  const tongGiay = RUT_BAT_DAU + Math.max(0, laAnToan.length - 1) * 0.52 + 1.5 + 0.2;
  const [t, boQua] = useDongHo(tongGiay, luot);
  const soLa = laAnToan.length;
  const lichTieng = useMemo(
    () => lichAmThanhBai(soLa, { rutBatDau: RUT_BAT_DAU }),
    [soLa],
  );
  const [tiengBat, doiTieng, dungTieng] = useAmThanhCanh(lichTieng, luot);

  const xaoU = t < 1.05 ? t / 1.05 : t < 1.17 ? 0 : t < 2.22 ? (t - 1.17) / 1.05 : 0;
  const catP = kep((t - 2.22) / 0.76, 0, 1);
  const catX = 58 * Math.sin(Math.PI * catP);
  const catY = -20 * Math.sin(Math.PI * catP);
  const pha = t < 2.22 ? 0 : t < RUT_BAT_DAU ? 1 : t < tongGiay - 0.2 ? 2 : 3;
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
      <Text style={styles.tieuDeBan}>XÀO BÀI — RÚT {boAnToan.toUpperCase()}</Text>
      <View style={styles.khuBoBai}>
        <View style={styles.boBaiBong} />
        <NuaBoBai trai u={xaoU} />
        <View style={{ transform: [{ translateX: catX }, { translateY: catY }] }}>
          <NuaBoBai u={xaoU} />
        </View>
      </View>
      <View style={styles.hangBai}>
        {laAnToan.map((c, i) => (
          <LaBai key={i} bo={boAnToan} c={c} nho={nho} thuTu={i} tongLa={laAnToan.length}
            u={kep((t - RUT_BAT_DAU - i * 0.52) / 1.5, 0, 1)} />
        ))}
      </View>
      <View style={styles.bangBaiBan}>
        <Text style={styles.trangThaiBan}>{trangThai}</Text>
        <View style={styles.hangNutBan}>
          {pha < 3 ? (
            <TouchableOpacity style={styles.nutBan} onPress={() => { dungTieng(); boQua(); }}>
              <Text style={styles.nutBanChu}>Bỏ qua cảnh rút bài</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.nutBan} onPress={() => setLuot(luot + 1)}>
            <Text style={styles.nutBanChu}>↻ Xem lại cảnh xào rút bài</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.nutBan} onPress={doiTieng}>
            <Text style={styles.nutBanChu}>{tiengBat === false ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật'}</Text>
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
  nenBanAnh: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  nenBanPhu: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(24,12,6,0.14)' },
  tieuDeBan: {
    color: '#ffe9b8', fontSize: 15, fontWeight: '800', letterSpacing: 3,
    backgroundColor: 'rgba(30,16,8,0.62)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6,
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
    alignItems: 'center', justifyContent: 'center',
  },
  xuXoayMat: { width: 88, height: 88, alignItems: 'center', justifyContent: 'center' },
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
  hangNutBan: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 },
  nutBan: {
    marginHorizontal: 5, marginVertical: 3, borderWidth: 1, borderColor: VANG, borderRadius: 999,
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
    alignItems: 'center', justifyContent: 'center', padding: 6,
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
    overflow: 'hidden', backgroundColor: '#f5ecd7',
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
  xuLopCanh: {
    position: 'absolute', left: -44, top: -44, width: 88, height: 88, borderRadius: 44,
    borderWidth: 7, backgroundColor: 'transparent',
  },
  xuVienMat: {
    position: 'absolute', left: 1, right: 1, top: 1, bottom: 1, borderRadius: 43,
    borderWidth: 2.5, borderColor: 'rgba(122,82,38,0.9)',
  },
  xuToiMat: {
    position: 'absolute', left: 2, right: 2, top: 2, bottom: 2, borderRadius: 42,
    backgroundColor: '#1c0f04',
  },
});
