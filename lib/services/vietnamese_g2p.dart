import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

/// Chuyen text tieng Viet → chuoi phoneme IPA cho VieNeu.
///
/// Ban port trung thuc sang Dart cua 2 file tham chieu Python trong
/// `lib/services/g2p_work/`:
/// - `ref_normalize.py` — chuan hoa so/ngay/gio/don vi/viet tat/URL…
/// - `ref_g2p.py` — tra dict am tiet, fallback bang luat onset/rhyme,
///   danh van ten chu cai cho token Latin.
/// - `my_phonemize()` trong `evaluate.py` — tach the cam xuc
///   `[cuoi]`/`[tho dai]`/`[hang giong]` (va `<|emotion_N|>`) truoc khi
///   chuan hoa + G2P tung phan, giu dau cau.
///
/// Do chinh xac do duoc tren may (2026-12-07, sea-g2p 0.10.0):
/// - ref Python vs sea-g2p that: 437/439 token (99,54%), 39/41 cau khop
///   tuyet doi (2 cau lech: "sofa", "tube" — xem ghi chu o [_phonemizeWord]).
/// - Bang luat tai tao dict am tiet: 93,78% toan bo, 96,77% tren muc sach.
/// - `ref_normalize` vs Normalizer cua sea-g2p: 211/255 ca (82,75%) —
///   ban Dart nay co y giu nguyen ca cac lech do (la ban dich trung thuc,
///   khong phai ban sua).
///
/// Su dung:
/// ```dart
/// final g2p = await VietnameseG2p.load();
/// final svc = VieNeuTtsService(phonemize: g2p.phonemize);
/// ```
class VietnameseG2p {
  VietnameseG2p._(this._syllables);

  /// Dict am tiet tieng Viet → IPA (17.337 muc, asset
  /// `assets/vi-syllables.json`, do tu sea-g2p qua cum "xin {syl} la").
  final Map<String, String> _syllables;

  /// Nap dict am tiet tu asset. Goi 1 lan khi mo app / truoc khi doc.
  static Future<VietnameseG2p> load() async {
    final raw = await rootBundle.loadString('assets/vi-syllables.json');
    final decoded = jsonDecode(raw) as Map<String, dynamic>;
    return VietnameseG2p._(
      decoded.map((k, v) => MapEntry(k, v as String)),
    );
  }

  // ------------------------------------------------------------------
  // API cong khai: mirror my_phonemize() trong evaluate.py
  // ------------------------------------------------------------------

  /// Text → chuoi IPA (kem dau cau va the `<|emotion_N|>` giu nguyen).
  String phonemize(String text) {
    if (!text.contains('[') && !text.contains('<|emotion_')) {
      return _phonemizeNormalized(_puncNorm(_normalize(text)));
    }
    var out = '';
    for (final part in _splitKeepEmotionTags(text)) {
      if (part.isEmpty) continue;
      String? token;
      if (part.startsWith('[') || part.startsWith('<|')) {
        token = _emotionTagToken(part);
      }
      if (token != null) {
        out = out.isEmpty ? token : '$out $token';
        continue;
      }
      final ph = part.trim().isEmpty
          ? ''
          : _phonemizeNormalized(_normalize(part));
      if (ph.isEmpty) continue;
      if (out.isEmpty) {
        out = ph;
      } else if (_attachingPunct.contains(ph[0])) {
        out += ph;
      } else {
        out += ' $ph';
      }
    }
    return _puncNorm(out);
  }

  /// Tach text thanh phan giu nguyen the cam xuc
  /// (`[..]` hoac `<|emotion_N|>`), nhu `EMOTION_SPLIT_RE.split()` cua Python.
  List<String> _splitKeepEmotionTags(String text) {
    final parts = <String>[];
    var start = 0;
    for (final m in _emotionSplitRe.allMatches(text)) {
      parts.add(text.substring(start, m.start));
      parts.add(m.group(0)!);
      start = m.end;
    }
    parts.add(text.substring(start));
    return parts;
  }

  /// The cam xuc → `<|emotion_N|>`; the khong biet → null (se xu ly nhu
  /// text thuong o [phonemize]).
  String? _emotionTagToken(String tag) {
    final t = tag.trim();
    if (t.startsWith('<|')) return t;
    if (t.length < 2) return null; // khong toi duoc tu _splitKeepEmotionTags
    final inner = t.substring(1, t.length - 1).trim().toLowerCase();
    final k = _emotionTagToK[inner];
    return k != null ? '<|emotion_$k|>' : null;
  }

  // ------------------------------------------------------------------
  // G2P: ref_g2p.py
  // ------------------------------------------------------------------

  /// Mot token da chuan hoa → IPA (co the chua khoang trang khi danh van
  /// chu cai). Thu tu uu tien y nhu Python: dict VI → dict EN → luat
  /// am tiet → danh van chu cai → tra nguyen token.
  String _phonemizeWord(String w) {
    final vi = _syllables[w];
    if (vi != null) return vi;
    final en = _enDict[w];
    if (en != null) return en;
    if (_viWordRe.hasMatch(w)) {
      // Token "nhin nhu" tieng Viet (gom ca token Latin nhu "tube",
      // "sofa" — vi regex VI_WORD chap nhan a-z): thu luat am tiet,
      // khong duoc thi tra nguyen token. Day la ly do 2 cau lech trong
      // evaluate.py (ref tra "tube"/"sofa" tho, sea-g2p doc "tˈuːb"/
      // "sˈoʊfə"); giu nguyen de khop ref.
      return _ruleSyllable(w) ?? w;
    }
    if (_enWordRe.hasMatch(w)) {
      return _spellLetters(w) ?? w;
    }
    return w;
  }

  /// Luat fallback cho 1 am tiet tieng Viet → IPA, hoac null.
  /// (Bang luat khop tu dict do: [_onsetBase] + [_glide] + [_rhyme].)
  String? _ruleSyllable(String syl) {
    final dec = _decompose(syl);
    if (dec == null) return null;
    final core = _rhyme['${dec.rhyme}|${dec.tone}'];
    if (core == null) return null;
    String op;
    if (dec.onset == 'g' && dec.rhyme.startsWith('i')) {
      op = 'z'; // 'gi' doc la /z/ truoc i (gì, gìn…): truong hop dac biet
    } else if (dec.onset == 'qu' && dec.rhyme.startsWith('ô')) {
      op = 'k'; // 'qu' + o: quoc, quom… doc /k/, khong /kw/
    } else {
      final base = _onsetBase[dec.onset];
      if (base == null) return null;
      op = base;
      final glideSet = _glide[dec.onset] ?? _glideUnion;
      if (glideSet.contains(dec.rhyme)) op += 'w';
    }
    return '$opˈ$core';
  }

  /// Danh van ten chu cai tieng Anh (vd "abc" → "ˈeɪ ˌbˈiː ˌsˈiː"):
  /// chu cai cuoi nhan chinh, cac chu truoc nhan phu.
  String? _spellLetters(String token) {
    final parts = <String>[];
    final chars = token.split('');
    for (var i = 0; i < chars.length; i++) {
      var name = _letterNamesIpa[chars[i]];
      if (name == null) return null;
      if (i < chars.length - 1) {
        if (name.contains('ˈ')) {
          name = name.replaceFirst('ˈ', 'ˌ');
        } else {
          name = 'ˌ$name';
        }
      }
      parts.add(name);
    }
    return parts.join(' ');
  }

  /// Tach am tiet thanh (onset, rhyme khong dau, tone 0..5), hoac null
  /// neu khong tach duoc / co qua 1 dau thanh.
  _Decomp? _decompose(String syl) {
    for (final onset in _onsetsByLen) {
      if (syl.startsWith(onset)) {
        final rest = syl.substring(onset.length);
        if (rest.isEmpty) return null;
        final base =
            rest.split('').map((ch) => _stripTone[ch] ?? ch).join();
        var tone = 0;
        var marked = 0;
        for (final ch in rest.split('')) {
          final idx = _toneIdx[ch];
          if (idx != null && idx > 0) {
            tone = idx;
            marked++;
          }
        }
        if (marked > 1) return null;
        return _Decomp(onset, base, tone);
      }
    }
    return null;
  }

  /// Text da chuan hoa → chuoi IPA (ref_g2p.phonemize_normalized).
  String _phonemizeNormalized(String text) {
    var out = '';
    for (final m in _tokenRe.allMatches(text)) {
      final tok = m.group(0)!;
      String ph;
      if (tok.startsWith('<en>')) {
        final inner = tok.substring(4, tok.length - 5);
        final pieces = inner
            .split(' ')
            .where((w) => w.isNotEmpty)
            .map(_phonemizeWord)
            .where((p) => p.isNotEmpty)
            .toList();
        ph = pieces.join(' ');
      } else if (tok.split('').every(_punctOnly.contains)) {
        // Token chi la dau cau: dinh kem vao truoc, khong them khoang trang.
        out += tok;
        continue;
      } else {
        final pm = _trailingPunctRe.firstMatch(tok);
        if (pm != null) {
          ph = _phonemizeWord(pm.group(1)!) + pm.group(2)!;
        } else {
          ph = _phonemizeWord(tok);
        }
      }
      if (ph.isEmpty) continue;
      if (out.isEmpty) {
        out = ph;
      } else if (',.!?;:…'.contains(ph[0])) {
        out += ph;
      } else {
        out += ' $ph';
      }
    }
    return out;
  }

  // ------------------------------------------------------------------
  // Chuan hoa: ref_normalize.py (ban dich tung dong)
  // ------------------------------------------------------------------

  /// Chuan hoa text kieu sea-g2p (khong ep dau cau cuoi cau).
  /// Xem them [_puncNorm] — sea-g2p goi normalize(punc_norm=True).
  String _normalize(String text) {
    if (text.isEmpty) return '';
    // Ngoac ( ... ) / [ ... ] / { ... } -> ', ...,' (dau phay thua
    // duoc don o cuoi).
    String bracket(String s, RegExp re) => s.replaceAllMapped(re, (m) {
          final inner = m.group(1)!.trim();
          return inner.isEmpty ? '' : ', $inner, ';
        });
    text = bracket(text, RegExp(r'\(([^()]*)\)'));
    text = bracket(text, RegExp(r'\[([^\[\]]*)\]'));
    text = bracket(text, RegExp(r'\{([^{}]*)\}'));
    // Tach camelCase: lower->Upper, va acronym->Word (XMLHttp -> XML Http).
    text = _splitCamel(text);
    // Bo dau ngoac kep.
    text = text.replaceAll(RegExp("[\"“”‘’']"), '');
    // Bo ky tu roi (DROP).
    text = text.split('').where((c) => !_drop.contains(c)).join();
    // Dau ba cham -> '.'
    text = text.replaceAll('...', '.').replaceAll('…', '.');
    // Dau hai cham / cham phay (khong phai phan cua gio) -> ','
    text = _colonToComma(text);
    text = text.replaceAll(';', ', ');
    // Tach token + mo rong tung token.
    final rawTokens =
        text.trim().isEmpty ? <String>[] : text.trim().split(_wsRe);
    final outTokens = <String>[];
    var prevLower = '';
    var prevOrig = '';
    for (var i = 0; i < rawTokens.length; i++) {
      final tok = rawTokens[i];
      var lead = '';
      var core = tok;
      var trail = '';
      final lm = _leadPunctRe.firstMatch(tok);
      if (lm != null) {
        lead = lm.group(1)!;
        core = lm.group(2)!;
      }
      final tm = _trailingPunctRe.firstMatch(core);
      if (tm != null && core.isNotEmpty) {
        core = tm.group(1)!;
        trail = tm.group(2)!;
      }
      if (lead.isNotEmpty) outTokens.add(lead);
      if (core.isNotEmpty) {
        final nxt = i + 1 < rawTokens.length
            ? rawTokens[i + 1].toLowerCase()
            : '';
        var exp;
        try {
          exp = _expandToken(core, prevLower, prevOrig);
        } catch (_) {
          // Luoi an toan cuoi: 1 token lac khong duoc phep lam chet ca
          // cau doc — roi ve token goc (vd token so dang la "1.0.2"
          // tung nem FormatException, Bui gap 2026-12-07).
          exp = core.toLowerCase();
        }
        // So tran dai (7+ chu so) + tu don vi dung sau -> doc gop nhom.
        if (_bareIntRe.hasMatch(core) &&
            core.length >= 7 &&
            _unitTriggers.contains(nxt)) {
          exp = _readIntegerBig(BigInt.parse(core));
        }
        outTokens.add(exp);
        prevLower = core.toLowerCase();
        prevOrig = core;
      }
      if (trail.isNotEmpty) outTokens.add(trail);
    }
    var s = outTokens.join(' ');
    // Don dep khoang trang + dau cau.
    s = s.replaceAll(_wsRe, ' ');
    s = s.replaceAllMapped(
        RegExp(r'\s+([,.!?])'), (m) => m.group(1)!);
    s = s.replaceAll(RegExp(r',\s*,'), ',');
    s = s.replaceAll(RegExp(r'^,\s*'), '');
    s = s.replaceAll(RegExp(r',\s*$'), '');
    s = s.replaceAll(_wsRe, ' ').trim();
    // Viet thuong (giu nguyen the <en>...</en>).
    final parts = <String>[];
    var rest = s;
    while (true) {
      final idx = rest.indexOf('<en>');
      if (idx < 0) {
        parts.add(rest.toLowerCase());
        break;
      }
      parts.add(rest.substring(0, idx).toLowerCase());
      final end = rest.indexOf('</en>', idx);
      if (end < 0) {
        parts.add(rest.substring(idx).toLowerCase());
        break;
      }
      parts.add(rest.substring(idx, end + 5));
      rest = rest.substring(end + 5);
    }
    return parts.join();
  }

  /// Ep dau cau cuoi cau kieu sea-g2p punc_norm.
  String _puncNorm(String text) {
    if (text.isEmpty || text.trim().isEmpty) return text;
    final words = text.trim().split(_wsRe);
    var s = text.trim();
    if (words.length < 5) {
      return s.replaceAll(RegExp(r'[,.!?;:…]+$'), '') + '.';
    }
    if ('.!?'.contains(s[s.length - 1])) return s;
    return s.replaceAll(RegExp(r'[,.!?;:…]+$'), '') + '.';
  }

  /// Tach camelCase (dung isUpper/isLower kieu Python de khong tach
  /// nham nguyen am co dau tieng Viet nhu 'tháng').
  String _splitCamel(String text) {
    final out = StringBuffer();
    for (var i = 0; i < text.length; i++) {
      final c = text[i];
      if (_isUpper(c) && i > 0) {
        final prev = text[i - 1];
        final nxt = i + 1 < text.length ? text[i + 1] : '';
        if (_isLower(prev) ||
            (_isUpper(prev) && nxt.isNotEmpty && _isLower(nxt))) {
          out.write(' ');
        }
      }
      out.write(c);
    }
    return out.toString();
  }

