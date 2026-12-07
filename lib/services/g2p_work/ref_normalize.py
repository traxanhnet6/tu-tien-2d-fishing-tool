# -*- coding: utf-8 -*-
"""Reference Python normalizer mirroring the planned Dart implementation.
Measured against sea-g2p Normalizer; the Dart port is a line-by-line
translation of this file."""
import re

DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']

LETTER_NAMES = {
    'a': 'a', 'b': 'bê', 'c': 'xê', 'd': 'đê', 'e': 'e', 'f': 'ép',
    'g': 'gờ', 'h': 'hát', 'i': 'i', 'j': 'giây', 'k': 'ca', 'l': 'lờ',
    'm': 'mờ', 'n': 'nờ', 'o': 'ô', 'p': 'phê', 'q': 'qui', 'r': 'rờ',
    's': 'ét', 't': 'tê', 'u': 'u', 'v': 'vê', 'w': 'vê kép', 'x': 'ích',
    'y': 'y', 'z': 'dét', 'đ': 'đê',
}

ABBREV = {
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
}

BRANDS = {
    'vietcombank': 'việt com bank',
    'viettel': 'việt theo',
}

UNITS = {
    'kg': 'ki lô gam', 'km': 'ki lô mét', 'm': 'mét', 'cm': 'xen ti mét',
    'mm': 'mi li mét', 'g': 'gam', 'mg': 'mi li gam', 'l': 'lít',
    'ml': 'mi li lít', 'ha': 'héc ta', 'm2': 'mét vuông', 'm3': 'mét khối',
    'm²': 'mét bình phương', 'cm2': 'xen ti mét vuông',
    'cm²': 'xen ti mét bình phương', 'km/h': 'ki lô mét trên giờ',
    'm/s': 'mét trên giây', 'kwh': 'ki lô oát giờ', 'kw': 'ki lô oát',
    'mw': 'mê ga oát', 'gw': 'gi ga oát', 'hz': 'héc', 'khz': 'ki lô héc',
    'mhz': 'mê ga héc', 'ghz': 'gi ga héc', 'gb': 'gigabyte',
    'mb': 'megabyte', 'tb': 'terabyte', 'kb': 'kilobyte',
}

UNIT_TRIGGERS = set(UNITS.keys()) | {'đ', '$', '€', '¥', '£', '%', 'vnd',
                                     'usd', 'eur', 'w'}

SYMBOLS = {
    '%': 'phần trăm', '@': 'a còng', '#': 'thăng', '&': 'và', '*': 'sao',
    '=': 'bằng', '+': 'cộng', '<': 'nhỏ hơn', '>': 'lớn hơn', '/': 'trên',
    '~': 'khoảng', '°': 'độ', '©': 'bản quyền', '×': 'nhân', '÷': 'chia',
}

# characters dropped outright by the normalizer
DROP = set('—–_\\|`‰§®™′″“”‘’"')

ROMAN_KEYWORDS = {'chương', 'phần', 'tập', 'quyển', 'mục', 'bài', 'kỳ',
                  'vòng', 'lớp', 'khóa', 'số', 'lần', 'hạng', 'đợt'}


def _read_tens_units(t, u):
    if t == 1:
        s = 'mười'
        if u == 5:
            s += ' lăm'
        elif u:
            s += ' ' + DIGITS[u]
        return s
    s = DIGITS[t] + ' mươi'
    if u == 1:
        s += ' mốt'
    elif u == 5:
        s += ' lăm'
    elif u:
        s += ' ' + DIGITS[u]
    return s


def _read_group(n, leading):
    """Read a 3-digit group. Non-leading zero-hundreds groups get 'không trăm'.
    'lẻ' appears only when hundreds > 0 and tens == 0."""
    if n == 0:
        return ''
    h, t, u = n // 100, (n // 10) % 10, n % 10
    if h == 0 and not leading:
        if t == 0:
            return 'không trăm lẻ ' + DIGITS[u] if u else 'không trăm'
        return 'không trăm ' + _read_tens_units(t, u)
    if h == 0:
        if t == 0:
            return DIGITS[u]
        return _read_tens_units(t, u)
    parts = [DIGITS[h] + ' trăm']
    if t == 0:
        if u:
            parts.append('lẻ ' + DIGITS[u])
    else:
        parts.append(_read_tens_units(t, u))
    return ' '.join(parts)


