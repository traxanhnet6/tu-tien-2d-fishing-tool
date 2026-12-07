import 'package:flutter/material.dart';
import '../services/vieneu_tts_service.dart';

/// Man hinh chuan bi model VieNeu lan dau mo app.
///
/// Ban 1.0.1 dong goi model (~135 MB) trong APK nhung khong co giao dien
/// nao cho buoc giai nen — app mo len im lang, nguoi dung tuong app
/// "vo chua hoat dong" (Bui bao 10:09 2026-12-07). Man hinh nay:
/// - Hien tien do giai nen tung file model (ten file + so file xong).
/// - Nap engine xong moi cho vao doc; loi hien ro + nut "Thử lại".
/// - Cho phep bo qua: dung TTS he thong thay vi VieNeu.
///
/// Ket qua tra ve qua Navigator.pop:
/// - `true`: model san sang, vao doc bang VieNeu.
/// - `'system'`: dung TTS he thong.
/// - `false` (hoac null): de sau / huy.
class ModelSetupScreen extends StatefulWidget {
  const ModelSetupScreen({super.key});
  @override
  State<ModelSetupScreen> createState() => _ModelSetupScreenState();
}

class _ModelSetupScreenState extends State<ModelSetupScreen> {
  final _svc = VieNeuTtsService();
  String _status = 'Đang chuẩn bị...';
  String _file = '';
  double _progress = 0;
  String? _error;
  bool _busy = true;

  @override
  void initState() {
    super.initState();
    _run();
  }

  Future<void> _run() async {
    setState(() {
      _busy = true;
      _error = null;
      _status = 'Đang giải nén model VieNeu (lần đầu, ~135 MB)...';
      _file = '';
      _progress = 0;
    });
    try {
      final ok = await _svc.init(onProgress: (file, done, total) {
        if (!mounted) return;
        setState(() {
          _file = file;
          _progress = total > 0 ? done / total : 0;
          _status = total > 0
              ? 'Đang giải nén model... ($done/$total file)'
              : 'Đang giải nén model...';
        });
      });
      if (!mounted) return;
      if (ok) {
        setState(() {
          _status = 'Model đã sẵn sàng!';
          _progress = 1;
        });
        await Future.delayed(const Duration(milliseconds: 400));
        if (!mounted) return;
        Navigator.of(context).pop(true);
        return;
      }
      setState(() {
        _busy = false;
        _error = 'Model vẫn thiếu file sau khi giải nén. '
            'Hãy thử lại hoặc dùng giọng hệ thống.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _error = '$e';
        _status = 'Chuẩn bị model thất bại.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Chuẩn bị giọng VieNeu')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Lần đầu mở app cần giải nén model giọng đọc VieNeu '
              '(~135 MB, chỉ 1 lần). Sau đó đọc offline hoàn toàn, '
              'không cần mạng.',
              style: TextStyle(fontSize: 15),
            ),
            const SizedBox(height: 24),
            LinearProgressIndicator(value: _busy ? _progress : null),
            const SizedBox(height: 12),
            Text(_status, style: const TextStyle(fontSize: 15)),
            if (_file.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(_file, style: const TextStyle(color: Colors.grey)),
            ],
            if (_error != null) ...[
              const SizedBox(height: 16),
              Text(
                'Lỗi: $_error',
                style: const TextStyle(color: Colors.red, fontSize: 14),
              ),
            ],
            const Spacer(),
            if (_error != null)
              FilledButton.icon(
                onPressed: _busy ? null : _run,
                icon: const Icon(Icons.refresh),
                label: const Text('Thử lại'),
              ),
            if (_error != null) const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).pop('system'),
              icon: const Icon(Icons.record_voice_over),
              label: const Text('Dùng giọng hệ thống thay thế'),
            ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: _busy ? null : () => Navigator.of(context).pop(false),
              child: const Text('Để sau'),
            ),
          ],
        ),
      ),
    );
  }
}
