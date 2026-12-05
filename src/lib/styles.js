// Phong cách hình ảnh cho Loc Video Offline.
// 5 phong cách Lộc (emerald, ember, arctic, sakura, retro) + cổ trang + blueprint + bản đồ.
// Bảng màu tự viết theo mô tả phong cách của Loc Studio.

export const STYLES = {
  emerald: {
    id: 'emerald', name: 'Emerald', desc: 'Bóng xanh rừng, sáng vàng, viền xanh lá điện',
    sky: ['#0c2a22', '#1f5a44', '#7ab05a', '#f2d36a'], ground: '#152a22', ink: '#06110c',
    figure: '#eaffea', rim: '#c6ff3d', accent: '#ffd45a', caption: '#ffffff', grain: 0.05, vignette: 0.6,
  },
  ember: {
    id: 'ember', name: 'Ember', desc: 'Than đen, đỏ thẫm, viền đồng nóng',
    sky: ['#1a0606', '#5a140e', '#c8401e', '#ffa040'], ground: '#2a100c', ink: '#0c0606',
    figure: '#fff0e0', rim: '#ff7a2e', accent: '#ffa53d', caption: '#ffffff', grain: 0.065, vignette: 0.75,
  },
  arctic: {
    id: 'arctic', name: 'Arctic', desc: 'Băng thép lạnh, sáng trắng, viền cyan',
    sky: ['#123044', '#2e6a86', '#8ad0e0', '#e6f8ff'], ground: '#1e3442', ink: '#08121a',
    figure: '#f4fdff', rim: '#7ff0ff', accent: '#3de0ff', caption: '#ffffff', grain: 0.025, vignette: 0.4,
  },
  sakura: {
    id: 'sakura', name: 'Sakura', desc: 'Bóng mận, trời hồng, sáng đào',
    sky: ['#4a2050', '#b05a8a', '#f2a0b4', '#ffe0d0'], ground: '#46243a', ink: '#1a0c16',
    figure: '#fff4f6', rim: '#ffa0c8', accent: '#ff5fa0', caption: '#ffffff', grain: 0.05, vignette: 0.35,
  },
  retro: {
    id: 'retro', name: 'Retro', desc: 'Teal phai + mù tạt, hạt in nặng',
    sky: ['#2a4a48', '#5a8a80', '#e0a050', '#f2d8a0'], ground: '#3a322c', ink: '#1c1612',
    figure: '#fbf2dc', rim: '#f2c070', accent: '#e8603a', caption: '#fbf2dc', grain: 0.11, vignette: 0.5,
  },
  cotrang: {
    id: 'cotrang', name: 'Cổ Trang', desc: 'Mực tàu + giấy dó, mái cong, đèn lồng',
    sky: ['#2b2118', '#6b4a2f', '#c99a5b', '#f2dfae'], ground: '#3a2a1c', ink: '#171008',
    figure: '#f7ead0', rim: '#ffb35c', accent: '#c0392b', caption: '#fff6e0', grain: 0.08, vignette: 0.55,
  },
  blueprint: {
    id: 'blueprint', name: 'Blueprint', desc: 'Bản vẽ kỹ thuật xanh, sơ đồ + nhãn',
    sky: ['#0b1e3a', '#123a6e', '#1d5aa8', '#3a86d8'], ground: '#0d2a52', ink: '#06142a',
    figure: '#dff2ff', rim: '#8fd0ff', accent: '#ffd45a', caption: '#ffffff', grain: 0.02, vignette: 0.3,
  },
  maps: {
    id: 'maps', name: 'Bản Đồ', desc: 'Tuyến đường, điểm dừng, đếm khoảng cách',
    sky: ['#10222e', '#1d4356', '#2e6a86', '#7ab0c8'], ground: '#17384a', ink: '#08161f',
    figure: '#eaf6ff', rim: '#5fd3ff', accent: '#ffd45a', caption: '#ffffff', grain: 0.03, vignette: 0.35,
  },
};

export const STYLE_IDS = Object.keys(STYLES);