def _scale(p):
    if p == 0:
        return ''
    if p < 3:
        return ['', 'nghìn', 'triệu'][p]
    cycles, rem = p // 3, p % 3
    pre = 'nghìn ' if rem == 1 else 'triệu ' if rem == 2 else ''
    return pre + 'tỷ' + (' tỷ' * (cycles - 1) if cycles > 1 else '')


def read_integer(n):
    """Read an integer (0 <= n < 10**18) in Vietnamese."""
    if n == 0:
        return 'không'
    groups = []
    while n > 0:
        groups.append(n % 1000)
        n //= 1000
    parts = []
    for i in range(len(groups) - 1, -1, -1):
        g = _read_group(groups[i], i == len(groups) - 1)
        if not g:
            continue
        sc = _scale(i)
        parts.append(g + (' ' + sc if sc else ''))
    return ' '.join(parts)


def read_digits(s):
    # Bo qua ky tu khong phai chu so (vd dau '.' lac trong "1.0"):
    # 1 token lac khong duoc phep lam chet ca cau doc.
    return ' '.join(DIGITS[int(c)] for c in s if c.isdigit())


def read_frac_digits(s):
    """Fractional digit string: strip trailing zeros; 5 -> 'lăm' iff last
    digit and previous digit is non-zero."""
    s = ''.join(c for c in s if c.isdigit()).rstrip('0')
    if not s:
        return None
    out = []
    for i, c in enumerate(s):
        if c == '5' and i == len(s) - 1 and i > 0 and s[i - 1] != '0':
            out.append('lăm')
        else:
            out.append(DIGITS[int(c)])
    return ' '.join(out)


def _parse_int_part(s):
    """Integer part of a decimal: strip leading zeros; all-zero -> 'không' * len.
    Neu phan nguyen con chua dau phan cach (vd "1.0" trong "1.0.2") thi
    doc tung nhom noi bang "cham"/"phay" thay vi int() ca chuoi (tung
    gay ValueError — goc loi Bui gap 2026-12-07)."""
    if '.' in s or ',' in s:
        groups = [g for g in re.split(r'[.,]', s) if g]
        if not groups:
            return 'không'
        sep = 'chấm' if '.' in s else 'phẩy'
        return (' ' + sep + ' ').join(read_integer(int(g)) for g in groups)
    t = s.lstrip('0')
    if t == '':
        return ' '.join(['không'] * len(s))
    return read_integer(int(t))


