// Danh mục hiệu ứng cảnh (VFX) cho Loc Video Offline.
//
// NGUỒN CẢM HỨNG: 00GameDevs — Three.js VFX Library (https://00gamedevs.com/en/),
// truy cập 2026-12-06. Trang ghi: "Exported assets are free to use commercially
// and modify." (tài sản xuất ra được dùng thương mại và chỉnh sửa tự do).
// Thư viện có 88 hiệu ứng Three.js, chia nhóm: Projectiles, Beams, Area effects,
// Explosions, Vortices, Smoke, Shields, Portals, Environment, Screen effects.
//
// GIỚI HẠN TRUNG THỰC: mã trong app hiện tại là canvas 2D TỰ VIẾT lấy cảm hứng
// theo tên/nhóm hiệu ứng của 00GameDevs — CHƯA PHẢI mã gốc Three.js của họ.
// Lý do: trang hiệu ứng là JS-driven, cần trình duyệt thật để bấm Download/Copy;
// phiên làm việc này không có trình duyệt thật nên không tải được mã gốc.
// Khe thay mã gốc: xem src/lib/vfx-original/README.md và hàm
// window.LV.registerVfx trong engineHtml.js.

export const VFX_SOURCE = {
  name: '00GameDevs — Three.js VFX Library',
  url: 'https://00gamedevs.com/en/',
  license: 'Exported assets are free to use commercially and modify (theo trang 00gamedevs.com)',
  accessed: '2026-12-06',
  originalCodeIncluded: false,
  note: 'Mã hiệu ứng hiện tại là canvas 2D tự viết lấy cảm hứng theo nhóm/tên hiệu ứng của 00GameDevs, chưa phải mã gốc Three.js. Cần trình duyệt thật để tải mã gốc từ trang.',
};

// Nhóm hiệu ứng theo đúng phân loại trên trang 00GameDevs.
export const VFX_GROUPS = [
  { id: 'projectiles', nameVi: 'Đạn bay', nameEn: 'Projectiles' },
  { id: 'beams', nameVi: 'Tia năng lượng', nameEn: 'Beams' },
  { id: 'area', nameVi: 'Hiệu ứng vùng', nameEn: 'Area effects' },
  { id: 'explosions', nameVi: 'Vụ nổ', nameEn: 'Explosions' },
  { id: 'vortices', nameVi: 'Xoáy', nameEn: 'Vortices' },
  { id: 'smoke', nameVi: 'Khói & sương', nameEn: 'Smoke' },
  { id: 'shields', nameVi: 'Khiên', nameEn: 'Shields' },
  { id: 'portals', nameVi: 'Cổng', nameEn: 'Portals' },
  { id: 'environment', nameVi: 'Môi trường', nameEn: 'Environment' },
  { id: 'screen', nameVi: 'Hiệu ứng màn hình', nameEn: 'Screen effects' },
];

