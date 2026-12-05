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
export function layDiemOverlay(mask, size = ROI_SIZE, maxMoiDuong = 280) {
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

// --- Tim "ranh toi doc" bang xu ly anh co dien (do tin cay thap) ---
// gray: Float32Array 512x512 muc xam 0..255. vung: {x0, x1, y0, y1} theo pixel.
// Tra ve { doPhu, diemTot, cot, hangCoRanh, tiLeKhoangTrong, y0 }.
export function doRanhDoc(gray, size, vung) {
  const { x0, x1, y0, y1 } = vung;
  // Khoang cach lay mau hai ben de tinh nen cuc bo; ti le theo size de dung
  // duoc ca ROI do phan giai cao (768) lan ROI chuan 512.
  const tiLe = size / ROI_SIZE;
  const lech = Math.max(3, Math.round(8 * tiLe));
  const dTu = Math.max(2, Math.round(5 * tiLe));

  // Do manh ranh toi tai (x, y): trung binh hai ben tru gia tri tai tam
  function manhRanh(x, y) {
    let trai = 0, phai = 0, demT = 0, demP = 0;
    for (let d = dTu; d <= lech; d++) {
      if (x - d >= 0) { trai += gray[y * size + (x - d)]; demT++; }
      if (x + d < size) { phai += gray[y * size + (x + d)]; demP++; }
    }
    if (!demT || !demP) return 0;
    return (trai / demT + phai / demP) / 2 - gray[y * size + x];
  }

  // Cot co diem trung binh cao nhat
  let cotTot = x0;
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
  return { doPhu, diemTot, cot: cotTot, hangCoRanh, tiLeKhoangTrong, y0 };
}

// --- Duong van menh bang xu ly anh co dien (giai doan 2, do tin cay thap) ---
// Tim "ranh toi doc" trong dai giua long ban tay tren ROI xam 512.
// gray: Uint8Array/Float32Array 512x512 muc xam 0..255.
// Tra ve { ma, doPhu, diem: [{x,y}] } — ma thuoc {'dai-ro','dut-doan','ngan','khong-co'}.
export function doDuongVanMenh(gray, size = ROI_SIZE) {
  const kq = doRanhDoc(gray, size, {
    x0: Math.floor(size * 0.36),
    x1: Math.floor(size * 0.64),
    y0: Math.floor(size * 0.42),
    y1: Math.floor(size * 0.97),
  });
  const { doPhu, diemTot, cot: cotTot, hangCoRanh, tiLeKhoangTrong, y0 } = kq;

  let ma;
  if (diemTot < 4 || doPhu < 0.12) ma = 'khong-co';
  else if (doPhu >= 0.5) ma = 'dai-ro';
  else if (doPhu >= 0.28 && tiLeKhoangTrong > 0.18) ma = 'dut-doan';
  else if (doPhu >= 0.2) ma = 'ngan';
  else ma = 'khong-co';

  const diem = [];
  if (ma !== 'khong-co') {
    for (let i = 0; i < hangCoRanh.length; i += 2) {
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

// --- Tang tuong phan cuc bo (CLAHE + lam sac ranh) de bat duong chi tay mo/nhat ---
// gray: Float32Array size*size muc xam 0..255. Tra ve Float32Array moi da tang
// tuong phan: chia anh thanh luoi soO x soO o, can bang histogram tung o co gioi
// han clip (chong nhieu), noi suy tuyen tinh giua cac o de khong lo vet o; sau
// do lam sac bang mat na mo (unsharp) de ranh toi mong noi ro hon nen cuc bo.
export function tangTuongPhanCucBo(gray, size = ROI_SIZE, soO = 8, clipLimit = 3.0, heSoSac = 0.7) {
  const out = new Float32Array(size * size);
  const oW = Math.floor(size / soO);
  const oH = Math.floor(size / soO);
  if (oW < 4 || oH < 4) { out.set(gray); return out; }
  // Bang anh xa cho tung o
  const luts = [];
  for (let oy = 0; oy < soO; oy++) {
    for (let ox = 0; ox < soO; ox++) {
      const hist = new Float64Array(256);
      const xStart = ox * oW;
      const yStart = oy * oH;
      const xEnd = ox === soO - 1 ? size : xStart + oW;
      const yEnd = oy === soO - 1 ? size : yStart + oH;
      let tong = 0;
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const v = Math.max(0, Math.min(255, Math.round(gray[y * size + x])));
          hist[v]++;
          tong++;
        }
      }
      // Clip + phan phoi lai phan thua
      const clip = Math.max(1, (clipLimit * tong) / 256);
      let thua = 0;
      for (let i = 0; i < 256; i++) {
        if (hist[i] > clip) { thua += hist[i] - clip; hist[i] = clip; }
      }
      const cong = thua / 256;
      const lut = new Float32Array(256);
      let cum = 0;
      for (let i = 0; i < 256; i++) {
        cum += hist[i] + cong;
        lut[i] = tong > 0 ? (cum / tong) * 255 : i;
      }
      luts.push(lut);
    }
  }
  // Noi suy song tuyen tinh giua tam cac o ke can
  for (let y = 0; y < size; y++) {
    const fy = (y + 0.5) / oH - 0.5;
    const oy0 = Math.max(0, Math.min(soO - 1, Math.floor(fy)));
    const oy1 = Math.min(soO - 1, oy0 + 1);
    const ty = Math.max(0, Math.min(1, fy - oy0));
    for (let x = 0; x < size; x++) {
      const fx = (x + 0.5) / oW - 0.5;
      const ox0 = Math.max(0, Math.min(soO - 1, Math.floor(fx)));
      const ox1 = Math.min(soO - 1, ox0 + 1);
      const tx = Math.max(0, Math.min(1, fx - ox0));
      const v = Math.max(0, Math.min(255, Math.round(gray[y * size + x])));
      const a = luts[oy0 * soO + ox0][v];
      const b = luts[oy0 * soO + ox1][v];
      const c = luts[oy1 * soO + ox0][v];
      const d = luts[oy1 * soO + ox1][v];
      out[y * size + x] = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
    }
  }
  // Lam sac ranh (unsharp): tru nen mo cuc bo (blur hop 9x9 tach rieng 2 chieu)
  // de ranh toi mong dam hon, vung sang sang hon — giup ca mo hinh ONNX lan bo
  // do ranh co dien bat duoc duong mo.
  const R = 4;
  const tmp = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let tong = 0, dem = 0;
      for (let dx = -R; dx <= R; dx++) {
        const xx = x + dx;
        if (xx < 0 || xx >= size) continue;
        tong += out[y * size + xx];
        dem++;
      }
      tmp[y * size + x] = tong / dem;
    }
  }
  const mo = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let tong = 0, dem = 0;
      for (let dy = -R; dy <= R; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= size) continue;
        tong += tmp[yy * size + x];
        dem++;
      }
      mo[y * size + x] = tong / dem;
    }
  }
  for (let i = 0; i < size * size; i++) {
    out[i] = Math.max(0, Math.min(255, out[i] + heSoSac * (out[i] - mo[i])));
  }
  return out;
}

