import 'dart:io';
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:path_provider/path_provider.dart';

import '../models/intonation.dart';
import 'vieneu_engine.dart';
import 'vieneu_voice_store.dart';
import 'wav_writer.dart';

/// Doc van ban bang giong VieNeu TRUC TIEP tren may (ONNX Runtime Mobile).
///
/// Pipeline: text tieng Viet → [phonemize] (G2P Dart) → [VieNeuEngine]
/// (text_encoder → duration → Euler → decoder) → waveform 24 kHz → phat
/// qua audioplayers / ghi file WAV.
///
/// [phonemize] duoc truyen vao tu ngoai (ham `phonemizeText` trong
/// `vietnamese_g2p.dart`) de service nay khong phu thuoc truc tiep vao
/// file G2P — de test va de doi G2P sau nay.
///
/// Luu y:
/// - Model (~139 MB) DONG GOI SAN trong APK (assets/model/): lan dau mo
///   app, [installBundledModel] giai nen ra documents/models/vieneu-nano
///   roi doc offline hoan toan, khong can mang. Neu model chua san sang,
///   [isModelReady] tra false.
/// - Giong: [VieNeuVoiceStore] — toan bo 2.011 giong dong goi san trong
///   assets/voices/.
/// - Toc do doc: `tone.rate` (0.5–1.5) → `speed` cua engine.
///   `tone.pitch`/`tone.volume`: ap dung hau xu ly (pitch-shift don gian
///   chua ho tro — hien chi ap volume).
class VieNeuTtsService {
  /// Ham chuyen text → phoneme IPA (vd `phonemizeText` tu vietnamese_g2p.dart).
  final String Function(String text) phonemize;

  final VieNeuEngine _engine = VieNeuEngine();
  final VieNeuVoiceStore _voices = VieNeuVoiceStore();
  final AudioPlayer _player = AudioPlayer();

  bool _ready = false;
  bool _stopped = false;

  VieNeuTtsService({required this.phonemize});

  /// Thu muc model tren may (documents/models/vieneu-nano).
  Future<Directory> get modelDir async {
    final docs = await getApplicationDocumentsDirectory();
    return Directory('${docs.path}/models/vieneu-nano');
  }

  /// Model da tai day du (4 file .onnx + config) chua?
  Future<bool> get isModelReady async {
    final dir = await modelDir;
    for (final name in [
      'text_encoder.fp16.onnx',
      'duration_predictor.int8.onnx',
      'vector_estimator.fp16.onnx',
      'codec_decoder.fp16.onnx',
    ]) {
      if (!await File('${dir.path}/$name').exists()) return false;
    }
    return true;
  }

  /// File model dong goi san trong APK (assets/model/).
  static const _bundledModelFiles = [
    'text_encoder.fp16.onnx',
    'duration_predictor.int8.onnx',
    'vector_estimator.fp16.onnx',
    'codec_decoder.fp16.onnx',
    'config.json',
    'constants.npz',
  ];

  /// Giai nen model dong goi san trong APK ra [modelDir] lan dau mo app.
  /// File nao da co va du dung luong thi bo qua (khong ghi lai).
  Future<void> installBundledModel() async {
    if (await isModelReady) return;
    final dir = await modelDir;
    await dir.create(recursive: true);
    for (final name in _bundledModelFiles) {
      final data = await rootBundle.load('assets/model/$name');
      final out = File('${dir.path}/$name');
      if (await out.exists() && await out.length() == data.lengthInBytes) {
        continue;
      }
      await out.writeAsBytes(data.buffer.asUint8List(), flush: true);
    }
  }

  /// Nap model (goi 1 lan khi mo app / truoc khi doc).
  /// Tu giai nen model dong goi san neu chua co. Tra false neu van thieu.
  Future<bool> init() async {
    if (_ready && _engine.isLoaded) return true;
    final dir = await modelDir;
    if (!await isModelReady) {
      await installBundledModel();
    }
    if (!await isModelReady) return false;
    await _engine.load(modelDir: dir.path);
    _ready = _engine.isLoaded;
    return _ready;
  }

  /// Doc 1 doan bang giong [voiceName] + ngu dieu [tone]. Tra ve khi doc xong.
  Future<void> speak(
      String text, String voiceName, Intonation tone) async {
    if (!await init()) {
      throw StateError('Model VieNeu chưa sẵn sàng.');
    }
    final voice = await _voices.load(voiceName);
    if (voice == null) {
      throw StateError('Giọng "$voiceName" chưa sẵn sàng.');
    }
    _stopped = false;
    final wav = await synthesize(text, voice, tone);
    if (_stopped || wav.isEmpty) return;
    // Ghi file tam roi phat (audioplayers phat file de hon phat bytes).
    final tmp = await _tempWav();
    await WavWriter.writeFloat32(tmp.path, wav);
    await _player.play(DeviceFileSource(tmp.path));
    await _player.onPlayerComplete.first;
  }

  /// Tong hop 1 doan thanh waveform (khong phat). Dung chung cho
  /// speak() va synthesizeToFile().
  Future<Float32List> synthesize(
      String text, VieNeuVoiceData voice, Intonation tone) async {
    if (!await init()) {
      throw StateError('Model VieNeu chưa sẵn sàng.');
    }
    final chunks = _splitSentences(text);
    final out = <double>[];
    for (final chunk in chunks) {
      if (_stopped) break;
      final phones = phonemize(chunk);
      if (phones.trim().isEmpty) continue;
      final wav = await _engine.synthesizeChunk(
        phones,
        voice.speakerEmb,
        voice.style,
        speed: tone.rate,
      );
      out.addAll(wav.map((e) => e * tone.volume));
      // Nghi giua cac cau: 0,5s (giong hang V3_GAP_SILENCE sentence).
      out.addAll(List<double>.filled(12000, 0.0));
    }
    return Float32List.fromList(out);
  }

  /// Xuat 1 doan thanh file WAV. Tra ve duong dan file.
  Future<String> synthesizeToFile(
      String text, String voiceName, Intonation tone, String outPath) async {
    if (!await init()) {
      throw StateError('Model VieNeu chưa sẵn sàng.');
    }
    final voice = await _voices.load(voiceName);
    if (voice == null) {
      throw StateError('Giọng "$voiceName" chưa sẵn sàng.');
    }
    _stopped = false;
    final wav = await synthesize(text, voice, tone);
    final file = File(outPath);
    await WavWriter.writeFloat32(file.path, wav);
    return file.path;
  }

  Future<void> stop() async {
    _stopped = true;
    await _player.stop();
  }

  Future<void> dispose() async {
    await _player.dispose();
    _engine.dispose();
  }

  /// Tach text thanh cau (moi cau ≤ ~15s doc — gioi han cua model).
  List<String> _splitSentences(String text) {
    final parts = text
        .split(RegExp(r'(?<=[.!?…])\s+|\n+'))
        .map((s) => s.trim())
        .where((s) => s.isNotEmpty)
        .toList();
    return parts.isEmpty ? [text] : parts;
  }

  Future<File> _tempWav() async {
    final tmp = await getTemporaryDirectory();
    return File(
        '${tmp.path}/vieneu-play-${DateTime.now().millisecondsSinceEpoch}.wav');
  }
}
