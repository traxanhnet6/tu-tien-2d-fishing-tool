import 'dart:io';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/app_settings.dart';
import '../services/update_service.dart';
import '../services/vieneu_tts_service.dart';
import 'model_setup_screen.dart';
import 'voice_picker_screen.dart';

/// Cai dat + muc "Cap nhat phan mem".
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  String _version = '';
  String? _updateStatus;
  UpdateInfo? _update;
  bool _checking = false;
  double _dlProgress = 0;
  bool _downloading = false;
  AppSettings _settings = AppSettings();
  bool _modelReady = false;
  bool _modelChecking = true;

  @override
  void initState() {
    super.initState();
    _loadVersion();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    final s = await AppSettings.load();
    final ready = await VieNeuTtsService().isModelReady;
    if (!mounted) return;
    setState(() {
      _settings = s;
      _modelReady = ready;
      _modelChecking = false;
    });
  }

  Future<void> _saveSettings() async => _settings.save();

  Future<void> _pickDefaultVoice() async {
    final picked = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const VoicePickerScreen()),
    );
    if (picked == null) return;
    setState(() => _settings.defaultVoiceName = picked);
    await _saveSettings();
  }

  Future<void> _openModelSetup() async {
    final res = await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const ModelSetupScreen()),
    );
    if (!mounted) return;
    if (res == true) {
      setState(() => _modelReady = true);
    } else if (res == 'system') {
      setState(() => _settings.engine = 'system');
      await _saveSettings();
    }
  }

  Future<void> _loadVersion() async {
    final v = await UpdateService.currentVersion();
    if (mounted) setState(() => _version = v);
  }

  Future<void> _checkUpdate() async {
    setState(() {
      _checking = true;
      _updateStatus = null;
      _update = null;
    });
    try {
      final info = await UpdateService.checkForUpdate();
      if (!mounted) return;
      if (info == null) {
        setState(() => _updateStatus = 'Bạn đang dùng bản mới nhất ($_version).');
      } else {
        setState(() {
          _update = info;
          _updateStatus = 'Có bản mới: ${info.version}';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _updateStatus = 'Không kiểm tra được: $e');
      }
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  Future<void> _downloadAndInstall() async {
    final info = _update;
    if (info == null) return;
    if (Platform.isIOS) {
      // iOS khong cai IPA ngoai store — mo TestFlight/App Store.
      setState(() => _updateStatus =
          'iOS không cài được IPA ngoài App Store. Hãy cập nhật qua TestFlight/App Store.');
      return;
    }
    if (info.apkUrl.isEmpty) {
      setState(() => _updateStatus = 'Bản mới chưa có link tải APK.');
      return;
    }
    setState(() {
      _downloading = true;
      _dlProgress = 0;
    });
    try {
      final dir = await getTemporaryDirectory();
      final savePath = '${dir.path}/doc-van-ban-${info.version}.apk';
      await UpdateService.downloadApk(info.apkUrl, savePath,
          onProgress: (rec, total) {
        if (mounted && total > 0) {
          setState(() => _dlProgress = rec / total);
        }
      });
      if (!mounted) return;
      setState(() {
        _downloading = false;
        _updateStatus = 'Đã tải xong. Bấm "Mở file APK" để cài đặt.';
      });
      // Mo trinh cai dat cua he thong (can quyen cai dat ung dung).
      final uri = Uri.file(savePath);
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _downloading = false;
          _updateStatus = 'Tải thất bại: $e';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Cài đặt')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: const Text('Phiên bản hiện tại'),
            subtitle: Text(_version.isEmpty ? '...' : _version),
          ),
          const Divider(),
          const Text('Giọng đọc',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          SegmentedButton<String>(
            segments: const [
              ButtonSegment(value: 'vieneu', label: Text('Giọng VieNeu')),
              ButtonSegment(value: 'system', label: Text('Giọng hệ thống')),
            ],
            selected: {_settings.engine},
            onSelectionChanged: (s) async {
              setState(() => _settings.engine = s.first);
              await _saveSettings();
            },
          ),
          const SizedBox(height: 8),
          const Text(
            'Giọng VieNeu: 2.011 giọng, đọc trực tiếp trên máy, offline. '
            'Giọng hệ thống: giọng TTS có sẵn của điện thoại.',
            style: TextStyle(color: Colors.grey),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Text('Tốc độ đọc'),
              Expanded(
                child: Slider(
                  value: _settings.speechRate,
                  min: AppSettings.minRate,
                  max: AppSettings.maxRate,
                  divisions: 20,
                  label:
                      '${_settings.speechRate.toStringAsFixed(2)}× — ${AppSettings.rateLabel(_settings.speechRate)}',
                  onChanged: (v) {
                    setState(() => _settings.speechRate = v);
                  },
                  onChangeEnd: (v) async {
                    setState(() => _settings.speechRate = v);
                    await _saveSettings();
                  },
                ),
              ),
              SizedBox(
                width: 86,
                child: Text(
                  '${_settings.speechRate.toStringAsFixed(2)}× · ${AppSettings.rateLabel(_settings.speechRate)}',
                  textAlign: TextAlign.end,
                ),
              ),
            ],
          ),
          ListTile(
            leading: const Icon(Icons.person),
            title: const Text('Giọng mặc định'),
            subtitle: Text(_settings.defaultVoiceName),
            trailing: const Icon(Icons.chevron_right),
            onTap: _pickDefaultVoice,
          ),
          ListTile(
            leading: Icon(
              _modelReady ? Icons.check_circle : Icons.downloading,
              color: _modelReady ? Colors.teal : null,
            ),
            title: const Text('Model giọng VieNeu'),
            subtitle: Text(_modelChecking
                ? 'Đang kiểm tra...'
                : _modelReady
                    ? 'Đã sẵn sàng trên máy (~135 MB)'
                    : 'Chưa giải nén — bấm để chuẩn bị (lần đầu, ~135 MB)'),
            trailing: const Icon(Icons.chevron_right),
            onTap: _openModelSetup,
          ),
          const Divider(),
          const Text('Cập nhật phần mềm',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          const Text(
            'App kiểm tra bản mới từ file version.json trên máy chủ. '
            'Android: tải APK mới về rồi mở trình cài đặt (bạn tự bấm Cài đặt). '
            'iOS: cập nhật qua TestFlight/App Store.',
            style: TextStyle(color: Colors.grey),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: _checking ? null : _checkUpdate,
            icon: const Icon(Icons.system_update),
            label: Text(_checking ? 'Đang kiểm tra...' : 'Kiểm tra cập nhật'),
          ),
          if (_updateStatus != null) ...[
            const SizedBox(height: 12),
            Text(_updateStatus!),
          ],
          if (_update != null) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Bản mới: ${_update!.version}',
                        style: const TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    const Text('Có gì mới:',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    Text(_update!.changelog),
                    if (_update!.notes.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Text(_update!.notes,
                          style: const TextStyle(color: Colors.grey)),
                    ],
                    const SizedBox(height: 12),
                    if (_downloading) ...[
                      LinearProgressIndicator(value: _dlProgress),
                      const SizedBox(height: 8),
                      Text('Đang tải: ${(_dlProgress * 100).toStringAsFixed(0)}%'),
                    ] else
                      FilledButton.icon(
                        onPressed: _downloadAndInstall,
                        icon: const Icon(Icons.download),
                        label: Text(Platform.isIOS
                            ? 'Mở TestFlight/App Store'
                            : 'Tải và cài bản mới'),
                      ),
                  ],
                ),
              ),
            ),
          ],
          const Divider(),
          const Text('Giới hạn đã biết',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          const Text(
            '• Giọng VieNeu (2.011 giọng) đọc trực tiếp trên máy, offline. '
            'Lần đầu cần giải nén model ~135 MB (màn hình chuẩn bị hiện '
            'tiến độ từng file; lỗi hiện rõ + thử lại được).\n'
            '• Tốc độ đọc mặc định 0,85× (chậm hơn trước); chỉnh ở mục '
            'Giọng đọc trên đây hoặc ngay màn hình Đọc.\n'
            '• iOS: tạo file âm thanh chỉ chạy khi app mở (chạy nền rất hạn chế).\n'
            '• PDF scan/ảnh (không có lớp chữ) chưa đọc được — cần OCR.',
            style: TextStyle(color: Colors.grey),
          ),
        ],
      ),
    );
  }
}
