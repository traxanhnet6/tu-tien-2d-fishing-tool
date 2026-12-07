import 'dart:io';
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:path_provider/path_provider.dart';

import '../models/intonation.dart';
import 'context_emphasis.dart';
import 'vieneu_engine.dart';
import 'vieneu_voice_store.dart';
import 'wav_writer.dart';

/// Doc van ban bang giong VieNeu TRUC TIEP tren may (ONNX Runtime Mobile).
///
/// Pipeline: text tieng Viet → [phonemize] (G2P Dart: vietnamese_g2p.dart)
/// → [VieNeuEngine] (text_encoder → duration → Euler → decoder)
/// → waveform 24 kHz → phat qua audioplayers / ghi file WAV.
///
/// [phonemize] duoc truyen vao tu ngoai (ham `phonemize` cua
/// `VietnameseG2p`) de service nay khong phu thuoc truc tiep vao
/// file G2P — de test va de doi G2P sau nay.
///
/// Luu y:
/// - Model (~139 MB) DONG GOI SAN trong APK (assets/model/): lan dau mo
///   app, [installBundledModel] giai nen ra documents/models/vieneu-nano
///   roi doc offline hoan toan, khong can mang. Neu model chua san sang,
///   [isModelReady] tra false. Giai nen chay tung file, ghi qua file tam
///   roi doi ten (khong de file do dang), bao tien do qua [onProgress]
///   de giao dien hien trang thai thay vi treo im.
// - Giong: [VieNeuVoiceStore] — toan bo 2.011 giong dong goi san trong
///   assets/voices/.
/// - Toc do doc: `tone.rate` × [rateMultiplier] (mac dinh he so chung
///   0,85 — xem AppSettings) → `speed` cua engine. speed < 1 doc cham
///   hon (thoi luong = exp(logS)/speed). `tone.pitch`/`tone.volume`:
///   ap dung hau xu ly (pitch-shift don gian chua ho tro — hien chi ap
///   volume).
class VieNeuTtsService {
  /// Ham chuyen text → phoneme IPA (vd `VietnameseG2p.phonemize`).
  /// Co the null khi chi can kiem tra/cai dat model (khong can G2P);
  /// [synthesize] se bao loi ro neu thieu.
  final String Function(String text)? phonemize;

  final VieNeuEngine _engine = VieNeuEngine();
  final VieNeuVoiceStore _voices = VieNeuVoiceStore();
  final AudioPlayer _player = AudioPlayer();

  bool _ready = false;
  bool _stopped = false;

  VieNeuTtsService({this.phonemize});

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
  /// Ghi qua file tam + doi ten de khong de lai file do dang neu app bi
  /// tat giua chung. Bao tien do qua [onProgress] (ten file, so file
  /// xong, tong so file). Loi tung file nem ra kem ten file de hien ro.
  Future<void> installBundledModel({
    void Function(String file, int done, int total)? onProgress,
  }) async {
    if (await isModelReady) {
      onProgress?.call('', _bundledModelFiles.length,
          _bundledModelFiles.length);
      return;
    }
    final dir = await modelDir;
    await dir.create(recursive: true);
    var done = 0;
    for (final name in _bundledModelFiles) {
      final out = File('${dir.path}/$name');
      try {
        final data = await rootBundle.load('assets/model/$name');
        if (await out.exists() &&
            await out.length() == data.lengthInBytes) {
          done++;
          onProgress?.call(name, done, _bundledModelFiles.length);
          continue;
        }
        // Ghi file tam roi doi ten (nguyen tu) — neu chet giua chung
        // thi file dich van thieu, lan sau ghi lai tu dau.
        final tmp = File('${dir.path}/$name.tmp');
        await tmp.writeAsBytes(data.buffer.asUint8List(), flush: true);
        await tmp.rename(out.path);
      } catch (e) {
        throw StateError('Không giải nén được model "$name": $e');
      }
      done++;
      onProgress?.call(name, done, _bundledModelFiles.length);
    }
  }

  /// Nap model (goi 1 lan khi mo app / truoc khi doc).
  /// Tu giai nen model dong goi san neu chua co. Tra false neu van thieu.
  /// Loi nap engine (vd thieu kernel ONNX tren may) nem ra StateError
  /// co thong bao ro thay vi crash im.
  Future<bool> init({
    void Function(String file, int done, int total)? onProgress,
  }) async {
    if (_ready && _engine.isLoaded) return true;
    final dir = await modelDir;
    if (!await isModelReady) {
      await installBundledModel(onProgress: onProgress);
    }
    if (!await isModelReady) return false;
    try {
      await _engine.load(modelDir: dir.path);
    } catch (e) {
      throw StateError('Không nạp được model VieNeu: $e');
    }
    _ready = _engine.isLoaded;
    return _ready;
  }

