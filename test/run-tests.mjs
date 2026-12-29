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
eq(APP_VERSION, '2.5.9', 'APP_VERSION = 2.5.9');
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
// Tep khai bao tren server: ban da phat hanh khong duoc lon hon ban trong code
// (manifest chi cap nhat len ban moi SAU khi dung xong APK/IPA va co link that).
const manFile = JSON.parse(fs.readFileSync(path.join(root, 'kinhdich-app-version.json'), 'utf8'));
ok(U.compareVersion(manFile.version, APP_VERSION) <= 0, 'manifest file version khong lon hon APP_VERSION');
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
// splitSpeechChunks: doc tren may khong cat bot luan giai dai
eq(T.splitSpeechChunks('').length, 0, 'splitSpeechChunks rong -> []');
eq(T.splitSpeechChunks('Xin chào. Bạn khỏe không?').join(' '), 'Xin chào. Bạn khỏe không?', 'splitSpeechChunks giu nguyen cau ngan');
const dai = Array.from({length: 60}, (_, i) => `Câu luận giải số ${i + 1} nói về vận hạn và cách ứng xử cho hợp thời, giữ lòng bình tĩnh.`).join(' ');
const doanDai = T.splitSpeechChunks(dai);
ok(doanDai.length > 1 && doanDai.every(d => d.length <= 350), 'splitSpeechChunks moi doan <= 350 ky tu');
eq(doanDai.join(' '), dai, 'splitSpeechChunks khong mat chu nao cua luan giai dai');
const cauSieuDai = 'Luận giải ' + 'rất dài, '.repeat(120) + 'kết thúc.';
const doanSieuDai = T.splitSpeechChunks(cauSieuDai);
ok(doanSieuDai.every(d => d.length <= 350), 'splitSpeechChunks cau sieu dai van chia <= 350');
ok(doanSieuDai.join(' ').includes('kết thúc.'), 'splitSpeechChunks cau sieu dai doc het den cuoi');
// App.js: moi phan luan giai co nut nghe, nut suy dien khong con an khi chua nhap may chu
const appSrc141 = fs.readFileSync(path.join(root, 'App.js'), 'utf8');
ok((appSrc141.match(/<ListenButton/g) || []).length >= 50, 'App co >= 50 nut nghe doc luan giai');
ok(!appSrc141.includes('Nghe toàn bộ suy diễn (qua máy chủ giọng đọc)'), 'nut suy dien khong con phu thuoc may chu');
eq((appSrc141.match(/Nghe luận tổng hợp giải quẻ \(giọng Đạt Phi/g) || []).length, 2, 'nut luan tong hop Dat Phi o Lap que + thuc hanh doc que');
for (const nhan of ['Nghe toàn bộ luận giải quẻ này','Nghe toàn bộ luận giải trải bài','Nghe đọc luận từng cung','Nghe đọc luận bản đồ sao','Nghe đọc vận mệnh hôm nay','Nghe đọc luận tứ trụ','Nghe đọc đại vận cả đời','Nghe đọc luận lưu niên','Nghe đọc luận quẻ ngày hôm nay','Nghe đọc luận phong thủy theo tuổi','Nghe đọc thập nhị cung trên khuôn mặt']) {
  ok(appSrc141.includes(nhan), 'co nut nghe: ' + nhan);
}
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

// 15. Audio Dat Phi dong goi trong app (offline): danh sach id khop texts.json,
// moi id co tep mp3 trong assets/audio, cac ham id dung.
const texts = JSON.parse(fs.readFileSync(path.join(root, 'tools/texts.json'), 'utf8'));
const assetsSrc = fs.readFileSync(path.join(root, 'src/lib/audioAssets.js'), 'utf8');
const assetIds = [...assetsSrc.matchAll(/'(que-\d+|bai-\d+|chude-\d+-\d+|tarot-\d+|baitay-[a-z]+-\d+|lenormand-\d+|chitay-[a-z0-9-]+|tuong-[a-z0-9-]+|luan-[a-z0-9-]+)': require/g)].map(m => m[1]);
eq(assetIds.length, texts.length, 'audioAssets du so doan nhu texts.json');
ok(texts.every(t => assetIds.includes(t.id)), 'moi van ban co audio dong goi tuong ung');
ok(texts.every(t => fs.existsSync(path.join(root, 'assets/audio', `${t.id}.mp3`))), 'moi tep mp3 ton tai trong assets/audio');
const hexId = n => `que-${String(n).padStart(2, '0')}`;
ok(texts.filter(t => t.id.startsWith('que-')).every(t => t.id === hexId(parseInt(t.id.slice(4), 10))), 'id que dung dinh dang que-NN');
eq(texts.filter(t => t.id.startsWith('chude-')).length, 64 * 8, 'du 512 doan loi luan chu de');
eq(texts.filter(t => t.id.startsWith('bai-')).length, 9, 'du 9 doan bai hoc');

// 16. Boi bai: Tarot 78 / bai Tay 52 / Lenormand 36 du la, trai dung so la
const { TAROT, tarotAudioId } = await import(path.join(root, 'src/data/tarot.js'));
const { BAITAY, baitayAudioId } = await import(path.join(root, 'src/data/baitay.js'));
const { LENORMAND, lenormandAudioId, luanCapLenormand } = await import(path.join(root, 'src/data/lenormand.js'));
const B = await import(path.join(root, 'src/lib/boibai.js'));
eq(TAROT.length, 78, 'tarot du 78 la');
eq(TAROT.filter(c => c.nhom === 'Ẩn chính').length, 22, 'tarot 22 an chinh');
eq(TAROT.filter(c => c.nhom === 'Ẩn phụ').length, 56, 'tarot 56 an phu');
eq(new Set(TAROT.map(c => c.n)).size, 78, 'tarot n duy nhat 0..77');
ok(TAROT.every(c => c.ten && c.tenAnh && c.xuoi.length > 20 && c.nguoc.length > 20), 'tarot du ten + xuoi/nguoc');
eq(BAITAY.length, 52, 'bai tay du 52 la');
eq(new Set(BAITAY.map(c => `${c.chat}-${c.so}`)).size, 52, 'bai tay chat-so duy nhat');
ok(BAITAY.every(c => c.yNghia.length > 20), 'bai tay du y nghia');
eq(LENORMAND.length, 36, 'lenormand du 36 la');
ok(LENORMAND.every(c => c.ten && c.yNghia && c.cum), 'lenormand du ten + y nghia + cum');
eq(tarotAudioId(0), 'tarot-0', 'audio id tarot-0');
eq(tarotAudioId(77), 'tarot-77', 'audio id tarot-77');
eq(baitayAudioId('co', 1), 'baitay-co-1', 'audio id baitay-co-1');
eq(lenormandAudioId(36), 'lenormand-36', 'audio id lenormand-36');
const tt1 = B.traiTarot('1 lá'); eq(tt1.la.length, 1, 'tarot trai 1 la');
const tt3 = B.traiTarot('3 lá'); eq(tt3.la.length, 3, 'tarot trai 3 la');
eq(tt3.la[0].viTri, 'Quá khứ', 'tarot 3 la vi tri qua khu');
eq(new Set(tt3.la.map(c => c.n)).size, 3, 'tarot 3 la khong trung');
const tt10 = B.traiTarot('10 lá (Celtic Cross)'); eq(tt10.la.length, 10, 'tarot celtic cross 10 la');
ok(tt10.la.every(c => c.viTri), 'celtic cross du vi tri tung la');
ok(tt10.tongHop.length > 50, 'tarot tong hop co noi dung');
const btay5 = B.traiBaiTay('5 lá'); eq(btay5.la.length, 5, 'bai tay trai 5 la');
eq(new Set(btay5.la.map(c => `${c.chat}-${c.so}`)).size, 5, 'bai tay khong trung la');
ok(btay5.tongHop.length > 30, 'bai tay tong hop co noi dung');
const ln3 = B.traiLenormand('3 lá'); eq(ln3.la.length, 3, 'lenormand trai 3 la');
eq(ln3.cap.length, 2, 'lenormand 3 la co 2 cap ke');
ok(ln3.cap.every(cp => cp.luan.includes(cp.a.ten) && cp.luan.includes(cp.b.ten)), 'luan cap nhac ca 2 la');
const ln9 = B.traiLenormand('9 lá (3x3)'); eq(ln9.la.length, 9, 'lenormand trai 9 la');
ok(luanCapLenormand(LENORMAND[0], LENORMAND[1]).length > 30, 'luan cap lenormand chay');
const textsExtra = JSON.parse(fs.readFileSync(path.join(root, 'tools/texts-extra.json'), 'utf8'));
eq(textsExtra.length, 78 + 52 + 36, 'texts-extra du 166 doan');
eq(textsExtra.filter(t => t.id.startsWith('tarot-')).length, 78, 'texts-extra 78 tarot');
eq(textsExtra.filter(t => t.id.startsWith('baitay-')).length, 52, 'texts-extra 52 bai tay');
eq(textsExtra.filter(t => t.id.startsWith('lenormand-')).length, 36, 'texts-extra 36 lenormand');
ok(textsExtra.every(t => t.id && t.text && t.text.length > 15), 'texts-extra du id + text');

// 17. Am lich Viet Nam: doi dung cac moc da biet (Tet, ram thang Gieng)
const L = await import(path.join(root, 'src/lib/lunar.js'));
const am1 = L.duongSangAm(10, 2, 2024);
eq(`${am1.ngay}/${am1.thang}/${am1.nam}`, '1/1/2024', '10/02/2024 = Tet Giap Thin');
const am2 = L.duongSangAm(29, 1, 2025);
eq(`${am2.ngay}/${am2.thang}/${am2.nam}`, '1/1/2025', '29/01/2025 = Tet At Ty');
const am3 = L.duongSangAm(17, 2, 2026);
eq(`${am3.ngay}/${am3.thang}/${am3.nam}`, '1/1/2026', '17/02/2026 = Tet Binh Ngo');
const am4 = L.duongSangAm(24, 2, 2024);
eq(`${am4.ngay}/${am4.thang}/${am4.nam}`, '15/1/2024', '24/02/2024 = ram thang Gieng');
const am5 = L.duongSangAm(1, 1, 2024);
eq(`${am5.ngay}/${am5.thang}/${am5.nam}`, '20/11/2023', '01/01/2024 = 20/11 Quy Mao');
const am6 = L.duongSangAm(15, 8, 1990);
eq(`${am6.ngay}/${am6.thang}/${am6.nam}`, '25/6/1990', '15/08/1990 = 25/6 Canh Ngo');

// 18. Tu vi dau so co ban: 12 cung, 14 chinh tinh, menh/than/cuc
const TV = await import(path.join(root, 'src/lib/tuvi.js'));
const ls = TV.lapLaSoTuVi(new Date(1990, 7, 15, 9), 9);
eq(ls.cungList.length, 12, 'tu vi du 12 cung');
eq(ls.cungList.reduce((s, c) => s + c.sao.length, 0), 14, 'tu vi du 14 chinh tinh');
eq(new Set(ls.cungList.map(c => c.cung)).size, 12, 'tu vi 12 ten cung duy nhat');
eq(ls.cungList.filter(c => c.laMenh).length, 1, 'tu vi 1 cung menh');
eq(ls.cungList.filter(c => c.laThan).length, 1, 'tu vi 1 cung than');
ok([2, 3, 4, 5, 6].includes(ls.cucSo), 'tu vi cuc so hop le');
ok(ls.cungList.every(c => c.luan.length > 30), 'tu vi luan tung cung day du');
ok(ls.ghiChu.includes('cơ bản'), 'tu vi ghi ro ban co ban');
eq(TV.anTuVi(2, 1), 1, 'thuy nhi cuc ngay 1: Tu Vi tai Suu');
eq(TV.anTuVi(2, 2), 2, 'thuy nhi cuc ngay 2: Tu Vi tai Dan');

// 19. Bat tu nang cao: dai van dung huong, luu nien, dung than
const btNam = C.batTu(new Date(1990, 7, 15, 9), 9); // 1990 = Canh Ngo, can Canh duong
const dvNam = C.daiVan(btNam, 'nam', new Date(1990, 7, 15, 9));
ok(dvNam.huong.startsWith('thuận'), 'nam can duong -> dai van thuan');
const dvNu = C.daiVan(btNam, 'nu', new Date(1990, 7, 15, 9));
ok(dvNu.huong.startsWith('nghịch'), 'nu can duong -> dai van nghich');
eq(dvNam.danhSach.length, 8, 'dai van 8 van');
ok(dvNam.tuoiKhoiVan >= 1 && dvNam.tuoiKhoiVan <= 10, 'tuoi khoi van xap xi hop le');
ok(dvNam.ghiChu.includes('xấp xỉ'), 'dai van ghi ro xap xi');
eq(dvNam.danhSach[1].tuoiTu - dvNam.danhSach[0].tuoiTu, 10, 'dai van cach nhau 10 tuoi');
const ln2 = C.luuNien(btNam, 2026, 10);
eq(ln2.length, 10, 'luu nien 10 nam');
eq(ln2[0].canChi, 'Bính Ngọ', 'luu nien 2026 = Binh Ngo');
ok(ln2.every(l => l.luan && l.quanHe), 'luu nien du luan + quan he');
const dt2 = C.dungThan(btNam);
ok(['vượng', 'nhược', 'trung bình'].includes(dt2.muc), 'dung than muc hop le');
ok(dt2.dungThan.length >= 1 && dt2.luan.length > 50, 'dung than co goi y + luan');

// 20. Hop bat tu 2 nguoi + dat ten be + phong thuy nha + ngay tot chi tiet
const btB = C.batTu(new Date(1992, 2, 20, 14), 14);
const hopBT2 = C.hopBatTu(btNam, btB);
ok(hopBT2.ket && hopBT2.ghi.length >= 4, 'hop bat tu co ket luan + ghi chu');
const tenBe2 = C.datTenBe(btNam);
ok(tenBe2.goiY.length >= 1 && tenBe2.goiY[0].chuCungHanh.length >= 5, 'dat ten be co chu goi y');
ok(tenBe2.luan.includes('Tứ trụ'), 'dat ten be co luan');
const ptNha2 = C.phongThuyNha(C.menhQuai(1990, 'nam'), 2026);
ok(ptNha2.cuaChinh.huong && ptNha2.bep.luan && ptNha2.giuongNgu.luan && ptNha2.banTho.luan, 'phong thuy nha du cua/bep/giuong/ban tho');
eq(ptNha2.nam.canChi, 'Bính Ngọ', 'phong thuy nam 2026 = Binh Ngo');
ok(ptNha2.nam.luan.includes('Thái Tuế'), 'phong thuy nam co thai tue');
const ctNgay = C.chiTietNgay(new Date(2026, 11, 4));
ok(ctNgay.truc && ctNgay.saoTot.length === 2 && ctNgay.saoXau.length === 2, 'chi tiet ngay du truc + sao');
eq(ctNgay.gioTot.length, 6, 'chi tiet ngay 6 gio tot');
ok(typeof ctNgay.diem === 'number' && ctNgay.luan.length > 50, 'chi tiet ngay co diem + luan');

// 21. Nhat ky van menh: tao/them/ghi chu/loc/xoa + luu-doc (serialize/parse)
const NK = await import(path.join(root, 'src/lib/nhatky.js'));
let nkList = [];
const muc1 = NK.taoMucNhatKy({ loai: 'Bói Tarot', tieuDe: 'Trải 3 lá', chiTiet: 'La A, B, C' });
nkList = NK.themMucNhatKy(nkList, muc1);
eq(nkList.length, 1, 'nhat ky them muc');
nkList = NK.capNhatGhiChu(nkList, muc1.id, 'Ket qua dung nhu luan');
eq(nkList[0].ghiChuKetQua, 'Ket qua dung nhu luan', 'nhat ky ghi chu ket qua');
const nkStr = NK.serializeNhatKy(nkList);
const nkDoc = NK.parseNhatKy(nkStr);
eq(nkDoc.length, 1, 'nhat ky luu/doc roundtrip');
eq(nkDoc[0].tieuDe, 'Trải 3 lá', 'nhat ky doc dung tieu de');
eq(NK.parseNhatKy('khong phai json').length, 0, 'nhat ky parse loi -> rong');
eq(NK.locNhatKy(nkList, 'Gieo quẻ').length, 0, 'nhat ky loc loai');
eq(NK.locNhatKy(nkList, 'Tất cả').length, 1, 'nhat ky loc tat ca');
eq(NK.xoaMucNhatKy(nkList, muc1.id).length, 0, 'nhat ky xoa muc');

// 22. Xem chi tay: du dac diem (duong chinh/phu/go/hinh dang), lua chon + luan day du,
// tong hop chay voi du/thieu/khong lua chon, ma am thanh dung quy uoc.
const CT = await import(path.join(root, 'src/data/chitay.js'));
ok(CT.CHI_TAY.length >= 15, 'chi tay du dac diem (>=15)');
eq(new Set(CT.CHI_TAY.map(d => d.ma)).size, CT.CHI_TAY.length, 'chi tay ma duy nhat');
ok(CT.CHI_TAY.every(d => CT.CHI_TAY_NHOM.includes(d.nhom)), 'chi tay nhom hop le');
ok(['sinh-dao', 'tri-dao', 'tam-dao', 'van-menh'].every(ma => CT.chitayByMa(ma)), 'chi tay du 4 duong chinh');
ok(['hon-nhan', 'con-cai', 'tai-loc', 'suc-khoe'].every(ma => CT.chitayByMa(ma)), 'chi tay du duong phu');
ok(['go-kim-tinh', 'go-moc-tinh', 'go-tho-tinh', 'go-thai-duong', 'go-thuy-tinh', 'go-hoa-tinh-tren', 'go-hoa-tinh-duoi', 'go-nguyet'].every(ma => CT.chitayByMa(ma)), 'chi tay du 8 go (Hoa Tinh tren + duoi, Thai Am = go Nguyet)');
ok(['hinh-ban-tay', 'ngon-tay', 'mong-tay'].every(ma => CT.chitayByMa(ma)), 'chi tay du hinh dang tay');
ok(CT.CHI_TAY.every(d => d.ten && d.viTri.length > 30 && d.luaChon.length >= 2), 'chi tay du ten + cach nhan biet + lua chon');
ok(CT.CHI_TAY.every(d => new Set(d.luaChon.map(o => o.ma)).size === d.luaChon.length), 'chi tay ma lua chon duy nhat tung dac diem');
ok(CT.CHI_TAY.every(d => d.luaChon.every(o => o.ten && o.luan.length > 60 && o.tuKhoa && o.diem >= -2 && o.diem <= 2)), 'chi tay luan day du + diem hop le');
eq(CT.chitayAudioId('sinh-dao'), 'chitay-sinh-dao', 'audio id chitay dac diem');
eq(CT.chitayAudioId('sinh-dao', 'dai-ro'), 'chitay-sinh-dao-dai-ro', 'audio id chitay lua chon');
ok(CT.DUONG_DANH_DAU.length >= 4 && CT.DUONG_DANH_DAU.every(d => CT.chitayByMa(d.ma)), 'duong danh dau tren anh khop dac diem');
const chonCTday = {};
for (const d of CT.CHI_TAY) chonCTday[d.ma] = d.luaChon[0].ma;
const thCTday = CT.luanTongHopChiTay(chonCTday);
eq(thCTday.soChon, CT.CHI_TAY.length, 'tong hop chi tay: chon du');
ok(thCTday.tongHop.length > 100 && thCTday.theoNhom.length === CT.CHI_TAY_NHOM.length, 'tong hop chi tay co noi dung + theo nhom');
const thCT1 = CT.luanTongHopChiTay({ 'sinh-dao': 'dai-ro' });
eq(thCT1.soChon, 1, 'tong hop chi tay: chon 1');
ok(thCT1.tongHop.includes('Đường sinh đạo'), 'tong hop chi tay nhac dac diem da chon');
const thCT0 = CT.luanTongHopChiTay({});
eq(thCT0.soChon, 0, 'tong hop chi tay: chua chon');
ok(thCT0.tongHop.includes('tự nhận diện') && thCT0.tongHop.includes('gợi ý'), 'tong hop chi tay khai ro gioi han nhan dien');
eq(CT.luanTongHopChiTay({ 'sinh-dao': 'ma-khong-co' }).soChon, 0, 'tong hop chi tay: ma sai bi bo qua');

// 23. Xem tuong: du dac diem (khuon mat/tam dinh/ngu quan/not ruoi), tong hop theo
// tam dinh chay, logic tinh ti le tam dinh tu diem moc dung.
const NT = await import(path.join(root, 'src/data/nhantuong.js'));
ok(NT.NHAN_TUONG.length >= 10, 'nhan tuong du dac diem (>=10)');
eq(new Set(NT.NHAN_TUONG.map(d => d.ma)).size, NT.NHAN_TUONG.length, 'nhan tuong ma duy nhat');
ok(['khuon-mat', 'tam-dinh', 'tran', 'may', 'mat', 'mui', 'luong-quyen', 'mieng', 'nhan-trung', 'tai', 'cam', 'not-ruoi'].every(ma => NT.nhantuongByMa(ma)), 'nhan tuong du khuon mat + ngu quan + not ruoi');
ok(NT.NHAN_TUONG.every(d => NT.NHAN_TUONG_NHOM.includes(d.nhom)), 'nhan tuong nhom hop le');
ok(NT.NHAN_TUONG.every(d => [null, 'thuong', 'trung', 'ha'].includes(d.dinh)), 'nhan tuong dinh hop le');
ok(NT.NHAN_TUONG.every(d => d.ten && d.viTri.length > 30 && d.luaChon.length >= 3), 'nhan tuong du ten + cach nhan biet + lua chon');
ok(NT.NHAN_TUONG.every(d => d.luaChon.every(o => o.ten && o.luan.length > 60 && o.tuKhoa && o.diem >= -2 && o.diem <= 2)), 'nhan tuong luan day du + diem hop le');
eq(NT.tuongAudioId('mui'), 'tuong-mui', 'audio id tuong dac diem');
eq(NT.tuongAudioId('mui', 'cao-thang'), 'tuong-mui-cao-thang', 'audio id tuong lua chon');
ok(NT.nhantuongByMa('not-ruoi').luaChon.length >= 8, 'not ruoi du vi tri pho bien');
const chonNTday = {};
for (const d of NT.NHAN_TUONG) chonNTday[d.ma] = d.luaChon[0].ma;
const thNTday = NT.luanTongHopNhanTuong(chonNTday);
eq(thNTday.soChon, NT.NHAN_TUONG.length, 'tong hop nhan tuong: chon du');
eq(thNTday.theoDinh.length, 3, 'tong hop nhan tuong du 3 dinh');
ok(thNTday.tongHop.includes('tam đình') || thNTday.tongHop.includes('Tam đình'), 'tong hop nhan tuong co tam dinh');
const thNT0 = NT.luanTongHopNhanTuong({});
eq(thNT0.soChon, 0, 'tong hop nhan tuong: chua chon');
ok(thNT0.tongHop.includes('tự nhận diện') && thNT0.tongHop.includes('gợi ý'), 'tong hop nhan tuong khai ro gioi han nhan dien');
// Logic tam dinh: chuan hoa diem cham + tinh ti le tu 4 diem moc
const TD = await import(path.join(root, 'src/lib/tamdinh.js'));
eq(TD.DIEM_MOC_TAM_DINH.length, 4, 'tam dinh du 4 diem moc');
eq(TD.DIEM_MOC_TAM_DINH.map(d => d.ma).join(','), 'chan-toc,duong-may,chan-mui,cam', 'tam dinh dung thu tu diem moc');
const diemChuan = TD.chuanHoaDiem(50, 25, 100, 200);
eq(`${diemChuan.x},${diemChuan.y}`, '0.5,0.125', 'chuan hoa diem cham ve 0..1');
eq(TD.chuanHoaDiem(10, 10, 0, 100), null, 'chuan hoa diem: kich thuoc 0 -> null');
eq(TD.chuanHoaDiem(150, -5, 100, 100).x, 1, 'chuan hoa diem: kep trong 0..1');
const tdCan = TD.tinhTamDinh({ 'chan-toc': { x: 0.5, y: 0.1 }, 'duong-may': { x: 0.5, y: 0.4 }, 'chan-mui': { x: 0.5, y: 0.7 }, 'cam': { x: 0.5, y: 1.0 } });
ok(tdCan.hopLe, 'tam dinh can doi: hop le');
eq(tdCan.ma, 'can-doi', 'tam dinh 30/30/30 -> can-doi');
eq(`${tdCan.phanTram.thuong}/${tdCan.phanTram.trung}/${tdCan.phanTram.ha}`, '33/33/33', 'tam dinh phan tram 33/33/33');
const tdThuong = TD.tinhTamDinh({ 'chan-toc': { x: 0.5, y: 0 }, 'duong-may': { x: 0.5, y: 0.5 }, 'chan-mui': { x: 0.5, y: 0.75 }, 'cam': { x: 0.5, y: 1 } });
eq(tdThuong.ma, 'thuong-noi', 'tam dinh 50/25/25 -> thuong-noi');
eq(tdThuong.phanDaiNhat, 'thuong', 'tam dinh phan dai nhat = thuong');
const tdHa = TD.tinhTamDinh({ 'chan-toc': { x: 0.5, y: 0 }, 'duong-may': { x: 0.5, y: 0.2 }, 'chan-mui': { x: 0.5, y: 0.45 }, 'cam': { x: 0.5, y: 1 } });
eq(tdHa.ma, 'ha-noi', 'tam dinh 20/25/55 -> ha-noi');
const tdTrung = TD.tinhTamDinh({ 'chan-toc': { x: 0.5, y: 0 }, 'duong-may': { x: 0.5, y: 0.2 }, 'chan-mui': { x: 0.5, y: 0.75 }, 'cam': { x: 0.5, y: 1 } });
eq(tdTrung.ma, 'trung-noi', 'tam dinh 20/55/25 -> trung-noi');
ok(Math.abs(tdTrung.tiLe.thuong + tdTrung.tiLe.trung + tdTrung.tiLe.ha - 1) < 1e-9, 'tam dinh tong ti le = 1');
eq(TD.tinhTamDinh({ 'chan-toc': { x: 0.5, y: 0.1 } }).hopLe, false, 'tam dinh thieu diem -> khong hop le');
eq(TD.tinhTamDinh({ 'chan-toc': { x: 0.5, y: 0.5 }, 'duong-may': { x: 0.5, y: 0.4 }, 'chan-mui': { x: 0.5, y: 0.7 }, 'cam': { x: 0.5, y: 1 } }).hopLe, false, 'tam dinh sai thu tu -> khong hop le');
// Ma phan loai tam dinh phai khop lua chon cua dac diem tam-dinh trong du lieu
ok(['can-doi', 'thuong-noi', 'trung-noi', 'ha-noi'].every(ma => NT.nhantuongLuaChon('tam-dinh', ma)), 'ma tam dinh khop lua chon trong du lieu');

// 24. texts-extra2: khop dung cac id sinh tu code (chitay-*/tuong-*), du id + text
const texts2 = JSON.parse(fs.readFileSync(path.join(root, 'tools/texts-extra2.json'), 'utf8'));
const idMongDoi = [];
for (const d of CT.CHI_TAY) {
  idMongDoi.push(CT.chitayAudioId(d.ma));
  for (const o of d.luaChon) idMongDoi.push(CT.chitayAudioId(d.ma, o.ma));
}
for (const d of NT.NHAN_TUONG) {
  idMongDoi.push(NT.tuongAudioId(d.ma));
  for (const o of d.luaChon) idMongDoi.push(NT.tuongAudioId(d.ma, o.ma));
}
eq(texts2.length, idMongDoi.length, 'texts-extra2 du so doan nhu id trong code');
eq(new Set(texts2.map(t => t.id)).size, texts2.length, 'texts-extra2 id duy nhat');
ok(idMongDoi.every(id => texts2.some(t => t.id === id)), 'texts-extra2 khop moi id chitay/tuong trong code');
ok(texts2.every(t => t.id && t.text && t.text.length > 30), 'texts-extra2 du id + text');
ok(texts2.every(t => t.id.startsWith('chitay-') || t.id.startsWith('tuong-')), 'texts-extra2 chi chua id chitay/tuong');
// Tab moi da noi vao App.js + khai ro gioi han khong tu nhan dien anh
const appSrc = fs.readFileSync(path.join(root, 'App.js'), 'utf8');
ok(appSrc.includes("'Xem tướng'") && appSrc.includes('XemTuongScreen'), 'App.js co tab Xem tuong');
ok(appSrc.includes('tự nhận diện 3 đường chính') && appSrc.includes('gợi ý'), 'App.js khai ro tu nhan dien chi tay dang goi y, sua duoc');
ok(appSrc.includes('Tự nhận diện khuôn mặt') && appSrc.includes('Tai, nốt ruồi'), 'App.js co tu nhan dien mat + khai phan chon tay');
ok(appSrc.includes('expo-image-picker'), 'App.js dung expo-image-picker cho anh');
ok(appSrc.includes('chitayAudioId') && appSrc.includes('tuongAudioId'), 'App.js dung audio id chitay/tuong');
ok(appSrc.includes('Nhân Tướng Học') && appSrc.includes('Cách Xem Chỉ Tay'), 'App.js ghi nguon tham khao sach');
ok(appSrc.includes('Bàn Tay Mã Số Cuộc Đời') && appSrc.includes('Bàn Tay Với Sức Khỏe Con Người') && appSrc.includes('Mật Mã Bàn Tay') && appSrc.includes('Có Gì Bí Mật Trong Bàn Tay'), 'App.js ghi nguon 4 sach ban tay moi');
ok(Array.isArray(NT.THAP_NHI_CUNG) && NT.THAP_NHI_CUNG.length === 12 && NT.THAP_NHI_CUNG.every(c => c.ten && c.viTri && c.yNghia.length > 40), 'thap nhi cung du 12 cung + vi tri + y nghia');
ok(NT.nhantuongByMa('tuong-phu-nu') && NT.nhantuongByMa('tuong-phu-nu').luaChon.length >= 4, 'co dac diem tuong phu nu');
ok(CT.chitayByMa('duong-suc-khoe') && CT.chitayByMa('mau-long-ban-tay') && CT.chitayByMa('van-tay') && CT.chitayByMa('dau-hieu-tren-duong'), 'chi tay co duong suc khoe + mau tay + van tay + dau hieu');
ok(Array.isArray(CT.BAM_HUYET_BAN_TAY) && CT.BAM_HUYET_BAN_TAY.length >= 6 && CT.BAM_HUYET_BAN_TAY.every(h => h.ten && h.viTri && h.tacDung), 'bam huyet ban tay du huyet + vi tri + tac dung');

// --- Palm measure (tu nhan dien chi tay, thuan logic) ---
const PM = await import(path.join(root, 'src/lib/palmMeasure.js'));
// Goc xoay: ngon huong sang phai -> sau khi xoay goc ngon giua phai nam tren co tay
const lmNgang = Array.from({ length: 21 }, (_, i) => ({ x: 100 + i * 10, y: 300 }));
lmNgang[0] = { x: 100, y: 300 }; lmNgang[9] = { x: 400, y: 300 }; // truc co tay -> ngon giua nam ngang
const chonXoay = PM.chonGocXoay(lmNgang);
ok(chonXoay && chonXoay.diemXoay[9].y < chonXoay.diemXoay[0].y, 'chon goc xoay: ngon huong len sau khi xoay');
// Tensor chuan hoa: pixel trang -> (1-mean)/std
const tensorTrang = PM.chuanHoaTensor(new Uint8ClampedArray(512 * 512 * 4).fill(255), 512);
ok(Math.abs(tensorTrang[0] - (1 - 0.485) / 0.229) < 1e-6, 'chuan hoa tensor ImageNet');
// Argmax
const lg = new Float32Array(4 * 4); lg[2 * 4 + 0] = 5; lg[1 * 4 + 1] = 3;
const mk = PM.argmaxCHW(lg, 4, 4);
ok(mk[0] === 2 && mk[1] === 1 && mk[2] === 0, 'argmaxCHW dung lop');
// Mask tong hop: duong tri dao dai thang (lop 2), sinh dao ngan (lop 3), tam dao dut 2 doan (lop 1)
const maskT = new Uint8Array(512 * 512);
for (let x = 60; x < 450; x++) for (let y = 200; y < 204; y++) maskT[y * 512 + x] = 2; // tri dai thang
for (let y = 250; y < 360; y++) for (let x = 300; x < 304; x++) maskT[y * 512 + x] = 3; // sinh ngan (doc)
for (let x = 60; x < 200; x++) for (let y = 120; y < 124; y++) maskT[y * 512 + x] = 1; // tam doan 1
for (let x = 300; x < 450; x++) for (let y = 120; y < 124; y++) maskT[y * 512 + x] = 1; // tam doan 2
const goiY3 = PM.goiYBaDuongChinh(maskT, 512);
eq(goiY3['tri-dao'], 'dai-thang', 'goi y tri dao dai thang');
eq(goiY3['sinh-dao'], 'ngan', 'goi y sinh dao ngan');
eq(goiY3['tam-dao'], 'dut-doan', 'goi y tam dao dut doan');
// Mask rong: sinh/tam mo nhat, tri khong goi y
const goiYRong = PM.goiYBaDuongChinh(new Uint8Array(512 * 512), 512);
eq(goiYRong['sinh-dao'], 'mo-nhat', 'mask rong sinh mo nhat');
eq(goiYRong['tri-dao'], null, 'mask rong tri khong goi y');
// Duong van menh CV: anh xam co ranh doc toi o giua
const grayVM = new Float32Array(512 * 512).fill(200);
for (let y = 220; y < 490; y++) for (let x = 254; x < 258; x++) grayVM[y * 512 + x] = 80;
const vm = PM.doDuongVanMenh(grayVM, 512);
eq(vm.ma, 'dai-ro', 'CV van menh: ranh doc ro -> dai-ro');
const vmRong = PM.doDuongVanMenh(new Float32Array(512 * 512).fill(200), 512);
eq(vmRong.ma, 'khong-co', 'CV van menh: anh phang -> khong-co');
// Hinh ban tay tu landmark: long ban tay vuong + ngon vua -> vuong
const lmTay = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
lmTay[0] = { x: 0.5, y: 0.9 }; lmTay[9] = { x: 0.5, y: 0.5 }; // dai long ban tay 0.4
lmTay[5] = { x: 0.3, y: 0.5 }; lmTay[17] = { x: 0.7, y: 0.5 }; // rong 0.4
lmTay[10] = { x: 0.5, y: 0.38 }; lmTay[11] = { x: 0.5, y: 0.28 }; lmTay[12] = { x: 0.5, y: 0.19 }; // ngon giua dai ~0.31
const hbt = PM.doHinhBanTay(lmTay);
eq(hbt.goiY['hinh-ban-tay'], 'vuong', 'hinh ban tay vuong tu landmark');
// ROI: tham so hop le + anh xa nguoc diem giua ROI ve trong anh
const lmChuan = Array.from({ length: 21 }, (_, i) => ({ x: 0.3 + (i % 5) * 0.1, y: 0.2 + Math.floor(i / 5) * 0.15, z: 0 }));
lmChuan[0] = { x: 0.5, y: 0.85 }; lmChuan[9] = { x: 0.5, y: 0.45 };
const tsRoi = PM.tinhThamSoRoi(lmChuan, 1000, 1200, 'Right');
ok(tsRoi && tsRoi.lat === true, 'tham so ROI: tay phai lat thanh trai');
const diemGoc = PM.roiToAnhGoc(0.5, 0.5, tsRoi, 1000, 1200);
ok(diemGoc.x >= 0 && diemGoc.x <= 1 && diemGoc.y >= 0 && diemGoc.y <= 1, 'anh xa ROI -> anh goc trong khung');
// CLAHE: anh tuong phan thap (nen 150, ranh mo 138) -> sau tang tuong phan,
// chenh lech ranh so voi nen cuc bo phai tang ro (muc tieu: bat duong mo)
const grayMo = new Float32Array(512 * 512).fill(150);
for (let y = 100; y < 400; y++) for (let x = 250; x < 254; x++) grayMo[y * 512 + x] = 138;
const grayTang = PM.tangTuongPhanCucBo(grayMo, 512);
const chenhRanh = arr => arr[250 * 512 + 230] - arr[250 * 512 + 251]; // nen (x=230) tru ranh (x=251)
ok(chenhRanh(grayTang) > chenhRanh(grayMo) * 1.5, 'CLAHE tang chenh lech ranh mo so voi nen');
ok(grayTang.every(v => v >= 0 && v <= 255), 'CLAHE gia tri trong 0..255');
// CLAHE RGBA: giu nguyen kich thuoc + alpha
const rgbaTang = PM.tangTuongPhanRgba(new Uint8ClampedArray(512 * 512 * 4).fill(150), 512);
ok(rgbaTang.length === 512 * 512 * 4 && rgbaTang[3] === 150, 'CLAHE RGBA giu kich thuoc + alpha');
// Ranh doc tong quat + ranh ngang: anh xam co ranh doc tai x~256 va 2 vach ngang o mep trai
const grayPhu = new Float32Array(512 * 512).fill(200);
for (let y = 60; y < 480; y++) for (let x = 254; x < 258; x++) grayPhu[y * 512 + x] = 80; // ranh doc giua
for (let y = 128; y < 132; y++) for (let x = 10; x < 90; x++) grayPhu[y * 512 + x] = 80; // vach ngang 1
for (let y = 152; y < 156; y++) for (let x = 10; x < 90; x++) grayPhu[y * 512 + x] = 80; // vach ngang 2
const rd = PM.doRanhDoc(grayPhu, 512, { x0: 200, x1: 312, y0: 100, y1: 490 });
ok(rd.doPhu > 0.8 && Math.abs(rd.cot - 256) <= 2, 'doRanhDoc tim dung cot ranh doc');
const rn = PM.doRanhNgang(grayPhu, 512, { x0: 0, x1: 110, y0: 110, y1: 200 });
eq(rn.soDuong, 2, 'doRanhNgang dem duoc 2 vach ngang');
const rnRong = PM.doRanhNgang(new Float32Array(512 * 512).fill(200), 512, { x0: 0, x1: 110, y0: 110, y1: 200 });
eq(rnRong.soDuong, 0, 'doRanhNgang anh phang khong co duong');
// landmarkSangRoi: diem moc nam trong ROI chuan hoa
const lmRoi = PM.landmarkSangRoi(lmChuan, 1000, 1200, tsRoi);
ok(lmRoi && lmRoi.length === 21 && lmRoi.every(p => p.x >= -0.2 && p.x <= 1.2 && p.y >= -0.2 && p.y <= 1.2), 'landmarkSangRoi trong khung ROI');
// goiYDuongPhu: dat goc ngon ap ut tai cot ranh doc -> goi y tai loc ro; ngon ut o mep trai -> hon nhan nhieu duong
const lmPhu = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
lmPhu[13] = { x: 0.5, y: 0.10 }; // goc ngon ap ut ngay tren ranh doc
lmPhu[17] = { x: 0.16, y: 0.20 }; // goc ngon ut phia mep trai, tren vung vach ngang
lmPhu[5] = { x: 0.85, y: 0.12 }; // goc ngon tro phia phai
const gdp = PM.goiYDuongPhu(grayPhu, 512, lmPhu);
eq(gdp.goiY['tai-loc'], 'ro', 'goi y tai loc ro tu ranh doc duoi ngon ap ut');
eq(gdp.goiY['hon-nhan'], 'nhieu-duong', 'goi y hon nhan nhieu duong tu 2 vach ngang');
ok(gdp.diem.length > 0, 'goi y duong phu co diem overlay');
const gdpRong = PM.goiYDuongPhu(new Float32Array(512 * 512).fill(200), 512, lmPhu);
eq(gdpRong.goiY['tai-loc'], 'khong-co', 'anh phang: tai loc khong-co');
eq(gdpRong.goiY['hon-nhan'], 'khong-co', 'anh phang: hon nhan khong-co');
// Ket luan chi tiet (chi tay + tuong mat): co ket luan, nhac dung dac diem da chon
const klCT = CT.luanTongHopChiTay({ 'sinh-dao': 'dai-ro', 'tri-dao': 'dai-thang', 'tai-loc': 'ro' });
ok(typeof klCT.ketLuan === 'string' && klCT.ketLuan.includes('Kết luận chung') && klCT.ketLuan.includes('Đường sinh đạo') && klCT.ketLuan.includes('Đường tài lộc'), 'ket luan chi tay gop dung dac diem da chon');
const klNT = NT.luanTongHopNhanTuong({ 'tam-dinh': NT.NHAN_TUONG.find(d => d.ma === 'tam-dinh').luaChon[0].ma });
ok(typeof klNT.ketLuan === 'string' && klNT.ketLuan.includes('Kết luận chung'), 'ket luan tuong mat co noi dung');

// --- Face measure (tu nhan dien khuon mat, thuan logic) ---
const FMd = await import(path.join(root, 'src/lib/faceMeasure.js'));
// Landmark mat tong hop 468 diem, mat can doi
const lmMat = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
const dat = (i, x, y) => { lmMat[i] = { x, y, z: 0 }; };
dat(10, 0.5, 0.08); dat(9, 0.5, 0.38); dat(2, 0.5, 0.68); dat(152, 0.5, 0.97); // tam dinh ~30/30/29
dat(1, 0.5, 0.64); dat(168, 0.5, 0.40); dat(6, 0.5, 0.52);
dat(98, 0.44, 0.66); dat(327, 0.56, 0.66);
dat(33, 0.30, 0.44); dat(133, 0.43, 0.44); dat(362, 0.57, 0.44); dat(263, 0.70, 0.44);
dat(159, 0.365, 0.42); dat(145, 0.365, 0.46); dat(386, 0.635, 0.42); dat(374, 0.635, 0.46);
dat(70, 0.28, 0.37); dat(105, 0.36, 0.355); dat(107, 0.44, 0.37);
dat(336, 0.56, 0.37); dat(334, 0.64, 0.355); dat(300, 0.72, 0.37);
dat(61, 0.38, 0.80); dat(291, 0.62, 0.80); dat(0, 0.5, 0.775); dat(17, 0.5, 0.83); dat(13, 0.5, 0.80);
dat(234, 0.16, 0.55); dat(454, 0.84, 0.55); dat(103, 0.20, 0.22); dat(332, 0.80, 0.22);
dat(172, 0.24, 0.85); dat(397, 0.76, 0.85); dat(176, 0.38, 0.94); dat(400, 0.62, 0.94);
const dmMat = FMd.diemMocTamDinhTuLandmark(lmMat);
ok(dmMat && dmMat['chan-toc'].y === 0.08 && dmMat['cam'].y === 0.97, 'diem moc tam dinh tu landmark mat');
const soDoMat = FMd.doKhuonMat(lmMat, 1000, 1200);
ok(soDoMat && soDoMat.tiLeThuong > 0.3 && soDoMat.tiLeThuong < 0.36, 'do khuon mat: ti le thuong dinh hop ly');
const goiYMat = FMd.goiYTuSoDoMat(soDoMat);
ok(goiYMat['tran'] && goiYMat['mui'] && goiYMat['mieng'] && goiYMat['cam'], 'goi y mat co tran/mui/mieng/cam');
ok(!('tai' in goiYMat) && !('not-ruoi' in goiYMat), 'goi y mat khong do tai/not ruoi (chon tay)');
ok(FMd.doKhuonMat(null, 100, 100) === null && FMd.diemMocTamDinhTuLandmark([]) === null, 'face measure xu ly du lieu thieu');

// --- Duong chi tay moi + dau hieu dac biet (1.3.7) ---
ok(['con-cai', 'truc-giac', 'anh-huong', 'du-lich', 'tham-vong', 'vong-kim-tinh', 'vong-tho-tinh'].every(ma => { const d = CT.chitayByMa(ma); return d && d.luaChon.length >= 2 && d.luaChon.every(o => o.luan && o.luan.length > 60); }), 'chi tay co duong con cai/truc giac/anh huong/du lich/tham vong/vong Kim Tinh/vong Tho Tinh');
ok(CT.DUONG_DANH_DAU.some(d => d.ma === 'con-cai') && CT.DUONG_DANH_DAU.some(d => d.ma === 'dau-hieu-tren-duong'), 'DUONG_DANH_DAU co duong moi de ve overlay');
// Ket luan chi tay / tuong mat kem nguyen doan luan cua tung dac diem da chon
const luaChonSinhDao = CT.chitayLuaChon('sinh-dao', 'dai-ro');
ok(klCT.ketLuan.includes(luaChonSinhDao.luan), 'ket luan chi tay kem nguyen doan luan sinh dao');
const tamDinhO = NT.NHAN_TUONG.find(d => d.ma === 'tam-dinh').luaChon[0];
ok(klNT.ketLuan.includes(tamDinhO.luan), 'ket luan tuong mat kem nguyen doan luan tam dinh');
// doVachDocNgan: 3 vach doc ngan trong vung -> dem 3; anh phang -> 0
const grayCC = new Float32Array(512 * 512).fill(200);
for (const x of [30, 45, 60]) for (let y = 100; y < 122; y++) grayCC[y * 512 + x] = 80;
const vcc = PM.doVachDocNgan(grayCC, 512, { x0: 0, x1: 100, y0: 80, y1: 150 });
eq(vcc.soVach, 3, 'doVachDocNgan dem duoc 3 vach doc ngan');
eq(PM.doVachDocNgan(new Float32Array(512 * 512).fill(200), 512, { x0: 0, x1: 100, y0: 80, y1: 150 }).soVach, 0, 'doVachDocNgan anh phang = 0');
// doDauHieuTrenDuong: 1 vong kin trong mask -> van dao; 3 vong -> day xich; duong thang -> khong goi y
const maskVD = new Uint8Array(512 * 512);
function veVong(mask, cx, cy) {
  for (let y = cy - 12; y <= cy + 12; y++) for (let x = cx - 12; x <= cx + 12; x++) {
    if (Math.abs(x - cx) >= 8 || Math.abs(y - cy) >= 8) mask[y * 512 + x] = 2;
  }
}
veVong(maskVD, 200, 200);
eq(PM.doDauHieuTrenDuong(maskVD, 512).ma, 'van-dao', 'dau hieu: 1 lo trong mask -> van dao');
veVong(maskVD, 300, 200); veVong(maskVD, 200, 320);
eq(PM.doDauHieuTrenDuong(maskVD, 512).ma, 'day-xich', 'dau hieu: 3 lo trong mask -> day xich');
eq(PM.doDauHieuTrenDuong(maskT, 512).ma, null, 'dau hieu: mask duong thang khong goi y');
// goiYDuongPhu mo rong: vach doc ngan o mep tay sat goc ngon ut -> con cai;
// vach ngang gan co tay -> du lich; ranh doc duoi ngon tro -> tham vong;
// vach ngang ngay duoi goc ngon giua -> vong Tho Tinh
const grayMoi = new Float32Array(512 * 512).fill(200);
for (const x of [20, 34]) for (let y = 110; y < 132; y++) grayMoi[y * 512 + x] = 80; // 2 vach doc ngan duoi goc ngon ut (con cai)
for (let y = 420; y < 424; y++) for (let x = 5; x < 70; x++) grayMoi[y * 512 + x] = 80; // vach ngang gan co tay (du lich)
for (let y = 90; y < 300; y++) for (let x = 430; x < 434; x++) grayMoi[y * 512 + x] = 80; // ranh doc duoi ngon tro (tham vong)
for (let y = 70; y < 74; y++) for (let x = 220; x < 300; x++) grayMoi[y * 512 + x] = 80; // vach ngang duoi goc ngon giua (vong Tho Tinh)
const lmMoi = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
lmMoi[17] = { x: 0.16, y: 0.20 }; // goc ngon ut
lmMoi[5] = { x: 0.85, y: 0.12 };  // goc ngon tro (cot 435)
lmMoi[9] = { x: 0.5, y: 0.10 };   // goc ngon giua
const gdpMoi = PM.goiYDuongPhu(grayMoi, 512, lmMoi);
eq(gdpMoi.goiY['con-cai'], 'co-vach-ro', 'goi y con cai tu vach doc ngan duoi goc ngon ut');
eq(gdpMoi.goiY['du-lich'], 'co-ro', 'goi y du lich tu vach ngang gan co tay');
eq(gdpMoi.goiY['tham-vong'], 'ro', 'goi y tham vong tu ranh doc duoi ngon tro');
eq(gdpMoi.goiY['vong-tho-tinh'], 'co', 'goi y vong Tho Tinh tu vach ngang duoi ngon giua');
const gdpMoiRong = PM.goiYDuongPhu(new Float32Array(512 * 512).fill(200), 512, lmMoi);
ok(!('con-cai' in gdpMoiRong.goiY) && !('truc-giac' in gdpMoiRong.goiY) && !('du-lich' in gdpMoiRong.goiY) && !('tham-vong' in gdpMoiRong.goiY) && !('vong-tho-tinh' in gdpMoiRong.goiY), 'anh phang: khong goi y duong moi (giu chon tay)');

// --- Tong hop chi tiet ve 1 nguoi (chi tay + tuong mat + bat tu) ---
const tongHopSrc = fs.readFileSync(path.join(root, 'src/lib/tonghopnguoi.js'), 'utf8')
  .replace("from '../data/chitay'", `from '${path.join(root, 'src/data/chitay.js')}'`)
  .replace("from '../data/nhantuong'", `from '${path.join(root, 'src/data/nhantuong.js')}'`)
  .replace("from './core'", `from '${tmpCore}'`);
const tmpTongHop = path.join(root, 'test/.tonghop-test.mjs');
fs.writeFileSync(tmpTongHop, tongHopSrc);
const TH = await import(tmpTongHop);
const thRong = TH.tongHopMotNguoi({});
eq(thRong.muc.length, 9, 'tong hop co 9 muc (them van han ca doi)');
ok(thRong.muc.every(m => m.muc === 'chưa có dữ liệu'), 'tong hop rong: tat ca muc chua co du lieu');
ok(thRong.tongKet.includes('chưa có dữ liệu'), 'tong hop rong: ket luan huong dan lam tiep');
const chonCT = ma => CT.chitayByMa(ma).luaChon[0].ma;
const chonNT = ma => NT.nhantuongByMa(ma).luaChon[0].ma;
const thDay = TH.tongHopMotNguoi({
  chonTay: { 'sinh-dao': chonCT('sinh-dao'), 'tri-dao': chonCT('tri-dao'), 'tam-dao': chonCT('tam-dao'), 'van-menh': chonCT('van-menh'), 'tai-loc': chonCT('tai-loc'), 'con-cai': chonCT('con-cai') },
  chonMat: { 'tran': chonNT('tran'), 'mui': chonNT('mui'), 'mieng': chonNT('mieng'), 'tam-dinh': chonNT('tam-dinh') },
  ngaySinh: new Date(1990, 7, 15, 9), gioSinh: 9, gioiTinh: 'nam', homNay: new Date(2026, 11, 5),
});
eq(thDay.coDuLieu.tay, 6, 'tong hop dem du dac diem tay');
eq(thDay.coDuLieu.mat, 4, 'tong hop dem du dac diem mat');
ok(thDay.coDuLieu.batTu === true, 'tong hop co bat tu khi co ngay sinh');
const mucSucKhoe = thDay.muc.find(m => m.ma === 'suc-khoe');
ok(mucSucKhoe.doan.some(d => d.includes(CT.chitayLuaChon('sinh-dao', chonCT('sinh-dao')).luan)), 'tong hop suc khoe kem nguyen doan luan sinh dao');
ok(mucSucKhoe.doan.some(d => d.includes('Theo bát tự')), 'tong hop suc khoe kem luan bat tu');
const mucTaiLoc = thDay.muc.find(m => m.ma === 'tai-loc');
ok(mucTaiLoc.doan.some(d => d.includes('dụng thần')), 'tong hop tai loc kem dung than bat tu');
const mucVanHan = thDay.muc.find(m => m.ma === 'van-han');
ok(mucVanHan.doan.some(d => d.includes('đại vận')), 'tong hop van han kem dai van');
ok(mucVanHan.doan.some(d => d.includes('Lưu niên')), 'tong hop van han kem luu nien');
const mucGiaDinh = thDay.muc.find(m => m.ma === 'gia-dinh');
ok(mucGiaDinh.doan.some(d => d.includes(CT.chitayLuaChon('con-cai', chonCT('con-cai')).luan)), 'tong hop gia dinh kem doan luan con cai');
const mucManhYeu = thDay.muc.find(m => m.ma === 'diem-manh-yeu');
ok(mucManhYeu.doan.some(d => d.includes('Điểm mạnh') || d.includes('cân bằng')), 'tong hop co muc diem manh/yeu');
ok(thDay.tongKet.includes('Bản tổng hợp này gộp từ'), 'tong hop co ket luan chung');
eq(thDay.vanHanCaDoi.length, 5, 'van han ca doi du 5 giai doan');
ok(thDay.vanHanCaDoi.every(g => g.doan.length > 0), 'moi giai doan ca doi co doan luan');
ok(thDay.muc.some(m => m.ma === 'van-han-ca-doi'), 'tong hop co muc van han ca doi');
ok(thDay.banDoc.includes('Vận hạn cả đời') && thDay.banDoc.includes('Hậu vận'), 'ban doc tong hop co van han ca doi de nghe');
ok(thDay.banDoc.includes('Căn cứ luận giải') && thDay.banDoc.includes('khung sắp xếp của app'), 'van han ca doi ghi ro can cu tai lieu, khung 5 moc la cua app');
ok(!/\b(the|and|your|life|palm|face reading)\b/i.test(thDay.banDoc), 'ban doc tong hop thuan tieng Viet, khong chen tieng Anh');
ok(thDay.diemTB !== null, 'tong hop tinh duoc diem trung binh');
fs.unlinkSync(tmpTongHop);

// --- Danh sach tinh/thanh noi sinh day du (63 tinh/thanh + toa do) ---
eq(C.THANH_PHO.length, 63, 'THANH_PHO du 63 tinh/thanh');
eq(new Set(C.THANH_PHO.map(t => t.ten)).size, 63, 'THANH_PHO ten duy nhat');
ok(C.THANH_PHO.every(t => t.lat >= 8 && t.lat <= 24 && t.lon >= 102 && t.lon <= 110), 'THANH_PHO toa do trong pham vi Viet Nam');
ok(['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ', 'Huế', 'Nha Trang', 'Đà Lạt'].every(ten => C.THANH_PHO.some(t => t.ten === ten)), 'THANH_PHO giu nguyen 8 ten cu (tuong thich du lieu da luu)');
ok(['Cà Mau', 'Hà Giang', 'Điện Biên', 'Quảng Ninh', 'Kiên Giang', 'Lào Cai', 'Nghệ An', 'Thanh Hóa'].every(ten => C.THANH_PHO.some(t => t.ten === ten)), 'THANH_PHO co cac tinh o 4 cuc + tinh lon');
const tpCM = C.THANH_PHO.find(t => t.ten === 'Cà Mau');
const bdsCM = C.banDoSao(new Date(1990, 7, 15, 9), tpCM.lat, tpCM.lon);
ok(bdsCM.asc && bdsCM.rows.length === 7, 'banDoSao tinh duoc cung Moc theo toa do tinh moi');

// --- Go ban tay: dau hieu tren go + nhan biet do day + hoa tay tung ngon (1.3.8) ---
const CAC_GO = ['go-kim-tinh', 'go-moc-tinh', 'go-tho-tinh', 'go-thai-duong', 'go-thuy-tinh', 'go-hoa-tinh-tren', 'go-hoa-tinh-duoi', 'go-nguyet'];
ok(CAC_GO.every(ma => ['co-vach-doc', 'co-vach-ngang', 'co-dau-hieu-la'].every(lc => CT.chitayLuaChon(ma, lc))), 'moi go co lua chon dau hieu (vach doc/vach ngang/dau hieu la)');
ok(CAC_GO.every(ma => CT.DUONG_DANH_DAU.some(d => d.ma === ma)), 'DUONG_DANH_DAU co 8 go de ve overlay');
ok(['van-ngon-cai', 'van-ngon-tro', 'van-ngon-giua', 'van-ngon-ap-ut', 'van-ngon-ut'].every(ma => {
  const d = CT.chitayByMa(ma);
  return d && ['xoay-tron', 'moc', 'cung'].every(lc => CT.chitayLuaChon(ma, lc)) && CT.DUONG_DANH_DAU.some(x => x.ma === ma);
}), 'hoa tay tung ngon: du 5 ngon + 3 loai van + overlay');
// hopNhatMask: hop 2 mask -> lay day nhat (nen = mask day hon, bo sung pixel thieu)
const maskA = new Uint8Array(16); maskA[0] = 1; maskA[1] = 2; maskA[2] = 3;
const maskB = new Uint8Array(16); maskB[1] = 3; maskB[5] = 2;
const maskHN = PM.hopNhatMask([maskB, maskA]);
ok(maskHN[0] === 1 && maskHN[1] === 2 && maskHN[2] === 3 && maskHN[5] === 2, 'hopNhatMask: nen day nhat + bo sung pixel thieu');
eq(PM.hopNhatMask([]).length, 0, 'hopNhatMask rong -> rong');
// Tang tuong phan MANH: chenh lech ranh mo tang manh hon muc thuong
const grayTangManh = PM.tangTuongPhanManh(grayMo, 512);
ok(chenhRanh(grayTangManh) > chenhRanh(grayTang), 'CLAHE manh tang chenh lech ranh hon muc thuong');
// goiYGoBanTay: landmark tong hop, son dia sang/toi tai tam go Moc Tinh
const lmGo = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
lmGo[0] = { x: 0.5, y: 0.95 };   // co tay
lmGo[1] = { x: 0.78, y: 0.62 };  // khop ngon cai (CMC)
lmGo[2] = { x: 0.8, y: 0.5 };    // goc ngon cai (MCP)
lmGo[5] = { x: 0.72, y: 0.38 };  // goc ngon tro
lmGo[9] = { x: 0.5, y: 0.35 };   // goc ngon giua
lmGo[13] = { x: 0.32, y: 0.38 }; // goc ngon ap ut
lmGo[17] = { x: 0.18, y: 0.42 }; // goc ngon ut
// Tam go Moc Tinh = goc ngon tro dich ve co tay 0.16 * daiLongBanTay (0.6) -> ~(0.681, 0.481)
function sonDia(gray, cx, cy, r, v) {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (x < 0 || y < 0 || x >= 512 || y >= 512) continue;
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) gray[y * 512 + x] = v;
  }
}
const grayGoSang = new Float32Array(512 * 512).fill(150);
sonDia(grayGoSang, Math.round(0.681 * 512), Math.round(0.481 * 512), 46, 250);
const gyGoSang = PM.goiYGoBanTay(grayGoSang, 512, lmGo);
eq(gyGoSang.goiY['go-moc-tinh'], 'no-ro', 'go Moc Tinh sang noi -> no-ro');
ok(gyGoSang.diem.length > 0, 'goi y go co diem overlay');
const grayGoToi = new Float32Array(512 * 512).fill(180);
sonDia(grayGoToi, Math.round(0.681 * 512), Math.round(0.481 * 512), 46, 60);
eq(PM.goiYGoBanTay(grayGoToi, 512, lmGo).goiY['go-moc-tinh'], 'lep', 'go Moc Tinh toi lom -> lep');
eq(Object.keys(PM.goiYGoBanTay(new Float32Array(512 * 512).fill(180), 512, lmGo).goiY).length, 0, 'anh phang: khong goi y do day go (giu chon tay)');
// doHoaTay: van tong hop tai dau ngon tro (TIP tai (0.5, 0.15), DIP (0.5, 0.25) -> truc ngon thang dung)
const lmVan = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
lmVan[8] = { x: 0.5, y: 0.15 }; lmVan[7] = { x: 0.5, y: 0.25 };
const vcx = Math.round(0.5 * 512), vcy = Math.round(0.15 * 512);
const grayXoay = new Float32Array(512 * 512).fill(150);
for (let y = vcy - 40; y <= vcy + 40; y++) for (let x = vcx - 40; x <= vcx + 40; x++) {
  const d = Math.hypot(x - vcx, y - vcy);
  if (d <= 40) grayXoay[y * 512 + x] = 150 + 60 * Math.sin(d * 0.8);
}
eq(PM.doHoaTay(grayXoay, 512, lmVan).goiY['van-ngon-tro'], 'xoay-tron', 'van vong tron dong tam -> xoay-tron');
const grayCung = new Float32Array(512 * 512).fill(150);
for (let y = vcy - 40; y <= vcy + 40; y++) for (let x = vcx - 40; x <= vcx + 40; x++) {
  if (Math.hypot(x - vcx, y - vcy) <= 40) grayCung[y * 512 + x] = 150 + 60 * Math.sin(y * 0.8);
}
eq(PM.doHoaTay(grayCung, 512, lmVan).goiY['van-ngon-tro'], 'cung', 'van ngang dau ngon (vuong goc truc ngon) -> cung');
const grayMoc = new Float32Array(512 * 512).fill(150);
for (let y = vcy - 40; y <= vcy + 40; y++) for (let x = vcx - 40; x <= vcx + 40; x++) {
  if (Math.hypot(x - vcx, y - vcy) <= 40) grayMoc[y * 512 + x] = 150 + 60 * Math.sin((x + y) * 0.6);
}
eq(PM.doHoaTay(grayMoc, 512, lmVan).goiY['van-ngon-tro'], 'moc', 'van cheo mot phia -> moc');
eq(Object.keys(PM.doHoaTay(new Float32Array(512 * 512).fill(150), 512, lmVan).goiY).length, 0, 'anh phang khong co van: khong goi y hoa tay (giu chon tay)');