// Muc tang cuong MANH hon (o nho hon, clip cao hon, lam sac manh hon) de bat
// duong chi tay rat mo/nhat khi muc thuong chua du. Dung lam muc 3 trong
// pipeline da muc: anh goc -> tang thuong -> tang manh, roi hop nhat mask.
export function tangTuongPhanManh(gray, size = ROI_SIZE) {
  return tangTuongPhanCucBo(gray, size, 12, 4.5, 1.1);
}

// Tang tuong phan cuc bo cho anh RGBA: ap CLAHE len muc xam roi nhan ti le vao
// 3 kenh mau (giu mau tuong doi, chi doi do sang cuc bo).
export function tangTuongPhanRgba(rgba, size = ROI_SIZE, manh = false) {
  const gray = rgbaSangXam(rgba, size);
  const tang = manh ? tangTuongPhanManh(gray, size) : tangTuongPhanCucBo(gray, size);
  const out = new Uint8ClampedArray(rgba.length);
  for (let i = 0, p = 0; i < size * size; i++, p += 4) {
    const goc = gray[i];
    let tiLe = goc > 1 ? tang[i] / goc : 1;
    tiLe = Math.max(0.4, Math.min(2.5, tiLe));
    out[p] = rgba[p] * tiLe;
    out[p + 1] = rgba[p + 1] * tiLe;
    out[p + 2] = rgba[p + 2] * tiLe;
    out[p + 3] = rgba[p + 3];
  }
  return out;
}

// Chuyen 21 diem moc (toa do chuan hoa tren anh lam viec) sang toa do chuan hoa
// trong ROI 512 (nguoc cua roiToAnhGoc). Dung de xac dinh vung tim duong phu
// theo vi tri goc ngon that thay vi ti le co dinh.
export function landmarkSangRoi(landmarks, w, h, thamSo) {
  if (!landmarks || !thamSo) return null;
  const m = maTranXoay(thamSo.tam.x, thamSo.tam.y, thamSo.gocDo);
  const cropW = thamSo.x1 - thamSo.x0;
  const cropH = thamSo.y1 - thamSo.y0;
  return landmarks.map(p => {
    const r = m.xoay({ x: p.x * w, y: p.y * h });
    const uu = (r.x - thamSo.x0) / cropW;
    const v = (r.y - thamSo.y0) / cropH;
    return { x: thamSo.lat ? 1 - uu : uu, y: v };
  });
}

