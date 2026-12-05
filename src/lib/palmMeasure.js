// Do luong chi tay tu ket qua nhan dien may (MediaPipe landmark + mask ONNX).
// File nay THUAN LOGIC, khong import thu vien native -> test duoc bang Node.
//
// Convention cat ROI bam dung pipeline huan luyen cua mo hinh palm-line-reader
// (samuelwbarber/palm-line-reader, MIT): xoay ngon huong len tren (truc co tay ->
// goc ngon giua thang dung), cat khung bao landmark + le, lat tay phai thanh
// tay trai chuan, resize thang 512x512 (khong letterbox).
// Khac biet nho: le cat dung ti le 8% canh khung bao thay vi 100px co dinh,
// de on dinh theo do phan giai anh chup dien thoai.

// Chi so 21 diem moc MediaPipe Hands
export const LM = {
  WRIST: 0,
  THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
};

// Lop mask cua mo hinh ONNX: 0 nen, 1 tam dao, 2 tri dao, 3 sinh dao
export const LOP_MASK = { 1: 'tam-dao', 2: 'tri-dao', 3: 'sinh-dao' };

export const ROI_SIZE = 512;
export const IMAGENET_MEAN = [0.485, 0.456, 0.406];
export const IMAGENET_STD = [0.229, 0.224, 0.225];

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Ma tran xoay quanh tam (cx, cy) theo cong thuc cv2.getRotationMatrix2D.
// Tra ve ham xoay diem {x,y} -> {x,y} va ham xoay nguoc.
function maTranXoay(cx, cy, gocDo) {
  const rad = (gocDo * Math.PI) / 180;
  const alpha = Math.cos(rad);
  const beta = Math.sin(rad);
  return {
    xoay: p => ({
      x: alpha * (p.x - cx) + beta * (p.y - cy) + cx,
      y: -beta * (p.x - cx) + alpha * (p.y - cy) + cy,
    }),
    xoayNguoc: p => ({
      x: alpha * (p.x - cx) - beta * (p.y - cy) + cx,
      y: beta * (p.x - cx) + alpha * (p.y - cy) + cy,
    }),
  };
}

// Chon goc xoay de truc co tay -> goc ngon giua thang dung, ngon huong len.
// ptsPx: 21 diem moc theo pixel tren anh lam viec.
// Tra ve { gocDo, tam: {x,y}, diemXoay: [...] } hoac null neu du lieu khong hop le.
export function chonGocXoay(ptsPx) {
  if (!ptsPx || ptsPx.length < 21) return null;
  const coTay = ptsPx[LM.WRIST];
  const gocNgonGiua = ptsPx[LM.MIDDLE_MCP];
  if (!coTay || !gocNgonGiua) return null;
  const tam = {
    x: ptsPx.reduce((s, p) => s + p.x, 0) / ptsPx.length,
    y: ptsPx.reduce((s, p) => s + p.y, 0) / ptsPx.length,
  };
  const vx = gocNgonGiua.x - coTay.x;
  const vy = gocNgonGiua.y - coTay.y;
  const theta = (Math.atan2(vx, -vy) * 180) / Math.PI;

  let best = null;
  for (const goc of [theta, -theta]) {
    const m = maTranXoay(tam.x, tam.y, goc);
    const diemXoay = ptsPx.map(p => m.xoay(p));
    // Goc ngon giua phai nam TREN co tay (y nho hon)
    if (diemXoay[LM.MIDDLE_MCP].y >= diemXoay[LM.WRIST].y) continue;
    const dx = Math.abs(diemXoay[LM.MIDDLE_MCP].x - diemXoay[LM.WRIST].x);
    if (!best || dx < best.dx) best = { gocDo: goc, tam, diemXoay, dx };
  }
  if (!best) {
    const m = maTranXoay(tam.x, tam.y, theta);
    best = { gocDo: theta, tam, diemXoay: ptsPx.map(p => m.xoay(p)), dx: Infinity };
  }
  return best;
}

