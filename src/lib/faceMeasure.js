// Do luong khuon mat tu 468 diem moc MediaPipe Face Mesh -> goi y lua chon
// dac diem trong nhantuong.js. File THUAN LOGIC, khong import native -> test bang Node.
//
// Chi do duoc cac ti le hinh hoc tren anh 2D (chieu dai, chieu rong, do cong).
// KHONG do duoc: do day/lom 3 chieu (tran loi, mui cao thap that), do dam thua
// cua may/toc, than thai cua mat, tai (Face Mesh khong bao gom tai), not ruoi,
// mau da. Cac muc do giu nguyen chon tay va khai ro trong app.
//
// Chi so diem moc theo topology Face Mesh 468 diem cua MediaPipe.

export const FM = {
  DINH_TRAN: 10,       // dinh tran (gan chan toc)
  AN_DUONG: 9,         // giua hai dau may
  CHAN_MUI: 2,         // duoi mui (diem bat dau nhan trung)
  DINH_MUI: 1,         // dinh mui
  CAM: 152,            // diem thap nhat cua cam
  SONG_MUI_TREN: 168,  // goc song mui giua hai mat
  SONG_MUI_GIUA: 6,    // giua song mui
  CANH_MUI_TRAI: 98,   // canh mui (ala) ben trai anh
  CANH_MUI_PHAI: 327,  // canh mui ben phai anh
  MAT_TRAI_NGOAI: 33,  // goc mat ngoai (ben trai anh)
  MAT_TRAI_TRONG: 133, // goc mat trong (ben trai anh)
  MAT_PHAI_TRONG: 362, // goc mat trong (ben phai anh)
  MAT_PHAI_NGOAI: 263, // goc mat ngoai (ben phai anh)
  MI_TRAI_TREN: 159,   // mi tren mat trai anh
  MI_TRAI_DUOI: 145,   // mi duoi mat trai anh
  MI_PHAI_TREN: 386,   // mi tren mat phai anh
  MI_PHAI_DUOI: 374,   // mi duoi mat phai anh
  MAY_TRAI_NGOAI: 70,  // dau ngoai may (ben trai anh)
  MAY_TRAI_GIUA: 105,  // giua may (ben trai anh)
  MAY_TRAI_TRONG: 107, // dau trong may (ben trai anh)
  MAY_PHAI_TRONG: 336, // dau trong may (ben phai anh)
  MAY_PHAI_GIUA: 334,  // giua may (ben phai anh)
  MAY_PHAI_NGOAI: 300, // dau ngoai may (ben phai anh)
  KHOE_MIENG_TRAI: 61, // khoe mieng ben trai anh
  KHOE_MIENG_PHAI: 291,// khoe mieng ben phai anh
  MOI_TREN: 0,         // giua moi tren (bo ngoai)
  MOI_DUOI: 17,        // giua moi duoi (bo ngoai)
  MOI_TRONG_TREN: 13,  // moi tren (bo trong, duong khe mieng)
  MAT_BEN_TRAI: 234,   // mep mat ben trai anh (vung go ma)
  MAT_BEN_PHAI: 454,   // mep mat ben phai anh (vung go ma)
  TRAN_BEN_TRAI: 103,  // mep tran ben trai anh
  TRAN_BEN_PHAI: 332,  // mep tran ben phai anh
  HAM_TRAI: 172,       // goc ham ben trai anh
  HAM_PHAI: 397,       // goc ham ben phai anh
  CAM_TRAI: 176,       // vung cam ben trai anh
  CAM_PHAI: 400,       // vung cam ben phai anh
};

function px(p, w, h) {
  return { x: p.x * w, y: p.y * h };
}
function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function tb2(a, b) {
  return (a + b) / 2;
}

// 4 diem moc tam dinh (toa do chuan hoa) tu landmark mat.
// chan-toc dung diem 10 (dinh tran tren Face Mesh — gan chan toc nhung co the
// thap hon chan toc that neu toc che tran; nguoi dung sua duoc bang cach cham lai).
export function diemMocTamDinhTuLandmark(lm) {
  if (!lm || lm.length < 468) return null;
  const lay = i => ({ x: lm[i].x, y: lm[i].y });
  return {
    'chan-toc': lay(FM.DINH_TRAN),
    'duong-may': lay(FM.AN_DUONG),
    'chan-mui': lay(FM.CHAN_MUI),
    'cam': lay(FM.CAM),
  };
}

