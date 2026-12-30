// Hồ proxy miễn phí cho chế độ "Proxy tự động" từng tài khoản — bản Node của
// ProxyPool.kt (APK Android), giữ nguyên cơ chế Bui chốt 07:31 ngày 2026-11-27:
// - KHÔNG đóng cứng danh sách proxy: tải danh sách công khai miễn phí từ các kho
//   GitHub mở (proxifly, TheSpeedX, monosans).
// - Tự kiểm từng proxy: mở kết nối tới proxy rồi CONNECT tới CẢ trang game
//   (tutienpixel.online:443) LẪN máy chủ WebSocket (game.tutien2d.online:443) —
//   thiếu một trong hai là game đứng ở màn tải map (bài học APK v3).
// - Mỗi tài khoản một proxy riêng; proxy chết thì tự đổi proxy khác.
//
// Giới hạn (ghi rõ trong giao diện): proxy miễn phí không ổn định (hay chết,
// chậm) và không đảm bảo an toàn tuyệt đối. Game đi HTTPS/WSS nên nội dung
// được mã hóa — proxy chỉ thấy đích đến, không đọc được nội dung.
const https = require('https');
const net = require('net');
const tls = require('tls');

const GAME_HOST = 'tutienpixel.online';
const GAME_WS_HOST = 'game.tutien2d.online';
const GAME_PORT = 443;
const IP_CHECK_HOST = 'api.ipify.org';

// Nguồn danh sách proxy công khai (url -> scheme mặc định khi dòng không ghi scheme).
const SOURCES = [
  ['https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/http/data.txt', 'http'],
  ['https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/socks5/data.txt', 'socks5'],
  ['https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', 'http'],
  ['https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks5.txt', 'socks5'],
  ['https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt', 'http'],
  ['https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks5.txt', 'socks5'],
];

const IP_PORT = /^(?:(https?|socks5):\/\/)?(?:([^:@\s]+)(?::([^@\s]*))?@)?(\d{1,3}(?:\.\d{1,3}){3}|[a-zA-Z0-9.-]+):(\d{1,5})$/;

// Phân tích một dòng proxy (nhập tay hoặc từ danh sách): dạng
// [scheme://][user:pass@]host:port — null nếu không đúng dạng.
function parseProxy(text, defaultScheme) {
  const m = IP_PORT.exec(String(text || '').trim());
  if (!m) return null;
  const schemeRaw = (m[1] || '').toLowerCase();
  const scheme = schemeRaw === 'socks5' ? 'socks5' : (schemeRaw ? 'http' : (defaultScheme || 'http'));
  const port = parseInt(m[5], 10);
  if (!(port >= 1 && port <= 65535)) return null;
  return { scheme, host: m[4], port, user: m[2] || '', pass: m[3] || '' };
}

function proxyRule(p) {
  if (!p) return '';
  const auth = p.user ? encodeURIComponent(p.user) + ':' + encodeURIComponent(p.pass || '') + '@' : '';
  return p.scheme + '://' + auth + p.host + ':' + p.port;
}

function proxyKey(p) { return p ? (p.scheme + '|' + p.host + '|' + p.port) : ''; }