// Tinh tham so cat ROI: khung bao landmark sau khi xoay + le, va co lat hay khong.
// landmarks: [{x,y,z} chuan hoa 0..1], w/h: kich thuoc anh lam viec (pixel),
// handedness: 'Left' | 'Right' | null (nhan cua MediaPipe).
// Tra ve { gocDo, tam, x0, y0, x1, y1, lat } (toa do pixel trong khong gian da xoay)
// hoac null neu khong tinh duoc.
export function tinhThamSoRoi(landmarks, w, h, handedness) {
  if (!landmarks || landmarks.length < 21 || !w || !h) return null;
  const ptsPx = landmarks.map(p => ({ x: p.x * w, y: p.y * h }));
  const chon = chonGocXoay(ptsPx);
  if (!chon) return null;
  const xs = chon.diemXoay.map(p => p.x);
  const ys = chon.diemXoay.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const le = Math.max(20, Math.round(0.08 * Math.max(maxX - minX, maxY - minY)));
  return {
    gocDo: chon.gocDo,
    tam: chon.tam,
    x0: minX - le,
    y0: minY - le,
    x1: maxX + le,
    y1: maxY + le,
    // Mo hinh huan luyen tren tay "Left" theo nhan MediaPipe: tay con lai lat ngang.
    lat: handedness !== 'Left',
  };
}

// Anh xa mot diem chuan hoa (u, v) trong ROI 512 ve toa do chuan hoa tren anh goc.
// Dung de ve overlay len anh nguoi dung chup.
export function roiToAnhGoc(u, v, thamSo, w, h) {
  const uu = thamSo.lat ? 1 - u : u;
  const rx = thamSo.x0 + uu * (thamSo.x1 - thamSo.x0);
  const ry = thamSo.y0 + v * (thamSo.y1 - thamSo.y0);
  const m = maTranXoay(thamSo.tam.x, thamSo.tam.y, thamSo.gocDo);
  const src = m.xoayNguoc({ x: rx, y: ry });
  return { x: src.x / w, y: src.y / h };
}

// Cat + xoay + lat + resize anh RGBA (w x h) thanh ROI 512x512 RGBA.
// rgba: Uint8Array/Uint8ClampedArray RGBA row-major. Tra ve Uint8ClampedArray 512*512*4.
export function warpRoi(rgba, w, h, thamSo, outSize = ROI_SIZE) {
  const out = new Uint8ClampedArray(outSize * outSize * 4);
  const m = maTranXoay(thamSo.tam.x, thamSo.tam.y, thamSo.gocDo);
  const cropW = thamSo.x1 - thamSo.x0;
  const cropH = thamSo.y1 - thamSo.y0;
  for (let oy = 0; oy < outSize; oy++) {
    const v = (oy + 0.5) / outSize;
    const ry = thamSo.y0 + v * cropH;
    for (let ox = 0; ox < outSize; ox++) {
      const u = (ox + 0.5) / outSize;
      const uu = thamSo.lat ? 1 - u : u;
      const rx = thamSo.x0 + uu * cropW;
      const src = m.xoayNguoc({ x: rx, y: ry });
      const o = (oy * outSize + ox) * 4;
      // Bilinear; ngoai anh thi de trong suot (den)
      const sx = src.x - 0.5;
      const sy = src.y - 0.5;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy <= 1; dy++) {
        for (let dx = 0; dx <= 1; dx++) {
          const px = x0 + dx;
          const py = y0 + dy;
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          const trong = (dx === 0 ? 1 - fx : fx) * (dy === 0 ? 1 - fy : fy);
          const i = (py * w + px) * 4;
          r += rgba[i] * trong;
          g += rgba[i + 1] * trong;
          b += rgba[i + 2] * trong;
          a += rgba[i + 3] * trong;
        }
      }
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = a;
    }
  }
  return out;
}

