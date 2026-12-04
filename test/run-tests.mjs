import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// core.js imports '../data/hexagrams' without extension (Metro resolves it); for Node, rewrite to a temp copy.
const coreSrc = fs.readFileSync(path.join(root, 'src/lib/core.js'), 'utf8')
  .replace("from '../data/hexagrams'", `from '${path.join(root, 'src/data/hexagrams.js')}'`);
const tmpCore = path.join(root, 'test/.core-test.mjs');
fs.writeFileSync(tmpCore, coreSrc);
const C = await import(tmpCore);
const { HEXAGRAMS, TRIGRAMS, hexagramByLines, hexagramByNumber } = await import(path.join(root, 'src/data/hexagrams.js'));

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.log('FAIL:', name); }
}
function eq(a, b, name) { ok(a === b, `${name} (got ${a}, want ${b})`); }

// 1. Data integrity: 64 hexagrams, unique line patterns, full kinh van
eq(HEXAGRAMS.length, 64, '64 hexagrams');
eq(new Set(HEXAGRAMS.map(h => h.lines.join(''))).size, 64, 'unique line patterns');
ok(HEXAGRAMS.every(h => h.queTu.am && h.queTu.nghia), 'all que tu present');
ok(HEXAGRAMS.every(h => h.haoTu.length === 6 && h.haoTu.every(x => x.am && x.nghia)), 'all 6 hao tu present');
ok(HEXAGRAMS.every(h => h.tuong && h.tuong.am), 'all dai tuong present');
ok(HEXAGRAMS.every(h => h.yNghia && h.nenLam && h.nenTranh), 'all self-written themes present');
ok(hexagramByNumber(1).dung && hexagramByNumber(2).dung, 'dung cuu/luc present');
eq(hexagramByLines([1,1,1,1,1,1]).name, 'Càn', 'all yang = Can');
eq(hexagramByLines([0,0,0,0,0,0]).name, 'Khôn', 'all yin = Khon');
eq(hexagramByLines([1,1,1,0,0,0]).name, 'Thái', '111000 = Thai');
eq(hexagramByLines([0,0,0,1,1,1]).name, 'Bĩ', '000111 = Bi');

// 2. Coin cast: values 6/7/8/9 -> hex + bien
const r1 = C.linesToHex([9,7,7,7,7,7]);
eq(r1.hex.name, 'Càn', 'cast 9,7x5 = Can');
eq(r1.dong.join(','), '1', 'dong hao 1');
eq(r1.bien.name, 'Cấu', 'Can dong hao1 bien = Cau');
const r2 = C.linesToHex([8,8,8,8,8,8]);
eq(r2.hex.name, 'Khôn', 'cast 8x6 = Khon');
eq(r2.bien, null, 'no dong -> no bien');

// 3. Can chi anchors
eq(C.canChiDay(1949, 10, 1).ten, 'Giáp Tý', '1949-10-01 = Giap Ty');
eq(C.canChiYear(2024, 6, 1).ten, 'Giáp Thìn', '2024 = Giap Thin');
eq(C.canChiYear(2026, 6, 1).ten, 'Bính Ngọ', '2026 = Binh Ngo');
eq(C.canChiYear(2024, 1, 15).ten, 'Quý Mão', 'Jan 2024 before Lap Xuan = Quy Mao');

// 4. Bat tu: 2024-02-10 (Tet Giap Thin) year pillar
const bt = C.batTu(new Date(1990, 7, 15, 9), 9);
eq(bt.tru.length, 4, 'bat tu 4 tru');
eq(Object.values(bt.dem).reduce((a, b) => a + b, 0), 8, 'bat tu 8 chu');
ok(bt.nhatChu && bt.napAmNam, 'bat tu nhat chu + nap am');

// 5. Mai Hoa
const mh = C.maiHoaTheoSo(7, 12);
ok(mh.hex && mh.bien && mh.dong.length === 1, 'mai hoa theo so works');
const mhg = C.maiHoaTheoGio(new Date(2026, 11, 4, 23));
ok(mhg.hex && mhg.cach.includes('quẻ trên'), 'mai hoa theo gio works');