// Tim "ranh toi ngang" trong mot vung (cho duong hon nhan): moi hang co mot
// doan ngang lien tuc ma manh ranh vuot nguong thi coi la co duong.
// Tra ve { soDuong, cacDuong: [{y, x0, x1}], diemManhNhat } (toa do pixel).
export function doRanhNgang(gray, size, vung) {
  const { x0, x1, y0, y1 } = vung;
  const NGUONG = 12;
  const rongVung = x1 - x0 + 1;
  const tiLe = size / ROI_SIZE;
  const dTu = Math.max(2, Math.round(5 * tiLe));
  const dDen = Math.max(3, Math.round(8 * tiLe));

  function manhRanhNgang(x, y) {
    let tren = 0, duoi = 0, demT = 0, demD = 0;
    for (let d = dTu; d <= dDen; d++) {
      if (y - d >= 0) { tren += gray[(y - d) * size + x]; demT++; }
      if (y + d < size) { duoi += gray[(y + d) * size + x]; demD++; }
    }
    if (!demT || !demD) return 0;
    return (tren / demT + duoi / demD) / 2 - gray[y * size + x];
  }

  const hangCo = []; // { y, x0, x1, manh } cac hang co doan ranh du dai
  let diemManhNhat = 0;
  for (let y = y0; y <= y1; y++) {
    let chayDaiNhat = 0;
    let chayHienTai = 0;
    let chayBatDau = x0;
    let doanTot = null;
    let tongManh = 0;
    for (let x = x0; x <= x1; x++) {
      const manh = manhRanhNgang(x, y);
      if (manh > diemManhNhat) diemManhNhat = manh;
      if (manh > NGUONG) {
        if (chayHienTai === 0) chayBatDau = x;
        chayHienTai++;
        tongManh += manh;
        if (chayHienTai > chayDaiNhat) {
          chayDaiNhat = chayHienTai;
          doanTot = { x0: chayBatDau, x1: x, manh: tongManh / chayHienTai };
        }
      } else {
        chayHienTai = 0;
        tongManh = 0;
      }
    }
    if (doanTot && chayDaiNhat >= rongVung * 0.45) {
      hangCo.push({ y, x0: doanTot.x0, x1: doanTot.x1, manh: doanTot.manh });
    }
  }

  // Gom cac hang ke nhau (cho phep ho <= 2 hang) thanh tung duong
  const cacDuong = [];
  for (const h of hangCo) {
    const cuoi = cacDuong[cacDuong.length - 1];
    if (cuoi && h.y - cuoi.yCuoi <= 3) {
      cuoi.yCuoi = h.y;
      cuoi.soHang++;
      cuoi.tongY += h.y;
      cuoi.x0 = Math.min(cuoi.x0, h.x0);
      cuoi.x1 = Math.max(cuoi.x1, h.x1);
    } else {
      cacDuong.push({ yCuoi: h.y, soHang: 1, tongY: h.y, x0: h.x0, x1: h.x1 });
    }
  }
  const duongThat = cacDuong
    .filter(d => d.soHang >= 2)
    .map(d => ({ y: Math.round(d.tongY / d.soHang), x0: d.x0, x1: d.x1 }));
  return { soDuong: duongThat.length, cacDuong: duongThat, diemManhNhat };
}

// Dem cac vach doc NGAN (do dai 5..32px tren ROI 512) trong mot vung — dung
// cho duong con cai (vach doc rat nho o mep tay duoi goc ngon ut, ngay tren
// duong hon nhan). Moi cot quet tim cac doan doc lien tuc ma manh ranh toi
// vuot nguong; cac cot ke nhau co doan chong lap theo y duoc gom thanh 1 vach.
// Tra ve { soVach, diem: [{x, y}] } toa do pixel (tam tung vach).
export function doVachDocNgan(gray, size, vung) {
  const { x0, x1, y0, y1 } = vung;
  const NGUONG = 12;
  const tiLe = size / ROI_SIZE;
  const dTu = Math.max(2, Math.round(4 * tiLe));
  const dDen = Math.max(3, Math.round(7 * tiLe));
  const daiTu = Math.max(3, Math.round(5 * tiLe));
  const daiDen = Math.round(32 * tiLe);
  const rongToiDa = Math.round(14 * tiLe);
  function manhRanh(x, y) {
    let trai = 0, phai = 0, demT = 0, demP = 0;
    for (let d = dTu; d <= dDen; d++) {
      if (x - d >= 0) { trai += gray[y * size + (x - d)]; demT++; }
      if (x + d < size) { phai += gray[y * size + (x + d)]; demP++; }
    }
    if (!demT || !demP) return 0;
    return (trai / demT + phai / demP) / 2 - gray[y * size + x];
  }
  // Moi cot: cac doan doc lien tuc manh > nguong, dai 5..32
  const cotCoDoan = []; // { x, yTu, yDen, manhTB }
  for (let x = x0; x <= x1; x++) {
    let batDau = -1;
    let tongManh = 0;
    for (let y = y0; y <= y1 + 1; y++) {
      const manh = y <= y1 ? manhRanh(x, y) : 0;
      if (manh > NGUONG) {
        if (batDau < 0) { batDau = y; tongManh = 0; }
        tongManh += manh;
      } else if (batDau >= 0) {
        const dai = y - batDau;
        if (dai >= daiTu && dai <= daiDen) {
          cotCoDoan.push({ x, yTu: batDau, yDen: y - 1, manhTB: tongManh / dai });
        }
        batDau = -1;
      }
    }
  }
  // Gom cac cot ke nhau (khoang cach <= 2 cot) co doan chong lap theo y
  const cacVach = [];
  for (const c of cotCoDoan) {
    const cuoi = cacVach[cacVach.length - 1];
    if (cuoi && c.x - cuoi.xCuoi <= 2 && c.yTu <= cuoi.yDen + 2 && c.yDen >= cuoi.yTu - 2) {
      cuoi.xCuoi = c.x;
      cuoi.yTu = Math.min(cuoi.yTu, c.yTu);
      cuoi.yDen = Math.max(cuoi.yDen, c.yDen);
      cuoi.tongX += c.x;
      cuoi.soCot++;
      cuoi.manhTB = Math.max(cuoi.manhTB, c.manhTB);
    } else {
      cacVach.push({ xCuoi: c.x, yTu: c.yTu, yDen: c.yDen, tongX: c.x, soCot: 1, manhTB: c.manhTB });
    }
  }
  // Vach that: manh trung binh du cao va khong qua rong (vach con cai rat manh)
  const vachThat = cacVach.filter(v => v.manhTB >= 14 && v.soCot <= rongToiDa);
  return {
    soVach: vachThat.length,
    diem: vachThat.map(v => ({ x: Math.round(v.tongX / v.soCot), y: Math.round((v.yTu + v.yDen) / 2) })),
  };
}

