import { requireNativeModule } from 'expo-modules-core';

const VieneuTts = requireNativeModule('VieneuTts');

// init(modelDir, dictPath) -> {ok, voices:[id...]}
export async function init(modelDir, dictPath) {
  return VieneuTts.init(modelDir, dictPath);
}
export async function isReady() {
  return VieneuTts.isReady();
}
export async function normalize(text, puncNorm = false) {
  return VieneuTts.normalize(text, puncNorm);
}
export async function phonemize(text, puncNorm = true) {
  return VieneuTts.phonemize(text, puncNorm);
}
export async function puncNorm(text) {
  return VieneuTts.puncNorm(text);
}
// synthesizeChunk(phonemes, voiceId, outPath, steps, cfg, sway) -> {path, durationSec, sampleRate}
export async function synthesizeChunk(phonemes, voiceId, outPath, steps = 8, cfg = 3.0, sway = -1.0) {
  return VieneuTts.synthesizeChunk(phonemes, voiceId, outPath, steps, cfg, sway);
}
// joinWavs(paths, silencesMs, outPath) -> {path, durationSec, sampleRate}
export async function joinWavs(paths, silencesMs, outPath) {
  return VieneuTts.joinWavs(JSON.stringify(paths), JSON.stringify(silencesMs), outPath);
}
export async function release() {
  return VieneuTts.release();
}

export default VieneuTts;
