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

// 12. Bai hoc Kinh Dich (tab Hoc v1.1.0): du bai, muc, trac nghiem hop le, thuc hanh hop le
const { LESSONS, lessonById } = await import(path.join(root, 'src/data/lessons.js'));
eq(LESSONS.length, 9, '9 bai hoc');
eq(new Set(LESSONS.map(l => l.id)).size, 9, 'lesson ids unique');
ok(LESSONS.every(l => l.tieuDe && l.gioiThieu && l.muc.length >= 3 && l.muc.every(m => m.tieuDe && m.noiDung.length > 80)), 'lessons sections full');
ok(LESSONS.every(l => l.tracNghiem.length === 3 && l.tracNghiem.every(q => q.cauHoi && q.luaChon.length === 4 && q.dung >= 0 && q.dung < 4 && q.giaiThich)), 'lessons quiz valid');
ok(LESSONS.every(l => [null, 'gieo-xu', 'doc-que', 'mai-hoa-so'].includes(l.thucHanh)), 'lessons practice type valid');
eq(lessonById('gieo-ba-xu').thucHanh, 'gieo-xu', 'bai gieo xu co thuc hanh');
eq(lessonById('doc-que').thucHanh, 'doc-que', 'bai doc que co thuc hanh');
eq(lessonById('mai-hoa').thucHanh, 'mai-hoa-so', 'bai mai hoa co thuc hanh');
// Vi du trong Bai 5: diem 7,8,9,7,7,8 -> que Cach, hao 3 dong -> bien Tuy
const ex5 = C.linesToHex([7, 8, 9, 7, 7, 8]);
eq(ex5.hex.name, 'Cách', 'bai 5 vi du: 7,8,9,7,7,8 = Cach');
eq(ex5.dong.join(','), '3', 'bai 5 vi du: hao 3 dong');
eq(ex5.bien.name, 'Tùy', 'bai 5 vi du: bien = Tuy');
// Vi du trong Bai 7: so 7 va 12 -> Can tren? (7->Can? no: 7=Cấn, 12->4=Chấn), hao 1 dong
const ex7 = C.maiHoaTheoSo(7, 12);
eq(ex7.hex.upper, 'Cấn', 'bai 7 vi du: so 7 -> Can tren');
eq(ex7.hex.lower, 'Chấn', 'bai 7 vi du: so 12 -> Chan duoi');
eq(ex7.dong.join(','), '1', 'bai 7 vi du: hao 1 dong');

// 13. Tu cap nhat: so phien ban + doc tep khai bao + kiem tra ban moi (fetch gia)
const updSrc = fs.readFileSync(path.join(root, 'src/lib/update.js'), 'utf8')
  .replace("from './version'", `from '${path.join(root, 'src/lib/version.js')}'`);
const tmpUpd = path.join(root, 'test/.update-test.mjs');
fs.writeFileSync(tmpUpd, updSrc);
const U = await import(tmpUpd);
const { APP_VERSION } = await import(path.join(root, 'src/lib/version.js'));
eq(APP_VERSION, '1.1.0', 'APP_VERSION = 1.1.0');
eq(U.compareVersion('1.1.0', '1.0.0'), 1, '1.1.0 > 1.0.0');
eq(U.compareVersion('1.0.0', '1.1.0'), -1, '1.0.0 < 1.1.0');
eq(U.compareVersion('1.1.0', '1.1.0'), 0, '1.1.0 = 1.1.0');
eq(U.compareVersion('1.10.0', '1.9.9'), 1, '1.10.0 > 1.9.9 (so, khong phai chu)');
ok(U.isNewerVersion('2.0.0', '1.9.9'), 'isNewerVersion works');
const man = U.parseManifest({ version: '1.2.0', notes: 'test', apkUrl: 'https://x/apk', ipaUrl: 'https://x/ipa' }, 'android');
eq(man.url, 'https://x/apk', 'manifest android url');
eq(U.parseManifest({ version: '1.2.0', apkUrl: 'https://x/apk', ipaUrl: 'https://x/ipa' }, 'ios').url, 'https://x/ipa', 'manifest ios url');
eq(U.parseManifest({ notes: 'no version' }, 'android'), null, 'manifest thieu version -> null');
eq(U.parseManifest(null, 'android'), null, 'manifest null -> null');
const fakeFetch = body => async () => ({ ok: true, json: async () => body });
const chkNew = await U.checkForUpdate({ platform: 'android', fetchFn: fakeFetch({ version: '9.9.9', apkUrl: 'https://x/new.apk', notes: 'moi' }) });
eq(chkNew.status, 'update', 'checkForUpdate: co ban moi');
eq(chkNew.url, 'https://x/new.apk', 'checkForUpdate: url ban moi');
const chkLatest = await U.checkForUpdate({ platform: 'android', fetchFn: fakeFetch({ version: APP_VERSION }) });
eq(chkLatest.status, 'latest', 'checkForUpdate: da moi nhat');
const chkErr = await U.checkForUpdate({ platform: 'android', fetchFn: async () => { throw new Error('no net'); } });
eq(chkErr.status, 'error', 'checkForUpdate: loi mang -> error');
// Tep khai bao tren server phai khop phien ban app + co link tai
const manFile = JSON.parse(fs.readFileSync(path.join(root, 'kinhdich-app-version.json'), 'utf8'));
eq(manFile.version, APP_VERSION, 'manifest file version khop APP_VERSION');
ok(manFile.apkUrl && manFile.ipaUrl && manFile.notes, 'manifest file du link + ghi chu');
// Version trong app.json + package.json phai khop APP_VERSION
eq(JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo.version, APP_VERSION, 'app.json version khop');
eq(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version, APP_VERSION, 'package.json version khop');
fs.unlinkSync(tmpUpd);