// Do dau hieu dac biet tren 3 duong chinh tu mask ONNX: van dao (duong tach
// doi roi nhap lai, tao mot lo nen khép kín ben trong duong) va day xich
// (nhieu vong nho noi nhau -> nhieu lo nho doc duong). Ha mask xuong luoi
// 128, loang nen tu bien luoi: o nen nao khong loang toi duoc va nam trong
// khung bao cua duong thi la "lo" ben trong duong.
// Chu thap / tu giac / ngoi sao KHONG do duoc tin cay tu mask 2D -> khong goi y.
// Tra ve { ma, soLo, diem: [{x, y, ma}] } toa do chuan hoa ROI.
export function doDauHieuTrenDuong(mask, size = ROI_SIZE) {
  const S = 128;
  const buoc = size / S;
  const diem = [];
  let soLo = 0;
  for (const lop of [1, 2, 3]) {
    const grid = new Uint8Array(S * S);
    let demPixel = 0;
    let minX = S, maxX = -1, minY = S, maxY = -1;
    for (let gy = 0; gy < S; gy++) {
      for (let gx = 0; gx < S; gx++) {
        let co = 0;
        const yStart = Math.floor(gy * buoc);
        const xStart = Math.floor(gx * buoc);
        for (let dy = 0; dy < buoc && !co; dy++) {
          for (let dx = 0; dx < buoc; dx++) {
            if (mask[(yStart + dy) * size + (xStart + dx)] === lop) { co = 1; break; }
          }
        }
        grid[gy * S + gx] = co;
        if (co) {
          demPixel++;
          if (gx < minX) minX = gx;
          if (gx > maxX) maxX = gx;
          if (gy < minY) minY = gy;
          if (gy > maxY) maxY = gy;
        }
      }
    }
    if (demPixel < 12 || maxX < 0) continue;
    // Loang nen tu bien luoi (4 huong)
    const daLoang = new Uint8Array(S * S);
    const stack = [];
    for (let i = 0; i < S; i++) {
      for (const idx of [i, (S - 1) * S + i, i * S, i * S + S - 1]) {
        if (!grid[idx] && !daLoang[idx]) { daLoang[idx] = 1; stack.push(idx); }
      }
    }
    while (stack.length) {
      const cur = stack.pop();
      const cx = cur % S;
      const cy = (cur / S) | 0;
      const ke = [];
      if (cx > 0) ke.push(cur - 1);
      if (cx < S - 1) ke.push(cur + 1);
      if (cy > 0) ke.push(cur - S);
      if (cy < S - 1) ke.push(cur + S);
      for (const n of ke) {
        if (!grid[n] && !daLoang[n]) { daLoang[n] = 1; stack.push(n); }
      }
    }
    // Cac lo: o nen chua loang toi, nam trong khung bao duong, gom thanh cum
    const daTham = new Uint8Array(S * S);
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const idx = gy * S + gx;
        if (grid[idx] || daLoang[idx] || daTham[idx]) continue;
        let dem = 0, tongX = 0, tongY = 0;
        const st = [idx];
        daTham[idx] = 1;
        while (st.length) {
          const cur = st.pop();
          dem++;
          tongX += cur % S;
          tongY += (cur / S) | 0;
          const cx = cur % S;
          const cy = (cur / S) | 0;
          const ke = [];
          if (cx > 0) ke.push(cur - 1);
          if (cx < S - 1) ke.push(cur + 1);
          if (cy > 0) ke.push(cur - S);
          if (cy < S - 1) ke.push(cur + S);
          for (const n of ke) {
            if (!grid[n] && !daLoang[n] && !daTham[n]) { daTham[n] = 1; st.push(n); }
          }
        }
        // Lo that: tu 2 o tro len, khong qua lon (lon hon la vung cong cua duong)
        if (dem >= 2 && dem <= 40) {
          soLo++;
          diem.push({ x: (tongX / dem + 0.5) / S, y: (tongY / dem + 0.5) / S, ma: 'dau-hieu-tren-duong' });
        }
      }
    }
  }
  let ma = null;
  if (soLo >= 3) ma = 'day-xich';
  else if (soLo >= 1) ma = 'van-dao';
  return { ma, soLo, diem: ma ? diem : [] };
}