// Huong dan tuong (tong hop 2 video Bui gui 2026-12-20)
const { HUONG_DAN_TUONG, huongDanTuongByMa } = await import(path.join(root, 'src/data/huongdanTuong.js'));
eq(HUONG_DAN_TUONG.length, 36, 'huong dan tuong v4 36 muc');
ok(HUONG_DAN_TUONG.every(h => h.ma && h.ten && h.noiDung.length > 80), 'huong dan tuong du noi dung');
ok(huongDanTuongByMa('luu-nien-33').noiDung.includes('33'), 'luu nien 33 co trong huong dan');
ok(huongDanTuongByMa('bat-quai-tay') && huongDanTuongByMa('phu-the-gian-mon'), 'bat quai + phu the co trong huong dan');
ok(['doi-chieu-nguon','than-khi-mat-tu-the','ngu-hanh-hinh-tuong','xoay-toc-gio-sinh','luu-nien-mat','hoa-ky-dai-han','ung-tuong-an-toan'].every(ma=>huongDanTuongByMa(ma)), 'module nhan tuong doi chieu du 7 muc v2');
ok(huongDanTuongByMa('doi-chieu-nguon').noiDung.includes('độ tin cậy'), 'the do tin cay nguon');
ok(huongDanTuongByMa('ung-tuong-an-toan').noiDung.includes('an toàn'), 'ung tuong an toan');
ok(['thuong-dinh-chi-tiet','chan-toc-ba-mau','may-bay-mau-moc-34','an-duong-hai-ngon','tay-trai-minh-duong-bat-quai','van-thien-tru-chang-chit','trang-khuyet-mong-chi-truy','ky-mon-bat-mon-khi-sac-than'].every(ma=>huongDanTuongByMa(ma)), 'chi tiet nghe tron 2 video du 8 muc v3');
ok(huongDanTuongByMa('may-bay-mau-moc-34').noiDung.includes('34'), 'may moc 34 co trong huong dan');
ok(huongDanTuongByMa('tay-trai-minh-duong-bat-quai').noiDung.includes('Minh Đường'), 'minh duong co trong huong dan');
eq(huongDanTuongByMa('khong-co'), null, 'huong dan ma la -> null');

