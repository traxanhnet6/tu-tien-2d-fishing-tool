// Mô phỏng vật lý cho sân khấu hình ảnh: thay easing đối xứng (nhìn giả) bằng
// tích phân thật ở 240 Hz rồi lấy mẫu 60 fps thành dãy mốc cho Animated.interpolate.
// Nguyên tắc giống thật:
// - Lắc ống: mô-men tay tăng dần rồi giảm, tần số nhanh dần, ống có quán tính + tắt dần.
// - Que trong ống: mỗi que là lò xo riêng đuổi theo gia tốc ống nên trễ pha, vượt đà khác nhau.
// - Que chọn nhô lên theo từng nhịp xóc (nhô một nấc, trượt xuống một ít) như thật.
// - Vật rơi: trọng lực tăng tốc, chạm bàn nảy với hệ số hoàn nguyên < 1, ma sát ăn vận tốc,
//   rồi lắc tắt dần quanh vị trí nằm. Lá bài có lực cản không khí + phấp phới, xu quay đều rồi chậm khi chạm.
// Mọi hàm đều xác định (không Math.random) để kiểm thử được và xem lại giống hệt.

const DT = 1 / 240; // bước tích phân
const MOI_MAU = 8; // lấy mẫu mỗi 8 bước = 30 fps: Animated nội suy vẫn mượt 60fps,
// nhưng số nút nội suy native giảm nửa — bản 2.5.0 quá nhiều nút làm app thoát trên máy thật

function boLayMau(thoiLuong, moiMau = MOI_MAU) {
  const moc = [];
  const cacDay = {};
  let buoc = 0;
  return {
    ghi(t, giaTri) {
      if (buoc % moiMau === 0 || t >= thoiLuong) {
        moc.push(Math.min(1, t / thoiLuong));
        for (const k of Object.keys(giaTri)) {
          if (!cacDay[k]) cacDay[k] = [];
          cacDay[k].push(giaTri[k]);
        }
      }
      buoc += 1;
    },
    xong() {
      // Đảm bảo mốc tăng nghiêm ngặt cho interpolate.
      for (let i = 1; i < moc.length; i++) {
        if (moc[i] <= moc[i - 1]) moc[i] = Math.min(1, moc[i - 1] + 1e-4);
      }
      moc[moc.length - 1] = 1;
      return { moc, ...cacDay };
    },
  };
}