function httpGetText(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'ToolTuTienPixel-Desktop' } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.setTimeout(timeoutMs || 8000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

// Tải + gộp + khử trùng danh sách ứng viên từ mọi nguồn.
async function fetchCandidates(maxPerSource) {
  const found = new Map();
  const cap = maxPerSource || 4000;
  await Promise.all(SOURCES.map(async ([url, defScheme]) => {
    try {
      const text = await httpGetText(url, 8000);
      let n = 0;
      for (const line of text.split(/\r?\n/)) {
        const p = parseProxy(line, defScheme);
        if (!p) continue;
        const k = proxyKey(p);
        if (!found.has(k)) found.set(k, p);
        if (++n >= cap) break;
      }
    } catch (e) { /* nguồn nào lỗi thì bỏ qua, còn nguồn khác */ }
  }));
  const arr = Array.from(found.values());
  // Xáo trộn để mỗi lần tìm ra proxy khác nhau (như APK shuffled()).
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Đọc một dòng (tới \n) từ socket — dùng cho HTTP CONNECT.
function readLine(socket, timeoutMs) {
  return new Promise((resolve) => {
    let buf = '';
    const onData = (d) => {
      buf += d.toString('latin1');
      const idx = buf.indexOf('\n');
      if (idx >= 0) {
        cleanup();
        resolve(buf.slice(0, idx).replace(/\r$/, ''));
      } else if (buf.length > 8192) {
        cleanup();
        resolve(buf);
      }
    };
    const onErr = () => { cleanup(); resolve(buf ? buf : null); };
    const timer = setTimeout(onErr, timeoutMs);
    function cleanup() {
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.removeListener('error', onErr);
      socket.removeListener('close', onErr);
    }
    socket.on('data', onData);
    socket.once('error', onErr);
    socket.once('close', onErr);
  });
}

function httpConnect(socket, host, port, proxy, timeoutMs) {
  return new Promise((resolve) => {
    const auth = proxy.user
      ? 'Proxy-Authorization: Basic ' + Buffer.from(proxy.user + ':' + (proxy.pass || ''), 'utf8').toString('base64') + '\r\n'
      : '';
    socket.write('CONNECT ' + host + ':' + port + ' HTTP/1.1\r\nHost: ' + host + ':' + port + '\r\nProxy-Connection: keep-alive\r\n' + auth + '\r\n', 'latin1');
    (async () => {
      const status = await readLine(socket, timeoutMs);
      if (!status) { resolve(false); return; }
      // Đọc nốt header tới dòng trống để socket sẵn sàng cho TLS.
      let line = await readLine(socket, timeoutMs);
      while (line != null && line !== '') line = await readLine(socket, timeoutMs);
      resolve(status.includes(' 200'));
    })().catch(() => resolve(false));
  });
}

function socks5Connect(socket, host, port, proxy, timeoutMs) {
  return new Promise((resolve) => {
    const useAuth = !!proxy.user;
    socket.write(useAuth ? Buffer.from([0x05, 0x02, 0x00, 0x02]) : Buffer.from([0x05, 0x01, 0x00]));
    let buf = Buffer.alloc(0);
    let stage = 0; // 0=greeting, 1=auth, 2=connect reply header, 3=reply addr
    let need = 2;
    let addrLeft = 0;
    const timer = setTimeout(() => finish(false), timeoutMs);
    function finish(ok) {
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.removeListener('error', onErr);
      socket.removeListener('close', onErr);
      resolve(ok);
    }
    function onErr() { finish(false); }
    function onData(d) {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= need) {
        if (stage === 0) {
          const ver = buf[0]; const method = buf[1];
          buf = buf.slice(2);
          if (ver !== 0x05 || method === 0xff) return finish(false);
          if (method === 0x02) {
            const u = Buffer.from(proxy.user, 'utf8');
            const p = Buffer.from(proxy.pass || '', 'utf8');
            if (u.length > 255 || p.length > 255) return finish(false);
            socket.write(Buffer.concat([Buffer.from([0x01, u.length]), u, Buffer.from([p.length]), p]));
            stage = 1; need = 2;
          } else {
            sendConnect();
          }
        } else if (stage === 1) {
          const ver = buf[0]; const st = buf[1];
          buf = buf.slice(2);
          if (ver !== 0x01 || st !== 0x00) return finish(false);
          sendConnect();
        } else if (stage === 2) {
          const ver = buf[0]; const rep = buf[1]; const atyp = buf[3];
          buf = buf.slice(4);
          if (ver !== 0x05 || rep !== 0x00) return finish(false);
          if (atyp === 0x01) { addrLeft = 4 + 2; stage = 3; need = addrLeft; }
          else if (atyp === 0x04) { addrLeft = 16 + 2; stage = 3; need = addrLeft; }
          else if (atyp === 0x03) { stage = 4; need = 1; }
          else return finish(false);
        } else if (stage === 4) {
          addrLeft = buf[0] + 2;
          buf = buf.slice(1);
          stage = 3; need = addrLeft;
        } else if (stage === 3) {
          buf = buf.slice(need);
          return finish(true);
        }
      }
    }
    function sendConnect() {
      const hb = Buffer.from(host, 'latin1');
      socket.write(Buffer.concat([
        Buffer.from([0x05, 0x01, 0x00, 0x03, hb.length]), hb,
        Buffer.from([(port >> 8) & 0xff, port & 0xff]),
      ]));
      stage = 2; need = 4;
    }
    socket.on('data', onData);
    socket.once('error', onErr);
    socket.once('close', onErr);
  });
}

function connectVia(proxy, host, port, timeoutMs) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch (e) { /* bỏ qua */ }
      resolve(ok);
    };
    socket.setTimeout(timeoutMs, () => done(false));
    socket.once('error', () => done(false));
    socket.connect(proxy.port, proxy.host, async () => {
      try {
        const ok = proxy.scheme === 'socks5'
          ? await socks5Connect(socket, host, port, proxy, timeoutMs)
          : await httpConnect(socket, host, port, proxy, timeoutMs);
        done(ok);
      } catch (e) { done(false); }
    });
  });
}

