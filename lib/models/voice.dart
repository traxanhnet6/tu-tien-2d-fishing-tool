/// Mot giong trong danh muc 2.011 giong VieNeu.
/// Chi chua metadata (ten, gioi tinh, mo ta, nhom ngu dieu) — KHONG chua
/// speaker_emb/style (nang 233MB). Audio giong VieNeu duoc render tren PC.
class Voice {
  final String name;
  final String gender; // 'male' | 'female'
  final String desc;
  final String intonationGroup; // vd 'tram-sau', 'hoi-thoai'... (trich tu desc)

  const Voice({
    required this.name,
    required this.gender,
    required this.desc,
    required this.intonationGroup,
  });

  factory Voice.fromJson(Map<String, dynamic> j) {
    final desc = (j['desc'] as String? ?? '');
    // desc co dang '... (nhóm tram-sau)' — trich nhom
    // (tu 1.0.4 mo ta tieng Viet, duoi '(voice1.pro, nhom ...)' doi thanh
    // '(nhóm ...)' nen regex chap nhan ca 'nhom' cu va 'nhóm' moi).
    var group = 'khac';
    final m = RegExp(r'nh[oó]m\s+([a-z\-]+)').firstMatch(desc);
    if (m != null) group = m.group(1)!;
    return Voice(
      name: j['name'] as String? ?? '',
      gender: j['gender'] as String? ?? '',
      desc: desc,
      intonationGroup: group,
    );
  }

  bool get isMale => gender == 'male';

  /// Nhãn tiếng Việt của nhóm ngữ điệu (slug trong dữ liệu -> tên hiển thị).
  String get groupLabel => _groupLabels[intonationGroup] ?? intonationGroup;

  static const _groupLabels = {
    'tu-tin': 'Tự tin',
    'tram-tinh': 'Trầm tĩnh',
    'hoi-thoai': 'Hội thoại',
    'diu-dang': 'Dịu dàng',
    'vui-tuoi': 'Vui tươi',
    'tram-sau': 'Trầm sâu',
    'cam-xuc-manh': 'Cảm xúc mạnh',
    'ke-chuyen': 'Kể chuyện',
    'nhan-vat': 'Nhân vật',
    'quang-cao-giai-tri': 'Quảng cáo / Giải trí',
    'giao-duc-ban-tin': 'Giáo dục / Bản tin',
    'khac': 'Khác',
  };
  String get genderLabel => isMale ? 'Nam' : 'Nữ';

  /// Ten hien thi gon (bo phan [ID] cuoi ten neu co).
  String get shortName {
    final i = name.indexOf(' [');
    return i > 0 ? name.substring(0, i) : name;
  }
}