const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const muot = (a, b, x) => {
  const t = kep((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// Nhiễu xác định theo hạt giống (mulberry32) cho gió/lửa/xào bài không đều tay.
export function rngHat(hat) {
  let s = hat >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

// Lò xo đuổi theo đích 0 -> dich, có vượt đà rồi tắt dần (dùng cho chồng cỏ thi, thẻ xăm...).
export function duongLoXo({ thoiLuong = 0.7, doCung = 90, giam = 9, dich = 1 } = {}) {
  const mau = boLayMau(thoiLuong);
  let x = 0, v = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    mau.ghi(t, { x });
    const a = doCung * (dich - x) - giam * v;
    v += a * DT; x += v * DT;
  }
  return mau.xong();
}

// Lắc ống xăm: tay xóc mô-men hình sin, biên độ + tần số tăng dần rồi buông chậm.
// Trả về góc ống (độ), độ nhấc lên (px, âm = lên), nghiêng trước/sau (độ),
// vận tốc góc (rad/s) để que bên trong đuổi theo.
export function lacOngXam(thoiLuong = 3.6) {
  const mau = boLayMau(thoiLuong);
  let goc = 0, vanToc = 0, pha = 0, nhac = 0, vNhac = 0, nghieng = 0, vNghieng = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const u = t / thoiLuong;
    const bienDo = muot(0.02, 0.3, u) * (1 - muot(0.74, 0.98, u)); // vào nhịp rồi buông
    mau.ghi(t, {
      goc: (goc * 180) / Math.PI,
      nhay: nhac,
      nghieng: (nghieng * 180) / Math.PI,
      vanToc,
      bienDo,
    });
    const tanSo = 1.9 + 1.5 * bienDo; // xóc nhanh dần khi đã vào nhịp
    pha += 2 * Math.PI * tanSo * DT;
    // Mô-men tay không đối xứng hẳn: chiều thuận mạnh hơn chiều nghịch một ít như tay người.
    const moMen = bienDo * (92 * Math.sin(pha) + 17 * Math.sin(2 * pha + 0.9));
    const giaToc = moMen - 95 * goc - 6.5 * vanToc; // lò xo dựng ống + tắt dần
    vanToc += giaToc * DT; goc += vanToc * DT;
    // Tay nhấc ống lên ở mỗi nửa nhịp xóc, ống đuổi theo có trễ.
    const dichNhac = -11 * bienDo * (0.5 + 0.5 * Math.cos(2 * pha));
    vNhac += (140 * (dichNhac - nhac) - 11 * vNhac) * DT; nhac += vNhac * DT;
    // Nghiêng trước/sau lệch pha với lắc ngang.
    const dichNghieng = 0.1 * bienDo * Math.sin(pha - 1.15);
    vNghieng += (120 * (dichNghieng - nghieng) - 10 * vNghieng) * DT; nghieng += vNghieng * DT;
  }
  return mau.xong();
}

// Một que trong ống: lò xo riêng, đích tỉ lệ với vận tốc góc của ống (quán tính văng que),
// độ cứng/giảm chấn riêng từng que nên chúng trễ pha và vượt đà không giống nhau.
export function queXocTheoOng(lac, thoiLuong, { doCung = 130, giam = 8, heSo = 7 } = {}) {
  const n = lac.moc.length;
  const ra = new Array(n).fill(0);
  let x = 0, v = 0, chiSoMau = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    while (chiSoMau < n - 1 && lac.moc[chiSoMau + 1] * thoiLuong <= t) chiSoMau += 1;
    const dich = kep(-lac.vanToc[chiSoMau] * heSo, -20, 20);
    const a = doCung * (dich - x) - giam * v;
    v += a * DT; x += v * DT;
    const idx = Math.round((t / thoiLuong) * (n - 1));
    if (idx >= 0 && idx < n) ra[idx] = x;
  }
  ra[n - 1] = ra[n - 2];
  return ra;
}

// Que được chọn nhô lên: mỗi nhịp xóc mạnh đẩy que lên một nấc (ít dần khi đã cao),
// giữa hai nhịp que trượt xuống một ít vì ma sát không giữ hết — đúng cảnh lắc xăm thật.
export function queNhoLen(lac, thoiLuong, caoToiDa = 98) {
  const mau = boLayMau(thoiLuong);
  let cao = 0, v = 0, nen = 0, vanTocTruoc = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const u = t / thoiLuong;
    const idx = Math.min(lac.moc.length - 1, Math.round(u * (lac.moc.length - 1)));
    const vanToc = lac.vanToc[idx];
    // Đỉnh nhịp: vận tốc góc đổi dấu khi ống đang nghiêng mạnh.
    if (u > 0.14 && u < 0.92 && vanTocTruoc !== 0 && Math.sign(vanToc) !== Math.sign(vanTocTruoc)
        && Math.abs(lac.goc[idx]) > 6) {
      nen += (caoToiDa - nen) * 0.17;
      v += 155 * (1 - nen / caoToiDa); // cú hất của nhịp xóc
    }
    vanTocTruoc = vanToc;
    mau.ghi(t, { cao });
    if (u > 0.82) nen += (caoToiDa - nen) * 8 * DT; // nhịp cuối que bị hất hẳn ra
    else nen *= 1 - 0.95 * DT; // ma sát giữ không hết: nền trượt xuống dần giữa hai nhịp
    const a = 62 * (nen - cao) - 5 * v - 74; // lò xo giữ yếu + trọng lực kéo trượt xuống
    v += a * DT; cao = Math.max(0, cao + v * DT);
  }
  // Cuối cảnh que phải nhô hẳn để bật ra.
  const ket = mau.xong();
  ket.cao[ket.cao.length - 1] = caoToiDa;
  return ket;
}