// RGBA 512 -> tensor NCHW chuan hoa ImageNet (dung contract cua mo hinh).
export function chuanHoaTensor(rgba512, size = ROI_SIZE) {
  const plane = size * size;
  const chw = new Float32Array(3 * plane);
  for (let i = 0, p = 0; i < plane; i++, p += 4) {
    chw[i] = (rgba512[p] / 255 - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
    chw[plane + i] = (rgba512[p + 1] / 255 - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
    chw[2 * plane + i] = (rgba512[p + 2] / 255 - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
  }
  return chw;
}

// Argmax theo truc lop tren logits [C, HW] (class-major).
export function argmaxCHW(logits, numClasses, hw) {
  const mask = new Uint8Array(hw);
  for (let i = 0; i < hw; i++) {
    let best = 0;
    let bestVal = logits[i];
    for (let c = 1; c < numClasses; c++) {
      const v = logits[c * hw + i];
      if (v > bestVal) {
        bestVal = v;
        best = c;
      }
    }
    mask[i] = best;
  }
  return mask;
}

// Dem thanh phan lien thong cua mot lop tren mask da ha xuong 128x128.
// Tra ve mang kich thuoc cac thanh phan (so o), sap xep giam dan.
function thanhPhanLienThong(mask, size, lop) {
  const S = 128;
  const buoc = size / S;
  const grid = new Uint8Array(S * S);
  for (let gy = 0; gy < S; gy++) {
    for (let gx = 0; gx < S; gx++) {
      // O 128 duoc danh dau neu co it nhat 1 pixel cua lop trong khoi buoc x buoc
      let co = 0;
      const yStart = Math.floor(gy * buoc);
      const xStart = Math.floor(gx * buoc);
      for (let dy = 0; dy < buoc && !co; dy++) {
        for (let dx = 0; dx < buoc; dx++) {
          if (mask[(yStart + dy) * size + (xStart + dx)] === lop) { co = 1; break; }
        }
      }
      grid[gy * S + gx] = co;
    }
  }
  const daTham = new Uint8Array(S * S);
  const ketQua = [];
  const stack = [];
  for (let i = 0; i < S * S; i++) {
    if (!grid[i] || daTham[i]) continue;
    let dem = 0;
    stack.length = 0;
    stack.push(i);
    daTham[i] = 1;
    while (stack.length) {
      const cur = stack.pop();
      dem++;
      const cx = cur % S;
      const cy = (cur / S) | 0;
      const ke = [];
      if (cx > 0) ke.push(cur - 1);
      if (cx < S - 1) ke.push(cur + 1);
      if (cy > 0) ke.push(cur - S);
      if (cy < S - 1) ke.push(cur + S);
      for (const n of ke) {
        if (grid[n] && !daTham[n]) {
          daTham[n] = 1;
          stack.push(n);
        }
      }
    }
    ketQua.push(dem);
  }
  return ketQua.sort((a, b) => b - a);
}

// Do mot lop duong tren mask 512: so pixel, khung bao, do dai tuong doi,
// so doan dut, do cong (cho duong chay ngang).
export function doMotDuong(mask, size, lop) {
  let dem = 0;
  let minX = size, maxX = -1, minY = size, maxY = -1;
  let tongYTrai = 0, demTrai = 0, tongYPhai = 0, demPhai = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (mask[y * size + x] !== lop) continue;
      dem++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (dem === 0) {
    return { lop, dem: 0, doDaiTuongDoi: 0, soDoan: 0, congXuong: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }
  const rongX = maxX - minX + 1;
  // Do cong: so sanh y trung binh o 25% trai va 25% phai cua khung bao
  const nguongTrai = minX + rongX * 0.25;
  const nguongPhai = maxX - rongX * 0.25;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (mask[y * size + x] !== lop) continue;
      if (x <= nguongTrai) { tongYTrai += y; demTrai++; }
      if (x >= nguongPhai) { tongYPhai += y; demPhai++; }
    }
  }
  const congXuong = demTrai && demPhai ? tongYTrai / demTrai - tongYPhai / demPhai : 0;
  const thanhPhan = thanhPhanLienThong(mask, size, lop);
  const tongO = thanhPhan.reduce((s, n) => s + n, 0);
  const soDoan = thanhPhan.filter(n => tongO > 0 && n / tongO >= 0.08).length;
  const doDaiTuongDoi = Math.max(rongX, maxY - minY + 1) / size;
  return { lop, dem, doDaiTuongDoi, soDoan, congXuong, minX, maxX, minY, maxY };
}

// Anh xa so do mask sang ma lua chon trong chitay.js cho 3 duong chinh.
// Tra ve { 'sinh-dao': ma|null, 'tri-dao': ma|null, 'tam-dao': ma|null }
// null = may khong thay ro, giu nguyen cho nguoi dung tu chon.
export function goiYBaDuongChinh(mask, size = ROI_SIZE) {
  const sinh = doMotDuong(mask, size, 3);
  const tri = doMotDuong(mask, size, 2);
  const tam = doMotDuong(mask, size, 1);

  let maSinh = null;
  if (sinh.dem < 150) maSinh = 'mo-nhat';
  else if (sinh.soDoan >= 2) maSinh = 'dut-doan';
  else if (sinh.doDaiTuongDoi < 0.45) maSinh = 'ngan';
  else maSinh = 'dai-ro';

  let maTri = null;
  if (tri.dem >= 80) {
    if (tri.soDoan >= 2) maTri = 'dut-doan';
    else if (tri.congXuong > 28) maTri = 'cong-xuong';
    else if (tri.doDaiTuongDoi < 0.4) maTri = 'ngan';
    else maTri = 'dai-thang';
  }

  let maTam = null;
  if (tam.dem < 120) maTam = 'mo-nhat';
  else if (tam.soDoan >= 2) maTam = 'dut-doan';
  else if (tam.doDaiTuongDoi < 0.4) maTam = 'thang-ngan';
  else maTam = 'dai-ro';

  return { 'sinh-dao': maSinh, 'tri-dao': maTri, 'tam-dao': maTam };
}

// Lay diem overlay tu mask: moi lop lay toi da maxMoiDuong diem, toa do chuan hoa ROI.
// Tra ve [{ x, y, ma }] voi ma thuoc {'sinh-dao','tri-dao','tam-dao'}.
export function layDiemOverlay(mask, size = ROI_SIZE, maxMoiDuong = 140) {
  const diem = [];
  for (const lop of [1, 2, 3]) {
    const ma = LOP_MASK[lop];
    const cacDiem = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (mask[y * size + x] === lop) cacDiem.push({ x: (x + 0.5) / size, y: (y + 0.5) / size, ma });
      }
    }
    if (cacDiem.length === 0) continue;
    const buoc = Math.max(1, Math.ceil(cacDiem.length / maxMoiDuong));
    for (let i = 0; i < cacDiem.length; i += buoc) diem.push(cacDiem[i]);
  }
  return diem;
}