// Kiểm một proxy còn sống: CONNECT tới CẢ trang game LẪN máy chủ WebSocket.
// Trả độ trễ tổng (ms) hoặc null.
async function testProxy(proxy, timeoutMs) {
  const t = timeoutMs || 6000;
  const started = Date.now();
  try {
    if (!(await connectVia(proxy, GAME_HOST, GAME_PORT, t))) return null;
    if (!(await connectVia(proxy, GAME_WS_HOST, GAME_PORT, t))) return null;
    return Date.now() - started;
  } catch (e) { return null; }
}

// Lấy IP ra (exit IP) qua proxy bằng HTTPS GET tới api.ipify.org; null nếu lỗi.
function exitIp(proxy, timeoutMs) {
  const t = timeoutMs || 8000;
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (v) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch (e) { /* bỏ qua */ }
      resolve(v);
    };
    socket.setTimeout(t, () => done(null));
    socket.once('error', () => done(null));
    socket.connect(proxy.port, proxy.host, async () => {
      try {
        const ok = proxy.scheme === 'socks5'
          ? await socks5Connect(socket, IP_CHECK_HOST, 443, proxy, t)
          : await httpConnect(socket, IP_CHECK_HOST, 443, proxy, t);
        if (!ok) { done(null); return; }
        const ssl = tls.connect({ socket, servername: IP_CHECK_HOST });
        ssl.setTimeout(t, () => { try { ssl.destroy(); } catch (e) {} done(null); });
        ssl.once('error', () => done(null));
        ssl.once('secureConnect', () => {
          ssl.write('GET / HTTP/1.1\r\nHost: ' + IP_CHECK_HOST + '\r\nUser-Agent: ToolTuTienPixel-Desktop\r\nConnection: close\r\n\r\n', 'latin1');
          let body = '';
          ssl.on('data', (d) => { body += d.toString('latin1'); });
          ssl.once('end', () => {
            const ip = (body.split('\r\n\r\n')[1] || '').trim();
            done(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip) ? ip : null);
          });
        });
      } catch (e) { done(null); }
    });
  });
}

// Phân tích danh sách proxy riêng (nhiều dòng, mỗi dòng 1 proxy) do Bui dán vào.
// Trả mảng proxy hợp lệ, khử trùng theo key.
function parseProxyList(text, defaultScheme) {
  const out = [];
  const seen = new Set();
  for (const line of String(text || '').split(/\r?\n/)) {
    const p = parseProxy(line, defaultScheme);
    if (!p) continue;
    const k = proxyKey(p);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(p);
  }
  return out;
}

