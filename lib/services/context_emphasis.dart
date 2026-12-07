/// Nhan nha theo ngu canh — tu soan, don gian, khong phu thuoc thu vien ngoai.
///
/// Phan tich 1 doan van ban tieng Viet thanh cac khoi nho, moi khoi kem
/// he so toc do ([EmphasisChunk.rateFactor]) va thoi gian nghi sau khoi
/// ([EmphasisChunk.pauseMs]) de [VieNeuTtsService] doc co nhan nha hon:
///
/// - Cau hoi (`?`) — doc cham lai chut, nghi dai hon (giong len o cuoi cau).
/// - Cau cam than (`!`, hoac bat dau bang tu cam than nhu "oi", "troi oi",
///   "tuyet voi") — doc nhanh nhe, nhan manh, nghi vua.
/// - Doi thoai trong ngoac kep (`"..."`) — doc cham lai chut de phan biet
///   voi loi ke.
/// - Dau luoc (`...` / `…`) — doc cham han, nghi dai (do du / bo lo).
/// - Cau ke thuong — toc do goc, nghi ngan.
///
/// Gioi han an toan: he so toc do luon nam trong 0.85–1.10 nen khong bao
/// gio lam giong meo hay doc qua cham/nhanh. Tat tinh nang thi tra ve 1
/// khoi duy nhat (toc do goc, nghi 500ms — dung nhu hanh vi cu).
///
/// Khong dung AI/ML, chi dung quy tac tren dau cau + tu khoa — de doc,
/// de test, de tat.
library;

/// 1 khoi van ban kem nhan nha: doc voi toc do [rateFactor] (nhan voi
/// toc do chung) roi nghi [pauseMs] mili-giay truoc khoi tiep theo.
class EmphasisChunk {
  final String text;

  /// He so toc do (0.85–1.10). 1.0 = toc do goc.
  final double rateFactor;

  /// Nghi sau khoi, tinh bang mili-giay.
  final int pauseMs;

  const EmphasisChunk(this.text, this.rateFactor, this.pauseMs);

  @override
  String toString() =>
      'EmphasisChunk(rate=$rateFactor, pause=${pauseMs}ms, text="$text")';
}

/// Bo phan tich ngu canh — ham tinh (pure), khong giu trang thai.
class ContextEmphasis {
  // Tu cam than o dau cau (ca dang co dau lan khong dau, viet thuong).
  static const _exclamWords = <String>{
    'oi',
    'ôi',
    'ooi',
    'chao oi',
    'chao ôi',
    'troi oi',
    'trời ơi',
    'oi troi',
    'ôi trời',
    'tuyet voi',
    'tuyệt vời',
    'hay qua',
    'hay quá',
    'kinh ngac',
    'kinh ngạc',
    'that sao',
    'thật sao',
    'ha',
    'hả',
    'a',
    'à',
    'á',
    'o',
    'ồ',
  };

  static const _defaultPauseMs = 500;
  // Cau dai hon muc nay thi che nho them (model gioi han ~15s/khoi).
  static const _maxChunkChars = 200;

