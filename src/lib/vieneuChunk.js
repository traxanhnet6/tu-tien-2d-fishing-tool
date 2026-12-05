// Chia chunk văn bản cho VieNeu v3 Nano — cổng (port) trung thực từ
// vieneu_utils/core_utils.py + phonemize_text.py của SDK vieneu (Python).
// Phần normalize/phonemize/punc_norm gọi xuống native sea-g2p (Rust C ABI) qua
// module vieneu-tts, nên hàm ở đây nhận các hàm native đó làm tham số.
//
// Thứ tự pipeline (giống hệt Python): tách câu trên text THÔ -> normalize từng
// câu -> đóng gói chunk theo độ dài ĐÃ normalize -> punc_norm chốt dấu cuối
// mỗi chunk -> phân loại ranh giới -> gộp chunk quá ngắn vào chunk kề.

const RE_NEWLINE = /[\r\n]+/;
const RE_TOKEN_KEEP_EN = /<en>.*?<\/en>|\S+/gi;
const RE_MINOR_PUNCT = /(?<=[,;:\-–—])\s+/;

const OPEN_TO_CLOSE = {
  '(': ')', '[': ']', '{': '}',
  '“': '”', '‘': '’', '«': '»', '‹': '›', '「': '」', '『': '』',
};
const OPENERS = new Set(Object.keys(OPEN_TO_CLOSE));
const CLOSERS = new Set(Object.values(OPEN_TO_CLOSE));
const SYMMETRIC_QUOTE = '"';
const SENT_END_CHARS = new Set(['.', '!', '?', '…']);
const TRAILING_CLOSE = new Set([...CLOSERS, '"', "'", '’', '”']);

export function tokenizeKeepEn(s) {
  return String(s).match(RE_TOKEN_KEEP_EN) || [];
}

function scanSentences(text, quoteAware = true) {
  const sentences = [];
  const n = text.length;
  let start = 0;
  let i = 0;
  let depth = 0;
  let inQuote = false;
  while (i < n) {
    const ch = text[i];
    if (quoteAware && ch === SYMMETRIC_QUOTE) {
      inQuote = !inQuote;
    } else if (quoteAware && OPENERS.has(ch)) {
      depth += 1;
    } else if (quoteAware && CLOSERS.has(ch)) {
      if (depth) depth -= 1;
    } else if (SENT_END_CHARS.has(ch) && depth === 0 && !inQuote) {
      let j = i + 1;
      while (j < n && SENT_END_CHARS.has(text[j])) j += 1;
      while (j < n && TRAILING_CLOSE.has(text[j])) j += 1;
      if (j >= n || /\s/.test(text[j])) {
        sentences.push(text.slice(start, j));
        start = i = j;
        continue;
      }
      i = j;
      continue;
    }
    i += 1;
  }
  if (start < n) sentences.push(text.slice(start));
  return [sentences.map((s) => s.trim()).filter(Boolean), depth === 0 && !inQuote];
}

export function splitIntoSentences(text) {
  if (!text) return [];
  const [sentences, balanced] = scanSentences(text, true);
  if (!balanced) return scanSentences(text, false)[0];
  return sentences;
}

// ─── Cắt mảnh dài: ưu tiên từ nối ──────────────────────────────────────────
const CONN_WORDS = new Set('và nhưng hoặc song rồi nên vì nếu khi để do bởi'.split(' '));
const CONN_PAIRS = new Set([
  'sau|khi', 'trước|khi', 'trong|khi', 'mỗi|khi', 'đến|khi', 'tới|khi',
  'cho|nên', 'cho|đến', 'bởi|vì', 'nếu|như', 'tuy|nhiên', 'thế|nhưng',
  'vì|vậy', 'vì|thế', 'do|đó', 'sau|đó',
]);
const CONN_STRIP = new Set([...'"\'“”‘’()[]«»…']);

function connKey(token) {
  let s = String(token);
  let a = 0;
  let b = s.length;
  while (a < b && CONN_STRIP.has(s[a])) a += 1;
  while (b > a && CONN_STRIP.has(s[b - 1])) b -= 1;
  return s.slice(a, b).toLowerCase();
}

const CHUNK_TAIL_SLACK = 15;
function tailSlack(maxChars) {
  return Math.min(CHUNK_TAIL_SLACK, Math.floor(maxChars / 8));
}

function fits(curLen, addLen, maxChars) {
  const total = curLen ? curLen + 1 + addLen : addLen;
  const slack = tailSlack(maxChars);
  return total <= maxChars || (addLen <= slack && total <= maxChars + slack);
}

const NUMBER_WORDS = new Set(
  ('không một mốt hai ba bốn tư năm lăm sáu bảy tám chín mười mươi trăm nghìn ngàn ' +
    'triệu tỷ tỉ linh lẻ phẩy chấm').split(' ')
);
function isNumberWord(token) {
  const key = connKey(token);
  return NUMBER_WORDS.has(key) || /^\d+$/.test(key);
}