// Que bật khỏi ống, bay theo parabol, chạm bàn nảy 2 nhịp rồi nằm lắc tắt dần.
export function queRoiXuongBan(thoiLuong = 2.1) {
  const mau = boLayMau(thoiLuong);
  const MAT_BAN = 128; // px dưới điểm xuất phát
  let x = 0, y = 0, vx = 86, vy = -235, goc = 5, vGoc = 96, chamBan = false;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const caoTrenBan = Math.max(0, MAT_BAN - y);
    mau.ghi(t, {
      x, y, goc,
      bong: kep(1 - caoTrenBan / 260, 0.35, 1), // càng cao bóng càng nhỏ/mờ
    });
    if (!chamBan) vy += 780 * DT; // trọng lực
    x += vx * DT; y += vy * DT; goc += vGoc * DT;
    if (y >= MAT_BAN && vy > 0) {
      y = MAT_BAN;
      if (vy > 95) { // nảy: hoàn nguyên 0,38, ma sát ăn vận tốc ngang + quay
        vy = -vy * 0.38; vx *= 0.42; vGoc = -vGoc * 0.32;
      } else { // nằm xuống: lắc quanh góc nằm, tắt dần
        vy = 0; vx *= 0.6; chamBan = true;
      }
    }
    if (chamBan) {
      const a = 460 * (84 - goc) - 24 * vGoc;
      vGoc += a * DT;
      y = MAT_BAN; vy = 0; x += vx * DT; vx *= 1 - 6 * DT; // trượt tắt dần trên mặt bàn
    }
  }
  return mau.xong();
}

// Đồng xu tung: bay parabol, quay gần đều trong không khí, chạm đất nảy thấp dần,
// quay chậm lại vì ma sát, cuối lắc lư (tuế sai) rồi nằm yên.
export function xuTungLen({ thoiLuong = 1.05, lech = 0, hat = 7 } = {}) {
  const mau = boLayMau(thoiLuong);
  const rng = rngHat(hat * 7919 + 13);
  let x = 0, y = 0, vx = lech * 16, vy = -(282 + rng() * 36);
  let lat = 0, vLat = 900 + rng() * 170; // độ/giây
  let lechZ = 0, vLechZ = lech * 55, nam = false;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    mau.ghi(t, {
      x, y, lat, lechZ,
      bong: kep(1 + y / 150, 0.32, 1),
    });
    if (!nam) {
      vy += 905 * DT;
      vLat *= 1 - 0.06 * DT; // cản không khí rất nhẹ
      x += vx * DT; y += vy * DT; lat += vLat * DT; lechZ += vLechZ * DT;
      vLechZ += (-60 * lechZ - 4 * vLechZ) * DT;
      if (y >= 0 && vy > 0) {
        y = 0;
        if (vy > 150) { vy = -vy * 0.34; vx *= 0.55; vLat *= 0.52; vLechZ += (rng() - 0.5) * 130; }
        else { nam = true; vy = 0; }
      }
    } else {
      // Nằm trên mặt: lắc lư tắt dần, mặt xu chốt dần về phẳng.
      const dichLat = Math.round(lat / 360) * 360;
      vLat += (950 * (dichLat - lat) - 42 * vLat) * DT; lat += vLat * DT;
      vLechZ += (-190 * lechZ - 13 * vLechZ) * DT; lechZ += vLechZ * DT;
    }
  }
  return mau.xong();
}

// Lá bài rút ra: bay có lực cản (rơi chậm dần tới vận tốc cuối), phấp phới hai bên,
// lật mặt với vận tốc góc tăng rồi giảm, chạm bàn nảy nhẹ + lắc tắt dần.
export function laBaiBay({ thoiLuong = 1.15, huong = 1, hat = 3 } = {}) {
  const mau = boLayMau(thoiLuong);
  const rng = rngHat(hat * 104729 + 5);
  let x = huong * (46 + rng() * 9), vx = -huong * 102;
  let y = -158, vy = -52;
  let lat = 0, vLat = 0;
  let ngua = 60, vNgua = 0;
  let lechZ = huong * 7, nam = false, tNam = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    mau.ghi(t, {
      x, y, lat, ngua, lechZ,
      bong: kep(1 + y / 190, 0.22, 1),
    });
    if (!nam) {
      // Lực cản tỉ lệ bình phương vận tốc: lá bài nhẹ nên rơi chậm, không lao như đá.
      vy += (560 - 0.011 * vy * Math.abs(vy)) * DT;
      vx += (-1.9 * vx) * DT;
      x += vx * DT; y += vy * DT;
      // Lật mặt: mô-men tay lúc rút, cản khí hãm dần về 180 độ.
      vLat += (3300 * (1 - lat / 180) - 7.6 * vLat) * DT;
      lat = Math.min(186, lat + vLat * DT);
      vNgua += (150 * (0 - ngua) - 9 * vNgua) * DT; ngua += vNgua * DT;
      lechZ = huong * 7 * Math.sin(t * 9 + hat) * Math.max(0, 1 - t / thoiLuong);
      if (y >= 0 && vy > 0) {
        y = 0;
        if (vy > 120) { vy = -vy * 0.16; vx *= 0.4; } // nảy rất thấp, bài mềm
        else { nam = true; tNam = t; vy = 0; }
      }
    } else {
      const dt2 = t - tNam;
      vLat += (760 * (180 - lat) - 30 * vLat) * DT; lat += vLat * DT;
      vNgua += (240 * (0 - ngua) - 15 * vNgua) * DT; ngua += vNgua * DT;
      lechZ *= Math.exp(-6 * DT);
      y = -2.2 * Math.exp(-9 * dt2) * Math.abs(Math.sin(dt2 * 22)); // vỗ xuống bàn rồi yên
    }
  }
  return mau.xong();
}

