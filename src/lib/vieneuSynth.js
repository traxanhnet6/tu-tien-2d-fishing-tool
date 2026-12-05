// Tổng hợp một đoạn văn bản bằng VieNeu v3 Nano: chia chunk (giống SDK Python)
// -> phonemize từng chunk (sea-g2p native) -> tổng hợp từng chunk (ONNX native)
// -> ghép WAV với khoảng nghỉ theo ranh giới.
import * as VieneuTts from '../../modules/vieneu-tts/src';
import {
  normalizeToChunksV3WithGaps, phonemizeTextWithEmotions, GAP_SILENCE,
} from './vieneuChunk';
import { packDir } from './vieneuPack';

let initialized = false;

export async function ensureVieneuInit() {
  if (initialized) return true;
  const dir = packDir().replace('file://', '');
  await VieneuTts.init(dir, dir + 'sea_g2p.bin');
  initialized = true;
  return true;
}

const native = {
  normalize: (t, p) => VieneuTts.normalize(t, p),
  phonemize: (t, p) => VieneuTts.phonemize(t, p),
  puncNorm: (t) => VieneuTts.puncNorm(t),
};

// synthesize(text, voiceId, outPath, {steps, cfg}) -> {path, durationSec, sampleRate}
export async function synthesizeVieneu(text, voiceId, outPath, opts = {}) {
  const steps = opts.steps || 8;
  const cfg = opts.cfg !== undefined ? opts.cfg : 3.0;
  const sway = steps <= 8 ? -1.0 : 0.0;
  await ensureVieneuInit();
  const clean = String(text || '').trim();
  if (!clean) throw new Error('Văn bản rỗng');
  const [chunks, gaps] = await normalizeToChunksV3WithGaps(clean, native, 140);
  if (!chunks.length) throw new Error('Không chia được chunk');
  const base = outPath.replace(/\.wav$/, '');
  const chunkPaths = [];
  for (let i = 0; i < chunks.length; i += 1) {
    const ph = await phonemizeTextWithEmotions(chunks[i], native);
    const cp = base + '-c' + i + '.wav';
    await VieneuTts.synthesizeChunk(ph, voiceId, cp, steps, cfg, sway);
    chunkPaths.push(cp);
  }
  if (chunkPaths.length === 1) {
    // Một chunk: vẫn đi qua joinWavs để chuẩn hoá tên tệp đích.
    return VieneuTts.joinWavs(chunkPaths, [], outPath);
  }
  const silencesMs = gaps.map((g) => Math.round((GAP_SILENCE[g] || GAP_SILENCE.sentence) * 1000));
  return VieneuTts.joinWavs(chunkPaths, silencesMs, outPath);
}
