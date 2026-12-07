import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import '../models/intonation.dart';
import '../models/segment.dart';
import '../services/catalog_service.dart';
import '../services/subtitle_parser.dart';
import '../services/text_file_parser.dart';
import 'reader_screen.dart';

/// Trang chu: nhap/dan van ban, hoac mo file (TXT/DOCX/PDF/SRT/VTT/ASS).
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _textCtl = TextEditingController();
  bool _busy = false;
  String? _status;

  Future<void> _openReader(ReadingProject project) async {
    if (!mounted) return;
    await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => ReaderScreen(project: project)),
    );
  }

  Future<Intonation> _defaultTone() => CatalogService.defaultTone();

  void _readPastedText() async {
    final text = _textCtl.text.trim();
    if (text.isEmpty) {
      setState(() => _status = 'Hãy dán hoặc gõ văn bản trước.');
      return;
    }
    final tone = await _defaultTone();
    final segments = TextFileParser.splitSegments(text);
    _openReader(ReadingProject(
      title: 'Văn bản dán trực tiếp',
      sourceKind: 'paste',
      sourceName: 'Dán trực tiếp',
      roles: [Role(name: 'Người dẫn')],
      segments: [
        for (var i = 0; i < segments.length; i++)
          Segment(
            text: segments[i],
            role: 'Người dẫn',
            voiceName: '',
            intonation: tone,
            index: i,
          ),
      ],
    ));
  }

  Future<void> _pickFile() async {
    setState(() {
      _busy = true;
      _status = null;
    });
    try {
      final res = await FilePicker.platform.pickFiles(
        type: FileType.custom,
        allowedExtensions: ['txt', 'md', 'docx', 'pdf', 'srt', 'vtt', 'ass', 'ssa'],
        withData: true,
      );
      if (res == null || res.files.isEmpty) {
        setState(() => _busy = false);
        return;
      }
      final f = res.files.first;
      final bytes = f.bytes;
      if (bytes == null) throw Exception('Không đọc được file.');
      await _handleFile(f.name, bytes);
    } catch (e) {
      setState(() => _status = 'Lỗi: $e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleFile(String name, Uint8List bytes) async {
    final tone = await _defaultTone();
    final lower = name.toLowerCase();
    final isSubtitle = lower.endsWith('.srt') ||
        lower.endsWith('.vtt') ||
        lower.endsWith('.ass') ||
        lower.endsWith('.ssa');
    if (isSubtitle) {
      final content = String.fromCharCodes(bytes);
      final cues = SubtitleParser.parse(content, name);
      if (cues.isEmpty) throw Exception('Không đọc được dòng phụ đề nào.');
      await _openReader(ReadingProject(
        title: name,
        sourceKind: 'subtitle',
        sourceName: name,
        roles: [Role(name: 'Người dẫn')],
        segments: [
          for (var i = 0; i < cues.length; i++)
            Segment(
              text: cues[i].text,
              role: 'Người dẫn',
              voiceName: '',
              intonation: tone,
              start: cues[i].start,
              end: cues[i].end,
              index: i,
            ),
        ],
      ));
      return;
    }
    final text = await TextFileParser.extract(name, bytes);
    final segments = TextFileParser.splitSegments(text);
    if (segments.isEmpty) throw Exception('File không có văn bản.');
    await _openReader(ReadingProject(
      title: name,
      sourceKind: 'text',
      sourceName: name,
      roles: [Role(name: 'Người dẫn')],
      segments: [
        for (var i = 0; i < segments.length; i++)
          Segment(
            text: segments[i],
            role: 'Người dẫn',
            voiceName: '',
            intonation: tone,
            index: i,
          ),
      ],
    ));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('traxanhnet — Đọc văn bản offline')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Đọc văn bản, phụ đề thành âm thanh — offline, không cần mạng.',
              style: TextStyle(fontSize: 15),
            ),
            const SizedBox(height: 8),
            const Text(
              'Giọng đọc mặc định là giọng VieNeu trên máy (2.011 giọng, '
              'offline). Lần đầu đọc cần giải nén model (~135 MB, hiện '
              'tiến độ rõ ràng). Có thể chuyển sang giọng hệ thống ở '
              'màn hình Đọc hoặc Cài đặt.',
              style: TextStyle(fontSize: 13, color: Colors.grey),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _textCtl,
              maxLines: 8,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                hintText: 'Dán hoặc gõ văn bản vào đây...',
                labelText: 'Văn bản',
              ),
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: _busy ? null : _readPastedText,
              icon: const Icon(Icons.play_arrow),
              label: const Text('Đọc văn bản này'),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: _busy ? null : _pickFile,
              icon: const Icon(Icons.folder_open),
              label: const Text('Mở file: TXT / DOCX / PDF / SRT / VTT / ASS'),
            ),
            if (_busy) ...[
              const SizedBox(height: 16),
              const LinearProgressIndicator(),
            ],
            if (_status != null) ...[
              const SizedBox(height: 12),
              Text(_status!, style: const TextStyle(color: Colors.red)),
            ],
            const SizedBox(height: 24),
            const _FeatureList(),
          ],
        ),
      ),
    );
  }
}

// Gioi thieu nhanh cac tinh nang (khong phai nut gia).
class _FeatureList extends StatelessWidget {
  const _FeatureList();
  @override
  Widget build(BuildContext context) {
    const items = [
      ('Tài liệu nhiều nhân vật', 'Gán giọng riêng cho từng vai, đọc theo ngữ cảnh.'),
      ('Podcast', 'Hội thoại nhiều người dẫn, xuất MP3 nghe liền được.'),
      ('Phụ đề thành âm thanh', 'Đọc SRT/VTT/ASS theo mốc thời gian, chạy ẩn được.'),
      ('Chạy ẩn', 'Tạo file âm thanh vẫn chạy khi tắt màn hình / dùng app khác.'),
      ('Cập nhật phần mềm', 'Kiểm tra bản mới ở mục Cài đặt.'),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Tính năng',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        for (final (t, d) in items)
          ListTile(
            leading: const Icon(Icons.check_circle_outline),
            title: Text(t),
            subtitle: Text(d),
            contentPadding: EdgeInsets.zero,
            dense: true,
          ),
      ],
    );
  }
}
