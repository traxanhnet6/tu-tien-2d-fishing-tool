import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, FlatList, Linking, Platform, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HEXAGRAMS, TRIGRAMS, hexagramByNumber } from './src/data/hexagrams';
import { LESSONS } from './src/data/lessons';
import { checkForUpdate } from './src/lib/update';
import { APP_VERSION } from './src/lib/version';
import { synthesizeAndGetAudioUrl, joinStepsText, normalizeServerUrl, splitSpeechChunks } from './src/lib/tts';
import { bundledSources, hasBundledAudio, hexAudioId, lessonAudioId, topicAudioId, TOPICS } from './src/lib/audioAssets';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as C from './src/lib/core';
import * as B from './src/lib/boibai';
import { lapLaSoTuVi, CHI_TUVI } from './src/lib/tuvi';
import { NHAT_KY_KEY, taoMucNhatKy, themMucNhatKy, capNhatGhiChu, xoaMucNhatKy, locNhatKy, serializeNhatKy, parseNhatKy } from './src/lib/nhatky';
import { tarotAudioId } from './src/data/tarot';
import { baitayAudioId } from './src/data/baitay';
import { lenormandAudioId } from './src/data/lenormand';
import { CHI_TAY, CHI_TAY_NHOM, DUONG_DANH_DAU, BAM_HUYET_BAN_TAY, chitayAudioId, chitayLuaChon, luanTongHopChiTay } from './src/data/chitay';
import { NHAN_TUONG, NHAN_TUONG_NHOM, THAP_NHI_CUNG, tuongAudioId, nhantuongLuaChon, luanTongHopNhanTuong } from './src/data/nhantuong';
import { HUONG_DAN_TUONG } from './src/data/huongdanTuong';
import { DIEM_MOC_TAM_DINH, chuanHoaDiem, tinhTamDinh } from './src/lib/tamdinh';
import { nhanDienChiTay } from './src/lib/palmDetect';
import { nhanDienKhuonMat } from './src/lib/faceDetect';
import { tongHopMotNguoi } from './src/lib/tonghopnguoi';
import { SanKhauQue, SanKhauBai } from './src/components/SanKhauQueBai';
import { SanKhauXam3D } from './src/components/SanKhauXam3D';
import { SanKhauThuongCo } from './src/components/SanKhauThuongCo';
import { DAY_DE_HIEU } from './src/data/dayDeHieu';
import { HinhTrucQuan } from './src/components/HinhTrucQuan';
import { VongHoangDao, DongHanhTinh, DaiChinhTinh, DongCungTuVi, ANH_HANH_TINH, ANH_LA_SO_CO, ANH_LA_BAN_BAT_QUAI, HAN_TU_CUNG_TU_VI, HAN_TU_CHI_TU_VI } from './src/components/HinhSaoTuVi';
import { BanBatQuai12Cung, LaBanBatQuai } from './src/components/BanBatQuai';

// Ảnh thật cho từng tab (nền chân thật như gieo xu/rút bài).
const ANH_TAB = {
  'Lập quẻ': require('./assets/nen-ban-gieo-xu.jpg'),
  'Bói bài': require('./assets/bai-lung-that.jpg'),
  'Xem tướng': require('./assets/nen-ban-tay-that.jpg'),
  'Tra cứu': require('./assets/nen-la-ban-that.jpg'),
  'Học': require('./assets/nen-la-ban-that.jpg'),
  'Xem sao': require('./assets/nen-troi-sao-that.jpg'),
  'Bát tự': require('./assets/nen-la-ban-that.jpg'),
  'Tử vi': require('./assets/tuvi-trung-hoa/nen-kinh-dich-tu-vi.jpg'),
  'La bàn': require('./assets/nen-la-ban-that.jpg'),
  'Lịch sử': require('./assets/nen-dan-da-thuong-co.jpg'),
  'Thêm': require('./assets/nen-chua-xam-that.jpg'),
};

const HISTORY_KEY = 'kinhdich.history.v1';
const BIRTH_KEY = 'kinhdich.birth.v1';
const LESSONS_KEY = 'kinhdich.lessons.v1';
const TTS_SERVER_KEY = 'kinhdich.ttsServer.v1';
const CHITAY_CHON_KEY = 'kinhdich.chitay.chon.v1';
const TUONGMAT_CHON_KEY = 'kinhdich.tuongmat.chon.v1';
const UPDATE_DISMISSED_KEY = 'kinhdich.update.dismissed.v1';