// Do cac ti le khuon mat. lm: landmark chuan hoa; w/h: kich thuoc anh (pixel)
// de doi ve toa do pixel (ti le x/y chuan hoa khac nhau theo ti le khung hinh).
// Tra ve object so do hoac null.
export function doKhuonMat(lm, w, h) {
  if (!lm || lm.length < 468 || !w || !h) return null;
  const P = i => px(lm[i], w, h);

  const dinhTran = P(FM.DINH_TRAN);
  const anDuong = P(FM.AN_DUONG);
  const chanMui = P(FM.CHAN_MUI);
  const cam = P(FM.CAM);
  const caoMat = cam.y - dinhTran.y;
  if (caoMat <= 0) return null;

  const tiLeThuong = (anDuong.y - dinhTran.y) / caoMat;
  const tiLeTrung = (chanMui.y - anDuong.y) / caoMat;
  const tiLeHa = (cam.y - chanMui.y) / caoMat;

  const rongGoMa = dist(P(FM.MAT_BEN_TRAI), P(FM.MAT_BEN_PHAI));
  const rongTran = dist(P(FM.TRAN_BEN_TRAI), P(FM.TRAN_BEN_PHAI));
  const rongHam = dist(P(FM.HAM_TRAI), P(FM.HAM_PHAI));
  const rongCam = dist(P(FM.CAM_TRAI), P(FM.CAM_PHAI));

  const daiMat = tb2(dist(P(FM.MAT_TRAI_NGOAI), P(FM.MAT_TRAI_TRONG)), dist(P(FM.MAT_PHAI_TRONG), P(FM.MAT_PHAI_NGOAI)));
  const caoMatMi = tb2(dist(P(FM.MI_TRAI_TREN), P(FM.MI_TRAI_DUOI)), dist(P(FM.MI_PHAI_TREN), P(FM.MI_PHAI_DUOI)));
  const khoangHaiMat = dist(P(FM.MAT_TRAI_TRONG), P(FM.MAT_PHAI_TRONG));

  const daiMay = tb2(dist(P(FM.MAY_TRAI_NGOAI), P(FM.MAY_TRAI_TRONG)), dist(P(FM.MAY_PHAI_TRONG), P(FM.MAY_PHAI_NGOAI)));
  const khoangHaiMay = dist(P(FM.MAY_TRAI_TRONG), P(FM.MAY_PHAI_TRONG));
  // Do cong may: khoang cach tu diem giua may den duong thang noi hai dau may
  function doCongMay(ngoai, giua, trong) {
    const a = P(ngoai), b = P(trong), c = P(giua);
    const dai = dist(a, b);
    if (!dai) return 0;
    const dienTich2 = Math.abs((b.x - a.x) * (a.y - c.y) - (a.x - c.x) * (b.y - a.y));
    return dienTich2 / dai / dai; // ti le chieu cao cung / chieu dai may
  }
  const congMay = tb2(
    doCongMay(FM.MAY_TRAI_NGOAI, FM.MAY_TRAI_GIUA, FM.MAY_TRAI_TRONG),
    doCongMay(FM.MAY_PHAI_NGOAI, FM.MAY_PHAI_GIUA, FM.MAY_PHAI_TRONG)
  );

  const daiMui = chanMui.y - anDuong.y;
  const rongMui = dist(P(FM.CANH_MUI_TRAI), P(FM.CANH_MUI_PHAI));
  // Do lech mui: lech ngang cua dinh mui so voi duong giua an duong - cam
  const lechMui = Math.abs(P(FM.DINH_MUI).x - (anDuong.x + cam.x) / 2) / (rongGoMa || 1);

  const rongMieng = dist(P(FM.KHOE_MIENG_TRAI), P(FM.KHOE_MIENG_PHAI));
  const dayMoi = dist(P(FM.MOI_TREN), P(FM.MOI_DUOI));
  const yKhoe = tb2(P(FM.KHOE_MIENG_TRAI).y, P(FM.KHOE_MIENG_PHAI).y);
  const yGiuaMieng = P(FM.MOI_TRONG_TREN).y;
  const khoeHuongLen = (yGiuaMieng - yKhoe) / caoMat; // duong = khoe cao hon giua mieng (huong len)

  const daiNhanTrung = dist(chanMui, P(FM.MOI_TREN));

  return {
    caoMat,
    tiLeThuong, tiLeTrung, tiLeHa,
    tiLeRongCao: rongGoMa / caoMat,
    tiLeHamGoMa: rongHam / (rongGoMa || 1),
    tiLeTranGoMa: rongTran / (rongGoMa || 1),
    tiLeCamHam: rongCam / (rongHam || 1),
    tiLeMat: caoMatMi / (daiMat || 1),
    tiLeMatRong: daiMat / (rongGoMa || 1),
    tiLeMayMat: daiMay / (daiMat || 1),
    tiLeKhoangMay: khoangHaiMay / (daiMat || 1),
    congMay,
    tiLeDaiMui: daiMui / caoMat,
    tiLeRongMui: rongMui / (khoangHaiMat || 1),
    lechMui,
    tiLeMieng: rongMieng / (khoangHaiMat || 1),
    tiLeDayMoi: dayMoi / (rongMieng || 1),
    khoeHuongLen,
    tiLeNhanTrung: daiNhanTrung / caoMat,
  };
}

