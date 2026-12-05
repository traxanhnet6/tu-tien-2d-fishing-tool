// Test cơ chế kiểm tra bản mới (update.js) bằng fetch giả lập.
import { compareVersion, isNewerVersion, parseManifest, checkForUpdate } from '../src/lib/update.js';
import { APP_VERSION } from '../src/lib/version.js';

let pass = 0, fail = 0;
function eq(a, b, name) {
  if (JSON.stringify(a) === JSON.stringify(b)) { pass++; }
  else { fail++; console.log('FAIL:', name, '\n  got :', JSON.stringify(a), '\n  want:', JSON.stringify(b)); }
}
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.log('FAIL:', name); }
}

// compareVersion
eq(compareVersion('1.1.2', '1.1.1'), 1, 'cmp 1.1.2 > 1.1.1');
eq(compareVersion('1.1.1', '1.1.2'), -1, 'cmp 1.1.1 < 1.1.2');
eq(compareVersion('1.1.1', '1.1.1'), 0, 'cmp equal');
eq(compareVersion('2.0', '1.9.9'), 1, 'cmp 2.0 > 1.9.9');
eq(compareVersion('1.2', '1.2.0'), 0, 'cmp 1.2 == 1.2.0');
eq(compareVersion('', '0.0.1'), -1, 'cmp empty');
ok(isNewerVersion('1.2.0', '1.1.9'), 'isNewer true');
ok(!isNewerVersion('1.1.9', '1.2.0'), 'isNewer false');

// parseManifest
const manifest = {
  version: '1.2.0',
  notes: 'Bản mới',
  apkUrl: 'https://example.com/a.apk',
  ipaUrl: 'https://example.com/a.ipa',
  fileName: 'LocVideo.apk / LocVideo.ipa',
};
eq(parseManifest(manifest, 'android').url, 'https://example.com/a.apk', 'manifest android url');
eq(parseManifest(manifest, 'ios').url, 'https://example.com/a.ipa', 'manifest ios url');
eq(parseManifest(manifest, 'android').version, '1.2.0', 'manifest version');
eq(parseManifest({ version: '1.2.0' }, 'android').url.includes('/releases'), true, 'manifest fallback releases');
eq(parseManifest(null, 'android'), null, 'manifest null');
eq(parseManifest({}, 'android'), null, 'manifest no version');
eq(parseManifest({ version: '  ' }, 'ios'), null, 'manifest blank version');

// checkForUpdate với fetch giả lập
const fakeFetch = (json, okRes = true) => async () => ({ ok: okRes, json: async () => json });

let r = await checkForUpdate({ platform: 'android', fetchFn: fakeFetch(manifest), current: '1.1.2' });
eq(r.status, 'update', 'check update status');
eq(r.remote, '1.2.0', 'check update remote');
eq(r.url, 'https://example.com/a.apk', 'check update url');

r = await checkForUpdate({ platform: 'ios', fetchFn: fakeFetch(manifest), current: '1.2.0' });
eq(r.status, 'latest', 'check latest status');

r = await checkForUpdate({ platform: 'ios', fetchFn: fakeFetch(manifest), current: '1.1.2' });
eq(r.url, 'https://example.com/a.ipa', 'check ios url');

r = await checkForUpdate({ platform: 'android', fetchFn: fakeFetch(null, false), current: '1.1.2' });
eq(r.status, 'error', 'check http error');

r = await checkForUpdate({ platform: 'android', fetchFn: async () => { throw new Error('net'); }, current: '1.1.2' });
eq(r.status, 'error', 'check network error');

r = await checkForUpdate({ platform: 'android', fetchFn: fakeFetch({ foo: 1 }), current: '1.1.2' });
eq(r.status, 'error', 'check bad manifest');

ok(/^\d+\.\d+\.\d+$/.test(APP_VERSION), 'APP_VERSION format');

console.log('UPDATE: ' + pass + ' PASS / ' + fail + ' FAIL');
if (fail) process.exit(1);
