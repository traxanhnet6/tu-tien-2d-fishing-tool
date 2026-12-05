// Test logic thuần (không cần máy thật): chia cảnh, chú thích, phong cách.
import { splitScript, buildShots, captionChunks, estimateSeconds } from '../src/lib/shots.js';
import { STYLES, STYLE_IDS } from '../src/lib/styles.js';

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.log('FAIL:', name); }
}

// Chia kịch bản
const s = splitScript('Câu một. Câu hai!\nCâu ba? Câu bốn…');
ok(s.length === 4, 'splitScript 4 câu');
ok(splitScript('').length === 0, 'splitScript rỗng');

// Dựng cảnh: hook đầu, pivot ~70%, payoff cuối
const shots = buildShots('Một. Hai. Ba. Bốn. Năm. Sáu. Bảy. Tám. Chín. Mười.', 'stickman');
ok(shots.length === 10, 'buildShots 10 cảnh');
ok(shots[0].hook === true && shots[0].effect === 'flash', 'cảnh đầu là hook + flash');
ok(shots.some((x) => x.pivot), 'có cảnh pivot');
ok(shots[shots.length - 1].payoff === true, 'cảnh cuối payoff');
ok(shots.every((x) => x.estSec >= 1.2), 'thời lượng ước lượng >= 1.2s');

// Chú thích nguyên văn, <=64 ký tự
const chunks = captionChunks('Đây là một câu rất dài để kiểm tra việc cắt chú thích thành nhiều dòng nhỏ mà vẫn giữ nguyên văn không đổi chữ nào cả nhé bạn ơi');
ok(chunks.every((c) => c.length <= 64), 'chú thích <=64 ký tự');
ok(chunks.join(' ') === 'Đây là một câu rất dài để kiểm tra việc cắt chú thích thành nhiều dòng nhỏ mà vẫn giữ nguyên văn không đổi chữ nào cả nhé bạn ơi', 'chú thích giữ nguyên văn');
ok(captionChunks('').length === 1, 'chú thích rỗng vẫn có 1 dòng');

// Phong cách: đủ 5 phong cách Lộc + cổ trang + blueprint + bản đồ
for (const id of ['emerald', 'ember', 'arctic', 'sakura', 'retro', 'cotrang', 'blueprint', 'maps']) {
  ok(!!STYLES[id], 'có phong cách ' + id);
  ok(STYLES[id] && STYLES[id].sky.length >= 2 && STYLES[id].rim && STYLES[id].figure, 'phong cách ' + id + ' đủ màu');
}
ok(STYLE_IDS.length === 8, 'tổng 8 phong cách');

// Ước lượng giây
ok(estimateSeconds('một hai ba bốn năm sáu bảy tám chín mười mười một mười hai mười ba') > 4, 'câu dài ước lượng lâu hơn');

console.log(pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
