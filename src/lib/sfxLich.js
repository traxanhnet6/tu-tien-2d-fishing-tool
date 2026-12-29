// Lich phat hieu ung am thanh canh gieo que + xao bai (2.5.9) — ham thuan,
// khong import react/native de test logic bang Node kiem duoc moc thoi gian.
// Moc khop truc animation SanKhauQueBai (xem src/lib/sfx.js de phat tieng).

export const SFX_THOI_LUONG = { xu: 2.05, xao: 3.05, lat: 1.25 };

// Lich tieng gieo xu: 6 luot hao, moi luot 1 tieng bat dau cung luc xu xoc.
export function lichAmThanhXu({ batDau = 0.35, moiLuot = 2.24, soLuot = 6 } = {}) {
  const lich = [];
  for (let i = 0; i < soLuot; i++) {
    lich.push({ luc: batDau + i * moiLuot, loai: 'xu', amLuong: 0.9 });
  }
  return lich;
}

// Lich tieng bai: xao tu dau canh, moi la rut/lat mot tieng rieng.
// Nhieu la thi ha am luong tung la de khong on chong nhau.
export function lichAmThanhBai(soLa = 0, { rutBatDau = 3.12, cachLa = 0.52 } = {}) {
  const lich = [{ luc: 0, loai: 'xao', amLuong: 0.9 }];
  const n = Math.max(0, Math.floor(Number(soLa) || 0));
  const amLuongLat = n > 5 ? 0.5 : 0.75;
  for (let i = 0; i < n; i++) {
    lich.push({ luc: rutBatDau + i * cachLa, loai: 'lat', amLuong: amLuongLat });
  }
  return lich;
}