def read_number_token(tok):
    """Read a pure number token (digits, '.', ',') -> words or None."""
    if not re.fullmatch(r'[0-9][0-9.,]*', tok):
        return None
    if '.' not in tok and ',' not in tok:
        # bare integer
        if len(tok) > 1 and tok.startswith('0'):
            return read_digits(tok)
        n = int(tok)
        if len(tok) >= 7:
            return read_digits(tok)
        return read_integer(n)
    # has separators: whole token is a grouped integer (1.000.000, 12.345.678,
    # 1,234,567) when every group after the first has exactly 3 digits.
    if re.fullmatch(r'\d{1,3}([.,]\d{3}){2,}', tok):
        digits_only = tok.replace('.', '').replace(',', '')
        if set(digits_only) == {'0'}:
            return read_digits(digits_only)
        vals = [int(g) for g in re.split(r'[.,]', tok)]
        parts = []
        ng = len(vals)
        for i, v in enumerate(vals):
            g = _read_group(v, i == 0)
            if not g:
                continue
            sc = _scale(ng - 1 - i)
            parts.append(g + (' ' + sc if sc else ''))
        return ' '.join(parts)
    # So phien ban / so nhieu dau phan cach (1.0.2, 2.1.38): doc tung
    # nhom noi bang "cham"/"phay". Truoc day roi xuong _parse_int_part
    # ("1.0") -> ValueError lam chet ca cau doc (Bui gap 2026-12-07).
    if re.fullmatch(r'\d+([.,]\d+){2,}', tok):
        groups = re.split(r'[.,]', tok)
        sep_word = 'chấm' if '.' in tok else 'phẩy'
        return (' ' + sep_word + ' ').join(
            read_integer(int(g)) for g in groups)
    # find last separator
    last_dot = tok.rfind('.')
    last_comma = tok.rfind(',')
    last = max(last_dot, last_comma)
    int_part, frac_part = tok[:last], tok[last + 1:]
    sep = tok[last]
    # integer part may itself contain separators -> grouped reading
    int_groups = re.split(r'[.,]', int_part)
    int_grouped = None
    if len(int_groups) > 1 and all(len(g) == 3 for g in int_groups[1:]) \
            and 1 <= len(int_groups[0]) <= 3:
        # grouped thousands (dot or comma), with the 0.000 exception
        if set(int_groups[0]) == {'0'}:
            return read_digits(tok.replace('.', '').replace(',', ''))
        vals = [int(g) for g in int_groups]
        parts = []
        ng = len(vals)
        for i, v in enumerate(vals):
            g = _read_group(v, i == 0)
            if not g:
                continue
            sc = _scale(ng - 1 - i)
            parts.append(g + (' ' + sc if sc else ''))
        int_grouped = ' '.join(parts)
    if sep == ',' and len(int_groups) == 1 and ',' not in int_part:
        # single comma: 2-part number
        if set(frac_part) == {'0'}:
            return _parse_int_part(int_part) if int_part else 'không'
        frac = read_frac_digits(frac_part)
        base = _parse_int_part(int_part) if int_part else 'không'
        return base + ' phẩy ' + frac if frac else base
    if sep == '.' and len(int_groups) == 1 and '.' not in int_part:
        # single dot: decimal or thousands
        if len(frac_part) == 3 and set(int_part) != {'0'}:
            # thousands: 1.000 -> 'một nghìn'
            return read_integer(int(int_part) * 1000 + int(frac_part))
        if set(frac_part) == {'0'} and set(int_part) == {'0'}:
            return read_digits(tok.replace('.', ''))
        frac = read_frac_digits(frac_part)
        base = _parse_int_part(int_part) if int_part else 'không'
        return base + ' chấm ' + frac if frac else base
    # mixed separators or multi-group int part
    if int_grouped is not None:
        frac = read_frac_digits(frac_part)
        if frac is None:
            return int_grouped
        word = 'phẩy' if sep == ',' else 'chấm'
        return int_grouped + ' ' + word + ' ' + frac
    # fallback: treat as decimal on last separator
    frac = read_frac_digits(frac_part)
    base = _parse_int_part(int_part) if int_part else 'không'
    word = 'phẩy' if sep == ',' else 'chấm'
    return base + ' ' + word + ' ' + frac if frac else base


def _is_date(d, m, y):
    return 1 <= d <= 31 and 1 <= m <= 12 and 1000 <= y <= 2999


