import { requireNativeModule } from 'expo-modules-core';

const VideoEncoder = requireNativeModule('VideoEncoder');

// encode(framesDir, fps, width, height, segmentsJson, outPath)
// segmentsJson: chuỗi JSON [{path, startMs}] — các đoạn WAV đặt theo mốc thời gian.
// Trả về Promise<{path, sizeBytes}>
export async function encode(framesDir, fps, width, height, segmentsJson, outPath) {
  return VideoEncoder.encode(framesDir, fps, width, height, segmentsJson, outPath);
}

export default VideoEncoder;
