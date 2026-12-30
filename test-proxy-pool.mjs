// test-proxy-pool.mjs — kiểm offline hồ proxy PC v11:
// - parseProxyList: phân tích danh sách proxy riêng nhiều dòng (khử trùng, bỏ dòng lỗi)
// - findLiveProxies: ưu tiên danh sách riêng trước proxy công khai; mỗi acc một
//   proxy KHÁC nhau; tôn trọng excludeKeys (proxy acc khác đang dùng).
// Dùng testFn giả (không chạm mạng) + candidates tiêm vào.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Pool = require('./proxy-pool.js');

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name); }
}

// --- parseProxyList ---
const list = Pool.parseProxyList([
  'socks5://1.2.3.4:1080',
  'http://user:pass@5.6.7.8:8080',
  '9.9.9.9:3128',
  'socks5://1.2.3.4:1080', // trùng
  'dòng rác không phải proxy',
  '',
  'http://bad:99999', // cổng ngoài khoảng
].join('\n'));
check('parseProxyList: 3 proxy hợp lệ', list.length === 3);
check('parseProxyList: socks5 đúng', list[0].scheme === 'socks5' && list[0].host === '1.2.3.4' && list[0].port === 1080);
check('parseProxyList: http có user/pass', list[1].scheme === 'http' && list[1].user === 'user' && list[1].pass === 'pass');
check('parseProxyList: dòng không scheme = http mặc định', list[2].scheme === 'http' && list[2].host === '9.9.9.9');

// --- findLiveProxies: ưu tiên danh sách riêng ---
// testFn giả: proxy nào host kết thúc .1/.2/.3 sống (độ trễ theo số cuối), còn lại chết.
const fakeTest = async (p) => {
  const last = Number(p.host.split('.').pop());
  return (last >= 1 && last <= 3) ? last * 100 : null;
};
const custom = Pool.parseProxyList('socks5://10.0.0.1:1080\nsocks5://10.0.0.2:1080\nsocks5://10.0.0.9:1080'); // .9 chết
const free = Pool.parseProxyList('http://20.0.0.1:8080\nhttp://20.0.0.2:8080\nhttp://20.0.0.3:8080');

const r1 = await Pool.findLiveProxies(2, { custom, candidates: free, testFn: fakeTest, skipExitIp: true });
check('findLiveProxies(2): đủ 2 proxy', r1.length === 2);
check('findLiveProxies(2): cả 2 từ danh sách riêng', r1.every((r) => r.proxy.host.startsWith('10.')));
check('findLiveProxies(2): 2 proxy khác nhau', Pool.proxyKey(r1[0].proxy) !== Pool.proxyKey(r1[1].proxy));
check('findLiveProxies(2): nhanh nhất trước', r1[0].latencyMs <= r1[1].latencyMs);

const r2 = await Pool.findLiveProxies(4, { custom, candidates: free, testFn: fakeTest, skipExitIp: true });
check('findLiveProxies(4): đủ 4 (2 riêng + 2 công khai)', r2.length === 4);
check('findLiveProxies(4): danh sách riêng đứng trước', r2[0].proxy.host.startsWith('10.') && r2[1].proxy.host.startsWith('10.'));
check('findLiveProxies(4): không trùng key nào', new Set(r2.map((r) => Pool.proxyKey(r.proxy))).size === 4);

// --- excludeKeys: proxy acc khác đang dùng bị loại ---
const usedKey = Pool.proxyKey(custom[0]); // 10.0.0.1 đang dùng
const r3 = await Pool.findLiveProxies(1, { custom, candidates: free, excludeKeys: [usedKey], testFn: fakeTest, skipExitIp: true });
check('excludeKeys: không lấy proxy đang dùng', r3.length === 1 && Pool.proxyKey(r3[0].proxy) !== usedKey);
check('excludeKeys: lấy proxy riêng còn lại', r3[0].proxy.host === '10.0.0.2');

// --- không có proxy sống nào ---
const deadTest = async () => null;
const r4 = await Pool.findLiveProxies(3, { custom, candidates: free, testFn: deadTest, skipExitIp: true });
check('không proxy sống: trả mảng rỗng', r4.length === 0);

// --- findLiveProxy (1 cái) vẫn chạy, ưu tiên danh sách riêng ---
const r5 = await Pool.findLiveProxies(1, { custom: [], candidates: free, testFn: fakeTest, skipExitIp: true });
check('không có danh sách riêng: lấy từ công khai', r5.length === 1 && r5[0].proxy.host.startsWith('20.'));

console.log(`\nKết quả: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