def _expand_token(tok, prev_lower, prev_orig):
    """Expand one whitespace token -> normalized words (may contain spaces)."""
    # --- abbreviation (case-insensitive key) ---
    up = tok.upper()
    if up in ABBREV:
        return ABBREV[up]
    low = tok.lower()
    if low in BRANDS:
        return BRANDS[low]
    # --- URL / email ---
    if '@' in tok or tok.startswith('www.') or tok.startswith('http'):
        return _expand_url_email(tok)
    # --- dates D/M/YYYY, YYYY-MM-DD ---
    m = re.fullmatch(r'(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})', tok)
    if m:
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if _is_date(d, mo, y):
            return f'ngày {read_integer(d)} tháng {read_integer(mo)} năm {read_integer(y)}'
    m = re.fullmatch(r'(\d{4})-(\d{1,2})-(\d{1,2})', tok)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if _is_date(d, mo, y):
            return f'ngày {read_integer(d)} tháng {read_integer(mo)} năm {read_integer(y)}'
    # --- month/year M/YYYY or M.YYYY ---
    m = re.fullmatch(r'(\d{1,2})[/\.](\d{4})', tok)
    if m and 1 <= int(m.group(1)) <= 12:
        return f'tháng {read_integer(int(m.group(1)))} năm {read_integer(int(m.group(2)))}'
    # --- time H:MM(:SS) ---
    m = re.fullmatch(r'(\d{1,2}):(\d{2})(?::(\d{2}))?', tok)
    if m:
        h, mi = int(m.group(1)), int(m.group(2))
        ss = m.group(3)
        if mi <= 59:
            if h <= 23:
                s = f'{read_integer(h)} giờ {read_integer(mi)} phút'
                if ss is not None:
                    s += f' {read_integer(int(ss))} giây'
                return s
            # H >= 24: duration MM:SS
            s = f'{read_integer(h)} phút {read_integer(mi)} giây'
            return s
        # invalid minutes -> ratio below
    # --- NhMM(pSS)? ---
    m = re.fullmatch(r'(\d{1,2})[hH](\d{1,2})?(?:[pP](\d{1,2})?)?', tok)
    if m:
        h = int(m.group(1))
        s = f'{read_integer(h)} giờ'
        if m.group(2) is not None:
            s += f' {read_integer(int(m.group(2)))} phút'
        if m.group(3) is not None:
            s += f' {read_integer(int(m.group(3)))} giây'
        return s
    # --- number with attached unit/currency ---
    m = re.fullmatch(r'([0-9][0-9.,]*)(%|°C|℃|đ|\$|€|¥|£|km/h|m/s|kwh|kw|mw|gw|hz|khz|mhz|ghz|gb|mb|tb|kb|kg|km|cm|mm|mg|ml|ha|m2|m3|m²|cm2|cm²|g|m|l)', tok, re.IGNORECASE)
    if m:
        num, unit = m.group(1), m.group(2).lower()
        if unit == 'đ':
            uw = 'đồng'
        elif unit == '$':
            uw = '<en>u s d</en>'
        elif unit == '€':
            uw = 'euro'
        elif unit == '¥':
            uw = 'yên'
        elif unit == '£':
            uw = 'pound'
        elif unit == '%':
            uw = 'phần trăm'
        elif unit in ('°c', '℃'):
            uw = 'độ xê'
        else:
            uw = UNITS.get(unit)
        if uw:
            numw = _read_number_with_unit(num)
            return f'{numw} {uw}' if numw else tok.lower()
    # --- fraction a/b, ratio a:b ---
    m = re.fullmatch(r'(\d+)[/](\d+)', tok)
    if m:
        return f'{read_integer(int(m.group(1)))} trên {read_integer(int(m.group(2)))}'
    m = re.fullmatch(r'(\d+):(\d+)', tok)
    if m:
        return f'{read_integer(int(m.group(1)))} trên {read_integer(int(m.group(2)))}'
    # --- range a-b / a–b / a—b ---
    m = re.fullmatch(r'(\d+)[\-–—](\d+)', tok)
    if m:
        return f'{_read_number_token_or_digits(m.group(1))} đến {_read_number_token_or_digits(m.group(2))}'
    # --- sign ---
    if tok.startswith('-') and len(tok) > 1 and tok[1].isdigit():
        # minus dropped before comma-decimals (sea-g2p quirk)
        if re.fullmatch(r'-\d+,\d+', tok):
            return _expand_token(tok[1:], prev_lower, prev_orig)
        return 'âm ' + _expand_token(tok[1:], prev_lower, prev_orig)
    if tok.startswith('+') and len(tok) > 1 and tok[1].isdigit():
        return 'cộng ' + _expand_token(tok[1:], prev_lower, prev_orig)
    # --- number with operators inside: 1+1=2, 2x3, 2^3, 10÷2 ---
    # ('x' counts as an operator only between digits, so 'box2' is untouched)
    if (re.search(r'[+×÷^=]', tok) or re.search(r'\dx\d', tok, re.IGNORECASE)) \
            and re.search(r'\d', tok):
        return _expand_operators(tok)
    # --- YYYY/MM/DD (not a date) -> ratio chain ---
    m = re.fullmatch(r'(\d{4})[/](\d{1,2})[/](\d{1,2})', tok)
    if m:
        return ' trên '.join(read_integer(int(g)) for g in m.groups())
    # --- pure number ---
    r = read_number_token(tok)
    if r is not None:
        # unit trigger for long bare numbers: next token is checked by caller
        return r
    # --- alphanumeric: letter/digit runs ---
    if re.search(r'[0-9]', tok) and re.search(r'[A-Za-zÀ-ỹĐđ]', tok):
        return _expand_alnum(tok)
    # --- units / currency as standalone words ---
    if low in UNITS:
        return UNITS[low]
    if low == 'usd':
        return '<en>u s d</en>'
    if low == 'vnd':
        return 'việt nam đồng'
    if low == 'eur':
        return 'euro'
    if low == 'đồng':
        return 'đồng'
    # --- single letter ---
    if len(tok) == 1 and tok.lower() in LETTER_NAMES:
        return LETTER_NAMES[tok.lower()]
    # --- roman numeral after keyword / capitalized name ---
    if re.fullmatch(r'[IVXLCDM]+', tok):
        if prev_lower in ROMAN_KEYWORDS or (prev_orig and prev_orig[0].isupper() and len(prev_orig) > 1):
            v = _roman_value(tok)
            if v:
                return read_integer(v)
        return tok.lower()
    # --- ordinal: thứ/hạng + 1 -> nhất ---
    if tok == '1' and prev_lower in ('thứ', 'hạng'):
        return 'nhất'
    # --- symbols ---
    if tok in SYMBOLS:
        return SYMBOLS[tok]
    return low