// Xào riffle một nửa bộ bài: tách ra nghiêng, từng lá mỏng tuột xuống theo trọng lực
// vào chồng giữa (thời điểm tuột không đều, hai nửa lệch nhau), rồi gộp lại.
export function xaoRiffle({ thoiLuong = 1.05, trai = true, hat = 11 } = {}) {
  const mau = boLayMau(thoiLuong, 16); // 15fps: xao bai nhieu la cung luc, giam nut native
  const rng = rngHat(hat * 31 + (trai ? 3 : 17));
  const dau = trai ? -1 : 1;
  const SO_LA = 7;
  const la = Array.from({ length: SO_LA }, (_, i) => ({
    thaLuc: 0.3 + i * 0.055 + rng() * 0.05, // giây, tuột không đều
    y: 0, vy: 0, goc: 0, vGoc: 0, daTha: false,
    dichY: 30 + i * 2.6, dichGoc: dau * (3 + rng() * 7),
  }));
  let goc = 0, vGoc = 0, tach = 0, vTach = 0, nang = 0, vNang = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const u = t / thoiLuong;
    const giaTri = { goc, tach, nang };
    la.forEach((l, i) => { giaTri[`la${i}Y`] = l.y; giaTri[`la${i}G`] = l.goc; });
    mau.ghi(t, giaTri);
    // Đích theo pha: tách (0-0,28) -> giữ nghiêng cho lá tuột (0,28-0,72) -> gộp (0,72-1)
    const mo = muot(0, 0.28, u) * (1 - muot(0.68, 0.86, u));
    const dichGoc = dau * 41 * mo;
    vGoc += (170 * (dichGoc - goc) - 18 * vGoc) * DT; goc += vGoc * DT;
    vTach += (170 * (dau * 54 * mo - tach) - 18 * vTach) * DT; tach += vTach * DT;
    vNang += (170 * (-17 * mo - nang) - 13 * vNang) * DT; nang += vNang * DT;
    for (const l of la) {
      if (t >= l.thaLuc && u < 0.74) l.daTha = true;
      if (l.daTha && u < 0.74) {
        l.vy += (900 - 0.02 * l.vy * Math.abs(l.vy)) * DT; // rơi có cản khí
        l.y = Math.min(l.dichY, l.y + l.vy * DT);
        if (l.y >= l.dichY) l.vy = 0;
        l.vGoc += (160 * (l.dichGoc - l.goc) - 11 * l.vGoc) * DT; l.goc += l.vGoc * DT;
      } else if (u >= 0.74) { // gộp chồng: lá bị ép về vị trí trong bộ
        l.vy += (220 * (0 - l.y) - 15 * l.vy) * DT; l.y += l.vy * DT;
        l.vGoc += (220 * (0 - l.goc) - 15 * l.vGoc) * DT; l.goc += l.vGoc * DT;
      }
    }
  }
  return mau.xong();
}

