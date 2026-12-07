import 'package:flutter_test/flutter_test.dart';
import 'package:doc_van_ban/services/vietnamese_g2p.dart';

/// Hoi quy loi Bui gap 2026-12-07: doc van ban chua so phien ban
/// "1.0.2" lam app nem FormatException "Invalid radix-10 number
/// (at character 1)" — G2P roi xuong _parseIntPart("1.0") roi
/// _readDigits(".") -> int.parse('.').
/// Chay bang: flutter test test/vietnamese_g2p_test.dart
void main() {
  test('so phien ban X.Y.Z khong nem FormatException', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final g2p = await VietnameseG2p.load();
    for (final text in [
      'Phiên bản 1.0.2',
      'bản 1.0.0 mới nhất',
      'tool v2.1.38 đã đẩy live',
      'docvanban-v1.0.2',
      '10.5.2.1',
      '0.0.1',
    ]) {
      final out = g2p.phonemize(text);
      expect(out, isNotEmpty, reason: 'phonemize("$text") rong');
    }
  });

  test('van ban Bui doc hom 2026-12-07: URL + phien ban + toc do', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final g2p = await VietnameseG2p.load();
    const text =
        'APK Đọc văn bản traxanhnet 1.0.2 xong: '
        'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/docvanban-v1.0.2/app-release.apk '
        'Giọng Alex Deep Clear and Steady tốc độ đọc 0.85x';
    final out = g2p.phonemize(text);
    expect(out, isNotEmpty);
  });

  test('so thuong van doc dung (khong hoi quy)', () async {
    TestWidgetsFlutterBinding.ensureInitialized();
    final g2p = await VietnameseG2p.load();
    for (final text in [
      '0.85 lần',
      '1.000.000 đồng',
      '3,14',
      '204 MB',
      'ngày 7 tháng 12 năm 2026',
    ]) {
      final out = g2p.phonemize(text);
      expect(out, isNotEmpty, reason: 'phonemize("$text") rong');
    }
  });
}