def _read_number_token_or_digits(s):
    r = read_number_token(s)
    return r if r is not None else s


def _read_number_with_unit(num):
    """Number attached to a unit: grouped reading even for 7+ digits."""
    r = read_number_token(num)
    if r is None:
        return None
    # undo digit-by-digit for long bare numbers
    if re.fullmatch(r'[0-9]+', num) and len(num) >= 7:
        return read_integer(int(num))
    return r


def _expand_operators(tok):
    # split keeping operators, expand numbers/letters, map operators
    out = []
    for part in re.split(r'([+×÷^=xX])', tok):
        if not part:
            continue
        if part in ('+',):
            out.append('cộng')
        elif part in ('×', 'x', 'X'):
            out.append('nhân')
        elif part == '÷':
            out.append('chia')
        elif part == '^':
            out.append('mũ')
        elif part == '=':
            out.append('bằng')
        elif part.isdigit():
            out.append(read_number_token(part) or part)
        elif len(part) == 1 and part.lower() in LETTER_NAMES:
            out.append(LETTER_NAMES[part.lower()])
        else:
            out.append(part.lower())
    return ' '.join(out)


def _expand_alnum(tok):
    # split into letter/digit runs
    runs = re.findall(r'[A-Za-zÀ-ỹĐđ]+|[0-9]+', tok)
    out = []
    for i, run in enumerate(runs):
        if run.isdigit():
            # grouped if: first digit-run, single preceding letter-run of len 1,
            # no leading zero; else digit-by-digit
            prev = runs[i - 1] if i > 0 else ''
            if i == 1 and len(prev) == 1 and not run.startswith('0') and len(run) <= 6:
                out.append(read_integer(int(run)))
            elif len(run) > 1 and run.startswith('0'):
                out.append(read_digits(run))
            elif len(run) >= 7:
                out.append(read_digits(run))
            else:
                # single digit or (first run after multi-letter): digit-by-digit
                # unless it's a plain number after a 1-letter run handled above
                out.append(read_digits(run) if len(run) > 1 or True else read_integer(int(run)))
        else:
            # letter run
            if len(run) == 1:
                out.append(LETTER_NAMES.get(run.lower(), run.lower()))
            elif run.isupper():
                out.append(' '.join(LETTER_NAMES.get(c.lower(), c.lower()) for c in run))
            else:
                out.append(run.lower())
    return ' '.join(out)


def _expand_url_email(tok):
    t = re.sub(r'^https?://', '', tok, flags=re.IGNORECASE)
    if '@' in t:
        local, domain = t.split('@', 1)
        lp = f'<en>{local.lower()}</en>' if len(local) == 1 else local.lower()
        dp = ' dot '.join(domain.lower().split('.'))
        return f'{lp} at {dp}'
    t = t.rstrip('/')
    parts = re.split(r'[./]', t)
    return ' dot '.join(p for p in parts if p)


