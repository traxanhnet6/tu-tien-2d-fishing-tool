// La ban Bat quai hoat dong that: tinh huong tu cam bien tu truong
// (Magnetometer cua expo-sensors, don vi microtesla) khi dien thoai nam ngang.
// Goc huong (heading): 0 = Bac, 90 = Dong, 180 = Nam, 270 = Tay, tang theo
// chieu kim dong ho nhin tu tren xuong nhu la ban that.
// Day la Bac tu truong (magnetic north), chua cong do lech tu (declination)
// theo vi tri; o Viet Nam do lech tu nho (khoang -1 den +1 do).

export function chuanHoaGoc(goc) {
  return ((goc % 360) + 360) % 360;
}

// Vector tu truong trong he truc dien thoai nam ngang: x sang phai, y len
// dinh may. Thanh phan ngang cua tu truong Trai Dat chi ve Bac tu, nen:
// - dinh may chi Bac: vector (0, +B) -> huong 0
// - dinh may chi Dong: Bac nam ben trai, vector (-B, 0) -> huong 90
// - dinh may chi Nam: vector (0, -B) -> huong 180
// - dinh may chi Tay: Bac nam ben phai, vector (+B, 0) -> huong 270
export function huongTuTuTruong(x, y) {
  if (!isFinite(x) || !isFinite(y) || (x === 0 && y === 0)) return null;
  return chuanHoaGoc(Math.atan2(-x, y) * 180 / Math.PI);
}

// Lam muot goc theo vong tron (tranh nhay 359 -> 0): keo goc cu ve phia goc
// moi theo duong ngan nhat, alpha 0..1 (cang nho cang muot, cang tre).
export function lamMuotGoc(gocCu, gocMoi, alpha) {
  if (gocCu == null) return chuanHoaGoc(gocMoi);
  let lech = chuanHoaGoc(gocMoi - gocCu);
  if (lech > 180) lech -= 360;
  return chuanHoaGoc(gocCu + lech * alpha);
}

// Goc quay lien tuc (khong chuan hoa) de dia la ban quay dung chieu ngan nhat,
// khong quay nguoc ca vong khi qua moc 0/360.
export function gocQuayLienTuc(gocQuayCu, gocDich) {
  let lech = chuanHoaGoc(gocDich - gocQuayCu);
  if (lech > 180) lech -= 360;
  return gocQuayCu + lech;
}

// 8 huong + que Bat quai Hau Thien tuong ung (Kham Bac, Can Dong Bac,
// Chan Dong, Ton Dong Nam, Ly Nam, Khon Tay Nam, Doai Tay, Can Tay Bac).
// hao: 3 vach tu duoi len (1 = vach lien duong, 0 = vach dut am).
export const TAM_HUONG_BAT_QUAI = [
  { huong: 'Bắc', goc: 0, que: 'Khảm', han: '坎', hao: [0, 1, 0] },
  { huong: 'Đông Bắc', goc: 45, que: 'Cấn', han: '艮', hao: [0, 0, 1] },
  { huong: 'Đông', goc: 90, que: 'Chấn', han: '震', hao: [1, 0, 0] },
  { huong: 'Đông Nam', goc: 135, que: 'Tốn', han: '巽', hao: [0, 1, 1] },
  { huong: 'Nam', goc: 180, que: 'Ly', han: '離', hao: [1, 0, 1] },
  { huong: 'Tây Nam', goc: 225, que: 'Khôn', han: '坤', hao: [0, 0, 0] },
  { huong: 'Tây', goc: 270, que: 'Đoài', han: '兌', hao: [1, 1, 0] },
  { huong: 'Tây Bắc', goc: 315, que: 'Càn', han: '乾', hao: [1, 1, 1] },
];

export function huongBatQuaiTheoGoc(goc) {
  const i = Math.round(chuanHoaGoc(goc) / 45) % 8;
  return TAM_HUONG_BAT_QUAI[i];
}

// 24 son cua la ban phong thuy (moi son 15 do), bat dau tu Ty o chinh Bac,
// di theo chieu kim dong ho. chi: dia chi neu son la dia chi (de doi chieu
// voi cung tu vi dong tai chi do), null neu la can/que.
export const HAI_MUOI_BON_SON = [
  ['Tý', '子', 'Tý'], ['Quý', '癸', null], ['Sửu', '丑', 'Sửu'], ['Cấn', '艮', null],
  ['Dần', '寅', 'Dần'], ['Giáp', '甲', null], ['Mão', '卯', 'Mão'], ['Ất', '乙', null],
  ['Thìn', '辰', 'Thìn'], ['Tốn', '巽', null], ['Tỵ', '巳', 'Tỵ'], ['Bính', '丙', null],
  ['Ngọ', '午', 'Ngọ'], ['Đinh', '丁', null], ['Mùi', '未', 'Mùi'], ['Khôn', '坤', null],
  ['Thân', '申', 'Thân'], ['Canh', '庚', null], ['Dậu', '酉', 'Dậu'], ['Tân', '辛', null],
  ['Tuất', '戌', 'Tuất'], ['Càn', '乾', null], ['Hợi', '亥', 'Hợi'], ['Nhâm', '壬', null],
].map(([ten, han, chi], i) => ({ ten, han, chi, goc: i * 15 }));