// Ngọn lửa nến: tổng các sóng sin nguyên chu kỳ (lặp liền mạch) + nghiêng theo gió nhẹ.
export function luaNen(thoiLuong = 3.6, hat = 5) {
  const mau = boLayMau(thoiLuong);
  const rng = rngHat(hat * 97 + 1);
  const song = Array.from({ length: 5 }, (_, i) => ({
    chuKy: 3 + i * 2 + Math.floor(rng() * 3),
    bien: 0.16 / (i + 1),
    pha: rng() * Math.PI * 2,
  }));
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const u = t / thoiLuong;
    let sang = 0.78, nghieng = 0;
    for (const s of song) {
      sang += s.bien * Math.sin(2 * Math.PI * s.chuKy * u + s.pha);
      nghieng += s.bien * 26 * Math.sin(2 * Math.PI * (s.chuKy + 1) * u + s.pha + 1.2);
    }
    mau.ghi(t, { sang: kep(sang, 0.45, 1), nghieng });
  }
  return mau.xong();
}

// Đèn lồng đu đưa: con lắc thật, gió thổi từng đợt ngẫu nhiên xác định, lặp 12 giây.
export function denLongDu(thoiLuong = 12, hat = 9) {
  const mau = boLayMau(thoiLuong);
  const rng = rngHat(hat * 613 + 7);
  const dotGio = Array.from({ length: 7 }, () => ({
    luc: rng() * thoiLuong, manh: (rng() - 0.5) * 1.5,
  }));
  let goc = 0.09, v = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    mau.ghi(t, { goc: (goc * 180) / Math.PI });
    let gio = 0;
    for (const d of dotGio) {
      const dt2 = t - d.luc;
      if (dt2 > 0 && dt2 < 1.6) gio += d.manh * Math.sin((dt2 / 1.6) * Math.PI);
    }
    const a = -7.4 * Math.sin(goc) - 0.16 * v + gio; // g/L của dây treo ~0,45 m
    v += a * DT; goc += v * DT;
  }
  return mau.xong();
}

