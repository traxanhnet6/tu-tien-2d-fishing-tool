import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import '../models/intonation.dart';
import '../models/segment.dart';
import '../services/app_settings.dart';
import '../services/background_service.dart';
import '../services/catalog_service.dart';
import '../services/tts_service.dart';
import '../services/vieneu_tts_service.dart';
import '../services/vietnamese_g2p.dart';
import 'model_setup_screen.dart';
import 'voice_picker_screen.dart';

/// Man hinh Doc: hien cac doan, cho gan giong cho tung vai, chon ngu dieu
/// tung doan, doc truc tiep, xuat render-job / tao file am thanh.
///
/// Giong doc mac dinh la VieNeu Nano chay truc tiep tren may
/// (2.011 giong, offline). Lan dau doc can giai nen model (~135 MB) —
/// [ModelSetupScreen] hien tien do thay vi treo im. Co the chuyen sang
/// TTS he thong o Cài đặt hoac ngay tai day.
class ReaderScreen extends StatefulWidget {
  final ReadingProject project;
  const ReaderScreen({super.key, required this.project});
  @override
  State<ReaderScreen> createState() => _ReaderScreenState();
}

class _ReaderScreenState extends State<ReaderScreen> {
  final _tts = TtsService();
  VieNeuTtsService? _vieneu;
  VietnameseG2p? _g2p;
  AppSettings _settings = AppSettings();
  List<Intonation> _tones = [];
  int _playingIndex = -1;
  bool _isPlaying = false;
  bool _rendering = false;
  double _renderProgress = 0;
  String? _renderStatus;
  String? _playStatus;
  bool _preparing = false;

  @override
  void initState() {
    super.initState();
    _loadTones();
    _loadSettings();
  }

  Future<void> _loadTones() async {
    final tones = await CatalogService.tones();
    if (mounted) setState(() => _tones = tones);
  }

  Future<void> _loadSettings() async {
    final s = await AppSettings.load();
    if (mounted) setState(() => _settings = s);
  }

  Future<void> _saveSettings() async => _settings.save();

  @override
  void dispose() {
    _tts.stop();
    _vieneu?.stop();
    super.dispose();
  }

  String _voiceFor(Segment seg) {
    final roleVoice = widget.project.roles
        .where((r) => r.name == seg.role)
        .map((r) => r.voiceName)
        .firstWhere((v) => v.isNotEmpty, orElse: () => '');
    if (roleVoice.isNotEmpty) return roleVoice;
    if (seg.voiceName.isNotEmpty) return seg.voiceName;
    return _settings.defaultVoiceName;
  }