// Goi y cac duong phu bang xu ly anh co dien (do tin cay THAP, chi la goi y
// de nguoi dung xac nhan): duong tai loc (Thai Duong, doc duoi ngon ap ut),
// duong suc khoe (Thuy Tinh, doc duoi ngon ut xuong co tay), duong hon nhan
// (vach ngang o mep tay phia ngon ut), duong con cai (vach doc ngan ngay
// tren duong hon nhan), duong truc giac (ranh doc doc mep tay phia ngon ut),
// duong du lich (vach ngang o mep tay gan co tay), duong tham vong (ranh doc
// duoi ngon tro), vong Tho Tinh (vach ngang ngay duoi goc ngon giua).
// Van KHONG goi y duoc (giu chon tay, khai ro trong app): vong Kim Tinh va
// duong anh huong (duong cong/nho, khong do tin cay duoc tu 1 anh 2D), dau
// hieu chu thap / tu giac / ngoi sao tren cac duong (xem doDauHieuTrenDuong
// chi goi y van dao / day xich tu mask).
// gray: muc xam ROI (nen dung ban da tang tuong phan CLAHE de bat duong mo).
// diemMocRoi: 21 diem moc trong toa do ROI chuan hoa (landmarkSangRoi).
// Tra ve { goiY: {<ma dac diem>: <ma lua chon>}, diem: [{x,y,ma}] }.
export function goiYDuongPhu(gray, size = ROI_SIZE, diemMocRoi) {
  const goiY = {};
  const diem = [];
  if (!diemMocRoi || diemMocRoi.length < 21) return { goiY, diem };
  const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const px = v => Math.round(v * size);
  const pinky = diemMocRoi[LM.PINKY_MCP];
  const ring = diemMocRoi[LM.RING_MCP];
  const index = diemMocRoi[LM.INDEX_MCP];
  const middle = diemMocRoi[LM.MIDDLE_MCP];
  if (!pinky || !ring || !index) return { goiY, diem };

  function themDiemDoc(kq, ma) {
    for (let i = 0; i < kq.hangCoRanh.length; i += 2) {
      if (kq.hangCoRanh[i]) diem.push({ x: (kq.cot + 0.5) / size, y: (kq.y0 + i + 0.5) / size, ma });
    }
  }

  // Duong tai loc (Thai Duong): ranh doc duoi goc ngon ap ut
  const tl = doRanhDoc(gray, size, {
    x0: kep(px(ring.x - 0.07), 0, size - 1),
    x1: kep(px(ring.x + 0.07), 0, size - 1),
    y0: kep(px(ring.y + 0.03), 0, size - 1),
    y1: kep(px(ring.y + 0.40), 0, size - 1),
  });
  if (tl.doPhu >= 0.5) { goiY['tai-loc'] = 'ro'; themDiemDoc(tl, 'tai-loc'); }
  else if (tl.doPhu >= 0.25) { goiY['tai-loc'] = 'ngan-mo'; themDiemDoc(tl, 'tai-loc'); }
  else if (tl.doPhu < 0.12 && tl.diemTot < 4) goiY['tai-loc'] = 'khong-co';

  // Duong suc khoe (Thuy Tinh): ranh doc duoi goc ngon ut chay xuong co tay
  const sk = doRanhDoc(gray, size, {
    x0: kep(px(pinky.x - 0.09), 0, size - 1),
    x1: kep(px(pinky.x + 0.09), 0, size - 1),
    y0: kep(px(pinky.y + 0.06), 0, size - 1),
    y1: Math.floor(size * 0.97),
  });
  if (sk.doPhu >= 0.45 && sk.tiLeKhoangTrong <= 0.18) { goiY['duong-suc-khoe'] = 'ro-lien-tuc'; themDiemDoc(sk, 'duong-suc-khoe'); }
  else if (sk.doPhu >= 0.45) { goiY['duong-suc-khoe'] = 'dut-doan'; themDiemDoc(sk, 'duong-suc-khoe'); }
  else if (sk.doPhu < 0.12 && sk.diemTot < 4) goiY['duong-suc-khoe'] = 'khong-co';

  // Duong hon nhan: vach ngang o mep tay phia ngon ut, giua goc ngon ut va
  // duong tam dao. Phia mep ulnar = phia cua ngon ut so voi ngon tro.
  const phiaUlnarTrai = pinky.x < index.x;
  const hnX0 = phiaUlnarTrai ? kep(px(pinky.x - 0.20), 0, size - 1) : kep(px(pinky.x), 0, size - 1);
  const hnX1 = phiaUlnarTrai ? kep(px(pinky.x), 0, size - 1) : kep(px(pinky.x + 0.20), 0, size - 1);
  const hn = doRanhNgang(gray, size, {
    x0: hnX0,
    x1: hnX1,
    y0: kep(px(pinky.y - 0.01), 0, size - 1),
    y1: kep(px(pinky.y + 0.17), 0, size - 1),
  });
  if (hn.soDuong >= 2) goiY['hon-nhan'] = 'nhieu-duong';
  else if (hn.soDuong === 1) goiY['hon-nhan'] = 'mot-duong-ro';
  else if (hn.diemManhNhat < 8) goiY['hon-nhan'] = 'khong-co';
  if (goiY['hon-nhan'] && goiY['hon-nhan'] !== 'khong-co') {
    for (const d of hn.cacDuong) {
      for (let x = d.x0; x <= d.x1; x += 3) {
        diem.push({ x: (x + 0.5) / size, y: (d.y + 0.5) / size, ma: 'hon-nhan' });
      }
    }
  }

  // Duong con cai: vach doc rat ngan o mep tay phia ngon ut, ngay tren vung
  // duong hon nhan (sat goc ngon ut). Chi goi y khi thay vach ro; khong thay
  // thi khong ket luan (vach qua nho, anh 2D de sot).
  const cc = doVachDocNgan(gray, size, {
    x0: hnX0,
    x1: hnX1,
    y0: kep(px(pinky.y + 0.005), 0, size - 1),
    y1: kep(px(pinky.y + 0.095), 0, size - 1),
  });
  if (cc.soVach >= 1) {
    goiY['con-cai'] = 'co-vach-ro';
    for (const d of cc.diem) diem.push({ x: (d.x + 0.5) / size, y: (d.y + 0.5) / size, ma: 'con-cai' });
  }

  // Duong truc giac: ranh doc doc mep tay phia ngon ut, tu duoi goc ngon ut
  // chay xuong phia co tay (duong cong theo mep tay, xap xi bang dai doc).
  const tgTamX = phiaUlnarTrai ? pinky.x - 0.03 : pinky.x + 0.03;
  const tg = doRanhDoc(gray, size, {
    x0: kep(px(tgTamX - 0.055), 0, size - 1),
    x1: kep(px(tgTamX + 0.055), 0, size - 1),
    y0: kep(px(pinky.y + 0.16), 0, size - 1),
    y1: Math.floor(size * 0.88),
  });
  if (tg.doPhu >= 0.4) { goiY['truc-giac'] = 'ro-cong'; themDiemDoc(tg, 'truc-giac'); }
  else if (tg.doPhu >= 0.22) { goiY['truc-giac'] = 'mo'; themDiemDoc(tg, 'truc-giac'); }

  // Duong du lich: vach ngang o mep tay phia ngon ut gan co tay
  const dl = doRanhNgang(gray, size, {
    x0: hnX0,
    x1: hnX1,
    y0: Math.floor(size * 0.74),
    y1: Math.floor(size * 0.95),
  });
  if (dl.soDuong >= 1) {
    goiY['du-lich'] = 'co-ro';
    for (const d of dl.cacDuong) {
      for (let x = d.x0; x <= d.x1; x += 3) {
        diem.push({ x: (x + 0.5) / size, y: (d.y + 0.5) / size, ma: 'du-lich' });
      }
    }
  }

  // Duong tham vong: ranh doc duoi goc ngon tro chay xuong phia duong sinh dao
  const tv = doRanhDoc(gray, size, {
    x0: kep(px(index.x - 0.06), 0, size - 1),
    x1: kep(px(index.x + 0.06), 0, size - 1),
    y0: kep(px(index.y + 0.04), 0, size - 1),
    y1: kep(px(index.y + 0.38), 0, size - 1),
  });
  if (tv.doPhu >= 0.42) { goiY['tham-vong'] = 'ro'; themDiemDoc(tv, 'tham-vong'); }
  else if (tv.doPhu >= 0.25) { goiY['tham-vong'] = 'mo-ngan'; themDiemDoc(tv, 'tham-vong'); }

  // Vong Tho Tinh: vach ngang ngay duoi goc ngon giua (xap xi vong cong)
  if (middle) {
    const vtt = doRanhNgang(gray, size, {
      x0: kep(px(middle.x - 0.11), 0, size - 1),
      x1: kep(px(middle.x + 0.11), 0, size - 1),
      y0: kep(px(middle.y + 0.015), 0, size - 1),
      y1: kep(px(middle.y + 0.11), 0, size - 1),
    });
    if (vtt.soDuong >= 1) {
      goiY['vong-tho-tinh'] = 'co';
      for (const d of vtt.cacDuong) {
        for (let x = d.x0; x <= d.x1; x += 3) {
          diem.push({ x: (x + 0.5) / size, y: (d.y + 0.5) / size, ma: 'vong-tho-tinh' });
        }
      }
    }
  }

  return { goiY, diem };
}

