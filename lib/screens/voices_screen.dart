import 'package:flutter/material.dart';
import '../models/voice.dart';
import '../services/catalog_service.dart';

/// Tab "Giong doc": duyet 2.011 giong VieNeu (ten, gioi tinh, nhom ngu dieu).
/// Bam vao 1 giong de xem mo ta day du.
class VoicesScreen extends StatefulWidget {
  const VoicesScreen({super.key});
  @override
  State<VoicesScreen> createState() => _VoicesScreenState();
}

class _VoicesScreenState extends State<VoicesScreen> {
  final _searchCtl = TextEditingController();
  List<Voice> _all = [];
  List<Voice> _shown = [];
  String _genderFilter = 'all';
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
    _searchCtl.addListener(_applyFilter);
  }

  Future<void> _load() async {
    final all = await CatalogService.voices();
    if (!mounted) return;
    setState(() {
      _all = all;
      _loading = false;
    });
    _applyFilter();
  }

  void _applyFilter() {
    final q = _searchCtl.text.trim().toLowerCase();
    var list = _all;
    if (_genderFilter == 'male') {
      list = list.where((v) => v.isMale).toList();
    } else if (_genderFilter == 'female') {
      list = list.where((v) => !v.isMale).toList();
    }
    if (q.isNotEmpty) {
      list = list
          .where((v) =>
              v.name.toLowerCase().contains(q) ||
              v.desc.toLowerCase().contains(q))
          .toList();
    }
    setState(() => _shown = list.take(200).toList());
  }

  void _showDetail(Voice v) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text(v.shortName),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Giới tính: ${v.genderLabel}'),
              Text('Nhóm ngữ điệu: ${v.groupLabel}'),
              const SizedBox(height: 8),
              Text(v.desc),
              const SizedBox(height: 12),
              const Text(
                'Để nghe giọng này đọc, hãy gán nó cho 1 vai ở màn hình Đọc '
                'rồi bấm phát — app đọc bằng VieNeu trực tiếp trên máy.',
                style: TextStyle(color: Colors.grey),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Đóng'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Giọng đọc (${_all.length})')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: TextField(
              controller: _searchCtl,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                hintText: 'Tìm giọng theo tên, mô tả...',
                prefixIcon: Icon(Icons.search),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'all', label: Text('Tất cả')),
                ButtonSegment(value: 'male', label: Text('Nam')),
                ButtonSegment(value: 'female', label: Text('Nữ')),
              ],
              selected: {_genderFilter},
              onSelectionChanged: (s) {
                setState(() => _genderFilter = s.first);
                _applyFilter();
              },
            ),
          ),
          const SizedBox(height: 8),
          if (_loading)
            const Expanded(child: Center(child: CircularProgressIndicator()))
          else
            Expanded(
              child: ListView.builder(
                itemCount: _shown.length,
                itemBuilder: (context, i) {
                  final v = _shown[i];
                  return ListTile(
                    leading: CircleAvatar(child: Text(v.isMale ? 'N' : 'Nữ')),
                    title: Text(v.shortName,
                        maxLines: 1, overflow: TextOverflow.ellipsis),
                    subtitle: Text(
                      '${v.genderLabel} · Nhóm: ${v.groupLabel}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    onTap: () => _showDetail(v),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }
}