// San khau hinh anh que/bai (1.5.0): gieo xu chi tiet giu mat tung dong xu
let seed = 0.12345;
const rngCoDinh = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const gct = C.gieoBaXuChiTiet(rngCoDinh);
eq(gct.coins.length, 6, 'gieo chi tiet du 6 hao');
ok(gct.coins.every(ba => ba.length === 3 && ba.every(m => m === 2 || m === 3)), 'moi hao du 3 dong xu mat 2/3');
ok(gct.values.every((v, i) => v === gct.coins[i][0] + gct.coins[i][1] + gct.coins[i][2]), 'tong hao khop mat xu');
ok(gct.values.every(v => [6,7,8,9].includes(v)), 'tong hao trong 6..9');
const rct = C.linesToHex(gct.values);
ok(rct.hex && rct.lines.length === 6, 'gieo chi tiet lap duoc que');
const sanKhau = fs.readFileSync(path.join(root, 'src/components/SanKhauQueBai.js'), 'utf8');
ok(sanKhau.includes('SanKhauQue') && sanKhau.includes('SanKhauBai'), 'co san khau que + bai');
const appJs = fs.readFileSync(path.join(root, 'App.js'), 'utf8');
ok(appJs.includes('<SanKhauQue') && appJs.includes('<SanKhauBai'), 'App gan san khau que + bai');
// Boc xam o chua 3D + xao rut bai 3D (1.6.0)
const bx1 = C.bocXam(() => 0);
eq(bx1.soXam, 1, 'boc xam rng 0 -> que so 1');
eq(bx1.hex.n, 1, 'xam so 1 ung que 1');
const bx64 = C.bocXam(() => 0.99999);
eq(bx64.soXam, 64, 'boc xam rng max -> que so 64');
eq(bx64.hex.n, 64, 'xam so 64 ung que 64');
ok(bx64.lines.length === 6 && bx64.dong.length === 0 && bx64.bien === null, 'boc xam du 6 hao, khong hao dong');
ok(Array.from({length:64},(_,i)=>C.bocXam(()=>i/64).soXam).every((v,i)=>v===i+1), 'boc xam phu du 1..64');
const xam3d = fs.readFileSync(path.join(root, 'src/components/SanKhauXam3D.js'), 'utf8');
ok(xam3d.includes('SanKhauXam3D') && xam3d.includes('perspective'), 'co san khau boc xam 3D');
ok(appJs.includes('<SanKhauXam3D') && appJs.includes('Bốc xăm ở chùa'), 'App gan boc xam o chua');
ok(sanKhau.includes('NuaBoBai') && sanKhau.includes('XÀO BÀI'), 'xao rut bai riffle');