// --- Hop nhat mask tu nhieu muc tang cuong (da muc) ---
// Chay mo hinh tren anh goc / anh tang tuong phan thuong / anh tang manh cho
// cac mask khac nhau; hop nhat theo nguyen tac: mask day nhat lam nen, cac
// mask con lai bo sung pixel duong o cho mask nen con trong (lay ket qua DAY
// NHAT de khong sot duong mo). Tra ve Uint8Array moi (khong sua mask dau vao).
export function hopNhatMask(cacMask) {
  const hopLe = (cacMask || []).filter(m => m && m.length);
  if (!hopLe.length) return new Uint8Array(0);
  const demPixel = m => {
    let d = 0;
    for (let i = 0; i < m.length; i++) if (m[i] !== 0) d++;
    return d;
  };
  const sapXep = [...hopLe].sort((a, b) => demPixel(b) - demPixel(a));
  const ketQua = new Uint8Array(sapXep[0]);
  for (let k = 1; k < sapXep.length; k++) {
    const m = sapXep[k];
    for (let i = 0; i < ketQua.length && i < m.length; i++) {
      if (ketQua[i] === 0 && m[i] !== 0) ketQua[i] = m[i];
    }
  }
  return ketQua;
}

// --- Goi y do day cac go ban tay bang xu ly anh (do tin cay THAP) ---
// Vung go duoc xac dinh tu diem moc ngon that (landmarkSangRoi). Do "day" duoc
// uoc luong qua do sang tuong doi: go noi cao bat sang hon vung long ban tay
// tham chieu (tam long ban tay), go lep/phang toi hon. Chi la uoc luong tren
// anh 2D (anh sang, goc chup anh huong manh) nen chi la GOI Y de nguoi dung
// xac nhan/sua lai. Dau hieu tren go (vach doc/ngang, ngoi sao, chu thap,
// luoi) KHONG nhan dien tin cay duoc tu anh 2D -> giu chon tay.
// gray: muc xam ROI GOC (khong dung ban CLAHE vi CLAHE doi do sang cuc bo).
// Tra ve { goiY: {<ma go>: <ma lua chon>}, diem: [{x,y,ma}], doDay: {<ma>: so} }.
const GO_DAY_MA = {
  'go-kim-tinh': 'day-no',
  'go-moc-tinh': 'no-ro',
  'go-tho-tinh': 'no-ro',
  'go-thai-duong': 'no-ro',
  'go-thuy-tinh': 'no-ro',
  'go-hoa-tinh-tren': 'no-ro',
  'go-hoa-tinh-duoi': 'no-ro',
  'go-nguyet': 'no-ro',
};