// Mỗi hiệu ứng: id ổn định, tên gốc (EN) như trên trang, nhãn tiếng Việt,
// nhóm, và `canvas` = loại hiệu ứng canvas 2D tự viết trong engineHtml.js.
// intensity: 0..1 gợi ý cường độ mặc định (engine nhân theo).
export const VFX_CATALOG = [
  // Projectiles
  { id: 'blazing-fireball', nameEn: 'Blazing Fireball', nameVi: 'Cầu lửa cháy', group: 'projectiles', canvas: 'fireball', intensity: 0.9 },
  { id: 'plasma-dart', nameEn: 'Plasma Dart', nameVi: 'Phi tiêu plasma', group: 'projectiles', canvas: 'beam', intensity: 0.7 },
  { id: 'frostcrystal-dart', nameEn: 'Frostcrystal Dart', nameVi: 'Phi tiêu băng tinh', group: 'projectiles', canvas: 'frost', intensity: 0.7 },
  { id: 'runic-crystal-missiles', nameEn: 'Runic Crystal Missiles', nameVi: 'Tên lửa pha lê phù văn', group: 'projectiles', canvas: 'arrow-rain', intensity: 0.8 },
  // Beams
  { id: 'threadwoven-beam', nameEn: 'Threadwoven Beam', nameVi: 'Tia dệt sợi', group: 'beams', canvas: 'beam', intensity: 0.8 },
  { id: 'ringpulse-ray', nameEn: 'Ringpulse Ray', nameVi: 'Tia xung vòng', group: 'beams', canvas: 'beam', intensity: 0.7 },
  { id: 'charged-light-cannon', nameEn: 'Charged Light Cannon', nameVi: 'Pháo sáng tích điện', group: 'beams', canvas: 'beam', intensity: 1.0 },
  { id: 'forked-lightning-stream', nameEn: 'Forked Lightning Stream', nameVi: 'Dòng sét phân nhánh', group: 'beams', canvas: 'lightning', intensity: 0.9 },
  // Area effects
  { id: 'healing-sigil', nameEn: 'Healing Sigil', nameVi: 'Ấn chữa lành', group: 'area', canvas: 'heal', intensity: 0.6 },
  { id: 'flame-etched-ground', nameEn: 'Flame-Etched Ground', nameVi: 'Mặt đất khắc lửa', group: 'area', canvas: 'sigil', intensity: 0.8 },
  { id: 'sixfold-frost-sigil', nameEn: 'Sixfold Frost Sigil', nameVi: 'Ấn băng lục giác', group: 'area', canvas: 'sigil', intensity: 0.8 },
  { id: 'floating-rune-matrix', nameEn: 'Floating Rune Matrix', nameVi: 'Ma trận phù văn bay', group: 'area', canvas: 'sigil', intensity: 0.7 },
  { id: 'fire-god-sword-descent', nameEn: 'Fire God Sword Descent', nameVi: 'Kiếm Hỏa Thần giáng', group: 'area', canvas: 'sword-descent', intensity: 1.0 },
  { id: 'colossal-doomsday-meteor-impact', nameEn: 'Colossal Doomsday Meteor Impact', nameVi: 'Thiên thạch tận thế giáng', group: 'area', canvas: 'meteor', intensity: 1.0 },
  { id: 'darkchain-sigil-rupture', nameEn: 'Darkchain Sigil Rupture', nameVi: 'Ấn xích tối vỡ tung', group: 'area', canvas: 'explosion', intensity: 0.9 },
  { id: 'golden-chain-rain', nameEn: 'Golden Chain Rain', nameVi: 'Mưa xích vàng', group: 'area', canvas: 'arrow-rain', intensity: 0.8 },
  // Explosions
  { id: 'white-hot-fireburst', nameEn: 'White-Hot Fireburst', nameVi: 'Bùng lửa trắng nóng', group: 'explosions', canvas: 'explosion', intensity: 1.0 },
  { id: 'lightning-arc-burst', nameEn: 'Lightning Arc Burst', nameVi: 'Bùng cung sét', group: 'explosions', canvas: 'lightning', intensity: 0.9 },
  { id: 'vortex-lightning-strike', nameEn: 'Vortex Lightning Strike', nameVi: 'Sét xoáy giáng', group: 'explosions', canvas: 'lightning', intensity: 1.0 },
  // Vortices
  { id: 'leaf-swept-vortex', nameEn: 'Leaf-Swept Vortex', nameVi: 'Xoáy cuốn lá', group: 'vortices', canvas: 'vortex', intensity: 0.7 },
  { id: 'sand-swept-vortex', nameEn: 'Sand-Swept Vortex', nameVi: 'Xoáy cát', group: 'vortices', canvas: 'vortex', intensity: 0.8 },
  { id: 'luminous-vortex-black-hole', nameEn: 'Luminous Vortex Black Hole', nameVi: 'Hố đen xoáy sáng', group: 'vortices', canvas: 'vortex', intensity: 1.0 },
  // Smoke
  { id: 'billowing-smoke-column', nameEn: 'Billowing Smoke Column', nameVi: 'Cột khói cuộn', group: 'smoke', canvas: 'smoke', intensity: 0.7 },
  { id: 'ground-hugging-mist', nameEn: 'Ground-Hugging Mist', nameVi: 'Sương sát mặt đất', group: 'smoke', canvas: 'smoke', intensity: 0.5 },
  // Shields
  { id: 'prismatic-crystal-bulwark', nameEn: 'Prismatic Crystal Bulwark', nameVi: 'Thành pha lê ngũ sắc', group: 'shields', canvas: 'shield', intensity: 0.8 },
  { id: 'prismatic-crystal-block', nameEn: 'Prismatic Crystal Block', nameVi: 'Khối pha lê ngũ sắc', group: 'shields', canvas: 'shield', intensity: 0.7 },
  // Portals
  { id: 'gate-of-astral-tracery', nameEn: 'Gate of Astral Tracery', nameVi: 'Cổng tinh tú', group: 'portals', canvas: 'portal', intensity: 0.9 },
  { id: 'dark-energy-siphon', nameEn: 'Dark Energy Siphon', nameVi: 'Hút năng lượng tối', group: 'portals', canvas: 'portal', intensity: 0.8 },
  // Environment
  { id: 'windswept-meadow', nameEn: 'Windswept Meadow', nameVi: 'Đồng cỏ gió thổi', group: 'environment', canvas: 'petals', intensity: 0.5 },
  { id: 'rift-shattering-slashes', nameEn: 'Rift-Shattering Slashes', nameVi: 'Chém vỡ khe nứt', group: 'environment', canvas: 'slash', intensity: 0.9 },
  // Screen effects
  { id: 'impact-frame', nameEn: 'Impact Frame', nameVi: 'Khung va chạm', group: 'screen', canvas: 'impact', intensity: 1.0 },
];

