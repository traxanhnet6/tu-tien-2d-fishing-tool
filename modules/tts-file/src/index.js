import { requireNativeModule } from 'expo-modules-core';

const TtsFile = requireNativeModule('TtsFile');

// synthesize(text, outPath, rate) -> Promise<{path, durationSec, sampleRate}>
export async function synthesize(text, outPath, rate = 1.0) {
  return TtsFile.synthesize(text, outPath, rate);
}

// Trả về true nếu máy có giọng tiếng Việt offline.
export async function hasVietnameseVoice() {
  return TtsFile.hasVietnameseVoice();
}

export default TtsFile;
