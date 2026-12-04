// Nghe đọc lời luận giải bằng giọng Đạt Phi qua backend TTS của Bui
// (app TTS PC chạy trên máy của Bui, cổng mặc định 8765 — API:
//  POST /api/synthesize {text, voice, fmt} -> {job}
//  GET  /api/job/<id> -> {status, step, done, total, file}
//  GET  /audio/<job>/<file> -> tệp âm thanh).
// Điện thoại phải cùng mạng LAN (hoặc Tailscale) với máy chạy backend.
// Không với tới backend thì trả lỗi rõ ràng, phần chữ trong app vẫn giữ nguyên.

export const DAT_PHI_VOICE_ID = 'dat-phi';
export const TTS_MAX_CHARS = 4000;

// Làm sạch văn bản trước khi đọc: bỏ ký tự đánh dấu, gộp khoảng trắng, cắt bớt nếu quá dài.
export function cleanTextForSpeech(text) {
  let s = String(text || '')
    .replace(/[*_#>`~]/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length > TTS_MAX_CHARS) s = s.slice(0, TTS_MAX_CHARS);
  return s;
}

export function buildSynthesizePayload(text, voiceId = DAT_PHI_VOICE_ID) {
  return { text: cleanTextForSpeech(text), voice: voiceId, fmt: 'mp3' };
}

// Ghép các bước suy diễn thành một đoạn văn để đọc liền mạch.
export function joinStepsText(buoc) {
  if (!Array.isArray(buoc)) return '';
  return buoc.map(b => `${b.tieuDe}. ${b.noiDung}`).join(' ');
}

export function normalizeServerUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

const sleepDefault = ms => new Promise(r => setTimeout(r, ms));

// Gửi văn bản lên backend, chờ sinh xong, trả URL tệp âm thanh.
// Trả về { status:'ok', url } hoặc { status:'error', message }.
export async function synthesizeAndGetAudioUrl({
  serverUrl,
  text,
  voiceId = DAT_PHI_VOICE_ID,
  fetchFn,
  sleepFn = sleepDefault,
  pollMs = 2000,
  maxPolls = 90,
  onProgress,
} = {}) {
  const base = normalizeServerUrl(serverUrl);
  if (!base) {
    return { status: 'error', message: 'Chưa nhập địa chỉ máy chủ giọng đọc. Hãy vào mục Thêm → Giọng đọc Đạt Phi để nhập (ví dụ http://192.168.1.10:8765).' };
  }
  const payload = buildSynthesizePayload(text, voiceId);
  if (!payload.text) return { status: 'error', message: 'Chưa có nội dung để đọc.' };
  const doFetch = fetchFn || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return { status: 'error', message: 'Thiết bị không hỗ trợ tải dữ liệu.' };
  try {
    const res = await doFetch(`${base}/api/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res || res.ok === false) {
      return { status: 'error', message: 'Máy chủ giọng đọc trả lỗi khi nhận yêu cầu. Hãy kiểm tra backend TTS đã chạy chưa.' };
    }
    const data = typeof res.json === 'function' ? await res.json() : JSON.parse(await res.text());
    const jobId = data && data.job;
    if (!jobId) return { status: 'error', message: 'Máy chủ giọng đọc không trả mã công việc.' };
    for (let i = 0; i < maxPolls; i++) {
      await sleepFn(pollMs);
      const jr = await doFetch(`${base}/api/job/${jobId}`);
      if (!jr || jr.ok === false) continue;
      const job = typeof jr.json === 'function' ? await jr.json() : JSON.parse(await jr.text());
      if (onProgress && job.step) onProgress(job.step);
      if (job.status === 'done' && job.file) {
        return { status: 'ok', url: `${base}/audio/${jobId}/${job.file}` };
      }
      if (job.status === 'error') {
        return { status: 'error', message: `Máy chủ giọng đọc báo lỗi: ${job.error || 'không rõ'}` };
      }
    }
    return { status: 'error', message: 'Chờ sinh giọng quá lâu (hơn 3 phút). Hãy thử lại với đoạn ngắn hơn.' };
  } catch (e) {
    return { status: 'error', message: 'Không kết nối được máy chủ giọng đọc. Kiểm tra: backend TTS trên máy của bạn đã chạy chưa, điện thoại có cùng mạng Wi-Fi (hoặc Tailscale) với máy đó không, địa chỉ đã đúng chưa.' };
  }
}