// Hàng rào lỗi cho sân khấu hình ảnh: cảnh chuyển động có lỗi thì chỉ ẩn cảnh,
// kết quả luận giải bên dưới vẫn hiện — tuyệt đối không để app tự thoát (2.5.1).
class SanKhauAnToan extends React.Component {
  constructor(props) { super(props); this.state = { loi: false, thongDiep: '' }; }
  static getDerivedStateFromError(e) { return { loi: true, thongDiep: e && e.message ? String(e.message) : '' }; }
  componentDidCatch() {}
  render() {
    if (this.state.loi) {
      return (
        <View style={{ padding: 14, borderRadius: 12, backgroundColor: '#f7f3ea', marginVertical: 8, alignItems: 'center' }}>
          <Text style={{ color: '#5a4632', textAlign: 'center' }}>Cảnh chuyển động tạm không hiện được trên máy này — kết quả luận giải vẫn ở bên dưới.</Text>
          {this.state.thongDiep ? <Text style={{ color: '#8a7a5c', fontSize: 11, textAlign: 'center', marginTop: 6 }}>{this.state.thongDiep}</Text> : null}
          <TouchableOpacity
            style={{ marginTop: 10, borderWidth: 1, borderColor: '#b8862e', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}
            onPress={() => this.setState({ loi: false, thongDiep: '' })}
          >
            <Text style={{ color: '#7a4a12', fontWeight: '700', fontSize: 12.5 }}>Thử hiện lại cảnh</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

function parseDateStr(s) {
  const m = (s || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return isNaN(d.getTime()) ? null : d;
}
function fmtDate(d) {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}
function HexagramView({ lines, dong = [], size = 1 }) {
  const w = 120 * size, h = 14 * size;
  return (
    <View style={{ alignItems: 'center', marginVertical: 8 }}>
      {[...lines].reverse().map((l, ri) => {
        const pos = 6 - ri;
        const isDong = dong.includes(pos);
        return (
          <View key={pos} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 3 * size }}>
            {l === 1 ? (
              <View style={{ width: w, height: h, backgroundColor: isDong ? '#c0392b' : '#222', borderRadius: 2 }} />
            ) : (
              <View style={{ flexDirection: 'row', width: w, justifyContent: 'space-between' }}>
                <View style={{ width: w * 0.44, height: h, backgroundColor: isDong ? '#c0392b' : '#222', borderRadius: 2 }} />
                <View style={{ width: w * 0.44, height: h, backgroundColor: isDong ? '#c0392b' : '#222', borderRadius: 2 }} />
              </View>
            )}
            <Text style={{ marginLeft: 8, fontSize: 12 * size, color: isDong ? '#c0392b' : '#888' }}>{isDong ? `hào ${pos} động` : `hào ${pos}`}</Text>
          </View>
        );
      })}
    </View>
  );
}
function Section({ title, children }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}
function Chips({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 4 }}>
      {options.map(o => (
        <TouchableOpacity key={o} onPress={() => onChange(o)} style={[styles.chip, value === o && styles.chipOn]}>
          <Text style={[styles.chipText, value === o && styles.chipTextOn]}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
function BirthInputs({ birth, setBirth }) {
  return (
    <View>
      <Text style={styles.label}>Ngày sinh (ngày/tháng/năm, ví dụ 15/08/1990)</Text>
      <TextInput style={styles.input} value={birth.ngay} onChangeText={v => setBirth({ ...birth, ngay: v })} placeholder="15/08/1990" keyboardType="numeric" />
      <Text style={styles.label}>Giờ sinh (0-23, ví dụ 9)</Text>
      <TextInput style={styles.input} value={birth.gio} onChangeText={v => setBirth({ ...birth, gio: v })} placeholder="9" keyboardType="numeric" />
      <Text style={styles.label}>Nơi sinh (để tính cung Mọc — điểm mọc lên ở chân trời lúc sinh)</Text>
      <Chips options={C.THANH_PHO.map(t => t.ten)} value={birth.noi} onChange={v => setBirth({ ...birth, noi: v })} />
    </View>
  );
}
function birthDate(birth) {
  const d = parseDateStr(birth.ngay);
  if (!d) return null;
  d.setHours(Number(birth.gio) || 12, 0, 0, 0);
  return d;
}
function LucHaoView({ hex, ttsServer }) {
  const lh = useMemo(() => C.lucHao(hex), [hex]);
  return (
    <View>
      <Text style={styles.body}>Quẻ này thuộc cung {lh.cung} (hành {lh.hanhCung}). Hào Thế (hào đại diện cho mình) là hào {lh.the}. Lục thân (quan hệ của từng hào với mình) tính theo ngũ hành của hào so với hành của cung.</Text>
      {[...lh.rows].reverse().map(r => (
        <Text key={r.hao} style={styles.body}>
          Hào {r.hao} ({r.duong ? 'dương' : 'âm'}): {r.can} {r.chi} (hành {r.hanhHao}) — {r.lucThan}{r.laThe ? ' [THẾ - mình]' : ''}{r.laUng ? ' [ỨNG - phía bên kia]' : ''}
        </Text>
      ))}
      <ListenButton
        ttsServer={ttsServer}
        label="Nghe đọc phần Lục Hào"
        text={`Quẻ ${hex.name} thuộc cung ${lh.cung}, hành ${lh.hanhCung}. Hào Thế, hào đại diện cho mình, là hào ${lh.the}. ${[...lh.rows].reverse().map(r => `Hào ${r.hao} ${r.duong ? 'dương' : 'âm'}: ${r.can} ${r.chi}, hành ${r.hanhHao}, ${r.lucThan}${r.laThe ? ', là hào Thế, đại diện cho mình' : ''}${r.laUng ? ', là hào Ứng, phía bên kia' : ''}.`).join(' ')}`}
      />
    </View>
  );
}
// Nút nghe đọc giọng Đạt Phi. Ưu tiên audio sinh sẵn đóng gói trong app (audioIds —
// nghe offline, không cần mạng/backend). Không có audio đóng gói mới dùng backend
// TTS qua mạng với văn bản động (text) như bản trước.
function ListenButton({ text, ttsServer, audioIds, label = 'Nghe đọc' }) {
  const [state, setState] = useState('idle'); // idle | loading | playing | error
  const [msg, setMsg] = useState('');
  const soundRef = React.useRef(null);
  const queueRef = React.useRef([]);
  useEffect(() => () => {
    if (soundRef.current) { soundRef.current.unloadAsync().catch(() => {}); soundRef.current = null; }
  }, []);
  async function stop() {
    queueRef.current = [];
    try { await Speech.stop(); } catch (e) {}
    if (soundRef.current) {
      try { await soundRef.current.stopAsync(); await soundRef.current.unloadAsync(); } catch (e) {}
      soundRef.current = null;
    }
    setState('idle');
  }
  async function playSource(source) {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    const { sound } = await Audio.Sound.createAsync(source, { shouldPlay: true });
    soundRef.current = sound;
    setState('playing');
    setMsg('Đang đọc...');
    sound.setOnPlaybackStatusUpdate(st => {
      if (st && st.didJustFinish) {
        soundRef.current = null;
        const next = queueRef.current.shift();
        if (next) {
          playSource(next).catch(() => { setState('error'); setMsg('Không phát được âm thanh trên máy này.'); });
        } else {
          setState('idle'); setMsg('');
        }
      }
    });
  }
  async function play() {
    if (state === 'playing') { await stop(); return; }
    if (state === 'loading') return;
    // Đường offline: audio đóng gói sẵn trong app.
    if (audioIds && hasBundledAudio(audioIds)) {
      const sources = bundledSources(audioIds);
      queueRef.current = sources.slice(1);
      try {
        await playSource(sources[0]);
      } catch (e) {
        setState('error');
        setMsg('Không phát được âm thanh trên máy này.');
      }
      return;
    }
    // Nghe ngay trên máy bằng giọng tiếng Việt của điện thoại (không cần mạng,
    // không cần máy chủ): đọc từng đoạn ngắn nối tiếp nhau cho liền mạch,
    // không cắt bớt luận giải dài, bấm lại để dừng. Tự chọn giọng tiếng Việt
    // đã cài trên máy nếu có.
    async function speakOnDevice() {
      const doan = splitSpeechChunks(text);
      if (!doan.length) { setState('error'); setMsg('Chưa có nội dung để đọc.'); return; }
      let voiceId;
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        const vi = (voices || []).find(v => String(v.language || '').toLowerCase().startsWith('vi'));
        if (vi) voiceId = vi.identifier;
      } catch (e) {}
      setState('playing');
      setMsg('Đang đọc bằng giọng tiếng Việt trên máy...');
      let i = 0;
      const docTiep = () => {
        if (i >= doan.length) { setState('idle'); setMsg(''); return; }
        Speech.speak(doan[i++], {
          language: 'vi-VN', rate: 0.95, pitch: 1.0,
          ...(voiceId ? { voice: voiceId } : {}),
          onDone: docTiep,
          onStopped: () => { setState('idle'); setMsg(''); },
          onError: () => { setState('error'); setMsg('Máy chưa có giọng đọc tiếng Việt. Hãy bật giọng tiếng Việt trong cài đặt điện thoại (iOS: Cài đặt → Trợ năng → Nội dung đọc → Giọng nói → Tiếng Việt; Android: Cài đặt → Quản lý chung/Trợ năng → Văn bản thành giọng nói), rồi bấm nghe lại.'); },
        });
      };
      docTiep();
    }
    if (!ttsServer && text) { await speakOnDevice(); return; }
    // Đường dự phòng: sinh giọng qua backend TTS (cần mạng + máy chủ giọng đọc).
    setState('loading');
    setMsg('Đang gửi lên máy chủ giọng đọc...');
    const r = await synthesizeAndGetAudioUrl({
      serverUrl: ttsServer,
      text,
      onProgress: step => setMsg(step),
    });
    if (r.status !== 'ok') {
      // Máy chủ giọng đọc không tới được thì đọc ngay bằng giọng trên máy,
      // không để phần luận giải mất tiếng.
      if (text) { await speakOnDevice(); return; }
      setState('error');
      setMsg(r.message);
      return;
    }
    try {
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      const { sound } = await Audio.Sound.createAsync({ uri: r.url }, { shouldPlay: true });
      soundRef.current = sound;
      setState('playing');
      setMsg('Đang đọc...');
      sound.setOnPlaybackStatusUpdate(st => {
        if (st && st.didJustFinish) { setState('idle'); setMsg(''); soundRef.current = null; }
      });
    } catch (e) {
      setState('error');
      setMsg('Đã sinh được giọng nhưng không phát được âm thanh trên máy này.');
    }
  }
  return (
    <View>
      <TouchableOpacity style={styles.btn2} onPress={play} disabled={state === 'loading'}>
        <Text style={styles.btn2Text}>
          {state === 'loading' ? 'Đang sinh giọng...' : state === 'playing' ? 'Dừng đọc' : label}
        </Text>
      </TouchableOpacity>
      {msg ? <Text style={[styles.note, state === 'error' && { color: '#c0392b' }]}>{msg}</Text> : null}
    </View>
  );
}

function HexDetail({ hex, ttsServer }) {
  const [showLucHao, setShowLucHao] = useState(false);
  return (
    <View>
      <Text style={styles.h2}>Quẻ {hex.n}. {hex.name} ({hex.han})</Text>
      <HexagramView lines={hex.lines} />
      <Text style={styles.body}>Quẻ trên: {hex.upper} ({TRIGRAMS[hex.upper].tuong} — {TRIGRAMS[hex.upper].giaiThich}). Quẻ dưới: {hex.lower} ({TRIGRAMS[hex.lower].tuong} — {TRIGRAMS[hex.lower].giaiThich}).</Text>
      <Text style={styles.body}><Text style={styles.bold}>Ý nghĩa dễ hiểu:</Text> {hex.yNghia}.</Text>
      <Text style={styles.body}><Text style={styles.bold}>Lời quẻ gốc (quẻ từ):</Text> {hex.queTu.am} — dịch nghĩa: “{hex.queTu.nghia}”.</Text>
      <Text style={styles.body}><Text style={styles.bold}>Hình tượng quẻ (Đại Tượng — bài học rút ra từ hình ảnh quẻ):</Text> {hex.tuong.nghia}</Text>
      <Text style={styles.h3}>Sáu hào (sáu vạch của quẻ, từ dưới lên)</Text>
      {hex.haoTu.map((h, i) => (
        <Text key={i} style={styles.body}>Hào {i + 1}: {h.am} — dịch nghĩa: “{h.nghia}”.</Text>
      ))}
      {hex.dung ? <Text style={styles.body}>Hào dùng (hào đặc biệt khi cả 6 hào cùng động): {hex.dung.am} — “{hex.dung.nghia}”.</Text> : null}
      <Text style={styles.h3}>Luận theo chủ đề (lời tự soạn, dễ hiểu)</Text>
      {TOPICS.map(cd => (
        <View key={cd}>
          <Text style={styles.body}><Text style={styles.bold}>{cd}:</Text> {C.luanTheoChuDe(hex, cd)}</Text>
          <ListenButton
            audioIds={[topicAudioId(hex.n, cd)]}
            label={`Nghe đọc chủ đề ${cd} (sẵn trong app)`}
          />
        </View>
      ))}
      <ListenButton
        audioIds={[hexAudioId(hex.n)]}
        label="Nghe đọc ý nghĩa quẻ (sẵn trong app)"
      />
      <ListenButton
        audioIds={[hexAudioId(hex.n), ...TOPICS.map(cd => topicAudioId(hex.n, cd))]}
        label="Nghe toàn bộ luận giải quẻ này (giọng Đạt Phi, sẵn trong app)"
      />
      <TouchableOpacity style={styles.btn2} onPress={() => setShowLucHao(!showLucHao)}>
        <Text style={styles.btn2Text}>{showLucHao ? 'Ẩn' : 'Xem'} Lục Hào nạp giáp (gắn can chi + lục thân vào từng hào)</Text>
      </TouchableOpacity>
      {showLucHao ? <LucHaoView hex={hex} ttsServer={ttsServer} /> : null}
    </View>
  );
}

function LapQueScreen({ birth, saveHistory, ttsServer, saveNhatKy }) {
  const [topic, setTopic] = useState('Tổng quan');
  const [question, setQuestion] = useState('');
  const [method, setMethod] = useState('Gieo 3 đồng xu');
  const [soA, setSoA] = useState(''); const [soB, setSoB] = useState('');
  const [soLuong, setSoLuong] = useState(''); const [soNet, setSoNet] = useState('');
  const [tayLines, setTayLines] = useState([1, 1, 1, 0, 0, 0]);
  const [tayDong, setTayDong] = useState([]);
  const [result, setResult] = useState(null);
  const [showLucHao, setShowLucHao] = useState(false);

  function cast() {
    let r = null;
    if (method === 'Gieo 3 đồng xu') {
      const g = C.gieoBaXuChiTiet();
      r = C.linesToHex(g.values);
      r.coins = g.coins;
      r.cach = 'Gieo 3 đồng xu 6 lần (mỗi lần được 1 hào, từ dưới lên). Tổng 6 hoặc 9 là hào động (hào sẽ thay đổi).';
    } else if (method === 'Thượng cổ cỏ thi') {
      r = C.gieoCoThi();
    } else if (method === 'Bốc xăm ở chùa') {
      r = C.bocXam();
    } else if (method === 'Mai Hoa theo giờ') {
      r = C.maiHoaTheoGio(new Date());
    } else if (method === 'Mai Hoa theo số') {
      const a = parseInt(soA, 10), b = parseInt(soB, 10);
      if (!a || !b) { Alert.alert('Thiếu số', 'Hãy nhập 2 số (ví dụ số bạn nghĩ đến hoặc số trên vật bạn thấy).'); return; }
      r = C.maiHoaTheoSo(a, b);
    } else if (method === 'Mai Hoa theo vật') {
      const a = parseInt(soLuong, 10), b = parseInt(soNet, 10);
      if (!a || !b) { Alert.alert('Thiếu số', 'Hãy nhập số lượng vật và số nét/số chữ của vật.'); return; }
      r = C.maiHoaTheoVat(a, b);
      r.cach = `Theo vật: số lượng ${a} làm quẻ trên, số nét ${b} làm quẻ dưới. ` + r.cach;
    } else {
      r = C.nhapTay(tayLines, tayDong);
      r.cach = 'Bạn tự nhập 6 hào (chạm để đổi âm/dương) và chọn hào động.';
    }
    if (!r || !r.hex) { Alert.alert('Lỗi', 'Không lập được quẻ, thử lại nhé.'); return; }
    const bd = birthDate(birth);
    const sd = C.suyDien({ hex: r.hex, dong: r.dong, bien: r.bien, topic, question, ngaySinh: bd });
    setResult({ ...r, sd, topic, question, time: new Date() });
    setShowLucHao(false);
  }
  async function save() {
    if (!result) return;
    await saveHistory({
      time: result.time.toISOString(), topic: result.topic, question: result.question,
      hexN: result.hex.n, bienN: result.bien ? result.bien.n : null, dong: result.dong, lines: result.lines,
    });
    Alert.alert('Đã lưu', 'Quẻ đã được lưu vào Lịch sử.');
  }
  async function saveToJournal() {
    if (!result || !saveNhatKy) return;
    await saveNhatKy(taoMucNhatKy({
      loai: 'Gieo quẻ',
      tieuDe: `Quẻ ${result.hex.name}${result.bien ? ' → ' + result.bien.name : ''} (${result.topic})`,
      chiTiet: `${result.question ? `Câu hỏi: “${result.question}”. ` : ''}${result.sd.ketLuan}`,
      time: result.time,
    }));
    Alert.alert('Đã lưu', 'Đã lưu vào Nhật ký vận mệnh (tab Lịch sử). Sau này bạn có thể ghi thêm kết quả thực tế để đối chiếu.');
  }
  return (
    <ScrollView style={styles.screen}>
      <Section title="1. Bạn muốn hỏi về việc gì?">
        <Chips options={C.CHU_DE} value={topic} onChange={setTopic} />
        <Text style={styles.label}>Câu hỏi cụ thể (không bắt buộc, ví dụ: Có nên đổi việc tháng này không?)</Text>
        <TextInput style={styles.input} value={question} onChangeText={setQuestion} placeholder="Nhập câu hỏi của bạn..." />
        <Text style={styles.note}>Mẹo: hỏi 1 việc rõ ràng, thành tâm, không hỏi đi hỏi lại cùng 1 việc trong ngày.</Text>
      </Section>
      <Section title="2. Cách lập quẻ">
        <Chips options={['Gieo 3 đồng xu', 'Thượng cổ cỏ thi', 'Bốc xăm ở chùa', 'Mai Hoa theo giờ', 'Mai Hoa theo số', 'Mai Hoa theo vật', 'Nhập quẻ tay']} value={method} onChange={setMethod} />
        {method === 'Gieo 3 đồng xu' ? <Text style={styles.note}>Cách cổ điển nhất: gieo 3 đồng xu 6 lần để được 6 hào. Hào động là hào sẽ biến đổi, cho biết điểm thay đổi của việc.</Text> : null}
        {method === 'Thượng cổ cỏ thi' ? <Text style={styles.note}>Phép gieo quẻ đời thượng cổ (Đại Diễn): 50 thẻ cỏ thi gác 1 thẻ Thái Cực, dùng 49 thẻ; mỗi hào qua 3 biến phân nhị – quải nhất – lặc tứ – quy kỳ. Đây là cách gieo gốc của Kinh Dịch, trước cả gieo xu.</Text> : null}
        {method === 'Bốc xăm ở chùa' ? <Text style={styles.note}>Như đi chùa xin xăm: thành tâm khấn nguyện, lắc ống xăm, que nào rơi ra thì đọc quẻ theo số trên que (1–64).</Text> : null}
        {method === 'Mai Hoa theo giờ' ? <Text style={styles.note}>Mai Hoa Dịch Số: lập quẻ từ năm, tháng, ngày, giờ hiện tại. Không cần gieo, hợp khi muốn xem nhanh.</Text> : null}
        {method === 'Mai Hoa theo số' ? (
          <View>
            <Text style={styles.label}>Số thứ nhất</Text>
            <TextInput style={styles.input} value={soA} onChangeText={setSoA} keyboardType="numeric" placeholder="Ví dụ 7" />
            <Text style={styles.label}>Số thứ hai</Text>
            <TextInput style={styles.input} value={soB} onChangeText={setSoB} keyboardType="numeric" placeholder="Ví dụ 12" />
          </View>
        ) : null}
        {method === 'Mai Hoa theo vật' ? (
          <View>
            <Text style={styles.label}>Số lượng vật bạn thấy (ví dụ 3 con chim)</Text>
            <TextInput style={styles.input} value={soLuong} onChangeText={setSoLuong} keyboardType="numeric" placeholder="3" />
            <Text style={styles.label}>Số nét chữ / số chữ của tên vật</Text>
            <TextInput style={styles.input} value={soNet} onChangeText={setSoNet} keyboardType="numeric" placeholder="5" />
          </View>
        ) : null}
        {method === 'Nhập quẻ tay' ? (
          <View>
            <Text style={styles.note}>Chạm vào từng hào để đổi: vạch liền = dương (mạnh), vạch đứt = âm (mềm). Hào 1 ở dưới cùng.</Text>
            {[6, 5, 4, 3, 2, 1].map(pos => (
              <View key={pos} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 3 }}>
                <TouchableOpacity style={{ flex: 1, backgroundColor: '#eee', padding: 10, borderRadius: 6 }} onPress={() => { const l = [...tayLines]; l[pos - 1] = 1 - l[pos - 1]; setTayLines(l); }}>
                  <Text>Hào {pos}: {tayLines[pos - 1] === 1 ? 'Dương (vạch liền)' : 'Âm (vạch đứt)'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.chip, tayDong.includes(pos) && styles.chipOn]} onPress={() => setTayDong(tayDong.includes(pos) ? tayDong.filter(x => x !== pos) : [...tayDong, pos])}>
                  <Text style={[styles.chipText, tayDong.includes(pos) && styles.chipTextOn]}>Động</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}
        <TouchableOpacity style={styles.btn} onPress={cast}><Text style={styles.btnText}>Lập quẻ và luận giải</Text></TouchableOpacity>
      </Section>
      {result ? (
        <Section title={`Kết quả: Quẻ ${result.hex.name}${result.bien ? ' → biến thành ' + result.bien.name : ''}`}>
          {result.soXam ? (
            <SanKhauAnToan><SanKhauXam3D key={result.time.getTime()} hex={result.hex} soXam={result.soXam} /></SanKhauAnToan>
          ) : result.coThi ? (
            <SanKhauAnToan><SanKhauThuongCo
              key={result.time.getTime()} hex={result.hex} bien={result.bien}
              lines={result.lines} dong={result.dong} values={result.values} coThi={result.coThi}
            /></SanKhauAnToan>
          ) : (
            <SanKhauAnToan><SanKhauQue
              key={result.time.getTime()}
              hex={result.hex} bien={result.bien} lines={result.lines} dong={result.dong}
              coins={result.coins || null} gieoXu={!!result.coins}
            /></SanKhauAnToan>
          )}
          <Text style={styles.note}>{result.cach}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.bold}>Quẻ chính: {result.hex.name}</Text>
              <HexagramView lines={result.lines} dong={result.dong} size={0.85} />
            </View>
            {result.bien ? (
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.bold}>Quẻ biến: {result.bien.name}</Text>
                <HexagramView lines={result.bienLines} size={0.85} />
              </View>
            ) : null}
          </View>
          <Text style={styles.h3}>Suy diễn luận giải từng bước (dễ hiểu)</Text>
          {result.sd.buoc.map((b, i) => (
            <View key={i} style={{ marginVertical: 4 }}>
              <Text style={styles.bold}>{b.tieuDe}</Text>
              <Text style={styles.body}>{b.noiDung}</Text>
            </View>
          ))}
          <ListenButton
            audioIds={[hexAudioId(result.hex.n), ...(result.bien ? [hexAudioId(result.bien.n)] : [])]}
            label={result.bien ? 'Nghe đọc quẻ chính và quẻ biến (sẵn trong app)' : 'Nghe đọc quẻ (sẵn trong app)'}
          />
          <ListenButton
            audioIds={result.sd.audioIds}
            label="Nghe luận tổng hợp giải quẻ (giọng Đạt Phi, sẵn trong app)"
          />
          <TouchableOpacity style={styles.btn2} onPress={() => setShowLucHao(!showLucHao)}>
            <Text style={styles.btn2Text}>{showLucHao ? 'Ẩn' : 'Xem'} Lục Hào nạp giáp của quẻ này</Text>
          </TouchableOpacity>
          {showLucHao ? <LucHaoView hex={result.hex} ttsServer={ttsServer} /> : null}
          <TouchableOpacity style={styles.btn} onPress={save}><Text style={styles.btnText}>Lưu quẻ vào lịch sử</Text></TouchableOpacity>
          <TouchableOpacity style={styles.btn2} onPress={saveToJournal}><Text style={styles.btn2Text}>Lưu vào Nhật ký vận mệnh (để đối chiếu kết quả sau này)</Text></TouchableOpacity>
        </Section>
      ) : null}
    </ScrollView>
  );
}

function BoiBaiScreen({ saveNhatKy, ttsServer }) {
  const [boBai, setBoBai] = useState('Tarot');
  const [traiTarotLoai, setTraiTarotLoai] = useState('3 lá');
  const [traiBaiTayLoai, setTraiBaiTayLoai] = useState('3 lá');
  const [traiLenormandLoai, setTraiLenormandLoai] = useState('3 lá');
  const [cauHoi, setCauHoi] = useState('');
  const [kq, setKq] = useState(null);

  function rut() {
    if (boBai === 'Tarot') setKq({ bo: 'Tarot', ...B.traiTarot(traiTarotLoai), cauHoi, time: new Date() });
    else if (boBai === 'Bài Tây') setKq({ bo: 'Bài Tây', ...B.traiBaiTay(traiBaiTayLoai), cauHoi, time: new Date() });
    else setKq({ bo: 'Lenormand', ...B.traiLenormand(traiLenormandLoai), cauHoi, time: new Date() });
  }
  async function saveToJournal() {
    if (!kq || !saveNhatKy) return;
    const tenLa = kq.la.map(c => `${c.viTri}: ${c.ten}${c.nguoc ? ' (ngược)' : ''}`).join('; ');
    await saveNhatKy(taoMucNhatKy({
      loai: `Bói ${kq.bo}`,
      tieuDe: `Trải ${kq.loai} ${kq.bo}${kq.cauHoi ? ` — “${kq.cauHoi}”` : ''}`,
      chiTiet: `${tenLa}. Tổng hợp: ${kq.tongHop}`,
      time: kq.time,
    }));
    Alert.alert('Đã lưu', 'Đã lưu vào Nhật ký vận mệnh (tab Lịch sử).');
  }
  return (
    <ScrollView style={styles.screen}>
      <Section title="Bói bài (Tarot 78 lá, bài Tây 52 lá, Lenormand 36 lá)">
        <Text style={styles.note}>Lời luận do app tự soạn bằng tiếng Việt đời thường, tham khảo sách trong thư mục TÀI LIỆU TAROT. Hãy nghĩ về một câu hỏi cụ thể rồi rút bài.</Text>
        <Chips options={['Tarot', 'Bài Tây', 'Lenormand']} value={boBai} onChange={v => { setBoBai(v); setKq(null); }} />
        <Text style={styles.label}>Câu hỏi của bạn (không bắt buộc)</Text>
        <TextInput style={styles.input} value={cauHoi} onChangeText={setCauHoi} placeholder="Ví dụ: Công việc sắp tới thế nào?" />
        {boBai === 'Tarot' ? (
          <View>
            <Text style={styles.label}>Kiểu trải Tarot</Text>
            <Chips options={Object.keys(B.TAROT_TRAI)} value={traiTarotLoai} onChange={setTraiTarotLoai} />
            <Text style={styles.note}>Trải 3 lá: quá khứ - hiện tại - tương lai. Trải 10 lá Celtic Cross ghi rõ ý nghĩa từng vị trí.</Text>
          </View>
        ) : null}
        {boBai === 'Bài Tây' ? (
          <View>
            <Text style={styles.label}>Kiểu trải bài Tây</Text>
            <Chips options={Object.keys(B.BAITAY_TRAI)} value={traiBaiTayLoai} onChange={setTraiBaiTayLoai} />
            <Text style={styles.note}>Cơ: tình cảm. Rô: tiền bạc, tin tức. Chuồn: công việc, học hành. Bích: thử thách, cần cẩn thận.</Text>
          </View>
        ) : null}
        {boBai === 'Lenormand' ? (
          <View>
            <Text style={styles.label}>Kiểu trải Lenormand</Text>
            <Chips options={Object.keys(B.LENORMAND_TRAI)} value={traiLenormandLoai} onChange={setTraiLenormandLoai} />
            <Text style={styles.note}>Lenormand đọc theo cặp lá kề nhau: lá trước bổ nghĩa cho lá sau, nối thành câu chuyện.</Text>
          </View>
        ) : null}
        <TouchableOpacity style={styles.btn} onPress={rut}><Text style={styles.btnText}>Xào bài và rút</Text></TouchableOpacity>
      </Section>
      {kq ? (
        <Section title={`Kết quả trải ${kq.loai} (${kq.bo})`}>
          <SanKhauAnToan><SanKhauBai key={kq.time.getTime()} bo={kq.bo} la={kq.la} /></SanKhauAnToan>
          {kq.cauHoi ? <Text style={styles.body}>Câu hỏi: “{kq.cauHoi}”</Text> : null}
          {kq.la.map((c, i) => (
            <View key={i} style={{ marginVertical: 5 }}>
              <Text style={styles.bold}>{c.viTri}: {c.ten}{c.tenAnh ? ` (${c.tenAnh})` : ''}{c.nguoc ? ' — NGƯỢC' : ''}</Text>
              {kq.bo === 'Tarot' ? (
                <View>
                  <Text style={styles.body}>Từ khóa: {c.tuKhoa}.</Text>
                  <Text style={styles.body}>{c.nguoc ? c.nguoc : c.xuoi}</Text>
                  <ListenButton audioIds={[tarotAudioId(c.n)]} label={`Nghe đọc lá ${c.ten}`} />
                </View>
              ) : null}
              {kq.bo === 'Bài Tây' ? (
                <View>
                  <Text style={styles.body}>{c.yNghia}</Text>
                  <ListenButton audioIds={[baitayAudioId(c.chat, c.so)]} label={`Nghe đọc lá ${c.ten}`} />
                </View>
              ) : null}
              {kq.bo === 'Lenormand' ? (
                <View>
                  <Text style={styles.body}>Ý nghĩa: {c.yNghia}.</Text>
                  <ListenButton audioIds={[lenormandAudioId(c.n)]} label={`Nghe đọc lá ${c.ten}`} />
                </View>
              ) : null}
            </View>
          ))}
          {kq.cap ? (
            <View>
              <Text style={styles.h3}>Luận cặp lá kề nhau (lá trước bổ nghĩa lá sau)</Text>
              {kq.cap.map((cp, i) => <Text key={i} style={styles.body}>• {cp.luan}</Text>)}
              <ListenButton ttsServer={ttsServer} label="Nghe đọc luận cặp lá" text={kq.cap.map(cp => cp.luan).join(' ')} />
            </View>
          ) : null}
          <Text style={styles.h3}>Tổng hợp cả trải bài</Text>
          <Text style={styles.body}>{kq.tongHop}</Text>
          <ListenButton
            ttsServer={ttsServer}
            label="Nghe toàn bộ luận giải trải bài"
            text={`Trải ${kq.loai} ${kq.bo}. ${kq.la.map(c => `${c.viTri}: ${c.ten}${c.nguoc ? ', lá ngược' : ''}. ${kq.bo === 'Tarot' ? (c.nguoc ? c.nguoc : c.xuoi) : c.yNghia}`).join(' ')} ${kq.cap ? `Luận cặp lá: ${kq.cap.map(cp => cp.luan).join(' ')}` : ''} Tổng hợp cả trải bài: ${kq.tongHop}`}
          />
          <TouchableOpacity style={styles.btn} onPress={saveToJournal}><Text style={styles.btnText}>Lưu vào Nhật ký vận mệnh</Text></TouchableOpacity>
        </Section>
      ) : null}
    </ScrollView>
  );
}

function LaBanScreen() {
  return (
    <ScrollView style={styles.screen}>
      <Section title="La bàn Bát quái · 羅盤 — hoạt động thật">
        <Text style={styles.note}>Đặt điện thoại nằm ngang, đỉnh máy quay về hướng cần đo. Đĩa đồng tự quay theo cảm biến từ trường thật: vạch mốc đỏ trên khung gỗ chỉ hướng đỉnh máy đang quay tới, ô đọc nhanh dưới đĩa cho độ + hướng, quẻ Bát quái và sơn trong 24 sơn. Không cần nhập ngày sinh.</Text>
        <SanKhauAnToan><LaBanBatQuai /></SanKhauAnToan>
        <Text style={styles.note}>Bàn Bát quái 12 cung chuyển động nằm trong tab Tử vi (sau khi nhập ngày sinh để lập lá số); la bàn ở tab này dùng độc lập bất cứ lúc nào.</Text>
      </Section>
    </ScrollView>
  );
}

function TuViScreen({ birth, setBirth, ttsServer }) {
  const bd = birthDate(birth);
  const ls = bd ? lapLaSoTuVi(bd, Number(birth.gio) || 12) : null;
  // Luoi 4x4 kinh dien: hang tren Ty Ngo Mui Than, hang duoi Dan Suu Ty Hoi
  const hang = [[5, 6, 7, 8], [4, null, null, 9], [3, null, null, 10], [2, 1, 0, 11]];
  return (
    <ScrollView style={styles.screen}>
      <Section title="Tử vi Đẩu Số · 紫微斗數 — hình Kinh Dịch Trung Hoa">
        <BirthInputs birth={birth} setBirth={setBirth} />
        <Image source={ANH_LA_SO_CO} style={styles.tuviHero} resizeMode="cover" />
        <Text style={styles.note}>Hình ảnh theo Kinh Dịch Trung Hoa: Âm dương, Bát quái, hào quẻ, la bàn, cỏ thi và tiền xu lỗ vuông; 12 cung cùng 14 chính tinh đều là ảnh người thật cổ trang Trung Hoa kèm Hán tự. Logic an sao vẫn là Tử Vi Đẩu Số: app tự đổi dương lịch sang âm lịch Việt Nam trong máy (không cần mạng), an Mệnh cung, Thân cung, Cục và 14 chính tinh theo quy tắc rút gọn. Đây là bản cơ bản để tham khảo, chưa an phụ tinh, Tuần/Triệt và đại hạn; chính tinh là sao biểu tượng, ảnh chỉ minh họa tính chất sao.</Text>
      </Section>
      {ls ? (
        <View>
          <Section title="Thông tin lá số">
            <Text style={styles.body}>Ngày sinh âm lịch: {ls.amLich.ngay}/{ls.amLich.thang}{ls.amLich.nhuan ? ' (nhuận)' : ''}/{ls.amLich.nam}, giờ {ls.gioChi}.</Text>
            <Text style={styles.body}>Mệnh cung: {ls.menhCungTen}. Thân cung đóng tại {CHI_TUVI[ls.thanChi]}. Cục: {ls.cucTen}.</Text>
            <View style={{ flexDirection: 'row', marginVertical: 5 }}>
              <Image source={ANH_LA_SO_CO} style={{ width: 84, height: 112, borderRadius: 10, marginRight: 9 }} resizeMode="cover" />
              <View style={{ flex: 1 }}>
                <Text style={styles.note}>Bàn đồ Âm dương – Bát quái Kinh Dịch Trung Hoa. Sao ở cung Mệnh của bạn:</Text>
                <DaiChinhTinh saoList={ls.cungList[ls.menhChi].sao} />
              </View>
            </View>
            <Text style={styles.body}>{ls.luanMenh}</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận cung Mệnh" text={`Mệnh cung: ${ls.menhCungTen}. Thân cung đóng tại ${CHI_TUVI[ls.thanChi]}. Cục: ${ls.cucTen}. ${ls.luanMenh}`} />
          </Section>
          <Section title="Bàn Bát quái 12 cung + La bàn hoạt động thật">
            <SanKhauAnToan><BanBatQuai12Cung ls={ls} /></SanKhauAnToan>
          </Section>
          <Section title="Lá số 12 cung (lưới 4x4)">
            {hang.map((row, ri) => (
              <View key={ri} style={{ flexDirection: 'row' }}>
                {row.map((chi, ci) => {
                  if (chi === null) {
                    return ri === 1 && ci === 1 ? (
                      <View key={ci} style={[styles.tuviCell, { flex: 2, alignItems: 'center', justifyContent: 'center' }]}>
                        <Image source={ANH_LA_BAN_BAT_QUAI} style={{ width: 64, height: 64, borderRadius: 32, marginBottom: 3, borderWidth: 1.5, borderColor: '#b8862f' }} resizeMode="cover" />
                        <Text style={styles.bold}>紫微斗數</Text>
                        <Text style={styles.note}>Âm dương · Bát quái</Text>
                        <Text style={styles.note}>Mệnh {ls.menhCungTen}</Text>
                        <Text style={styles.note}>{ls.cucTen}</Text>
                      </View>
                    ) : <View key={ci} style={{ flex: 0 }} />;
                  }
                  const c = ls.cungList[chi];
                  return (
                    <View key={ci} style={[styles.tuviCell, c.laMenh && styles.tuviMenh]}>
                      <Text style={styles.tuviCung}>{c.cung}{c.laThan ? ' (Thân)' : ''}</Text>
                      <Text style={styles.tuviHanTu}>{HAN_TU_CUNG_TU_VI[c.cung]} · {HAN_TU_CHI_TU_VI[c.chiTen]}</Text>
                      <Text style={styles.note}>{c.chiTen}</Text>
                      <Text style={styles.tuviSao}>{c.sao.length ? c.sao.join(', ') : '—'}</Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </Section>
          <Section title="Luận ngắn từng cung">
            {ls.cungList.map(c => (
              <DongCungTuVi key={c.chi} cung={c}
                tieuDe={`${c.cung} (${c.chiTen})${c.laMenh ? ' [Mệnh]' : ''}${c.laThan ? ' [Thân]' : ''}:`}
                luan={c.luan} />
            ))}
            <Text style={styles.note}>{ls.ghiChu}</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận từng cung" text={ls.cungList.map(c => `Cung ${c.cung}, ${c.chiTen}${c.laMenh ? ', là cung Mệnh' : ''}${c.laThan ? ', có Thân cung đóng' : ''}: ${c.luan}`).join(' ')} />
          </Section>
        </View>
      ) : <Section title="Chưa có ngày sinh"><Text style={styles.body}>Hãy nhập ngày sinh ở trên để lập lá số.</Text></Section>}
    </ScrollView>
  );
}

function TraCuuScreen({ ttsServer }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return HEXAGRAMS;
    return HEXAGRAMS.filter(h => h.name.toLowerCase().includes(s) || String(h.n) === s || h.yNghia.toLowerCase().includes(s));
  }, [q]);
  if (sel) {
    return (
      <ScrollView style={styles.screen}>
        <TouchableOpacity style={styles.btn2} onPress={() => setSel(null)}><Text style={styles.btn2Text}>← Quay lại danh sách 64 quẻ</Text></TouchableOpacity>
        <Section title="Chi tiết quẻ"><HexDetail hex={sel} ttsServer={ttsServer} /></Section>
      </ScrollView>
    );
  }
  return (
    <View style={[styles.screen, { flex: 1 }]}>
      <Section title="Tra cứu 64 quẻ">
        <TextInput style={styles.input} value={q} onChangeText={setQ} placeholder="Tìm theo tên quẻ, số quẻ hoặc ý nghĩa..." />
      </Section>
      <FlatList
        data={list}
        keyExtractor={h => String(h.n)}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => setSel(item)}>
            <Text style={styles.rowTitle}>{item.n}. {item.name} ({item.han}) — {item.upper} trên, {item.lower} dưới</Text>
            <Text style={styles.body}>{item.yNghia}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

function XemSaoScreen({ birth, setBirth, ttsServer }) {
  const [namHan, setNamHan] = useState(String(new Date().getFullYear()));
  const [tenThanSo, setTenThanSo] = useState('');
  const [ngayXem, setNgayXem] = useState(fmtDate(new Date()));
  const bd = birthDate(birth);
  const tp = C.THANH_PHO.find(t => t.ten === birth.noi) || C.THANH_PHO[0];
  const chart = bd ? C.banDoSao(bd, tp.lat, tp.lon) : null;
  const van = bd ? C.vanHomNay(bd) : null;
  const han = bd ? C.vanHanNam(bd, parseInt(namHan, 10) || new Date().getFullYear()) : null;
  const soCD = bd ? C.soChuDao(bd) : null;
  const soNgay = bd ? C.soNgayCaNhan(bd) : null;
  const dcToday = C.canChiDay(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  const gioTot = C.gioHoangDao(dcToday.chi);
  return (
    <ScrollView style={styles.screen}>
      <Section title="Thông tin sinh (dùng cho bản đồ sao, vận hạn, thần số)">
        <BirthInputs birth={birth} setBirth={setBirth} />
      </Section>
      <Section title={`Giờ tốt hôm nay (${fmtDate(new Date())}, ngày ${dcToday.ten})`}>
        <Text style={styles.note}>Giờ hoàng đạo là giờ tốt trong ngày theo lịch cổ, hợp để bắt đầu việc quan trọng. Giờ tính theo 12 khung giờ (mỗi khung 2 tiếng): Tý 23-1h, Sửu 1-3h, Dần 3-5h, Mão 5-7h, Thìn 7-9h, Tỵ 9-11h, Ngọ 11-13h, Mùi 13-15h, Thân 15-17h, Dậu 17-19h, Tuất 19-21h, Hợi 21-23h.</Text>
        {gioTot.map(g => (
          <Text key={g.chi} style={styles.body}>Giờ {g.chi}: {g.than} {g.hoangDao ? '— GIỜ TỐT' : ''}</Text>
        ))}
        <ListenButton ttsServer={ttsServer} label="Nghe đọc giờ tốt hôm nay" text={`Giờ tốt hôm nay, ngày ${dcToday.ten}. ${gioTot.map(g => `Giờ ${g.chi}: ${g.than}${g.hoangDao ? ', là giờ tốt' : ''}.`).join(' ')}`} />
      </Section>
      <Section title="Xem ngày giờ tốt chi tiết (trực ngày, sao tốt/xấu, điểm ngày)">
        <Text style={styles.label}>Ngày muốn xem (ngày/tháng/năm)</Text>
        <TextInput style={styles.input} value={ngayXem} onChangeText={setNgayXem} placeholder="15/08/2026" keyboardType="numeric" />
        {(() => {
          const d = parseDateStr(ngayXem);
          if (!d) return <Text style={styles.note}>Nhập đúng định dạng ngày/tháng/năm để xem chi tiết ngày.</Text>;
          const ct = C.chiTietNgay(d);
          return (
            <View>
              <Text style={styles.body}>Ngày {fmtDate(d)} là ngày {ct.canChi}, trực {ct.truc}. Điểm tổng hợp: {ct.diem} — {ct.muc}.</Text>
              <Text style={styles.body}>Sao tốt trong ngày: {ct.saoTot.join(', ')}. Sao xấu trong ngày: {ct.saoXau.join(', ')}.</Text>
              <Text style={styles.body}>Giờ hoàng đạo (giờ tốt): {ct.gioTot.join(', ')}.</Text>
              <Text style={styles.body}>{ct.luan}</Text>
              <ListenButton ttsServer={ttsServer} label="Nghe đọc luận ngày này" text={`Ngày ${fmtDate(d)} là ngày ${ct.canChi}, trực ${ct.truc}. Điểm tổng hợp ${ct.diem}, ${ct.muc}. Sao tốt: ${ct.saoTot.join(', ')}. Sao xấu: ${ct.saoXau.join(', ')}. Giờ hoàng đạo: ${ct.gioTot.join(', ')}. ${ct.luan}`} />
            </View>
          );
        })()}
      </Section>
      {!bd ? <Section title="Chưa có ngày sinh"><Text style={styles.body}>Hãy nhập ngày sinh ở trên để xem bản đồ sao, vận hôm nay, vận hạn năm và thần số học.</Text></Section> : (
        <View>
          <Section title="1. Bản đồ sao cá nhân (vị trí các hành tinh lúc bạn sinh)">
            <VongHoangDao chart={chart} />
            <DongHanhTinh ten="Cung Mọc" cung={chart.asc.cung}
              dongChu={`Cung Mọc (điểm mọc lên ở chân trời lúc sinh, nói về vẻ ngoài và cách bạn bước vào cuộc sống): ${chart.asc.cung} — ${C.luanCung(chart.asc.cung)}.`} />
            {chart.rows.map(r => (
              <DongHanhTinh key={r.ten} ten={r.ten} cung={r.cung}
                dongChu={`${r.ten} ở cung ${r.cung} ${r.do}° (nhà ${r.nha}, kinh độ ${r.kinhDo}°) — ${C.luanCung(r.cung)}.`} />
            ))}
            <Text style={styles.note}>Vị trí hành tinh tính gần đúng theo công thức thiên văn cơ bản, chỉ để tham khảo.</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận bản đồ sao" text={`Cung Mọc: ${chart.asc.cung}. ${C.luanCung(chart.asc.cung)}. ${chart.rows.map(r => `${r.ten} ở cung ${r.cung}, nhà ${r.nha}. ${C.luanCung(r.cung)}.`).join(' ')}`} />
          </Section>
          <Section title="2. Vận mệnh hôm nay (theo hành tinh đang di chuyển hôm nay)">
            <Text style={styles.body}>Cung Mặt Trời lúc sinh: {van.cungMatTroi}.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 4 }}>
              {['Mặt Trời','Mặt Trăng','Sao Thủy','Sao Kim','Sao Hỏa','Sao Mộc','Sao Thổ'].map(t => (
                <View key={t} style={{ alignItems: 'center', marginRight: 8, marginBottom: 6 }}>
                  <Image source={ANH_HANH_TINH[t]} style={{ width: 46, height: 46, borderRadius: 23 }} resizeMode="cover" />
                  <Text style={{ fontSize: 10.5, fontWeight: 'bold', color: '#333' }}>{t}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.note}>Ảnh thật của 7 thiên thể đang di chuyển trên trời hôm nay, app xét góc của chúng với Mặt Trời lúc sinh để luận vận hôm nay.</Text>
            {Object.entries(van.diemChuDe).map(([k, v]) => (
              <Text key={k} style={styles.body}>{k}: {v > 0 ? 'thuận lợi' : v < 0 ? 'cần cẩn thận' : 'bình thường'} (điểm {v})</Text>
            ))}
            {van.chiTiet.map((t, i) => <Text key={i} style={styles.body}>• {t}</Text>)}
            <ListenButton ttsServer={ttsServer} label="Nghe đọc vận mệnh hôm nay" text={`Vận mệnh hôm nay. Cung Mặt Trời lúc sinh: ${van.cungMatTroi}. ${Object.entries(van.diemChuDe).map(([k, v]) => `${k}: ${v > 0 ? 'thuận lợi' : v < 0 ? 'cần cẩn thận' : 'bình thường'}.`).join(' ')} ${van.chiTiet.join(' ')}`} />
          </Section>
          <Section title="3. Vận hạn năm (tháng nào thuận, tháng nào nghịch)">
            <Text style={styles.label}>Năm muốn xem</Text>
            <TextInput style={styles.input} value={namHan} onChangeText={setNamHan} keyboardType="numeric" />
            {han.map(h => <Text key={h.thang} style={styles.body}>Tháng {h.thang}: {h.muc} (điểm {h.diem})</Text>)}
            <ListenButton ttsServer={ttsServer} label="Nghe đọc vận hạn năm" text={`Vận hạn năm ${namHan}. ${han.map(h => `Tháng ${h.thang}: ${h.muc}.`).join(' ')}`} />
          </Section>
          <Section title="4. Thần số học theo ngày">
            <Text style={styles.body}>Số chủ đạo (số đường đời, tính từ ngày sinh): {soCD} — {C.yNghiaSo(soCD)}.</Text>
            <Text style={styles.body}>Năm cá nhân: {soNgay.namCaNhan} — {C.yNghiaSo(soNgay.namCaNhan)}.</Text>
            <Text style={styles.body}>Tháng cá nhân: {soNgay.thangCaNhan} — {C.yNghiaSo(soNgay.thangCaNhan)}.</Text>
            <Text style={styles.body}>Ngày cá nhân hôm nay: {soNgay.ngayCaNhan} — {C.yNghiaSo(soNgay.ngayCaNhan)}.</Text>
            <Text style={styles.label}>Số theo tên (nhập họ tên đầy đủ)</Text>
            <TextInput style={styles.input} value={tenThanSo} onChangeText={setTenThanSo} placeholder="Nguyễn Văn A" />
            {tenThanSo.trim() ? <Text style={styles.body}>Số tên của “{tenThanSo}” là {C.soTen(tenThanSo)} — {C.yNghiaSo(C.soTen(tenThanSo))}.</Text> : null}
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận thần số học" text={`Số chủ đạo: ${soCD}. ${C.yNghiaSo(soCD)}. Năm cá nhân: ${soNgay.namCaNhan}. ${C.yNghiaSo(soNgay.namCaNhan)}. Tháng cá nhân: ${soNgay.thangCaNhan}. ${C.yNghiaSo(soNgay.thangCaNhan)}. Ngày cá nhân hôm nay: ${soNgay.ngayCaNhan}. ${C.yNghiaSo(soNgay.ngayCaNhan)}.${tenThanSo.trim() ? ` Số tên: ${C.soTen(tenThanSo)}. ${C.yNghiaSo(C.soTen(tenThanSo))}.` : ''}`} />
          </Section>
        </View>
      )}
    </ScrollView>
  );
}

function BatTuScreen({ birth, setBirth, ttsServer }) {
  const [gioiTinh, setGioiTinh] = useState('nam');
  const bd = birthDate(birth);
  const bt = bd ? C.batTu(bd, Number(birth.gio) || 12) : null;
  const dv = bt ? C.daiVan(bt, gioiTinh, bd) : null;
  const ln = bt ? C.luuNien(bt, new Date().getFullYear(), 10) : null;
  const dt = bt ? C.dungThan(bt) : null;
  return (
    <ScrollView style={styles.screen}>
      <Section title="Bát tự — Tứ trụ (4 cột năm, tháng, ngày, giờ sinh)">
        <BirthInputs birth={birth} setBirth={setBirth} />
        <Text style={styles.label}>Giới tính (để tính hướng đại vận)</Text>
        <Chips options={['nam', 'nu']} value={gioiTinh} onChange={setGioiTinh} />
        <Text style={styles.note}>Bát tự là 8 chữ gồm 4 cột (năm, tháng, ngày, giờ), mỗi cột có 1 Thiên Can (10 can: Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý) và 1 Địa Chi (12 chi: Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi). Nhật chủ là can của ngày sinh, đại diện cho chính bạn.</Text>
      </Section>
      {bt ? (
        <Section title="Kết quả tứ trụ">
          {bt.tru.map(t => (
            <Text key={t.ten} style={styles.body}>{t.ten}: {t.canTen} {t.chiTen} (can hành {t.hanhCan}, chi hành {t.hanhChi})</Text>
          ))}
          <Text style={styles.body}>Nhật chủ (hành của chính bạn): {bt.nhatChu}. Nạp âm năm sinh: {bt.napAmNam} (hành {bt.hanhNam}).</Text>
          <Text style={styles.h3}>Ngũ hành trong lá số (đếm 8 chữ)</Text>
          {Object.entries(bt.dem).map(([h, n]) => <Text key={h} style={styles.body}>{h}: {n} chữ</Text>)}
          <Text style={styles.body}>
            {(() => {
              const entries = Object.entries(bt.dem).sort((a, b) => b[1] - a[1]);
              const manh = entries[0], yeu = entries[entries.length - 1];
              return `Hành mạnh nhất là ${manh[0]} (${manh[1]} chữ), hành yếu nhất là ${yeu[0]} (${yeu[1]} chữ). Nhật chủ ${bt.nhatChu} ${bt.dem[bt.nhatChu] >= 3 ? 'khá vượng (nhiều chữ cùng hành nâng đỡ)' : bt.dem[bt.nhatChu] <= 1 ? 'khá yếu (ít chữ nâng đỡ), nên bổ sung hành sinh cho nhật chủ trong sinh hoạt hằng ngày' : 'ở mức trung bình'}. Đây là luận cơ bản tự soạn, muốn luận sâu cần xem thêm đại vận và thập thần.`;
            })()}
          </Text>
          <ListenButton
            ttsServer={ttsServer}
            label="Nghe đọc luận tứ trụ"
            text={`Kết quả tứ trụ. ${bt.tru.map(t => `${t.ten}: ${t.canTen} ${t.chiTen}, can hành ${t.hanhCan}, chi hành ${t.hanhChi}.`).join(' ')} Nhật chủ, hành của chính bạn: ${bt.nhatChu}. Nạp âm năm sinh: ${bt.napAmNam}, hành ${bt.hanhNam}. Ngũ hành trong lá số: ${Object.entries(bt.dem).map(([h, n]) => `${h} có ${n} chữ`).join(', ')}.`}
          />
        </Section>
      ) : <Section title="Chưa có ngày sinh"><Text style={styles.body}>Hãy nhập ngày sinh ở trên.</Text></Section>}
      {dt ? (
        <Section title="Dụng thần (hành nên bổ sung cho nhật chủ)">
          <Text style={styles.body}>Nhật chủ hành {bt.nhatChu} ở mức <Text style={styles.bold}>{dt.muc}</Text>. Hành dụng thần gợi ý: {dt.dungThan.join(', ')}.</Text>
          <Text style={styles.body}>{dt.luan}</Text>
          <ListenButton ttsServer={ttsServer} label="Nghe đọc luận dụng thần" text={`Dụng thần. Nhật chủ hành ${bt.nhatChu} ở mức ${dt.muc}. Hành dụng thần gợi ý: ${dt.dungThan.join(', ')}. ${dt.luan}`} />
        </Section>
      ) : null}
      {dv ? (
        <Section title="Đại vận 10 năm (vận lớn theo từng thập niên)">
          <Text style={styles.body}>Hướng đại vận: {dv.huong}. Tuổi khởi vận: khoảng {dv.tuoiKhoiVan} tuổi.</Text>
          <Text style={styles.note}>{dv.ghiChu}</Text>
          {dv.danhSach.map((d, i) => (
            <Text key={i} style={styles.body}>{d.tuoiTu}-{d.tuoiDen} tuổi: vận {d.ten} (can hành {d.hanhCan}, chi hành {d.hanhChi}) — so với nhật chủ: {d.quanHe}.</Text>
          ))}
          <ListenButton ttsServer={ttsServer} label="Nghe đọc đại vận cả đời" text={`Đại vận mười năm. Hướng đại vận: ${dv.huong}. Tuổi khởi vận khoảng ${dv.tuoiKhoiVan} tuổi. ${dv.danhSach.map(d => `Từ ${d.tuoiTu} đến ${d.tuoiDen} tuổi: vận ${d.ten}, can hành ${d.hanhCan}, chi hành ${d.hanhChi}, so với nhật chủ: ${d.quanHe}.`).join(' ')}`} />
        </Section>
      ) : null}
      {ln ? (
        <Section title="Lưu niên (vận từng năm sắp tới)">
          {ln.map(l => (
            <Text key={l.nam} style={styles.body}><Text style={styles.bold}>Năm {l.nam} ({l.canChi}) — {l.muc}:</Text> {l.luan} {l.quanHe}</Text>
          ))}
          <ListenButton ttsServer={ttsServer} label="Nghe đọc luận lưu niên" text={`Lưu niên, vận từng năm sắp tới. ${ln.map(l => `Năm ${l.nam}, ${l.canChi}, ${l.muc}: ${l.luan} ${l.quanHe}`).join(' ')}`} />
        </Section>
      ) : null}
    </ScrollView>
  );
}

function LichSuScreen({ history, setHistory, ttsServer, nhatKy, setNhatKy }) {
  const [sel, setSel] = useState(null);
  const [locLoai, setLocLoai] = useState('Tất cả');
  const [ghiChuTam, setGhiChuTam] = useState({});
  async function saveNhatKyList(next) {
    setNhatKy(next);
    try { await AsyncStorage.setItem(NHAT_KY_KEY, serializeNhatKy(next)); } catch (e) {}
  }
  async function saveNote(muc) {
    const next = capNhatGhiChu(nhatKy, muc.id, ghiChuTam[muc.id] !== undefined ? ghiChuTam[muc.id] : muc.ghiChuKetQua);
    await saveNhatKyList(next);
    Alert.alert('Đã lưu', 'Đã lưu ghi chú kết quả cho mục này.');
  }
  async function delNhatKy(muc) {
    await saveNhatKyList(xoaMucNhatKy(nhatKy, muc.id));
  }
  async function del(idx) {
    const next = history.filter((_, i) => i !== idx);
    setHistory(next);
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  }
  if (sel) {
    const hex = hexagramByNumber(sel.hexN);
    const bien = sel.bienN ? hexagramByNumber(sel.bienN) : null;
    return (
      <ScrollView style={styles.screen}>
        <TouchableOpacity style={styles.btn2} onPress={() => setSel(null)}><Text style={styles.btn2Text}>← Quay lại lịch sử</Text></TouchableOpacity>
        <Section title={`Quẻ đã gieo ${new Date(sel.time).toLocaleString('vi-VN')}`}>
          <Text style={styles.body}>Chủ đề: {sel.topic}{sel.question ? ` — Câu hỏi: “${sel.question}”` : ''}</Text>
          <HexagramView lines={sel.lines} dong={sel.dong} />
          <HexDetail hex={hex} ttsServer={ttsServer} />
          {bien ? <View><Text style={styles.h3}>Quẻ biến: {bien.name}</Text><HexDetail hex={bien} ttsServer={ttsServer} /></View> : null}
        </Section>
      </ScrollView>
    );
  }
  const nhatKyLoc = locNhatKy(nhatKy || [], locLoai);
  return (
    <ScrollView style={styles.screen}>
      <Section title={`Nhật ký vận mệnh (${(nhatKy || []).length})`}>
        <Text style={styles.note}>Mọi lần gieo quẻ và bói bài đều lưu được vào đây. Sau này khi việc đã xảy ra, hãy ghi lại kết quả thực tế để đối chiếu với lời luận.</Text>
        <Chips options={['Tất cả', 'Gieo quẻ', 'Bói Tarot', 'Bói Bài Tây', 'Bói Lenormand', 'Xem chỉ tay', 'Xem tướng']} value={locLoai} onChange={setLocLoai} />
        {nhatKyLoc.length === 0 ? <Text style={styles.body}>Chưa có mục nào. Hãy gieo quẻ ở tab Lập quẻ hoặc rút bài ở tab Bói bài rồi bấm Lưu vào Nhật ký.</Text> : null}
        {nhatKyLoc.map(m => (
          <View key={m.id} style={styles.row}>
            <Text style={styles.rowTitle}>{new Date(m.time).toLocaleString('vi-VN')} — {m.loai}: {m.tieuDe}</Text>
            <Text style={styles.body}>{m.chiTiet}</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc mục nhật ký này" text={`${m.loai}. ${m.tieuDe}. ${m.chiTiet}`} />
            <Text style={styles.label}>Kết quả sau này (ghi lại khi việc đã xảy ra để đối chiếu)</Text>
            <TextInput
              style={styles.input}
              value={ghiChuTam[m.id] !== undefined ? ghiChuTam[m.id] : m.ghiChuKetQua}
              onChangeText={v => setGhiChuTam({ ...ghiChuTam, [m.id]: v })}
              placeholder="Ví dụ: Việc đúng như quẻ nói, đã đổi việc tháng 3..."
              multiline
            />
            <TouchableOpacity style={styles.btn2} onPress={() => saveNote(m)}><Text style={styles.btn2Text}>Lưu ghi chú kết quả</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => delNhatKy(m)}><Text style={{ color: '#c0392b', marginTop: 6 }}>Xóa mục này</Text></TouchableOpacity>
          </View>
        ))}
      </Section>
      <Section title={`Lịch sử quẻ đã gieo (${history.length})`}>
        {history.length === 0 ? <Text style={styles.body}>Chưa có quẻ nào được lưu. Hãy gieo quẻ ở tab Lập quẻ rồi bấm Lưu.</Text> : null}
        {history.map((h, i) => {
          const hex = hexagramByNumber(h.hexN);
          return (
            <View key={i} style={styles.row}>
              <TouchableOpacity onPress={() => setSel(h)}>
                <Text style={styles.rowTitle}>{new Date(h.time).toLocaleString('vi-VN')} — Quẻ {hex ? hex.name : h.hexN}{h.bienN ? ' → ' + (hexagramByNumber(h.bienN) || {}).name : ''}</Text>
                <Text style={styles.body}>{h.topic}{h.question ? `: ${h.question}` : ''}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => del(i)}><Text style={{ color: '#c0392b' }}>Xóa</Text></TouchableOpacity>
            </View>
          );
        })}
      </Section>
    </ScrollView>
  );
}

function PracticeGieoXu({ ttsServer }) {
  const [vals, setVals] = useState(null);
  const [res, setRes] = useState(null);
  function gieo() {
    const g = C.gieoBaXuChiTiet();
    setVals(g.values);
    setRes({ ...C.linesToHex(g.values), coins: g.coins, time: Date.now() });
  }
  return (
    <View>
      <Text style={styles.note}>Thực hành: app gieo 3 đồng xu 6 lần như bạn gieo tay. Điểm từng lần: ngửa = 3, sấp = 2. Tổng 6 hoặc 9 là hào động.</Text>
      <TouchableOpacity style={styles.btn} onPress={gieo}><Text style={styles.btnText}>Gieo thử 6 lần</Text></TouchableOpacity>
      {vals ? <Text style={styles.body}>Điểm 6 lần gieo (từ hào 1 dưới cùng lên hào 6): {vals.join(', ')}.</Text> : null}
      {res ? (
        <View>
          <SanKhauAnToan><SanKhauQue key={res.time} hex={res.hex} bien={res.bien} lines={res.lines} dong={res.dong} coins={res.coins} /></SanKhauAnToan>
          <Text style={styles.body}>Quẻ chính: <Text style={styles.bold}>{res.hex.name}</Text> — {res.hex.yNghia}.</Text>
          {res.bien ? <Text style={styles.body}>Hào động: {res.dong.join(', ')} → quẻ biến: <Text style={styles.bold}>{res.bien.name}</Text> — {res.bien.yNghia}.</Text> : <Text style={styles.body}>Không có hào động: quẻ tĩnh, đọc quẻ chính là đủ.</Text>}
          <ListenButton audioIds={[hexAudioId(res.hex.n), ...(res.dong || []).map(pos => `luan-hao-dong-${pos}`), ...(res.bien ? [hexAudioId(res.bien.n)] : ['luan-hao-tinh'])]} label="Nghe đọc luận giải quẻ thực hành (giọng Đạt Phi, sẵn trong app)" />
        </View>
      ) : null}
    </View>
  );
}

function PracticeDocQue({ ttsServer }) {
  const [res, setRes] = useState(null);
  function gieo() {
    const g = C.gieoBaXuChiTiet();
    const r = C.linesToHex(g.values);
    const sd = C.suyDien({ hex: r.hex, dong: r.dong, bien: r.bien, topic: 'Tổng quan', question: '', ngaySinh: null });
    setRes({ ...r, coins: g.coins, time: Date.now(), sd });
  }
  return (
    <View>
      <Text style={styles.note}>Thực hành đọc quẻ: gieo một quẻ rồi đọc theo đúng trình tự bài học — quẻ chính → hào động → quẻ biến → kết luận (phần suy diễn của app).</Text>
      <TouchableOpacity style={styles.btn} onPress={gieo}><Text style={styles.btnText}>Gieo quẻ và đọc từng bước</Text></TouchableOpacity>
      {res ? (
        <View>
          <SanKhauAnToan><SanKhauQue key={res.time} hex={res.hex} bien={res.bien} lines={res.lines} dong={res.dong} coins={res.coins} /></SanKhauAnToan>
          <Text style={styles.body}>Quẻ chính: <Text style={styles.bold}>{res.hex.name}</Text>{res.bien ? ` → biến thành ${res.bien.name}` : ' (không hào động)'}.</Text>
          {res.sd.buoc.map((b, i) => (
            <View key={i} style={{ marginVertical: 4 }}>
              <Text style={styles.bold}>{b.tieuDe}</Text>
              <Text style={styles.body}>{b.noiDung}</Text>
            </View>
          ))}
          <ListenButton
            audioIds={[hexAudioId(res.hex.n), ...(res.bien ? [hexAudioId(res.bien.n)] : [])]}
            label={res.bien ? 'Nghe đọc quẻ chính và quẻ biến (sẵn trong app)' : 'Nghe đọc quẻ (sẵn trong app)'}
          />
          <ListenButton
            audioIds={res.sd.audioIds}
            label="Nghe luận tổng hợp giải quẻ (giọng Đạt Phi, sẵn trong app)"
          />
        </View>
      ) : null}
    </View>
  );
}

function PracticeMaiHoaSo({ ttsServer }) {
  const [soA, setSoA] = useState('');
  const [soB, setSoB] = useState('');
  const [res, setRes] = useState(null);
  function tinh() {
    const a = parseInt(soA, 10), b = parseInt(soB, 10);
    if (!a || !b) { Alert.alert('Thiếu số', 'Hãy nhập 2 số để lập quẻ Mai Hoa.'); return; }
    setRes(C.maiHoaTheoSo(a, b));
  }
  return (
    <View>
      <Text style={styles.note}>Thực hành: nhập 2 số bạn chợt nghĩ đến. Số thứ nhất chia 8 lấy quẻ trên, số thứ hai chia 8 lấy quẻ dưới, tổng hai số chia 6 lấy hào động.</Text>
      <Text style={styles.label}>Số thứ nhất</Text>
      <TextInput style={styles.input} value={soA} onChangeText={setSoA} keyboardType="numeric" placeholder="Ví dụ 7" />
      <Text style={styles.label}>Số thứ hai</Text>
      <TextInput style={styles.input} value={soB} onChangeText={setSoB} keyboardType="numeric" placeholder="Ví dụ 12" />
      <TouchableOpacity style={styles.btn} onPress={tinh}><Text style={styles.btnText}>Lập quẻ Mai Hoa</Text></TouchableOpacity>
      {res ? (
        <View>
          <Text style={styles.body}>{res.cach}</Text>
          <Text style={styles.body}>Quẻ chính: <Text style={styles.bold}>{res.hex.name}</Text> — {res.hex.yNghia}.</Text>
          <HexagramView lines={res.lines} dong={res.dong} size={0.85} />
          {res.bien ? <Text style={styles.body}>Hào {res.dong.join(', ')} động → quẻ biến: <Text style={styles.bold}>{res.bien.name}</Text> — {res.bien.yNghia}.</Text> : null}
          <ListenButton audioIds={[hexAudioId(res.hex.n), ...(res.dong || []).map(pos => `luan-hao-dong-${pos}`), ...(res.bien ? [hexAudioId(res.bien.n)] : ['luan-hao-tinh'])]} label="Nghe đọc luận giải quẻ Mai Hoa (giọng Đạt Phi, sẵn trong app)" />
        </View>
      ) : null}
    </View>
  );
}

function QuizBlock({ lesson, saved, onSave }) {
  const [answers, setAnswers] = useState(saved || {});
  function pick(qi, oi) {
    const next = { ...answers, [qi]: oi };
    setAnswers(next);
    onSave(next);
  }
  const done = Object.keys(answers).length;
  const correct = lesson.tracNghiem.filter((q, i) => answers[i] === q.dung).length;
  return (
    <View>
      <Text style={styles.h3}>Trắc nghiệm ôn bài ({done}/{lesson.tracNghiem.length} câu — đúng {correct})</Text>
      {lesson.tracNghiem.map((q, qi) => (
        <View key={qi} style={{ marginVertical: 6 }}>
          <Text style={styles.bold}>Câu {qi + 1}. {q.cauHoi}</Text>
          {q.luaChon.map((opt, oi) => {
            const picked = answers[qi] === oi;
            const isRight = oi === q.dung;
            const show = answers[qi] !== undefined;
            return (
              <TouchableOpacity
                key={oi}
                style={[styles.quizOpt, show && isRight && styles.quizRight, show && picked && !isRight && styles.quizWrong]}
                onPress={() => pick(qi, oi)}
              >
                <Text style={styles.body}>{String.fromCharCode(65 + oi)}. {opt}{show && isRight ? ' ✓' : ''}{show && picked && !isRight ? ' ✗' : ''}</Text>
              </TouchableOpacity>
            );
          })}
          {answers[qi] !== undefined ? <Text style={styles.note}>{q.giaiThich}</Text> : null}
        </View>
      ))}
    </View>
  );
}

function HocScreen({ lessonProgress, setLessonProgress, ttsServer }) {
  const [sel, setSel] = useState(null);
  const [tungY, setTungY] = useState(true); // dạy dễ hiểu: mặc định chia từng ý nhỏ
  async function saveProgress(next) {
    setLessonProgress(next);
    try { await AsyncStorage.setItem(LESSONS_KEY, JSON.stringify(next)); } catch (e) {}
  }
  function saveQuiz(lessonId, answers) {
    const cur = lessonProgress[lessonId] || {};
    saveProgress({ ...lessonProgress, [lessonId]: { ...cur, quiz: answers } });
  }
  function toggleDone(lessonId) {
    const cur = lessonProgress[lessonId] || {};
    saveProgress({ ...lessonProgress, [lessonId]: { ...cur, done: !cur.done } });
  }
  const doneCount = LESSONS.filter(l => (lessonProgress[l.id] || {}).done).length;
  if (sel) {
    const lessonIdx = LESSONS.findIndex(l => l.id === sel);
    const lesson = LESSONS[lessonIdx];
    const prog = lessonProgress[lesson.id] || {};
    return (
      <ScrollView style={styles.screen}>
        <TouchableOpacity style={styles.btn2} onPress={() => setSel(null)}><Text style={styles.btn2Text}>← Quay lại danh sách bài học</Text></TouchableOpacity>
        <Section title={lesson.tieuDe}>
          <ListenButton
            audioIds={[lessonAudioId(lessonIdx)]}
            label="Nghe bài học (sẵn trong app)"
          />
          <Text style={styles.body}>{lesson.gioiThieu}</Text>
          {DAY_DE_HIEU[lesson.id] ? (
            <View style={{ backgroundColor: '#fdf6e3', borderRadius: 8, padding: 10, marginVertical: 6 }}>
              <Text style={styles.bold}>Hiểu trong 1 câu</Text>
              <Text style={styles.body}>{DAY_DE_HIEU[lesson.id].motCau}</Text>
              <Text style={styles.bold}>Ví dụ đời thường</Text>
              <Text style={styles.body}>{DAY_DE_HIEU[lesson.id].viDu}</Text>
              <Text style={styles.bold}>Mẹo nhớ nhanh</Text>
              <Text style={styles.body}>{DAY_DE_HIEU[lesson.id].nho}</Text>
              <Text style={styles.bold}>Từ khó nói dễ</Text>
              {DAY_DE_HIEU[lesson.id].tuKho.map(([t, g], i) => (
                <Text key={i} style={styles.body}>• {t}: {g}.</Text>
              ))}
            </View>
          ) : null}
          <HinhTrucQuan lessonId={lesson.id} />
          <TouchableOpacity style={styles.btn2} onPress={() => setTungY(!tungY)}>
            <Text style={styles.btn2Text}>{tungY ? 'Đang đọc từng ý nhỏ — bấm để đọc đoạn dài' : 'Đang đọc đoạn dài — bấm để chia từng ý nhỏ'}</Text>
          </TouchableOpacity>
          {lesson.muc.map((m, i) => (
            <View key={i} style={{ marginVertical: 4 }}>
              <Text style={styles.bold}>{i + 1}. {m.tieuDe}</Text>
              {tungY
                ? m.noiDung.split(/(?<=\.)\s+/).filter(Boolean).map((cau, j) => (
                    <Text key={j} style={styles.body}>• {cau}</Text>
                  ))
                : <Text style={styles.body}>{m.noiDung}</Text>}
            </View>
          ))}
          {lesson.thucHanh === 'gieo-xu' ? <PracticeGieoXu ttsServer={ttsServer} /> : null}
          {lesson.thucHanh === 'doc-que' ? <PracticeDocQue ttsServer={ttsServer} /> : null}
          {lesson.thucHanh === 'mai-hoa-so' ? <PracticeMaiHoaSo ttsServer={ttsServer} /> : null}
          <QuizBlock lesson={lesson} saved={prog.quiz} onSave={a => saveQuiz(lesson.id, a)} />
          <TouchableOpacity style={styles.btn} onPress={() => toggleDone(lesson.id)}>
            <Text style={styles.btnText}>{prog.done ? 'Đã học xong bài này (bấm để bỏ đánh dấu)' : 'Đánh dấu đã học xong bài này'}</Text>
          </TouchableOpacity>
        </Section>
      </ScrollView>
    );
  }
  return (
    <ScrollView style={styles.screen}>
      <Section title={`Học Kinh Dịch từ cơ bản (đã học ${doneCount}/${LESSONS.length} bài)`}>
        <Text style={styles.note}>Lộ trình 9 bài: âm dương → bát quái → ngũ hành → hào và quẻ → gieo 3 đồng xu → cách đọc quẻ → Mai Hoa → lục hào nạp giáp → bát tự. Học theo thứ tự, làm trắc nghiệm và thực hành ở cuối mỗi bài. Lời giảng do app tự soạn dễ hiểu, tham khảo sách nhập môn/đại cương/diễn giảng trong thư mục TÀI LIỆU TAROT.</Text>
        {LESSONS.map(l => {
          const prog = lessonProgress[l.id] || {};
          const quizDone = prog.quiz ? Object.keys(prog.quiz).length : 0;
          return (
            <TouchableOpacity key={l.id} style={styles.row} onPress={() => setSel(l.id)}>
              <Text style={styles.rowTitle}>{prog.done ? '✓ ' : ''}{l.tieuDe}</Text>
              <Text style={styles.body}>{l.gioiThieu}</Text>
              <Text style={styles.note}>{l.muc.length} mục • {l.tracNghiem.length} câu trắc nghiệm (đã làm {quizDone}){l.thucHanh ? ' • có thực hành' : ''}</Text>
            </TouchableOpacity>
          );
        })}
      </Section>
    </ScrollView>
  );
}

function ThemScreen({ birth, updateInfo, checkingUpdate, onCheckUpdate, onOpenUpdate, onTaiVaCai, downloadState, ttsServer, onSaveTtsServer }) {
  const [ttsInput, setTtsInput] = useState(ttsServer || '');
  const [mucDich, setMucDich] = useState('Khai trương');
  const [namA, setNamA] = useState(''); const [namB, setNamB] = useState('');
  const [ten, setTen] = useState(''); const [net, setNet] = useState('');
  const [namPhongThuy, setNamPhongThuy] = useState(''); const [gioiTinh, setGioiTinh] = useState('nam');
  const [nguoi1, setNguoi1] = useState({ ngay: '', gio: '12', noi: 'Hà Nội' });
  const [nguoi2, setNguoi2] = useState({ ngay: '', gio: '12', noi: 'Hà Nội' });
  const [be, setBe] = useState({ ngay: '', gio: '12', noi: 'Hà Nội' });
  const qn = C.queNgay(new Date());
  const trach = useMemo(() => C.trachCat(mucDich, new Date(), 30).slice(0, 10), [mucDich]);
  const hop = (parseInt(namA, 10) && parseInt(namB, 10)) ? C.hopTuoi(parseInt(namA, 10), parseInt(namB, 10)) : null;
  const phanTich = ten.trim() ? C.phanTichTen(ten, net.trim() ? net.split(/[,\s]+/).filter(Boolean).map(Number) : null) : null;
  const bd = birthDate(birth);
  const hanhCanBo = bd ? C.batTu(bd, Number(birth.gio) || 12).nhatChu : null;
  const goiY = hanhCanBo ? C.goiYChu(hanhCanBo) : null;
  const mq = parseInt(namPhongThuy, 10) ? C.menhQuai(parseInt(namPhongThuy, 10), gioiTinh) : null;
  const ptNha = mq ? C.phongThuyNha(mq, new Date().getFullYear()) : null;
  const bd1 = birthDate(nguoi1), bd2 = birthDate(nguoi2);
  const hopBT = (bd1 && bd2) ? C.hopBatTu(C.batTu(bd1, Number(nguoi1.gio) || 12), C.batTu(bd2, Number(nguoi2.gio) || 12)) : null;
  const bdBe = birthDate(be);
  const tenBe = bdBe ? C.datTenBe(C.batTu(bdBe, Number(be.gio) || 12)) : null;
  return (
    <ScrollView style={styles.screen}>
      <Section title={`Quẻ ngày hôm nay (${fmtDate(new Date())}, ngày ${qn.canChi}, trực ${qn.truc})`}>
        <Text style={styles.body}>Trực là 12 trạng thái của ngày trong lịch cổ (Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế) cho biết ngày hợp làm việc gì.</Text>
        <HexagramView lines={qn.hex.lines} size={0.85} />
        <Text style={styles.body}>Quẻ chủ đạo hôm nay: {qn.hex.name} — {qn.hex.yNghia}. Nên làm: {qn.hex.nenLam}. Nên tránh: {qn.hex.nenTranh}.</Text>
        <ListenButton audioIds={[hexAudioId(qn.hex.n), topicAudioId(qn.hex.n, 'Tổng quan')]} label="Nghe đọc luận quẻ ngày hôm nay (giọng Đạt Phi, sẵn trong app)" />
      </Section>
      <Section title="Chọn ngày tốt (trạch cát — chọn ngày lành cho việc quan trọng)">
        <Chips options={['Khai trương', 'Cưới hỏi', 'Động thổ', 'Xuất hành', 'Ký hợp đồng', 'Nhập trạch (về nhà mới)']} value={mucDich} onChange={setMucDich} />
        <Text style={styles.note}>10 ngày tốt nhất trong 30 ngày tới cho việc “{mucDich}” (xếp theo điểm trực ngày + quẻ ngày):</Text>
        {trach.map((t, i) => (
          <Text key={i} style={styles.body}>{fmtDate(t.ngay)} ({t.canChi}, trực {t.truc}) — quẻ {t.que.name}, điểm {t.diem}. Giờ tốt: {t.gioTot}.</Text>
        ))}
        <ListenButton ttsServer={ttsServer} label="Nghe đọc các ngày tốt" text={`Mười ngày tốt nhất trong ba mươi ngày tới cho việc ${mucDich}. ${trach.map(t => `Ngày ${fmtDate(t.ngay)}, ${t.canChi}, trực ${t.truc}, quẻ ${t.que.name}, điểm ${t.diem}. Giờ tốt: ${t.gioTot}.`).join(' ')}`} />
      </Section>
      <Section title="Xem tuổi hợp (vợ chồng, đối tác làm ăn)">
        <Text style={styles.label}>Năm sinh người thứ nhất</Text>
        <TextInput style={styles.input} value={namA} onChangeText={setNamA} keyboardType="numeric" placeholder="1990" />
        <Text style={styles.label}>Năm sinh người thứ hai</Text>
        <TextInput style={styles.input} value={namB} onChangeText={setNamB} keyboardType="numeric" placeholder="1992" />
        {hop ? (
          <View>
            <Text style={styles.body}>Người 1: {hop.a.ten}, nạp âm {hop.a.napAm} (hành {hop.a.hanh}). Người 2: {hop.b.ten}, nạp âm {hop.b.napAm} (hành {hop.b.hanh}).</Text>
            {hop.ghi.map((g, i) => <Text key={i} style={styles.body}>• {g}</Text>)}
            <Text style={styles.body}><Text style={styles.bold}>Kết luận:</Text> {hop.ket}.</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận tuổi hợp" text={`Người thứ nhất: ${hop.a.ten}, nạp âm ${hop.a.napAm}, hành ${hop.a.hanh}. Người thứ hai: ${hop.b.ten}, nạp âm ${hop.b.napAm}, hành ${hop.b.hanh}. ${hop.ghi.join(' ')} Kết luận: ${hop.ket}.`} />
          </View>
        ) : null}
      </Section>
      <Section title="Xem tuổi vợ chồng / đối tác nâng cao (so bát tự hai người)">
        <Text style={styles.note}>Nhập ngày giờ sinh của hai người, app so bát tự: ngũ hành hai bên sinh hay khắc, chi hợp hay xung, quan hệ hai nhật chủ, rồi kết luận dễ hiểu.</Text>
        <Text style={styles.h3}>Người thứ nhất</Text>
        <BirthInputs birth={nguoi1} setBirth={setNguoi1} />
        <Text style={styles.h3}>Người thứ hai</Text>
        <BirthInputs birth={nguoi2} setBirth={setNguoi2} />
        {hopBT ? (
          <View>
            {hopBT.ghi.map((g, i) => <Text key={i} style={styles.body}>• {g}</Text>)}
            <Text style={styles.body}><Text style={styles.bold}>Kết luận (điểm {hopBT.diem}):</Text> {hopBT.ket}</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận so bát tự hai người" text={`${hopBT.ghi.join(' ')} Kết luận, điểm ${hopBT.diem}: ${hopBT.ket}`} />
          </View>
        ) : <Text style={styles.note}>Nhập đủ ngày sinh của cả hai người để xem kết quả.</Text>}
      </Section>
      <Section title="Đặt tên con theo bát tự (chữ bù hành còn thiếu)">
        <Text style={styles.note}>Nhập ngày giờ sinh của bé, app tìm hành còn thiếu hoặc yếu trong tứ trụ rồi gợi ý chữ tên bù hành kèm nghĩa ngắn.</Text>
        <BirthInputs birth={be} setBirth={setBe} />
        {tenBe ? (
          <View>
            <Text style={styles.body}>{tenBe.luan}</Text>
            <ListenButton ttsServer={ttsServer} label="Nghe đọc luận đặt tên con" text={`${tenBe.luan} ${tenBe.goiY.map(g => `Chữ hành ${g.hanh} bù trực tiếp: ${g.chuCungHanh.map(c => `${c.chu}, ${c.nghia}`).join('; ')}. Chữ hành ${g.hanhSinh} sinh cho hành ${g.hanh}: ${g.chuSinh.map(c => `${c.chu}, ${c.nghia}`).join('; ')}.`).join(' ')}`} />
            {tenBe.goiY.map(g => (
              <View key={g.hanh}>
                <Text style={styles.h3}>Chữ hành {g.hanh} (bù trực tiếp)</Text>
                {g.chuCungHanh.map(c => <Text key={c.chu} style={styles.body}>{c.chu} — {c.nghia}</Text>)}
                <Text style={styles.h3}>Chữ hành {g.hanhSinh} (sinh cho hành {g.hanh})</Text>
                {g.chuSinh.map(c => <Text key={c.chu} style={styles.body}>{c.chu} — {c.nghia}</Text>)}
              </View>
            ))}
          </View>
        ) : null}
      </Section>
      <Section title="Đặt tên theo ngũ hành">
        <Text style={styles.label}>Tên muốn phân tích (ví dụ: Nguyễn Văn An)</Text>
        <TextInput style={styles.input} value={ten} onChangeText={setTen} placeholder="Nguyễn Văn An" />
        <Text style={styles.label}>Số nét từng chữ, cách nhau bằng dấu phẩy (không bắt buộc, để trống app tự ước lượng)</Text>
        <TextInput style={styles.input} value={net} onChangeText={setNet} placeholder="11, 4, 6" />
        {phanTich ? (
          <View>
            {phanTich.chiTiet.map((c, i) => <Text key={i} style={styles.body}>Chữ “{c.chu}”: {c.net} nét → hành {c.hanh}</Text>)}
            <Text style={styles.body}>Tổng số nét {phanTich.tongNet} → hành {phanTich.hanhTong}.</Text>
          </View>
        ) : null}
        {goiY ? (
          <Text style={styles.body}>Theo bát tự của bạn (nhật chủ hành {goiY.hanh}), chữ hợp mệnh gồm chữ hành {goiY.hanh} ({goiY.chuCungHanh.join(', ')}) và chữ hành {goiY.hanhSinh} sinh cho {goiY.hanh} ({goiY.chuSinh.join(', ')}).</Text>
        ) : <Text style={styles.note}>Nhập ngày sinh ở tab Xem sao để app gợi ý chữ hợp mệnh theo bát tự của bạn.</Text>}
        {(phanTich || goiY) ? (
          <ListenButton ttsServer={ttsServer} label="Nghe đọc luận đặt tên theo ngũ hành" text={`${phanTich ? `Tên ${ten}: ${phanTich.chiTiet.map(c => `chữ ${c.chu} có ${c.net} nét, hành ${c.hanh}`).join('; ')}. Tổng số nét ${phanTich.tongNet}, hành ${phanTich.hanhTong}.` : ''} ${goiY ? `Theo bát tự của bạn, nhật chủ hành ${goiY.hanh}, chữ hợp mệnh gồm chữ hành ${goiY.hanh}: ${goiY.chuCungHanh.join(', ')}; và chữ hành ${goiY.hanhSinh} sinh cho ${goiY.hanh}: ${goiY.chuSinh.join(', ')}.` : ''}`} />
        ) : null}
      </Section>
      <Section title="Phong thủy hướng nhà/cửa theo tuổi">
        <Text style={styles.label}>Năm sinh</Text>
        <TextInput style={styles.input} value={namPhongThuy} onChangeText={setNamPhongThuy} keyboardType="numeric" placeholder="1990" />
        <Chips options={['nam', 'nu']} value={gioiTinh} onChange={setGioiTinh} />
        {mq ? (
          <View>
            <Text style={styles.body}>Mệnh quái (cung phi — nhóm hướng hợp với tuổi) của bạn: {mq.quai} (hành {mq.hanh}, thuộc {mq.nhom}).</Text>
            <Text style={styles.body}>Hướng Sinh Khí (tốt nhất, hợp làm cửa chính/hướng nhà): {mq.sinhKhi}.</Text>
            <Text style={styles.body}>Hướng Thiên Y (hợp phòng ngủ, sức khỏe): {mq.thienY}.</Text>
            <Text style={styles.body}>Hướng Diên Niên (hợp quan hệ, hôn nhân): {mq.dienNien}.</Text>
            <Text style={styles.body}>Hướng Phục Vị (hợp bàn thờ, bàn học): {mq.phucVi}.</Text>
          </View>
        ) : null}
        {ptNha ? (
          <View>
            <Text style={styles.h3}>Phong thủy nhà ở chi tiết</Text>
            <Text style={styles.body}><Text style={styles.bold}>Cửa chính:</Text> {ptNha.cuaChinh.luan}</Text>
            <Text style={styles.body}><Text style={styles.bold}>Bếp:</Text> {ptNha.bep.luan}</Text>
            <Text style={styles.body}><Text style={styles.bold}>Giường ngủ:</Text> {ptNha.giuongNgu.luan}</Text>
            <Text style={styles.body}><Text style={styles.bold}>Bàn thờ:</Text> {ptNha.banTho.luan}</Text>
            <Text style={styles.body}><Text style={styles.bold}>Bàn làm việc:</Text> {ptNha.banLamViec.luan}</Text>
            <Text style={styles.body}><Text style={styles.bold}>Theo năm nay:</Text> {ptNha.nam.luan}</Text>
          </View>
        ) : null}
        {mq ? (
          <ListenButton ttsServer={ttsServer} label="Nghe đọc luận phong thủy theo tuổi" text={`Mệnh quái của bạn: ${mq.quai}, hành ${mq.hanh}, thuộc ${mq.nhom}. Hướng Sinh Khí, tốt nhất, hợp làm cửa chính: ${mq.sinhKhi}. Hướng Thiên Y, hợp phòng ngủ và sức khỏe: ${mq.thienY}. Hướng Diên Niên, hợp quan hệ và hôn nhân: ${mq.dienNien}. Hướng Phục Vị, hợp bàn thờ và bàn học: ${mq.phucVi}.${ptNha ? ` Cửa chính: ${ptNha.cuaChinh.luan} Bếp: ${ptNha.bep.luan} Giường ngủ: ${ptNha.giuongNgu.luan} Bàn thờ: ${ptNha.banTho.luan} Bàn làm việc: ${ptNha.banLamViec.luan} Theo năm nay: ${ptNha.nam.luan}` : ''}`} />
        ) : null}
      </Section>
      <Section title="Giọng đọc Đạt Phi">
        <Text style={styles.body}>Mọi phần luận giải trong app đều có nút nghe đọc: suy diễn quẻ, bói bài, xem sao, bát tự, tử vi, xem tướng, chỉ tay, tổng hợp 1 người, quẻ ngày, chọn ngày tốt, tuổi hợp, đặt tên và phong thủy. Lời luận cố định (64 quẻ, 8 chủ đề, 9 bài học, lá bài, đặc điểm tướng/chỉ tay) dùng audio giọng Đạt Phi sinh sẵn đóng gói trong app, nghe offline. Riêng luận tổng hợp giải quẻ đọc bằng giọng Đạt Phi sinh sẵn đóng gói trong app: app ghép nối tiếp các đoạn Đạt Phi theo đúng quẻ chính, chủ đề, ngũ hành hai quái, hào động, quẻ biến, vận sao và kết luận của lần gieo đó, nghe offline, không dùng giọng máy của điện thoại. Các luận giải động khác theo từng người được đọc ngay bằng giọng tiếng Việt trên điện thoại, không cần mạng; nếu máy chưa có giọng tiếng Việt, hãy bật trong cài đặt điện thoại (iOS: Cài đặt → Trợ năng → Nội dung đọc → Giọng nói → Tiếng Việt; Android: Cài đặt → Văn bản thành giọng nói). Địa chỉ backend TTS bên dưới chỉ là dự phòng tùy chọn.</Text>
        <ListenButton ttsServer={ttsServer} label="Nghe thử giọng đọc luận giải trên máy" text="Xin chào. Đây là giọng đọc phần luận giải của Kinh Dịch Xem Mệnh. Mọi phần luận giải trong app đều nghe đọc được ngay trên điện thoại, không cần mạng." />
        <ListenButton audioIds={[hexAudioId(1)]} label="Nghe thử (sẵn trong app)" />
        <Text style={styles.label}>Địa chỉ máy chủ giọng đọc dự phòng (không bắt buộc, ví dụ http://192.168.1.10:8765)</Text>
        <TextInput style={styles.input} value={ttsInput} onChangeText={setTtsInput} placeholder="http://192.168.1.10:8765" autoCapitalize="none" autoCorrect={false} />
        <TouchableOpacity style={styles.btn} onPress={() => onSaveTtsServer(normalizeServerUrl(ttsInput))}>
          <Text style={styles.btnText}>Lưu địa chỉ máy chủ dự phòng</Text>
        </TouchableOpacity>
        {ttsServer ? (
          <ListenButton ttsServer={ttsServer} label="Nghe thử qua máy chủ dự phòng" text="Xin chào, đây là giọng Đạt Phi. Kinh Dịch giúp bạn hiểu việc đang thay đổi thế nào, để ứng xử cho hợp thời." />
        ) : <Text style={styles.note}>Chưa lưu địa chỉ máy chủ dự phòng nào — không sao, giọng trong app vẫn nghe offline bình thường.</Text>}
      </Section>
      <Section title="Cập nhật app">
        <Text style={styles.body}>Phiên bản đang dùng: {APP_VERSION}. App tự kiểm tra bản mới mỗi lần mở và hiện thông báo khi có bản mới; bạn cũng có thể kiểm tra thủ công tại đây.</Text>
        {updateInfo && updateInfo.status === 'update' ? (
          <View>
            <Text style={styles.body}>Có bản mới: <Text style={styles.bold}>{updateInfo.remote}</Text>{updateInfo.notes ? ` — ${updateInfo.notes}` : ''}</Text>
            {Platform.OS === 'ios' ? (
              <View>
                <TouchableOpacity style={styles.btn} onPress={onOpenUpdate}><Text style={styles.btnText}>Tải bản mới {updateInfo.remote}</Text></TouchableOpacity>
                <Text style={styles.note}>Bản iOS chưa ký nên app không tự cài được: tải tệp IPA về rồi cài bằng ESign/AltStore như các bản trước.</Text>
              </View>
            ) : (
              <View>
                <TouchableOpacity style={styles.btn} onPress={() => onTaiVaCai && onTaiVaCai()} disabled={downloadState && downloadState.trangThai === 'dang-tai'}>
                  <Text style={styles.btnText}>{downloadState && downloadState.trangThai === 'dang-tai' ? `Đang tải… ${downloadState.phanTram}%` : `Tải và cài bản mới ${updateInfo.remote}`}</Text>
                </TouchableOpacity>
                <Text style={styles.note}>App tải tệp cài đặt ngay trong app rồi mở trình cài đặt của máy; nếu máy hỏi, hãy cho phép app cài đặt ứng dụng. Nếu tải trong app không được, dùng nút dưới đây để tải bằng trình duyệt.</Text>
                <TouchableOpacity style={styles.btn2} onPress={onOpenUpdate}><Text style={styles.btn2Text}>Tải bằng trình duyệt</Text></TouchableOpacity>
              </View>
            )}
          </View>
        ) : null}
        {updateInfo && updateInfo.status === 'latest' ? <Text style={styles.body}>Bạn đang dùng bản mới nhất.</Text> : null}
        {updateInfo && updateInfo.status === 'error' ? <Text style={styles.body}>{updateInfo.message}</Text> : null}
        <TouchableOpacity style={styles.btn2} onPress={onCheckUpdate} disabled={checkingUpdate}>
          <Text style={styles.btn2Text}>{checkingUpdate ? 'Đang kiểm tra...' : 'Kiểm tra bản mới'}</Text>
        </TouchableOpacity>
      </Section>
      <Section title="Nguồn tham khảo">
        <Text style={styles.body}>Kinh văn cổ (64 quẻ, quẻ từ, hào từ) trích từ sách Kinh Dịch Trọn Bộ (Ngô Tất Tố dịch) — văn bản cổ thuộc phạm vi công cộng. Toàn bộ lời luận trong app do app tự soạn bằng tiếng Việt đời thường, tham khảo thêm: Kinh Dịch Đoán 384 Quẻ, Mai Hoa Dịch Số, Tăng Sang Bốc Dịch, Bát Tự Nhập Môn, Chiêm Tinh Học Cơ Bản, Sơ Lược Cơ Bản Về Thần Số Học (thư mục TÀI LIỆU TAROT trên Drive). Phần Xem chỉ tay tham khảo: Cách Xem Chỉ Tay P1 (Đặng Hoàng Hải), Palmistry for All (Cheiro — sách cổ phạm vi công cộng), Indian Palmistry (Dale — Project Gutenberg). Phần Xem tướng tham khảo: Nhân Tướng Học (Hy Trương), Ma Y Thần Tướng (astrology.vn). Lời luận chỉ tay/xem tướng cũng do app tự soạn, không chép nguyên văn của sách. Nội dung chỉ để tham khảo, không thay thế tư vấn chuyên môn về sức khỏe, pháp lý hay tài chính.</Text>
      </Section>
    </ScrollView>
  );
}

// ===== Xem chỉ tay + Xem tướng + Tổng hợp 1 người (tab "Xem tướng") =====
// Ảnh chỉ hiển thị và xử lý ngay trên máy người dùng, không tải lên đâu.
// App tự nhận diện 3 đường chỉ tay chính bằng mô hình máy + gợi ý các đường
// phụ bằng xử lý ảnh (độ tin cậy thấp, người dùng kiểm tra sửa lại); tướng mặt
// tự đo tam đình + gợi ý ngũ quan từ điểm mốc khuôn mặt. Lựa chọn đặc điểm
// được lưu bền trên máy để phần "Tổng hợp 1 người" gộp cả chỉ tay + tướng mặt
// + bát tự thành một bản luận chi tiết.

async function chonAnhTuMay(loai, onChon) {
  // Nạp expo-image-picker theo kiểu lười (lazy require) để bản app cũ chưa có
  // thư viện native này vẫn mở được; chỉ tính năng ảnh mới báo cần cập nhật app.
  let ImagePicker;
  try {
    ImagePicker = require('expo-image-picker');
  } catch (e) {
    Alert.alert('Cần cập nhật app', 'Bản app này chưa có tính năng chụp/chọn ảnh. Hãy cập nhật lên bản mới nhất rồi thử lại. Bạn vẫn xem được chỉ tay/xem tướng bằng cách chọn đặc điểm ở dưới mà không cần ảnh.');
    return;
  }
  try {
    if (loai === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { Alert.alert('Chưa có quyền máy ảnh', 'Hãy cấp quyền máy ảnh cho app trong phần Cài đặt của máy để chụp ảnh.'); return; }
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
      if (!r.canceled && r.assets && r.assets[0]) onChon(r.assets[0]);
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert('Chưa có quyền thư viện ảnh', 'Hãy cấp quyền truy cập ảnh cho app trong phần Cài đặt của máy để chọn ảnh.'); return; }
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
      if (!r.canceled && r.assets && r.assets[0]) onChon(r.assets[0]);
    }
  } catch (e) {
    Alert.alert('Không mở được ảnh', 'Máy chưa mở được máy ảnh/thư viện ảnh. Hãy thử lại, hoặc xem bằng cách chọn đặc điểm ở dưới mà không cần ảnh.');
  }
}

function NutChonAnh({ onChon }) {
  return (
    <View>
      <TouchableOpacity style={styles.btn} onPress={() => chonAnhTuMay('camera', onChon)}>
        <Text style={styles.btnText}>Chụp ảnh</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn2} onPress={() => chonAnhTuMay('library', onChon)}>
        <Text style={styles.btn2Text}>Chọn ảnh từ thư viện</Text>
      </TouchableOpacity>
      <Text style={styles.note}>Ảnh chỉ hiển thị ngay trên máy của bạn để bạn đối chiếu và chạm đánh dấu, app không tải ảnh lên bất cứ đâu. Ảnh không được lưu lại sau khi bạn thoát tab này.</Text>
    </View>
  );
}

// Ảnh có thể chạm: chạm vào ảnh sẽ gọi onCham({x, y}) với tọa độ chuẩn hóa 0..1.
// diemList: [{x, y, mau, nhan}] — các điểm đã đánh dấu, vẽ thành chấm màu trên ảnh.
function AnhChamDiem({ anh, diemList, onCham }) {
  const [kichThuoc, setKichThuoc] = useState(null);
  if (!anh || !anh.uri) return null;
  const tiLe = anh.width && anh.height ? anh.width / anh.height : 1;
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[styles.anhWrap, { aspectRatio: tiLe }]}
      onLayout={e => setKichThuoc({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onPress={e => {
        if (!kichThuoc || !onCham) return;
        const d = chuanHoaDiem(e.nativeEvent.locationX, e.nativeEvent.locationY, kichThuoc.w, kichThuoc.h);
        if (d) onCham(d);
      }}
    >
      <Image source={{ uri: anh.uri }} style={styles.anh} resizeMode="contain" />
      {(diemList || []).map((d, i) => (
        <View key={i} style={[styles.diemCham, { left: `${d.x * 100}%`, top: `${d.y * 100}%`, backgroundColor: d.mau || '#c0392b' }]}>
          <Text style={styles.diemChamText}>{d.nhan || ''}</Text>
        </View>
      ))}
    </TouchableOpacity>
  );
}

// Danh sách đặc điểm để người dùng chọn mô tả đúng với mình (dùng chung cho
// chỉ tay và xem tướng). audioIdFn(ma) = đoạn giới thiệu, audioIdFn(ma, maLuaChon) = đoạn luận.
function DacDiemChon({ danhSach, nhomList, chon, setChon, audioIdFn, ttsServer }) {
  return (
    <View>
      {nhomList.map(nhom => (
        <Section key={nhom} title={nhom}>
          {danhSach.filter(d => d.nhom === nhom).map(d => {
            const daChon = d.luaChon.find(o => o.ma === chon[d.ma]) || null;
            return (
              <View key={d.ma} style={{ marginVertical: 6 }}>
                <Text style={styles.bold}>{d.ten}</Text>
                <Text style={styles.note}>Cách nhận biết: {d.viTri}</Text>
                <ListenButton audioIds={[audioIdFn(d.ma)]} text={`${d.ten}. Cách nhận biết: ${d.viTri}`} ttsServer={ttsServer} label="Nghe cách nhận biết" />
                <Chips
                  options={d.luaChon.map(o => o.ten)}
                  value={daChon ? daChon.ten : ''}
                  onChange={ten => {
                    const o = d.luaChon.find(x => x.ten === ten);
                    if (o) setChon({ ...chon, [d.ma]: o.ma });
                  }}
                />
                {daChon ? (
                  <View>
                    <Text style={styles.body}>{daChon.luan}</Text>
                    <ListenButton audioIds={[audioIdFn(d.ma, daChon.ma)]} text={`${d.ten} — ${daChon.ten}. ${daChon.luan}`} ttsServer={ttsServer} label="Nghe đọc đoạn luận này" />
                  </View>
                ) : null}
              </View>
            );
          })}
        </Section>
      ))}
    </View>
  );
}

function XemChiTayPhan({ ttsServer, saveNhatKy, cuonToi, chon, setChon }) {
  const [anh, setAnh] = useState(null);
  const yGocRef = React.useRef(0); // vị trí gốc của phần này trong ScrollView
  const yPhan2Ref = React.useRef(0); // vị trí mục "2. Chọn đặc điểm" trong phần này
  const yPhan3Ref = React.useRef(0); // vị trí mục "3. Tổng hợp" (luận giải + kết luận)
  const [duongDangDanhDau, setDuongDangDanhDau] = useState(DUONG_DANH_DAU[0].ten);
  const [diemDanhDau, setDiemDanhDau] = useState({}); // { <ma duong>: [{x,y}...] }
  // chon/setChon do XemTuongScreen giu + luu ben (de phan Tong hop 1 nguoi dung chung)
  const [dangNhanDien, setDangNhanDien] = useState(false);
  const [goiYMay, setGoiYMay] = useState(null); // { <ma dac diem>: <ma lua chon> } may goi y
  const tongHop = useMemo(() => luanTongHopChiTay(chon), [chon]);
  const duongHienTai = DUONG_DANH_DAU.find(d => d.ten === duongDangDanhDau) || DUONG_DANH_DAU[0];
  const diemList = DUONG_DANH_DAU.flatMap(d => (diemDanhDau[d.ma] || []).map(p => ({ ...p, mau: d.mau, nhan: '' })));

  function chamDiem(d) {
    setDiemDanhDau(prev => ({ ...prev, [duongHienTai.ma]: [...(prev[duongHienTai.ma] || []), d] }));
  }
  async function tuNhanDien() {
    if (!anh || dangNhanDien) return;
    setDangNhanDien(true);
    try {
      const kq = await nhanDienChiTay(anh);
      // Ve diem may nhan dien len anh (gom theo tung duong, dung mau cua DUONG_DANH_DAU)
      const diemMoi = {};
      for (const d of kq.diemOverlay) {
        if (!diemMoi[d.ma]) diemMoi[d.ma] = [];
        diemMoi[d.ma].push({ x: d.x, y: d.y });
      }
      setDiemDanhDau(prev => ({ ...prev, ...diemMoi }));
      // Dien san lua chon goi y (nguoi dung sua duoc o phan 2)
      setChon(prev => ({ ...prev, ...kq.goiY }));
      setGoiYMay(kq.goiY);
      const soGoiY = Object.keys(kq.goiY).length;
      Alert.alert(
        'Đã nhận diện xong',
        `Máy đã vẽ ${kq.diemOverlay.length} điểm dọc các đường tìm thấy và điền sẵn ${soGoiY} đặc điểm — luận giải và kết luận hiện ngay ở phần 3–4 bên dưới. Đây là gợi ý của máy, có thể sai khi ảnh mờ, thiếu sáng hoặc tay nghiêng — bạn vẫn kiểm tra điểm vẽ trên ảnh và sửa lại lựa chọn ở phần 2 nếu thấy chưa đúng.`,
        [{ text: 'Xem luận giải + kết luận', onPress: () => { if (cuonToi) cuonToi(yGocRef.current + yPhan3Ref.current); } }]
      );
    } catch (e) {
      Alert.alert('Chưa nhận diện được', e && e.message ? e.message : 'Có lỗi khi nhận diện. Hãy thử ảnh khác rõ hơn.');
    } finally {
      setDangNhanDien(false);
    }
  }
  async function saveToJournal() {
    if (!saveNhatKy || tongHop.soChon === 0) return;
    const chiTiet = tongHop.cacMuc.map(m => `${m.dacDiem.ten}: ${m.luaChon.ten}`).join('; ');
    await saveNhatKy(taoMucNhatKy({
      loai: 'Xem chỉ tay',
      tieuDe: `Xem chỉ tay (${tongHop.soChon} đặc điểm — ${tongHop.muc})`,
      chiTiet: `${chiTiet}. Tổng hợp: ${tongHop.tongHop} Kết luận: ${tongHop.ketLuan}`,
      time: new Date(),
    }));
    Alert.alert('Đã lưu', 'Đã lưu vào Nhật ký vận mệnh (tab Lịch sử).');
  }
  return (
    <View onLayout={e => { yGocRef.current = e.nativeEvent.layout.y; }}>
      <Section title="Xem chỉ tay">
        <Text style={styles.note}>Cách xem: nhìn lòng bàn tay của bạn (tay thuận — tay bạn hay dùng — thường được xem trước), đối chiếu từng đường và từng gò rồi chọn mô tả gần đúng nhất. Bạn có thể chụp ảnh bàn tay để nhìn rõ hơn và chạm đánh dấu vị trí các đường ngay trên ảnh. App có thể tự nhận diện 3 đường chính (sinh đạo, trí đạo, tâm đạo) và gợi ý thêm đường vận mệnh, đường tài lộc (Thái Dương), đường sức khỏe (Thủy Tinh), đường hôn nhân, độ đầy các gò bàn tay (ước lượng qua độ sáng tương đối) và hoa tay từng ngón (chỉ khi ảnh cận đầu ngón đủ rõ vân) từ ảnh — các gợi ý này máy chỉ gợi ý sơ bộ, độ tin cậy thấp, bạn phải kiểm tra và sửa lại trước khi luận. Dấu hiệu đặc biệt trên các đường và trên các gò (ngôi sao, chữ thập, lưới...), móng tay và màu lòng bàn tay máy chưa nhận diện tin cậy được từ ảnh nên vẫn do chính bạn nhìn và chọn. Ảnh chỉ xử lý trên máy của bạn, không tải lên đâu. Nội dung chỉ để tham khảo theo quan niệm truyền thống; phần sức khỏe không thay thế khám bệnh.</Text>
        <Text style={styles.note}>Nguồn tham khảo: “Cách Xem Chỉ Tay P1” (Đặng Hoàng Hải), “Bàn Tay Mã Số Cuộc Đời” (biên dịch Hiền Chi Mai), “Bàn Tay Với Sức Khỏe Con Người” (Trang Chấn Tây), “Mật Mã Bàn Tay Giải Mã Cuộc Đời” (Thiệu Vĩ Hoa), “Có Gì Bí Mật Trong Bàn Tay” (Jeanne Dujarric), “Palmistry for All” (Cheiro — sách cổ phạm vi công cộng), “Indian Palmistry” (Dale — Project Gutenberg). Lời luận do app tự soạn bằng tiếng Việt đời thường, không chép nguyên văn của sách.</Text>
      </Section>
      <Section title="1. Ảnh bàn tay (không bắt buộc)">
        <NutChonAnh onChon={a => { setAnh(a); setDiemDanhDau({}); }} />
        {anh ? (
          <View>
            <Text style={styles.label}>Đường đang đánh dấu (chạm lên ảnh để đặt điểm dọc theo đường đó)</Text>
            <Chips options={DUONG_DANH_DAU.map(d => d.ten)} value={duongDangDanhDau} onChange={setDuongDangDanhDau} />
            <AnhChamDiem anh={anh} diemList={diemList} onCham={chamDiem} />
            <TouchableOpacity style={styles.btn} onPress={tuNhanDien} disabled={dangNhanDien}>
              <Text style={styles.btnText}>{dangNhanDien ? 'Đang nhận diện, xin chờ...' : 'Tự nhận diện đường chỉ tay (gợi ý của máy)'}</Text>
            </TouchableOpacity>
            <Text style={styles.note}>Máy nhận diện được 3 đường chính (sinh đạo, trí đạo, tâm đạo) và gợi ý thêm đường vận mệnh, đường tài lộc, đường sức khỏe, đường hôn nhân, hình dạng bàn tay, ngón tay, độ đầy các gò (qua độ sáng tương đối) và hoa tay từng ngón (chỉ khi ảnh cận đầu ngón đủ rõ vân) — ảnh được tăng tương phản cục bộ nhiều mức rồi hợp nhất để bắt cả đường mờ, nhạt. Để máy đọc tốt: xòe lòng bàn tay phẳng, đủ sáng, bàn tay lấp đầy khung hình, ngón hướng lên trên. Kết quả là gợi ý — kiểm tra điểm vẽ trên ảnh rồi sửa lựa chọn ở phần 2 nếu chưa đúng. Dấu hiệu đặc biệt (ngôi sao, chữ thập, lưới...) trên các đường và các gò, móng tay, màu lòng bàn tay máy chưa nhận diện tin cậy được nên vẫn chọn tay.</Text>
            {goiYMay ? (
              <Text style={styles.note}>Máy đã gợi ý: {Object.entries(goiYMay).map(([ma, lc]) => { const dd = CHI_TAY.find(x => x.ma === ma); const l = dd ? dd.luaChon.find(y => y.ma === lc) : null; return dd && l ? `${dd.ten}: ${l.ten}` : ma; }).join('; ')}.</Text>
            ) : null}
            <Text style={styles.note}>Đang đánh dấu: {duongHienTai.ten} ({(diemDanhDau[duongHienTai.ma] || []).length} điểm). Chạm nhiều điểm dọc theo đường để tự đối chiếu độ dài, độ rõ và chỗ đứt đoạn, rồi chọn mô tả ở phần 2.</Text>
            <TouchableOpacity style={styles.btn2} onPress={() => setDiemDanhDau({})}>
              <Text style={styles.btn2Text}>Xóa hết điểm đánh dấu</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </Section>
      <View onLayout={e => { yPhan2Ref.current = e.nativeEvent.layout.y; }}>
        <Section title="2. Chọn đặc điểm đúng với tay bạn">
          <Text style={styles.note}>Mỗi đặc điểm chọn 1 mô tả gần đúng nhất. Không chắc về đặc điểm nào thì bỏ qua, đoạn tổng hợp vẫn chạy với các đặc điểm đã chọn.</Text>
        </Section>
      </View>
      <DacDiemChon danhSach={CHI_TAY} nhomList={CHI_TAY_NHOM} chon={chon} setChon={setChon} audioIdFn={chitayAudioId} ttsServer={ttsServer} />
      <View onLayout={e => { yPhan3Ref.current = e.nativeEvent.layout.y; }}>
      <Section title="3. Tổng hợp">
        <Text style={styles.body}>{tongHop.tongHop}</Text>
        {tongHop.theoNhom.map(n => (
          <Text key={n.nhom} style={styles.body}>• {n.nhom}: {n.muc} ({n.soChon} đặc điểm đã chọn)</Text>
        ))}
        {tongHop.soChon > 0 ? (
          <View>
            <ListenButton ttsServer={ttsServer} text={tongHop.tongHop} label="Nghe đoạn tổng hợp" />
            <TouchableOpacity style={styles.btn} onPress={saveToJournal}><Text style={styles.btnText}>Lưu vào Nhật ký vận mệnh</Text></TouchableOpacity>
          </View>
        ) : null}
      </Section>
      <Section title="4. Kết luận">
        {tongHop.ketLuan.split('\n\n').map((doan, i) => (
          <Text key={i} style={styles.body}>{doan}</Text>
        ))}
        {tongHop.soChon > 0 ? <ListenButton ttsServer={ttsServer} text={tongHop.ketLuan} label="Nghe đoạn kết luận" /> : null}
      </Section>
      </View>
      <Section title="Tham khảo: bấm huyệt bàn tay">
        <Text style={styles.note}>Một số huyệt trên bàn tay thường được nhắc trong sách y học bàn tay. Chỉ để tham khảo chăm sóc sức khỏe hằng ngày, không thay thế điều trị y tế. Day ấn nhẹ nhàng, nếu đau bất thường thì dừng lại và đi khám.</Text>
        {BAM_HUYET_BAN_TAY.map(h => (
          <Text key={h.ten} style={styles.body}>• {h.ten}: {h.viTri} {h.tacDung}</Text>
        ))}
        <ListenButton ttsServer={ttsServer} label="Nghe đọc phần bấm huyệt bàn tay" text={`Bấm huyệt bàn tay, chỉ để tham khảo chăm sóc sức khỏe hằng ngày, không thay thế điều trị y tế. ${BAM_HUYET_BAN_TAY.map(h => `${h.ten}: ${h.viTri} ${h.tacDung}`).join(' ')}`} />
      </Section>
    </View>
  );
}

function XemTuongMatPhan({ ttsServer, saveNhatKy, cuonToi, chon, setChon }) {
  const [anh, setAnh] = useState(null);
  const yGocRef = React.useRef(0); // vị trí gốc của phần này trong ScrollView
  const yPhan2Ref = React.useRef(0); // vị trí mục "2. Chọn đặc điểm" trong phần này
  const yPhan3Ref = React.useRef(0); // vị trí mục "3. Tổng hợp" (luận giải + kết luận)
  const [diemMoc, setDiemMoc] = useState({}); // { <ma diem moc>: {x,y} }
  // chon/setChon do XemTuongScreen giu + luu ben (de phan Tong hop 1 nguoi dung chung)
  const [dangNhanDienMat, setDangNhanDienMat] = useState(false);
  const [goiYMayMat, setGoiYMayMat] = useState(null);
  const tongHop = useMemo(() => luanTongHopNhanTuong(chon), [chon]);
  const tamDinhKq = useMemo(() => tinhTamDinh(diemMoc), [diemMoc]);
  const diemTiepTheo = DIEM_MOC_TAM_DINH.find(d => !diemMoc[d.ma]) || null;
  const diemList = DIEM_MOC_TAM_DINH.filter(d => diemMoc[d.ma]).map((d, i) => ({ ...diemMoc[d.ma], mau: d.mau, nhan: String(i + 1) }));
  const luaChonTamDinh = tamDinhKq.hopLe ? nhantuongLuaChon('tam-dinh', tamDinhKq.ma) : null;

  function chamDiem(d) {
    if (!diemTiepTheo) return;
    setDiemMoc(prev => ({ ...prev, [diemTiepTheo.ma]: d }));
  }
  function apDungTamDinh() {
    if (tamDinhKq.hopLe) setChon(prev => ({ ...prev, 'tam-dinh': tamDinhKq.ma }));
  }
  async function tuNhanDienMat() {
    if (!anh || dangNhanDienMat) return;
    setDangNhanDienMat(true);
    try {
      const kq = await nhanDienKhuonMat(anh);
      if (kq.diemMoc) setDiemMoc(kq.diemMoc);
      setChon(prev => ({ ...prev, ...kq.goiY }));
      setGoiYMayMat(kq.goiY);
      Alert.alert(
        'Đã nhận diện xong',
        `Máy đã đo tỉ lệ tam đình và điền sẵn ${Object.keys(kq.goiY).length} đặc điểm — luận giải và kết luận hiện ngay ở phần 3–4 bên dưới. Đây là gợi ý của máy đo trên ảnh 2D, có thể sai khi mặt nghiêng, biểu cảm hoặc ánh sáng không đều — bạn vẫn kiểm tra 4 điểm mốc trên ảnh (chạm lại nếu lệch) và sửa lại lựa chọn ở phần 2 nếu thấy chưa đúng. Tai, nốt ruồi, màu da và thần thái mắt máy không đo được nên vẫn chọn tay.`,
        [{ text: 'Xem luận giải + kết luận', onPress: () => { if (cuonToi) cuonToi(yGocRef.current + yPhan3Ref.current); } }]
      );
    } catch (e) {
      Alert.alert('Chưa nhận diện được', e && e.message ? e.message : 'Có lỗi khi nhận diện. Hãy thử ảnh khác rõ hơn.');
    } finally {
      setDangNhanDienMat(false);
    }
  }
  async function saveToJournal() {
    if (!saveNhatKy || tongHop.soChon === 0) return;
    const chiTiet = tongHop.cacMuc.map(m => `${m.dacDiem.ten}: ${m.luaChon.ten}`).join('; ');
    await saveNhatKy(taoMucNhatKy({
      loai: 'Xem tướng',
      tieuDe: `Xem tướng mặt (${tongHop.soChon} đặc điểm — ${tongHop.muc})`,
      chiTiet: `${chiTiet}. Tổng hợp: ${tongHop.tongHop} Kết luận: ${tongHop.ketLuan}`,
      time: new Date(),
    }));
    Alert.alert('Đã lưu', 'Đã lưu vào Nhật ký vận mệnh (tab Lịch sử).');
  }
  return (
    <View onLayout={e => { yGocRef.current = e.nativeEvent.layout.y; }}>
      <Section title="Xem tướng (nhân tướng học)">
        <Text style={styles.note}>Cách xem: nhìn khuôn mặt trong gương (hoặc ảnh mặt trong app), đối chiếu từng bộ phận rồi chọn mô tả gần đúng nhất. Với tam đình, bạn có thể chụp ảnh mặt rồi chạm 4 điểm mốc để app tính tỉ lệ 3 phần giúp, hoặc bấm nút tự nhận diện để máy đo tỉ lệ tam đình và gợi ý các đặc điểm ngũ quan (trán, mày, mắt, mũi, miệng, cằm, hình mặt) từ ảnh — chỉ là gợi ý đo trên ảnh 2D, bạn kiểm tra và sửa lại trước khi luận. Tai, nốt ruồi, màu da và thần thái mắt máy không đo được nên vẫn do chính bạn nhìn và chọn. Ảnh chỉ xử lý trên máy của bạn, không tải lên đâu. Nội dung chỉ để tham khảo theo quan niệm truyền thống.</Text>
        <Text style={styles.note}>Nguồn tham khảo: “Nhân Tướng Học” (Hy Trương), “Ma Y Thần Tướng” (astrology.vn), “Mật Mã Bàn Tay Giải Mã Cuộc Đời” (Thiệu Vĩ Hoa). Lời luận do app tự soạn bằng tiếng Việt đời thường, không chép nguyên văn của sách.</Text>
      </Section>
      <Section title="1. Ảnh mặt + đo tam đình bằng điểm mốc (không bắt buộc)">
        <NutChonAnh onChon={a => { setAnh(a); setDiemMoc({}); }} />
        {anh ? (
          <View>
            {diemTiepTheo ? (
              <Text style={styles.body}>Hãy chạm điểm: <Text style={styles.bold}>{diemTiepTheo.ten}</Text>. {diemTiepTheo.huongDan} (điểm {diemList.length + 1}/4)</Text>
            ) : (
              <Text style={styles.body}>Đã đủ 4 điểm mốc.</Text>
            )}
            <AnhChamDiem anh={anh} diemList={diemList} onCham={chamDiem} />
            <TouchableOpacity style={styles.btn} onPress={tuNhanDienMat} disabled={dangNhanDienMat}>
              <Text style={styles.btnText}>{dangNhanDienMat ? 'Đang nhận diện, xin chờ...' : 'Tự nhận diện khuôn mặt (gợi ý của máy)'}</Text>
            </TouchableOpacity>
            <Text style={styles.note}>Máy đo tỉ lệ tam đình và gợi ý đặc điểm trán, mày, mắt, mũi, miệng, cằm, hình mặt từ điểm mốc khuôn mặt. Để máy đo tốt: chụp thẳng mặt, nhìn thẳng, ngang tầm mắt, đủ sáng, mặt lấp đầy khung hình, giữ nét mặt tự nhiên. Điểm chân tóc máy lấy theo đỉnh trán nên có thể thấp hơn chân tóc thật nếu tóc che trán — chạm lại 4 điểm nếu thấy lệch. Tai, nốt ruồi, màu da, thần thái mắt máy không đo được nên vẫn chọn tay ở phần 2.</Text>
            {goiYMayMat ? (
              <Text style={styles.note}>Máy đã gợi ý: {Object.entries(goiYMayMat).map(([ma, lc]) => { const dd = NHAN_TUONG.find(x => x.ma === ma); const l = dd ? dd.luaChon.find(y => y.ma === lc) : null; return dd && l ? `${dd.ten}: ${l.ten}` : ma; }).join('; ')}.</Text>
            ) : null}
            <TouchableOpacity style={styles.btn2} onPress={() => setDiemMoc({})}>
              <Text style={styles.btn2Text}>Chạm lại từ đầu</Text>
            </TouchableOpacity>
            {diemList.length === 4 && !tamDinhKq.hopLe ? <Text style={[styles.body, { color: '#c0392b' }]}>{tamDinhKq.lyDo}</Text> : null}
            {tamDinhKq.hopLe ? (
              <View>
                <Text style={styles.h3}>Kết quả đo tam đình</Text>
                <Text style={styles.body}>Thượng đình (chân tóc → đường mày): {tamDinhKq.phanTram.thuong}% · Trung đình (đường mày → chân mũi): {tamDinhKq.phanTram.trung}% · Hạ đình (chân mũi → cằm): {tamDinhKq.phanTram.ha}%.</Text>
                {luaChonTamDinh ? (
                  <View>
                    <Text style={styles.body}><Text style={styles.bold}>{luaChonTamDinh.ten}:</Text> {luaChonTamDinh.luan}</Text>
                    <ListenButton audioIds={[tuongAudioId('tam-dinh', luaChonTamDinh.ma)]} text={`Tam đình — ${luaChonTamDinh.ten}. ${luaChonTamDinh.luan}`} ttsServer={ttsServer} label="Nghe đọc đoạn luận tam đình" />
                  </View>
                ) : null}
                <TouchableOpacity style={styles.btn2} onPress={apDungTamDinh}>
                  <Text style={styles.btn2Text}>Áp kết quả này vào mục Tam đình ở phần 2</Text>
                </TouchableOpacity>
                <Text style={styles.note}>Tỉ lệ đo phụ thuộc vào độ chính xác của điểm bạn chạm và góc chụp (nên chụp thẳng mặt, ngang tầm mắt). Nếu thấy chưa đúng, hãy chạm lại từ đầu.</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </Section>
      <View onLayout={e => { yPhan2Ref.current = e.nativeEvent.layout.y; }}>
        <Section title="2. Chọn đặc điểm đúng với mặt bạn">
          <Text style={styles.note}>Mỗi đặc điểm chọn 1 mô tả gần đúng nhất. Không chắc về đặc điểm nào thì bỏ qua, đoạn tổng hợp vẫn chạy với các đặc điểm đã chọn.</Text>
        </Section>
      </View>
      <DacDiemChon danhSach={NHAN_TUONG} nhomList={NHAN_TUONG_NHOM} chon={chon} setChon={setChon} audioIdFn={tuongAudioId} ttsServer={ttsServer} />
      <View onLayout={e => { yPhan3Ref.current = e.nativeEvent.layout.y; }}>
      <Section title="3. Tổng hợp theo tam đình / ngũ quan">
        <Text style={styles.body}>{tongHop.tongHop}</Text>
        {tongHop.theoDinh.map(n => (
          <Text key={n.dinh} style={styles.body}>• {n.ten}: {n.muc} ({n.soChon} đặc điểm đã chọn)</Text>
        ))}
        {tongHop.soChon > 0 ? (
          <View>
            <ListenButton ttsServer={ttsServer} text={tongHop.tongHop} label="Nghe đoạn tổng hợp" />
            <TouchableOpacity style={styles.btn} onPress={saveToJournal}><Text style={styles.btnText}>Lưu vào Nhật ký vận mệnh</Text></TouchableOpacity>
          </View>
        ) : null}
      </Section>
      <Section title="4. Kết luận">
        {tongHop.ketLuan.split('\n\n').map((doan, i) => (
          <Text key={i} style={styles.body}>{doan}</Text>
        ))}
        {tongHop.soChon > 0 ? <ListenButton ttsServer={ttsServer} text={tongHop.ketLuan} label="Nghe đoạn kết luận" /> : null}
      </Section>
      </View>
      <Section title="Tham khảo: thập nhị cung trên khuôn mặt">
        <Text style={styles.note}>Theo sách Nhân Tướng Học, khuôn mặt được chia thành 12 cung, mỗi cung ứng với một khu vực trên mặt và một lĩnh vực đời sống. Chỉ để tham khảo theo quan niệm truyền thống; một cung không đủ để kết luận, phải xét cùng toàn bộ khuôn mặt.</Text>
        {THAP_NHI_CUNG.map(c => (
          <Text key={c.ten} style={styles.body}>• {c.ten} ({c.viTri}): {c.yNghia}</Text>
        ))}
        <ListenButton ttsServer={ttsServer} label="Nghe đọc thập nhị cung trên khuôn mặt" text={`Thập nhị cung trên khuôn mặt. ${THAP_NHI_CUNG.map(c => `${c.ten}, ở ${c.viTri}: ${c.yNghia}`).join(' ')}`} />
      </Section>
      <Section title="Nhân tướng đối chiếu: mặt, tay, thần khí, ngũ hành">
        <Text style={styles.note}>Bản v4: tổng hợp từ 94/94 Reel kênh Cổ Học Ứng Dụng HQ đã chuyển thành văn bản (404.787 từ) cùng video Thượng Đình – Quan Lộc Cung Bui gửi, kết hợp hệ nhân tướng phổ thông, tự soạn lại, không chép nguyên văn. Mỗi mục có thẻ độ tin cậy nguồn; chỉ tham khảo, giải trí.</Text>
        {HUONG_DAN_TUONG.map(h => (
          <View key={h.ma}>
            <Text style={styles.h3}>{h.ten}</Text>
            <Text style={styles.body}>{h.noiDung}</Text>
            <ListenButton ttsServer={ttsServer} label={`Nghe đọc mục ${h.ten}`} text={`${h.ten}. ${h.noiDung}`} />
          </View>
        ))}
      </Section>
    </View>
  );
}

function XemTuongScreen({ ttsServer, saveNhatKy, birth, setBirth }) {
  const [phan, setPhan] = useState('Xem chỉ tay');
  const [chonTay, setChonTay] = useState({});
  const [chonMat, setChonMat] = useState({});
  const scrollRef = React.useRef(null);
  // Cuộn tới vị trí y (trong nội dung ScrollView) — dùng sau khi tự nhận diện xong
  // để đưa người dùng thẳng tới phần luận giải.
  const cuonToi = y => {
    if (scrollRef.current) scrollRef.current.scrollTo({ y: Math.max(0, y - 12), animated: true });
  };
  // Lựa chọn đặc điểm được lưu bền trên máy: mở lại app vẫn còn, và phần
  // "Tổng hợp 1 người" dùng chung dữ liệu này.
  useEffect(() => {
    (async () => {
      try {
        const ct = await AsyncStorage.getItem(CHITAY_CHON_KEY);
        if (ct) setChonTay(JSON.parse(ct));
        const tm = await AsyncStorage.getItem(TUONGMAT_CHON_KEY);
        if (tm) setChonMat(JSON.parse(tm));
      } catch (e) {}
    })();
  }, []);
  function capNhatChonTay(next) {
    setChonTay(next);
    AsyncStorage.setItem(CHITAY_CHON_KEY, JSON.stringify(next)).catch(() => {});
  }
  function capNhatChonMat(next) {
    setChonMat(next);
    AsyncStorage.setItem(TUONGMAT_CHON_KEY, JSON.stringify(next)).catch(() => {});
  }
  return (
    <ScrollView ref={scrollRef} style={styles.screen}>
      <Section title="Xem tướng — chỉ tay, khuôn mặt và tổng hợp 1 người">
        <Chips options={['Xem chỉ tay', 'Xem tướng mặt', 'Tổng hợp 1 người']} value={phan} onChange={setPhan} />
        <Text style={styles.note}>Giới hạn của app: ở phần chỉ tay, app tự nhận diện được 3 đường chính (sinh đạo, trí đạo, tâm đạo) bằng mô hình máy, và gợi ý thêm bằng xử lý ảnh: đường vận mệnh, tài lộc, sức khỏe, hôn nhân, con cái, trực giác, du lịch, tham vọng, vòng Thổ Tinh, dấu hiệu vân đảo/dây xích trên 3 đường chính, độ đầy các gò bàn tay (ước lượng qua độ sáng tương đối) và hoa tay từng ngón (chỉ khi ảnh cận đầu ngón đủ rõ vân) — tất cả chỉ là gợi ý độ tin cậy thấp, bạn kiểm tra và sửa lại trước khi luận; dấu hiệu chữ thập/tứ giác/ngôi sao trên các đường và các gò, vòng Kim Tinh, đường ảnh hưởng, móng tay và màu lòng bàn tay vẫn do bạn tự quan sát và chọn. Ở phần tướng mặt, app tự đo tỉ lệ tam đình và gợi ý đặc điểm ngũ quan từ điểm mốc khuôn mặt trên ảnh — cũng chỉ là gợi ý đo trên ảnh 2D; tai, nốt ruồi, màu da và thần thái mắt vẫn do bạn tự quan sát và chọn. Ảnh chỉ xử lý trên máy của bạn, không tải lên đâu.</Text>
      </Section>
      {phan === 'Xem chỉ tay' ? <XemChiTayPhan ttsServer={ttsServer} saveNhatKy={saveNhatKy} cuonToi={cuonToi} chon={chonTay} setChon={capNhatChonTay} /> : null}
      {phan === 'Xem tướng mặt' ? <XemTuongMatPhan ttsServer={ttsServer} saveNhatKy={saveNhatKy} cuonToi={cuonToi} chon={chonMat} setChon={capNhatChonMat} /> : null}
      {phan === 'Tổng hợp 1 người' ? <TongHopNguoiPhan chonTay={chonTay} chonMat={chonMat} birth={birth} setBirth={setBirth} ttsServer={ttsServer} saveNhatKy={saveNhatKy} /> : null}
    </ScrollView>
  );
}

// ===== Tổng hợp chi tiết về 1 người: gộp chỉ tay + tướng mặt + bát tự =====
function TongHopNguoiPhan({ chonTay, chonMat, birth, setBirth, ttsServer, saveNhatKy }) {
  const [gioiTinh, setGioiTinh] = useState('nam');
  const kq = useMemo(
    () => tongHopMotNguoi({ chonTay, chonMat, ngaySinh: birthDate(birth), gioSinh: Number(birth.gio) || 12, gioiTinh }),
    [chonTay, chonMat, birth, gioiTinh]
  );
  function luuNhatKy() {
    if (!saveNhatKy) return;
    const chiTiet = [kq.tongKet, ...kq.muc.map(m => `${m.ten} (mức ${m.muc}):\n${m.doan.join('\n\n')}`)].join('\n\n');
    saveNhatKy(taoMucNhatKy({
      loai: 'Tổng hợp 1 người',
      tieuDe: `Tổng hợp 1 người (chỉ tay ${kq.coDuLieu.tay} đặc điểm, tướng mặt ${kq.coDuLieu.mat} đặc điểm${kq.coDuLieu.batTu ? ', có bát tự' : ''})`,
      chiTiet,
    }));
    Alert.alert('Đã lưu vào nhật ký vận mệnh', 'Bạn xem lại ở tab Lịch sử.');
  }
  return (
    <View>
      <Section title="1. Dữ liệu đang có của bạn">
        <Text style={styles.body}>Chỉ tay: {kq.coDuLieu.tay} đặc điểm đã chọn. Tướng mặt: {kq.coDuLieu.mat} đặc điểm đã chọn. Bát tự: {kq.coDuLieu.batTu ? 'đã tính từ ngày sinh' : 'chưa có ngày sinh hợp lệ'}.</Text>
        <Text style={styles.note}>Phần này gộp kết quả xem chỉ tay + xem tướng mặt (và bát tự nếu có ngày sinh) thành một bản tổng hợp chi tiết về một người theo từng chủ đề. Muốn đầy đủ hơn, hãy chọn thêm đặc điểm ở hai phần trên và nhập ngày sinh ở dưới. Lựa chọn của bạn được lưu trên máy, lần sau mở app vẫn còn.</Text>
        <BirthInputs birth={birth} setBirth={setBirth} />
        <Text style={styles.label}>Giới tính (để tính hướng đại vận)</Text>
        <Chips options={['nam', 'nu']} value={gioiTinh} onChange={setGioiTinh} />
      </Section>
      <Section title="2. Kết luận chung">
        <Text style={styles.body}>{kq.tongKet}</Text>
        <ListenButton ttsServer={ttsServer} text={kq.banDoc} label="Nghe toàn bộ bản tổng hợp (tướng, chỉ tay, vận hạn cả đời)" />
        <ListenButton ttsServer={ttsServer} text={kq.tongKet} label="Nghe đoạn kết luận chung" />
        <TouchableOpacity style={styles.btn2} onPress={luuNhatKy}>
          <Text style={styles.btn2Text}>Lưu bản tổng hợp vào nhật ký</Text>
        </TouchableOpacity>
      </Section>
      {kq.muc.map(m => (
        <Section key={m.ma} title={`${m.ten} — mức ${m.muc}`}>
          {m.doan.map((doan, i) => (
            <Text key={i} style={styles.body}>{doan}</Text>
          ))}
          {m.doan.length ? <ListenButton ttsServer={ttsServer} text={`${m.ten}. ${m.doan.join(' ')}`} label={`Nghe phần ${m.ten}`} /> : null}
        </Section>
      ))}
      <Section title="Giới hạn của phần tổng hợp">
        <Text style={styles.body}>Bản tổng hợp này ghép từ các lựa chọn đặc điểm của chính bạn (và gợi ý của máy mà bạn đã giữ lại) cùng bát tự tính từ ngày sinh. Đây là quan niệm truyền thống để tham khảo và tự ngẫm, không phải phán quyết về một con người: đường chỉ tay và nét mặt thay đổi theo thời gian, thói quen sống và tuổi tác. Riêng sức khỏe, muốn biết chắc vẫn phải khám bác sĩ.</Text>
      </Section>
    </View>
  );
}

export default function App() {
  const [tab, setTab] = useState('Lập quẻ');
  const [birth, setBirth] = useState({ ngay: '', gio: '12', noi: 'Hà Nội' });
  const [history, setHistory] = useState([]);
  const [nhatKy, setNhatKy] = useState([]);
  const [lessonProgress, setLessonProgress] = useState({});
  const [ttsServer, setTtsServer] = useState('');
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadState, setDownloadState] = useState(null); // { phanTram, trangThai, uri } khi dang tai/cai ban moi (Android)
  // silent=true (tự kiểm tra lúc mở app): không có mạng thì bỏ qua lặng lẽ,
  // không hiện thông báo lỗi. Kiểm tra thủ công thì hiện kết quả đầy đủ.
  // Khi mo app thay ban moi (va chua bam "De sau" cho phien ban do) thi hien
  // hop thoai bao ban moi kem nut tai/cai ngay.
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
      Linking.openURL(updateInfo.url).catch(() => Alert.alert('Không mở được link tải', 'Hãy thử lại sau hoặc vào mục Thêm → Cập nhật app.'));
    }
  }
  // Android: tai APK ngay trong app (co tien trinh) roi mo trinh cai dat cua he
  // thong. iOS: IPA chua ky khong tu cai duoc -> mo link tai bang trinh duyet,
  // nguoi dung cai qua ESign/AltStore nhu cac ban truoc.
  async function taiVaCaiBanMoi(info) {
    const inf = info || updateInfo;
    if (!inf || !inf.url) return;
    if (Platform.OS !== 'android') {
      Linking.openURL(inf.url).catch(() => Alert.alert('Không mở được link tải', 'Hãy thử lại sau hoặc vào mục Thêm → Cập nhật app.'));
      return;
    }
    if (downloadState && downloadState.trangThai === 'dang-tai') return;
    try {
      const FileSystem = require('expo-file-system');
      const IntentLauncher = require('expo-intent-launcher');
      const uri = FileSystem.cacheDirectory + 'KinhDich-update.apk';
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
  useEffect(() => {
    (async () => {
      try {
        const h = await AsyncStorage.getItem(HISTORY_KEY);
        if (h) setHistory(JSON.parse(h));
        const b = await AsyncStorage.getItem(BIRTH_KEY);
        if (b) setBirth(JSON.parse(b));
        const lp = await AsyncStorage.getItem(LESSONS_KEY);
        if (lp) setLessonProgress(JSON.parse(lp));
        const ts = await AsyncStorage.getItem(TTS_SERVER_KEY);
        if (ts) setTtsServer(ts);
        const nk = await AsyncStorage.getItem(NHAT_KY_KEY);
        if (nk) setNhatKy(parseNhatKy(nk));
      } catch (e) {}
      runUpdateCheck(true);
    })();
  }, []);
  async function updateBirth(b) {
    setBirth(b);
    try { await AsyncStorage.setItem(BIRTH_KEY, JSON.stringify(b)); } catch (e) {}
  }
  async function saveHistory(item) {
    const next = [item, ...history];
    setHistory(next);
    try { await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch (e) {}
  }
  async function saveNhatKy(muc) {
    const next = themMucNhatKy(nhatKy, muc);
    setNhatKy(next);
    try { await AsyncStorage.setItem(NHAT_KY_KEY, serializeNhatKy(next)); } catch (e) {}
  }
  async function saveTtsServer(url) {
    setTtsServer(url);
    try { await AsyncStorage.setItem(TTS_SERVER_KEY, url); } catch (e) {}
    Alert.alert('Đã lưu', url ? `Máy chủ giọng đọc: ${url}` : 'Đã xóa địa chỉ máy chủ giọng đọc.');
  }
  const tabs = ['Lập quẻ', 'Bói bài', 'Xem tướng', 'Tra cứu', 'Học', 'Xem sao', 'Bát tự', 'Tử vi', 'La bàn', 'Lịch sử', 'Thêm'];
  return (
    <View style={{ flex: 1, backgroundColor: '#f7f3ea' }}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Kinh Dịch Xem Mệnh</Text>
        <Text style={styles.subtitle}>Lập quẻ • Học Kinh Dịch • Xem sao • Bát tự — v{APP_VERSION}</Text>
      </View>
      {updateInfo && updateInfo.status === 'update' ? (
        <TouchableOpacity style={styles.updateBanner} onPress={() => taiVaCaiBanMoi()}>
          <Text style={styles.updateBannerText}>
            {downloadState && downloadState.trangThai === 'dang-tai'
              ? `Đang tải bản mới ${updateInfo.remote}… ${downloadState.phanTram}%`
              : Platform.OS === 'ios'
                ? `Có bản mới ${updateInfo.remote} — bấm để tải về (cài qua ESign/AltStore)`
                : `Có bản mới ${updateInfo.remote} — bấm để tải và cài ngay`}
          </Text>
        </TouchableOpacity>
      ) : null}
      <Image source={ANH_TAB[tab]} style={{ width: '100%', height: 84 }} resizeMode="cover" />
      <View style={{ flex: 1 }}>
        {tab === 'Lập quẻ' ? <LapQueScreen birth={birth} saveHistory={saveHistory} ttsServer={ttsServer} saveNhatKy={saveNhatKy} /> : null}
        {tab === 'Bói bài' ? <BoiBaiScreen saveNhatKy={saveNhatKy} ttsServer={ttsServer} /> : null}
        {tab === 'Xem tướng' ? <XemTuongScreen ttsServer={ttsServer} saveNhatKy={saveNhatKy} birth={birth} setBirth={updateBirth} /> : null}
        {tab === 'Tra cứu' ? <TraCuuScreen ttsServer={ttsServer} /> : null}
        {tab === 'Học' ? <HocScreen lessonProgress={lessonProgress} setLessonProgress={setLessonProgress} ttsServer={ttsServer} /> : null}
        {tab === 'Xem sao' ? <XemSaoScreen birth={birth} setBirth={updateBirth} ttsServer={ttsServer} /> : null}
        {tab === 'Bát tự' ? <BatTuScreen birth={birth} setBirth={updateBirth} ttsServer={ttsServer} /> : null}
        {tab === 'Tử vi' ? <TuViScreen birth={birth} setBirth={updateBirth} ttsServer={ttsServer} /> : null}
        {tab === 'La bàn' ? <LaBanScreen /> : null}
        {tab === 'Lịch sử' ? <LichSuScreen history={history} setHistory={setHistory} ttsServer={ttsServer} nhatKy={nhatKy} setNhatKy={setNhatKy} /> : null}
        {tab === 'Thêm' ? <ThemScreen birth={birth} updateInfo={updateInfo} checkingUpdate={checkingUpdate} onCheckUpdate={runUpdateCheck} onOpenUpdate={openUpdate} onTaiVaCai={taiVaCaiBanMoi} downloadState={downloadState} ttsServer={ttsServer} onSaveTtsServer={saveTtsServer} /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBarScroll} contentContainerStyle={styles.tabBar}>
        {tabs.map(t => (
          <TouchableOpacity key={t} style={styles.tabBtn} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 12 },
  header: { paddingTop: 44, paddingBottom: 10, paddingHorizontal: 16, backgroundColor: '#8b1a1a' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  subtitle: { fontSize: 13, color: '#f3d9d9', marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 12, elevation: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 8, color: '#8b1a1a' },
  h2: { fontSize: 18, fontWeight: 'bold', marginVertical: 6 },
  h3: { fontSize: 15, fontWeight: 'bold', marginTop: 10, marginBottom: 4 },
  body: { fontSize: 14, lineHeight: 20, marginVertical: 3, color: '#222' },
  bold: { fontWeight: 'bold' },
  label: { fontSize: 13, color: '#555', marginTop: 8, marginBottom: 4 },
  note: { fontSize: 12, color: '#777', lineHeight: 17, marginVertical: 4 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, fontSize: 15, backgroundColor: '#fff' },
  btn: { backgroundColor: '#8b1a1a', borderRadius: 8, padding: 13, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  btn2: { backgroundColor: '#f0e6d6', borderRadius: 8, padding: 10, alignItems: 'center', marginTop: 8 },
  btn2Text: { color: '#8b1a1a', fontWeight: 'bold', fontSize: 13 },
  chip: { borderWidth: 1, borderColor: '#8b1a1a', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, margin: 3, backgroundColor: '#fff' },
  chipOn: { backgroundColor: '#8b1a1a' },
  chipText: { color: '#8b1a1a', fontSize: 13 },
  chipTextOn: { color: '#fff' },
  row: { backgroundColor: '#fff', borderRadius: 8, padding: 12, marginHorizontal: 12, marginBottom: 8 },
  rowTitle: { fontSize: 14, fontWeight: 'bold' },
  tabBarScroll: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#ddd', maxHeight: 64 },
  tabBar: { flexDirection: 'row', paddingBottom: 18, paddingTop: 8, paddingHorizontal: 4 },
  tabBtn: { alignItems: 'center', paddingHorizontal: 12 },
  tabText: { fontSize: 13, color: '#888' },
  tuviHero: { width: '100%', height: 230, borderRadius: 12, marginVertical: 6, borderWidth: 1.5, borderColor: '#b8862f', backgroundColor: '#171126' },
  tuviCell: { flex: 1, borderWidth: 1, borderColor: '#c9a45c', backgroundColor: '#fff8e8', padding: 5, minHeight: 72 },
  tuviMenh: { backgroundColor: '#f7e3e3', borderColor: '#8b1a1a', borderWidth: 1.5 },
  tuviCung: { fontSize: 11, fontWeight: 'bold', color: '#8b1a1a' },
  tuviHanTu: { fontSize: 11, fontWeight: 'bold', color: '#6b4a12', marginTop: 1 },
  tuviSao: { fontSize: 11, color: '#222', lineHeight: 15 },
  tabTextOn: { color: '#8b1a1a', fontWeight: 'bold' },
  updateBanner: { backgroundColor: '#1e7d32', paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  updateBannerText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  quizOpt: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginVertical: 3, backgroundColor: '#fff' },
  quizRight: { borderColor: '#1e7d32', backgroundColor: '#e8f5e9' },
  quizWrong: { borderColor: '#c0392b', backgroundColor: '#fdecea' },
  anhWrap: { width: '100%', backgroundColor: '#eee', borderRadius: 8, overflow: 'hidden', marginVertical: 8, position: 'relative' },
  anh: { width: '100%', height: '100%' },
  diemCham: { position: 'absolute', width: 18, height: 18, borderRadius: 9, marginLeft: -9, marginTop: -9, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  diemChamText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
});
