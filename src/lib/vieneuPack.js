// Quản lý gói model VieNeu v3 Nano tải thêm trong app (không đóng gói vào APK/IPA).
// Gói gồm 4 đồ thị ONNX tổng hợp + từ điển sea-g2p.bin, phát hành qua GitHub Release
// (workflow build-model-pack.yml). Tải một lần, sau đó chạy offline hoàn toàn.
import * as FileSystem from 'expo-file-system';

export const PACK_TAG = 'vieneu-nano-pack-v2';
const BASE = 'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/' + PACK_TAG + '/';

// Kích thước byte đo thật từ bản phát hành vieneu-nano-pack-v2 (đồ thị gốc từ
// HuggingFace pnnbao-ump/VieNeu-TTS-v3-Nano; duration_predictor + vector_estimator
// đã vá ctx_mask bool->float bằng tools/patch_mask_float.py; sea_g2p.bin từ
// wheel sea-g2p 0.10.0).
export const PACK_FILES = [
  { name: 'text_encoder.onnx', size: 26519943 },
  { name: 'duration_predictor.onnx', size: 727876 },
  { name: 'vector_estimator.onnx', size: 155132490 },
  { name: 'codec_decoder.onnx', size: 99319941 },
  { name: 'sea_g2p.bin', size: 62829820 },
];
export const PACK_TOTAL_BYTES = PACK_FILES.reduce((a, f) => a + f.size, 0);

export function packDir() {
  return FileSystem.documentDirectory + 'vieneu-pack/';
}

export async function checkPack() {
  const dir = packDir();
  for (const f of PACK_FILES) {
    const info = await FileSystem.getInfoAsync(dir + f.name);
    if (!info.exists || info.size !== f.size) return false;
  }
  return true;
}

// Tải từng tệp, báo tiến trình 0..1 theo tổng byte. Trả true nếu đủ gói.
export async function downloadPack(onProgress) {
  const dir = packDir();
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  let doneBytes = 0;
  for (const f of PACK_FILES) {
    const dest = dir + f.name;
    const info = await FileSystem.getInfoAsync(dest);
    if (info.exists && info.size === f.size) {
      doneBytes += f.size;
      if (onProgress) onProgress(doneBytes / PACK_TOTAL_BYTES);
      continue;
    }
    const dl = FileSystem.createDownloadResumable(
      BASE + f.name,
      dest,
      {},
      (p) => {
        if (onProgress) {
          onProgress((doneBytes + p.totalBytesWritten) / PACK_TOTAL_BYTES);
        }
      }
    );
    const res = await dl.downloadAsync();
    if (!res || res.status !== 200) {
      throw new Error('Tải ' + f.name + ' lỗi (HTTP ' + (res && res.status) + ')');
    }
    const after = await FileSystem.getInfoAsync(dest);
    if (!after.exists || after.size !== f.size) {
      throw new Error('Tệp ' + f.name + ' tải chưa đủ (' + (after.size || 0) + '/' + f.size + ' byte)');
    }
    doneBytes += f.size;
    if (onProgress) onProgress(doneBytes / PACK_TOTAL_BYTES);
  }
  return true;
}

export async function deletePack() {
  await FileSystem.deleteAsync(packDir(), { idempotent: true });
}
