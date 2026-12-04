import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, FlatList, Linking, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HEXAGRAMS, TRIGRAMS, hexagramByNumber } from './src/data/hexagrams';
import { LESSONS } from './src/data/lessons';
import { checkForUpdate } from './src/lib/update';
import { APP_VERSION } from './src/lib/version';
import { synthesizeAndGetAudioUrl, joinStepsText, normalizeServerUrl } from './src/lib/tts';
import { Audio } from 'expo-av';
import * as C from './src/lib/core';

const HISTORY_KEY = 'kinhdich.history.v1';
const BIRTH_KEY = 'kinhdich.birth.v1';
const LESSONS_KEY = 'kinhdich.lessons.v1';
const TTS_SERVER_KEY = 'kinhdich.ttsServer.v1';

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
function LucHaoView({ hex }) {
  const lh = useMemo(() => C.lucHao(hex), [hex]);
  return (
    <View>
      <Text style={styles.body}>Quẻ này thuộc cung {lh.cung} (hành {lh.hanhCung}). Hào Thế (hào đại diện cho mình) là hào {lh.the}. Lục thân (quan hệ của từng hào với mình) tính theo ngũ hành của hào so với hành của cung.</Text>
      {[...lh.rows].reverse().map(r => (
        <Text key={r.hao} style={styles.body}>
          Hào {r.hao} ({r.duong ? 'dương' : 'âm'}): {r.can} {r.chi} (hành {r.hanhHao}) — {r.lucThan}{r.laThe ? ' [THẾ - mình]' : ''}{r.laUng ? ' [ỨNG - phía bên kia]' : ''}
        </Text>
      ))}
    </View>
  );
}
function ListenButton({ text, ttsServer, label = 'Nghe đọc bằng giọng Đạt Phi' }) {
  const [state, setState] = useState('idle'); // idle | loading | playing | error
  const [msg, setMsg] = useState('');
  const soundRef = React.useRef(null);
  useEffect(() => () => {
    if (soundRef.current) { soundRef.current.unloadAsync().catch(() => {}); soundRef.current = null; }
  }, []);
  async function stop() {
    if (soundRef.current) {
      try { await soundRef.current.stopAsync(); await soundRef.current.unloadAsync(); } catch (e) {}
      soundRef.current = null;
    }
    setState('idle');
  }
  async function play() {
    if (state === 'playing') { await stop(); return; }
    if (state === 'loading') return;
    setState('loading');
    setMsg('Đang gửi lên máy chủ giọng đọc...');
    const r = await synthesizeAndGetAudioUrl({
      serverUrl: ttsServer,
      text,
      onProgress: step => setMsg(step),
    });
    if (r.status !== 'ok') {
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
      {['Tổng quan', 'Công việc', 'Tài lộc', 'Tình duyên', 'Sức khỏe'].map(cd => (
        <Text key={cd} style={styles.body}><Text style={styles.bold}>{cd}:</Text> {C.luanTheoChuDe(hex, cd)}</Text>
      ))}
      <ListenButton
        ttsServer={ttsServer}
        label="Nghe đọc ý nghĩa quẻ (giọng Đạt Phi)"
        text={`Quẻ ${hex.name}. Ý nghĩa dễ hiểu: ${hex.yNghia}. Nên làm: ${hex.nenLam}. Nên tránh: ${hex.nenTranh}. Luận tổng quan: ${C.luanTheoChuDe(hex, 'Tổng quan')}`}
      />
      <TouchableOpacity style={styles.btn2} onPress={() => setShowLucHao(!showLucHao)}>
        <Text style={styles.btn2Text}>{showLucHao ? 'Ẩn' : 'Xem'} Lục Hào nạp giáp (gắn can chi + lục thân vào từng hào)</Text>
      </TouchableOpacity>
      {showLucHao ? <LucHaoView hex={hex} /> : null}
    </View>
  );
}

function LapQueScreen({ birth, saveHistory, ttsServer }) {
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
      r = C.linesToHex(C.gieoBaXu());
      r.cach = 'Gieo 3 đồng xu 6 lần (mỗi lần được 1 hào, từ dưới lên). Tổng 6 hoặc 9 là hào động (hào sẽ thay đổi).';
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
  return (
    <ScrollView style={styles.screen}>
      <Section title="1. Bạn muốn hỏi về việc gì?">
        <Chips options={C.CHU_DE} value={topic} onChange={setTopic} />
        <Text style={styles.label}>Câu hỏi cụ thể (không bắt buộc, ví dụ: Có nên đổi việc tháng này không?)</Text>
        <TextInput style={styles.input} value={question} onChangeText={setQuestion} placeholder="Nhập câu hỏi của bạn..." />
        <Text style={styles.note}>Mẹo: hỏi 1 việc rõ ràng, thành tâm, không hỏi đi hỏi lại cùng 1 việc trong ngày.</Text>
      </Section>
      <Section title="2. Cách lập quẻ">
        <Chips options={['Gieo 3 đồng xu', 'Mai Hoa theo giờ', 'Mai Hoa theo số', 'Mai Hoa theo vật', 'Nhập quẻ tay']} value={method} onChange={setMethod} />
        {method === 'Gieo 3 đồng xu' ? <Text style={styles.note}>Cách cổ điển nhất: gieo 3 đồng xu 6 lần để được 6 hào. Hào động là hào sẽ biến đổi, cho biết điểm thay đổi của việc.</Text> : null}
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
            ttsServer={ttsServer}
            label="Nghe đọc luận giải (giọng Đạt Phi)"
            text={`Kết quả: quẻ ${result.hex.name}${result.bien ? `, biến thành quẻ ${result.bien.name}` : ''}. ${joinStepsText(result.sd.buoc)}`}
          />
          <TouchableOpacity style={styles.btn2} onPress={() => setShowLucHao(!showLucHao)}>
            <Text style={styles.btn2Text}>{showLucHao ? 'Ẩn' : 'Xem'} Lục Hào nạp giáp của quẻ này</Text>
          </TouchableOpacity>
          {showLucHao ? <LucHaoView hex={result.hex} /> : null}
          <TouchableOpacity style={styles.btn} onPress={save}><Text style={styles.btnText}>Lưu quẻ vào lịch sử</Text></TouchableOpacity>
        </Section>
      ) : null}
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

function XemSaoScreen({ birth, setBirth }) {
  const [namHan, setNamHan] = useState(String(new Date().getFullYear()));
  const [tenThanSo, setTenThanSo] = useState('');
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
      </Section>
      {!bd ? <Section title="Chưa có ngày sinh"><Text style={styles.body}>Hãy nhập ngày sinh ở trên để xem bản đồ sao, vận hôm nay, vận hạn năm và thần số học.</Text></Section> : (
        <View>
          <Section title="1. Bản đồ sao cá nhân (vị trí các hành tinh lúc bạn sinh)">
            <Text style={styles.body}>Cung Mọc (điểm mọc lên ở chân trời lúc sinh, nói về vẻ ngoài và cách bạn bước vào cuộc sống): {chart.asc.cung} — {C.luanCung(chart.asc.cung)}.</Text>
            {chart.rows.map(r => (
              <Text key={r.ten} style={styles.body}>{r.ten} ở cung {r.cung} (nhà {r.nha}) — {C.luanCung(r.cung)}.</Text>
            ))}
            <Text style={styles.note}>Vị trí hành tinh tính gần đúng theo công thức thiên văn cơ bản, chỉ để tham khảo.</Text>
          </Section>
          <Section title="2. Vận mệnh hôm nay (theo hành tinh đang di chuyển hôm nay)">
            <Text style={styles.body}>Cung Mặt Trời lúc sinh: {van.cungMatTroi}.</Text>
            {Object.entries(van.diemChuDe).map(([k, v]) => (
              <Text key={k} style={styles.body}>{k}: {v > 0 ? 'thuận lợi' : v < 0 ? 'cần cẩn thận' : 'bình thường'} (điểm {v})</Text>
            ))}
            {van.chiTiet.map((t, i) => <Text key={i} style={styles.body}>• {t}</Text>)}
          </Section>
          <Section title="3. Vận hạn năm (tháng nào thuận, tháng nào nghịch)">
            <Text style={styles.label}>Năm muốn xem</Text>
            <TextInput style={styles.input} value={namHan} onChangeText={setNamHan} keyboardType="numeric" />
            {han.map(h => <Text key={h.thang} style={styles.body}>Tháng {h.thang}: {h.muc} (điểm {h.diem})</Text>)}
          </Section>
          <Section title="4. Thần số học theo ngày">
            <Text style={styles.body}>Số chủ đạo (số đường đời, tính từ ngày sinh): {soCD} — {C.yNghiaSo(soCD)}.</Text>
            <Text style={styles.body}>Năm cá nhân: {soNgay.namCaNhan} — {C.yNghiaSo(soNgay.namCaNhan)}.</Text>
            <Text style={styles.body}>Tháng cá nhân: {soNgay.thangCaNhan} — {C.yNghiaSo(soNgay.thangCaNhan)}.</Text>
            <Text style={styles.body}>Ngày cá nhân hôm nay: {soNgay.ngayCaNhan} — {C.yNghiaSo(soNgay.ngayCaNhan)}.</Text>
            <Text style={styles.label}>Số theo tên (nhập họ tên đầy đủ)</Text>
            <TextInput style={styles.input} value={tenThanSo} onChangeText={setTenThanSo} placeholder="Nguyễn Văn A" />
            {tenThanSo.trim() ? <Text style={styles.body}>Số tên của “{tenThanSo}” là {C.soTen(tenThanSo)} — {C.yNghiaSo(C.soTen(tenThanSo))}.</Text> : null}
          </Section>
        </View>
      )}
    </ScrollView>
  );
}

