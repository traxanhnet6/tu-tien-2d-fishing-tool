// Pipeline tu nhan dien khuon mat (chay offline tren may):
//   anh mat -> thu nho + chuan hoa JPEG (expo-image-manipulator)
//   -> MediaPipe Face Landmarker (native module palm-landmarker) lay 468 diem moc
//   -> do ti le tam dinh + ngu quan (faceMeasure) -> goi y lua chon nhantuong.js
//   -> 4 diem moc tam dinh de app tu tinh ti le (tinhTamDinh), nguoi dung cham sua duoc.
//
// Gioi han trung thuc: chi do ti le hinh hoc 2D. Tai, not ruoi, mau da, than thai
// mat, do dam thua cua may KHONG nhan dien duoc -> giu nguyen chon tay.

import * as ImageManipulator from 'expo-image-manipulator';
import { detectFace, palmLandmarkerAvailable } from '../../modules/palm-landmarker/src/index';
import { diemMocTamDinhTuLandmark, doKhuonMat, goiYTuSoDoMat } from './faceMeasure';
import { tinhTamDinh } from './tamdinh';

const MAX_DIM = 1600;

export function faceDetectAvailable() {
  return palmLandmarkerAvailable();
}

// anh: { uri, width, height } tu expo-image-picker.
// Tra ve { diemMoc: {chan-toc, duong-may, chan-mui, cam}, goiY, soDo, tamDinh }
export async function nhanDienKhuonMat(anh) {
  if (!anh || !anh.uri) throw new Error('Chua co anh mat.');
  if (!palmLandmarkerAvailable()) {
    throw new Error('Ban dung nay chua co module nhan dien khuon mat. Hay cap nhat app len ban moi nhat.');
  }

  const actions = [];
  const maxDim = Math.max(anh.width || 0, anh.height || 0);
  if (maxDim > MAX_DIM) {
    actions.push({ resize: (anh.width || 0) >= (anh.height || 0) ? { width: MAX_DIM } : { height: MAX_DIM } });
  }
  const daXuLy = await ImageManipulator.manipulateAsync(anh.uri, actions, {
    compress: 0.85,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  const ketQua = await detectFace(daXuLy.uri);
  if (!ketQua.found || !ketQua.landmarks || ketQua.landmarks.length < 468) {
    throw new Error('Khong thay khuon mat trong anh. Hay chup lai: mat thang, nhin thang vao may anh, du sang, khong che mat, khuon mat lap day khung hinh.');
  }

  const lm = ketQua.landmarks;
  const diemMoc = diemMocTamDinhTuLandmark(lm);
  const soDo = doKhuonMat(lm, daXuLy.width, daXuLy.height);
  const goiY = goiYTuSoDoMat(soDo);
  const tamDinh = diemMoc ? tinhTamDinh(diemMoc) : null;
  if (tamDinh && tamDinh.hopLe && tamDinh.ma) {
    goiY['tam-dinh'] = tamDinh.ma;
  }

  return { diemMoc, goiY, soDo, tamDinh };
}