  /// Doc 1 doan bang giong [voiceName] + ngu dieu [tone]. Tra ve khi doc xong.
  /// [rateMultiplier] la he so toc do chung (mac dinh 1.0; app truyen
  /// AppSettings.speechRate ~0,85 de doc cham hon).
  /// [contextEmphasis]: bat nhan nha theo ngu canh (mac dinh true) —
  /// tat thi doc deu nhu cac ban truoc 1.0.4.
  Future<void> speak(
    String text,
    String voiceName,
    Intonation tone, {
    double rateMultiplier = 1.0,
    bool contextEmphasis = true,
  }) async {
    if (!await init()) {
      throw StateError('Model VieNeu chưa sẵn sàng.');
    }
    final voice = await _voices.load(voiceName);
    if (voice == null) {
      throw StateError('Giọng "$voiceName" chưa sẵn sàng.');
    }
    _stopped = false;
    final wav = await synthesize(text, voice, tone,
        rateMultiplier: rateMultiplier, contextEmphasis: contextEmphasis);
    if (_stopped || wav.isEmpty) return;
    // Ghi file tam roi phat (audioplayers phat file de hon phat bytes).
    final tmp = await _tempWav();
    await WavWriter.writeFloat32(tmp.path, wav);
    await _player.play(DeviceFileSource(tmp.path));
    await _player.onPlayerComplete.first;
  }

  /// Tong hop 1 doan thanh waveform (khong phat). Dung chung cho
  /// speak() va synthesizeToFile().
  /// Neu [contextEmphasis] bat: tach text thanh khoi kem nhan nha
  /// (cau hoi cham + nghi dai, cam than nhanh nhe, ...) — moi khoi doc
  /// voi toc do rieng roi nghi theo khoi. Tat: tach cau nhu cu, toc do
  /// deu, nghi 500ms giua cac cau.
  Future<Float32List> synthesize(
    String text,
    VieNeuVoiceData voice,
    Intonation tone, {
    double rateMultiplier = 1.0,
    bool contextEmphasis = true,
  }) async {
    final ph = phonemize;
    if (ph == null) {
      throw StateError('Chưa nạp bộ chuyển âm tiếng Việt (G2P).');
    }
    if (!await init()) {
      throw StateError('Model VieNeu chưa sẵn sàng.');
    }
    final baseSpeed = (tone.rate * rateMultiplier).clamp(0.5, 1.5).toDouble();
    // 24 kHz: 1ms = 24 mau am im lang.
    const samplesPerMs = 24;
    final chunks = ContextEmphasis.analyze(text, enabled: contextEmphasis);
    final out = <double>[];
    for (final chunk in chunks) {
      if (_stopped) break;
      final phones = ph(chunk.text);
      if (phones.trim().isEmpty) continue;
      final speed =
          (baseSpeed * chunk.rateFactor).clamp(0.5, 1.5).toDouble();
      final wav = await _engine.synthesizeChunk(
        phones,
        voice.speakerEmb,
        voice.style,
        speed: speed,
      );
      out.addAll(wav.map((e) => e * tone.volume));
      // Nghi sau khoi (mac dinh 500ms nhu hanh vi cu).
      out.addAll(
          List<double>.filled(chunk.pauseMs * samplesPerMs, 0.0));
    }
    return Float32List.fromList(out);
  }

  /// Xuat 1 doan thanh file WAV. Tra ve duong dan file.
  Future<String> synthesizeToFile(
    String text,
    String voiceName,
    Intonation tone,
    String outPath, {
    double rateMultiplier = 1.0,
    bool contextEmphasis = true,
  }) async {
    if (!await init()) {
      throw StateError('Model VieNeu chưa sẵn sàng.');
    }
    final voice = await _voices.load(voiceName);
    if (voice == null) {
      throw StateError('Giọng "$voiceName" chưa sẵn sàng.');
    }
    _stopped = false;
    final wav = await synthesize(text, voice, tone,
        rateMultiplier: rateMultiplier, contextEmphasis: contextEmphasis);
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

  Future<File> _tempWav() async {
    final tmp = await getTemporaryDirectory();
    return File(
        '${tmp.path}/vieneu-play-${DateTime.now().millisecondsSinceEpoch}.wav');
  }
}