// Gieo ba đồng xu như ngoài đời: xóc chụm trong lòng bàn tay (xu va nhau lách cách,
// lệch pha từng đồng), hất ra mặt bàn, bay parabol lật mặt, chạm khăn nảy thấp dần,
// trượt/ lắc tuế sai tắt dần rồi nằm phẳng đúng mặt đã gieo.
// Mặt chữ (ngửa = 3) khi tổng số nửa vòng lật là chẵn, mặt sau (sấp = 2) khi lẻ —
// mặt hiện cuối cảnh do chính vòng lật quyết định, không đổi hình giữa chừng.
// Vị trí nằm cuối theo phối cảnh mặt bàn: đồng gần thấp + to hơn, đồng xa cao + nhỏ hơn.
export function xuGieoThat({ mat = 3, lech = 0, hat = 7, thoiLuong = 1.9 } = {}) {
  const mau = boLayMau(thoiLuong);
  const rng = rngHat(hat * 2654435761 + lech * 97 + 11);
  const XOC = 0.42; // giây xóc trong tay trước khi hất
  const dichX = lech * 88;
  const dichY = -lech * 24;
  const sau = 1 - lech * 0.07; // phối cảnh: gần to, xa nhỏ
  const LAT_NAM = 58; // góc nằm phẳng trên bàn nhìn xiên
  // Số nửa vòng lật: 5..8, chẵn/lẻ chốt đúng mặt thật.
  let nuaVong = 5 + Math.floor(rng() * 4);
  if ((nuaVong % 2 === 0) !== (mat === 3)) nuaVong += 1;
  const dichLat = LAT_NAM + nuaVong * 180;
  const xoayCuoi = (rng() - 0.5) * 56; // chữ trên mặt xu nằm lệch tự nhiên
  const phaXoc = rng() * Math.PI * 2;
  let x = lech * 15, y = -92, vx = 0, vy = 0;
  let lat = LAT_NAM, vLat = 0, xoay = (rng() - 0.5) * 30, vXoay = 0;
  let lechZ = 0, vLechZ = 0, daHat = false, nam = false, tNam = 0, lanNay = 0;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const caoTrenBan = Math.max(0, dichY - y);
    mau.ghi(t, {
      x, y, lat, xoay, lechZ,
      tiLe: sau * (nam ? 1 : 0.97 + 0.03 * Math.min(1, t / XOC)),
      bong: kep(1 - caoTrenBan / 300, 0.3, 1),
      bongX: x + 9 + caoTrenBan * 0.07,
      bongY: dichY + 30 * sau,
      // Ánh sáng quét qua mặt xu theo góc lật; cạnh xu lộ rõ khi xu dựng đứng.
      sang: Math.max(0, Math.cos(((lat - LAT_NAM) * Math.PI) / 180)),
      day: Math.abs(Math.sin(((lat - LAT_NAM) * Math.PI) / 180)),
    });
    if (t < XOC) {
      // Xóc trong tay: ba đồng chụm giữa, va nhau giật cục không đều, tay nâng lên cuối nhịp.
      const vao = muot(0, 0.12, t / XOC);
      const va = Math.sin(t * 57 + phaXoc) * 3.4 + Math.sin(t * 91 + phaXoc * 2) * 1.8;
      x = lech * 15 + va * vao;
      y = -92 + (Math.sin(t * 49 + phaXoc) * 4.6 - 14 * muot(0.72, 1, t / XOC)) * vao;
      lat = LAT_NAM + Math.sin(t * 43 + phaXoc) * 17 * vao;
      xoay += Math.sin(t * 37 + phaXoc) * 26 * DT * vao;
      lechZ = Math.sin(t * 53 + phaXoc) * 6 * vao;
      continue;
    }
    if (!daHat) {
      daHat = true;
      vx = (dichX - x) / 0.8 + (rng() - 0.5) * 22;
      vy = -(238 + rng() * 36);
      vLat = (dichLat - lat) / 1.02; // lật nhanh lúc đầu, ma sát hãm dần
      vXoay = (xoayCuoi - xoay) / 0.9;
      vLechZ = (rng() - 0.5) * 160;
    }
    if (!nam) {
      vy += 1150 * DT;
      vx *= 1 - 0.22 * DT;
      vLat *= 1 - 0.34 * DT; // cản khí + mất đà lật
      x += vx * DT; y += vy * DT; lat += vLat * DT; xoay += vXoay * DT;
      vXoay *= 1 - 1.4 * DT;
      vLechZ += (-90 * lechZ - 5 * vLechZ) * DT; lechZ += vLechZ * DT;
      if (y >= dichY && vy > 0) {
        y = dichY;
        if (vy > 235 && lanNay < 3) {
          // Chạm khăn: nảy thấp dần, trượt ăn vận tốc, lật chậm hẳn sau mỗi lần chạm.
          vy = -vy * (0.3 + rng() * 0.07);
          vx *= 0.34; vLat *= 0.46; vXoay *= 0.5;
          vLechZ += (rng() - 0.5) * 190;
          lanNay += 1;
        } else { nam = true; tNam = t; vy = 0; }
      }
    } else {
      // Nằm trên khăn: lắc tuế sai quanh mặt phẳng, trượt về chỗ rồi yên hẳn.
      const dt2 = t - tNam;
      vLat += (2400 * (dichLat - lat) - 74 * vLat) * DT; lat += vLat * DT;
      vx += (300 * (dichX - x) - 26 * vx) * DT; x += vx * DT;
      vXoay += (170 * (xoayCuoi - xoay) - 16 * vXoay) * DT; xoay += vXoay * DT;
      vLechZ += (-230 * lechZ - 15 * vLechZ) * DT; lechZ += vLechZ * DT;
      y = dichY - 2.4 * Math.exp(-8 * dt2) * Math.abs(Math.sin(dt2 * 24));
    }
  }
  return mau.xong();
}

