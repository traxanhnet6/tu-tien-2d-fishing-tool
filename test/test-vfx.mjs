// Test lớp hiệu ứng cảnh VFX (lấy cảm hứng 00GameDevs, mã canvas tự viết).
import {
  VFX_CATALOG, VFX_GROUPS, VFX_SOURCE, CANVAS_VFX_KINDS,
  VFX_GROUP_REPRESENTATIVES, vfxById, vfxByGroup, autoVfxForShot,
} from '../src/lib/vfxCatalog.js';
import { buildShots } from '../src/lib/shots.js';
import { ENGINE_HTML } from '../src/lib/engineHtml.js';

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.log('FAIL:', name); }
}

// Nguồn + giới hạn trung thực
ok(VFX_SOURCE.url === 'https://00gamedevs.com/en/', 'nguồn 00GameDevs đúng URL');
ok(VFX_SOURCE.originalCodeIncluded === false, 'khai rõ chưa có mã gốc');
ok(/free to use commercially/.test(VFX_SOURCE.license), 'ghi giấy phép theo trang');
ok(VFX_SOURCE.accessed === '2026-12-06', 'ghi ngày truy cập');

// Danh mục: đủ 10 nhóm của 00GameDevs, mỗi nhóm có ít nhất 1 hiệu ứng
ok(VFX_GROUPS.length === 10, 'đủ 10 nhóm hiệu ứng');
for (const g of VFX_GROUPS) {
  ok(vfxByGroup(g.id).length >= 1, 'nhóm ' + g.id + ' có hiệu ứng');
  ok(!!g.nameVi && !!g.nameEn, 'nhóm ' + g.id + ' có nhãn Việt + Anh');
}
ok(VFX_CATALOG.length >= 30, 'danh mục >= 30 hiệu ứng');
ok(new Set(VFX_CATALOG.map((v) => v.id)).size === VFX_CATALOG.length, 'id hiệu ứng không trùng');
for (const v of VFX_CATALOG) {
  ok(!!v.nameEn && !!v.nameVi, 'hiệu ứng ' + v.id + ' có tên Anh + Việt');
  ok(CANVAS_VFX_KINDS.includes(v.canvas), 'hiệu ứng ' + v.id + ' ánh xạ về loại canvas hợp lệ: ' + v.canvas);
  ok(VFX_GROUPS.some((g) => g.id === v.group), 'hiệu ứng ' + v.id + ' thuộc nhóm hợp lệ');
}
for (const g of VFX_GROUPS) {
  const rep = vfxById(VFX_GROUP_REPRESENTATIVES[g.id]);
  ok(!!rep && rep.group === g.id, 'đại diện nhóm ' + g.id + ' đúng nhóm');
}

// Engine hỗ trợ mọi loại canvas trong danh mục + khe nạp mã gốc
for (const kind of CANVAS_VFX_KINDS) {
  if (kind === 'none') continue;
  ok(ENGINE_HTML.includes('shot.effect==="' + kind + '"'), 'engine vẽ loại ' + kind);
}
ok(ENGINE_HTML.includes('registerVfx'), 'engine có khe registerVfx cho mã gốc sau này');
ok(ENGINE_HTML.includes('00gamedevs.com'), 'engine ghi nguồn 00GameDevs');

// buildShots: mặc định tương thích cũ
const script = 'Câu mở đầu gây chú ý. Câu hai bình thường. Câu ba về ngọn lửa cháy lớn. Câu bốn. Câu năm. Câu sáu. Câu bảy là điểm ngoặt. Câu tám. Câu chín. Câu mười kết lại.';
const legacy = buildShots(script, 'stickman');
ok(legacy[0].effect === 'flash', 'mặc định: cảnh đầu vẫn flash như cũ');
ok(legacy.every((s) => s.vfxId === null), 'mặc định: chưa gán vfxId');
ok(legacy.every((s) => ['none', 'dust', 'rain', 'flash', 'pixels', 'spark'].includes(s.effect)), 'mặc định: chỉ hiệu ứng cũ');

// buildShots: vfxMode auto
const auto = buildShots(script, 'stickman', { vfxMode: 'auto' });
ok(auto.every((s) => s.vfxId && vfxById(s.vfxId)), 'auto: mọi cảnh có vfxId hợp lệ');
ok(auto.every((s) => CANVAS_VFX_KINDS.includes(s.effect)), 'auto: effect là loại canvas hợp lệ');
ok(auto[2].vfxId === 'blazing-fireball', 'auto: câu về lửa -> cầu lửa');
ok(auto[0].vfxId === 'impact-frame', 'auto: hook -> khung va chạm');
ok(auto.some((s) => s.pivot && s.vfxId === 'vortex-lightning-strike'), 'auto: pivot -> sét xoáy');
ok(auto[auto.length - 1].vfxId === 'healing-sigil', 'auto: payoff -> ấn chữa lành');

// buildShots: vfxMode none + cố định
const none = buildShots(script, 'stickman', { vfxMode: 'none' });
ok(none.every((s) => s.effect === 'none' && s.vfxId === null), 'none: tắt hết hiệu ứng');
const fixed = buildShots(script, 'stickman', { vfxMode: 'fire-god-sword-descent' });
ok(fixed.every((s) => s.vfxId === 'fire-god-sword-descent' && s.effect === 'sword-descent'), 'cố định theo id catalog');
const fixedKind = buildShots(script, 'stickman', { vfxMode: 'vortex' });
ok(fixedKind.every((s) => s.effect === 'vortex'), 'cố định theo loại canvas');
const bad = buildShots(script, 'stickman', { vfxMode: 'khong-ton-tai' });
ok(bad[0].effect === 'flash', 'vfxMode lạ: quay về mặc định cũ, không crash');

// autoVfxForShot trực tiếp
ok(autoVfxForShot({ text: 'Một tia sét giáng xuống' }, 1, 5) === 'forked-lightning-stream', 'gợi ý nội dung: sét');
ok(autoVfxForShot({ text: 'Câu thường' }, 0, 5) !== null, 'câu thường vẫn có hiệu ứng nhẹ');

console.log('VFX: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
