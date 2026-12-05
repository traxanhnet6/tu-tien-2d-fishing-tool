import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  ActivityIndicator, Alert, Platform, Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { STYLES, STYLE_IDS } from './src/lib/styles';
import { buildShots, captionChunks } from './src/lib/shots';
import { VFX_GROUPS, VFX_GROUP_REPRESENTATIVES, vfxById } from './src/lib/vfxCatalog';
import { ENGINE_HTML } from './src/lib/engineHtml';
import * as TtsFile from './modules/tts-file/src';
import * as VideoEncoder from './modules/video-encoder/src';
import { VIENEU_VOICES, DEFAULT_VOICE_ID } from './src/lib/vieneuVoices';
import { checkPack, downloadPack, PACK_TOTAL_BYTES } from './src/lib/vieneuPack';
import { synthesizeVieneu } from './src/lib/vieneuSynth';
import { checkForUpdate } from './src/lib/update';
import { APP_VERSION } from './src/lib/version';

const UPDATE_DISMISSED_KEY = 'locvideo.update.dismissed.v1';

const MODES = [
  { id: 'stickman', name: 'Người que' },
  { id: 'cotrang', name: 'Cổ trang' },
  { id: 'blueprint', name: 'Sơ đồ' },
  { id: 'maps', name: 'Bản đồ' },
];

const SAMPLE = 'Bạn có biết phản xạ của mình nhanh đến mức nào không? Thật ra, não cần khoảng một phần tư giây để ra lệnh cho tay. Khi bạn thấy vật rơi, mắt gửi tín hiệu lên não. Não xử lý rồi gửi lệnh xuống cơ tay. Cả quá trình chỉ mất khoảng 250 mili giây. Luyện tập mỗi ngày sẽ giúp bạn nhanh hơn.';