  /// Dam bao VieNeu san sang doc: model da giai nen + engine da nap +
  /// bo chuyen am (G2P) da nap. Mo man hinh chuan bi model neu can.
  /// Tra false neu nguoi dung huy / chon dung he thong.
  Future<bool> _ensureVieNeu() async {
    if (_vieneu != null) return true;
    setState(() => _preparing = true);
    try {
      final probe = VieNeuTtsService();
      if (!await probe.isModelReady) {
        if (!mounted) return false;
        final res = await Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const ModelSetupScreen()),
        );
        if (res == 'system') {
          setState(() {
            _settings.engine = 'system';
            _playStatus = 'Đang dùng giọng hệ thống.';
          });
          await _saveSettings();
          return false;
        }
        if (res != true) return false;
      }
      if (!mounted) return false;
      setState(() => _playStatus = 'Đang nạp bộ chuyển âm tiếng Việt...');
      final g2p = await VietnameseG2p.load();
      if (!mounted) return false;
      final svc = VieNeuTtsService(phonemize: g2p.phonemize);
      await svc.init();
      _g2p = g2p;
      _vieneu = svc;
      setState(() => _playStatus = null);
      return true;
    } catch (e) {
      if (mounted) {
        setState(() => _playStatus =
            'Không dùng được giọng VieNeu: $e — hãy thử lại hoặc chuyển sang giọng hệ thống ở Cài đặt.');
      }
      return false;
    } finally {
      if (mounted) setState(() => _preparing = false);
    }
  }

  /// Doc 1 doan theo engine da chon. Tra false neu nguoi dung huy
  /// (vd dong man hinh chuan bi model) de _playAll dung lai thay vi
  /// hien lai man hinh chuan bi o moi doan.
  Future<bool> _speakSegment(Segment seg) async {
    if (_settings.useVieNeu) {
      if (!await _ensureVieNeu()) {
        // Nguoi dung chon he thong o man hinh chuan bi -> doc bang he thong.
        if (_settings.engine == 'system') {
          await _tts.speak(seg.text, seg.intonation,
              rateMultiplier: _settings.speechRate);
          return true;
        }
        return false;
      }
      await _vieneu!.speak(
        seg.text,
        _voiceFor(seg),
        seg.intonation,
        rateMultiplier: _settings.speechRate,
        contextEmphasis: _settings.contextEmphasis,
      );
      return true;
    } else {
      await _tts.speak(seg.text, seg.intonation,
          rateMultiplier: _settings.speechRate);
      return true;
    }
  }

  Future<void> _playAll() async {
    if (_isPlaying) {
      await _tts.stop();
      await _vieneu?.stop();
      setState(() {
        _isPlaying = false;
        _playingIndex = -1;
      });
      return;
    }
    setState(() {
      _isPlaying = true;
      _playStatus = null;
    });
    try {
      for (var i = 0; i < widget.project.segments.length; i++) {
        if (!_isPlaying) break;
        setState(() => _playingIndex = i);
        final seg = widget.project.segments[i];
        if (!await _speakSegment(seg)) break;
        // Nghi ngan giua cac doan.
        await Future.delayed(const Duration(milliseconds: 300));
        if (!_isPlaying) break;
      }
    } catch (e) {
      if (mounted) {
        setState(() => _playStatus = 'Lỗi khi đọc: $e');
      }
    } finally {
      if (mounted) {
        setState(() {
          _isPlaying = false;
          _playingIndex = -1;
        });
      }
    }
  }

  Future<void> _pickVoiceForRole(Role role) async {
    final picked = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const VoicePickerScreen()),
    );
    if (picked == null) return;
    setState(() {
      role.voiceName = picked;
      // Gan giong nay cho tat ca doan cua vai do.
      for (final seg in widget.project.segments) {
        if (seg.role == role.name) {
          // Segment la immutable — tao lai qua project (don gian: chi luu
          // vao role; khi xuat render-job se lay voice tu role).
        }
      }
    });
  }

  Future<void> _changeTone(Segment seg, Intonation tone) async {
    // Segment immutable — thay bang cach sua truc tiep danh sach (project
    // duoc truyen vao, thay doi tai cho cho don gian).
    final idx = widget.project.segments.indexOf(seg);
    if (idx < 0) return;
    setState(() {
      widget.project.segments[idx] = Segment(
        text: seg.text,
        role: seg.role,
        voiceName: seg.voiceName,
        intonation: tone,
        start: seg.start,
        end: seg.end,
        index: seg.index,
      );
    });
  }

  /// Xuat render-job JSON de PC (VieNeu Nano) render giong VieNeu that.
  Future<void> _exportRenderJob() async {
    final dir = await getApplicationDocumentsDirectory();
    final file = File('${dir.path}/render-job-${DateTime.now().millisecondsSinceEpoch}.json');
    // Dong bo voice tu role vao segment truoc khi xuat.
    final job = widget.project.toRenderJob();
    // Ghi de voice cua segment bang voice cua role (neu role da chon).
    final roleVoice = {
      for (final r in widget.project.roles) r.name: r.voiceName
    };
    final segs = (job['segments'] as List).map((s) {
      final m = Map<String, dynamic>.from(s as Map);
      final rv = roleVoice[m['role']] as String?;
      if (rv != null && rv.isNotEmpty) m['voice'] = rv;
      return m;
    }).toList();
    job['segments'] = segs;
    await file.writeAsString(jsonEncode(job));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Đã xuất render-job: ${file.path}')),
    );
  }

  /// Tao file am thanh chay an (VieNeu tren may neu chon VieNeu,
  /// TTS he thong neu chon he thong; tung doan -> ghep file).
  /// Android: dang ky WorkManager + thong bao tien do. iOS: chi chay khi app mo.
  Future<void> _renderInBackground() async {
    if (_rendering) return;
    if (_settings.useVieNeu && !await _ensureVieNeu()) return;
    setState(() {
      _rendering = true;
      _renderProgress = 0;
      _renderStatus = 'Đang chuẩn bị...';
    });
    try {
      final dir = await getApplicationDocumentsDirectory();
      final outDir = Directory('${dir.path}/audio');
      if (!await outDir.exists()) await outDir.create(recursive: true);
      final outPath =
          '${outDir.path}/${widget.project.title.replaceAll(RegExp(r'[^\w\-]+'), '_')}.wav';
      // Dang ky job chay an (Android WorkManager).
      await enqueueRenderJob(widget.project.toRenderJob());
      // Render truc tiep tung doan (foreground) — van chay duoc khi tat man
      // hinh nho WorkManager + thong bao; neu app bi tat han, WorkManager
      // se chay lai job.
      var done = 0;
      final total = widget.project.segments.length;
      for (var i = 0; i < total; i++) {
        final seg = widget.project.segments[i];
        final partPath = '${outDir.path}/part_$i.wav';
        String? made;
        if (_settings.useVieNeu) {
          made = await _vieneu!.synthesizeToFile(
            seg.text,
            _voiceFor(seg),
            seg.intonation,
            partPath,
            rateMultiplier: _settings.speechRate,
            contextEmphasis: _settings.contextEmphasis,
          );
        } else {
          made = await _tts.synthesizeToFile(
            seg.text,
            seg.intonation,
            partPath,
            rateMultiplier: _settings.speechRate,
          );
        }
        done++;
        if (mounted) {
          setState(() {
            _renderProgress = done / total;
            _renderStatus = 'Đã xong $done/$total đoạn';
          });
        }
        await showProgressNotification(done, total);
        if (made == null && !_settings.useVieNeu && Platform.isIOS) {
          // iOS + TTS he thong khong xuat file truc tiep duoc — bao ro.
          if (mounted) {
            setState(() {
              _renderStatus =
                  'iOS không xuất file trực tiếp được bằng giọng hệ thống. '
                  'Hãy chọn giọng VieNeu hoặc dùng render-job trên PC.';
            });
          }
          return;
        }
      }
      await showDoneNotification(outPath);
      if (mounted) {
        setState(() {
          _renderStatus = 'Đã tạo xong: $outPath';
        });
      }
    } catch (e) {
      if (mounted) setState(() => _renderStatus = 'Lỗi: $e');
    } finally {
      if (mounted) setState(() => _rendering = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final project = widget.project;
    final rate = _settings.speechRate;
    return Scaffold(
      appBar: AppBar(
        title: Text(project.title, maxLines: 1, overflow: TextOverflow.ellipsis),
        actions: [
          IconButton(
            icon: const Icon(Icons.file_download),
            tooltip: 'Xuất render-job (PC VieNeu)',
            onPressed: _exportRenderJob,
          ),
        ],
      ),
      body: Column(
        children: [
          // Giong doc + toc do
          Card(
            margin: const EdgeInsets.fromLTRB(12, 12, 12, 4),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SegmentedButton<String>(
                    segments: const [
                      ButtonSegment(
                          value: 'vieneu', label: Text('Giọng VieNeu')),
                      ButtonSegment(
                          value: 'system', label: Text('Giọng hệ thống')),
                    ],
                    selected: {_settings.engine},
                    onSelectionChanged: (s) async {
                      setState(() => _settings.engine = s.first);
                      await _saveSettings();
                    },
                  ),
                  Row(
                    children: [
                      const Text('Tốc độ đọc'),
                      Expanded(
                        child: Slider(
                          value: rate,
                          min: AppSettings.minRate,
                          max: AppSettings.maxRate,
                          divisions: 20,
                          label:
                              '${rate.toStringAsFixed(2)}× — ${AppSettings.rateLabel(rate)}',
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
                          '${rate.toStringAsFixed(2)}× · ${AppSettings.rateLabel(rate)}',
                          textAlign: TextAlign.end,
                        ),
                      ),
                    ],
                  ),
                  // Nhan nha theo ngu canh (1.0.4, chi ap cho giong VieNeu):
                  // cau hoi cham + nghi dai, cam than nhanh nhe, doi thoai
                  // cham, dau luoc nghi dai. Mac dinh bat.
                  SwitchListTile(
                    title: const Text('Nhấn nhá theo ngữ cảnh'),
                    subtitle: const Text(
                        'Câu hỏi, cảm thán, đối thoại, dấu "..." được đọc khác nhau'),
                    value: _settings.contextEmphasis,
                    contentPadding: EdgeInsets.zero,
                    onChanged: (v) async {
                      setState(() => _settings.contextEmphasis = v);
                      await _saveSettings();
                    },
                  ),
                ],
              ),
            ),
          ),
          if (_preparing) ...[
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: LinearProgressIndicator(),
            ),
          ],
          if (_playStatus != null) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              child: Text(
                _playStatus!,
                style: TextStyle(
                  color: _playStatus!.startsWith('Không') ||
                          _playStatus!.startsWith('Lỗi')
                      ? Colors.red
                      : Colors.teal,
                ),
              ),
            ),
          ],
          // Vai + giong
          SizedBox(
            height: 64,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              children: [
                for (final role in project.roles)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ActionChip(
                      avatar: const Icon(Icons.person, size: 18),
                      label: Text(role.voiceName.isEmpty
                          ? '${role.name}: chưa chọn giọng'
                          : '${role.name}: ${role.voiceName}'),
                      onPressed: () => _pickVoiceForRole(role),
                    ),
                  ),
              ],
            ),
          ),
          if (_rendering) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  LinearProgressIndicator(value: _renderProgress),
                  const SizedBox(height: 4),
                  Text(_renderStatus ?? ''),
                ],
              ),
            ),
          ] else if (_renderStatus != null) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text(_renderStatus!,
                  style: const TextStyle(color: Colors.teal)),
            ),
          ],
          Expanded(
            child: ListView.builder(
              itemCount: project.segments.length,
              itemBuilder: (context, i) {
                final seg = project.segments[i];
                final active = i == _playingIndex;
                return Card(
                  color: active ? Colors.teal.shade50 : null,
                  margin:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  child: ListTile(
                    leading: CircleAvatar(
                      child: Text('${seg.index + 1}'),
                    ),
                    title: Text(seg.text, maxLines: 4, overflow: TextOverflow.ellipsis),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (seg.isSubtitle)
                          Text(
                              'Phụ đề ${_fmt(seg.start!)} → ${_fmt(seg.end!)} · ${seg.role}'),
                        if (!seg.isSubtitle) Text('Vai: ${seg.role}'),
                        const SizedBox(height: 4),
                        if (_tones.isNotEmpty)
                          DropdownButton<Intonation>(
                            value: _tones.firstWhere(
                              (t) => t.id == seg.intonation.id,
                              orElse: () => _tones.first,
                            ),
                            isDense: true,
                            items: [
                              for (final t in _tones)
                                DropdownMenuItem(value: t, child: Text(t.name)),
                            ],
                            onChanged: (t) {
                              if (t != null) _changeTone(seg, t);
                            },
                          ),
                      ],
                    ),
                    trailing: IconButton(
                      icon: Icon(active
                          ? Icons.volume_up
                          : Icons.play_arrow),
                      onPressed: () async {
                        if (_isPlaying) return;
                        setState(() => _playingIndex = i);
                        try {
                          await _speakSegment(seg);
                        } catch (e) {
                          if (mounted) {
                            setState(
                                () => _playStatus = 'Lỗi khi đọc: $e');
                          }
                        }
                        if (mounted) setState(() => _playingIndex = -1);
                      },
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
      bottomNavigationBar: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Expanded(
              child: FilledButton.icon(
                onPressed: _preparing ? null : _playAll,
                icon: Icon(_isPlaying ? Icons.stop : Icons.play_arrow),
                label: Text(_isPlaying ? 'Dừng' : 'Đọc tất cả'),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _rendering ? null : _renderInBackground,
                icon: const Icon(Icons.audiotrack),
                label: const Text('Tạo file âm thanh (chạy ẩn)'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  static String _fmt(Duration d) {
    String two(int n) => n.toString().padLeft(2, '0');
    return '${two(d.inMinutes)}:${two(d.inSeconds % 60)}';
  }
}