  /// ':' -> ', ' tru khi ke so (gio "9:30" giu nguyen).
  /// Python dung lookbehind `(?<!\d):(?!\d)` — Dart RegExp khong co
  /// lookbehind nen viet vong lap tay.
  String _colonToComma(String text) {
    final out = StringBuffer();
    for (var i = 0; i < text.length; i++) {
      final c = text[i];
      if (c == ':' &&
          (i == 0 || !_isDigit(text[i - 1])) &&
          (i + 1 >= text.length || !_isDigit(text[i + 1]))) {
        out.write(', ');
      } else {
        out.write(c);
      }
    }
    return out.toString();
  }

  bool _isUpper(String c) =>
      c != c.toLowerCase() && c == c.toUpperCase();
  bool _isLower(String c) =>
      c != c.toUpperCase() && c == c.toLowerCase();
  bool _isDigit(String c) => c.codeUnitAt(0) >= 0x30 &&
      c.codeUnitAt(0) <= 0x39;

  // --- doc so ---

  String _readTensUnits(int t, int u) {
    if (t == 1) {
      var s = 'mười';
      if (u == 5) {
        s += ' lăm';
      } else if (u != 0) {
        s += ' ${_digits[u]}';
      }
      return s;
    }
    var s = '${_digits[t]} mươi';
    if (u == 1) {
      s += ' mốt';
    } else if (u == 5) {
      s += ' lăm';
    } else if (u != 0) {
      s += ' ${_digits[u]}';
    }
    return s;
  }

  /// Doc 1 nhom 3 chu so. Nhom khong phai dau tien co tram = 0 thi
  /// them "không trăm"; "lẻ" chi khi tram > 0 va chuc = 0.
  String _readGroup(int n, bool leading) {
    if (n == 0) return '';
    final h = n ~/ 100, t = (n ~/ 10) % 10, u = n % 10;
    if (h == 0 && !leading) {
      if (t == 0) {
        return u != 0 ? 'không trăm lẻ ${_digits[u]}' : 'không trăm';
      }
      return 'không trăm ${_readTensUnits(t, u)}';
    }
    if (h == 0) {
      if (t == 0) return _digits[u];
      return _readTensUnits(t, u);
    }
    final parts = <String>['${_digits[h]} trăm'];
    if (t == 0) {
      if (u != 0) parts.add('lẻ ${_digits[u]}');
    } else {
      parts.add(_readTensUnits(t, u));
    }
    return parts.join(' ');
  }

  String _scale(int p) {
    if (p == 0) return '';
    if (p < 3) return ['', 'nghìn', 'triệu'][p];
    final cycles = p ~/ 3, rem = p % 3;
    final pre = rem == 1 ? 'nghìn ' : rem == 2 ? 'triệu ' : '';
    return pre +
        'tỷ' +
        (cycles > 1 ? List.filled(cycles - 1, ' tỷ').join() : '');
  }

  /// Doc so nguyen (Python doc so lon tuy y — Dart dung BigInt o day
  /// de giu dung hanh vi do; cac cho goi thuong truyen int nho).
  String _readInteger(int n) => _readIntegerBig(BigInt.from(n));

  String _readIntegerBig(BigInt n) {
    if (n == BigInt.zero) return 'không';
    final groups = <int>[];
    var m = n;
    final thousand = BigInt.from(1000);
    while (m > BigInt.zero) {
      groups.add((m % thousand).toInt());
      m ~/= thousand;
    }
    final parts = <String>[];
    for (var i = groups.length - 1; i >= 0; i--) {
      final g = _readGroup(groups[i], i == groups.length - 1);
      if (g.isEmpty) continue;
      final sc = _scale(i);
      parts.add(sc.isEmpty ? g : '$g $sc');
    }
    return parts.join(' ');
  }

  /// Doc token so nguyen dai tuy y; qua lon cho int 64-bit thi doc
  /// tung chu so (le thap phan so voi Python — chi gap o so > 18 chu so).
  String _readIntegerToken(String s) {
    final n = BigInt.tryParse(s);
    return n == null ? _readDigits(s) : _readIntegerBig(n);
  }

  /// Doc tung chu so. Bo qua ky tu khong phai chu so (vd dau '.' lac
  /// trong "1.0") thay vi nem FormatException — 1 token lac khong
  /// duoc phep lam chet ca cau doc (loi Bui gap 2026-12-07: token
  /// phien ban "1.0.2" roi xuong day voi dau '.').
  String _readDigits(String s) {
    final ds = s.split('').where(_isDigit).toList();
    if (ds.isEmpty) return '';
    return ds.map((c) => _digits[int.parse(c)]).join(' ');
  }

  /// Doc chuoi chu so phan thap phan: cat so 0 cuoi; '5' -> 'lăm' neu
  /// la chu so cuoi va chu so truoc no khac 0. Tra null neu rong.
  String? _readFracDigits(String s) {
    // Chi giu chu so — phong token lac chua ky tu khac.
    s = s.split('').where(_isDigit).join('').replaceAll(RegExp(r'0+$'), '');
    if (s.isEmpty) return null;
    final out = <String>[];
    for (var i = 0; i < s.length; i++) {
      final c = s[i];
      if (c == '5' && i == s.length - 1 && i > 0 && s[i - 1] != '0') {
        out.add('lăm');
      } else {
        out.add(_digits[int.parse(c)]);
      }
    }
    return out.join(' ');
  }

  /// Phan nguyen cua so thap phan: cat so 0 dau; toan 0 -> 'không' lap.
  /// Neu phan nguyen con chua dau phan cach (vd "1.0" trong token
  /// phien ban "1.0.2") thi doc tung nhom noi bang "cham"/"phay" thay
  /// vi parse ca chuoi thanh int (tung gay FormatException).
  String _parseIntPart(String s) {
    if (s.contains('.') || s.contains(',')) {
      final groups =
          s.split(RegExp(r'[.,]')).where((g) => g.isNotEmpty).toList();
      if (groups.isEmpty) return 'không';
      final sep = s.contains('.') ? 'chấm' : 'phẩy';
      return groups.map(_readIntegerToken).join(' $sep ');
    }
    final t = s.replaceAll(RegExp(r'^0+'), '');
    if (t.isEmpty) return List.filled(s.length, 'không').join(' ');
    return _readIntegerToken(t);
  }

  /// Dung nghia Python `set(s) == {'0'}`: s khac rong va moi ky tu la '0'.
  bool _allZero(String s) =>
      s.isNotEmpty && s.split('').every((c) => c == '0');
  bool _notAllZero(String s) => !_allZero(s);

  /// Doc token so thuan (chu so, '.', ',') → tu, hoac null neu khong
  /// phai token so.
  String? _readNumberToken(String tok) {
    if (!RegExp(r'^[0-9][0-9.,]*$').hasMatch(tok)) return null;
    if (!tok.contains('.') && !tok.contains(',')) {
      // So nguyen tran.
      if (tok.length > 1 && tok.startsWith('0')) return _readDigits(tok);
      if (tok.length >= 7) return _readDigits(tok);
      return _readInteger(int.parse(tok));
    }
    // So nguyen gop nhom (1.000.000, 12.345.678, 1,234,567): moi nhom
    // sau nhom dau co dung 3 chu so, it nhat 3 nhom.
    if (RegExp(r'^\d{1,3}([.,]\d{3}){2,}$').hasMatch(tok)) {
      final digitsOnly = tok.replaceAll('.', '').replaceAll(',', '');
      if (_allZero(digitsOnly)) return _readDigits(digitsOnly);
      final vals = tok.split(RegExp(r'[.,]')).map(int.parse).toList();
      final parts = <String>[];
      final ng = vals.length;
      for (var i = 0; i < vals.length; i++) {
        final g = _readGroup(vals[i], i == 0);
        if (g.isEmpty) continue;
        final sc = _scale(ng - 1 - i);
        parts.add(sc.isEmpty ? g : '$g $sc');
      }
      return parts.join(' ');
    }
    // So phien ban / so nhieu dau phan cach (1.0.2, 2.1.38): doc tung
    // nhom noi bang "cham" (dau .) hoac "phay" (dau ,). Truoc day
    // token dang nay roi xuong _parseIntPart("1.0") -> FormatException
    // "Invalid radix-10 number (at character 1)" lam chet ca cau doc
    // (Bui gap 2026-12-07 khi doc bao cao chua "1.0.2").
    if (RegExp(r'^\d+([.,]\d+){2,}$').hasMatch(tok)) {
      final groups = tok.split(RegExp(r'[.,]'));
      final sepWord = tok.contains('.') ? 'chấm' : 'phẩy';
      return groups.map(_readIntegerToken).join(' $sepWord ');
    }
    // Tim dau phan cach cuoi cung.
    final lastDot = tok.lastIndexOf('.');
    final lastComma = tok.lastIndexOf(',');
    final last = lastDot > lastComma ? lastDot : lastComma;
    final intPart = tok.substring(0, last);
    final fracPart = tok.substring(last + 1);
    final sep = tok[last];
    final intGroups = intPart.split(RegExp(r'[.,]'));
    String? intGrouped;
    if (intGroups.length > 1 &&
        intGroups.sublist(1).every((g) => g.length == 3) &&
        intGroups[0].length >= 1 &&
        intGroups[0].length <= 3) {
      // Phan nguyen gop nhom hang nghin, co ngoai le 0.000.
      if (_allZero(intGroups[0])) {
        return _readDigits(tok.replaceAll('.', '').replaceAll(',', ''));
      }
      final vals = intGroups.map(int.parse).toList();
      final parts = <String>[];
      final ng = vals.length;
      for (var i = 0; i < vals.length; i++) {
        final g = _readGroup(vals[i], i == 0);
        if (g.isEmpty) continue;
        final sc = _scale(ng - 1 - i);
        parts.add(sc.isEmpty ? g : '$g $sc');
      }
      intGrouped = parts.join(' ');
    }
    if (sep == ',' && intGroups.length == 1 && !intPart.contains(',')) {
      // 1 dau phay: so thap phan phay.
      if (_allZero(fracPart)) {
        return intPart.isNotEmpty ? _parseIntPart(intPart) : 'không';
      }
      final frac = _readFracDigits(fracPart);
      final base = intPart.isNotEmpty ? _parseIntPart(intPart) : 'không';
      return frac != null ? '$base phẩy $frac' : base;
    }
    if (sep == '.' && intGroups.length == 1 && !intPart.contains('.')) {
      // 1 dau cham: thap phan cham hoac hang nghin.
      if (fracPart.length == 3 && _notAllZero(intPart)) {
        // Hang nghin: 1.000 -> 'một nghìn'.
        final ip = int.tryParse(intPart), fp = int.tryParse(fracPart);
        if (ip != null && fp != null) {
          return _readInteger(ip * 1000 + fp);
        }
        // So qua lon cho int 64-bit: roi xuong doc thap phan ben duoi
        // (le so voi Python — chi gap o so > 18 chu so).
      }
      if (_allZero(fracPart) && _allZero(intPart)) {
        return _readDigits(tok.replaceAll('.', ''));
      }
      final frac = _readFracDigits(fracPart);
      final base = intPart.isNotEmpty ? _parseIntPart(intPart) : 'không';
      return frac != null ? '$base chấm $frac' : base;
    }
    // Tron dau phan cach hoac phan nguyen nhieu nhom.
    if (intGrouped != null) {
      final frac = _readFracDigits(fracPart);
      if (frac == null) return intGrouped;
      final word = sep == ',' ? 'phẩy' : 'chấm';
      return '$intGrouped $word $frac';
    }
    // Fallback: thap phan theo dau phan cach cuoi.
    final frac = _readFracDigits(fracPart);
    final base = intPart.isNotEmpty ? _parseIntPart(intPart) : 'không';
    final word = sep == ',' ? 'phẩy' : 'chấm';
    return frac != null ? '$base $word $frac' : base;
  }

  String _readNumberTokenOrDigits(String s) =>
      _readNumberToken(s) ?? s;

  /// So gan don vi: doc gop nhom ca khi so tran dai 7+ chu so.
  String? _readNumberWithUnit(String num) {
    final r = _readNumberToken(num);
    if (r == null) return null;
    if (RegExp(r'^[0-9]+$').hasMatch(num) && num.length >= 7) {
      return _readIntegerBig(BigInt.parse(num));
    }
    return r;
  }

  bool _isDate(int d, int m, int y) =>
      d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1000 && y <= 2999;