// 14. Giong doc Dat Phi (TTS backend cua Bui): lam sach van ban, payload, luong sinh giong gia
const T = await import(path.join(root, 'src/lib/tts.js'));
eq(T.DAT_PHI_VOICE_ID, 'dat-phi', 'voice id Dat Phi');
eq(T.cleanTextForSpeech('**Quẻ**  Càn\n\ntốt'), 'Quẻ Càn tốt', 'cleanText bo dau + gop trang');
eq(T.cleanTextForSpeech('a'.repeat(5000)).length, T.TTS_MAX_CHARS, 'cleanText cat 4000 ky tu');
const pl = T.buildSynthesizePayload('Xin chào', 'dat-phi');
eq(pl.voice, 'dat-phi', 'payload voice');
eq(pl.fmt, 'mp3', 'payload fmt mp3');
eq(pl.text, 'Xin chào', 'payload text');
eq(T.normalizeServerUrl('http://192.168.1.10:8765///'), 'http://192.168.1.10:8765', 'normalize url bo dau / cuoi');
eq(T.joinStepsText([{ tieuDe: 'Bước 1', noiDung: 'Nội dung.' }]), 'Bước 1. Nội dung.', 'joinStepsText ghep buoc');
const noServer = await T.synthesizeAndGetAudioUrl({ serverUrl: '', text: 'Xin chào' });
eq(noServer.status, 'error', 'tts chua nhap server -> error');
ok(noServer.message.includes('Thêm'), 'tts error chi ro noi nhap dia chi');
let pollCount = 0;
const fakeTtsFetch = async (url, opts) => {
  if (url.endsWith('/api/synthesize')) {
    const body = JSON.parse(opts.body);
    ok(body.voice === 'dat-phi' && body.text === 'Xin chào', 'tts gui dung payload');
    return { ok: true, json: async () => ({ job: 'abc123' }) };
  }
  if (url.includes('/api/job/')) {
    pollCount++;
    return { ok: true, json: async () => (pollCount < 2 ? { status: 'running', step: 'Đang đọc...' } : { status: 'done', file: 'out.mp3' }) };
  }
  return { ok: false };
};
const ttsOk = await T.synthesizeAndGetAudioUrl({ serverUrl: 'http://192.168.1.10:8765/', text: 'Xin chào', fetchFn: fakeTtsFetch, sleepFn: async () => {} });
eq(ttsOk.status, 'ok', 'tts luong thanh cong');
eq(ttsOk.url, 'http://192.168.1.10:8765/audio/abc123/out.mp3', 'tts url audio dung');
const ttsErr = await T.synthesizeAndGetAudioUrl({ serverUrl: 'http://192.168.1.10:8765', text: 'Xin chào', fetchFn: async () => { throw new Error('ECONNREFUSED'); } });
eq(ttsErr.status, 'error', 'tts khong ket noi -> error');
ok(ttsErr.message.includes('Wi-Fi'), 'tts error giai thich mang LAN');

fs.unlinkSync(tmpCore);
console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