export default function App() {
  const [script, setScript] = useState(SAMPLE);
  const [styleId, setStyleId] = useState('emerald');
  const [mode, setMode] = useState('stickman');
  const [vfxMode, setVfxMode] = useState('auto');
  const [aspect, setAspect] = useState('9:16');
  const [captions, setCaptions] = useState(true);
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState(0);
  const [outUri, setOutUri] = useState(null);
  const [hasVi, setHasVi] = useState(null);
  const [voiceEngine, setVoiceEngine] = useState('vieneu');
  const [voiceId, setVoiceId] = useState(DEFAULT_VOICE_ID);
  const [quality, setQuality] = useState('fast');
  const [packReady, setPackReady] = useState(null);
  const [packProgress, setPackProgress] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadState, setDownloadState] = useState(null); // { phanTram, trangThai, uri } khi dang tai/cai ban moi (Android)
  const webRef = useRef(null);
  const frameWaiters = useRef({});
  const frameCounter = useRef(0);

  const dims = aspect === '9:16' ? { w: 720, h: 1280 } : { w: 1280, h: 720 };

  const shots = useMemo(() => {
    const list = buildShots(script, mode, { vfxMode });
    let acc = 0;
    return list.map((s) => {
      const dur = s.estSec + 0.3;
      const out = { ...s, start: acc, dur, chunks: captionChunks(s.text) };
      acc += dur;
      return out;
    });
  }, [script, mode, vfxMode]);

  const totalDur = shots.length ? shots[shots.length - 1].start + shots[shots.length - 1].dur : 0;

  useEffect(() => {
    TtsFile.hasVietnameseVoice().then(setHasVi).catch(() => setHasVi(false));
    checkPack().then(setPackReady).catch(() => setPackReady(false));
    runUpdateCheck(true);
  }, []);

  // silent=true (tự kiểm tra lúc mở app): không có mạng thì bỏ qua lặng lẽ,
  // không hiện thông báo lỗi. Kiểm tra thủ công thì hiện kết quả đầy đủ.
  // Khi mở app thấy bản mới (và chưa bấm "Để sau" cho phiên bản đó) thì hiện
  // hộp thoại báo bản mới kèm nút tải/cài ngay.
  async function runUpdateCheck(silent = false) {
    setCheckingUpdate(true);
    try {
      const r = await checkForUpdate({ platform: Platform.OS === 'ios' ? 'ios' : 'android' });
      if (!(silent && r.status === 'error')) setUpdateInfo(r);
      if (silent && r.status === 'update') {
        let dismissed = null;
        try { dismissed = await AsyncStorage.getItem(UPDATE_DISMISSED_KEY); } catch (e) {}
        if (dismissed !== r.remote) {
          Alert.alert(
            `Có bản mới ${r.remote}`,
            `Bạn đang dùng bản ${r.current}. ${r.notes ? r.notes.slice(0, 300) : ''}`,
            [
              { text: 'Để sau', style: 'cancel', onPress: () => { AsyncStorage.setItem(UPDATE_DISMISSED_KEY, r.remote).catch(() => {}); } },
              Platform.OS === 'ios'
                ? { text: 'Tải bản mới', onPress: () => { if (r.url) Linking.openURL(r.url).catch(() => {}); } }
                : { text: 'Tải và cài ngay', onPress: () => taiVaCaiBanMoi(r) },
            ]
          );
        }
      }
    } catch (e) {
      if (!silent) setUpdateInfo({ status: 'error', current: APP_VERSION, message: 'Không kiểm tra được bản mới. Hãy kiểm tra mạng rồi thử lại.' });
    } finally {
      setCheckingUpdate(false);
    }
  }

  function openUpdate() {
    if (updateInfo && updateInfo.url) {
      Linking.openURL(updateInfo.url).catch(() => Alert.alert('Không mở được link tải', 'Hãy thử lại sau hoặc vào mục Cập nhật app ở cuối trang.'));
    }
  }

  // Android: tải APK ngay trong app (có tiến trình) rồi mở trình cài đặt của hệ
  // thống. iOS: IPA chưa ký không tự cài được -> mở link tải bằng trình duyệt,
  // người dùng cài qua ESign/AltStore như các bản trước.
  async function taiVaCaiBanMoi(info) {
    const inf = info || updateInfo;
    if (!inf || !inf.url) return;
    if (Platform.OS !== 'android') {
      Linking.openURL(inf.url).catch(() => Alert.alert('Không mở được link tải', 'Hãy thử lại sau hoặc vào mục Cập nhật app ở cuối trang.'));
      return;
    }
    if (downloadState && downloadState.trangThai === 'dang-tai') return;
    try {
      const IntentLauncher = require('expo-intent-launcher');
      const uri = FileSystem.cacheDirectory + 'LocVideo-update.apk';
      setDownloadState({ phanTram: 0, trangThai: 'dang-tai', uri: null });
      const dl = FileSystem.createDownloadResumable(inf.url, uri, {}, p => {
        if (p.totalBytesExpectedToWrite > 0) {
          setDownloadState({ phanTram: Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100), trangThai: 'dang-tai', uri: null });
        }
      });
      const ketQua = await dl.downloadAsync();
      if (!ketQua || !ketQua.uri) throw new Error('Tải tệp cài đặt thất bại.');
      setDownloadState({ phanTram: 100, trangThai: 'da-tai', uri: ketQua.uri });
      const contentUri = await FileSystem.getContentUriAsync(ketQua.uri);
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
        type: 'application/vnd.android.package-archive',
      });
    } catch (e) {
      setDownloadState(null);
      Alert.alert(
        'Chưa tải/cài được trong app',
        'App chưa tải hoặc mở trình cài đặt được. Bạn có thể tải bản mới bằng trình duyệt rồi bấm cài đặt như trước.',
        [
          { text: 'Để sau', style: 'cancel' },
          { text: 'Tải bằng trình duyệt', onPress: () => Linking.openURL(inf.url).catch(() => {}) },
        ]
      );
    }
  }

  const doDownloadPack = async () => {
    setDownloading(true);
    setPackProgress(0);
    try {
      await downloadPack(setPackProgress);
      setPackReady(true);
      Alert.alert('Xong', 'Đã tải gói giọng VieNeu. Từ nay đọc offline hoàn toàn.');
    } catch (e) {
      Alert.alert('Lỗi tải gói giọng', String(e && e.message ? e.message : e));
    } finally {
      setDownloading(false);
    }
  };

  const engineConfig = useMemo(() => ({
    w: dims.w, h: dims.h,
    style: STYLES[styleId],
    mode,
    vfxMode,
    captions,
    totalDur,
    totalKm: 100,
    stops: [
      { x: 0.15, y: 0.72, n: 'Hà Nội' },
      { x: 0.42, y: 0.5, n: 'Huế' },
      { x: 0.62, y: 0.38, n: 'Đà Nẵng' },
      { x: 0.85, y: 0.6, n: 'TP.HCM' },
    ],
    shots,
  }), [dims, styleId, mode, vfxMode, captions, totalDur, shots]);

  const sendConfig = () => {
    if (webRef.current) {
      webRef.current.injectJavaScript(
        'window.LV && window.LV.setConfig(' + JSON.stringify(engineConfig) + '); true;'
      );
    }
  };

  useEffect(() => { sendConfig(); }, [engineConfig]);

  const onMessage = (e) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'loaded') sendConfig();
      if (msg.type === 'frame' && frameWaiters.current[msg.id]) {
        frameWaiters.current[msg.id](msg.data);
        delete frameWaiters.current[msg.id];
      }
    } catch (err) { /* bỏ qua */ }
  };

  const captureFrame = (t) => new Promise((resolve) => {
    const id = ++frameCounter.current;
    frameWaiters.current[id] = resolve;
    webRef.current.injectJavaScript('window.LV.capture(' + t + ',' + id + '); true;');
    setTimeout(() => {
      if (frameWaiters.current[id]) { delete frameWaiters.current[id]; resolve(null); }
    }, 15000);
  });

  const playPreview = () => {
    webRef.current?.injectJavaScript('window.LV.play(); true;');
  };

  const exportVideo = async () => {
    if (!shots.length) { Alert.alert('Chưa có kịch bản', 'Nhập kịch bản trước đã.'); return; }
    if (voiceEngine === 'vieneu' && !packReady) {
      Alert.alert('Chưa có gói giọng VieNeu', 'Tải gói giọng VieNeu trước (một lần), hoặc chuyển sang TTS hệ thống.');
      return;
    }
    setOutUri(null);
    try {
      const workDir = FileSystem.documentDirectory + 'locvideo/';
      const framesDir = workDir + 'frames/';
      await FileSystem.deleteAsync(workDir, { idempotent: true });
      await FileSystem.makeDirectoryAsync(framesDir, { intermediates: true });

      // 1) TTS từng cảnh -> WAV + thời lượng thật
      setBusy('Đang đọc giọng (offline)...');
      const segments = [];
      const timedShots = [];
      let acc = 0;
      let useVieneu = voiceEngine === 'vieneu';
      const synthShot = async (text, wavPath) => {
        if (useVieneu) {
          return synthesizeVieneu(text, voiceId, wavPath.replace('file://', ''), {
            steps: quality === 'quality' ? 16 : 8,
            cfg: 3.0,
          });
        }
        return TtsFile.synthesize(text, wavPath.replace('file://', ''), 1.0);
      };
      for (let i = 0; i < shots.length; i++) {
        const wavPath = workDir + 'shot' + i + '.wav';
        let res;
        try {
          res = await synthShot(shots[i].text, wavPath);
        } catch (e) {
          if (!useVieneu) throw e;
          // VieNeu lỗi: quay về TTS hệ thống cho TOÀN BỘ cảnh (giữ một sample rate).
          useVieneu = false;
          segments.length = 0;
          timedShots.length = 0;
          acc = 0;
          i = -1;
          continue;
        }
        const dur = (res.durationSec && res.durationSec > 0.3 ? res.durationSec : shots[i].estSec) + 0.3;
        timedShots.push({ ...shots[i], start: acc, dur });
        segments.push({ path: wavPath.replace('file://', ''), startMs: Math.round(acc * 1000) });
        acc += dur;
        setProgress((i + 1) / shots.length * 0.25);
      }
      const realTotal = acc;

      // Cập nhật cấu hình engine theo thời lượng thật
      const cfg = { ...engineConfig, shots: timedShots, totalDur: realTotal };
      webRef.current.injectJavaScript('window.LV.setConfig(' + JSON.stringify(cfg) + '); true;');
      await new Promise((r) => setTimeout(r, 400));

      // 2) Chụp từng khung
      setBusy('Đang vẽ khung hình...');
      const fps = 24;
      const totalFrames = Math.max(1, Math.round(realTotal * fps));
      for (let f = 0; f < totalFrames; f++) {
        const data = await captureFrame(f / fps);
        if (!data) throw new Error('Không chụp được khung ' + f);
        const base64 = data.split(',')[1];
        const name = 'f' + String(f).padStart(6, '0') + '.jpg';
        await FileSystem.writeAsStringAsync(framesDir + name, base64, { encoding: FileSystem.EncodingType.Base64 });
        setProgress(0.25 + (f + 1) / totalFrames * 0.6);
      }

      // 3) Mã hoá MP4
      setBusy('Đang ghép MP4...');
      const outPath = workDir + 'loc-video-' + Date.now() + '.mp4';
      const res = await VideoEncoder.encode(
        framesDir.replace('file://', ''), fps, dims.w, dims.h,
        JSON.stringify(segments), outPath.replace('file://', '')
      );
      setProgress(1);
      setBusy('');
      setOutUri('file://' + res.path);

      // Lưu vào thư viện ảnh
      try {
        const perm = await MediaLibrary.requestPermissionsAsync();
        if (perm.granted) await MediaLibrary.saveToLibraryAsync('file://' + res.path);
      } catch (e) { /* không sao, vẫn chia sẻ được */ }
      Alert.alert('Xong', 'Đã xuất video ' + Math.round(res.sizeBytes / 1024 / 1024 * 10) / 10 + ' MB.');
    } catch (e) {
      setBusy('');
      Alert.alert('Lỗi xuất video', String(e && e.message ? e.message : e));
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.pad}>
      <Text style={styles.title}>Loc Video Offline</Text>
      <Text style={styles.sub}>Tạo video người que ngay trên máy — không cần mạng.</Text>

      {updateInfo && updateInfo.status === 'update' ? (
        <TouchableOpacity style={styles.updateBanner} onPress={() => taiVaCaiBanMoi()}>
          <Text style={styles.updateBannerText}>
            {downloadState && downloadState.trangThai === 'dang-tai'
              ? `Đang tải bản mới ${updateInfo.remote}… ${downloadState.phanTram}%`
              : Platform.OS === 'ios'
                ? `Có bản mới ${updateInfo.remote} — bấm để tải về (IPA chưa ký, cài qua ESign/AltStore)`
                : `Có bản mới ${updateInfo.remote} — bấm để tải và cài ngay`}
          </Text>
        </TouchableOpacity>
      ) : null}
      {hasVi === false && voiceEngine === 'system' && (
        <Text style={styles.warn}>
          Máy chưa có giọng tiếng Việt offline. Vào Cài đặt → Ngôn ngữ → Giọng đọc để tải giọng tiếng Việt, hoặc video sẽ đọc bằng giọng mặc định.
        </Text>
      )}

      <Text style={styles.label}>Kịch bản (mỗi câu một cảnh)</Text>
      <TextInput
        style={styles.input} multiline value={script} onChangeText={setScript}
        placeholder="Nhập kịch bản..." placeholderTextColor="#7a8a9a"
      />
      <Text style={styles.meta}>{shots.length} cảnh · ~{Math.round(totalDur)} giây (ước lượng)</Text>

      <TouchableOpacity style={[styles.btn, styles.btnMain, styles.btnCreate]} onPress={exportVideo} disabled={!!busy}>
        <Text style={styles.btnCreateText}>{busy ? 'Đang tạo video...' : '🎬 Tạo video từ kịch bản'}</Text>
      </TouchableOpacity>
      <Text style={styles.meta}>Bấm nút trên để đọc giọng + vẽ cảnh + ghép MP4 ngay trên máy. Chỉnh phong cách/giọng ở dưới nếu muốn.</Text>

      <Text style={styles.label}>Chế độ cảnh</Text>
      <View style={styles.row}>
        {MODES.map((m) => (
          <TouchableOpacity key={m.id} style={[styles.chip, mode === m.id && styles.chipOn]} onPress={() => setMode(m.id)}>
            <Text style={[styles.chipText, mode === m.id && styles.chipTextOn]}>{m.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Phong cách</Text>
      <View style={styles.row}>
        {STYLE_IDS.map((id) => (
          <TouchableOpacity key={id} style={[styles.chip, styleId === id && styles.chipOn]} onPress={() => setStyleId(id)}>
            <Text style={[styles.chipText, styleId === id && styles.chipTextOn]}>{STYLES[id].name}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.meta}>{STYLES[styleId].desc}</Text>

      <Text style={styles.label}>Hiệu ứng cảnh (VFX)</Text>
      <View style={styles.row}>
        <TouchableOpacity style={[styles.chip, vfxMode === 'auto' && styles.chipOn]} onPress={() => setVfxMode('auto')}>
          <Text style={[styles.chipText, vfxMode === 'auto' && styles.chipTextOn]}>Tự động</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.chip, vfxMode === 'none' && styles.chipOn]} onPress={() => setVfxMode('none')}>
          <Text style={[styles.chipText, vfxMode === 'none' && styles.chipTextOn]}>Không</Text>
        </TouchableOpacity>
        {VFX_GROUPS.map((g) => {
          const repId = VFX_GROUP_REPRESENTATIVES[g.id];
          const rep = vfxById(repId);
          return (
            <TouchableOpacity key={g.id} style={[styles.chip, vfxMode === repId && styles.chipOn]} onPress={() => setVfxMode(repId)}>
              <Text style={[styles.chipText, vfxMode === repId && styles.chipTextOn]}>{rep ? rep.nameVi : g.nameVi}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.meta}>
        Nhóm hiệu ứng lấy cảm hứng thư viện 00GameDevs (00gamedevs.com, tài sản xuất ra được dùng
        thương mại và chỉnh sửa tự do). Mã hiện tại là canvas tự viết, chưa phải mã gốc Three.js của họ.
      </Text>

      <View style={styles.row}>
        <TouchableOpacity style={[styles.chip, aspect === '9:16' && styles.chipOn]} onPress={() => setAspect('9:16')}>
          <Text style={[styles.chipText, aspect === '9:16' && styles.chipTextOn]}>9:16 dọc</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.chip, aspect === '16:9' && styles.chipOn]} onPress={() => setAspect('16:9')}>
          <Text style={[styles.chipText, aspect === '16:9' && styles.chipTextOn]}>16:9 ngang</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.chip, captions && styles.chipOn]} onPress={() => setCaptions(!captions)}>
          <Text style={[styles.chipText, captions && styles.chipTextOn]}>Chú thích</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Giọng đọc</Text>
      <View style={styles.row}>
        <TouchableOpacity style={[styles.chip, voiceEngine === 'vieneu' && styles.chipOn]} onPress={() => setVoiceEngine('vieneu')}>
          <Text style={[styles.chipText, voiceEngine === 'vieneu' && styles.chipTextOn]}>VieNeu (44 giọng)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.chip, voiceEngine === 'system' && styles.chipOn]} onPress={() => setVoiceEngine('system')}>
          <Text style={[styles.chipText, voiceEngine === 'system' && styles.chipTextOn]}>TTS hệ thống</Text>
        </TouchableOpacity>
      </View>

      {voiceEngine === 'vieneu' && packReady === false && (
        <View>
          <Text style={styles.meta}>
            Gói giọng VieNeu chạy offline trên máy, tải một lần ~{Math.round(PACK_TOTAL_BYTES / 1024 / 1024)} MB.
          </Text>
          <TouchableOpacity style={[styles.btn, styles.btnMain]} onPress={doDownloadPack} disabled={downloading}>
            <Text style={styles.btnText}>
              {downloading ? 'Đang tải... ' + Math.round(packProgress * 100) + '%' : 'Tải gói giọng VieNeu'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {voiceEngine === 'vieneu' && packReady && (
        <View>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.chip, quality === 'fast' && styles.chipOn]} onPress={() => setQuality('fast')}>
              <Text style={[styles.chipText, quality === 'fast' && styles.chipTextOn]}>Nhanh</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.chip, quality === 'quality' && styles.chipOn]} onPress={() => setQuality('quality')}>
              <Text style={[styles.chipText, quality === 'quality' && styles.chipTextOn]}>Chất lượng</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.meta}>Giọng của Bui:</Text>
          <View style={styles.row}>
            {VIENEU_VOICES.filter((v) => v.source === 'bui').map((v) => (
              <TouchableOpacity key={v.id} style={[styles.chip, voiceId === v.id && styles.chipOn]} onPress={() => setVoiceId(v.id)}>
                <Text style={[styles.chipText, voiceId === v.id && styles.chipTextOn]}>{v.name.replace(' (preset)', '')}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.meta}>Giọng preset Nano:</Text>
          <View style={styles.row}>
            {VIENEU_VOICES.filter((v) => v.source === 'nano-preset').map((v) => (
              <TouchableOpacity key={v.id} style={[styles.chip, voiceId === v.id && styles.chipOn]} onPress={() => setVoiceId(v.id)}>
                <Text style={[styles.chipText, voiceId === v.id && styles.chipTextOn]}>{v.name.replace(' (Nano)', '')}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={[styles.preview, aspect === '9:16' ? styles.previewV : styles.previewH]}>
        <WebView
          ref={webRef}
          source={{ html: ENGINE_HTML }}
          onMessage={onMessage}
          javaScriptEnabled
          originWhitelist={['*']}
          style={{ flex: 1, backgroundColor: '#000' }}
        />
      </View>

      <View style={styles.row}>
        <TouchableOpacity style={styles.btn} onPress={playPreview}>
          <Text style={styles.btnText}>Xem trước</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnMain]} onPress={exportVideo} disabled={!!busy}>
          <Text style={styles.btnText}>Tạo video — Xuất MP4</Text>
        </TouchableOpacity>
      </View>

      {!!busy && (
        <View style={styles.busyBox}>
          <ActivityIndicator color="#ffd45a" />
          <Text style={styles.busyText}>{busy} {Math.round(progress * 100)}%</Text>
        </View>
      )}

      {outUri && (
        <TouchableOpacity style={styles.btn} onPress={() => Sharing.shareAsync(outUri)}>
          <Text style={styles.btnText}>Chia sẻ / Lưu video</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.label}>Cập nhật app</Text>
      <Text style={styles.meta}>Phiên bản đang dùng: {APP_VERSION}</Text>
      {updateInfo && updateInfo.status === 'update' ? (
        <View>
          <Text style={styles.meta}>Có bản mới: {updateInfo.remote}{updateInfo.notes ? ` — ${updateInfo.notes}` : ''}</Text>
          {Platform.OS === 'ios' ? (
            <View>
              <TouchableOpacity style={[styles.btn, styles.btnMain]} onPress={openUpdate}>
                <Text style={styles.btnText}>Tải bản mới {updateInfo.remote}</Text>
              </TouchableOpacity>
              <Text style={styles.meta}>Bản iOS là IPA chưa ký — tải về rồi cài qua ESign/AltStore như các bản trước, app không tự cài được.</Text>
            </View>
          ) : (
            <View>
              <TouchableOpacity style={[styles.btn, styles.btnMain]} onPress={() => taiVaCaiBanMoi()} disabled={!!(downloadState && downloadState.trangThai === 'dang-tai')}>
                <Text style={styles.btnText}>{downloadState && downloadState.trangThai === 'dang-tai' ? `Đang tải… ${downloadState.phanTram}%` : `Tải và cài bản mới ${updateInfo.remote}`}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btn} onPress={openUpdate}>
                <Text style={styles.btnText}>Tải bằng trình duyệt</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : null}
      {updateInfo && updateInfo.status === 'latest' ? <Text style={styles.meta}>Bạn đang dùng bản mới nhất.</Text> : null}
      {updateInfo && updateInfo.status === 'error' ? <Text style={styles.meta}>{updateInfo.message}</Text> : null}
      <TouchableOpacity style={styles.btn} onPress={() => runUpdateCheck(false)} disabled={checkingUpdate}>
        <Text style={styles.btnText}>{checkingUpdate ? 'Đang kiểm tra...' : 'Kiểm tra bản mới'}</Text>
      </TouchableOpacity>

      <Text style={styles.note}>
        Giới hạn: giọng VieNeu dùng model v3 Nano (bản preview, 24 kHz) chạy trên máy — chất lượng thấp hơn
        v3 Turbo trên PC, tiếng Anh yếu. Gói model tải một lần ~{Math.round(PACK_TOTAL_BYTES / 1024 / 1024)} MB rồi chạy offline.
        Xuất video 720p, 24 khung/giây; video 60 giây mất vài phút tuỳ máy.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0d141c' },
  pad: { padding: 16, paddingBottom: 40 },
  title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  sub: { color: '#9fb6d8', marginTop: 4 },
  warn: { color: '#ffb35c', marginTop: 8, fontSize: 13 },
  label: { color: '#ffd45a', fontWeight: 'bold', marginTop: 16, marginBottom: 6 },
  input: {
    backgroundColor: '#16202c', color: '#fff', borderRadius: 10, padding: 12,
    minHeight: 110, textAlignVertical: 'top', fontSize: 15,
  },
  meta: { color: '#7a8a9a', fontSize: 12, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { borderWidth: 1, borderColor: '#33506e', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipOn: { backgroundColor: '#ffd45a', borderColor: '#ffd45a' },
  chipText: { color: '#cfe3f5', fontSize: 13 },
  chipTextOn: { color: '#16202c', fontWeight: 'bold' },
  preview: { marginTop: 16, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', alignSelf: 'center' },
  previewV: { width: 270, height: 480 },
  previewH: { width: 360, height: 203 },
  btn: {
    backgroundColor: '#1d2f45', borderRadius: 10, paddingHorizontal: 18, paddingVertical: 12,
    marginTop: 12, alignItems: 'center',
  },
  btnMain: { backgroundColor: '#b8860b' },
  btnCreate: { paddingVertical: 16, marginTop: 10 },
  btnCreateText: { color: '#fff', fontWeight: 'bold', fontSize: 17 },
  btnText: { color: '#fff', fontWeight: 'bold' },
  busyBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  busyText: { color: '#ffd45a' },
  note: { color: '#7a8a9a', fontSize: 12, marginTop: 18, lineHeight: 17 },
  updateBanner: {
    backgroundColor: '#14532d', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10,
    marginTop: 10,
  },
  updateBannerText: { color: '#d1fae5', fontSize: 13, fontWeight: 'bold' },
});