// Rút một lá như ngoài đời: lá trượt ra khỏi bộ bài trên bàn, được nhấc lên,
// bay vòng cung có cản khí + phấp phới, lật mặt giữa đường, chạm khăn nảy rất thấp,
// lắc tắt dần rồi nằm lệch tự nhiên đúng vị trí trải. Bóng trên khăn nhỏ/mờ khi
// lá ở cao, đậm và rõ khi chạm bàn; ánh sáng quét qua mặt giấy theo góc lật.
// tuX: độ lệch ngang từ bộ bài (giữa sân khấu) tới ô trải của lá này (px).
export function laBaiRutThat({ tuX = 0, hat = 3, thoiLuong = 1.5 } = {}) {
  const mau = boLayMau(thoiLuong, 16); // 15fps: toi 10 la cung bay, giam nut native chong thoat app
  const rng = rngHat(hat * 2246822519 + 19);
  const TRUOT = 0.34; // giây lá trượt ra khỏi bộ trước khi nhấc
  const dichZ = (rng() - 0.5) * 7; // nằm lệch tự nhiên, không thẳng hàng máy móc
  const LAT_NAM = 24; // lá nằm trên bàn nhìn xiên từ trên xuống
  let x = tuX, y = -196, vx = 0, vy = 0;
  let lat = 0, vLat = 0; // rotateY: 0 lưng bài -> 180 mặt bài
  let ngua = 46, vNgua = 0; // rotateX ngửa theo mặt bàn
  let lechZ = (rng() - 0.5) * 5, vLechZ = 0;
  let daNhat = false, nam = false, tNam = 0, lanNay = 0;
  const phaPhap = rng() * Math.PI * 2;
  for (let t = 0; t <= thoiLuong + 1e-9; t += DT) {
    const caoTrenBan = Math.max(0, -y);
    const cong = daNhat && !nam ? Math.sin(t * 13 + phaPhap) * 4.5 * Math.exp(-2.2 * Math.max(0, t - TRUOT)) : 0;
    mau.ghi(t, {
      x, y, lat, ngua, lechZ, xoayZ: lechZ + cong,
      tiLe: 0.8 + 0.2 * muot(0, 0.85, t / thoiLuong),
      bong: kep(1 - caoTrenBan / 320, 0.18, 1),
      bongX: x + 8 + caoTrenBan * 0.08,
      bongY: 58,
      sang: Math.max(0, Math.sin((lat * Math.PI) / 180)) * 0.5,
      cong,
    });
    if (t < TRUOT) {
      // Trượt ra khỏi bộ: lá dưới cùng bị kéo xuống một đoạn, hơi xiên, vẫn úp mặt.
      const u = muot(0, 1, t / TRUOT);
      x = tuX * (1 - 0.12 * u);
      y = -196 + 34 * u;
      ngua = 46 - 6 * u;
      lechZ = lechZ * (1 - DT) + Math.sin(t * 21 + phaPhap) * 0.9 * DT * 8;
      continue;
    }
    if (!daNhat) {
      daNhat = true;
      vx = -x / 0.72; // bay về ô trải của mình
      vy = -(255 + rng() * 35); // nhấc lên khỏi bàn
      vLat = 430 + rng() * 60; // lật mặt: nhanh lúc đầu, cản khí hãm dần
      vLechZ = (rng() - 0.5) * 90;
    }
    if (!nam) {
      // Trọng lực + cản khí bậc hai: lá giấy nhẹ, rơi chậm và phấp phới hai bên.
      vy += (1280 - 0.0075 * vy * Math.abs(vy)) * DT;
      vx += (-2.6 * x - 2.2 * vx) * DT; // tay đưa lá về ô trải, cản khí hãm
      x += vx * DT; y += vy * DT;
      vLat += (2100 * (1 - lat / 180) - 7.5 * vLat) * DT;
      lat = Math.min(193, lat + vLat * DT); // lật quá đà một chút rồi hồi lại
      vNgua += (170 * (LAT_NAM - ngua) - 10 * vNgua) * DT; ngua += vNgua * DT;
      vLechZ += (-70 * (lechZ - dichZ) - 4.5 * vLechZ) * DT; lechZ += vLechZ * DT;
      if (y >= 0 && vy > 0) {
        y = 0;
        if (vy > 210 && lanNay < 2) { vy = -vy * 0.14; vx *= 0.35; lanNay += 1; }
        else { nam = true; tNam = t; vy = 0; }
      }
    } else {
      // Chạm khăn: vỗ xuống, lắc tắt dần, trượt về đúng ô rồi yên hẳn.
      const dt2 = t - tNam;
      vLat += (1500 * (180 - lat) - 46 * vLat) * DT; lat += vLat * DT;
      vx += (320 * (0 - x) - 27 * vx) * DT; x += vx * DT;
      vNgua += (300 * (LAT_NAM - ngua) - 19 * vNgua) * DT; ngua += vNgua * DT;
      vLechZ += (-200 * (lechZ - dichZ) - 15 * vLechZ) * DT; lechZ += vLechZ * DT;
      y = -2.6 * Math.exp(-8.5 * dt2) * Math.abs(Math.sin(dt2 * 23));
    }
  }
  return mau.xong();
}
