// Pipeline tu nhan dien duong chi tay (chay offline tren may):
//   anh chup/chon -> thu nho + chuan hoa JPEG (expo-image-manipulator)
//   -> MediaPipe Hand Landmarker (native module palm-landmarker) lay 21 diem moc
//   -> cat ROI dung convention huan luyen (palmMeasure.tinhThamSoRoi + warpRoi)
//   -> mo hinh ONNX palm-line-reader (MIT) phan doan 3 duong sinh/tri/tam
//   -> do mask -> goi y lua chon trong chitay.js; duong van menh bang xu ly anh co dien
//   -> diem overlay anh xa nguoc ve toa do anh goc de ve len anh nguoi dung chup.
//
// Gioi han trung thuc: mo hinh chi nhan dien 3 duong chinh. Duong van menh, tai
// loc (Thai Duong), suc khoe (Thuy Tinh), hon nhan, con cai, truc giac, du lich,
// tham vong, vong Tho Tinh, do day cac go ban tay (uoc luong qua do sang tuong
// doi) va hoa tay tung ngon (chi khi anh can dau ngon du ro van) chi la goi y
// so bo bang xu ly anh co dien, do tin cay thap — nguoi dung phai xac nhan/sua
// lai. Dau hieu van dao / day xich chi goi y tu lo trong mask 3 duong chinh;
// chu thap / tu giac / ngoi sao (ke ca tren cac go), vong Kim Tinh, duong anh
// huong, mong tay KHONG nhan dien tin cay duoc tu 1 anh 2D -> giu nguyen chon
// tay, khai ro trong app. Mo hinh chay DA MUC tang cuong (anh goc -> CLAHE
// thuong -> CLAHE manh) roi hop nhat mask lay ket qua day nhat de bat duong
// mo/nhat; xu ly anh co dien chay tren ROI do phan giai cao hon (768).

import * as ImageManipulator from 'expo-image-manipulator';
import { Asset } from 'expo-asset';
import { decode as decodeJpeg } from 'jpeg-js';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { detectHand, palmLandmarkerAvailable } from '../../modules/palm-landmarker/src/index';
import {
  ROI_SIZE,
  tinhThamSoRoi,
  warpRoi,
  chuanHoaTensor,
  argmaxCHW,
  goiYBaDuongChinh,
  doMotDuong,
  layDiemOverlay,
  doDuongVanMenh,
  doHinhBanTay,
  rgbaSangXam,
  roiToAnhGoc,
  tangTuongPhanCucBo,
  tangTuongPhanRgba,
  landmarkSangRoi,
  goiYDuongPhu,
  doDauHieuTrenDuong,
  hopNhatMask,
  goiYGoBanTay,
  doHoaTay,
} from './palmMeasure';

const MAX_DIM = 1600;
// ROI do phan giai cao cho xu ly anh co dien (mo hinh ONNX van dung 512)
const CV_SIZE = 768;

export function palmDetectAvailable() {
  return palmLandmarkerAvailable();
}

function base64SangBytes(base64) {
  const bang = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const traCuu = {};
  for (let i = 0; i < bang.length; i++) traCuu[bang[i]] = i;
  const sach = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const doDai = Math.floor((sach.length * 3) / 4);
  const bytes = new Uint8Array(doDai);
  let o = 0;
  for (let i = 0; i < sach.length; i += 4) {
    const a = traCuu[sach[i]] || 0;
    const b = traCuu[sach[i + 1]] || 0;
    const c = sach[i + 2] === '=' ? 0 : traCuu[sach[i + 2]] || 0;
    const d = sach[i + 3] === '=' ? 0 : traCuu[sach[i + 3]] || 0;
    if (o < doDai) bytes[o++] = (a << 2) | (b >> 4);
    if (sach[i + 2] !== '=' && o < doDai) bytes[o++] = ((b & 15) << 4) | (c >> 2);
    if (sach[i + 3] !== '=' && o < doDai) bytes[o++] = ((c & 3) << 6) | d;
  }
  return bytes;
}

let sessionPromise = null;
async function laySession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const asset = Asset.fromModule(require('../../assets/models/palm_lines_fp16.onnx'));
      await asset.downloadAsync();
      const duongDan = (asset.localUri || asset.uri || '').replace(/^file:\/\//, '');
      return InferenceSession.create(duongDan);
    })();
  }
  return sessionPromise;
}