// Kiểm một loạt ứng viên song song 12 luồng; dừng khi đủ `want` proxy sống.
// Trả mảng {proxy, latencyMs} đã sắp xếp nhanh nhất trước. testFn cho phép
// thay hàm kiểm (dùng khi test offline).
async function testCandidates(candidates, want, testFn) {
  const test = testFn || testProxy;
  const alive = [];
  let idx = 0;
  async function worker() {
    while (idx < candidates.length && alive.length < want) {
      const p = candidates[idx++];
      const latency = await test(p, 6000).catch(() => null);
      if (latency != null) alive.push({ proxy: p, latencyMs: latency });
    }
  }
  await Promise.all(Array.from({ length: 12 }, () => worker()));
  alive.sort((a, b) => a.latencyMs - b.latencyMs);
  return alive;
}

// Tìm `count` proxy còn sống KHÁC NHAU cho nhiều tài khoản cùng lúc:
// 1) Ưu tiên danh sách riêng của Bui (opts.custom — mảng từ parseProxyList):
//    kiểm trước, proxy sống trong danh sách riêng được lấy trước.
// 2) Thiếu mới lấy từ danh sách công khai miễn phí.
// opts.excludeKeys: key proxy đang dùng của các acc không đổi (tránh trùng).
// opts.candidates/testFn/skipExitIp: chỉ dùng khi test offline.
// Trả mảng {proxy, latencyMs, exitIp} (có thể ít hơn count nếu không đủ sống).
async function findLiveProxies(count, opts) {
  const o = opts || {};
  const say = o.log || (() => {});
  const exclude = new Set(o.excludeKeys || []);
  const results = [];
  // Kiểm dư vài cái để chọn nhanh nhất trong số sống (như bản cũ: 5 cái đầu).
  const overshoot = 4;
  const custom = (o.custom || []).filter((p) => !exclude.has(proxyKey(p)));
  if (custom.length) {
    say('Hồ proxy: kiểm ' + custom.length + ' proxy trong danh sách riêng…');
    const aliveCustom = await testCandidates(custom, count + overshoot, o.testFn);
    for (const a of aliveCustom) {
      if (results.length >= count) break;
      if (exclude.has(proxyKey(a.proxy))) continue;
      results.push(a);
      exclude.add(proxyKey(a.proxy));
    }
    say('Hồ proxy: danh sách riêng sống ' + aliveCustom.length + '/' + custom.length + ' (lấy ' + results.length + ')');
  }
  if (results.length < count) {
    const need = count - results.length;
    const candidates = (o.candidates || await fetchCandidates())
      .filter((p) => !exclude.has(proxyKey(p))).slice(0, 60);
    say('Hồ proxy: tải được danh sách công khai, kiểm ' + candidates.length + ' ứng viên…');
    const aliveFree = await testCandidates(candidates, need + overshoot, o.testFn);
    for (const a of aliveFree) {
      if (results.length >= count) break;
      if (exclude.has(proxyKey(a.proxy))) continue;
      results.push(a);
      exclude.add(proxyKey(a.proxy));
    }
  }
  await Promise.all(results.map(async (r) => {
    r.exitIp = o.skipExitIp ? null : await exitIp(r.proxy).catch(() => null);
  }));
  return results;
}

// Tìm một proxy còn sống (khác các key trong excludeKeys), kiểm song song 12 luồng,
// lấy proxy nhanh nhất trong số sống đầu tiên. Ưu tiên danh sách riêng (custom).
// Trả {proxy, latencyMs, exitIp} hoặc null.
async function findLiveProxy(excludeKeys, log, custom) {
  const found = await findLiveProxies(1, { excludeKeys, log, custom });
  return found.length ? found[0] : null;
}

module.exports = {
  GAME_HOST, GAME_WS_HOST, SOURCES,
  parseProxy, parseProxyList, proxyRule, proxyKey,
  fetchCandidates, testProxy, exitIp, findLiveProxy, findLiveProxies, testCandidates,
};