function BatTuScreen({ birth, setBirth }) {
  const bd = birthDate(birth);
  const bt = bd ? C.batTu(bd, Number(birth.gio) || 12) : null;
  return (
    <ScrollView style={styles.screen}>
      <Section title="Bát tự — Tứ trụ (4 cột năm, tháng, ngày, giờ sinh)">
        <BirthInputs birth={birth} setBirth={setBirth} />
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
        </Section>
      ) : <Section title="Chưa có ngày sinh"><Text style={styles.body}>Hãy nhập ngày sinh ở trên.</Text></Section>}
    </ScrollView>
  );
}

function LichSuScreen({ history, setHistory, ttsServer }) {
  const [sel, setSel] = useState(null);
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
  return (
    <ScrollView style={styles.screen}>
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

function PracticeGieoXu() {
  const [vals, setVals] = useState(null);
  const [res, setRes] = useState(null);
  function gieo() {
    const v = C.gieoBaXu();
    setVals(v);
    setRes(C.linesToHex(v));
  }
  return (
    <View>
      <Text style={styles.note}>Thực hành: app gieo 3 đồng xu 6 lần như bạn gieo tay. Điểm từng lần: ngửa = 3, sấp = 2. Tổng 6 hoặc 9 là hào động.</Text>
      <TouchableOpacity style={styles.btn} onPress={gieo}><Text style={styles.btnText}>Gieo thử 6 lần</Text></TouchableOpacity>
      {vals ? <Text style={styles.body}>Điểm 6 lần gieo (từ hào 1 dưới cùng lên hào 6): {vals.join(', ')}.</Text> : null}
      {res ? (
        <View>
          <Text style={styles.body}>Quẻ chính: <Text style={styles.bold}>{res.hex.name}</Text> — {res.hex.yNghia}.</Text>
          <HexagramView lines={res.lines} dong={res.dong} size={0.85} />
          {res.bien ? <Text style={styles.body}>Hào động: {res.dong.join(', ')} → quẻ biến: <Text style={styles.bold}>{res.bien.name}</Text> — {res.bien.yNghia}.</Text> : <Text style={styles.body}>Không có hào động: quẻ tĩnh, đọc quẻ chính là đủ.</Text>}
        </View>
      ) : null}
    </View>
  );
}

function PracticeDocQue({ ttsServer }) {
  const [res, setRes] = useState(null);
  function gieo() {
    const r = C.linesToHex(C.gieoBaXu());
    const sd = C.suyDien({ hex: r.hex, dong: r.dong, bien: r.bien, topic: 'Tổng quan', question: '', ngaySinh: null });
    setRes({ ...r, sd });
  }
  return (
    <View>
      <Text style={styles.note}>Thực hành đọc quẻ: gieo một quẻ rồi đọc theo đúng trình tự bài học — quẻ chính → hào động → quẻ biến → kết luận (phần suy diễn của app).</Text>
      <TouchableOpacity style={styles.btn} onPress={gieo}><Text style={styles.btnText}>Gieo quẻ và đọc từng bước</Text></TouchableOpacity>
      {res ? (
        <View>
          <Text style={styles.body}>Quẻ chính: <Text style={styles.bold}>{res.hex.name}</Text>{res.bien ? ` → biến thành ${res.bien.name}` : ' (không hào động)'}.</Text>
          <HexagramView lines={res.lines} dong={res.dong} size={0.85} />
          {res.sd.buoc.map((b, i) => (
            <View key={i} style={{ marginVertical: 4 }}>
              <Text style={styles.bold}>{b.tieuDe}</Text>
              <Text style={styles.body}>{b.noiDung}</Text>
            </View>
          ))}
          <ListenButton
            ttsServer={ttsServer}
            label="Nghe đọc luận giải (giọng Đạt Phi)"
            text={`Quẻ ${res.hex.name}${res.bien ? `, biến thành quẻ ${res.bien.name}` : ''}. ${joinStepsText(res.sd.buoc)}`}
          />
        </View>
      ) : null}
    </View>
  );
}

function PracticeMaiHoaSo() {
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
    const lesson = LESSONS.find(l => l.id === sel);
    const prog = lessonProgress[lesson.id] || {};
    return (
      <ScrollView style={styles.screen}>
        <TouchableOpacity style={styles.btn2} onPress={() => setSel(null)}><Text style={styles.btn2Text}>← Quay lại danh sách bài học</Text></TouchableOpacity>
        <Section title={lesson.tieuDe}>
          <Text style={styles.body}>{lesson.gioiThieu}</Text>
          {lesson.muc.map((m, i) => (
            <View key={i} style={{ marginVertical: 4 }}>
              <Text style={styles.bold}>{m.tieuDe}</Text>
              <Text style={styles.body}>{m.noiDung}</Text>
            </View>
          ))}
          {lesson.thucHanh === 'gieo-xu' ? <PracticeGieoXu /> : null}
          {lesson.thucHanh === 'doc-que' ? <PracticeDocQue ttsServer={ttsServer} /> : null}
          {lesson.thucHanh === 'mai-hoa-so' ? <PracticeMaiHoaSo /> : null}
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

function ThemScreen({ birth, updateInfo, checkingUpdate, onCheckUpdate, onOpenUpdate, ttsServer, onSaveTtsServer }) {
  const [ttsInput, setTtsInput] = useState(ttsServer || '');
  const [mucDich, setMucDich] = useState('Khai trương');
  const [namA, setNamA] = useState(''); const [namB, setNamB] = useState('');
  const [ten, setTen] = useState(''); const [net, setNet] = useState('');
  const [namPhongThuy, setNamPhongThuy] = useState(''); const [gioiTinh, setGioiTinh] = useState('nam');
  const qn = C.queNgay(new Date());
  const trach = useMemo(() => C.trachCat(mucDich, new Date(), 30).slice(0, 10), [mucDich]);
  const hop = (parseInt(namA, 10) && parseInt(namB, 10)) ? C.hopTuoi(parseInt(namA, 10), parseInt(namB, 10)) : null;
  const phanTich = ten.trim() ? C.phanTichTen(ten, net.trim() ? net.split(/[,\s]+/).filter(Boolean).map(Number) : null) : null;
  const bd = birthDate(birth);
  const hanhCanBo = bd ? C.batTu(bd, Number(birth.gio) || 12).nhatChu : null;
  const goiY = hanhCanBo ? C.goiYChu(hanhCanBo) : null;
  const mq = parseInt(namPhongThuy, 10) ? C.menhQuai(parseInt(namPhongThuy, 10), gioiTinh) : null;
  return (
    <ScrollView style={styles.screen}>
      <Section title={`Quẻ ngày hôm nay (${fmtDate(new Date())}, ngày ${qn.canChi}, trực ${qn.truc})`}>
        <Text style={styles.body}>Trực là 12 trạng thái của ngày trong lịch cổ (Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế) cho biết ngày hợp làm việc gì.</Text>
        <HexagramView lines={qn.hex.lines} size={0.85} />
        <Text style={styles.body}>Quẻ chủ đạo hôm nay: {qn.hex.name} — {qn.hex.yNghia}. Nên làm: {qn.hex.nenLam}. Nên tránh: {qn.hex.nenTranh}.</Text>
      </Section>
      <Section title="Chọn ngày tốt (trạch cát — chọn ngày lành cho việc quan trọng)">
        <Chips options={['Khai trương', 'Cưới hỏi', 'Động thổ', 'Xuất hành', 'Ký hợp đồng', 'Nhập trạch (về nhà mới)']} value={mucDich} onChange={setMucDich} />
        <Text style={styles.note}>10 ngày tốt nhất trong 30 ngày tới cho việc “{mucDich}” (xếp theo điểm trực ngày + quẻ ngày):</Text>
        {trach.map((t, i) => (
          <Text key={i} style={styles.body}>{fmtDate(t.ngay)} ({t.canChi}, trực {t.truc}) — quẻ {t.que.name}, điểm {t.diem}. Giờ tốt: {t.gioTot}.</Text>
        ))}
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
      </Section>
      <Section title="Giọng đọc Đạt Phi">
        <Text style={styles.body}>App có thể đọc lời luận giải bằng giọng Đạt Phi (giọng nhân bản trong hệ TTS của bạn). Giọng được sinh bởi backend TTS chạy trên máy tính của bạn (app TTS PC, cổng mặc định 8765) — điện thoại phải cùng mạng Wi-Fi hoặc Tailscale với máy đó. Nếu không kết nối được, app báo rõ và vẫn giữ nguyên phần chữ.</Text>
        <Text style={styles.label}>Địa chỉ máy chủ giọng đọc (ví dụ http://192.168.1.10:8765)</Text>
        <TextInput style={styles.input} value={ttsInput} onChangeText={setTtsInput} placeholder="http://192.168.1.10:8765" autoCapitalize="none" autoCorrect={false} />
        <TouchableOpacity style={styles.btn} onPress={() => onSaveTtsServer(normalizeServerUrl(ttsInput))}>
          <Text style={styles.btnText}>Lưu địa chỉ máy chủ</Text>
        </TouchableOpacity>
        {ttsServer ? (
          <ListenButton ttsServer={ttsServer} label="Nghe thử giọng Đạt Phi" text="Xin chào, đây là giọng Đạt Phi. Kinh Dịch giúp bạn hiểu việc đang thay đổi thế nào, để ứng xử cho hợp thời." />
        ) : <Text style={styles.note}>Chưa lưu địa chỉ máy chủ nào.</Text>}
      </Section>
      <Section title="Cập nhật app">
        <Text style={styles.body}>Phiên bản đang dùng: {APP_VERSION}. App tự kiểm tra bản mới mỗi lần mở; bạn cũng có thể kiểm tra thủ công tại đây.</Text>
        {updateInfo && updateInfo.status === 'update' ? (
          <View>
            <Text style={styles.body}>Có bản mới: <Text style={styles.bold}>{updateInfo.remote}</Text>{updateInfo.notes ? ` — ${updateInfo.notes}` : ''}</Text>
            <TouchableOpacity style={styles.btn} onPress={onOpenUpdate}><Text style={styles.btnText}>Tải bản mới {updateInfo.remote}</Text></TouchableOpacity>
            <Text style={styles.note}>{Platform.OS === 'ios' ? 'Bản iOS chưa ký: tải về rồi cài bằng ESign/AltStore như các bản trước.' : 'Tải tệp APK về rồi bấm cài đặt (cho phép cài từ nguồn này nếu máy hỏi).'}</Text>
          </View>
        ) : null}
        {updateInfo && updateInfo.status === 'latest' ? <Text style={styles.body}>Bạn đang dùng bản mới nhất.</Text> : null}
        {updateInfo && updateInfo.status === 'error' ? <Text style={styles.body}>{updateInfo.message}</Text> : null}
        <TouchableOpacity style={styles.btn2} onPress={onCheckUpdate} disabled={checkingUpdate}>
          <Text style={styles.btn2Text}>{checkingUpdate ? 'Đang kiểm tra...' : 'Kiểm tra bản mới'}</Text>
        </TouchableOpacity>
      </Section>
      <Section title="Nguồn tham khảo">
        <Text style={styles.body}>Kinh văn cổ (64 quẻ, quẻ từ, hào từ) trích từ sách Kinh Dịch Trọn Bộ (Ngô Tất Tố dịch) — văn bản cổ thuộc phạm vi công cộng. Toàn bộ lời luận trong app do app tự soạn bằng tiếng Việt đời thường, tham khảo thêm: Kinh Dịch Đoán 384 Quẻ, Mai Hoa Dịch Số, Tăng Sang Bốc Dịch, Bát Tự Nhập Môn, Chiêm Tinh Học Cơ Bản, Sơ Lược Cơ Bản Về Thần Số Học (thư mục TÀI LIỆU TAROT trên Drive). Nội dung chỉ để tham khảo, không thay thế tư vấn chuyên môn về sức khỏe, pháp lý hay tài chính.</Text>
      </Section>
    </ScrollView>
  );
}

export default function App() {
  const [tab, setTab] = useState('Lập quẻ');
  const [birth, setBirth] = useState({ ngay: '', gio: '12', noi: 'Hà Nội' });
  const [history, setHistory] = useState([]);
  const [lessonProgress, setLessonProgress] = useState({});
  const [ttsServer, setTtsServer] = useState('');
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  async function runUpdateCheck() {
    setCheckingUpdate(true);
    try {
      const r = await checkForUpdate({ platform: Platform.OS === 'ios' ? 'ios' : 'android' });
      setUpdateInfo(r);
    } catch (e) {
      setUpdateInfo({ status: 'error', current: APP_VERSION, message: 'Không kiểm tra được bản mới. Hãy kiểm tra mạng rồi thử lại.' });
    } finally {
      setCheckingUpdate(false);
    }
  }
  function openUpdate() {
    if (updateInfo && updateInfo.url) {
      Linking.openURL(updateInfo.url).catch(() => Alert.alert('Không mở được link tải', 'Hãy thử lại sau hoặc vào mục Thêm → Cập nhật app.'));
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
      } catch (e) {}
      runUpdateCheck();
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
  async function saveTtsServer(url) {
    setTtsServer(url);
    try { await AsyncStorage.setItem(TTS_SERVER_KEY, url); } catch (e) {}
    Alert.alert('Đã lưu', url ? `Máy chủ giọng đọc: ${url}` : 'Đã xóa địa chỉ máy chủ giọng đọc.');
  }
  const tabs = ['Lập quẻ', 'Tra cứu', 'Học', 'Xem sao', 'Bát tự', 'Lịch sử', 'Thêm'];
  return (
    <View style={{ flex: 1, backgroundColor: '#f7f3ea' }}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Kinh Dịch Xem Mệnh</Text>
        <Text style={styles.subtitle}>Lập quẻ • Học Kinh Dịch • Xem sao • Bát tự — v{APP_VERSION}</Text>
      </View>
      {updateInfo && updateInfo.status === 'update' ? (
        <TouchableOpacity style={styles.updateBanner} onPress={openUpdate}>
          <Text style={styles.updateBannerText}>Có bản mới {updateInfo.remote} — bấm để tải về</Text>
        </TouchableOpacity>
      ) : null}
      <View style={{ flex: 1 }}>
        {tab === 'Lập quẻ' ? <LapQueScreen birth={birth} saveHistory={saveHistory} ttsServer={ttsServer} /> : null}
        {tab === 'Tra cứu' ? <TraCuuScreen ttsServer={ttsServer} /> : null}
        {tab === 'Học' ? <HocScreen lessonProgress={lessonProgress} setLessonProgress={setLessonProgress} ttsServer={ttsServer} /> : null}
        {tab === 'Xem sao' ? <XemSaoScreen birth={birth} setBirth={updateBirth} /> : null}
        {tab === 'Bát tự' ? <BatTuScreen birth={birth} setBirth={updateBirth} /> : null}
        {tab === 'Lịch sử' ? <LichSuScreen history={history} setHistory={setHistory} ttsServer={ttsServer} /> : null}
        {tab === 'Thêm' ? <ThemScreen birth={birth} updateInfo={updateInfo} checkingUpdate={checkingUpdate} onCheckUpdate={runUpdateCheck} onOpenUpdate={openUpdate} ttsServer={ttsServer} onSaveTtsServer={saveTtsServer} /> : null}
      </View>
      <View style={styles.tabBar}>
        {tabs.map(t => (
          <TouchableOpacity key={t} style={styles.tabBtn} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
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
  tabBar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#ddd', paddingBottom: 18, paddingTop: 8 },
  tabBtn: { flex: 1, alignItems: 'center' },
  tabText: { fontSize: 12, color: '#888' },
  tabTextOn: { color: '#8b1a1a', fontWeight: 'bold' },
  updateBanner: { backgroundColor: '#1e7d32', paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  updateBannerText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  quizOpt: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginVertical: 3, backgroundColor: '#fff' },
  quizRight: { borderColor: '#1e7d32', backgroundColor: '#e8f5e9' },
  quizWrong: { borderColor: '#c0392b', backgroundColor: '#fdecea' },
});