// anh: { uri, width, height } tu expo-image-picker.
// Tra ve { tay, diemTinCay, goiY, diemOverlay, vanMenh, soDo }
// goiY: { <ma dac diem>: <ma lua chon> } chi chua muc may goi y duoc.
// diemOverlay: [{x, y, ma}] toa do chuan hoa tren ANH GOC.
export async function nhanDienChiTay(anh) {
  if (!anh || !anh.uri) throw new Error('Chua co anh ban tay.');
  if (!palmLandmarkerAvailable()) {
    throw new Error('Ban dung nay chua co module nhan dien ban tay. Hay cap nhat app len ban moi nhat.');
  }

  // 1) Thu nho + ep JPEG + bake huong anh (EXIF) de moi buoc sau dung chung 1 he toa do
  const actions = [];
  const maxDim = Math.max(anh.width || 0, anh.height || 0);
  if (maxDim > MAX_DIM) {
    actions.push({ resize: (anh.width || 0) >= (anh.height || 0) ? { width: MAX_DIM } : { height: MAX_DIM } });
  }
  const daXuLy = await ImageManipulator.manipulateAsync(anh.uri, actions, {
    compress: 0.85,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  const w = daXuLy.width;
  const h = daXuLy.height;

  // 2) Dinh vi ban tay bang MediaPipe (native)
  const ketQuaTay = await detectHand(daXuLy.uri);
  if (!ketQuaTay.found || !ketQuaTay.landmarks || ketQuaTay.landmarks.length < 21) {
    throw new Error('Khong thay ban tay trong anh. Hay chup lai: xoe long ban tay phang, du sang, ban tay lap day khung hinh, ngon huong len tren.');
  }
  const landmarks = ketQuaTay.landmarks;

  // 3) Giai ma JPEG -> RGBA de cat ROI bang JS
  if (!daXuLy.base64) throw new Error('Khong doc duoc du lieu anh sau khi xu ly.');
  const bytes = base64SangBytes(daXuLy.base64);
  const anhGiaiMa = decodeJpeg(bytes, { useTArray: true });
  if (!anhGiaiMa || !anhGiaiMa.data) throw new Error('Khong giai ma duoc anh JPEG.');
  // Kich thuoc giai ma phai khop kich thuoc manipulator bao; neu lech thi dung kich thuoc giai ma
  const dw = anhGiaiMa.width;
  const dh = anhGiaiMa.height;

  // 4) Cat ROI dung convention huan luyen
  const thamSo = tinhThamSoRoi(landmarks, dw, dh, ketQuaTay.handedness);
  if (!thamSo) throw new Error('Khong cat duoc vung long ban tay tu anh nay. Hay chup lai gan hon, tay xoe phang.');
  const roi = warpRoi(anhGiaiMa.data, dw, dh, thamSo, ROI_SIZE);

  // 5) Chay mo hinh ONNX phan doan 3 duong chinh theo DA MUC tang cuong:
  //    anh goc -> CLAHE thuong -> CLAHE manh (chi chay muc tiep theo khi mask
  //    con thua, tuc duong mo/nhat), roi HOP NHAT cac mask lay ket qua day nhat.
  const session = await laySession();
  async function chayMoHinh(roiVao) {
    const tensor = new Tensor('float32', chuanHoaTensor(roiVao, ROI_SIZE), [1, 3, ROI_SIZE, ROI_SIZE]);
    const out = await session.run({ [session.inputNames[0]]: tensor });
    return argmaxCHW(out[session.outputNames[0]].data, 4, ROI_SIZE * ROI_SIZE);
  }
  function demPixelDuong(m) {
    let dem = 0;
    for (let i = 0; i < m.length; i++) if (m[i] !== 0) dem++;
    return dem;
  }
  const cacMask = [await chayMoHinh(roi)];
  let mask = cacMask[0];
  if (demPixelDuong(mask) < 500) {
    cacMask.push(await chayMoHinh(tangTuongPhanRgba(roi, ROI_SIZE)));
    mask = hopNhatMask(cacMask);
  }
  if (demPixelDuong(mask) < 500) {
    cacMask.push(await chayMoHinh(tangTuongPhanRgba(roi, ROI_SIZE, true)));
    mask = hopNhatMask(cacMask);
  }

  // 6) Do mask -> goi y 3 duong chinh; duong van menh + duong phu + do day cac
  //    go + hoa tay tung ngon bang xu ly anh co dien tren ROI do phan giai cao
  //    (768) — anh xam goc cho do sang go, anh da tang tuong phan cho duong/van;
  //    hinh dang ban tay + ngon tay do tu diem moc
  const goiY = {};
  const baDuong = goiYBaDuongChinh(mask, ROI_SIZE);
  for (const [ma, luaChon] of Object.entries(baDuong)) {
    if (luaChon) goiY[ma] = luaChon;
  }
  const roiCv = warpRoi(anhGiaiMa.data, dw, dh, thamSo, CV_SIZE);
  const grayGoc = rgbaSangXam(roiCv, CV_SIZE);
  const grayTang = tangTuongPhanCucBo(grayGoc, CV_SIZE);
  const diemMocRoi = landmarkSangRoi(landmarks, dw, dh, thamSo);
  const vmGoc = doDuongVanMenh(grayGoc, CV_SIZE);
  const vmTang = doDuongVanMenh(grayTang, CV_SIZE);
  const vanMenh = vmTang.doPhu > vmGoc.doPhu ? vmTang : vmGoc;
  if (vanMenh.ma) goiY['van-menh'] = vanMenh.ma;
  const duongPhu = goiYDuongPhu(grayTang, CV_SIZE, diemMocRoi);
  for (const [ma, luaChon] of Object.entries(duongPhu.goiY)) {
    if (luaChon) goiY[ma] = luaChon;
  }
  // Do day cac go ban tay (do sang tuong doi tren anh xam GOC) + hoa tay tung
  // ngon (chi khi anh can dau ngon du ro van) — deu la goi y do tin cay thap.
  const goBanTay = goiYGoBanTay(grayGoc, CV_SIZE, diemMocRoi);
  for (const [ma, luaChon] of Object.entries(goBanTay.goiY)) {
    if (luaChon) goiY[ma] = luaChon;
  }
  const hoaTay = doHoaTay(grayTang, CV_SIZE, diemMocRoi);
  for (const [ma, luaChon] of Object.entries(hoaTay.goiY)) {
    if (luaChon) goiY[ma] = luaChon;
  }
  // Dau hieu dac biet tren 3 duong chinh: chi goi y van dao / day xich tu lo
  // trong mask (chu thap / tu giac / ngoi sao giu chon tay).
  const dauHieu = doDauHieuTrenDuong(mask, ROI_SIZE);
  if (dauHieu.ma) goiY['dau-hieu-tren-duong'] = dauHieu.ma;
  const hinhBanTay = doHinhBanTay(landmarks);
  for (const [ma, luaChon] of Object.entries(hinhBanTay.goiY)) {
    if (luaChon) goiY[ma] = luaChon;
  }

  // 7) Diem overlay: tu ROI anh xa nguoc ve anh goc (toa do chuan hoa,
  //    cung ti le khung hinh giua anh da thu nho va anh goc)
  const diemRoi = [...layDiemOverlay(mask, ROI_SIZE), ...vanMenh.diem, ...duongPhu.diem, ...goBanTay.diem, ...hoaTay.diem, ...dauHieu.diem];
  const diemOverlay = diemRoi
    .map(d => {
      const goc = roiToAnhGoc(d.x, d.y, thamSo, dw, dh);
      return { x: goc.x, y: goc.y, ma: d.ma };
    })
    .filter(d => d.x >= 0 && d.x <= 1 && d.y >= 0 && d.y <= 1);

  return {
    tay: ketQuaTay.handedness || null,
    diemTinCay: ketQuaTay.score || 0,
    goiY,
    diemOverlay,
    vanMenh: { ma: vanMenh.ma, doPhu: vanMenh.doPhu },
    soDo: {
      'sinh-dao': doMotDuong(mask, ROI_SIZE, 3),
      'tri-dao': doMotDuong(mask, ROI_SIZE, 2),
      'tam-dao': doMotDuong(mask, ROI_SIZE, 1),
    },
  };
}