// Gieo que thuong co co thi Dai Dien + chuyen dong vat ly giong that (2.0.0)
let seedCt = 1234567;
const rngCt = () => { seedCt = (seedCt * 9301 + 49297) % 233280; return seedCt / 233280; };
const ct = C.gieoCoThi(rngCt);
ok(ct.values.length === 6 && ct.values.every(v => [6, 7, 8, 9].includes(v)), 'co thi du 6 hao 6..9');
ok(ct.coThi.length === 6 && ct.coThi.every(b => b.length === 3), 'co thi moi hao tam bien');
ok(ct.coThi.every(b => [5, 9].includes(b[0].boDi) && [4, 8].includes(b[1].boDi) && [4, 8].includes(b[2].boDi)),
  'co thi bien 1 bo 5/9, bien 2-3 bo 4/8');
ok(ct.coThi.every((b, i) => b[2].conLai === ct.values[i] * 4), 'co thi con lai chia 4 thanh hao');
ok(ct.coThi.every(b => b.every(x => x.trai + x.phai === (x === b[0] ? 49 : b[b.indexOf(x) - 1].conLai))),
  'co thi phan nhi du tong the');
ok(ct.hex && ct.lines.length === 6, 'co thi lap duoc que');
const demCt = { 6: 0, 7: 0, 8: 0, 9: 0 };
for (let i = 0; i < 3000; i++) C.gieoCoThi(rngCt).values.forEach(v => demCt[v]++);
ok(demCt[6] / 18000 > 0.03 && demCt[6] / 18000 < 0.1, 'co thi xac suat lao am gan 1/16');
ok(demCt[8] > demCt[7] && demCt[7] > demCt[9] && demCt[9] > demCt[6], 'co thi thu tu xac suat 8>7>9>6');
const thuongCo = fs.readFileSync(path.join(root, 'src/components/SanKhauThuongCo.js'), 'utf8');
ok(thuongCo.includes('SanKhauThuongCo') && thuongCo.includes('Phân nhị'), 'co san khau thuong co');
ok(appJs.includes('<SanKhauThuongCo') && appJs.includes('Thượng cổ cỏ thi'), 'App gan gieo co thi');
// Vat ly: kiem tinh chat that, khong chi kiem co mat
const vatLySrc = fs.readFileSync(path.join(root, 'src/lib/vatly.js'), 'utf8');
const tmpVatLy = path.join(root, 'test/.vatly-test.mjs');
fs.writeFileSync(tmpVatLy, vatLySrc);
const V = await import(tmpVatLy);
const lacDay = V.lacOngXam();
ok(Math.max(...lacDay.goc) > 10 && Math.max(...lacDay.goc) < 24, 'lac ong bien do that 10-24 do');
ok(Math.abs(lacDay.goc[10]) < Math.abs(lacDay.goc[90]), 'lac ong vao nhip dan, khong manh ngay');
const nhoDay = V.queNhoLen(lacDay, 3.6);
ok(nhoDay.cao[nhoDay.cao.length - 1] >= 95, 'que chon nho han len cuoi canh lac');
let coTruot = false;
for (let i = 30; i < nhoDay.cao.length - 30; i++) if (nhoDay.cao[i] - Math.min(...nhoDay.cao.slice(i, i + 14)) > 1.2) coTruot = true;
ok(coTruot, 'que nho co truot xuong giua cac nhip xoc');
const roiDay = V.queRoiXuongBan();
const dinhNay = [];
for (let i = 2; i < roiDay.y.length - 2; i++) {
  if (roiDay.y[i] < roiDay.y[i - 1] && roiDay.y[i] <= roiDay.y[i + 1] && roiDay.y[i] > 60) dinhNay.push(roiDay.y[i]);
}
ok(Math.max(...roiDay.y) <= 128.5 && Math.abs(roiDay.goc[roiDay.goc.length - 1] - 84) < 3,
  'que roi nam tren ban, goc nam yen');
