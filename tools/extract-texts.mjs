// Trích mọi văn bản cố định cần sinh audio giọng Đạt Phi đóng gói trong app.
// Chạy: node tools/extract-texts.mjs  -> tools/texts.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// core.js imports '../data/hexagrams' without extension (Metro resolves it); for Node, rewrite to a temp copy.
const coreSrc = fs.readFileSync(path.join(root, 'src/lib/core.js'), 'utf8')
  .replace("from '../data/hexagrams'", `from '${path.join(root, 'src/data/hexagrams.js')}'`);
const tmpCore = path.join(root, 'tools/.core-extract.mjs');
fs.writeFileSync(tmpCore, coreSrc);
const { luanTheoChuDe } = await import(tmpCore);
const { HEXAGRAMS } = await import(path.join(root, 'src/data/hexagrams.js'));
const { LESSONS } = await import(path.join(root, 'src/data/lessons.js'));

const CHU_DE = ['Tổng quan','Công việc','Tài lộc','Tình duyên','Sức khỏe','Học tập - thi cử','Đi xa - xuất hành','Kiện tụng - tranh chấp'];
const items = [];

// 64 đoạn giới thiệu quẻ — đúng văn bản nút nghe ở HexDetail (App.js dòng 178)
for (const h of HEXAGRAMS) {
  items.push({
    id: `que-${String(h.n).padStart(2,'0')}`,
    text: `Quẻ ${h.name}. Ý nghĩa dễ hiểu: ${h.yNghia}. Nên làm: ${h.nenLam}. Nên tránh: ${h.nenTranh}. Luận tổng quan: ${luanTheoChuDe(h, 'Tổng quan')}`,
  });
}
// 9 bài học — tiêu đề + giới thiệu + các mục giảng
for (const [i, l] of LESSONS.entries()) {
  items.push({
    id: `bai-${i+1}`,
    text: `${l.tieuDe}. ${l.gioiThieu} ` + l.muc.map(m => `${m.tieuDe}. ${m.noiDung}`).join(' '),
  });
}
// Lời luận theo chủ đề: 64 quẻ × 8 chủ đề
for (const h of HEXAGRAMS) {
  CHU_DE.forEach((cd, ci) => {
    items.push({ id: `chude-${String(h.n).padStart(2,'0')}-${ci}`, text: luanTheoChuDe(h, cd) });
  });
}
fs.writeFileSync(path.join(root, 'tools/texts.json'), JSON.stringify(items, null, 1));
const totalChars = items.reduce((s, x) => s + x.text.length, 0);
console.log(`items=${items.length} totalChars=${totalChars}`);
console.log('que:', items.filter(x=>x.id.startsWith('que-')).length,
            'bai:', items.filter(x=>x.id.startsWith('bai-')).length,
            'chude:', items.filter(x=>x.id.startsWith('chude-')).length);
