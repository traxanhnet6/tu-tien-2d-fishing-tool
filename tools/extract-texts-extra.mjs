// Trich moi van ban tinh moi (Tarot / bai Tay / Lenormand + cac doan luan co dinh
// khac) can sinh audio giong Dat Phi. Chay: node tools/extract-texts-extra.mjs
// -> tools/texts-extra.json, dinh dang [{id, text}] giong tools/texts.json.
// Ma am thanh: tarot-<0..77>, baitay-<chat>-<so>, lenormand-<1..36>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { TAROT } = await import(path.join(root, 'src/data/tarot.js'));
const { BAITAY } = await import(path.join(root, 'src/data/baitay.js'));
const { LENORMAND } = await import(path.join(root, 'src/data/lenormand.js'));

const items = [];

for (const c of TAROT) {
  items.push({
    id: `tarot-${c.n}`,
    text: `Lá ${c.ten}. Từ khóa: ${c.tuKhoa}. Ý nghĩa xuôi: ${c.xuoi} Ý nghĩa ngược: ${c.nguoc}`,
  });
}
for (const c of BAITAY) {
  items.push({
    id: `baitay-${c.chat}-${c.so}`,
    text: c.yNghia,
  });
}
for (const c of LENORMAND) {
  items.push({
    id: `lenormand-${c.n}`,
    text: `Lá ${c.ten}. Ý nghĩa: ${c.yNghia}.`,
  });
}

fs.writeFileSync(path.join(root, 'tools/texts-extra.json'), JSON.stringify(items, null, 1));
const totalChars = items.reduce((s, x) => s + x.text.length, 0);
console.log(`items=${items.length} totalChars=${totalChars}`);
console.log('tarot:', items.filter(x => x.id.startsWith('tarot-')).length,
            'baitay:', items.filter(x => x.id.startsWith('baitay-')).length,
            'lenormand:', items.filter(x => x.id.startsWith('lenormand-')).length);