  /// Mo rong 1 token (tach theo khoang trang) → tu da chuan hoa.
  String _expandToken(String tok, String prevLower, String prevOrig) {
    // --- viet tat (key khong phan biet hoa/thuong) ---
    final up = tok.toUpperCase();
    if (_abbrev.containsKey(up)) return _abbrev[up]!;
    final low = tok.toLowerCase();
    if (_brands.containsKey(low)) return _brands[low]!;
    // --- URL / email ---
    if (tok.contains('@') ||
        tok.startsWith('www.') ||
        tok.startsWith('http')) {
      return _expandUrlEmail(tok);
    }
    // --- ngay D/M/YYYY, YYYY-MM-DD ---
    var m = _dateRe.firstMatch(tok);
    if (m != null) {
      final d = int.parse(m.group(1)!);
      final mo = int.parse(m.group(2)!);
      final y = int.parse(m.group(3)!);
      if (_isDate(d, mo, y)) {
        return 'ngày ${_readInteger(d)} tháng ${_readInteger(mo)} '
            'năm ${_readInteger(y)}';
      }
    }
    m = _isoDateRe.firstMatch(tok);
    if (m != null) {
      final y = int.parse(m.group(1)!);
      final mo = int.parse(m.group(2)!);
      final d = int.parse(m.group(3)!);
      if (_isDate(d, mo, y)) {
        return 'ngày ${_readInteger(d)} tháng ${_readInteger(mo)} '
            'năm ${_readInteger(y)}';
      }
    }
    // --- thang/nam M/YYYY hoac M.YYYY ---
    m = _monthYearRe.firstMatch(tok);
    if (m != null && int.parse(m.group(1)!) >= 1 &&
        int.parse(m.group(1)!) <= 12) {
      return 'tháng ${_readInteger(int.parse(m.group(1)!))} '
          'năm ${_readInteger(int.parse(m.group(2)!))}';
    }
    // --- gio H:MM(:SS) ---
    m = _timeRe.firstMatch(tok);
    if (m != null) {
      final h = int.parse(m.group(1)!);
      final mi = int.parse(m.group(2)!);
      final ss = m.group(3);
      if (mi <= 59) {
        if (h <= 23) {
          var s = '${_readInteger(h)} giờ ${_readInteger(mi)} phút';
          if (ss != null) s += ' ${_readInteger(int.parse(ss))} giây';
          return s;
        }
        // H >= 24: khoang thoi gian MM:SS.
        return '${_readInteger(h)} phút ${_readInteger(mi)} giây';
      }
      // Phut khong hop le -> roi xuong ti le ben duoi.
    }
    // --- NhMM(pSS)? ---
    m = _hourMinRe.firstMatch(tok);
    if (m != null) {
      final h = int.parse(m.group(1)!);
      var s = '${_readInteger(h)} giờ';
      if (m.group(2) != null) {
        s += ' ${_readInteger(int.parse(m.group(2)!))} phút';
      }
      if (m.group(3) != null) {
        s += ' ${_readInteger(int.parse(m.group(3)!))} giây';
      }
      return s;
    }
    // --- so gan don vi/tien te ---
    m = _numUnitRe.firstMatch(tok);
    if (m != null) {
      final num = m.group(1)!;
      final unit = m.group(2)!.toLowerCase();
      String? uw;
      if (unit == 'đ') {
        uw = 'đồng';
      } else if (unit == '\$') {
        uw = '<en>u s d</en>';
      } else if (unit == '€') {
        uw = 'euro';
      } else if (unit == '¥') {
        uw = 'yên';
      } else if (unit == '£') {
        uw = 'pound';
      } else if (unit == '%') {
        uw = 'phần trăm';
      } else if (unit == '°c' || unit == '℃') {
        uw = 'độ xê';
      } else {
        uw = _units[unit];
      }
      if (uw != null) {
        final numw = _readNumberWithUnit(num);
        return numw != null ? '$numw $uw' : low;
      }
    }
    // --- phan so a/b, ti le a:b ---
    m = _fractionRe.firstMatch(tok);
    if (m != null) {
      return '${_readIntegerToken(m.group(1)!)} trên '
          '${_readIntegerToken(m.group(2)!)}';
    }
    m = _ratioRe.firstMatch(tok);
    if (m != null) {
      return '${_readIntegerToken(m.group(1)!)} trên '
          '${_readIntegerToken(m.group(2)!)}';
    }
    // --- khoang a-b / a–b / a—b ---
    m = _rangeRe.firstMatch(tok);
    if (m != null) {
      return '${_readNumberTokenOrDigits(m.group(1)!)} đến '
          '${_readNumberTokenOrDigits(m.group(2)!)}';
    }
    // --- dau am/duong ---
    if (tok.startsWith('-') && tok.length > 1 && _isDigit(tok[1])) {
      // Dau tru roi truoc so thap phan phay (quirk cua sea-g2p).
      if (_negCommaRe.hasMatch(tok)) {
        return _expandToken(tok.substring(1), prevLower, prevOrig);
      }
      return 'âm ${_expandToken(tok.substring(1), prevLower, prevOrig)}';
    }
    if (tok.startsWith('+') && tok.length > 1 && _isDigit(tok[1])) {
      return 'cộng ${_expandToken(tok.substring(1), prevLower, prevOrig)}';
    }
    // --- so co toan tu ben trong: 1+1=2, 2x3, 2^3, 10÷2 ---
    // ('x' chi la toan tu khi nam giua 2 chu so, nen 'box2' khong bi dong.)
    if ((_operatorRe.hasMatch(tok) ||
            _xOperatorRe.hasMatch(tok)) &&
        _digitRe.hasMatch(tok)) {
      return _expandOperators(tok);
    }
    // --- YYYY/MM/DD (khong phai ngay) -> chuoi ti le ---
    m = _ymdSlashRe.firstMatch(tok);
    if (m != null) {
      return m
          .groups([1, 2, 3])
          .map((g) => _readIntegerToken(g!))
          .join(' trên ');
    }
    // --- so thuan ---
    final r = _readNumberToken(tok);
    if (r != null) {
      // Truong hop so tran dai + don vi dung sau do caller xu ly.
      return r;
    }
    // --- chu + so: chuoi letter/digit runs ---
    if (_digitRe.hasMatch(tok) && _letterRe.hasMatch(tok)) {
      return _expandAlnum(tok);
    }
    // --- don vi / tien te dung rieng ---
    if (_units.containsKey(low)) return _units[low]!;
    if (low == 'usd') return '<en>u s d</en>';
    if (low == 'vnd') return 'việt nam đồng';
    if (low == 'eur') return 'euro';
    if (low == 'đồng') return 'đồng';
    // --- 1 chu cai ---
    if (tok.length == 1 && _letterNamesVi.containsKey(low)) {
      return _letterNamesVi[low]!;
    }
    // --- so La Ma sau tu khoa / ten rieng viet hoa ---
    if (_romanRe.hasMatch(tok)) {
      if (_romanKeywords.contains(prevLower) ||
          (prevOrig.isNotEmpty &&
              _isUpper(prevOrig[0]) &&
              prevOrig.length > 1)) {
        final v = _romanValue(tok);
        if (v != null) return _readInteger(v);
      }
      return low;
    }
    // --- so thu tu: thứ/hạng + 1 -> nhất ---
    if (tok == '1' && (prevLower == 'thứ' || prevLower == 'hạng')) {
      return 'nhất';
    }
    // --- ky hieu ---
    if (_symbols.containsKey(tok)) return _symbols[tok]!;
    return low;
  }

  /// Tach bieu thuc so co toan tu, mo rong so/chu, dich toan tu.
  String _expandOperators(String tok) {
    final out = <String>[];
    for (final part in _splitKeepDelims(tok, _operatorSplitRe)) {
      if (part.isEmpty) continue;
      if (part == '+') {
        out.add('cộng');
      } else if (part == '×' || part == 'x' || part == 'X') {
        out.add('nhân');
      } else if (part == '÷') {
        out.add('chia');
      } else if (part == '^') {
        out.add('mũ');
      } else if (part == '=') {
        out.add('bằng');
      } else if (_bareIntRe.hasMatch(part)) {
        out.add(_readNumberToken(part) ?? part);
      } else if (part.length == 1 &&
          _letterNamesVi.containsKey(part.toLowerCase())) {
        out.add(_letterNamesVi[part.toLowerCase()]!);
      } else {
        out.add(part.toLowerCase());
      }
    }
    return out.join(' ');
  }

  /// Tach token chu+so thanh cac run chu cai / run chu so roi mo rong.
  String _expandAlnum(String tok) {
    final runs = _alnumRunRe
        .allMatches(tok)
        .map((m) => m.group(0)!)
        .toList();
    final out = <String>[];
    for (var i = 0; i < runs.length; i++) {
      final run = runs[i];
      if (_bareIntRe.hasMatch(run)) {
        final prev = i > 0 ? runs[i - 1] : '';
        if (i == 1 &&
            prev.length == 1 &&
            !run.startsWith('0') &&
            run.length <= 6) {
          out.add(_readInteger(int.parse(run)));
        } else if (run.length > 1 && run.startsWith('0')) {
          out.add(_readDigits(run));
        } else if (run.length >= 7) {
          out.add(_readDigits(run));
        } else {
          // Python: read_digits(run) if len(run) > 1 or True else ... —
          // 'or True' lam nhanh nay luon la read_digits.
          out.add(_readDigits(run));
        }
      } else {
        if (run.length == 1) {
          out.add(_letterNamesVi[run.toLowerCase()] ?? run.toLowerCase());
        } else if (run == run.toUpperCase()) {
          // Chuoi viet hoa: doc ten tung chu cai.
          out.add(run
              .split('')
              .map((c) =>
                  _letterNamesVi[c.toLowerCase()] ?? c.toLowerCase())
              .join(' '));
        } else {
          out.add(run.toLowerCase());
        }
      }
    }
    return out.join(' ');
  }

  /// URL / email → cach doc: bo scheme, 'local at domain dot ...'.
  String _expandUrlEmail(String tok) {
    final t = tok.replaceAll(
        RegExp(r'^https?://', caseSensitive: false), '');
    if (t.contains('@')) {
      final at = t.indexOf('@');
      final local = t.substring(0, at);
      final domain = t.substring(at + 1);
      final lp = local.length == 1
          ? '<en>${local.toLowerCase()}</en>'
          : local.toLowerCase();
      final dp = domain.toLowerCase().split('.').join(' dot ');
      return '$lp at $dp';
    }
    final trimmed = t.replaceAll(RegExp(r'/+$'), '');
    final parts = trimmed
        .split(RegExp(r'[./]'))
        .where((p) => p.isNotEmpty)
        .toList();
    return parts.join(' dot ');
  }