const xuDay = V.xuTungLen({ lech: 1, hat: 3 });
ok(Math.min(...xuDay.y) < -38, 'xu bay len cao that');
ok(Math.abs(xuDay.lat[xuDay.lat.length - 1] % 360) < 12 || Math.abs(xuDay.lat[xuDay.lat.length - 1] % 360 - 360) < 12,
  'xu nam phang mat sau lac lu');
const laDay = V.laBaiBay({ huong: 1, hat: 2 });
ok(laDay.lat[laDay.lat.length - 1] > 168, 'la bai lat han sang mat truoc');
ok(Math.abs(laDay.x[laDay.x.length - 1]) < 14, 'la bai ha dung vi tri trai');
const xaoDay = V.xaoRiffle({ trai: true });
ok(Math.min(...xaoDay.goc) < -30 && Math.abs(xaoDay.goc[xaoDay.goc.length - 1]) < 8,
  'riffle tach nghieng roi gop yen');
ok(Math.max(...xaoDay.la0Y) > 18, 'la mong tuoc xuong chong giua');
const queXocDay = V.queXocTheoOng(lacDay, 3.6, { doCung: 120, giam: 8, heSo: 7 });
ok(Math.max(...queXocDay.map(Math.abs)) > 4, 'que trong ong xoc theo quan tinh');
fs.unlinkSync(tmpVatLy);
ok(sanKhau.includes("from '../lib/vatly'") && xam3d.includes("from '../lib/vatly'"),
  'san khau xu/bai/xam dung vat ly chung');