// Các loại hiệu ứng canvas 2D tự viết mà engineHtml.js hỗ trợ (kể cả 5 loại cũ).
export const CANVAS_VFX_KINDS = [
  // cũ (tương thích ngược)
  'none', 'dust', 'rain', 'flash', 'pixels', 'spark',
  // mới, lấy cảm hứng 00GameDevs
  'fireball', 'frost', 'lightning', 'beam', 'sigil', 'explosion', 'vortex',
  'smoke', 'shield', 'portal', 'sword-descent', 'arrow-rain', 'slash',
  'meteor', 'heal', 'impact', 'petals',
];

const BY_ID = Object.fromEntries(VFX_CATALOG.map((v) => [v.id, v]));

export function vfxById(id) {
  return BY_ID[id] || null;
}

export function vfxByGroup(groupId) {
  return VFX_CATALOG.filter((v) => v.group === groupId);
}

// Hiệu ứng đại diện cho từng nhóm (dùng cho chip chọn nhanh trong UI).
export const VFX_GROUP_REPRESENTATIVES = {
  projectiles: 'blazing-fireball',
  beams: 'forked-lightning-stream',
  area: 'fire-god-sword-descent',
  explosions: 'white-hot-fireburst',
  vortices: 'luminous-vortex-black-hole',
  smoke: 'billowing-smoke-column',
  shields: 'prismatic-crystal-bulwark',
  portals: 'gate-of-astral-tracery',
  environment: 'windswept-meadow',
  screen: 'impact-frame',
};

// Gán hiệu ứng tự động theo nhịp hook-pivot-payoff + gợi ý từ nội dung câu.
// Trả về id hiệu ứng trong VFX_CATALOG (hoặc null nếu không gán).
const CONTENT_HINTS = [
  { re: /lửa|cháy|hỏa|nóng|đốt/i, id: 'blazing-fireball' },
  { re: /băng|lạnh|tuyết|đóng băng/i, id: 'sixfold-frost-sigil' },
  { re: /sét|điện|tia chớp/i, id: 'forked-lightning-stream' },
  { re: /kiếm|chém|đao/i, id: 'fire-god-sword-descent' },
  { re: /nổ|bùng|vỡ|va chạm/i, id: 'white-hot-fireburst' },
  { re: /khói|sương|mờ/i, id: 'ground-hugging-mist' },
  { re: /cổng|cửa|không gian/i, id: 'gate-of-astral-tracery' },
  { re: /xoáy|gió|cuốn/i, id: 'leaf-swept-vortex' },
  { re: /chữa|hồi phục|khỏe|lành/i, id: 'healing-sigil' },
  { re: /khiên|chắn|bảo vệ/i, id: 'prismatic-crystal-bulwark' },
  { re: /sao|thiên thạch|rơi/i, id: 'colossal-doomsday-meteor-impact' },
  { re: /mưa/i, id: 'golden-chain-rain' },
];

export function autoVfxForShot(shot, index, total) {
  const text = String((shot && shot.text) || '');
  for (const h of CONTENT_HINTS) {
    if (h.re.test(text)) return h.id;
  }
  if (shot && shot.hook) return 'impact-frame';
  if (shot && shot.pivot) return 'vortex-lightning-strike';
  if (shot && shot.payoff) return 'healing-sigil';
  // Cảnh thường: luân phiên nhẹ nhàng, không lấn át nội dung.
  const calm = ['windswept-meadow', 'floating-rune-matrix', 'ground-hugging-mist', 'leaf-swept-vortex'];
  return calm[Math.abs(index || 0) % calm.length];
}