export function goiYGoBanTay(gray, size = ROI_SIZE, diemMocRoi) {
  const goiY = {};
  const diem = [];
  const doDay = {};
  if (!diemMocRoi || diemMocRoi.length < 21) return { goiY, diem, doDay };
  const coTay = diemMocRoi[LM.WRIST];
  const gocTro = diemMocRoi[LM.INDEX_MCP];
  const gocGiua = diemMocRoi[LM.MIDDLE_MCP];
  const gocApUt = diemMocRoi[LM.RING_MCP];
  const gocUt = diemMocRoi[LM.PINKY_MCP];
  const gocCai = diemMocRoi[LM.THUMB_MCP];
  const khopCai = diemMocRoi[LM.THUMB_CMC];
  if (!coTay || !gocTro || !gocGiua || !gocApUt || !gocUt || !gocCai) return { goiY, diem, doDay };

  const daiLongBanTay = dist(coTay, gocGiua) || 0.4;
  // Diem cach p tu a ve phia b (theo ti le cua daiLongBanTay)
  function vePhia(a, b, tiLeDai) {
    const d = dist(a, b) || 1;
    const buoc = (tiLeDai * daiLongBanTay) / d;
    return { x: a.x + (b.x - a.x) * buoc, y: a.y + (b.y - a.y) * buoc };
  }
  function trungDiem(a, b, tiLeTuA) {
    return { x: a.x + (b.x - a.x) * tiLeTuA, y: a.y + (b.y - a.y) * tiLeTuA };
  }

  // Tam cac go (toa do ROI chuan hoa)
  const tamGo = {
    'go-kim-tinh': trungDiem(khopCai || gocCai, coTay, 0.35),
    'go-moc-tinh': vePhia(gocTro, coTay, 0.16),
    'go-tho-tinh': vePhia(gocGiua, coTay, 0.16),
    'go-thai-duong': vePhia(gocApUt, coTay, 0.16),
    'go-thuy-tinh': vePhia(gocUt, coTay, 0.16),
    'go-hoa-tinh-tren': vePhia(trungDiem(gocTro, gocCai, 0.5), coTay, 0.22),
    'go-hoa-tinh-duoi': trungDiem(coTay, gocUt, 0.48),
    'go-nguyet': trungDiem(coTay, gocUt, 0.2),
  };
  // Vung tham chieu: tam long ban tay (giua 4 goc ngon va co tay)
  const tamLongBanTay = {
    x: (gocTro.x + gocGiua.x + gocApUt.x + gocUt.x + coTay.x) / 5,
    y: (gocTro.y + gocGiua.y + gocApUt.y + gocUt.y + coTay.y) / 5,
  };

  const banKinh = Math.max(8, Math.round(size * 0.075));
  function doSangTrungBinh(tam) {
    const cx = Math.round(tam.x * size);
    const cy = Math.round(tam.y * size);
    let tong = 0, dem = 0;
    for (let y = cy - banKinh; y <= cy + banKinh; y++) {
      if (y < 0 || y >= size) continue;
      for (let x = cx - banKinh; x <= cx + banKinh; x++) {
        if (x < 0 || x >= size) continue;
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > banKinh * banKinh) continue;
        tong += gray[y * size + x];
        dem++;
      }
    }
    return dem ? tong / dem : null;
  }

  const sangThamChieu = doSangTrungBinh(tamLongBanTay);
  if (sangThamChieu === null || sangThamChieu < 25) return { goiY, diem, doDay };

  // Do phan tan do sang giua cac go: anh qua phang (khong du thong tin noi/lom)
  // thi khong goi y do day.
  const sangGo = {};
  for (const [ma, tam] of Object.entries(tamGo)) {
    const s = doSangTrungBinh(tam);
    if (s !== null) sangGo[ma] = s;
  }
  const cacSang = Object.values(sangGo);
  if (cacSang.length < 4) return { goiY, diem, doDay };
  const tbSang = cacSang.reduce((s, v) => s + v, 0) / cacSang.length;
  const doLech = Math.sqrt(cacSang.reduce((s, v) => s + (v - tbSang) * (v - tbSang), 0) / cacSang.length);
  if (doLech < 3) return { goiY, diem, doDay };

  const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (const [ma, tam] of Object.entries(tamGo)) {
    const s = sangGo[ma];
    if (s === undefined) continue;
    const tiLe = (s - sangThamChieu) / sangThamChieu;
    doDay[ma] = tiLe;
    // Chi goi y DO DAY. Dau hieu tren go (vach doc/ngang, ngoi sao, chu thap,
    // luoi) khong phan biet tin cay duoc voi duong chinh/bong do tren anh 2D
    // -> giu chon tay, khai ro trong app.
    goiY[ma] = tiLe >= 0.045 ? GO_DAY_MA[ma] : tiLe <= -0.045 ? 'lep' : 'vua';
    // Diem overlay: tam go + vong diem quanh vung go de nguoi dung doi chieu
    diem.push({ x: tam.x, y: tam.y, ma });
    for (let k = 0; k < 8; k++) {
      const goc = (k * Math.PI) / 4;
      diem.push({
        x: tam.x + (banKinh / size) * Math.cos(goc),
        y: tam.y + (banKinh / size) * Math.sin(goc),
        ma,
      });
    }
  }
  return { goiY, diem, doDay };
}