  int? _romanValue(String s) {
    const vals = {
      'I': 1,
      'V': 5,
      'X': 10,
      'L': 50,
      'C': 100,
      'D': 500,
      'M': 1000,
    };
    var total = 0;
    var prev = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      final v = vals[s[i]]!;
      if (v < prev) {
        total -= v;
      } else {
        total += v;
      }
      if (v > prev) prev = v;
    }
    return total > 0 && total < 4000 ? total : null;
  }

  /// Tach chuoi theo regex giu lai ca dau phan cach (nhu re.split
  /// voi nhom capture cua Python — String.split cua Dart khong giu).
  List<String> _splitKeepDelims(String s, RegExp delim) {
    final out = <String>[];
    var start = 0;
    for (final m in delim.allMatches(s)) {
      out.add(s.substring(start, m.start));
      out.add(m.group(0)!);
      start = m.end;
    }
    out.add(s.substring(start));
    return out;
  }

  // ------------------------------------------------------------------
  // Bang tra cuu (tinh)
  // ------------------------------------------------------------------

  static const List<String> _digits = [
    'không', 'một', 'hai', 'ba', 'bốn',
    'năm', 'sáu', 'bảy', 'tám', 'chín',
  ];

  /// Dau thanh theo nguyen am goc: [ngang, huyen, sac, hoi, nga, nang].
  static const Map<String, List<String>> _toneMarks = {
    'a': ['a', 'à', 'á', 'ả', 'ã', 'ạ'],
    'ă': ['ă', 'ằ', 'ắ', 'ẳ', 'ẵ', 'ặ'],
    'â': ['â', 'ầ', 'ấ', 'ẩ', 'ẫ', 'ậ'],
    'e': ['e', 'è', 'é', 'ẻ', 'ẽ', 'ẹ'],
    'ê': ['ê', 'ề', 'ế', 'ể', 'ễ', 'ệ'],
    'i': ['i', 'ì', 'í', 'ỉ', 'ĩ', 'ị'],
    'o': ['o', 'ò', 'ó', 'ỏ', 'õ', 'ọ'],
    'ô': ['ô', 'ồ', 'ố', 'ổ', 'ỗ', 'ộ'],
    'ơ': ['ơ', 'ờ', 'ớ', 'ở', 'ỡ', 'ợ'],
    'u': ['u', 'ù', 'ú', 'ủ', 'ũ', 'ụ'],
    'ư': ['ư', 'ừ', 'ứ', 'ử', 'ữ', 'ự'],
    'y': ['y', 'ỳ', 'ý', 'ỷ', 'ỹ', 'ỵ'],
  };

  static final Map<String, int> _toneIdx = _buildToneIdx();
  static final Map<String, String> _stripTone = _buildStripTone();

  static Map<String, int> _buildToneIdx() {
    final m = <String, int>{};
    _toneMarks.forEach((_, marks) {
      for (var i = 0; i < marks.length; i++) {
        m[marks[i]] = i;
      }
    });
    return m;
  }

  static Map<String, String> _buildStripTone() {
    final m = <String, String>{};
    _toneMarks.forEach((base, marks) {
      for (var i = 1; i < marks.length; i++) {
        m[marks[i]] = base;
      }
    });
    return m;
  }

  static const List<String> _onsets = [
    '', 'b', 'c', 'ch', 'd', 'đ', 'g', 'gh', 'gi', 'h', 'k', 'kh',
    'l', 'm', 'n', 'ng', 'ngh', 'nh', 'p', 'ph', 'qu', 'r', 's',
    't', 'th', 'tr', 'v', 'x',
  ];

  /// Onset xep theo do dai giam dan de [_decompose] an prefix dai nhat
  /// truoc ('ngh' truoc 'ng' truoc 'n'). Thu tu giua cac onset cung
  /// do dai khong anh huong (chi toi da 1 onset cung do dai khop).
  static final List<String> _onsetsByLen = [..._onsets]
    ..sort((a, b) => b.length.compareTo(a.length));

  /// Ten chu cai tieng Viet (dung khi chuan hoa: 'b' -> 'bê').
  static const Map<String, String> _letterNamesVi = {
    'a': 'a', 'b': 'bê', 'c': 'xê', 'd': 'đê', 'e': 'e', 'f': 'ép',
    'g': 'gờ', 'h': 'hát', 'i': 'i', 'j': 'giây', 'k': 'ca', 'l': 'lờ',
    'm': 'mờ', 'n': 'nờ', 'o': 'ô', 'p': 'phê', 'q': 'qui', 'r': 'rờ',
    's': 'ét', 't': 'tê', 'u': 'u', 'v': 'vê', 'w': 'vê kép', 'x': 'ích',
    'y': 'y', 'z': 'dét', 'đ': 'đê',
  };

  /// Ten chu cai tieng Anh dang IPA (dung khi danh van: 'b' -> "bˈiː").
  static const Map<String, String> _letterNamesIpa = {
    'a': 'ˈeɪ', 'b': 'bˈiː', 'c': 'sˈiː', 'd': 'dˈiː', 'e': 'ˈiː',
    'f': 'ˈɛf', 'g': 'dʒˈiː', 'h': 'ˈeɪtʃ', 'i': 'ˈaɪ', 'j': 'dʒˈeɪ',
    'k': 'kˈeɪ', 'l': 'ˈɛl', 'm': 'ˈɛm', 'n': 'ˈɛn', 'o': 'ˈoʊ',
    'p': 'pˈiː', 'q': 'kjˈuː', 'r': 'ˈɑːɹ', 's': 'ˈɛs', 't': 'tˈiː',
    'u': 'jˈuː', 'v': 'vˈiː', 'w': 'ˈdʌbəljuː', 'x': 'ˈɛks',
    'y': 'wˈaɪ', 'z': 'zˈiː',
  };

  static const Map<String, String> _abbrev = {
    'TP.HCM': 'thành phố hồ chí minh', 'TP': 'thành phố',
    'HCM': 'hồ chí minh', 'HN': 'hà nội', 'UBND': 'uỷ ban nhân dân',
    'HĐND': 'hội đồng nhân dân', 'TW': 'trung ương', 'VN': 'việt nam',
    'CSGT': 'cảnh sát giao thông', 'BV': 'bệnh viện',
    'THPT': 'trung học phổ thông', 'THCS': 'trung học cơ sở',
    'ĐH': 'đại học', 'NXB': 'nhà xuất bản',
    'CMND': 'chứng minh nhân dân', 'CCCD': 'căn cước công dân',
    'GPLX': 'giấy phép lái xe', 'BHYT': 'bảo hiểm y tế',
    'BHXH': 'bảo hiểm xã hội', 'TAND': 'tòa án nhân dân',
    'VKSND': 'viện kiểm sát nhân dân', 'BQP': 'bộ quốc phòng',
    'BTC': 'ban tổ chức',
  };

  static const Map<String, String> _brands = {
    'vietcombank': 'việt com bank',
    'viettel': 'việt theo',
  };

  static const Map<String, String> _units = {
    'kg': 'ki lô gam', 'km': 'ki lô mét', 'm': 'mét', 'cm': 'xen ti mét',
    'mm': 'mi li mét', 'g': 'gam', 'mg': 'mi li gam', 'l': 'lít',
    'ml': 'mi li lít', 'ha': 'héc ta', 'm2': 'mét vuông', 'm3': 'mét khối',
    'm²': 'mét bình phương', 'cm2': 'xen ti mét vuông',
    'cm²': 'xen ti mét bình phương', 'km/h': 'ki lô mét trên giờ',
    'm/s': 'mét trên giây', 'kwh': 'ki lô oát giờ', 'kw': 'ki lô oát',
    'mw': 'mê ga oát', 'gw': 'gi ga oát', 'hz': 'héc', 'khz': 'ki lô héc',
    'mhz': 'mê ga héc', 'ghz': 'gi ga héc', 'gb': 'gigabyte',
    'mb': 'megabyte', 'tb': 'terabyte', 'kb': 'kilobyte',
  };

  static final Set<String> _unitTriggers = {
    ..._units.keys,
    'đ', '\$', '€', '¥', '£', '%', 'vnd', 'usd', 'eur', 'w',
  };

  static const Map<String, String> _symbols = {
    '%': 'phần trăm', '@': 'a còng', '#': 'thăng', '&': 'và', '*': 'sao',
    '=': 'bằng', '+': 'cộng', '<': 'nhỏ hơn', '>': 'lớn hơn', '/': 'trên',
    '~': 'khoảng', '°': 'độ', '©': 'bản quyền', '×': 'nhân', '÷': 'chia',
  };

  /// Cac ky tu bi bo thang trong qua trinh chuan hoa (DROP).
  static const Set<String> _drop = {
    '—', '–', '_', '\\', '|', '`', '‰', '§', '®', '™',
    '′', '″', '“', '”', '‘', '’', '"',
  };

  static const Set<String> _romanKeywords = {
    'chương', 'phần', 'tập', 'quyển', 'mục', 'bài', 'kỳ',
    'vòng', 'lớp', 'khóa', 'số', 'lần', 'hạng', 'đợt',
  };

  static const Map<String, int> _emotionTagToK = {
    'chuckle': 1, 'cười': 1, 'cuoi': 1,
    'sigh': 2, 'thở dài': 2, 'tho dai': 2,
    'clear throat': 3, 'hắng giọng': 3, 'hang giong': 3,
  };

  /// Dau cau dinh kem vao truoc (khong them khoang trang) — ATTACHING_PUNCT.
  static const Set<String> _attachingPunct = {
    '.', ',', '!', '?', ';', ':', '…', ')', ']', '}', '"', "'", '’', '”',
  };

  /// Tap ky tu cua token "chi la dau cau" trong [_phonemizeNormalized].
  static const Set<String> _punctOnly = {
    ',', '.', '!', '?', ';', ':', '…', '"', '”', "'", '’', '‘', '`', '´',
    '(', ')', '[', ']', '{', '}',
  };

  // -- Cac bang luat khop tu dict do (sinh tu /tmp — xem g2p_work/): --
    /// Sinh tu /tmp (xem g2p_work/): 575 muc.
  static const Map<String, String> _enDict = {
    'a': 'ɐ',
    'about': 'ɐbˈaʊt',
    'across': 'əkɹˈɑːs',
    'activity': 'æktˈɪvᵻɾi',
    'administration': 'ɐdmˌɪnɪstɹˈeɪʃən',
    'after': 'ˈæftɚ',
    'afternoon': 'ˌæftɚnˈuːn',
    'again': 'ɐɡˈɛn',
    'against': 'ɐɡˈɛnst',
    'agency': 'ˈeɪdʒənsi',
    'air': 'ˈɛɹ',
    'all': 'ˈɔːl',
    'also': 'ˈɔːlsoʊ',
    'america': 'ɐmˈɛɹɪkə',
    'and': 'ænd',
    'android': 'ˈændɹɔɪd',
    'animal': 'ˈænɪməl',
    'another': 'ɐnˈʌðɚ',
    'answer': 'ˈænsɚ',
    'any': 'ˌɛni',
    'anyone': 'ˈɛnɪwˌʌn',
    'app': 'ˈæp',
    'approach': 'ɐpɹˈoʊtʃ',
    'april': 'ˈeɪpɹəl',
    'arrive': 'ɚɹˈaɪv',
    'art': 'ˈɑːɹt',
    'article': 'ˈɑːɹɾɪkəl',
    'artist': 'ˈɑːɹɾɪst',
    'as': 'æz',
    'ask': 'ˈæsk',
    'at': 'æt',
    'august': 'ˈɔːɡəst',
    'author': 'ˈɔːθɚ',
    'available': 'ɐvˈeɪləbəl',
    'away': 'ɐwˈeɪ',
    'baby': 'bˈeɪbi',
    'back': 'bˈæk',
    'bad': 'bˈæd',
    'bank': 'bˈæŋk',
    'be': 'bˈiː',
    'beautiful': 'bjˈuːɾifəl',
    'because': 'bɪkˈʌz',
    'become': 'bɪkˈʌm',
    'bed': 'bˈɛd',
    'before': 'bᵻfˈɔːɹ',
    'begin': 'bɪɡˈɪn',
    'behavior': 'bᵻhˈeɪvjɚ',
    'behind': 'bᵻhˈaɪnd',
    'between': 'bᵻtwˈiːn',
    'beyond': 'bᵻjˈɔnd',
    'big': 'bˈɪɡ',
    'billion': 'bˈɪliən',
    'black': 'blˈæk',
    'blood': 'blˈʌd',
    'blue': 'blˈuː',
    'board': 'bˈɔːɹd',
    'both': 'bˈoʊθ',
    'bright': 'bɹˈaɪt',
    'bring': 'bɹˈɪŋ',
    'brother': 'bɹˈʌðɚ',
    'brown': 'bɹˈaʊn',
    'but': 'bˌʌt',
    'buy': 'bˈaɪ',
    'by': 'bˈaɪ',
    'bye': 'bˈaɪ',
    'call': 'kˈɔːl',
    'camera': 'kˈæmɹə',
    'campaign': 'kæmpˈeɪn',
    'can': 'kˈæn',
    'career': 'kɚɹˈɪɹ',
    'cause': 'kˈɔːz',
    'cent': 'sˈɛnt',
    'central': 'sˈɛntɹəl',
    'century': 'sˈɛntʃɚɹi',
    'certainly': 'sˈɜːʔn̩li',
    'chance': 'tʃˈæns',
    'change': 'tʃˈeɪndʒ',
    'child': 'tʃˈaɪld',
    'chinese': 'tʃaɪnˈiːz',
    'choice': 'tʃˈɔɪs',
    'choose': 'tʃˈuːz',
    'church': 'tʃˈɜːtʃ',
    'close': 'klˈoʊs',
    'closed': 'klˈoʊzd',
    'cold': 'kˈoʊld',
    'college': 'kˈɑːlɪdʒ',
    'color': 'kˈʌlɚ',
    'come': 'kˈʌm',
    'common': 'kˈɑːmən',
    'company': 'kˈʌmpəni',
    'computer': 'kəmpjˈuːɾɚ',
    'concern': 'kənsˈɜːn',
    'condition': 'kəndˈɪʃən',
    'consider': 'kənsˈɪdɚ',
    'continue': 'kəntˈɪnjuː',
    'corona': 'kɔːɹˈoʊnə',
    'cost': 'kˈɔst',
    'could': 'kˈʊd',
    'course': 'kˈɔːɹs',
    'covid': 'kˈɑːvɪd',
    'culture': 'kˈʌltʃɚ',
    'current': 'kˈɜːɹənt',
    'customer': 'kˈʌstəmɚ',
    'dark': 'dˈɑːɹk',
    'daughter': 'dˈɔːɾɚ',
    'day': 'dˈeɪ',
    'dead': 'dˈɛd',
    'deal': 'dˈiːl',
    'decade': 'dˈɛkeɪd',
    'december': 'dᵻsˈɛmbɚ',
    'defense': 'dᵻfˈɛns',
    'despite': 'dᵻspˈaɪt',
    'develop': 'dɪvˈɛləp',
    'die': 'dˈaɪ',
    'difficult': 'dˈɪfɪkəlt',
    'do': 'dˈuː',
    'doctor': 'dˈɑːktɚ',
    'dog': 'dˈɑːɡ',
    'dollar': 'dˈɑːlɚ',
    'down': 'dˈaʊn',
    'dr': 'dˈɑːktɚ',
    'drink': 'dɹˈɪŋk',
    'drop': 'dɹˈɑːp',
    'during': 'dˈʊɹɹɪŋ',
    'each': 'ˈiːtʃ',
    'early': 'ˈɜːli',
    'east': 'ˈiːst',
    'easy': 'ˈiːzi',
    'eat': 'ˈiːt',
    'economy': 'ɪkˈɑːnəmi',
    'education': 'ˌɛdʒuːkˈeɪʃən',
    'eight': 'ˈeɪt',
    'eighteen': 'ˈeɪtiːn',
    'eighty': 'ˈeɪɾi',
    'eleven': 'ᵻlˈɛvən',
    'email': 'ˈiːmeɪl',
    'empty': 'ˈɛmpti',
    'end': 'ˈɛnd',
    'energy': 'ˈɛnɚdʒi',
    'english': 'ˈɪŋɡlɪʃ',
    'enough': 'ɪnˈʌf',
    'enter': 'ˈɛntɚ',
    'euro': 'jˈʊɹɹoʊ',
    'even': 'ˈiːvən',
    'evening': 'ˈiːvnɪŋ',
    'evidence': 'ˈɛvɪdəns',
    'exactly': 'ɛɡzˈæktli',
    'facebook': 'fˈeɪsbʊk',
    'factor': 'fˈæktɚ',
    'false': 'fˈɔls',
    'fast': 'fˈæst',
    'february': 'fˈɛbɹuːˌɛɹi',
    'feel': 'fˈiːl',
    'few': 'fjˈuː',
    'fifteen': 'fˈɪftiːn',
    'fifty': 'fˈɪfti',
    'fight': 'fˈaɪt',
    'fill': 'fˈɪl',
    'film': 'fˈɪlm',
    'find': 'fˈaɪnd',
    'fine': 'fˈaɪn',
    'finish': 'fˈɪnɪʃ',
    'fire': 'fˈaɪɚ',
    'first': 'fˈɜːst',
    'five': 'fˈaɪv',
    'floor': 'flˈɔːɹ',
    'focus': 'fˈoʊkəs',
    'follow': 'fˈɑːloʊ',
    'food': 'fˈuːd',
    'for': 'fɔːɹ',
    'force': 'fˈɔːɹs',
    'foreign': 'fˈɔːɹən',
    'forget': 'fɚɡˈɛt',
    'form': 'fˈɔːɹm',
    'forty': 'fˈɔːɹɾi',
    'four': 'fˈɔːɹ',
    'fourteen': 'fˈɔːɹtiːn',
    'free': 'fɹˈiː',
    'french': 'fɹˈɛntʃ',
    'friday': 'fɹˈaɪdeɪ',
    'from': 'fɹʌm',
    'full': 'fˈʊl',
    'fund': 'fˈʌnd',
    'future': 'fjˈuːtʃɚ',
    'game': 'ɡˈeɪm',
    'general': 'dʒˈɛnɚɹəl',
    'german': 'dʒˈɜːmən',
    'get': 'ɡˈɛt',
    'girl': 'ɡˈɜːl',
    'give': 'ɡˈɪv',
    'go': 'ɡˈoʊ',
    'goal': 'ɡˈoʊl',
    'gold': 'ɡˈoʊld',
    'good': 'ɡˈʊd',
    'google': 'ɡˈuːɡəl',
    'govern': 'ɡˈʌvɚn',
    'grab': 'ɡɹˈæb',
    'gray': 'ɡɹˈeɪ',
    'great': 'ɡɹˈeɪt',
    'green': 'ɡɹˈiːn',
    'grow': 'ɡɹˈoʊ',
    'growth': 'ɡɹˈoʊθ',
    'guy': 'ɡˈaɪ',
    'hair': 'hˈɛɹ',
    'hand': 'hˈænd',
    'hanoi': 'hænˈɔɪ',
    'happen': 'hˈæpən',
    'happy': 'hˈæpi',
    'hate': 'hˈeɪt',
    'have': 'hˈæv',
    'he': 'hiː',
    'health': 'hˈɛlθ',
    'heavy': 'hˈɛvi',
    'hello': 'həlˈoʊ',
    'help': 'hˈɛlp',
    'here': 'hˈɪɹ',
    'hi': 'hˈaɪ',
    'high': 'hˈaɪ',
    'himself': 'hɪmsˈɛlf',
    'history': 'hˈɪstɚɹi',
    'hold': 'hˈoʊld',
    'home': 'hˈoʊm',
    'hospital': 'hˈɑːspɪɾəl',
    'hot': 'hˈɑːt',
    'house': 'hˈaʊs',
    'how': 'hˈaʊ',
    'human': 'hjˈuːmən',
    'hundred': 'hˈʌndɹɪd',
    'husband': 'hˈʌsbənd',
    'i': 'ˈaɪ',
    'identity': 'aɪdˈɛntᵻɾi',
    'if': 'ɪf',
    'in': 'ˈɪn',
    'increase': 'ˈɪŋkɹiːs',
    'indian': 'ˈɪndiən',
    'individual': 'ˌɪndᵻvˈɪdʒuːəl',
    'interest': 'ˈɪntɹɛst',
    'internet': 'ˈɪntɚnˌɛt',
    'into': 'ˌɪntʊ',
    'involve': 'ɪnvˈɑːlv',
    'iphone': 'ˈaɪfoʊn',
    'it': 'ɪt',
    'january': 'dʒˈænjuːˌɛɹi',
    'japanese': 'dʒˌæpənˈiːz',
    'john': 'dʒˈɑːn',
    'july': 'dʒuːlˈaɪ',
    'jump': 'dʒˈʌmp',
    'june': 'dʒˈuːn',
    'just': 'dʒˈʌst',
    'kill': 'kˈɪl',
    'know': 'nˈoʊ',
    'korean': 'kɚɹˈiːən',
    'language': 'lˈæŋɡwɪdʒ',
    'laptop': 'lˈæptɑːp',
    'large': 'lˈɑːɹdʒ',
    'last': 'lˈæst',
    'late': 'lˈeɪt',
    'lazada': 'læzˈɑːdə',
    'leader': 'lˈiːdɚ',
    'learn': 'lˈɜːn',
    'leave': 'lˈiːv',
    'less': 'lˈɛs',
    'letter': 'lˈɛɾɚ',
    'lie': 'lˈaɪ',
    'life': 'lˈaɪf',
    'light': 'lˈaɪt',
    'like': 'lˈaɪk',
    'likely': 'lˈaɪkli',
    'list': 'lˈɪst',
    'listen': 'lˈɪsən',
    'little': 'lˈɪɾəl',
    'live': 'lˈaɪv',
    'long': 'lˈɔŋ',
    'look': 'lˈʊk',
    'love': 'lˈʌv',
    'low': 'lˈoʊ',
    'major': 'mˈeɪdʒɚ',
    'make': 'mˈeɪk',
    'man': 'mˈæn',
    'many': 'mˈɛni',
    'march': 'mˈɑːɹtʃ',
    'market': 'mˈɑːɹkɪt',
    'material': 'mətˈɪɹiəl',
    'may': 'mˈeɪ',
    'mean': 'mˈiːn',
    'media': 'mˈiːdiːə',
    'medical': 'mˈɛdɪkəl',
    'might': 'mˈaɪt',
    'million': 'mˈɪliən',
    'miss': 'mˈɪs',
    'moment': 'mˈoʊmənt',
    'monday': 'mˈʌndeɪ',
    'more': 'mˈɔːɹ',
    'morning': 'mˈɔːɹnɪŋ',
    'most': 'mˈoʊst',
    'mother': 'mˈʌðɚ',
    'move': 'mˈuːv',
    'movement': 'mˈuːvmənt',
    'movie': 'mˈuːvi',
    'mr': 'mˈɪstɚ',
    'mrs': 'mˈɪsɪz',
    'much': 'mˈʌtʃ',
    'music': 'mjˈuːzɪk',
    'must': 'mˈʌst',
    'myself': 'maɪsˈɛlf',
    'nation': 'nˈeɪʃən',
    'natural': 'nˈætʃɚɹəl',
    'nature': 'nˈeɪtʃɚ',
    'near': 'nˈɪɹ',
    'nearly': 'nˈɪɹli',
    'need': 'nˈiːd',
    'never': 'nˈɛvɚ',
    'new': 'nˈuː',
    'night': 'nˈaɪt',
    'nine': 'nˈaɪn',
    'nineteen': 'nˈaɪntiːn',
    'ninety': 'nˈaɪnti',
    'no': 'nˈoʊ',
    'not': 'nˈɑːt',
    'note': 'nˈoʊt',
    'november': 'noʊvˈɛmbɚ',
    'now': 'nˈaʊ',
    'number': 'nˈʌmbɚ',
    'occur': 'əkˈɜː',
    'october': 'ɑːktˈoʊbɚ',
    'of': 'ʌv',
    'off': 'ˈɔf',
    'offer': 'ˈɔfɚ',
    'officer': 'ˈɑːfɪsɚ',
    'ok': 'ˌoʊkˈeɪ',
    'okay': 'oʊkˈeɪ',
    'old': 'ˈoʊld',
    'on': 'ˈɔn',
    'one': 'wˌʌn',
    'online': 'ˈɑːnlaɪn',
    'only': 'ˈoʊnli',
    'open': 'ˈoʊpən',
    'opportunity': 'ɑːpɚtˈuːnᵻɾi',
    'or': 'ɔːɹ',
    'orange': 'ˈɔɹɪndʒ',
    'order': 'ˈɔːɹdɚ',
    'organization': 'ˌɔːɹɡɐnᵻzˈeɪʃən',
    'other': 'ˈʌðɚ',
    'out': 'ˈaʊt',
    'over': 'ˈoʊvɚ',
    'own': 'ˈoʊn',
    'page': 'pˈeɪdʒ',
    'part': 'pˈɑːɹt',
    'party': 'pˈɑːɹɾi',
    'past': 'pˈæst',
    'pay': 'pˈeɪ',
    'people': 'pˈiːpəl',
    'per': 'pɜː',
    'performance': 'pɚfˈɔːɹməns',
    'period': 'pˈiəɹɪəd',
    'person': 'pˈɜːsən',
    'phone': 'fˈoʊn',
    'photo': 'fˈoʊɾoʊ',
    'pink': 'pˈɪŋk',
    'place': 'plˈeɪs',
    'plan': 'plˈæn',
    'plant': 'plˈænt',
    'play': 'plˈeɪ',
    'please': 'plˈiːz',
    'point': 'pˈɔɪnt',
    'poor': 'pˈʊɹ',
    'population': 'pˌɑːpjʊlˈeɪʃən',
    'present': 'pɹˈɛzənt',
    'pressure': 'pɹˈɛʃɚ',
    'pretty': 'pɹˈɪɾi',
    'price': 'pɹˈaɪs',
    'private': 'pɹˈaɪvət',
    'professor': 'pɹəfˈɛsɚ',
    'program': 'pɹˈoʊɡɹæm',
    'protect': 'pɹətˈɛkt',
    'public': 'pˈʌblɪk',
    'purple': 'pˈɜːpəl',
    'push': 'pˈʊʃ',
    'quality': 'kwˈɔlᵻɾi',
    'quickly': 'kwˈɪkli',
    'race': 'ɹˈeɪs',
    'read': 'ɹˈiːd',
    'ready': 'ɹˈɛdi',
    'real': 'ɹˈiːəl',
    'realize': 'ɹˈiːəlaɪz',
    'reason': 'ɹˈiːzən',
    'recently': 'ɹˈiːsəntli',
    'red': 'ɹˈɛd',
    'reduce': 'ɹᵻdˈuːs',
    'remember': 'ɹᵻmˈɛmbɚ',
    'represent': 'ɹˌɛpɹᵻzˈɛnt',
    'research': 'ɹᵻsˈɜːtʃ',
    'resource': 'ɹᵻsˈɔːɹs',
    'response': 'ɹᵻspˈɑːns',
    'rest': 'ɹˈɛst',
    'result': 'ɹɪzˈʌlt',
    'rich': 'ɹˈɪtʃ',
    'right': 'ɹˈaɪt',
    'rise': 'ɹˈaɪz',
    'risk': 'ɹˈɪsk',
    'rule': 'ɹˈuːl',
    'run': 'ɹˈun',
    'russian': 'ɹˈʌʃən',
    'sad': 'sˈæd',
    'saigon': 'saɪɡˈɑːn',
    'sale': 'sˈeɪl',
    'same': 'sˈeɪm',
    'saturday': 'sˈæɾɚdˌeɪ',
    'save': 'sˈeɪv',
    'say': 'sˈeɪ',
    'scene': 'sˈiːn',
    'school': 'skˈuːl',
    'second': 'sˈɛkənd',
    'security': 'sᵻkjˈʊɹɹᵻɾi',
    'see': 'sˈiː',
    'seek': 'sˈiːk',
    'seem': 'sˈiːm',
    'sell': 'sˈɛl',
    'september': 'sɛptˈɛmbɚ',
    'series': 'sˈɪɹiz',
    'serious': 'sˈɪɹiəs',
    'service': 'sˈɜːvɪs',
    'set': 'sˈɛt',
    'seven': 'sˈɛvən',
    'seventeen': 'sˈɛvəntˌiːn',
    'seventy': 'sˈɛvənti',
    'share': 'ʃˈɛɹ',
    'she': 'ʃiː',
    'shoot': 'ʃˈuːt',
    'shop': 'ʃˈɑːp',
    'shopee': 'ʃˈoʊpiː',
    'short': 'ʃˈɔːɹt',
    'should': 'ʃˈʊd',
    'show': 'ʃˈoʊ',
    'sign': 'sˈaɪn',
    'significant': 'sɪɡnˈɪfɪkənt',
    'silver': 'sˈɪlvɚ',
    'similar': 'sˈɪmɪlɚ',
    'simple': 'sˈɪmpəl',
    'since': 'sˈɪns',
    'single': 'sˈɪŋɡəl',
    'six': 'sˈɪks',
    'sixteen': 'sˈɪkstiːn',
    'sixty': 'sˈɪksti',
    'size': 'sˈaɪz',
    'sleep': 'slˈiːp',
    'slow': 'slˈoʊ',
    'small': 'smˈɔːl',
    'smartphone': 'smˈɑːɹtfoʊn',
    'so': 'sˈoʊ',
    'software': 'sˈɔftwɛɹ',
    'some': 'sˌʌm',
    'song': 'sˈɔŋ',
    'soon': 'sˈuːn',
    'sorry': 'sˈɑːɹi',
    'sound': 'sˈaʊnd',
    'source': 'sˈɔːɹs',
    'south': 'sˈaʊθ',
    'speak': 'spˈiːk',
    'spend': 'spˈɛnd',
    'sport': 'spˈɔːɹt',
    'start': 'stˈɑːɹt',
    'state': 'stˈeɪt',
    'stay': 'stˈeɪ',
    'still': 'stˈɪl',
    'stock': 'stˈɑːk',
    'store': 'stˈɔːɹ',
    'strong': 'stɹˈɔŋ',
    'student': 'stˈuːdənt',
    'study': 'stˈʌdi',
    'subject': 'sˈʌbdʒɛkt',
    'such': 'sˈʌtʃ',
    'summer': 'sˈʌmɚ',
    'sunday': 'sˈʌndeɪ',
    'swim': 'swˈɪm',
    'system': 'sˈɪstəm',
    'tablet': 'tˈæblət',
    'take': 'tˈeɪk',
    'teach': 'tˈiːtʃ',
    'teacher': 'tˈiːtʃɚ',
    'tell': 'tˈɛl',
    'ten': 'tˈɛn',
    'term': 'tˈɜːm',
    'thai': 'tˈaːj',
    'than': 'ðɐn',
    'thank': 'θˈæŋk',
    'thanks': 'θˈæŋks',
    'that': 'ðˈæt',
    'the': 'ðə',
    'then': 'ðˈɛn',
    'there': 'ðˈɛɹ',
    'these': 'ðˈiːz',
    'they': 'ðeɪ',
    'thing': 'θˈɪŋ',
    'think': 'θˈɪŋk',
    'thirteen': 'θˈɜːtiːn',
    'thirty': 'θˈɜːɾi',
    'this': 'ðˈɪs',
    'those': 'ðˈoʊz',
    'thought': 'θˈɔːt',
    'thousand': 'θˈaʊzənd',
    'three': 'θɹˈiː',
    'through': 'θɹˈuː',
    'throw': 'θɹˈoʊ',
    'thursday': 'θˈɜːzdeɪ',
    'thus': 'ðˈʌs',
    'tiktok': 'tˈɪktɑːk',
    'time': 'tˈaɪm',
    'to': 'tuː',
    'today': 'tədˈeɪ',
    'together': 'təɡˈɛðɚ',
    'tomorrow': 'təmˈɑːɹoʊ',
    'too': 'tˈuː',
    'top': 'tˈɑːp',
    'town': 'tˈaʊn',
    'treatment': 'tɹˈiːtmənt',
    'tree': 'tɹˈiː',
    'true': 'tɹˈuː',
    'tuesday': 'tˈuːzdeɪ',
    'turn': 'tˈɜːn',
    'twelve': 'twˈɛlv',
    'twenty': 'twˈɛnti',
    'two': 'tˈuː',
    'type': 'tˈaɪp',
    'ugly': 'ˈʌɡli',
    'under': 'ˈʌndɚ',
    'understand': 'ˌʌndɚstˈænd',
    'university': 'jˌuːnɪvˈɜːsᵻɾi',
    'up': 'ˈʌp',
    'upon': 'əpˌɑːn',
    'usa': 'jˌuːˌɛsˈeɪ',
    'use': 'jˈuːs',
    'usually': 'jˈuːʒuːəli',
    'very': 'vˈɛɹi',
    'video': 'vˈɪdɪoʊ',
    'vietnam': 'vˌiːətnˈɑːm',
    'voice': 'vˈɔɪs',
    'walk': 'wˈɔːk',
    'want': 'wˈɔnt',
    'war': 'wˈɔːɹ',
    'watch': 'wˈɑːtʃ',
    'way': 'wˈeɪ',
    'we': 'wiː',
    'weak': 'wˈiːk',
    'website': 'wˈɛbsaɪt',
    'wednesday': 'wˈɛnzdeɪ',
    'well': 'wˈɛl',
    'west': 'wˈɛst',
    'what': 'wˌʌt',
    'when': 'wˌɛn',
    'where': 'wˈɛɹ',
    'which': 'wˈɪtʃ',
    'while': 'wˈaɪl',
    'white': 'wˈaɪt',
    'who': 'hˈuː',
    'will': 'wˈɪl',
    'win': 'wˈɪn',
    'window': 'wˈɪndoʊ',
    'windows': 'wˈɪndoʊz',
    'with': 'wɪð',
    'within': 'wɪðˈɪn',
    'without': 'wɪðˈaʊt',
    'work': 'wˈɜːk',
    'world': 'wˈɜːld',
    'would': 'wˈʊd',
    'write': 'ɹˈaɪt',
    'wrong': 'ɹˈɔŋ',
    'year': 'jˈɪɹ',
    'yellow': 'jˈɛloʊ',
    'yes': 'jˈɛs',
    'yesterday': 'jˈɛstɚdˌeɪ',
    'you': 'juː',
    'young': 'jˈʌŋ',
    'youtube': 'jˈuːtuːb',
    'zalo': 'zˈɑːloʊ',
  };
    /// Sinh tu /tmp (xem g2p_work/): 28 muc.
  static const Map<String, String> _onsetBase = {
    '': '',
    'b': 'b',
    'c': 'k',
    'ch': 'tʃ',
    'd': 'z',
    'g': 'ɣ',
    'gh': 'ɣ',
    'gi': 'z',
    'h': 'h',
    'k': 'k',
    'kh': 'x',
    'l': 'l',
    'm': 'm',
    'n': 'n',
    'ng': 'ŋ',
    'ngh': 'ŋ',
    'nh': 'ɲ',
    'p': 'p',
    'ph': 'f',
    'qu': 'kw',
    'r': 'ɹ',
    's': 's',
    't': 't̪',
    'th': 't',
    'tr': 'tʃ',
    'v': 'v',
    'x': 's',
    'đ': 'ɗ',
  };
    /// Sinh tu /tmp (xem g2p_work/): 28 onset, 630 rhyme glide.
  static const Map<String, Set<String>> _glide = {
    '': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oăm', 'oăn', 'oăng', 'uy', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'b': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uynh', 'uây', 'uê', 'uêch'},
    'c': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'ch': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'd': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'g': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'gh': const <String>{},
    'gi': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt'},
    'h': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'k': const <String>{},
    'kh': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'l': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'm': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'n': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'ng': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'ngh': const <String>{},
    'nh': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'p': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'ph': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'qu': const <String>{},
    'r': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    's': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    't': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'th': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'tr': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'v': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'x': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
    'đ': const <String>{'oa', 'oac', 'oai', 'oam', 'oan', 'oang', 'oao', 'oap', 'oat', 'oay', 'oe', 'oem', 'oen', 'oet', 'oăc', 'oăm', 'oăn', 'oăng', 'oăt', 'uy', 'uya', 'uynh', 'uyên', 'uyêt', 'uây', 'uê', 'uêch'},
  };
    /// Sinh tu /tmp (xem g2p_work/): 957 muc.
  static const Map<String, String> _rhyme = {
    'ach|0': 'e-ɜc',
    'ach|1': 'aː2sˈehˈaɜt',
    'ach|2': 'e-ɜc',
    'ach|3': 'aː4sˈehˈaɜt',
    'ach|4': 'aː5sˈehˈaɜt',
    'ach|5': 'e-6c',
    'ac|0': 'aːɜc',
    'ac|1': 'aː2sˈe',
    'ac|2': 'aːɜc',
    'ac|3': 'aː4sˈe',
    'ac|4': 'aː5sˈe',
    'ac|5': 'aː6c',
    'ai|0': 'aːj',
    'ai|1': 'aː2j',
    'ai|2': 'aːɜj',
    'ai|3': 'aː4j',
    'ai|4': 'aː5j',
    'ai|5': 'aː6j',
    'am|0': 'aːm',
    'am|1': 'aː2m',
    'am|2': 'aːɜm',
    'am|3': 'aː4m',
    'am|4': 'aː5m',
    'am|5': 'aː6m',
    'ang|0': 'aːŋ',
    'ang|1': 'aː2ŋ',
    'ang|2': 'aːɜŋ',
    'ang|3': 'aː4ŋ',
    'ang|4': 'aː5ŋ',
    'ang|5': 'aː6ŋ',
    'anh|0': 'e-ɲ',
    'anh|1': 'e-2ɲ',
    'anh|2': 'e-ɜɲ',
    'anh|3': 'e-4ɲ',
    'anh|4': 'e-5ɲ',
    'anh|5': 'e-6ɲ',
    'an|0': 'aːn',
    'an|1': 'aː2n',
    'an|2': 'aːɜn',
    'an|3': 'aː4n',
    'an|4': 'aː5n',
    'an|5': 'aː6n',
    'ao|0': 'aːw',
    'ao|1': 'aː2w',
    'ao|2': 'aːɜw',
    'ao|3': 'aː4w',
    'ao|4': 'aː5w',
    'ao|5': 'aː6w',
    'ap|0': 'əɜp',
    'ap|1': 'aː2pˈe',
    'ap|2': 'aːɜp',
    'ap|3': 'aː4pˈe',
    'ap|4': 'aː5pˈe',
    'ap|5': 'aː6p',
    'at|0': 'aːɜt̪',
    'at|1': 'aː2tˈe',
    'at|2': 'aːɜt̪',
    'at|3': 'aː4tˈe',
    'at|4': 'aː5tˈe',
    'at|5': 'aː6t̪',
    'au|0': 'aw',
    'au|1': 'a2w',
    'au|2': 'aɜw',
    'au|3': 'a4w',
    'au|4': 'a5w',
    'au|5': 'a6w',
    'ay|0': 'aj',
    'ay|1': 'a2j',
    'ay|2': 'aɜj',
    'ay|3': 'a4j',
    'ay|4': 'a5j',
    'ay|5': 'a6j',
    'a|0': 'aː',
    'a|1': 'aː2',
    'a|2': 'aːɜ',
    'a|3': 'aː4',
    'a|4': 'aː5',
    'a|5': 'aː6',
    'ch|0': 'iɜc',
    'c|0': 'ɪk',
    'ech|0': 'eɜc',
    'ech|1': 'ɛ2sˈehˈaɜt',
    'ech|3': 'ɛ4sˈehˈaɜt',
    'ech|4': 'ɛ5sˈehˈaɜt',
    'ec|0': 'ɛɜc',
    'ec|1': 'ɛ2sˈe',
    'ec|2': 'ɛɜc',
    'ec|3': 'ɛ4sˈe',
    'ec|4': 'ɛ5sˈe',
    'ec|5': 'ɛ6c',
    'em|0': 'ɛm',
    'em|1': 'ɛ2m',
    'em|2': 'ɛɜm',
    'em|3': 'ɛ4m',
    'em|4': 'ɛ5m',
    'em|5': 'ɛ6m',
    'eng|0': 'ɛŋ',
    'eng|1': 'ɛ2ŋ',
    'eng|2': 'ɛɜŋ',
    'eng|3': 'ɛ4ŋ',
    'eng|4': 'ɛ5ŋ',
    'eng|5': 'ɛ6ŋ',
    'enh|0': 'eɲ',
    'en|0': 'ɛn',
    'en|1': 'ɛ2n',
    'en|2': 'ɛɜn',
    'en|3': 'ɛ4n',
    'en|4': 'ɛ5n',
    'en|5': 'ɛ6n',
    'eo|0': 'ɛw',
    'eo|1': 'ɛ2w',
    'eo|2': 'ɛɜw',
    'eo|3': 'ɛ4w',
    'eo|4': 'ɛ5w',
    'eo|5': 'ɛ6w',
    'ep|0': 'ɛɜp',
    'ep|1': 'ɛ2pˈe',
    'ep|2': 'ɛɜp',
    'ep|3': 'ɛ4pˈe',
    'ep|4': 'ɛ5pˈe',
    'ep|5': 'ɛ6p',
    'et|0': 'ɛɜt̪',
    'et|1': 'ɛ2tˈe',
    'et|2': 'ɛɜt̪',
    'et|3': 'ɛ4tˈe',
    'et|4': 'ɛ5tˈe',
    'et|5': 'ɛ6t̪',
    'e|0': 'ɛ',
    'e|1': 'ɛ2',
    'e|2': 'ɛɜ',
    'e|3': 'ɛ4',
    'e|4': 'ɛ5',
    'e|5': 'ɛ6',
    'ia|0': 'iə',
    'ia|1': 'iə2',
    'ia|2': 'iəɜ',
    'ia|3': 'iə4',
    'ia|4': 'iə5',
    'ia|5': 'iə6',
    'ich|0': 'iɜc',
    'ich|1': 'i2sˈehˈaɜt',
    'ich|2': 'iɜc',
    'ich|3': 'i4sˈehˈaɜt',
    'ich|4': 'i5sˈehˈaɜt',
    'ich|5': 'i6c',
    'ic|0': 'ɪk',
    'ic|1': 'i2sˈe',
    'ic|2': 'iɜsˈe',
    'ic|3': 'i4sˈe',
    'ic|4': 'i5sˈe',
    'ic|5': 'i6sˈe',
    'im|0': 'im',
    'im|1': 'i2m',
    'im|2': 'iɜm',
    'im|3': 'i4m',
    'im|4': 'i5m',
    'im|5': 'i6m',
    'ing|0': 'ɪŋ',
    'ing|1': 'ɪŋ',
    'ing|2': 'ɪŋ',
    'inh|0': 'iɲ',
    'inh|1': 'i2ɲ',
    'inh|2': 'iɜɲ',
    'inh|3': 'i4ɲ',
    'inh|4': 'i5ɲ',
    'inh|5': 'i6ɲ',
    'in|0': 'in',
    'in|1': 'i2n',
    'in|2': 'iɜn',
    'in|3': 'i4n',
    'in|4': 'i5n',
    'in|5': 'i6n',
    'ip|0': 'iɜp',
    'ip|1': 'i2pˈe',
    'ip|2': 'iɜp',
    'ip|3': 'i4pˈe',
    'ip|4': 'i5pˈe',
    'ip|5': 'i6p',
    'it|0': 'iɜt̪',
    'it|1': 'ɪt',
    'it|2': 'iɜt̪',
    'it|3': 'i4tˈe',
    'it|4': 'i5tˈe',
    'it|5': 'i6t̪',
    'iu|0': 'iw',
    'iu|1': 'i2w',
    'iu|2': 'iɜw',
    'iu|3': 'i4w',
    'iu|4': 'i5w',
    'iu|5': 'i6w',
    'i|0': 'i',
    'i|1': 'i2',
    'i|2': 'iɜ',
    'i|3': 'i4',
    'i|4': 'i5',
    'i|5': 'i6',
    'iêc|0': 'iˈesˈe',
    'iêc|1': 'iˈe2sˈe',
    'iêc|2': 'iɛɜc',
    'iêc|3': 'iˈe4sˈe',
    'iêc|4': 'iˈe5sˈe',
    'iêc|5': 'iɛ6c',
    'iêm|0': 'iɛm',
    'iêm|1': 'iɛ2m',
    'iêm|2': 'iɛɜm',
    'iêm|3': 'iɛ4m',
    'iêm|4': 'iɛ5m',
    'iêm|5': 'iɛ6m',
    'iêng|0': 'iɛŋ',
    'iêng|1': 'iɛ2ŋ',
    'iêng|2': 'iɛɜŋ',
    'iêng|3': 'iɛ4ŋ',
    'iêng|4': 'iɛ5ŋ',
    'iêng|5': 'iɛ6ŋ',
    'iên|0': 'iɛn',
    'iên|1': 'iɛ2n',
    'iên|2': 'iɛɜn',
    'iên|3': 'iɛ4n',
    'iên|4': 'iɛ5n',
    'iên|5': 'iɛ6n',
    'iêp|0': 'iˈepˈe',
    'iêp|1': 'iˈe2pˈe',
    'iêp|2': 'iɛɜp',
    'iêp|3': 'iˈe4pˈe',
    'iêp|4': 'iˈe5pˈe',
    'iêp|5': 'iɛ6p',
    'iêt|0': 'iˈetˈe',
    'iêt|1': 'iˈe2tˈe',
    'iêt|2': 'iɛɜt̪',
    'iêt|3': 'iˈe4tˈe',
    'iêt|4': 'iˈe5tˈe',
    'iêt|5': 'iɛ6t̪',
    'iêu|0': 'iɛw',
    'iêu|1': 'iɛ2w',
    'iêu|2': 'iɛɜw',
    'iêu|3': 'iɛ4w',
    'iêu|4': 'iɛ5w',
    'iêu|5': 'iɛ6w',
    'ng|0': 'ɪŋ',
    'n|0': 'i2n',
    'oac|0': 'oʊk',
    'oac|1': 'ɔˈaː2sˈe',
    'oac|2': 'aːɜc',
    'oac|3': 'ɔˈaː4sˈe',
    'oac|4': 'ɔˈaː5sˈe',
    'oac|5': 'aː6c',
    'oai|0': 'aːj',
    'oai|1': 'aː2j',
    'oai|2': 'aːɜj',
    'oai|3': 'aː4j',
    'oai|4': 'aː5j',
    'oai|5': 'aː6j',
    'oam|0': 'aːm',
    'oam|1': 'aː2m',
    'oam|2': 'aːɜm',
    'oam|3': 'aː4m',
    'oam|4': 'aː5m',
    'oam|5': 'aː6m',
    'oang|0': 'aːŋ',
    'oang|1': 'aː2ŋ',
    'oang|2': 'aːɜŋ',
    'oang|3': 'aː4ŋ',
    'oang|4': 'aː5ŋ',
    'oang|5': 'aː6ŋ',
    'oan|0': 'aːn',
    'oan|1': 'aː2n',
    'oan|2': 'aːɜn',
    'oan|3': 'aː4n',
    'oan|4': 'aː5n',
    'oan|5': 'aː6n',
    'oao|0': 'aːw',
    'oao|1': 'aː2w',
    'oao|2': 'aːɜw',
    'oao|3': 'aː4w',
    'oao|4': 'aː5w',
    'oao|5': 'aː6w',
    'oap|0': 'oʊp',
    'oap|1': 'ɔˈaː2pˈe',
    'oap|2': 'aːɜp',
    'oap|3': 'ɔˈaː4pˈe',
    'oap|4': 'ɔˈaː5pˈe',
    'oap|5': 'aː6p',
    'oat|0': 'oʊt',
    'oat|1': 'ɔˈaː2tˈe',
    'oat|2': 'aːɜt̪',
    'oat|3': 'ɔˈaː4tˈe',
    'oat|4': 'ɔˈaː5tˈe',
    'oat|5': 'aː6t̪',
    'oay|0': 'aj',
    'oay|1': 'a2j',
    'oay|2': 'aɜj',
    'oay|3': 'a4j',
    'oay|4': 'a5j',
    'oay|5': 'a6j',
    'oa|0': 'aː',
    'oa|1': 'aː2',
    'oa|2': 'aːɜ',
    'oa|3': 'aː4',
    'oa|4': 'aː5',
    'oa|5': 'aː6',
    'oc|0': 'ɔɜk',
    'oc|1': 'ɑːk',
    'oc|2': 'ɔɜk',
    'oc|3': 'ɔ4sˈe',
    'oc|4': 'ɔ5sˈe',
    'oc|5': 'ɔ6k',
    'oec|0': 'oʊk',
    'oec|1': 'ɔˈɛ2sˈe',
    'oec|3': 'ɔˈɛ4sˈe',
    'oec|4': 'ɔˈɛ5sˈe',
    'oem|0': 'ɛm',
    'oem|1': 'ɛ2m',
    'oem|2': 'ɛɜm',
    'oem|3': 'ɛ4m',
    'oem|4': 'ɛ5m',
    'oem|5': 'ɛ6m',
    'oen|0': 'ɛn',
    'oen|1': 'ɛ2n',
    'oen|2': 'ɛɜn',
    'oen|3': 'ɛ4n',
    'oen|4': 'ɛ5n',
    'oen|5': 'ɛ6n',
    'oep|0': 'oʊp',
    'oep|1': 'ɔˈɛ2pˈe',
    'oep|3': 'ɔˈɛ4pˈe',
    'oep|4': 'ɔˈɛ5pˈe',
    'oet|0': 'oʊt',
    'oet|1': 'ɔˈɛ2tˈe',
    'oet|2': 'ɛɜt̪',
    'oet|3': 'ɔˈɛ4tˈe',
    'oet|4': 'ɔˈɛ5tˈe',
    'oet|5': 'ɛ6t̪',
    'oe|0': 'ɛ',
    'oe|1': 'ɛ2',
    'oe|2': 'ɛɜ',
    'oe|3': 'ɛ4',
    'oe|4': 'ɛ5',
    'oe|5': 'ɛ6',
    'oi|0': 'ɔj',
    'oi|1': 'ɔ2j',
    'oi|2': 'ɔɜj',
    'oi|3': 'ɔ4j',
    'oi|4': 'ɔ5j',
    'oi|5': 'ɔ6j',
    'om|0': 'ɔm',
    'om|1': 'ɔ2m',
    'om|2': 'ɔɜm',
    'om|3': 'ɔ4m',
    'om|4': 'ɔ5m',
    'om|5': 'ɔ6m',
    'ong|0': 'ɔŋ',
    'ong|1': 'ɔ2ŋ',
    'ong|2': 'ɔɜŋ',
    'ong|3': 'ɔ4ŋ',
    'ong|4': 'ɔ5ŋ',
    'ong|5': 'ɔ6ŋ',
    'on|0': 'ɔn',
    'on|1': 'ɔ2n',
    'on|2': 'ɔɜn',
    'on|3': 'ɔ4n',
    'on|4': 'ɔ5n',
    'on|5': 'ɔ6n',
    'op|0': 'əːɜp',
    'op|1': 'ɔ2pˈe',
    'op|2': 'ɔɜp',
    'op|3': 'ɔ4pˈe',
    'op|4': 'ɔ5pˈe',
    'op|5': 'ɔ6p',
    'ot|0': 'oɜt̪',
    'ot|1': 'ɔ2tˈe',
    'ot|2': 'ɔɜt̪',
    'ot|3': 'ɔ4tˈe',
    'ot|4': 'ɔ5tˈe',
    'ot|5': 'ɔ6t̪',
    'o|0': 'ɔ',
    'o|1': 'ɔ2',
    'o|2': 'ɔɜ',
    'o|3': 'ɔ4',
    'o|4': 'ɔ5',
    'o|5': 'ɔ6',
    'oăc|0': 'ɔăsˈe',
    'oăc|1': 'ɔằsˈe',
    'oăc|2': 'aɜc',
    'oăc|3': 'ɔẳsˈe',
    'oăc|4': 'ɔẵsˈe',
    'oăc|5': 'a6c',
    'oăm|0': 'am',
    'oăm|1': 'a2m',
    'oăm|2': 'aɜm',
    'oăm|3': 'a4m',
    'oăm|4': 'a5m',
    'oăm|5': 'a6m',
    'oăng|0': 'aŋ',
    'oăng|1': 'a2ŋ',
    'oăng|2': 'aɜŋ',
    'oăng|3': 'a4ŋ',
    'oăng|4': 'a5ŋ',
    'oăng|5': 'a6ŋ',
    'oăn|0': 'an',
    'oăn|1': 'a2n',
    'oăn|2': 'aɜn',
    'oăn|3': 'a4n',
    'oăn|4': 'a5n',
    'oăn|5': 'a6n',
    'oăp|0': 'ɔăpˈe',
    'oăp|1': 'ɔằpˈe',
    'oăp|3': 'ɔẳpˈe',
    'oăp|4': 'ɔẵpˈe',
    'oăt|0': 'ɔătˈe',
    'oăt|1': 'ɔằtˈe',
    'oăt|2': 'aɜt̪',
    'oăt|3': 'ɔẳtˈe',
    'oăt|4': 'ɔẵtˈe',
    'oăt|5': 'a6t̪',
    'p|0': 'iɜp',
    't|0': 'ɪt',
    'ua|0': 'uə',
    'ua|1': 'uə2',
    'ua|2': 'uəɜ',
    'ua|3': 'uə4',
    'ua|4': 'uə5',
    'ua|5': 'uə6',
    'uc|0': 'u6c',
    'uc|1': 'u2sˈe',
    'uc|2': 'uɜc',
    'uc|3': 'u4sˈe',
    'uc|4': 'u5sˈe',
    'uc|5': 'u6c',
    'ui|0': 'uj',
    'ui|1': 'u2j',
    'ui|2': 'uɜj',
    'ui|3': 'u4j',
    'ui|4': 'u5j',
    'ui|5': 'u6j',
    'um|0': 'um',
    'um|1': 'u2m',
    'um|2': 'uɜm',
    'um|3': 'u4m',
    'um|4': 'u5m',
    'um|5': 'u6m',
    'ung|0': 'uŋ',
    'ung|1': 'u2ŋ',
    'ung|2': 'uɜŋ',
    'ung|3': 'u4ŋ',
    'ung|4': 'u5ŋ',
    'ung|5': 'u6ŋ',
    'un|0': 'un',
    'un|1': 'u2n',
    'un|2': 'uɜn',
    'un|3': 'u4n',
    'un|4': 'u5n',
    'un|5': 'u6n',
    'up|0': 'uɜp',
    'up|1': 'u2pˈe',
    'up|2': 'uɜp',
    'up|3': 'u4pˈe',
    'up|4': 'u5pˈe',
    'up|5': 'u6p',
    'ut|0': 'uɜt̪',
    'ut|1': 'u2tˈe',
    'ut|2': 'uɜt̪',
    'ut|3': 'u4tˈe',
    'ut|4': 'u5tˈe',
    'ut|5': 'u6t̪',
    'uya|0': 'iə',
    'uya|1': 'uˈiˈaː2',
    'uya|2': 'uˈiˈaːɜ',
    'uya|3': 'uˈiˈaː4',
    'uya|4': 'uˈiˈaː5',
    'uya|5': 'uˈiˈaː6',
    'uynh|0': 'iɲ',
    'uynh|1': 'i2ɲ',
    'uynh|2': 'iɜɲ',
    'uynh|3': 'i4ɲ',
    'uynh|4': 'i5ɲ',
    'uynh|5': 'i6ɲ',
    'uy|0': 'i',
    'uy|1': 'i2',
    'uy|2': 'iɜ',
    'uy|3': 'i4',
    'uy|4': 'i5',
    'uy|5': 'i6',
    'uyên|0': 'iɛn',
    'uyên|1': 'iɛ2n',
    'uyên|2': 'iɛɜn',
    'uyên|3': 'iɛ4n',
    'uyên|4': 'iɛ5n',
    'uyên|5': 'iɛ6n',
    'uyêt|2': 'iɛɜt̪',
    'uyêt|5': 'iɛ6t̪',
    'u|0': 'u',
    'u|1': 'u2',
    'u|2': 'uɜ',
    'u|3': 'u4',
    'u|4': 'u5',
    'u|5': 'u6',
    'uây|0': 'əɪ',
    'uây|1': 'əɪ2',
    'uây|2': 'əɪɜ',
    'uây|3': 'əɪ4',
    'uây|4': 'əɪ5',
    'uây|5': 'əɪ6',
    'uêch|2': 'eɜc',
    'uêch|5': 'e6c',
    'uê|0': 'e',
    'uê|1': 'e2',
    'uê|2': 'eɜ',
    'uê|3': 'e4',
    'uê|4': 'e5',
    'uê|5': 'e6',
    'uôc|0': 'uˈosˈe',
    'uôc|1': 'uˈo2sˈe',
    'uôc|2': 'uəɜc',
    'uôc|3': 'uˈo4sˈe',
    'uôc|4': 'uˈo5sˈe',
    'uôc|5': 'uə6c',
    'uôi|0': 'uəj',
    'uôi|1': 'uə2j',
    'uôi|2': 'uəɜj',
    'uôi|3': 'uə4j',
    'uôi|4': 'uə5j',
    'uôi|5': 'uə6j',
    'uôm|0': 'uəm',
    'uôm|1': 'uə2m',
    'uôm|2': 'uəɜm',
    'uôm|3': 'uə4m',
    'uôm|4': 'uə5m',
    'uôm|5': 'uə6m',
    'uông|0': 'uəŋ',
    'uông|1': 'uə2ŋ',
    'uông|2': 'uəɜŋ',
    'uông|3': 'uə4ŋ',
    'uông|4': 'uə5ŋ',
    'uông|5': 'uə6ŋ',
    'uôn|0': 'uən',
    'uôn|1': 'uə2n',
    'uôn|2': 'uəɜn',
    'uôn|3': 'uə4n',
    'uôn|4': 'uə5n',
    'uôn|5': 'uə6n',
    'uôp|0': 'uˈopˈe',
    'uôp|1': 'uˈo2pˈe',
    'uôp|2': 'uəɜp',
    'uôp|3': 'uˈo4pˈe',
    'uôp|4': 'uˈo5pˈe',
    'uôp|5': 'uə6p',
    'uôt|1': 'uˈo2tˈe',
    'uôt|2': 'uəɜt̪',
    'uôt|3': 'uˈo4tˈe',
    'uôt|4': 'uˈo5tˈe',
    'uôt|5': 'uə6t̪',
    'ynh|0': 'iɲ',
    'ynh|1': 'i2ɲ',
    'ynh|2': 'iɜɲ',
    'ynh|3': 'i4ɲ',
    'ynh|4': 'i5ɲ',
    'ynh|5': 'i6ɲ',
    'y|0': 'i',
    'y|1': 'i2',
    'y|2': 'iɜ',
    'y|3': 'i4',
    'y|4': 'i5',
    'y|5': 'i6',
    'yêc|0': 'iˈesˈe',
    'yêc|1': 'iˈe2sˈe',
    'yêc|2': 'iˈeɜsˈe',
    'yêc|3': 'iˈe4sˈe',
    'yêc|4': 'iˈe5sˈe',
    'yêc|5': 'iˈe6sˈe',
    'yêm|0': 'iɛm',
    'yêm|1': 'iɛ2m',
    'yêm|2': 'iɛɜm',
    'yêm|3': 'iɛ4m',
    'yêm|4': 'iɛ5m',
    'yêm|5': 'iɛ6m',
    'yêng|0': 'iɛŋ',
    'yêng|1': 'iɛ2ŋ',
    'yêng|2': 'iɛɜŋ',
    'yêng|3': 'iɛ4ŋ',
    'yêng|4': 'iɛ5ŋ',
    'yêng|5': 'iɛ6ŋ',
    'yên|0': 'iɛn',
    'yên|1': 'iɛ2n',
    'yên|2': 'iɛɜn',
    'yên|3': 'iɛ4n',
    'yên|4': 'iɛ5n',
    'yên|5': 'iɛ6n',
    'yêp|0': 'iˈepˈe',
    'yêp|1': 'iˈe2pˈe',
    'yêp|3': 'iˈe4pˈe',
    'yêp|4': 'iˈe5pˈe',
    'yêt|0': 'iˈetˈe',
    'yêt|1': 'iˈe2tˈe',
    'yêt|2': 'iɛɜt̪',
    'yêt|3': 'iˈe4tˈe',
    'yêt|4': 'iˈe5tˈe',
    'yêt|5': 'iɛ6t̪',
    'yêu|0': 'iɛw',
    'yêu|1': 'iɛ2w',
    'yêu|2': 'iɛɜw',
    'yêu|3': 'iɛ4w',
    'yêu|4': 'iɛ5w',
    'yêu|5': 'iɛ6w',
    'âc|0': 'eˌeɪsˈɜːkəmflˌɛkssˈe',
    'âc|1': 'eầsˈe',
    'âc|2': 'əɜc',
    'âc|3': 'eẩsˈe',
    'âc|4': 'eẫsˈe',
    'âc|5': 'ə6c',
    'âm|0': 'əm',
    'âm|1': 'ə2m',
    'âm|2': 'əɜm',
    'âm|3': 'ə4m',
    'âm|4': 'ə5m',
    'âm|5': 'ə6m',
    'âng|0': 'əŋ',
    'âng|1': 'ə2ŋ',
    'âng|2': 'əɜŋ',
    'âng|3': 'ə4ŋ',
    'âng|4': 'ə5ŋ',
    'âng|5': 'ə6ŋ',
    'ân|0': 'ən',
    'ân|1': 'ə2n',
    'ân|2': 'əɜn',
    'ân|3': 'ə4n',
    'ân|4': 'ə5n',
    'ân|5': 'ə6n',
    'âp|0': 'eˌeɪsˈɜːkəmflˌɛkspˈe',
    'âp|1': 'eầpˈe',
    'âp|2': 'əɜp',
    'âp|3': 'eẩpˈe',
    'âp|4': 'eẫpˈe',
    'âp|5': 'ə6p',
    'ât|0': 'eˌeɪsˈɜːkəmflˌɛkstˈe',
    'ât|1': 'eầtˈe',
    'ât|2': 'əɜt̪',
    'ât|3': 'eẩtˈe',
    'ât|4': 'eẫtˈe',
    'ât|5': 'ə6t̪',
    'âu|0': 'ə1w',
    'âu|1': 'ə2w',
    'âu|2': 'əɜw',
    'âu|3': 'ə4w',
    'âu|4': 'ə5w',
    'âu|5': 'ə6w',
    'ây|0': 'əɪ',
    'ây|1': 'əɪ2',
    'ây|2': 'əɪɜ',
    'ây|3': 'əɪ4',
    'ây|4': 'əɪ5',
    'ây|5': 'əɪ6',
    'â|0': 'eˌeɪsˈɜːkəmflˌɛks',
    'â|1': 'eầ',
    'â|2': 'eấ',
    'â|3': 'eẩ',
    'â|4': 'eẫ',
    'â|5': 'eậ',
    'êch|0': 'esˈehˈaɜt',
    'êch|1': 'e2sˈehˈaɜt',
    'êch|2': 'eɜc',
    'êch|3': 'e4sˈehˈaɜt',
    'êch|4': 'e5sˈehˈaɜt',
    'êch|5': 'e6c',
    'êc|0': 'esˈe',
    'êc|1': 'e2sˈe',
    'êc|2': 'iɛɜkh',
    'êc|3': 'e4sˈe',
    'êc|4': 'e5sˈe',
    'êc|5': 'iɛ6kh',
    'êm|0': 'em',
    'êm|1': 'e2m',
    'êm|2': 'eɜm',
    'êm|3': 'e4m',
    'êm|4': 'e5m',
    'êm|5': 'e6m',
    'êng|0': 'iɛ1ŋ',
    'êng|1': 'iɛ2ŋ',
    'êng|2': 'iɛɜŋ',
    'êng|3': 'iɛ4ŋ',
    'êng|4': 'iɛ5ŋ',
    'êng|5': 'iɛ6ŋ',
    'ênh|0': 'eɲ',
    'ênh|1': 'e2ɲ',
    'ênh|2': 'eɜɲ',
    'ênh|3': 'e4ɲ',
    'ênh|4': 'e5ɲ',
    'ênh|5': 'e6ɲ',
    'ên|0': 'en',
    'ên|1': 'e2n',
    'ên|2': 'eɜn',
    'ên|3': 'e4n',
    'ên|4': 'e5n',
    'ên|5': 'e6n',
    'êp|0': 'epˈe',
    'êp|1': 'e2pˈe',
    'êp|2': 'eɜp',
    'êp|3': 'e4pˈe',
    'êp|4': 'e5pˈe',
    'êp|5': 'e6p',
    'êt|0': 'etˈe',
    'êt|1': 'e2tˈe',
    'êt|2': 'eɜt̪',
    'êt|3': 'e4tˈe',
    'êt|4': 'e5tˈe',
    'êt|5': 'e6t̪',
    'êu|0': 'e1w',
    'êu|1': 'e2w',
    'êu|2': 'eɜw',
    'êu|3': 'e4w',
    'êu|4': 'e5w',
    'êu|5': 'e6w',
    'ê|0': 'e',
    'ê|1': 'e2',
    'ê|2': 'eɜ',
    'ê|3': 'e4',
    'ê|4': 'e5',
    'ê|5': 'e6',
    'ôc|0': 'osˈe',
    'ôc|1': 'o2sˈe',
    'ôc|2': 'oɜk',
    'ôc|3': 'o4sˈe',
    'ôc|4': 'o5sˈe',
    'ôc|5': 'o6k',
    'ôi|0': 'oj',
    'ôi|1': 'o2j',
    'ôi|2': 'oɜj',
    'ôi|3': 'o4j',
    'ôi|4': 'o5j',
    'ôi|5': 'o6j',
    'ôm|0': 'om',
    'ôm|1': 'o2m',
    'ôm|2': 'oɜm',
    'ôm|3': 'o4m',
    'ôm|4': 'o5m',
    'ôm|5': 'o6m',
    'ông|0': 'oŋ',
    'ông|1': 'o2ŋ',
    'ông|2': 'oɜŋ',
    'ông|3': 'o4ŋ',
    'ông|4': 'o5ŋ',
    'ông|5': 'o6ŋ',
    'ôn|0': 'on',
    'ôn|1': 'o2n',
    'ôn|2': 'oɜn',
    'ôn|3': 'o4n',
    'ôn|4': 'o5n',
    'ôn|5': 'o6n',
    'ôp|0': 'opˈe',
    'ôp|1': 'o2pˈe',
    'ôp|2': 'oɜp',
    'ôp|3': 'o4pˈe',
    'ôp|4': 'o5pˈe',
    'ôp|5': 'o6p',
    'ôt|0': 'ɑːt',
    'ôt|1': 'o2tˈe',
    'ôt|2': 'oɜt̪',
    'ôt|3': 'o4tˈe',
    'ôt|4': 'o5tˈe',
    'ôt|5': 'o6t̪',
    'ô|0': 'o',
    'ô|1': 'o2',
    'ô|2': 'oɜ',
    'ô|3': 'o4',
    'ô|4': 'o5',
    'ô|5': 'o6',
    'ăc|0': 'eăsˈe',
    'ăc|1': 'eằsˈe',
    'ăc|2': 'aɜc',
    'ăc|3': 'eẳsˈe',
    'ăc|4': 'eẵsˈe',
    'ăc|5': 'a6c',
    'ăm|0': 'am',
    'ăm|1': 'a2m',
    'ăm|2': 'aɜm',
    'ăm|3': 'a4m',
    'ăm|4': 'a5m',
    'ăm|5': 'a6m',
    'ăng|0': 'aŋ',
    'ăng|1': 'a2ŋ',
    'ăng|2': 'aɜŋ',
    'ăng|3': 'a4ŋ',
    'ăng|4': 'a5ŋ',
    'ăng|5': 'a6ŋ',
    'ăn|0': 'an',
    'ăn|1': 'a2n',
    'ăn|2': 'aɜn',
    'ăn|3': 'a4n',
    'ăn|4': 'a5n',
    'ăn|5': 'a6n',
    'ăp|0': 'eăpˈe',
    'ăp|1': 'eằpˈe',
    'ăp|2': 'aɜp',
    'ăp|3': 'eẳpˈe',
    'ăp|4': 'eẵpˈe',
    'ăp|5': 'a6p',
    'ăt|0': 'eătˈe',
    'ăt|1': 'eằtˈe',
    'ăt|2': 'aɜt̪',
    'ăt|3': 'eẳtˈe',
    'ăt|4': 'eẵtˈe',
    'ăt|5': 'a6t̪',
    'ă|0': 'eă',
    'ă|1': 'eằ',
    'ă|2': 'eắ',
    'ă|3': 'eẳ',
    'ă|4': 'eẵ',
    'ă|5': 'eặ',
    'ơc|0': 'əːsˈe',
    'ơc|1': 'əː2sˈe',
    'ơc|2': 'əːɜsˈe',
    'ơc|3': 'əː4sˈe',
    'ơc|4': 'əː5sˈe',
    'ơc|5': 'əː6sˈe',
    'ơi|0': 'əːj',
    'ơi|1': 'əː2j',
    'ơi|2': 'əːɜj',
    'ơi|3': 'əː4j',
    'ơi|4': 'əː5j',
    'ơi|5': 'əː6j',
    'ơm|0': 'əːm',
    'ơm|1': 'əː2m',
    'ơm|2': 'əːɜm',
    'ơm|3': 'əː4m',
    'ơm|4': 'əː5m',
    'ơm|5': 'əː6m',
    'ơn|0': 'əːn',
    'ơn|1': 'əː2n',
    'ơn|2': 'əːɜn',
    'ơn|3': 'əː4n',
    'ơn|4': 'əː5n',
    'ơn|5': 'əː6n',
    'ơp|0': 'əːpˈe',
    'ơp|1': 'əː2pˈe',
    'ơp|2': 'əːɜp',
    'ơp|3': 'əː4pˈe',
    'ơp|4': 'əː5pˈe',
    'ơp|5': 'əː6p',
    'ơt|0': 'əːtˈe',
    'ơt|1': 'əː2tˈe',
    'ơt|2': 'əːɜt̪',
    'ơt|3': 'əː4tˈe',
    'ơt|4': 'əː5tˈe',
    'ơt|5': 'əː6t̪',
    'ơ|0': 'əː',
    'ơ|1': 'əː2',
    'ơ|2': 'əːɜ',
    'ơ|3': 'əː4',
    'ơ|4': 'əː5',
    'ơ|5': 'əː6',
    'ưa|0': 'yə',
    'ưa|1': 'yə2',
    'ưa|2': 'yəɜ',
    'ưa|3': 'yə4',
    'ưa|4': 'yə5',
    'ưa|5': 'yə6',
    'ưc|0': 'ysˈe',
    'ưc|1': 'y2sˈe',
    'ưc|2': 'yɜc',
    'ưc|3': 'y4sˈe',
    'ưc|4': 'y5sˈe',
    'ưc|5': 'y6c',
    'ưi|0': 'yj',
    'ưi|1': 'y2j',
    'ưi|2': 'yɜj',
    'ưi|3': 'y4j',
    'ưi|4': 'y5j',
    'ưi|5': 'y6j',
    'ưm|0': 'ym',
    'ưm|1': 'y2m',
    'ưm|2': 'yɜm',
    'ưm|3': 'y4m',
    'ưm|4': 'y5m',
    'ưm|5': 'y6m',
    'ưng|0': 'yŋ',
    'ưng|1': 'y2ŋ',
    'ưng|2': 'yɜŋ',
    'ưng|3': 'y4ŋ',
    'ưng|4': 'y5ŋ',
    'ưng|5': 'y6ŋ',
    'ưn|0': 'yn',
    'ưn|1': 'y2n',
    'ưn|2': 'yɜn',
    'ưn|3': 'y4n',
    'ưn|4': 'y5n',
    'ưn|5': 'y6n',
    'ưp|0': 'ypˈe',
    'ưp|1': 'y2pˈe',
    'ưp|2': 'yɜpˈe',
    'ưp|3': 'y4pˈe',
    'ưp|4': 'y5pˈe',
    'ưp|5': 'y6pˈe',
    'ưt|0': 'ytˈe',
    'ưt|1': 'y2tˈe',
    'ưt|2': 'yɜt̪',
    'ưt|3': 'y4tˈe',
    'ưt|4': 'y5tˈe',
    'ưt|5': 'y6t̪',
    'ưu|0': 'iw',
    'ưu|1': 'i2w',
    'ưu|2': 'iɜw',
    'ưu|3': 'i4w',
    'ưu|4': 'i5w',
    'ưu|5': 'i6w',
    'ư|0': 'y',
    'ư|1': 'y2',
    'ư|2': 'yɜ',
    'ư|3': 'y4',
    'ư|4': 'y5',
    'ư|5': 'y6',
    'ươc|0': 'yˈəːsˈe',
    'ươc|1': 'yˈəː2sˈe',
    'ươc|2': 'yəɜc',
    'ươc|3': 'yˈəː4sˈe',
    'ươc|4': 'yˈəː5sˈe',
    'ươc|5': 'yə6c',
    'ươi|0': 'yəj',
    'ươi|1': 'yə2j',
    'ươi|2': 'yəɜj',
    'ươi|3': 'yə4j',
    'ươi|4': 'yə5j',
    'ươi|5': 'yə6j',
    'ươm|0': 'yəm',
    'ươm|1': 'yə2m',
    'ươm|2': 'yəɜm',
    'ươm|3': 'yə4m',
    'ươm|4': 'yə5m',
    'ươm|5': 'yə6m',
    'ương|0': 'yəŋ',
    'ương|1': 'yə2ŋ',
    'ương|2': 'yəɜŋ',
    'ương|3': 'yə4ŋ',
    'ương|4': 'yə5ŋ',
    'ương|5': 'yə6ŋ',
    'ươn|0': 'yən',
    'ươn|1': 'yə2n',
    'ươn|2': 'yəɜn',
    'ươn|3': 'yə4n',
    'ươn|4': 'yə5n',
    'ươn|5': 'yə6n',
    'ươp|0': 'yˈəːpˈe',
    'ươp|1': 'yˈəː2pˈe',
    'ươp|2': 'yəɜp',
    'ươp|3': 'yˈəː4pˈe',
    'ươp|4': 'yˈəː5pˈe',
    'ươp|5': 'yə6p',
    'ươt|0': 'yˈəːtˈe',
    'ươt|1': 'yˈəː2tˈe',
    'ươt|2': 'yəɜt̪',
    'ươt|3': 'yˈəː4tˈe',
    'ươt|4': 'yˈəː5tˈe',
    'ươt|5': 'yə6t̪',
    'ươu|0': 'yəw',
    'ươu|1': 'yə2w',
    'ươu|2': 'yəɜw',
    'ươu|3': 'yə4w',
    'ươu|4': 'yə5w',
    'ươu|5': 'yə6w',
  };

  /// Hop cua tat ca tap glide — dung cho onset khong co tap rieng
  /// (nhu `GLIDE.get(onset, GLIDE_UNION)` cua Python).
  static final Set<String> _glideUnion =
      _glide.values.expand((s) => s).toSet();

  // -- Regex (ban dich truc tiep tu ref_g2p.py / ref_normalize.py) --

  static final RegExp _wsRe = RegExp(r'\s+');
  static final RegExp _leadPunctRe = RegExp(r'^([,.!?]+)(.*)$');
  static final RegExp _trailingPunctRe = RegExp(r'^(.*?)([,.!?]+)$');
  static final RegExp _tokenRe = RegExp(r'<en>.*?</en>|[^ \t]+');
  static final RegExp _emotionSplitRe =
      RegExp(r'(\[[^\]]+\]|<\|emotion_\d+\|>)');
  static final RegExp _viWordRe = RegExp(
      r"^[a-zàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ']+$");
  static final RegExp _enWordRe = RegExp(r"^[a-z']+$");
  static final RegExp _dateRe =
      RegExp(r'^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$');
  static final RegExp _isoDateRe =
      RegExp(r'^(\d{4})-(\d{1,2})-(\d{1,2})$');
  static final RegExp _monthYearRe = RegExp(r'^(\d{1,2})[/\.](\d{4})$');
  static final RegExp _timeRe = RegExp(r'^(\d{1,2}):(\d{2})(?::(\d{2}))?$');
  static final RegExp _hourMinRe =
      RegExp(r'^(\d{1,2})[hH](\d{1,2})?(?:[pP](\d{1,2})?)?$');
  static final RegExp _numUnitRe = RegExp(
      r'^([0-9][0-9.,]*)(%|°C|℃|đ|\$|€|¥|£|km/h|m/s|kwh|kw|mw|gw|hz|khz|mhz|ghz|gb|mb|tb|kb|kg|km|cm|mm|mg|ml|ha|m2|m3|m²|cm2|cm²|g|m|l)$',
      caseSensitive: false);
  static final RegExp _fractionRe = RegExp(r'^(\d+)[/](\d+)$');
  static final RegExp _ratioRe = RegExp(r'^(\d+):(\d+)$');
  static final RegExp _rangeRe = RegExp(r'^(\d+)[\-–—](\d+)$');
  static final RegExp _negCommaRe = RegExp(r'^-\d+,\d+$');
  static final RegExp _operatorRe = RegExp(r'[+×÷^=]');
  static final RegExp _xOperatorRe =
      RegExp(r'\dx\d', caseSensitive: false);
  static final RegExp _digitRe = RegExp(r'\d');
  static final RegExp _letterRe = RegExp(r'[A-Za-zÀ-ỹĐđ]');
  static final RegExp _ymdSlashRe =
      RegExp(r'^(\d{4})[/](\d{1,2})[/](\d{1,2})$');
  static final RegExp _romanRe = RegExp(r'^[IVXLCDM]+$');
  static final RegExp _operatorSplitRe = RegExp(r'[+×÷^=xX]');
  static final RegExp _alnumRunRe = RegExp(r'[A-Za-zÀ-ỹĐđ]+|[0-9]+');
  static final RegExp _bareIntRe = RegExp(r'^[0-9]+$');
}

/// Ket qua tach am tiet: onset + rhyme (khong dau thanh) + tone 0..5
/// (0=ngang, 1=huyen, 2=sac, 3=hoi, 4=nga, 5=nang).
class _Decomp {
  const _Decomp(this.onset, this.rhyme, this.tone);
  final String onset;
  final String rhyme;
  final int tone;
}