  /// Tach [text] thanh cac khoi kem nhan nha.
  ///
  /// Neu [enabled] = false: tra ve 1 khoi duy nhat, khong doi gi so voi
  /// cach doc cu. Text rong tra ve danh sach rong.
  static List<EmphasisChunk> analyze(String text, {bool enabled = true}) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return const [];
    if (!enabled) {
      return [EmphasisChunk(trimmed, 1.0, _defaultPauseMs)];
    }
    final chunks = <EmphasisChunk>[];
    for (final sentence in _splitSentences(trimmed)) {
      if (sentence.length > _maxChunkChars) {
        final sub = _splitLong(sentence);
        final kind = _classify(sentence);
        for (var i = 0; i < sub.length; i++) {
          final last = i == sub.length - 1;
          chunks.add(EmphasisChunk(
            sub[i],
            kind.rateFactor,
            last ? kind.pauseMs : 350,
          ));
        }
      } else {
        final kind = _classify(sentence);
        chunks.add(EmphasisChunk(sentence, kind.rateFactor, kind.pauseMs));
      }
    }
    return chunks;
  }

  /// Tach thanh cau: cat o dau ket thuc cau (`. ! ? …`) ke ca khi sau
  /// dau cau la ngoac kep dong (`"..."`), hoac o xuong dong. Giu lai dau
  /// cau + ngoac trong khoi. So thap phan (`1.0.2`) khong bi cat vi sau
  /// dau cham la chu so, khong phai khoang trang.
  static List<String> _splitSentences(String text) {
    final out = <String>[];
    var start = 0;
    var i = 0;
    bool isSpace(String c) =>
        c == ' ' || c == '\n' || c == '\r' || c == '\t';
    while (i < text.length) {
      final c = text[i];
      if (c == '.' || c == '!' || c == '?' || c == '…') {
        // '...' la 1 dau ket thuc, gom het cac dau cham lien nhau.
        var j = i;
        if (c == '.') {
          while (j + 1 < text.length && text[j + 1] == '.') {
            j++;
          }
        }
        // Bo qua ngoac kep dong sau dau cau: `?" ` van la het cau.
        var k = j + 1;
        while (k < text.length &&
            (text[k] == '"' || text[k] == '”' || text[k] == "'")) {
          k++;
        }
        if (k >= text.length || isSpace(text[k])) {
          final piece = text.substring(start, k).trim();
          if (piece.isNotEmpty) out.add(piece);
          var n = k;
          while (n < text.length && isSpace(text[n])) {
            n++;
          }
          start = n;
          i = n;
          continue;
        }
        i = j + 1;
        continue;
      }
      if (c == '\n') {
        final piece = text.substring(start, i).trim();
        if (piece.isNotEmpty) out.add(piece);
        var n = i + 1;
        while (n < text.length && isSpace(text[n])) {
          n++;
        }
        start = n;
        i = n;
        continue;
      }
      i++;
    }
    final tail = text.substring(start).trim();
    if (tail.isNotEmpty) out.add(tail);
    return out.isEmpty ? [text] : out;
  }

  /// Che cau dai o dau phay / cham phay / hai cham, giu dau cau.
  static List<String> _splitLong(String sentence) {
    final parts = sentence
        .split(RegExp(r'(?<=[,;:])\s+'))
        .map((s) => s.trim())
        .where((s) => s.isNotEmpty)
        .toList();
    return parts.isEmpty ? [sentence] : parts;
  }

  static _Kind _classify(String sentence) {
    final s = sentence.trim();
    final lower = s.toLowerCase();

    // Dau luoc: ket bang ... hoac … (ke ca "..." trong cau).
    if (s.endsWith('...') || s.endsWith('…') || s.contains('...')) {
      return const _Kind(0.88, 800);
    }
    // Cau hoi.
    if (s.endsWith('?')) return const _Kind(0.92, 650);
    // Cau cam than: dau ! hoac tu cam than o dau cau.
    if (s.endsWith('!')) return const _Kind(1.05, 600);
    for (final w in _exclamWords) {
      if (lower.startsWith('$w ') ||
          lower.startsWith('$w,') ||
          lower == w) {
        return const _Kind(1.05, 600);
      }
    }
    // Doi thoai: cau nam trong (hoac bat dau bang) ngoac kep.
    if ((s.startsWith('"') && s.contains('"', 1)) ||
        (s.startsWith('“') && s.contains('”'))) {
      return const _Kind(0.95, 550);
    }
    // Cau ke thuong.
    return const _Kind(1.0, _defaultPauseMs);
  }
}

/// Nhan nha cua 1 loai cau (noi bo).
class _Kind {
  final double rateFactor;
  final int pauseMs;
  const _Kind(this.rateFactor, this.pauseMs);
}