def _roman_value(s):
    vals = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}
    total, prev = 0, 0
    for ch in reversed(s):
        v = vals[ch]
        total = total - v if v < prev else total + v
        prev = max(prev, v)
    return total if 0 < total < 4000 else None


def _split_camel(text):
    """Split camelCase boundaries (lower->Upper, acronym->Word like XMLHttp).
    Uses str.isupper()/islower() — the old regex ranges [A-ZÀ-Ỹ] wrongly matched
    lowercase accented vowels (á, ờ, ...) as 'uppercase' and split words like
    'tháng' -> 'th áng'."""
    out = []
    for i, c in enumerate(text):
        if c.isupper() and i > 0:
            prev = text[i - 1]
            nxt = text[i + 1] if i + 1 < len(text) else ''
            if prev.islower() or (prev.isupper() and nxt.islower()):
                out.append(' ')
        out.append(c)
    return ''.join(out)


def normalize(text):
    """Normalize text the way sea-g2p does (without punc_norm)."""
    if not text:
        return ''
    # brackets ( ... ) / [ ... ] / { ... } -> ', ...,' (edge commas trimmed later)
    def _bracket(m):
        inner = m.group(1).strip()
        return f', {inner}, ' if inner else ''
    text = re.sub(r'\(([^()]*)\)', _bracket, text)
    text = re.sub(r'\[([^\[\]]*)\]', _bracket, text)
    text = re.sub(r'\{([^{}]*)\}', _bracket, text)
    # camelCase split: lower->Upper boundary, and acronym->word (XMLHttp -> XML Http)
    text = _split_camel(text)
    # quotes stripped
    text = re.sub(r'[\"“”‘’\']', '', text)
    # drop chars
    text = ''.join(c for c in text if c not in DROP)
    # ellipsis -> '.'
    text = text.replace('...', '.').replace('…', '.')
    # colon / semicolon (not part of time) -> ','
    text = re.sub(r'(?<!\d):(?!\d)', ', ', text)
    text = text.replace(';', ', ')
    # tokenize + expand
    raw_tokens = text.split()
    out_tokens = []
    prev_lower, prev_orig = '', ''
    for i, tok in enumerate(raw_tokens):
        # separate trailing/leading punctuation that is not part of the token
        lead, core, trail = '', tok, ''
        m = re.match(r'^([,.!?]+)(.*)$', tok)
        if m:
            lead, core = m.group(1), m.group(2)
        m = re.match(r'^(.*?)([,.!?]+)$', core)
        if m and core not in ('',):
            core, trail = m.group(1), m.group(2)
        # strip trailing '.' from abbreviations like 'e.g.' -> keep as-is
        if lead:
            out_tokens.append(lead)
        if core:
            # long bare number + following unit word -> grouped reading
            nxt = raw_tokens[i + 1].lower() if i + 1 < len(raw_tokens) else ''
            exp = _expand_token(core, prev_lower, prev_orig)
            if re.fullmatch(r'[0-9]+', core) and len(core) >= 7 \
                    and nxt in UNIT_TRIGGERS:
                exp = read_integer(int(core))
            out_tokens.append(exp)
            prev_lower, prev_orig = core.lower(), core
        if trail:
            out_tokens.append(trail)
    s = ' '.join(out_tokens)
    # whitespace + punctuation cleanup
    s = re.sub(r'\s+', ' ', s)
    s = re.sub(r'\s+([,.!?])', r'\1', s)
    s = re.sub(r',\s*,', ',', s)
    s = re.sub(r'^,\s*', '', s)
    s = re.sub(r',\s*$', '', s)
    s = re.sub(r'\s+', ' ', s).strip()
    # lowercase (keep <en> tags as-is)
    parts = re.split(r'(<en>.*?</en>)', s)
    s = ''.join(p if p.startswith('<en>') else p.lower() for p in parts)
    return s


def punc_norm(text):
    """Force sentence-final punctuation like sea-g2p punc_norm."""
    if not text or not text.strip():
        return text
    words = text.split()
    s = text.strip()
    if len(words) < 5:
        s = re.sub(r'[,.!?;:…]+$', '', s) + '.'
        return s
    if s[-1] in '.!?':
        return s
    s = re.sub(r'[,.!?;:…]+$', '', s) + '.'
    return s