// Anh xa so do sang ma lua chon trong nhantuong.js.
// Tra ve { <ma dac diem>: <ma lua chon> } chi chua muc may do duoc.
// 'tam-dinh' khong tinh o day (dung tinhTamDinh cua tamdinh.js tu 4 diem moc).
export function goiYTuSoDoMat(soDo) {
  const goiY = {};
  if (!soDo) return goiY;

  // Tran: theo ti le thuong dinh
  if (soDo.tiLeThuong >= 0.38) goiY['tran'] = 'cao-rong';
  else if (soDo.tiLeThuong <= 0.27) goiY['tran'] = 'thap-hep';
  else goiY['tran'] = 'phang-vua';

  // Long may: khoang cach hai dau may -> giao nhau; dai may -> ngan; cong -> cong dep / ngang thang
  if (soDo.tiLeKhoangMay < 0.35) goiY['may'] = 'giao-nhau';
  else if (soDo.tiLeMayMat < 0.85) goiY['may'] = 'ngan';
  else if (soDo.congMay > 0.12) goiY['may'] = 'cong-dep';
  else if (soDo.congMay < 0.04) goiY['may'] = 'ngang-thang';

  // Mat: nho / to tron / dai hep theo ti le cao-rong cua mat
  if (soDo.tiLeMatRong < 0.17) goiY['mat'] = 'nho';
  else if (soDo.tiLeMat >= 0.38) goiY['mat'] = 'to-tron';
  else if (soDo.tiLeMat <= 0.24) goiY['mat'] = 'dai-hep';

  // Mui: lech -> lech; rong -> lo mui lo; dai -> cao thang; ngan -> thap; con lai vua phai
  if (soDo.lechMui > 0.03) goiY['mui'] = 'lech';
  else if (soDo.tiLeRongMui > 1.3) goiY['mui'] = 'lo-mui-lo';
  else if (soDo.tiLeDaiMui >= 0.34) goiY['mui'] = 'cao-thang';
  else if (soDo.tiLeDaiMui <= 0.28) goiY['mui'] = 'thap';
  else goiY['mui'] = 'vua-phai';

  // Luong quyen: chi goi y khi ti le go ma/tran cuc doan, con lai vua
  if (soDo.tiLeTranGoMa < 0.9) goiY['luong-quyen'] = 'qua-cao';
  else if (soDo.tiLeTranGoMa > 1.08) goiY['luong-quyen'] = 'thap';
  else goiY['luong-quyen'] = 'vua';

  // Mieng: hep -> hep; khoe xuong -> khoe-xuong; moi day/mong; con lai rong-vua
  if (soDo.tiLeMieng < 0.9) goiY['mieng'] = 'hep';
  else if (soDo.khoeHuongLen < -0.02) goiY['mieng'] = 'khoe-xuong';
  else if (soDo.tiLeDayMoi > 0.42) goiY['mieng'] = 'moi-day';
  else if (soDo.tiLeDayMoi < 0.26) goiY['mieng'] = 'moi-mong';
  else goiY['mieng'] = 'rong-vua';

  // Nhan trung: theo do dai tuong doi (do sau khong do duoc tren anh 2D)
  if (soDo.tiLeNhanTrung >= 0.055) goiY['nhan-trung'] = 'sau-dai';
  else if (soDo.tiLeNhanTrung <= 0.035) goiY['nhan-trung'] = 'nong-ngan';
  else goiY['nhan-trung'] = 'vua';

  // Cam: ham rong -> vuong-day; cam hep -> nhon; ha dinh ngan -> ngan-lep; con lai tron-vua
  if (soDo.tiLeHamGoMa >= 0.82) goiY['cam'] = 'vuong-day';
  else if (soDo.tiLeCamHam < 0.55) goiY['cam'] = 'nhon';
  else if (soDo.tiLeHa <= 0.27) goiY['cam'] = 'ngan-lep';
  else goiY['cam'] = 'tron-vua';

  // Hinh dang khuon mat: theo ti le rong/cao + do thon cua ham
  const r = soDo.tiLeRongCao;
  const ham = soDo.tiLeHamGoMa;
  if (r <= 0.74) goiY['khuon-mat'] = 'dai';
  else if (r >= 0.95 && ham >= 0.85 && soDo.tiLeTranGoMa >= 0.95) goiY['khuon-mat'] = 'vuong';
  else if (r >= 0.95) goiY['khuon-mat'] = 'vuong-day';
  else if (ham <= 0.62 && r >= 0.8) goiY['khuon-mat'] = 'nhon';
  else if (r >= 0.88 && ham >= 0.7 && ham <= 0.85) goiY['khuon-mat'] = 'tron-day';
  else if (r >= 0.76 && r <= 0.88 && ham >= 0.62 && ham <= 0.78) goiY['khuon-mat'] = 'trai-xoan';

  return goiY;
}