// --- Phan loai hoa tay (van tay) tung ngon bang xu ly anh (do tin cay THAP) ---
// Van tay that chi thay ro khi chup CAN dau ngon tay; anh long ban tay thuong
// khong du phan giai de thay duong van. Ham nay chi goi y khi vung dau ngon
// co du "chat van" (do manh gradient trung binh vuot nguong) — khong du thi
// khong goi y, giu chon tay. Phan loai theo truong huong cua duong van:
//   - van xoai tron: huong van xoay quanh mot tam -> do phan tan huong cao
//     (chi so R cua goc doi thap).
//   - van cung (vom): van chay ngang dau ngon, huong tap trung va vuong goc
//     truc ngon.
//   - van moc (quai): huong tap trung nhung lech so voi phuong vuong goc truc
//     ngon (van chay ve mot phia).
// gray: muc xam ROI (nen dung ban da tang tuong phan de van noi ro hon).
// Tra ve { goiY: {<ma van ngon>: 'xoay-tron'|'moc'|'cung'}, diem: [{x,y,ma}] }.
const NGON_VAN = [
  { ma: 'van-ngon-cai', tip: LM.THUMB_TIP, dip: LM.THUMB_IP },
  { ma: 'van-ngon-tro', tip: LM.INDEX_TIP, dip: LM.INDEX_DIP },
  { ma: 'van-ngon-giua', tip: LM.MIDDLE_TIP, dip: LM.MIDDLE_DIP },
  { ma: 'van-ngon-ap-ut', tip: LM.RING_TIP, dip: LM.RING_DIP },
  { ma: 'van-ngon-ut', tip: LM.PINKY_TIP, dip: LM.PINKY_DIP },
];

export function doHoaTay(gray, size = ROI_SIZE, diemMocRoi) {
  const goiY = {};
  const diem = [];
  if (!diemMocRoi || diemMocRoi.length < 21) return { goiY, diem };
  for (const ngon of NGON_VAN) {
    const tip = diemMocRoi[ngon.tip];
    const dip = diemMocRoi[ngon.dip];
    if (!tip || !dip) continue;
    const cx = Math.round(tip.x * size);
    const cy = Math.round(tip.y * size);
    const banKinh = Math.max(8, Math.round(dist(tip, dip) * size * 0.55));
    // Gradient Sobel trong vung dau ngon; huong van = huong gradient + 90 do
    let tongGrad = 0, dem = 0;
    let tongCos = 0, tongSin = 0, tongTrongSo = 0;
    for (let y = cy - banKinh; y <= cy + banKinh; y++) {
      if (y < 1 || y >= size - 1) continue;
      for (let x = cx - banKinh; x <= cx + banKinh; x++) {
        if (x < 1 || x >= size - 1) continue;
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > banKinh * banKinh) continue;
        const gx =
          -gray[(y - 1) * size + (x - 1)] - 2 * gray[y * size + (x - 1)] - gray[(y + 1) * size + (x - 1)] +
          gray[(y - 1) * size + (x + 1)] + 2 * gray[y * size + (x + 1)] + gray[(y + 1) * size + (x + 1)];
        const gy =
          -gray[(y - 1) * size + (x - 1)] - 2 * gray[(y - 1) * size + x] - gray[(y - 1) * size + (x + 1)] +
          gray[(y + 1) * size + (x - 1)] + 2 * gray[(y + 1) * size + x] + gray[(y + 1) * size + (x + 1)];
        const mag = Math.hypot(gx, gy);
        tongGrad += mag;
        dem++;
        if (mag < 20) continue; // chi tinh pixel co van ro
        const gocVan = Math.atan2(gy, gx) + Math.PI / 2; // huong duong van
        tongCos += Math.cos(2 * gocVan) * mag;
        tongSin += Math.sin(2 * gocVan) * mag;
        tongTrongSo += mag;
      }
    }
    if (!dem) continue;
    const gradTB = tongGrad / dem;
    // Khong du chat van (anh long ban tay xa) -> khong goi y, giu chon tay
    if (gradTB < 25 || tongTrongSo <= 0) continue;
    const R = Math.hypot(tongCos, tongSin) / tongTrongSo; // 0 = huong xoay tron, 1 = huong thang hang
    const huongTB = 0.5 * Math.atan2(tongSin, tongCos); // huong van trung binh (mod PI)
    const trucNgon = Math.atan2(tip.y - dip.y, tip.x - dip.x); // truc ngon DIP -> TIP
    let lechVuongGoc = Math.abs(((huongTB - (trucNgon + Math.PI / 2)) % Math.PI + Math.PI) % Math.PI);
    if (lechVuongGoc > Math.PI / 2) lechVuongGoc = Math.PI - lechVuongGoc;
    let ma;
    if (R < 0.38) ma = 'xoay-tron';
    else if (R >= 0.55 && lechVuongGoc < Math.PI / 6) ma = 'cung';
    else ma = 'moc';
    goiY[ngon.ma] = ma;
    diem.push({ x: tip.x, y: tip.y, ma: ngon.ma });
  }
  return { goiY, diem };
}