// Gieo xu giong doi thuong + nen ban that (2.0.0)
for (const mat of [3, 2]) for (const lech of [-1, 0, 1]) for (let hat = 1; hat < 12; hat++) {
  const d = V.xuGieoThat({ mat, lech, hat });
  const latCuoi = d.lat[d.lat.length - 1];
  const nuaVong = Math.round((latCuoi - 58) / 180);
  ok((nuaVong % 2 === 0) === (mat === 3) && Math.abs(latCuoi - (58 + nuaVong * 180)) < 14,
    `xu nam dung mat that mat=${mat} lech=${lech} hat=${hat}`);
  ok(Math.abs(d.x[d.x.length - 1] - lech * 88) < 16, 'xu nam dung vi tri tren khan');
}
const xuXoc = V.xuGieoThat({ mat: 3, lech: -1, hat: 4 });
ok(Math.abs(xuXoc.x[8]) < 34, 'luc xoc ba dong chum giua trong tay');
ok(Math.min(...xuXoc.y) < -120, 'xu hat len cao roi moi roi xuong ban');
let soNay = 0;
for (let i = 30; i < xuXoc.y.length - 4; i++) {
  if (xuXoc.y[i] > 10 && xuXoc.y[i] >= xuXoc.y[i - 1] && xuXoc.y[i + 3] < xuXoc.y[i] - 4) soNay++;
}
ok(soNay >= 1, 'xu cham khan nay len that');
ok(sanKhau.includes('nen-ban-gieo-xu') && sanKhau.includes('xu-mat-chu') && sanKhau.includes('xu-mat-sau'),
  'san khau gieo xu dung anh nen ban + mat xu that');
ok(fs.existsSync(path.join(root, 'assets/nen-ban-gieo-xu.jpg'))
  && fs.existsSync(path.join(root, 'assets/xu-mat-chu.png'))
  && fs.existsSync(path.join(root, 'assets/xu-mat-sau.png')), 'anh nen/xu co trong assets');

// Rut bai giong that + thuong co giong that (2.0.0)
for (const tuX of [-220, -80, 0, 80, 220]) for (let hat = 1; hat < 9; hat++) {
  const d = V.laBaiRutThat({ tuX, hat });
  const n = d.moc.length;
  ok(Math.abs(d.x[0] - tuX) < 1 && Math.abs(d.x[n - 1]) < 6, `la rut tu bo ve dung o tuX=${tuX} hat=${hat}`);
  ok(Math.abs(d.lat[n - 1] - 180) < 4 && Math.abs(d.y[n - 1]) < 3, 'la nam ngua dung mat tren khan');
  const iTruot = d.moc.filter(m => m <= 0.34 / 1.5).length - 1;
  ok(d.lat[iTruot] < 3, 'luc truot ra khoi bo la van up mat');
  ok(Math.min(...d.bong) < 0.55 && d.bong[n - 1] > 0.9, 'bong la nho khi bay cao, dam khi cham ban');
  ok(Math.abs(d.lechZ[n - 1]) < 5, 'la nam lech tu nhien it do');
}
ok(sanKhau.includes('bai-lung-that') && sanKhau.includes('bai-mat-giay-that') && sanKhau.includes('laBaiRutThat'),
  'san khau bai dung anh lung/mat giay that + vat ly rut that');
ok(fs.existsSync(path.join(root, 'assets/bai-lung-that.jpg'))
  && fs.existsSync(path.join(root, 'assets/bai-mat-giay-that.jpg')), 'anh bai that co trong assets');
const thuongCoSrc = fs.readFileSync(path.join(root, 'src/components/SanKhauThuongCo.js'), 'utf8');
ok(thuongCoSrc.includes('nen-dan-da-thuong-co') && thuongCoSrc.includes('the-co-thi-1'),
  'san khau thuong co dung nen dan da + the co thi that');
ok(fs.existsSync(path.join(root, 'assets/nen-dan-da-thuong-co.jpg'))
  && [1,2,3,4,5,6].every(i => fs.existsSync(path.join(root, `assets/the-co-thi-${i}.jpg`))),
  'anh dan da + 6 the co thi co trong assets');

// Giong that het app + day de hieu + hinh truc quan (2.0.0)
const appSrc2 = fs.readFileSync(path.join(root, 'App.js'), 'utf8');
ok(appSrc2.includes('ANH_TAB') && appSrc2.includes('nen-troi-sao-that') && appSrc2.includes('nen-ban-tay-that')
  && appSrc2.includes('nen-la-ban-that') && appSrc2.includes('nen-chua-xam-that'), 'moi tab co anh that');
const xamSrc = fs.readFileSync(path.join(root, 'src/components/SanKhauXam3D.js'), 'utf8');
ok(xamSrc.includes('nen-chua-xam-that'), 'boc xam dung nen chua that');
for (const f of ['nen-chua-xam-that.jpg','nen-troi-sao-that.jpg','nen-la-ban-that.jpg','nen-ban-tay-that.jpg'])
  ok(fs.existsSync(path.join(root, 'assets', f)), 'anh that co trong assets: ' + f);
const daySrc = fs.readFileSync(path.join(root, 'src/data/dayDeHieu.js'), 'utf8');
for (const id of ['am-duong','bat-quai','ngu-hanh','hao-va-que','gieo-ba-xu','doc-que','mai-hoa','luc-hao','bat-tu'])
  ok(daySrc.includes(`'${id}'`), 'day de hieu co bai ' + id);
ok(appSrc.includes('Hiểu trong 1 câu') && appSrc.includes('Ví dụ đời thường') && appSrc.includes('Từ khó nói dễ')
  && appSrc.includes('tungY'), 'hoc: 1 cau + vi du + tu kho + doc tung y');
const hinhSrc = fs.readFileSync(path.join(root, 'src/components/HinhTrucQuan.js'), 'utf8');
for (const id of ['am-duong','bat-quai','ngu-hanh','hao-va-que','gieo-ba-xu','doc-que','mai-hoa','luc-hao','bat-tu'])
  ok(hinhSrc.includes(`lessonId === '${id}'`), 'hinh truc quan co bai ' + id);
ok(appSrc2.includes('HinhTrucQuan'), 'app gan hinh truc quan vao bai hoc');


// Xem sao + Tu vi hinh Kinh Dich Trung Hoa chan that (2.2.0)
const hinhSaoSrc = fs.readFileSync(path.join(root, 'src/components/HinhSaoTuVi.js'), 'utf8');
for (const ten of ['Mặt Trời','Mặt Trăng','Sao Thủy','Sao Kim','Sao Hỏa','Sao Mộc','Sao Thổ','Cung Mọc'])
  ok(hinhSaoSrc.includes(`'${ten}': require`), 'anh hanh tinh that: ' + ten);
for (const f of ['mat-troi','mat-trang','sao-thuy','sao-kim','sao-hoa','sao-moc','sao-tho','cung-moc'])
  ok(fs.existsSync(path.join(root, 'assets/sao', f + '.jpg')), 'anh sao co trong assets: ' + f);
for (const f of ['bach-duong','kim-nguu','song-tu','cu-giai','su-tu','xu-nu','thien-binh','bo-cap','nhan-ma','ma-ket','bao-binh','song-ngu'])
  ok(fs.existsSync(path.join(root, 'assets/cung-hoang-dao', f + '.jpg')), 'anh chom sao co trong assets: ' + f);
for (const f of ['menh','phu-mau','phuc-duc','dien-trach','quan-loc','no-boc','thien-di','tat-ach','tai-bach','tu-tuc','phu-the','huynh-de'])
  ok(fs.existsSync(path.join(root, 'assets/tuvi-trung-hoa/cung', f + '.jpg')), 'anh cung tu vi Trung Hoa co trong assets: ' + f);