export function sonTheoGoc(goc) {
  const i = Math.round(chuanHoaGoc(goc) / 15) % 24;
  return HAI_MUOI_BON_SON[i];
}

// Do lon tu truong tong (microtesla): Trai Dat thuong 25-65 uT. Ngoai khoang
// nay thuong la nhieu kim loai/dien tu gan may, kim chi sai.
export function danhGiaTuTruong(x, y, z) {
  const doLon = Math.sqrt((x || 0) ** 2 + (y || 0) ** 2 + (z || 0) ** 2);
  return { doLon, nhieu: doLon < 15 || doLon > 80 };
}

// Huong bu nghieng (tilt-compensated): dung ca khi cam may nghieng/dung,
// khong chi khi nam ngang nhu huongTuTuTruong(x, y) cu (2.5.5 tro ve truoc:
// cam nghieng la thanh phan ngang x/y khong con chi Bac, dia dung/sai huong).
// Quy uoc truc dien thoai: x sang phai, y len dinh may, z ra khoi man hinh.
// - tuTruong: vector tu truong (microtesla) theo truc may.
// - giaToc: doc Accelerometer cua expo-sensors (don vi g, nam ngua z = -1),
//   nen vector "len troi" trong truc may la (-x, -y, -z).
// Cach tinh: chieu vector tu truong len mat phang ngang (vuong goc trong luc)
// de duoc huong Bac tu trong truc may, roi do goc cua no so voi dinh may
// trong mat phang ngang do. May dung thang dung (dinh may chi len troi) thi
// huong dinh may khong xac dinh -> tra null de giao dien bao nam ngang hon.
export function huongBuNghieng(tuTruong, giaToc) {
  if (!tuTruong || !giaToc) return null;
  const { x: mx, y: my, z: mz } = tuTruong;
  const { x: ax, y: ay, z: az } = giaToc;
  if (![mx, my, mz, ax, ay, az].every(Number.isFinite)) return null;
  const aLen = Math.sqrt(ax * ax + ay * ay + az * az);
  if (aLen < 0.5 || aLen > 1.6) return null; // dang lac/may roi, khong tin
  const ux = -ax / aLen, uy = -ay / aLen, uz = -az / aLen; // len troi
  // Thanh phan tu truong nam ngang = m - (m.u)u
  const mdotu = mx * ux + my * uy + mz * uz;
  const nx = mx - mdotu * ux, ny = my - mdotu * uy, nz = mz - mdotu * uz;
  const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (nLen < 3) return null; // tu truong ngang qua yeu (gan cuc/nhieu)
  // Dinh may (0,1,0) chieu len mat phang ngang
  const fx = -uy * ux, fy = 1 - uy * uy, fz = -uy * uz;
  const fLen = Math.sqrt(fx * fx + fy * fy + fz * fz);
  if (fLen < 0.25) return null; // may dung gan thang dung, huong mo ho
  const cos = (nx * fx + ny * fy + nz * fz) / (nLen * fLen);
  // Dau cua goc: (dinh may x Bac) . len troi > 0 nghia la Bac o ben trai
  // dinh may (dinh may chi Dong) -> huong duong 90 do.
  const cx = fy * nz - fz * ny, cy = fz * nx - fx * nz, cz = fx * ny - fy * nx;
  const sin = (cx * ux + cy * uy + cz * uz) / (nLen * fLen);
  return chuanHoaGoc(Math.atan2(sin, cos) * 180 / Math.PI);
}

// Chon huong tu ket qua watchHeadingAsync cua expo-location: uu tien huong
// that (trueHeading >= 0), khong co thi huong tu (magHeading). accuracy
// 0..3 (3 cao nhat); ca hai am/khong so thi null.
export function huongTuDinhVi(ketQua) {
  if (!ketQua) return null;
  const { trueHeading, magHeading, accuracy } = ketQua;
  if (Number.isFinite(trueHeading) && trueHeading >= 0) {
    return { huong: chuanHoaGoc(trueHeading), that: true, accuracy: accuracy ?? null };
  }
  if (Number.isFinite(magHeading) && magHeading >= 0) {
    return { huong: chuanHoaGoc(magHeading), that: false, accuracy: accuracy ?? null };
  }
  return null;
}
