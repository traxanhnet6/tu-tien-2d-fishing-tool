// Sinh src/lib/audioAssets.js từ tools/texts.json: bản đồ id -> tệp mp3 đóng gói.
// Chạy: node tools/gen-audio-assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const items = JSON.parse(fs.readFileSync(path.join(root, 'tools/texts.json'), 'utf8'));

const lines = [];
lines.push('// Audio giọng Đạt Phi sinh sẵn, đóng gói trong app (nghe offline, không cần mạng/backend).');
lines.push('// Tệp này sinh tự động bởi tools/gen-audio-assets.mjs — đừng sửa tay.');
lines.push('');
lines.push('export const AUDIO_ASSETS = {');
for (const x of items) {
  lines.push(`  '${x.id}': require('../../assets/audio/${x.id}.mp3'),`);
}
lines.push('};');
lines.push('');
lines.push('// 8 chủ đề luận quẻ, thứ tự khớp CHU_DE_GOC trong core.js và tools/extract-texts.mjs.');
lines.push("export const TOPICS = ['Tổng quan', 'Công việc', 'Tài lộc', 'Tình duyên', 'Sức khỏe', 'Học tập - thi cử', 'Đi xa - xuất hành', 'Kiện tụng - tranh chấp'];");
lines.push('');
lines.push('export function hexAudioId(n) {');
lines.push("  return `que-${String(n).padStart(2, '0')}`;");
lines.push('}');
lines.push('');
lines.push('// i: chỉ số bài học trong LESSONS (0-based).');
lines.push('export function lessonAudioId(i) {');
lines.push('  return `bai-${i + 1}`;');
lines.push('}');
lines.push('');
lines.push('export function topicAudioId(n, topic) {');
lines.push('  const ci = TOPICS.indexOf(topic);');
lines.push('  if (ci < 0) return null;');
lines.push("  return `chude-${String(n).padStart(2, '0')}-${ci}`;");
lines.push('}');
lines.push('');
lines.push('// Danh sách nguồn phát đóng gói cho các id (bỏ qua id không có trong app).');
lines.push('export function bundledSources(ids) {');
lines.push('  if (!Array.isArray(ids)) return [];');
lines.push('  return ids.map(id => AUDIO_ASSETS[id]).filter(Boolean);');
lines.push('}');
lines.push('');
lines.push('export function hasBundledAudio(ids) {');
lines.push('  return bundledSources(ids).length > 0 && bundledSources(ids).length === (ids || []).filter(Boolean).length;');
lines.push('}');
lines.push('');

fs.writeFileSync(path.join(root, 'src/lib/audioAssets.js'), lines.join('\n'));
console.log(`audioAssets.js: ${items.length} assets`);