// --- Duong van menh bang xu ly anh co dien (giai doan 2, do tin cay thap) ---
// Tim "ranh toi doc" trong dai giua long ban tay tren ROI xam 512.
// gray: Uint8Array/Float32Array 512x512 muc xam 0..255.
// Tra ve { ma, doPhu, diem: [{x,y}] } — ma thuoc {'dai-ro','dut-doan','ngan','khong-co'}.
export function doDuongVanMenh(gray, size = ROI_SIZE) {
  const x0 = Math.floor(size * 0.36);
  const x1 = Math.floor(size * 0.64);
  const y0 = Math.floor(size * 0.42);
  const y1 = Math.floor(size * 0.97);
  const lech = 8; // khoang cach lay mau hai ben de tinh nen cuc bo

  // Do manh ranh toi tai (x, y): trung binh hai ben tru gia tri tai tam
  function manhRanh(x, y) {
    let trai = 0, phai = 0, demT = 0, demP = 0;
    for (let d = 5; d <= lech; d++) {
      if (x - d >= 0) { trai += gray[y * size + (x - d)]; demT++; }
      if (x + d < size) { phai += gray[y * size + (x + d)]; demP++; }
    }
    if (!demT || !demP) return 0;
    return (trai / demT + phai / demP) / 2 - gray[y * size + x];
  }

  // Cot co diem trung binh cao nhat
  let cotTot = -1;
  let diemTot = -Infinity;
  for (let x = x0; x <= x1; x++) {
    let tong = 0;
    for (let y = y0; y <= y1; y++) tong += manhRanh(x, y);
    const tb = tong / (y1 - y0 + 1);
    if (tb > diemTot) {
      diemTot = tb;
      cotTot = x;
    }
  }

  const NGUONG = 12; // muc xam: ranh phai toi hon nen it nhat 12 muc
  const hangCoRanh = [];
  let soHangCo = 0;
  let khoangTrongLonNhat = 0;
  let khoangTrongHienTai = 0;
  for (let y = y0; y <= y1; y++) {
    const manh = Math.max(manhRanh(cotTot - 1, y), manhRanh(cotTot, y), manhRanh(cotTot + 1, y));
    const co = manh > NGUONG;
    hangCoRanh.push(co);
    if (co) {
      soHangCo++;
      khoangTrongHienTai = 0;
    } else {
      khoangTrongHienTai++;
      if (khoangTrongHienTai > khoangTrongLonNhat) khoangTrongLonNhat = khoangTrongHienTai;
    }
  }
  const tongHang = y1 - y0 + 1;
  const doPhu = soHangCo / tongHang;
  const tiLeKhoangTrong = khoangTrongLonNhat / tongHang;

  let ma;
  if (diemTot < 4 || doPhu < 0.12) ma = 'khong-co';
  else if (doPhu >= 0.5) ma = 'dai-ro';
  else if (doPhu >= 0.28 && tiLeKhoangTrong > 0.18) ma = 'dut-doan';
  else if (doPhu >= 0.2) ma = 'ngan';
  else ma = 'khong-co';

  const diem = [];
  if (ma !== 'khong-co') {
    for (let i = 0; i < hangCoRanh.length; i += 4) {
      if (hangCoRanh[i]) diem.push({ x: (cotTot + 0.5) / size, y: (y0 + i + 0.5) / size, ma: 'van-menh' });
    }
  }
  return { ma, doPhu, diemTot, cot: cotTot, diem };
}

