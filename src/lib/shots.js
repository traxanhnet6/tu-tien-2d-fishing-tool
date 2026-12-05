// Chia kịch bản thành các cảnh (shots).
// Áp phương pháp Animated Shorts: cảnh đầu = hook, cảnh gần cuối = pivot "Thật ra…", cảnh cuối = payoff.
// Áp RicksClips: khung hình đầu phải đọc được khi tắt tiếng (hook frame).
// Áp Cổ Trang 2D: chú thích nguyên văn lời đọc, tối đa 64 ký tự mỗi dòng chú thích.

const POSES = ['stand', 'walk', 'point', 'sit', 'run', 'wave', 'think', 'jump'];
const EFFECTS = ['none', 'dust', 'rain', 'flash', 'pixels', 'spark'];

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

export function buildShots(text, mode) {
  const sentences = splitScript(text);
  const n = sentences.length;
  return sentences.map((s, i) => {
    const isHook = i === 0;
    const isPivot = n >= 4 && i === Math.floor(n * 0.7);
    const isLast = i === n - 1;
    return {
      id: i,
      text: s,
      estSec: estimateSeconds(s),
      pose: isHook ? 'point' : POSES[i % POSES.length],
      effect: isHook ? 'flash' : isPivot ? 'spark' : EFFECTS[i % EFFECTS.length],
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