function spanLen(words, start, end) {
  if (end <= start) return 0;
  let sum = 0;
  for (let k = start; k < end; k += 1) sum += words[k].length;
  return sum + (end - start - 1);
}

function balancedCut(words, start, target, maxChars, minLeft) {
  let bestNat = null;
  let bestPlain = null;
  let endCap = start + 1;
  for (let j = start + 1; j < words.length; j += 1) {
    const left = spanLen(words, start, j);
    if (left > maxChars) break;
    endCap = j;
    const key = connKey(words[j]);
    const prev = connKey(words[j - 1]);
    const nxt = j + 1 < words.length ? connKey(words[j + 1]) : '';
    const d = Math.abs(left - target);
    const insidePair = CONN_PAIRS.has(prev + '|' + key);
    const natural = (CONN_WORDS.has(key) || CONN_PAIRS.has(key + '|' + nxt)) && !CONN_WORDS.has(prev);
    if (natural && !insidePair && left >= minLeft && (bestNat === null || d < bestNat[0])) {
      bestNat = [d, j];
    }
    const plainOk = !insidePair && !(isNumberWord(words[j - 1]) && isNumberWord(words[j]));
    if (plainOk && (bestPlain === null || d < bestPlain[0])) {
      bestPlain = [d, j];
    }
  }
  if (bestNat !== null) return bestNat[1];
  if (bestPlain !== null) return bestPlain[1];
  let end = endCap;
  while (end > start + 1 && CONN_PAIRS.has(connKey(words[end - 1]) + '|' + connKey(words[end]))) {
    end -= 1;
  }
  return end;
}

function splitLongPart(part, maxChars) {
  const words = tokenizeKeepEn(part);
  const minLeft = Math.floor(maxChars / 3);
  const pieces = [];
  let start = 0;
  while (start < words.length) {
    const rest = spanLen(words, start, words.length);
    if (rest <= maxChars) {
      pieces.push(words.slice(start).join(' '));
      break;
    }
    let full = start + 1;
    while (full < words.length && spanLen(words, start, full + 1) <= maxChars) full += 1;
    if (fits(spanLen(words, start, full), spanLen(words, full, words.length), maxChars)) {
      pieces.push(words.slice(start).join(' '));
      break;
    }
    const nPieces = Math.ceil(rest / maxChars);
    const end = balancedCut(words, start, rest / nPieces, maxChars, minLeft);
    pieces.push(words.slice(start, end).join(' '));
    start = end;
  }
  return pieces;
}

export function packSentencesIntoChunks(sentences, maxChars = 256) {
  const finalChunks = [];
  let buffer = '';
  for (let sentence of sentences) {
    sentence = String(sentence).trim();
    if (!sentence) continue;
    if (sentence.length > maxChars) {
      if (buffer) { finalChunks.push(buffer); buffer = ''; }
      const subParts = sentence.split(RE_MINOR_PUNCT);
      for (let part of subParts) {
        part = part.trim();
        if (!part) continue;
        if (fits(buffer.length, part.length, maxChars)) {
          buffer = buffer ? buffer + ' ' + part : part;
        } else {
          if (buffer) finalChunks.push(buffer);
          buffer = part;
          if (buffer.length > maxChars) {
            const pieces = splitLongPart(buffer, maxChars);
            finalChunks.push(...pieces.slice(0, -1));
            buffer = pieces.length ? pieces[pieces.length - 1] : '';
          }
        }
      }
    } else if (buffer && !fits(buffer.length, sentence.length, maxChars)) {
      finalChunks.push(buffer);
      buffer = sentence;
    } else {
      buffer = buffer ? buffer + ' ' + sentence : sentence;
    }
  }
  if (buffer) finalChunks.push(buffer);
  return finalChunks.map((c) => c.trim()).filter(Boolean);
}

export function classifyGap(chunk) {
  const c = String(chunk).replace(/\s+$/, '');
  return c && '.!?'.includes(c[c.length - 1]) ? 'sentence' : 'minor';
}

export const GAP_SILENCE = { para: 0.70, sentence: 0.50, minor: 0.30 };

// ─── Emotion cue ────────────────────────────────────────────────────────────
const EMOTION_TAG_TO_K = {
  'chuckle': 1, 'cười': 1, 'cuoi': 1,
  'sigh': 2, 'thở dài': 2, 'tho dai': 2,
  'clear throat': 3, 'hắng giọng': 3, 'hang giong': 3,
};
const EMOTION_SPLIT_RE = /(\[[^\]]+\]|<\|emotion_\d+\|>)/;
const ATTACHING_PUNCT = new Set([...'.,!?;:…)]}\'"’”']);
const EMOTION_TOKEN_RE = /<\|emotion_\d+\|>/g;

function emotionTagToken(tag) {
  const t = String(tag).trim();
  if (t.startsWith('<|')) return t;
  const inner = t.slice(1, -1).trim().toLowerCase();
  const k = EMOTION_TAG_TO_K[inner];
  return k !== undefined ? `<|emotion_${k}|>` : null;
}

function effectiveLen(chunk) {
  return String(chunk).replace(EMOTION_TOKEN_RE, '').trim().length;
}