// Do hinh dang ban tay tu 21 diem moc (toa do chuan hoa hoac pixel, chi dung ti le).
// Tra ve { tiLeRong, tiLeNgon, goiY: { 'hinh-ban-tay': ma|null, 'ngon-tay': ma|null } }
export function doHinhBanTay(landmarks) {
  if (!landmarks || landmarks.length < 21) {
    return { tiLeRong: 0, tiLeNgon: 0, goiY: { 'hinh-ban-tay': null, 'ngon-tay': null } };
  }
  const daiLongBanTay = dist(landmarks[LM.WRIST], landmarks[LM.MIDDLE_MCP]);
  const rongLongBanTay = dist(landmarks[LM.INDEX_MCP], landmarks[LM.PINKY_MCP]);
  const daiNgonGiua =
    dist(landmarks[LM.MIDDLE_MCP], landmarks[LM.MIDDLE_PIP]) +
    dist(landmarks[LM.MIDDLE_PIP], landmarks[LM.MIDDLE_DIP]) +
    dist(landmarks[LM.MIDDLE_DIP], landmarks[LM.MIDDLE_TIP]);
  if (!daiLongBanTay) {
    return { tiLeRong: 0, tiLeNgon: 0, goiY: { 'hinh-ban-tay': null, 'ngon-tay': null } };
  }
  const tiLeRong = rongLongBanTay / daiLongBanTay;
  const tiLeNgon = daiNgonGiua / daiLongBanTay;

  let ngonTay = null;
  if (tiLeNgon >= 0.85) ngonTay = 'dai-thon';
  else if (tiLeNgon <= 0.65) ngonTay = 'ngan';

  let hinhBanTay = null;
  if (tiLeNgon >= 0.88 && tiLeRong <= 0.92) hinhBanTay = 'dai-gay';
  else if (tiLeRong >= 1.02 && tiLeNgon <= 0.72) hinhBanTay = 'day-chac';
  else if (tiLeRong >= 0.88 && tiLeRong <= 1.05 && tiLeNgon >= 0.7 && tiLeNgon <= 0.88) hinhBanTay = 'vuong';

  return { tiLeRong, tiLeNgon, goiY: { 'hinh-ban-tay': hinhBanTay, 'ngon-tay': ngonTay } };
}

// RGBA -> muc xam (cho xu ly anh co dien)
export function rgbaSangXam(rgba, size = ROI_SIZE) {
  const gray = new Float32Array(size * size);
  for (let i = 0, p = 0; i < size * size; i++, p += 4) {
    gray[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }
  return gray;
}
