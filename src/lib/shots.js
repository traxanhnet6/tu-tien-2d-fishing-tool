// Chia kịch bản thành các cảnh (shots).
// Áp phương pháp Animated Shorts: cảnh đầu = hook, cảnh gần cuối = pivot "Thật ra…", cảnh cuối = payoff.
// Áp RicksClips: khung hình đầu phải đọc được khi tắt tiếng (hook frame).
// Áp Cổ Trang 2D: chú thích nguyên văn lời đọc, tối đa 64 ký tự mỗi dòng chú thích.
//
// Lớp hiệu ứng cảnh (VFX) lấy cảm hứng thư viện 00GameDevs — xem vfxCatalog.js.
// buildShots(text, mode, options): options.vfxMode =
//   - undefined (mặc định): tương thích cũ, chỉ dùng 5 hiệu ứng hạt cũ.
//   - 'auto': gán hiệu ứng theo nội dung câu + nhịp hook/pivot/payoff.
//   - 'none': tắt hiệu ứng.
//   - id hiệu ứng trong VFX_CATALOG (vd 'blazing-fireball'): cố định cho mọi cảnh.
//   - loại canvas (vd 'fireball'): cố định theo loại.
// Mỗi cảnh có thêm: vfxId (id trong catalog hoặc null), effect = loại canvas để engine vẽ.

import { autoVfxForShot, vfxById, CANVAS_VFX_KINDS } from './vfxCatalog.js';

const POSES = ['stand', 'walk', 'point', 'sit', 'run', 'wave', 'think', 'jump'];
const EFFECTS = ['none', 'dust', 'rain', 'flash', 'pixels', 'spark'];

function resolveVfx(vfxMode, shotLike, i, n) {
  if (vfxMode === undefined || vfxMode === null) {
    return { vfxId: null, effect: shotLike.legacyEffect };
  }
  if (vfxMode === 'none') return { vfxId: null, effect: 'none' };
  if (vfxMode === 'auto') {
    const id = autoVfxForShot(shotLike, i, n);
    const entry = id ? vfxById(id) : null;
    return { vfxId: id, effect: entry ? entry.canvas : 'none' };
  }
  const entry = vfxById(vfxMode);
  if (entry) return { vfxId: entry.id, effect: entry.canvas };
  if (CANVAS_VFX_KINDS.includes(vfxMode)) return { vfxId: null, effect: vfxMode };
  return { vfxId: null, effect: shotLike.legacyEffect };
}

export function splitScript(text) {
  const raw = String(text || '')
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?…])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
  return raw;
}

export function estimateSeconds(sentence) {
  // Tốc độ đọc tiếng Việt trung bình ~2,6 từ/giây (số tạm, hiệu chỉnh theo TTS thật khi xuất).
  const words = sentence.split(/\s+/).filter(Boolean).length;
  return Math.max(1.2, words / 2.6);
}

export function buildShots(text, mode, options) {
  const vfxMode = options ? options.vfxMode : undefined;
  const sentences = splitScript(text);
  const n = sentences.length;
  return sentences.map((s, i) => {
    const isHook = i === 0;
    const isPivot = n >= 4 && i === Math.floor(n * 0.7);
    const isLast = i === n - 1;
    const legacyEffect = isHook ? 'flash' : isPivot ? 'spark' : EFFECTS[i % EFFECTS.length];
    const shotLike = { text: s, hook: isHook, pivot: isPivot, payoff: isLast, legacyEffect };
    const vfx = resolveVfx(vfxMode, shotLike, i, n);
    return {
      id: i,
      text: s,
      estSec: estimateSeconds(s),
      pose: isHook ? 'point' : POSES[i % POSES.length],
      effect: vfx.effect,
      vfxId: vfx.vfxId,
      bigFace: isPivot || (n >= 6 && i === Math.floor(n / 2)),
      hook: isHook,
      pivot: isPivot,
      payoff: isLast,
      mode: mode || 'stickman',
    };
  });
}

export function captionChunks(text, maxChars = 64) {
  // Chú thích nguyên văn, cắt theo từ, mỗi dòng tối đa maxChars ký tự.
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const chunks = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) {
      chunks.push(cur.trim());
      cur = w;
    } else {
      cur = cur + ' ' + w;
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks.length ? chunks : [''];
}
