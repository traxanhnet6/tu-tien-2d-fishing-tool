// Hieu ung am thanh canh gieo que + xao bai (2.5.9).
//
// Am thanh tong hop offline dong goi trong app (assets/sfx/*.wav, sinh bang
// tools/gen-sfx.py, khong mau ben ngoai, khong ban quyen). Lich phat khop
// truc thoi gian animation SanKhauQueBai:
// - Gieo xu: moi luot hao bat dau o BAT_DAU + i*MOI_LUOT, tieng xu dai
//   2,05s (xoc 0-0,42s, cham khan ~1,08-1,25s, on dinh toi 1,9s).
// - Xao bai: tieng xao 3,05s tu dau canh (2 dot riffle + cat bai), moi la
//   rut o 3,12 + i*0,52s kem tieng lat bai 1,25s.
//
// expo-av + AsyncStorage nap lui (require trong ham) de test logic bang
// Node import duoc lich phat ma khong keo module native. Moi loi phat deu
// nuot im: am thanh hong khong bao gio lam sap canh (bai hoc 2.5.7/2.5.8).
import { useCallback, useEffect, useRef, useState } from 'react';

export const SFX_KEY = 'kinhdich.sfx.v1';

// --- Trang thai bat/tat dung chung moi canh, luu ben AsyncStorage ---
let batChung = null; // null = chua doc xong cai dat
const nguoiNghe = new Set();
let daDocCaiDat = false;

function baoDoiBat() {
  nguoiNghe.forEach(fn => { try { fn(batChung); } catch (e) {} });
}

function docCaiDat() {
  if (daDocCaiDat) return;
  daDocCaiDat = true;
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    AsyncStorage.getItem(SFX_KEY)
      .then(v => { batChung = v !== '0'; baoDoiBat(); })
      .catch(() => { batChung = true; baoDoiBat(); });
  } catch (e) {
    batChung = true;
    baoDoiBat();
  }
}

function luuCaiDat(bat) {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    AsyncStorage.setItem(SFX_KEY, bat ? '1' : '0').catch(() => {});
  } catch (e) {}
}

// --- Bo phat: nap truoc tieng, phat dung moc, dung sach khi can ---
const nguonTieng = () => ({
  xu: require('../../assets/sfx/xu-gieo.wav'),
  xao: require('../../assets/sfx/xao-bai.wav'),
  lat: require('../../assets/sfx/lat-bai.wav'),
});
const khoTieng = {}; // khoa "loai:pool" -> { sound, sanSang: Promise }
let daDatCheDoAmThanh = false;

function layTieng(loai, pool) {
  const khoa = `${loai}:${pool}`;
  if (khoTieng[khoa]) return khoTieng[khoa];
  const muc = { sound: null, sanSang: null };
  khoTieng[khoa] = muc;
  muc.sanSang = (async () => {
    try {
      const { Audio } = require('expo-av');
      if (!daDatCheDoAmThanh) {
        daDatCheDoAmThanh = true;
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      }
      const { sound } = await Audio.Sound.createAsync(nguonTieng()[loai], {
        shouldPlay: false,
        volume: 0.9,
      });
      muc.sound = sound;
    } catch (e) {
      muc.sound = null;
    }
    return muc.sound;
  })();
  return muc;
}

async function phatTieng(suKien, pool) {
  try {
    const muc = layTieng(suKien.loai, pool);
    const sound = muc.sound || (await muc.sanSang);
    if (!sound) return;
    await sound.setVolumeAsync(Math.max(0, Math.min(1, suKien.amLuong || 0.9)));
    await sound.replayAsync();
  } catch (e) {}
}

function dungMoiTieng() {
  Object.keys(khoTieng).forEach(khoa => {
    const muc = khoTieng[khoa];
    if (muc && muc.sound) muc.sound.stopAsync().catch(() => {});
  });
}

// Hook gan vao canh: lich = [{luc, loai, amLuong}], luot tang khi xem lai.
// Tra [bat, doiBat, dung] — bat=null khi chua doc xong cai dat (chua phat,
// tranh phat tieng khi nguoi dung da tat tu truoc). Bo qua canh thi goi
// dung() de cat tieng ngay; tat tieng giua canh cung cat ngay; bat lai
// giua canh chi phat cac moc con o phia truoc, khong phat bu moc da qua.
export function useAmThanhCanh(lich, luot) {
  const [bat, setBat] = useState(batChung);
  const batDauRef = useRef(Date.now());
  const henRef = useRef([]);
  const dungLuotRef = useRef(-1);

  useEffect(() => {
    docCaiDat();
    setBat(batChung);
    const nghe = v => setBat(v);
    nguoiNghe.add(nghe);
    return () => { nguoiNghe.delete(nghe); };
  }, []);

  // Luot moi (xem lai / canh moi): dong ho tieng chay lai cung dong ho hinh.
  useEffect(() => {
    batDauRef.current = Date.now();
    dungMoiTieng();
  }, [luot]);

  useEffect(() => {
    henRef.current.forEach(clearTimeout);
    henRef.current = [];
    if (bat !== true || !Array.isArray(lich) || !lich.length) {
      if (bat === false) dungMoiTieng();
      return undefined;
    }
    // Nap truoc moi loai tieng trong lich de phat dung moc, khong tre.
    const loaiCan = {};
    lich.forEach(sk => { loaiCan[sk.loai] = true; });
    Object.keys(loaiCan).forEach(loai => {
      layTieng(loai, 0);
      if (loai === 'lat') { layTieng(loai, 1); layTieng(loai, 2); layTieng(loai, 3); }
    });
    const daTroi = (Date.now() - batDauRef.current) / 1000;
    lich.forEach((sk, i) => {
      const conLai = sk.luc - daTroi;
      if (conLai < -0.05) return; // moc da qua: bo, giu dong bo hinh-tieng
      const pool = sk.loai === 'lat' ? i % 4 : 0;
      const id = setTimeout(() => {
        if (dungLuotRef.current === luot) return;
        phatTieng(sk, pool);
      }, Math.max(0, conLai * 1000));
      henRef.current.push(id);
    });
    return () => {
      henRef.current.forEach(clearTimeout);
      henRef.current = [];
    };
  }, [bat, lich, luot]);

  // Roi canh: cat tieng, khong de tieng chay tiep o man hinh khac.
  useEffect(() => () => {
    henRef.current.forEach(clearTimeout);
    dungMoiTieng();
  }, []);

  const doiBat = useCallback(() => {
    batChung = batChung === false ? true : false;
    luuCaiDat(batChung);
    if (!batChung) dungMoiTieng();
    baoDoiBat();
  }, []);

  const dung = useCallback(() => {
    dungLuotRef.current = luot;
    henRef.current.forEach(clearTimeout);
    henRef.current = [];
    dungMoiTieng();
  }, [luot]);

  return [bat, doiBat, dung];
}