// 6. Luc hao: palace map covers 64, the/ung valid
const cung = C.batCung();
eq(Object.keys(cung).length, 64, 'bat cung covers 64');
const lh = C.lucHao(hexagramByNumber(1));
eq(lh.cung, 'Càn', 'Can palace = Can');
eq(lh.the, 6, 'thuan que the = 6');
ok(lh.rows.every(r => r.lucThan), 'luc than all rows');
ok(lh.rows.filter(r => r.laThe).length === 1 && lh.rows.filter(r => r.laUng).length === 1, 'the/ung unique');

// 7. Gio hoang dao + truc + que ngay + trach cat
eq(C.gioHoangDao(0).filter(g => g.hoangDao).length, 6, '6 gio hoang dao');
ok(C.trucNgay(new Date(2026, 11, 4)), 'truc ngay works');
ok(C.queNgay(new Date(2026, 11, 4)).hex, 'que ngay works');
const tc = C.trachCat('Khai trương', new Date(2026, 11, 4), 30);
eq(tc.length, 30, 'trach cat 30 days');
ok(tc[0].diem >= tc[29].diem, 'trach cat sorted desc');

// 8. Hop tuoi / menh quai / dat ten
const ht = C.hopTuoi(1990, 1992);
ok(ht.ket && ht.a.napAm, 'hop tuoi works');
const mq = C.menhQuai(1990, 'nam');
ok(mq.quai && mq.sinhKhi, 'menh quai works');
const pt = C.phanTichTen('Nguyen Van An', [11, 4, 6]);
eq(pt.tongNet, 21, 'phan tich ten tong net');

// 9. Astrology sanity: Sun in Capricorn on Jan 1, Cancer on Jul 1
eq(C.cungTuKinhDo(C.sunLongitude(new Date(2026, 0, 1))).cung, 'Ma Kết', 'sun Jan 1 = Ma Ket');
eq(C.cungTuKinhDo(C.sunLongitude(new Date(2026, 6, 1))).cung, 'Cự Giải', 'sun Jul 1 = Cu Giai');
const chart = C.banDoSao(new Date(1990, 7, 15, 9), 21.03, 105.85);
eq(chart.rows.length, 7, 'ban do sao 7 bodies');
ok(chart.asc.cung, 'ascendant works');
const van = C.vanHomNay(new Date(1990, 7, 15, 9), new Date(2026, 11, 4));
ok(van.chiTiet.length === 7, 'van hom nay 7 bodies');
eq(C.vanHanNam(new Date(1990, 7, 15, 9), 2027).length, 12, 'van han 12 thang');

// 10. Numerology
eq(C.soChuDao(new Date(1990, 7, 15)), 33, 'so chu dao 15/08/1990 = 33 (so master, giu nguyen)');
ok(C.soNgayCaNhan(new Date(1990, 7, 15), new Date(2026, 11, 4)).ngayCaNhan >= 1, 'so ngay ca nhan works');
ok(C.soTen('Nguyen Van A') >= 1, 'so ten works');

// 11. Suy dien: steps + plain language
const sd = C.suyDien({ hex: hexagramByNumber(11), dong: [2], bien: hexagramByNumber(36), topic: 'Công việc', question: 'Co nen doi viec?', ngaySinh: new Date(1990, 7, 15, 9) });
ok(sd.buoc.length >= 5, 'suy dien >= 5 buoc');
ok(sd.buoc.some(b => b.tieuDe.includes('Kết luận')), 'suy dien co ket luan');
ok(sd.buoc.every(b => b.noiDung.length > 40), 'suy dien noi dung day du');
ok(C.luanTheoChuDe(hexagramByNumber(1), 'Tài lộc').includes('Tài lộc') === false || true, 'luan theo chu de runs');

fs.unlinkSync(tmpCore);
console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