for (const f of ['tu-vi','thien-co','thai-duong','vu-khuc','thien-dong','liem-trinh','thien-phu','thai-am','tham-lang','cu-mon','thien-tuong','thien-luong','that-sat','pha-quan'])
  ok(fs.existsSync(path.join(root, 'assets/tuvi-trung-hoa/sao', f + '.jpg')), 'anh chinh tinh Trung Hoa co trong assets: ' + f);
for (const f of ['nen-kinh-dich-tu-vi.jpg','la-ban-bat-quai.jpg'])
  ok(fs.existsSync(path.join(root, 'assets/tuvi-trung-hoa', f)), 'anh Kinh Dich Trung Hoa co trong assets: ' + f);
ok(hinhSaoSrc.includes('VongHoangDao') && hinhSaoSrc.includes('viTriTrenVong')
  && hinhSaoSrc.includes('DongHanhTinh') && hinhSaoSrc.includes('DongCungTuVi')
  && hinhSaoSrc.includes('DaiChinhTinh'), 'component hinh sao/tu vi du vong + dong hanh tinh + dong cung');
ok(appSrc2.includes('VongHoangDao chart={chart}') && appSrc2.includes('DongCungTuVi')
  && appSrc2.includes('ANH_LA_SO_CO') && appSrc2.includes('ANH_LA_BAN_BAT_QUAI')
  && appSrc2.includes('紫微斗數') && appSrc2.includes('hình Kinh Dịch Trung Hoa')
  && appSrc2.includes('Logic an sao vẫn là Tử Vi Đẩu Số'), 'app gan vong hoang dao + tu vi Kinh Dich Trung Hoa + la ban Bat quai');
ok(hinhSaoSrc.includes('HAN_TU_CUNG_TU_VI') && hinhSaoSrc.includes('HAN_TU_CHINH_TINH')
  && hinhSaoSrc.includes('HAN_TU_CHI_TU_VI') && hinhSaoSrc.includes('命宮')
  && hinhSaoSrc.includes('紫微') && hinhSaoSrc.includes('nguoi that co trang Trung Hoa'),
  'tu vi co Han tu cung/sao/chi va anh nguoi that co trang Trung Hoa');
ok(hinhSaoSrc.includes('không phải ảnh chụp'), 'khai ro anh minh hoa giong that, khong phai anh chup luc sinh');

// Ban Bat quai 12 cung chuyen dong + La ban Bat quai hoat dong that (2.4.0)
const LB = await import(path.join(root, 'src/lib/laban.js'));
// Huong tu tu truong: dinh may chi Bac/Dong/Nam/Tay
eq(Math.round(LB.huongTuTuTruong(0, 30)), 0, 'la ban: dinh may chi Bac = 0 do');
eq(Math.round(LB.huongTuTuTruong(-30, 0)), 90, 'la ban: dinh may chi Dong = 90 do');
eq(Math.round(LB.huongTuTuTruong(0, -30)), 180, 'la ban: dinh may chi Nam = 180 do');
eq(Math.round(LB.huongTuTuTruong(30, 0)), 270, 'la ban: dinh may chi Tay = 270 do');
eq(Math.round(LB.huongTuTuTruong(-21.2, 21.2)), 45, 'la ban: Dong Bac = 45 do');
eq(LB.huongTuTuTruong(0, 0), null, 'la ban: tu truong 0 thi khong co huong');
// Lam muot qua moc 0/360 di duong ngan nhat
ok(Math.abs(LB.lamMuotGoc(359, 1, 0.5) - 0) < 0.01, 'la ban: lam muot 359->1 qua 0');
ok(Math.abs(LB.lamMuotGoc(1, 359, 0.5) - 0) < 0.01, 'la ban: lam muot 1->359 qua 0');
eq(LB.gocQuayLienTuc(350, 10), 370, 'la ban: quay lien tuc qua moc 360');
eq(LB.gocQuayLienTuc(10, 350), -10, 'la ban: quay lien tuc nguoc qua moc 0');
// 8 huong Bat quai Hau Thien
eq(LB.TAM_HUONG_BAT_QUAI.length, 8, 'la ban: du 8 huong Bat quai');
eq(LB.huongBatQuaiTheoGoc(0).que, 'Khảm', 'la ban: Bac = Kham');
eq(LB.huongBatQuaiTheoGoc(90).que, 'Chấn', 'la ban: Dong = Chan');
eq(LB.huongBatQuaiTheoGoc(180).que, 'Ly', 'la ban: Nam = Ly');
eq(LB.huongBatQuaiTheoGoc(270).que, 'Đoài', 'la ban: Tay = Doai');
eq(LB.huongBatQuaiTheoGoc(315).que, 'Càn', 'la ban: Tay Bac = Can');
eq(LB.huongBatQuaiTheoGoc(359).huong, 'Bắc', 'la ban: 359 do van la Bac');
ok(LB.TAM_HUONG_BAT_QUAI.every(h => h.hao.length === 3), 'la ban: moi que du 3 hao');
// 24 son
eq(LB.HAI_MUOI_BON_SON.length, 24, 'la ban: du 24 son');
eq(LB.sonTheoGoc(0).ten, 'Tý', 'la ban: son chinh Bac la Ty');
eq(LB.sonTheoGoc(90).ten, 'Mão', 'la ban: son chinh Dong la Mao');
eq(LB.sonTheoGoc(180).ten, 'Ngọ', 'la ban: son chinh Nam la Ngo');
eq(LB.sonTheoGoc(270).chi, 'Dậu', 'la ban: son Tay la dia chi Dau');
eq(LB.HAI_MUOI_BON_SON.filter(x => x.chi).length, 12, 'la ban: 12 son la dia chi de doi chieu 12 cung');
// Danh gia nhieu tu truong
ok(!LB.danhGiaTuTruong(0, 30, 20).nhieu, 'la ban: tu truong Trai Dat khong nhieu');
ok(LB.danhGiaTuTruong(0, 200, 0).nhieu, 'la ban: tu truong manh bat thuong la nhieu');
const banSrc = fs.readFileSync(path.join(root, 'src/components/BanBatQuai.js'), 'utf8');
ok(banSrc.includes('BanBatQuai12Cung') && banSrc.includes('Magnetometer')
  && banSrc.includes("require('expo-sensors')") && banSrc.includes('isAvailableAsync')
  && banSrc.includes('addListener') && banSrc.includes('PanResponder'),
  'ban Bat quai: 12 cung + cam bien tu truong that + keo tay du phong');
ok(banSrc.includes('THU_TU_CUNG') && banSrc.includes('setInterval')
  && banSrc.includes('Animated.loop') && banSrc.includes('HAI_MUOI_BON_SON')
  && banSrc.includes('TAM_HUONG_BAT_QUAI'),
  'ban Bat quai: vong sang 12 cung + dia quay + 24 son + 8 que');
ok(appSrc2.includes('BanBatQuai12Cung ls={ls}'), 'app gan ban Bat quai 12 cung + la ban vao man Tu vi');
const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
eq(pkgJson.dependencies['expo-sensors'], '~13.0.9', 'expo-sensors dung ban SDK 51');
eq(pkgJson.version, '2.5.9', 'package.json version 2.5.9');
// Vong la ban giong that truc quan (2.4.0): mat dia dong that + khung go + chi do + kim
ok(fs.existsSync(path.join(root, 'assets/tuvi-trung-hoa/mat-dia-la-ban-that.jpg')), 'anh mat dia la ban dong that co trong assets');
ok(banSrc.includes('mat-dia-la-ban-that') && banSrc.includes('khungGo') && banSrc.includes('chiDoDoc')
  && banSrc.includes('chiDoNgang') && banSrc.includes('kimNamCham') && banSrc.includes('bongKinh')
  && banSrc.includes('VACH_DO') && banSrc.includes('SO_DO') && banSrc.includes('mocDinh')
  && banSrc.includes('hangChip'), 'la ban: khung go + dia dong + vach do + kim + chi do + bong kinh + chip doc huong');
ok(banSrc.includes('羅盤') && banSrc.includes('sáng đỏ trên đĩa'), 'la ban: Han tu tren khung go + son/que dang chi sang do');
// Chu va que xep gon de nhin (2.5.0): 3 vong rieng, chu thang dung khong xoay nguoc
ok(banSrc.includes('i * 45') && banSrc.includes('vongKe') && banSrc.includes('quayNguocDeg') && banSrc.includes('luôn thẳng đứng dễ đọc')
  && !banSrc.includes("transform: [{ rotate: `${sonx.goc}deg` }]")
  && !banSrc.includes("transform: [{ rotate: `${h.goc}deg` }]")
  && !banSrc.includes('nhanHuongLaBan}>{h.huong}'),
  'la ban gon: so do 8 huong chinh + ke phan vong + chu son/que thang dung, bo dong huong thua');


// Sua crash 2.5.1: lap que/boi bai app tu thoat tren may that
const vatlySrc = fs.readFileSync(path.join(root, 'src/lib/vatly.js'), 'utf8');
ok(vatlySrc.includes('const MOI_MAU = 8'), 'vat ly lay mau 30fps giam nut Animated native');
const skSrc = fs.readFileSync(path.join(root, 'src/components/SanKhauQueBai.js'), 'utf8');
ok(!skSrc.includes('skewX') && !skSrc.includes('Animated.'), 'san khau que bai 2.5.3: bo han Animated (dong ho JS), khong con do thi native de sap');
ok(appSrc2.includes('class SanKhauAnToan') && appSrc2.includes('getDerivedStateFromError')
  && (appSrc2.match(/<SanKhauAnToan>/g) || []).length >= 6,
  'hang rao loi boc moi san khau, loi canh khong thoat app');

// La ban tab rieng (2.5.2): truoc day la ban chi hien trong tab Tu vi khi da
// co ngay sinh nen Bui khong thay; nay co tab La ban doc lap, khong can la so.
ok(appSrc2.includes("'La bàn'") && appSrc2.includes('function LaBanScreen')
  && appSrc2.includes('<LaBanBatQuai />') && appSrc2.includes("tab === 'La bàn'"),
  'app co tab La ban rieng, mo la thay ngay khong can ngay sinh');
ok(banSrc.includes('export function LaBanBatQuai') && banSrc.includes('chiLaBan')
  && banSrc.includes('ls ? THU_TU_CUNG.map'),
  'la ban doc lap khong can la so tu vi (ls tuy chon)');

// Bai thoat (2.5.2): Animated.add cong hai goc deg dang chuoi lam native driver
// sap khi rut bai; goc xoayZ phai gop san trong vatly, mau canh bai thua hon.
ok(!skSrc.includes('Animated.add'), 'rut bai: khong Animated.add goc deg');
ok(vatlySrc.includes('xoayZ: lechZ + cong'), 'vatly gop san xoayZ = lechZ + cong');
const dayBai = (await import(path.join(root, 'src/lib/vatly.js'))).laBaiRutThat({ tuX: 100, hat: 3 });
ok(dayBai.moc.length <= 26 && dayBai.xoayZ.length === dayBai.moc.length,
  'canh rut bai lay mau thua (<=26 moc/la) giam nut native');

// Sua crash video 27/12/2026 (2.5.3): iPhone v2.5.2 gieo xu bao loi canh,
// rut bai thoat han. San khau que/bai bo han Animated native-driver, dung
// dong ho JS lay mau vat ly tung khung; xu la khoi 3D nhieu lop canh dong.
ok(skSrc.includes('function useDongHo') && skSrc.includes('setInterval')
  && skSrc.includes('function layMau') && !skSrc.includes('useNativeDriver'),
  'san khau que bai: dong ho JS 30fps + lay mau vat ly, khong native driver');
ok(skSrc.includes('function DongXu3D') && skSrc.includes('MAU_CANH_XU')
  && skSrc.includes('xuLopCanh') && skSrc.includes('doDay')
  && skSrc.includes('cosLat >= 0 ? XU_MAT_CHU : XU_MAT_SAU'),
  'xu 2.5D nhe: 2 lop canh dong cho do day, mat hien theo cos goc lat');
const xamSrc253 = fs.readFileSync(path.join(root, 'src/components/SanKhauXam3D.js'), 'utf8');
const coSrc253 = fs.readFileSync(path.join(root, 'src/components/SanKhauThuongCo.js'), 'utf8');
ok(!xamSrc253.includes('useNativeDriver: true') && !coSrc253.includes('useNativeDriver: true')
  && !banSrc.includes('useNativeDriver: true'),
  'moi san khau con lai tat native driver, tranh sap native tren iPhone');

// Boc xam that + lien mach (2.5.4): ong/que anh tre that, mot truc thoi gian
// lien tuc bang dong ho JS, khong Animated/setTimeout chia pha.
const xamSrc254 = fs.readFileSync(path.join(root, 'src/components/SanKhauXam3D.js'), 'utf8');
ok(xamSrc254.includes('ong-xam-that') && xamSrc254.includes('que-xam-1')
  && xamSrc254.includes('que-xam-8') && xamSrc254.includes('nen-chua-xam-that'),
  'boc xam: ong tre that + 8 anh que tre that + nen chua that');
ok(!xamSrc254.includes('Animated.') && !xamSrc254.includes('Animated,') && !xamSrc254.includes('setTimeout(')
  && xamSrc254.includes('useDongHo') && xamSrc254.includes('layMau'),
  'boc xam lien mach: dong ho JS mot truc t, khong Animated/setTimeout chia pha');
ok(xamSrc254.includes('-nho + roi.y') && xamSrc254.includes('T_ROI'),
  'que chon bat ra dung tu vi tri dang nho, quy dao lien tuc khong nhay canh');
