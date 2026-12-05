// Trich moi van ban tinh cua chuc nang Xem chi tay + Xem tuong can sinh audio
// giong Dat Phi. Chay: node tools/extract-texts-extra2.mjs -> tools/texts-extra2.json
// Dinh dang [{id, text}] giong tools/texts.json va tools/texts-extra.json.
// Ma am thanh: chitay-<ma dac diem> (gioi thieu/cach nhan biet),
// chitay-<ma>-<ma lua chon> (luan tung lua chon), tuong-... tuong tu.
// Doan tong hop la van ban dong (theo lua chon cua nguoi dung) nen khong trich.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { CHI_TAY, chitayAudioId } = await import(path.join(root, 'src/data/chitay.js'));
const { NHAN_TUONG, tuongAudioId } = await import(path.join(root, 'src/data/nhantuong.js'));

const items = [];

for (const d of CHI_TAY) {
  items.push({
    id: chitayAudioId(d.ma),
    text: `${d.ten}. Cách nhận biết: ${d.viTri}`,
  });
  for (const o of d.luaChon) {
    items.push({
      id: chitayAudioId(d.ma, o.ma),
      text: `${d.ten} — ${o.ten}. ${o.luan}`,
    });
  }
}
for (const d of NHAN_TUONG) {
  items.push({
    id: tuongAudioId(d.ma),
    text: `${d.ten}. Cách nhận biết: ${d.viTri}`,
  });
  for (const o of d.luaChon) {
    items.push({
      id: tuongAudioId(d.ma, o.ma),
      text: `${d.ten} — ${o.ten}. ${o.luan}`,
    });
  }
}

fs.writeFileSync(path.join(root, 'tools/texts-extra2.json'), JSON.stringify(items, null, 1));
const totalChars = items.reduce((s, x) => s + x.text.length, 0);
console.log(`items=${items.length} totalChars=${totalChars}`);
console.log('chitay:', items.filter(x => x.id.startsWith('chitay-')).length,
            'tuong:', items.filter(x => x.id.startsWith('tuong-')).length);
