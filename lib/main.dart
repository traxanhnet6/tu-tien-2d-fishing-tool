import 'package:flutter/material.dart';
import 'screens/home_screen.dart';
import 'screens/voices_screen.dart';
import 'screens/jobs_screen.dart';
import 'screens/settings_screen.dart';
import 'services/background_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Khoi tao chay an khong duoc phep lam chet app: neu WorkManager /
  // thong bao loi tren may nay, app van mo binh thuong (chi mat tinh
  // nang chay an) thay vi dung o man hinh trang.
  try {
    await initBackground();
  } catch (e) {
    debugPrint('initBackground that bai (bo qua): $e');
  }
  runApp(const DocVanBanApp());
}

class DocVanBanApp extends StatelessWidget {
  const DocVanBanApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'traxanhnet',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.teal),
        useMaterial3: true,
      ),
      home: const MainShell(),
    );
  }
}

class MainShell extends StatefulWidget {
  const MainShell({super.key});
  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _idx = 0;
  final _pages = const [
    HomeScreen(),
    VoicesScreen(),
    JobsScreen(),
    SettingsScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: _pages[_idx],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _idx,
        onDestinationSelected: (i) => setState(() => _idx = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home), label: 'Trang chủ'),
          NavigationDestination(icon: Icon(Icons.record_voice_over), label: 'Giọng đọc'),
          NavigationDestination(icon: Icon(Icons.audiotrack), label: 'File âm thanh'),
          NavigationDestination(icon: Icon(Icons.settings), label: 'Cài đặt'),
        ],
      ),
    );
  }
}
