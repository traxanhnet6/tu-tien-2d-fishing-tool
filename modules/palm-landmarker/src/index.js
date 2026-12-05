// PalmLandmarker — Expo native module boc MediaPipe Hand Landmarker (Tasks SDK).
// Chay offline tren may, che do IMAGE (anh tinh): nhan duong dan tep anh,
// tra ve 21 diem moc ban tay (toa do chuan hoa 0..1) + tay trai/phai.
// Module nay CHI dinh vi ban tay, khong nhan dien duong chi tay.

import { requireNativeModule } from 'expo-modules-core';

let nativeModule = null;
try {
  nativeModule = requireNativeModule('PalmLandmarker');
} catch (e) {
  nativeModule = null;
}

export function palmLandmarkerAvailable() {
  return nativeModule !== null;
}

// Tra ve { found, handedness: 'Left'|'Right'|null, score, landmarks: [{x,y,z} x21] }
export async function detectHand(imagePath) {
  if (!nativeModule) {
    throw new Error('Module nhan dien ban tay chua san sang tren ban dung nay.');
  }
  return nativeModule.detect(imagePath);
}

// Tra ve { found, landmarks: [{x,y,z} x468+] } — diem moc khuon mat MediaPipe Face Mesh.
export async function detectFace(imagePath) {
  if (!nativeModule || typeof nativeModule.detectFace !== 'function') {
    throw new Error('Module nhan dien khuon mat chua san sang tren ban dung nay.');
  }
  return nativeModule.detectFace(imagePath);
}

export default { detectHand, detectFace, palmLandmarkerAvailable };
