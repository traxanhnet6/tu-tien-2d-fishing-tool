import 'package:flutter_test/flutter_test.dart';
import 'package:doc_van_ban/services/context_emphasis.dart';

/// Test don vi cho nhan nha theo ngu canh (1.0.4).
/// Ham tinh, khong can model/G2P — chay bang: flutter test test/context_emphasis_test.dart
void main() {
  test('cau hoi doc cham hon, nghi dai hon cau ke', () {
    final q = ContextEmphasis.analyze('Anh đi đâu vậy?');
    expect(q, hasLength(1));
    expect(q.first.rateFactor, lessThan(1.0));
    expect(q.first.pauseMs, greaterThan(500));

    final plain = ContextEmphasis.analyze('Anh đi về nhà.');
    expect(plain.first.rateFactor, 1.0);
    expect(plain.first.pauseMs, 500);
  });

  test('cau cam than doc nhanh nhe, dau luoc doc cham va nghi dai nhat', () {
    final exc = ContextEmphasis.analyze('Tuyệt vời quá!');
    expect(exc.first.rateFactor, greaterThan(1.0));

    final ellipsis = ContextEmphasis.analyze('Anh ngập ngừng...');
    expect(ellipsis.first.rateFactor, lessThan(0.92));
    expect(ellipsis.first.pauseMs, greaterThanOrEqualTo(800));
  });

  test('doi thoai trong ngoac kep doc cham hon loi ke', () {
    final chunks = ContextEmphasis.analyze(
        'Chàng bước tới. "Nàng chờ ta lâu chưa?" Chàng mỉm cười.');
    expect(chunks, hasLength(3));
    expect(chunks[1].rateFactor, lessThan(1.0));
    expect(chunks[0].rateFactor, 1.0);
    expect(chunks[2].rateFactor, 1.0);
  });

  test('tat tinh nang tra ve 1 khoi duy nhat, toc do goc', () {
    final chunks = ContextEmphasis.analyze(
      'Anh đi đâu vậy? Tuyệt vời quá! Anh ngập ngừng...',
      enabled: false,
    );
    expect(chunks, hasLength(1));
    expect(chunks.first.rateFactor, 1.0);
    expect(chunks.first.pauseMs, 500);
  });

  test('text rong tra ve rong; he so toc do luon trong 0.85-1.10', () {
    expect(ContextEmphasis.analyze('   '), isEmpty);
    expect(ContextEmphasis.analyze(''), isEmpty);
    final chunks = ContextEmphasis.analyze(
        'Anh đi đâu? Tuyệt quá! Ồ, thật sao... "Chờ ta nhé." Xong.');
    for (final c in chunks) {
      expect(c.rateFactor, greaterThanOrEqualTo(0.85));
      expect(c.rateFactor, lessThanOrEqualTo(1.10));
      expect(c.pauseMs, greaterThan(0));
      expect(c.text, isNotEmpty);
    }
  });
}
