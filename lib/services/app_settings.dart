import 'package:shared_preferences/shared_preferences.dart';
/// Cai dat doc van ban — luu ben tren may (SharedPreferences).
///
/// - [speechRate]: he so toc do doc chung, nhan voi rate cua preset ngu
///   dieu (0.5–1.5). Mac dinh 0,85 — cham hon mac dinh 1.0 cua ban 1.0.1
///   vi Bui phan nan giong VieNeu doc qua nhanh (10:09 2026-12-07).
/// - [engine]: 'vieneu' (doc bang VieNeu Nano tren may, mac dinh) hoac
///   'system' (TTS he thong cua may).
/// - [defaultVoice]: ten giong VieNeu dung khi vai chua gan giong rieng.
///   Mac dinh 'Minh Quân' — giong Viet co trong danh muc 2.011 giong.
class AppSettings {
  static const String _kRate = 'docvanban_speech_rate';
  static const String _kEngine = 'docvanban_engine';
  static const String _kVoice = 'docvanban_default_voice';
  static const String _kEmphasis = 'docvanban_context_emphasis';

  static const double defaultRate = 0.85;
  static const double minRate = 0.5;
  static const double maxRate = 1.5;
  static const String defaultVoice = 'Minh Quân';

  double speechRate;
  String engine; // 'vieneu' | 'system'
  String defaultVoiceName;

  /// Nhan nha theo ngu canh khi doc bang VieNeu (1.0.4): cau hoi cham +
  /// nghi dai, cam than nhanh nhe, doi thoai cham, dau luoc nghi dai.
  /// Mac dinh bat. Tat thi doc nhu cu (toc do deu, nghi 500ms).
  bool contextEmphasis;

  AppSettings({
    this.speechRate = defaultRate,
    this.engine = 'vieneu',
    this.defaultVoiceName = defaultVoice,
    this.contextEmphasis = true,
  });

  bool get useVieNeu => engine == 'vieneu';

  static double clampRate(double v) =>
      v.clamp(minRate, maxRate).toDouble();

  /// Nhan xet ngan cho muc toc do (hien trong UI).
  static String rateLabel(double v) {
    if (v < 0.7) return 'Rất chậm';
    if (v < 0.9) return 'Chậm';
    if (v <= 1.05) return 'Bình thường';
    if (v <= 1.25) return 'Nhanh';
    return 'Rất nhanh';
  }

  static Future<AppSettings> load() async {
    final prefs = await SharedPreferences.getInstance();
    final rate = prefs.getDouble(_kRate) ?? defaultRate;
    return AppSettings(
      speechRate: clampRate(rate),
      engine: prefs.getString(_kEngine) ?? 'vieneu',
      defaultVoiceName: prefs.getString(_kVoice) ?? defaultVoice,
      contextEmphasis: prefs.getBool(_kEmphasis) ?? true,
    );
  }

  Future<void> save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setDouble(_kRate, speechRate);
    await prefs.setString(_kEngine, engine);
    await prefs.setString(_kVoice, defaultVoiceName);
    await prefs.setBool(_kEmphasis, contextEmphasis);
  }
}