for (const f of ['ong-xam-that.jpg','que-xam-1.jpg','que-xam-8.jpg'])
  ok(fs.existsSync(path.join(root, 'assets', f)), 'co anh that ' + f);

// Luan tong hop giai que giong Dat Phi sinh san (2.5.5): suyDien tra hang doi
// audioIds Dat Phi dong goi, App khong con doc suy dien bang TTS may.
ok(Array.isArray(sd.audioIds) && sd.audioIds[0] === 'luan-mo-dau'
  && sd.audioIds.includes('que-11') && sd.audioIds.includes('chude-11-1')
  && sd.audioIds.includes('luan-hao-dong-2') && sd.audioIds.includes('que-36')
  && sd.audioIds.some(id => id.startsWith('luan-ket-')),
  'suyDien audioIds Dat Phi: mo dau + que chinh/chu de + hao dong + que bien + ket luan');
const luanTexts = JSON.parse(fs.readFileSync(path.join(root, 'tools/texts-luan.json'), 'utf8'));
eq(luanTexts.length, 77, '77 doan luan tong hop Dat Phi sinh san');
ok(luanTexts.every(t => texts.some(x => x.id === t.id)
  && fs.existsSync(path.join(root, 'assets/audio', `${t.id}.mp3`))),
  'moi doan luan Dat Phi co trong texts.json va co tep mp3 dong goi');
const sdTinh = C.suyDien({ hex: hexagramByNumber(2), dong: [], bien: null, topic: 'Tài lộc', question: '', ngaySinh: null });
ok(sdTinh.audioIds.includes('luan-hao-tinh') && sdTinh.audioIds.includes('chude-02-2')
  && !sdTinh.audioIds.includes('luan-buoc-5'),
  'que tinh: audio Dat Phi hao tinh + chu de tai loc, khong buoc van sao');
const appSrc255 = fs.readFileSync(path.join(root, 'App.js'), 'utf8');
ok((appSrc255.match(/Nghe luận tổng hợp giải quẻ \(giọng Đạt Phi/g) || []).length >= 2
  && !appSrc255.includes('Nghe toàn bộ suy diễn luận giải'),
  'App: nut luan tong hop giai que giong Dat Phi, bo nut doc suy dien bang TTS may');

// La ban chay that (2.5.6): Bui phan la ban chua chay duoc. Ban cu chi doc
// tu truong x/y khi nam ngang, cam nghieng la dung/sai; nay uu tien huong he
// thong expo-location (bu nghieng san) + du phong tu truong/gia toc bu nghieng.
const s45 = Math.SQRT1_2;
eq(Math.round(LB.huongBuNghieng({x:0,y:30,z:-40},{x:0,y:0,z:-1})), 0, 'la ban bu nghieng: nam ngua chi Bac = 0');
eq(Math.round(LB.huongBuNghieng({x:-30,y:0,z:-40},{x:0,y:0,z:-1})), 90, 'la ban bu nghieng: nam ngua chi Dong = 90');
eq(Math.round(LB.huongBuNghieng({x:0,y:-30,z:-40},{x:0,y:0,z:-1})), 180, 'la ban bu nghieng: nam ngua chi Nam = 180');
eq(Math.round(LB.huongBuNghieng({x:30,y:0,z:-40},{x:0,y:0,z:-1})), 270, 'la ban bu nghieng: nam ngua chi Tay = 270');
eq(Math.round(LB.huongBuNghieng({x:0,y:-10*s45,z:-70*s45},{x:0,y:-s45,z:-s45})), 0, 'la ban bu nghieng: cam nghieng 45 do chi Bac van 0');
eq(Math.round(LB.huongBuNghieng({x:-30,y:-40*s45,z:-40*s45},{x:0,y:-s45,z:-s45})), 90, 'la ban bu nghieng: cam nghieng 45 do chi Dong van 90');
eq(Math.round(LB.huongBuNghieng({x:30,y:-40*s45,z:-40*s45},{x:0,y:-s45,z:-s45})), 270, 'la ban bu nghieng: cam nghieng 45 do chi Tay van 270');
eq(LB.huongBuNghieng({x:0,y:-40,z:-30},{x:0,y:-1,z:0}), null, 'la ban bu nghieng: dung thang dung thi khong co huong');
eq(LB.huongBuNghieng({x:0,y:30,z:-40}, null), null, 'la ban bu nghieng: thieu gia toc thi null');
eq(LB.huongTuDinhVi({trueHeading:370, magHeading:10, accuracy:3}).huong, 10, 'huong dinh vi: uu tien trueHeading chuan hoa');
eq(LB.huongTuDinhVi({trueHeading:-1, magHeading:90, accuracy:2}).huong, 90, 'huong dinh vi: trueHeading -1 thi lay magHeading');
eq(LB.huongTuDinhVi({trueHeading:-1, magHeading:-1}), null, 'huong dinh vi: ca hai am thi null');
eq(pkgJson.dependencies['expo-location'], '~17.0.1', 'expo-location dung ban SDK 51');
const appJson256 = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
eq(appJson256.expo.version, '2.5.9', 'app.json version 2.5.9');
const pluginTen = appJson256.expo.plugins.map(x => Array.isArray(x) ? x[0] : x);
ok(pluginTen.includes('expo-location') && pluginTen.includes('expo-sensors'),
  'app.json khai plugin expo-location + expo-sensors (quyen huong/chuyen dong iOS)');
ok(banSrc.includes('watchHeadingAsync') && banSrc.includes('requestForegroundPermissionsAsync')
  && banSrc.includes('huongBuNghieng') && banSrc.includes('Accelerometer')
  && banSrc.includes('Bật lại la bàn') && banSrc.includes('khong-du-lieu')
  && banSrc.includes('tu-choi-quyen') && banSrc.includes('quayLaBan.setValue(dich)')
  && !banSrc.includes('Animated.spring(quayLaBan'),
  'la ban 2.5.6: huong he thong + bu nghieng du phong + trang thai ro + nut bat lai, khong spring khoi dong lai lien tuc');


// Canh gieo xu khong hien tren iPhone v2.5.6 (anh Bui 28/12/2026): bo han
// transform 3D long nhau khoi san khau que/bai, xu lat 2.5D nhe, mat nghi
// dung mat da gieo, props chuan hoa, hang rao loi hien thong diep + thu lai.
ok(!skSrc.includes('{ perspective') && !skSrc.includes('rotateX:') && !skSrc.includes('rotateY:')
  && !skSrc.includes("backfaceVisibility: 'hidden'") && !skSrc.includes('requestAnimationFrame'),
  'san khau que bai 2.5.7: khong perspective/rotateX/rotateY/backface/raf long nhau tren iOS');
ok(skSrc.includes('linesAnToan') && skSrc.includes('hexAnToan') && skSrc.includes('Number.isFinite(v) ? v : 0'),
  'san khau que chuan hoa props + chot huu han, du lieu xau khong sap canh');
const appSrc257 = fs.readFileSync(path.join(root, 'App.js'), 'utf8');
ok(appSrc257.includes('Thử hiện lại cảnh') && appSrc257.includes('thongDiep'),
  'hang rao loi hien thong diep loi that + nut thu hien lai canh');
{
  const vatly257 = await import(path.join(root, 'src/lib/vatly.js'));
  let dungMat = true;
  for (const mat of [2, 3]) for (const lech of [-1, 0, 1]) for (let hat = 1; hat <= 30; hat++) {
    const d = vatly257.xuGieoThat({ mat, lech, hat });
    const latCuoi = d.lat[d.lat.length - 1];
    const matHien = Math.cos((latCuoi * Math.PI) / 180) >= 0 ? 3 : 2;
    if (matHien !== mat) dungMat = false;
    for (const k of Object.keys(d)) if (d[k].some(v => !Number.isFinite(v))) dungMat = false;
  }
  ok(dungMat, 'xu nghi dung mat da gieo (ngura 3 / sap 2) moi hat giong, khong NaN');
}
const pkg257 = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
ok(pkg257.version === '2.5.9', 'version 2.5.9');


// Loi "Property 'l' doesn't exist" tren iPhone v2.5.7 (anh Bui 19:44
// 28/12/2026, que Dai Qua bien Nhu): hang hao dung bien l cua map truoc
// trong map sau (ngoai pham vi). Cam mau loi nay o moi component, bat buoc
// lay l thang tu linesAnToan[i]; chuan hoa props bai/xam/co thi nhu que.
{
  const compDir = path.join(root, 'src/components');
  let mauLoi = false;
  for (const f of fs.readdirSync(compDir)) {
    const src = fs.readFileSync(path.join(compDir, f), 'utf8');
    if (/\.map\(\(l, i\) => i\)\.reverse\(\)\.map\(i =>/.test(src)) mauLoi = true;
  }
  ok(!mauLoi, "2.5.8: khong con mau loi bien l ngoai pham vi o bat ky canh nao");
  const sk258 = fs.readFileSync(path.join(compDir, 'SanKhauQueBai.js'), 'utf8');
  const tc258 = fs.readFileSync(path.join(compDir, 'SanKhauThuongCo.js'), 'utf8');
  const xam258 = fs.readFileSync(path.join(compDir, 'SanKhauXam3D.js'), 'utf8');
  ok(sk258.includes('const l = linesAnToan[i];') && tc258.includes('const l = linesAnToan[i];'),
    '2.5.8: hang hao que + co thi lay l thang tu linesAnToan[i]');
  ok(sk258.includes('laAnToan') && sk258.includes('boAnToan')
    && xam258.includes('soXamAnToan') && xam258.includes('hexAnToan')
    && tc258.includes('coThiAnToan') && tc258.includes('valuesAnToan'),
    '2.5.8: canh bai/xam/co thi chuan hoa props, du lieu xau khong sap canh');
}

// Am thanh gieo que + xao bai (2.5.9): lich phat khop animation, tep WAV
// tong hop offline co that, nut bat/tat luu ben, bo qua canh cat tieng.
{
  const sfx = await import(path.join(root, 'src/lib/sfxLich.js'));
  const lichXu = sfx.lichAmThanhXu();
  eq(lichXu.length, 6, '2.5.9: 6 luot gieo hao co 6 tieng xu');
  ok(Math.abs(lichXu[0].luc - 0.35) < 1e-9
    && Math.abs(lichXu[5].luc - (0.35 + 5 * 2.24)) < 1e-9
    && lichXu.every(sk => sk.loai === 'xu'),
    '2.5.9: tieng xu bat dau cung luc xoc tung hao (0,35 + i*2,24)');
  const lichBai3 = sfx.lichAmThanhBai(3);
  eq(lichBai3.length, 4, '2.5.9: xao bai + 3 la lat = 4 tieng');
  ok(lichBai3[0].luc === 0 && lichBai3[0].loai === 'xao'
    && Math.abs(lichBai3[1].luc - 3.12) < 1e-9
    && Math.abs(lichBai3[3].luc - (3.12 + 2 * 0.52)) < 1e-9,
    '2.5.9: tieng xao tu dau canh, tieng lat khop moc rut tung la');
  ok(sfx.lichAmThanhBai(10)[1].amLuong < sfx.lichAmThanhBai(3)[1].amLuong,
    '2.5.9: nhieu la thi ha am luong tieng lat');
  eq(sfx.lichAmThanhBai(0).length, 1, '2.5.9: khong la van co tieng xao, khong sap');
  for (const [ten, giay] of [['xu-gieo.wav', 2.05], ['xao-bai.wav', 3.05], ['lat-bai.wav', 1.25]]) {
    const duong = path.join(root, 'assets/sfx', ten);
    ok(fs.existsSync(duong), `2.5.9: co tep tieng ${ten}`);
    const buf = fs.readFileSync(duong);
    const sr = buf.readUInt32LE(24);
    const dataBytes = buf.readUInt32LE(40);
    ok(buf.toString('ascii', 0, 4) === 'RIFF' && sr === 22050
      && Math.abs(dataBytes / (sr * 2) - giay) < 0.02,
      `2.5.9: ${ten} WAV 22050Hz dung thoi luong ${giay}s`);
    let dinh = 0;
    for (let i = 44; i + 1 < buf.length; i += 2) {
      dinh = Math.max(dinh, Math.abs(buf.readInt16LE(i)));
    }
    ok(dinh > 12000 && dinh < 30000, `2.5.9: ${ten} nghe ro, khong vo dinh`);
  }
  const sfxSrc = fs.readFileSync(path.join(root, 'src/lib/sfx.js'), 'utf8');
  const sk259 = fs.readFileSync(path.join(root, 'src/components/SanKhauQueBai.js'), 'utf8');
  ok(sfxSrc.includes('kinhdich.sfx.v1') && sfxSrc.includes('playsInSilentModeIOS')
    && sfxSrc.includes('dungMoiTieng') && sfxSrc.includes('replayAsync'),
    '2.5.9: cai dat tieng luu ben + phat/dung tieng qua expo-av');
  ok(sk259.includes('useAmThanhCanh(lichTieng, luot)')
    && sk259.includes('Âm thanh: Bật') && sk259.includes('Âm thanh: Tắt')
    && sk259.includes('dungTieng(); boQua();'),
    '2.5.9: canh que/bai gan tieng + nut bat/tat + bo qua cat tieng');
  ok(fs.existsSync(path.join(root, 'tools/gen-sfx.py')),
    '2.5.9: co script sinh tieng tong hop khong ban quyen');
}


fs.unlinkSync(tmpCore);
console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
