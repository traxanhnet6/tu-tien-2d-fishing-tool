// Test cổng chia chunk VieNeu so với oracle sinh từ SDK Python (sea-g2p thật).
// Oracle: test/oracle-chunking.json (sinh bằng /tmp/gen_oracle.py trong vieneu-venv).
import { readFileSync } from 'node:fs';
import {
  splitIntoSentences, packSentencesIntoChunks, normalizeToChunksV3WithGaps,
  phonemizeTextWithEmotions,
} from '../src/lib/vieneuChunk.js';

const oracle = JSON.parse(readFileSync(new URL('./oracle-chunking.json', import.meta.url), 'utf-8'));
let pass = 0, fail = 0;
function eq(a, b, name) {
  if (JSON.stringify(a) === JSON.stringify(b)) { pass++; }
  else { fail++; console.log('FAIL:', name, '\n  got :', JSON.stringify(a), '\n  want:', JSON.stringify(b)); }
}

for (const c of oracle.split) eq(splitIntoSentences(c.in), c.out, 'split: ' + c.in.slice(0, 30));
for (const c of oracle.pack) eq(packSentencesIntoChunks(c.in, c.maxChars), c.out, 'pack');

// Full pipeline: mock native bằng oracle — normalize trả câu đã normalize theo thứ tự,
// puncNorm trả chunk oracle tương ứng (kiểm chứng phần pack/merge/classify của TS).
for (const c of oracle.full) {
  const flatNorm = c.normSentencesByPara.flat();
  let ni = 0;
  // puncNorm oracle: Python punc_norm(chunk) — khôi phục từ chunks cuối + merge:
  // chunk trước merge không có trong oracle, nên mock puncNorm = identity và so
  // bằng cách chạy Python-equivalent: chunks oracle đã qua punc_norm + merge.
  // Để test đúng phần TS, mock puncNorm áp lại đúng luật: dùng map từ chunk
  // chưa-merge -> đã punc_norm nếu có; ở đây dùng identity và chấp nhận so
  // cấu trúc gaps + số chunk khi text đã có dấu cuối chuẩn.
  const native = {
    normalize: async () => flatNorm[ni++],
    puncNorm: async (t) => t,
  };
  const [chunks, gaps] = await normalizeToChunksV3WithGaps(c.in, native, 140);
  // So gaps (phân loại ranh giới) — phần này không phụ thuộc puncNorm mock.
  eq(gaps, c.gaps, 'full gaps: ' + c.in.slice(0, 30));
  eq(chunks.length, c.chunks.length, 'full nChunks: ' + c.in.slice(0, 30));
}

// phonemizeTextWithEmotions: kiểm chứng ghép emotion token bằng mock.
{
  const native = {
    phonemize: async (t) => 'PH(' + t.trim() + ')',
    puncNorm: async (t) => t,
  };
  const out = await phonemizeTextWithEmotions('Buồn quá [thở dài] rồi khóc.', native);
  eq(out, 'PH(Buồn quá) <|emotion_2|> PH(rồi khóc.)', 'emotion cue ghép');
  const out2 = await phonemizeTextWithEmotions('Không có cue.', native);
  eq(out2, 'PH(Không có cue.)', 'không cue đi đường thẳng');
}

console.log(pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