function mergeShortChunks(chunks, gaps, minChars) {
  chunks = [...chunks];
  gaps = [...gaps];
  while (chunks.length > 1) {
    const shortIdx = chunks.map((c, i) => [effectiveLen(c), i]).filter(([l]) => l < minChars);
    if (!shortIdx.length) break;
    const i = shortIdx.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
    const sides = [];
    if (i < chunks.length - 1) sides.push([[gaps[i] !== 'para', -chunks[i + 1].length], 'R']);
    if (i > 0) sides.push([[gaps[i - 1] !== 'para', -chunks[i - 1].length], 'L']);
    // Python: max(sides, key=t[0]) — hoà thì phần tử đầu ("R") thắng.
    const best = sides.reduce((a, b) => {
      const ka = a[0]; const kb = b[0];
      if (kb[0] !== ka[0]) return kb[0] ? b : a;
      return kb[1] > ka[1] ? b : a;
    });
    if (best[1] === 'R') {
      chunks[i] = chunks[i] + ' ' + chunks.splice(i + 1, 1)[0];
      gaps.splice(i, 1);
    } else {
      chunks[i - 1] = chunks[i - 1] + ' ' + chunks.splice(i, 1)[0];
      gaps.splice(i - 1, 1);
    }
  }
  return [chunks, gaps];
}

// normalize 1 câu giữ emotion cue (port _normalize_sentence_keep_cues).
// normalizeFn(text, puncNorm) -> Promise<string> (native sea-g2p).
async function normalizeSentenceKeepCues(sentence, normalizeFn) {
  if (!sentence.includes('[') && !sentence.includes('<|emotion_')) {
    return normalizeFn(sentence, false);
  }
  const parts = [];
  const segs = sentence.split(EMOTION_SPLIT_RE);
  for (let idx = 0; idx < segs.length; idx += 1) {
    const part = segs[idx];
    if (idx % 2 === 1) {
      const tok = emotionTagToken(part);
      parts.push(tok !== null ? tok : part);
    } else if (part.trim()) {
      parts.push(await normalizeFn(part, false));
    }
  }
  return parts.filter(Boolean).join(' ');
}

// Text thô -> list ĐOẠN, mỗi đoạn là list CÂU đã normalize (port
// _normalized_sentences_by_para với keep_cues).
async function normalizedSentencesByPara(text, normalizeFn, keepCues) {
  const paragraphs = text.split(RE_NEWLINE).filter((p) => p.trim());
  if (!paragraphs.length) return [];
  const out = [];
  for (const para of paragraphs) {
    const sentences = splitIntoSentences(para);
    if (!sentences.length) continue;
    if (keepCues) {
      const norm = [];
      for (const s of sentences) norm.push(await normalizeSentenceKeepCues(s, normalizeFn));
      out.push(norm);
    } else {
      const norm = [];
      for (const s of sentences) norm.push(await normalizeFn(s, false));
      out.push(norm);
    }
  }
  return out;
}

// Port normalize_to_chunks_v3_with_gaps.
// native: { normalize(text, puncNorm), puncNorm(text) } — đều async.
export async function normalizeToChunksV3WithGaps(text, native, maxChars = 140, minChunkChars = 20) {
  if (!text) return [[], []];
  const keepCues = text.includes('[') || text.includes('<|emotion_');
  let chunks = [];
  let gaps = [];
  const byPara = await normalizedSentencesByPara(text, native.normalize, keepCues);
  for (const sentences of byPara) {
    const paraChunks = packSentencesIntoChunks(sentences, maxChars);
    if (!paraChunks.length) continue;
    if (chunks.length) gaps.push('para');
    paraChunks.forEach((ch, j) => {
      if (j > 0) gaps.push('sentence');
      chunks.push(ch);
    });
  }
  const pn = [];
  for (const c of chunks) pn.push(await native.puncNorm(c));
  chunks = pn;
  gaps = gaps.map((g, i) => (g === 'para' ? g : classifyGap(chunks[i])));
  return mergeShortChunks(chunks, gaps, minChunkChars);
}

// Port phonemize_text_with_emotions.
// native: { phonemize(text, puncNorm), puncNorm(text) } — phonemize = normalize+G2P.
export async function phonemizeTextWithEmotions(text, native) {
  if (!text.includes('[') && !text.includes('<|emotion_')) {
    return native.phonemize(text, true);
  }
  let out = '';
  const segs = text.split(EMOTION_SPLIT_RE);
  for (let idx = 0; idx < segs.length; idx += 1) {
    const part = segs[idx];
    const token = idx % 2 === 1 ? emotionTagToken(part) : null;
    if (token !== null) {
      out = out ? out + ' ' + token : token;
      continue;
    }
    const ph = part && part.trim() ? await native.phonemize(part, false) : '';
    if (!ph) continue;
    if (!out) out = ph;
    else if (ATTACHING_PUNCT.has(ph[0])) out += ph;
    else out += ' ' + ph;
  }
  return native.puncNorm(out);
}
