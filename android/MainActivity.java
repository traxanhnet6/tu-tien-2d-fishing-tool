package com.traxanhnet.solaretouch;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.graphics.*;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.text.InputType;
import android.util.Rational;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.Executor;

// Solare Touch 2.2.0 — Java thuần 1 file, chỉ android.*/java.*/org.json.
// Máy chủ: /stream /input /stats /snapshot /clipboard /file /files
//          /schedule /log /restart /ocr /audio /hermes/*, token header X-Token.
public class MainActivity extends Activity {
    static final double SW = 1920, SH = 1440; // màn máy chủ, lưới 3x2 khung 640x720
    JSONArray profiles;
    int current = 0;
    double cropX = 0, cropY = 0, cropW = SW, cropH = SH;
    int qualityIdx = 1;
    final int[][] qualities = {{1024, 12, 12}, {1280, 12, 12}, {1600, 10, 8}};
    final String[] qLabels = {"Nhẹ", "Vừa", "Nét"};
    ImageView imageView;
    TextView status, cursorView;
    Button rightBtn, qualityBtn, gameBtn;
    LinearLayout bar;
    FrameLayout root, overlay;
    boolean rightMode = false, middleMode = false;
    volatile boolean streaming = false;
    volatile int streamGen = 0;
    Thread streamThread;
    volatile int frameCount = 0;
    volatile Bitmap lastBitmap = null;
    Handler handler = new Handler(Looper.getMainLooper());
    SharedPreferences sp;
    // chế độ chạm: 0 thường, 1 chỉ xem, 2 trackpad, 3 khóa kéo
    int touchMode = 0;
    final String[] modeLabels = {"Màn cảm ứng", "Chỉ xem", "Trackpad", "Khóa kéo"};
    int frameMode = 0; // 0 Toàn, 1 Lưới, 2..7 Khung 1..6
    boolean autoQuality = true, vibrateOn = true, nightBar = true, lockLandscape = true;
    boolean bossWatch = false, overlayOn = false, moveControls = false;
    int lowFpsStreak = 0;
    String statsLine = "";
    long lastMoveSent = 0, lastTouchSX = 960, lastTouchSY = 720;
    double cursorSX = 960, cursorSY = 720;
    boolean dragLocked = false;
    // touch
    float touchStartX, touchStartY, lastX, lastY;
    long touchStartTime = 0;
    boolean mouseDown = false, longFired = false, movedFar = false;
    Runnable longPress;
    float pinchStartDist = 0;
    double pinchStartCropW = SW;
    float pinchCenterX, pinchCenterY;
    float twoStartX, twoStartY, lastTwoY;
    // 3 ngón
    long threeStartTime = 0;
    float threeStartY = 0;
    boolean threeActive = false;
    // macro
    boolean macroRecording = false;
    JSONArray macroEvents = new JSONArray();
    long macroLastTime = 0;
    // ghi màn hình
    volatile boolean recording = false;
    MediaCodec recCodec;
    MediaMuxer recMuxer;
    Surface recSurface;
    Thread recDrain;
    File recFile;
    PowerManager.WakeLock recWake;
    // nhật ký cục bộ (báo lỗi)
    final StringBuilder localLog = new StringBuilder();
    int notifId = 100;
    long lastBossAlert = 0;
    boolean disconnectAlerted = false, historyLogged = false;
    final Set<String> joyKeys = new HashSet<>();
    final Set<String> padKeys = new HashSet<>();

    JSONObject profile() {
        try { return profiles.getJSONObject(current); } catch (Exception e) { return new JSONObject(); }
    }
    String host() { return profile().optString("host", "100.87.37.127"); }
    int port() { return profile().optInt("port", 6081); }
    String token() { return profile().optString("token", "gmn8h824"); }
    String pname() { return profile().optString("name", "Solare"); }
    String base() { return baseOf(profile()); }
    String baseOf(JSONObject p) {
        String sch = p.optString("scheme", p.optInt("port", 6081) == 443 ? "https" : "http");
        int pt = p.optInt("port", 6081);
        return sch + "://" + p.optString("host") + (pt == 443 && sch.equals("https") ? "" : ":" + pt);
    }
    // Tu noi khong can Tailscale: may chu dang URL tunnel moi nhat len topic
    // nay, app doc khi mo / mat ket noi roi noi thang HTTPS.
    static final String TUNNEL_TOPIC = "solare-touch-6020f30c80504b6d78cc";
    long lastDiscovery = 0, lastInputFailToast = 0;
    final java.util.concurrent.ExecutorService inputExec =
        java.util.concurrent.Executors.newSingleThreadExecutor();
    void discoverTunnel(Runnable done) {
        long now = System.currentTimeMillis();
        if (now - lastDiscovery < 45000) { done.run(); return; }
        lastDiscovery = now;
        new Thread(() -> {
            String found = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(
                    "https://ntfy.sh/" + TUNNEL_TOPIC + "/json?poll=1&since=12h").openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000);
                String body = new String(readAllBytes(c.getInputStream(), 200000), "UTF-8");
                String[] lines = body.split("\n");
                for (int i = lines.length - 1; i >= 0 && found == null; i--) {
                    try {
                        String msg = new JSONObject(lines[i]).optString("message", "").trim();
                        java.net.URI u = new java.net.URI(msg);
                        if (u.getHost() != null && u.getHost().endsWith(".trycloudflare.com"))
                            found = u.getHost();
                    } catch (Exception ignored) {}
                }
                c.disconnect();
            } catch (Exception ignored) {}
            final String host = found;
            handler.post(() -> {
                if (host != null) {
                    try {
                        int idx = -1;
                        for (int i = 0; i < profiles.length(); i++)
                            if ("Solare".equals(profiles.getJSONObject(i).optString("name"))) idx = i;
                        if (idx < 0) {
                            JSONObject np = new JSONObject();
                            np.put("name", "Solare"); np.put("host", host); np.put("port", 443);
                            np.put("scheme", "https"); np.put("token", "gmn8h824");
                            JSONArray na = new JSONArray(); na.put(np);
                            for (int i = 0; i < profiles.length(); i++) na.put(profiles.get(i));
                            profiles = na; current = 0; saveProfiles();
                        } else {
                            JSONObject pr = profiles.getJSONObject(idx);
                            if (!host.equals(pr.optString("host")) || pr.optInt("port") != 443) {
                                pr.put("host", host); pr.put("port", 443); pr.put("scheme", "https");
                                current = idx; saveProfiles();
                                logLine("Tu noi tunnel " + host);
                            }
                        }
                    } catch (Exception ignored) {}
                }
                done.run();
            });
        }).start();
    }

    void logLine(String s) {
        String t = new SimpleDateFormat("HH:mm:ss", Locale.US).format(new Date());
        synchronized (localLog) {
            localLog.append(t).append(' ').append(s).append('\n');
            if (localLog.length() > 20000) localLog.delete(0, localLog.length() - 20000);
        }
    }
    void toast(String s) { handler.post(() -> Toast.makeText(this, s, Toast.LENGTH_LONG).show()); }
    void vibrate(long ms) {
        if (!vibrateOn) return;
        Vibrator vib = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        if (vib != null) vib.vibrate(ms);
    }
    void vibratePattern(long[] p) {
        if (!vibrateOn) return;
        Vibrator vib = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        if (vib != null) vib.vibrate(p, -1);
    }

    void loadProfiles() {
        sp = getSharedPreferences("st", MODE_PRIVATE);
        try { profiles = new JSONArray(sp.getString("profiles", "[]")); }
        catch (Exception e) { profiles = new JSONArray(); }
        if (profiles.length() == 0) {
            try {
                JSONObject p = new JSONObject();
                p.put("name", "Solare");
                p.put("host", "varied-moreover-troops-glen.trycloudflare.com");
                p.put("port", 443); p.put("scheme", "https"); p.put("token", "gmn8h824");
                profiles.put(p);
            } catch (Exception ignored) {}
        }
        current = Math.min(sp.getInt("current", 0), profiles.length() - 1);
        qualityIdx = sp.getInt("quality", 1);
        touchMode = 0; // khong khoi phuc Chi xem/Trackpad qua lan mo app (cham chet im lang)
        frameMode = sp.getInt("frameMode", 0);
        autoQuality = sp.getBoolean("autoQuality", true);
        vibrateOn = sp.getBoolean("vibrate", true);
        nightBar = sp.getBoolean("nightBar", true);
        lockLandscape = sp.getBoolean("lockLandscape", true);
        bossWatch = sp.getBoolean("bossWatch", false);
        overlayOn = sp.getBoolean("overlayOn", false);
        applyFrameCrop(false);
    }
    void saveProfiles() {
        sp.edit().putString("profiles", profiles.toString()).putInt("current", current).apply();
        updateWidget();
    }
    void saveSettings() {
        sp.edit().putInt("quality", qualityIdx).putInt("touchMode", touchMode)
            .putInt("frameMode", frameMode).putBoolean("autoQuality", autoQuality)
            .putBoolean("vibrate", vibrateOn).putBoolean("nightBar", nightBar)
            .putBoolean("lockLandscape", lockLandscape).putBoolean("bossWatch", bossWatch)
            .putBoolean("overlayOn", overlayOn).apply();
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        loadProfiles();
        if (lockLandscape)
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                   != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7);

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        imageView = new ImageView(this);
        imageView.setScaleType(ImageView.ScaleType.FIT_CENTER);
        root.addView(imageView, new FrameLayout.LayoutParams(-1, -1));

        cursorView = new TextView(this);
        cursorView.setText("＋");
        cursorView.setTextColor(0xFFFFD54F);
        cursorView.setTextSize(22);
        cursorView.setVisibility(View.GONE);
        root.addView(cursorView, new FrameLayout.LayoutParams(-2, -2));

        status = new TextView(this);
        status.setTextColor(Color.WHITE);
        status.setTextSize(12);
        status.setBackgroundColor(0x80000000);
        status.setPadding(12, 4, 12, 4);
        FrameLayout.LayoutParams slp = new FrameLayout.LayoutParams(-2, -2);
        slp.gravity = Gravity.TOP | Gravity.START;
        root.addView(status, slp);

        bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        HorizontalScrollView hsv = new HorizontalScrollView(this);
        hsv.setHorizontalScrollBarEnabled(false);
        hsv.addView(bar);
        FrameLayout.LayoutParams blp = new FrameLayout.LayoutParams(-1, dp(48));
        blp.gravity = Gravity.BOTTOM;
        root.addView(hsv, blp);
        hsv.setId(1001);
        addBtn(bar, "☰ Thêm", v -> showMenu());
        gameBtn = addBtn(bar, "🎮 Game", v -> toggleOverlay());
        addBtn(bar, "🖥 Máy", v -> showProfiles());
        addBtn(bar, "⌨️ Phím", v -> showKeyboard());
        rightBtn = addBtn(bar, "🖱 Phải", v -> {
            rightMode = !rightMode; middleMode = false;
            refreshBarColors();
        });
        addBtn(bar, "⬆️", v -> send(wheel(cropX + cropW / 2, cropY + cropH / 2, 3)));
        addBtn(bar, "⬇️", v -> send(wheel(cropX + cropW / 2, cropY + cropH / 2, -3)));
        addBtn(bar, "🔍 Toàn", v -> setFrame(0));
        qualityBtn = addBtn(bar, "⚡ " + qLabels[qualityIdx], v -> {
            qualityIdx = (qualityIdx + 1) % 3;
            qualityBtn.setText("⚡ " + qLabels[qualityIdx]);
            saveSettings(); connect();
        });
        addBtn(bar, "↻", v -> connect());
        refreshBarColors();
        buildOverlay();
        imageView.setOnTouchListener(this::onTouch);
        setContentView(root);
        registerBattery();
        handler.postDelayed(statusTick, 2000);
        handler.postDelayed(statsTick, 3000);
        handler.postDelayed(bossTick, 15000);
        logLine("Mở app 2.2.0, máy " + pname());
        if (sp.getBoolean("biometricLock", false) && Build.VERSION.SDK_INT >= 28) {
            status.setText("Chờ xác thực vân tay…");
            authenticate(() -> discoverTunnel(this::connect),
                () -> { toast("Chưa xác thực, đóng app"); finish(); });
        } else discoverTunnel(this::connect);
    }
    int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }
    Button addBtn(LinearLayout bar, String title, View.OnClickListener l) {
        Button btn = new Button(this);
        btn.setText(title);
        btn.setTextSize(12);
        btn.setFocusable(false);
        btn.setOnClickListener(l);
        bar.addView(btn, new LinearLayout.LayoutParams(-2, -1));
        return btn;
    }
    void refreshBarColors() {
        int bg = nightBar ? 0x8C000000 : 0xD8FFFFFF;
        int fg = nightBar ? Color.WHITE : Color.BLACK;
        for (int i = 0; i < bar.getChildCount(); i++) {
            View c = bar.getChildAt(i);
            if (c instanceof Button) {
                ((Button) c).setTextColor(fg);
                c.setBackgroundColor(bg);
            }
        }
        if (rightMode) rightBtn.setBackgroundColor(0xCCFF8000);
        if (gameBtn != null && overlayOn) gameBtn.setBackgroundColor(0xCC2E7D32);
        status.setTextColor(fg);
        status.setBackgroundColor(nightBar ? 0x80000000 : 0xB0FFFFFF);
    }

    final Runnable statusTick = new Runnable() {
        public void run() {
            int fps = frameCount / 2;
            frameCount = 0;
            String frame = frameMode == 0 ? "Toàn" : frameMode == 1 ? "Lưới"
                : "Khung " + (frameMode - 1);
            status.setText(pname() + " • " + fps + " fps • " + frame + " • "
                + modeLabels[touchMode] + (middleMode ? " • chuột giữa" : "")
                + (recording ? " • ⏺ REC" : "") + (statsLine.isEmpty() ? "" : " • " + statsLine));
            if (autoQuality && streaming && fps > 0 && fps < 5 && qualityIdx > 0) {
                if (++lowFpsStreak >= 2) {
                    lowFpsStreak = 0;
                    qualityIdx--;
                    qualityBtn.setText("⚡ " + qLabels[qualityIdx]);
                    saveSettings();
                    toast("FPS thấp, tự hạ chất lượng: " + qLabels[qualityIdx]);
                    logLine("Tự hạ chất lượng xuống " + qLabels[qualityIdx]);
                    connect();
                }
            } else lowFpsStreak = 0;
            handler.postDelayed(this, 2000);
        }
    };

    void registerBattery() {
        registerReceiver(new BroadcastReceiver() {
            public void onReceive(Context c, Intent i) {
                int level = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                int scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
                if (level >= 0 && scale > 0 && level * 100 / scale < 20 && qualityIdx > 0) {
                    qualityIdx = 0;
                    qualityBtn.setText("⚡ " + qLabels[0]);
                    saveSettings();
                    toast("Pin thấp, hạ chất lượng xuống Nhẹ");
                    logLine("Pin thấp, hạ chất lượng");
                    connect();
                }
            }
        }, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
    }

    // ---------- khung / lưới ----------
    void applyFrameCrop(boolean reconnect) {
        if (frameMode >= 2 && frameMode <= 7) {
            int i = frameMode - 2;
            cropX = (i % 3) * 640; cropY = (i / 3) * 720; cropW = 640; cropH = 720;
        } else { cropX = 0; cropY = 0; cropW = SW; cropH = SH; }
        if (reconnect) connect();
    }
    void setFrame(int mode) {
        frameMode = mode;
        saveSettings();
        applyFrameCrop(true);
        logLine("Chuyển " + (mode == 0 ? "Toàn" : mode == 1 ? "Lưới" : "Khung " + (mode - 1)));
    }
    void showFrames() {
        String[] items = {"🔍 Toàn màn hình", "▦ Lưới 3x2 (toàn màn)",
            "Khung 1 (trên-trái)", "Khung 2 (trên-giữa)", "Khung 3 (trên-phải)",
            "Khung 4 (dưới-trái)", "Khung 5 (dưới-giữa)", "Khung 6 (dưới-phải)"};
        for (int i = 0; i < items.length; i++)
            if (i == frameMode) items[i] = "● " + items[i];
        new AlertDialog.Builder(this).setTitle("Khung nhân vật (640x720)")
            .setItems(items, (d, w) -> setFrame(w)).show();
    }
    void resetZoom() { setFrame(0); }

    // ---------- profiles ----------
    void showProfiles() {
        String[] names = new String[profiles.length() + 3];
        for (int i = 0; i < profiles.length(); i++) {
            try {
                JSONObject p = profiles.getJSONObject(i);
                names[i] = (i == current ? "● " : "") + p.optString("name") + " — "
                    + p.optString("host") + ":" + p.optInt("port");
            } catch (Exception e) { names[i] = "?"; }
        }
        names[profiles.length()] = "➕ Thêm máy mới";
        names[profiles.length() + 1] = "✏️ Sửa máy hiện tại";
        names[profiles.length() + 2] = "🗑 Xoá máy hiện tại";
        new AlertDialog.Builder(this).setTitle("Máy PC / VPS")
            .setItems(names, (d, which) -> {
                if (which < profiles.length()) {
                    current = which; saveProfiles(); historyLogged = false; connect();
                } else if (which == profiles.length()) editProfile(-1);
                else if (which == profiles.length() + 1) editProfile(current);
                else if (profiles.length() > 1) {
                    profiles.remove(current); current = 0; saveProfiles(); connect();
                }
            }).show();
    }
    void editProfile(int idx) {
        JSONObject p = idx >= 0 ? profile() : new JSONObject();
        LinearLayout lay = new LinearLayout(this);
        lay.setOrientation(LinearLayout.VERTICAL);
        EditText name = field(lay, "Tên máy", p.optString("name", ""));
        EditText host = field(lay, "IP Tailscale (100.x.x.x)", p.optString("host", ""));
        EditText port = field(lay, "Cổng", String.valueOf(p.optInt("port", 6081)));
        EditText tok = field(lay, "Mật khẩu", p.optString("token", ""));
        new AlertDialog.Builder(this)
            .setTitle(idx < 0 ? "Thêm máy" : "Sửa máy")
            .setMessage("Máy Linux/VPS chạy Solare Touch server, cùng mạng Tailscale")
            .setView(lay)
            .setNegativeButton("Huỷ", null)
            .setPositiveButton("Lưu & nối", (d, w) -> {
                try {
                    JSONObject np = new JSONObject();
                    np.put("name", name.getText().toString().isEmpty() ? "Máy" : name.getText().toString());
                    np.put("host", host.getText().toString().trim());
                    int pt = 6081;
                    try { pt = Integer.parseInt(port.getText().toString().trim()); } catch (Exception ignored) {}
                    np.put("port", pt);
                    np.put("token", tok.getText().toString());
                    if (idx >= 0) { profiles.put(idx, np); current = idx; }
                    else { profiles.put(np); current = profiles.length() - 1; }
                    saveProfiles(); historyLogged = false; connect();
                } catch (Exception ignored) {}
            }).show();
    }
    EditText field(LinearLayout lay, String hint, String val) {
        EditText e = new EditText(this);
        e.setHint(hint); e.setText(val);
        lay.addView(e);
        return e;
    }
    void inputDialog(String title, String hint, String val, java.util.function.Consumer<String> ok) {
        EditText e = new EditText(this);
        e.setHint(hint); e.setText(val);
        new AlertDialog.Builder(this).setTitle(title).setView(e)
            .setNegativeButton("Huỷ", null)
            .setPositiveButton("OK", (d, w) -> ok.accept(e.getText().toString())).show();
    }

    // ---------- bàn phím ----------
    void showKeyboard() {
        String[] items = {"Gõ chữ", "🎙 Giọng nói -> chữ", "Enter", "Esc", "Tab",
            "⬅", "➡", "⬆", "⬇", "Space", "F5",
            "Ctrl+C", "Ctrl+V", "Ctrl+X", "Alt+Tab",
            "📋 Gửi clipboard lên máy", "📋 Nhận clipboard từ máy"};
        String[] keys = {null, null, "Return", "Escape", "Tab", "Left", "Right", "Up",
            "Down", "space", "F5", null, null, null, null, null, null};
        new AlertDialog.Builder(this).setTitle("Bàn phím")
            .setItems(items, (d, w) -> {
                if (w == 0) inputDialog("Gõ chữ", "Nhập chữ rồi bấm OK", "",
                    t -> send(textEv(t)));
                else if (w == 1) startVoice();
                else if (w >= 2 && w <= 10) send(keyEv(keys[w]));
                else if (w == 11) send(comboEv("ctrl", "c"));
                else if (w == 12) send(comboEv("ctrl", "v"));
                else if (w == 13) send(comboEv("ctrl", "x"));
                else if (w == 14) send(comboEv("alt", "Tab"));
                else if (w == 15) clipboardSend();
                else clipboardReceive();
            }).show();
    }

    // ---------- menu Thêm ----------
    void showMenu() {
        String[] items = {
            "▦ Khung 1-6 / Lưới / Toàn",
            "🎮 Overlay game: " + (overlayOn ? "Bật" : "Tắt"),
            "👆 Màn cảm ứng Linux: " + modeLabels[touchMode] + (middleMode ? " + chuột giữa" : ""),
            "🖱 Click đúp tại điểm chạm cuối",
            "📸 Chụp màn hình (lưu + chia sẻ)",
            recording ? "⏹ Dừng ghi màn hình" : "⏺ Ghi màn hình MP4",
            "📋 Clipboard / Ctrl+C,V,X / Alt+Tab",
            "🎙 Giọng nói -> chữ (vi-VN)",
            "🎬 Macro ghi / phát / lưu",
            "⏰ Hẹn giờ gửi lệnh",
            "📡 Phát lệnh tới tất cả máy đã lưu",
            "⌨️ 4 phím tắt tùy chỉnh",
            "📊 Giám sát máy (CPU/RAM/đĩa/ping)",
            "🔎 AI nhận diện nút (OCR máy chủ)",
            "👹 Cảnh báo boss OCR: " + (bossWatch ? "Bật" : "Tắt") + " + từ khóa",
            "📁 Tải file lên / danh sách file",
            "🔊 Âm thanh máy chủ (thử /audio)",
            "🖼 PiP thu nhỏ nổi",
            "🔐 Khóa vân tay: " + (sp.getBoolean("biometricLock", false) ? "Bật" : "Tắt"),
            "🌙 Thanh nút: " + (nightBar ? "Đêm" : "Sáng"),
            "📳 Rung: " + (vibrateOn ? "Bật" : "Tắt"),
            "🔄 Khóa xoay ngang: " + (lockLandscape ? "Bật" : "Tắt"),
            "🕘 Máy gần nhất",
            "💾 Sao lưu cấu hình (xuất / nhập JSON)",
            "⬇️ Kiểm tra cập nhật",
            "💬 Chat Hermes trên máy (trong app)",
            "📜 Nhật ký máy chủ (/log)",
            "🐞 Báo lỗi (chia sẻ log)",
            "♻️ Khởi động lại máy chủ",
            "⚡ Tự hạ chất lượng khi fps thấp: " + (autoQuality ? "Bật" : "Tắt"),
            "❓ Hướng dẫn cử chỉ"
        };
        new AlertDialog.Builder(this).setTitle("☰ Thêm — Solare Touch 2.2.0")
            .setItems(items, (d, w) -> menuAction(w)).show();
    }
    void menuAction(int w) {
        switch (w) {
            case 0: showFrames(); break;
            case 1: toggleOverlay(); break;
            case 2: showTouchModes(); break;
            case 3: send(dblEv(lastTouchSX, lastTouchSY)); break;
            case 4: screenshot(); break;
            case 5: if (recording) stopRecording(); else startRecording(); break;
            case 6: showKeyboard(); break;
            case 7: startVoice(); break;
            case 8: showMacro(); break;
            case 9: showSchedule(); break;
            case 10: showBroadcast(); break;
            case 11: showCustomKeys(); break;
            case 12: showStats(); break;
            case 13: showOcr(); break;
            case 14: showBossWatch(); break;
            case 15: showFiles(); break;
            case 16: tryAudio(); break;
            case 17: enterPip(); break;
            case 18: toggleBiometric(); break;
            case 19: nightBar = !nightBar; saveSettings(); refreshBarColors(); break;
            case 20: vibrateOn = !vibrateOn; saveSettings(); vibrate(60); break;
            case 21:
                lockLandscape = !lockLandscape; saveSettings();
                setRequestedOrientation(lockLandscape
                    ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                break;
            case 22: showHistory(); break;
            case 23: showBackup(); break;
            case 24: showUpdate(); break;
            case 25: showHermesChat(); break;
            case 26: showServerLog(false); break;
            case 27: showServerLog(true); break;
            case 28: confirmRestart(); break;
            case 29: autoQuality = !autoQuality; saveSettings();
                toast("Tự hạ chất lượng: " + (autoQuality ? "Bật" : "Tắt")); break;
            case 30: showHelp(); break;
        }
    }
    // ---------- chat Hermes ngay trong app ----------
    JSONArray hermesMessages = new JSONArray();
    boolean hermesSending = false;
    TextView hermesTranscript, hermesStatus;
    EditText hermesInput;
    Button hermesSendBtn;
    ScrollView hermesScroll;
    long hermesPollDeadline = 0;
    String hermesCacheKey() { return "hermesChat-" + host() + "-" + port(); }
    void loadHermesCache() {
        try { hermesMessages = new JSONArray(sp.getString(hermesCacheKey(), "[]")); }
        catch (Exception e) { hermesMessages = new JSONArray(); }
    }
    void saveHermesCache() {
        try {
            while (hermesMessages.length() > 100) hermesMessages.remove(0);
            sp.edit().putString(hermesCacheKey(), hermesMessages.toString()).apply();
        } catch (Exception ignored) {}
    }
    void renderHermes() {
        if (hermesTranscript == null) return;
        if (hermesMessages.length() == 0) {
            hermesTranscript.setText("Hermes trên máy " + pname() + " sẵn sàng.\n\nAnh nhắn ở dưới, Hermes trả lời ngay tại đây.");
        } else {
            StringBuilder out = new StringBuilder();
            for (int i = 0; i < hermesMessages.length(); i++) {
                JSONObject m = hermesMessages.optJSONObject(i);
                if (m == null) continue;
                if (out.length() > 0) out.append("\n\n");
                out.append("user".equals(m.optString("role")) ? "Anh: " : "Hermes: ").append(m.optString("text"));
            }
            hermesTranscript.setText(out.toString());
        }
        if (hermesScroll != null) hermesScroll.post(() -> hermesScroll.fullScroll(View.FOCUS_DOWN));
    }
    void appendHermes(String role, String text) {
        try {
            JSONObject m = new JSONObject();
            m.put("role", role); m.put("text", text); m.put("ts", System.currentTimeMillis() / 1000);
            hermesMessages.put(m);
        } catch (Exception ignored) {}
        saveHermesCache(); renderHermes();
    }
    void setHermesSending(boolean value, String text) {
        hermesSending = value;
        if (hermesSendBtn != null) { hermesSendBtn.setEnabled(!value); hermesSendBtn.setAlpha(value ? 0.45f : 1f); }
        if (hermesStatus != null) hermesStatus.setText(text);
    }
    void fetchHermesHistory() {
        http("GET", "/hermes/history?limit=50", null, (code, body) -> {
            try {
                if (code == 200) {
                    JSONObject o = new JSONObject(body);
                    if (!hermesSending) {
                        hermesMessages = o.optJSONArray("messages");
                        if (hermesMessages == null) hermesMessages = new JSONArray();
                        saveHermesCache(); renderHermes();
                    }
                    if (hermesStatus != null) hermesStatus.setText(o.optBoolean("available", true)
                        ? "Hermes trả lời ngay trong app" : "Máy này chưa có Hermes");
                } else if (hermesMessages.length() == 0 && hermesStatus != null) {
                    hermesStatus.setText("Chưa nối được Hermes (HTTP " + code + ") — kiểm tra Tailscale/máy chủ");
                }
            } catch (Exception ignored) {}
        });
    }
    void pollHermes(String jobId) {
        http("GET", "/hermes/status?id=" + Uri.encode(jobId), null, (code, body) -> {
            try {
                if (code == 200) {
                    JSONObject o = new JSONObject(body);
                    String state = o.optString("status");
                    if ("done".equals(state) || "error".equals(state)) {
                        appendHermes("assistant", o.optString("reply", "Hermes chưa trả lời được, anh nhắn lại giúp em."));
                        double sec = o.optDouble("elapsedSec", -1);
                        setHermesSending(false, sec >= 0 ? "Hermes đã trả lời (" + Math.round(sec) + " giây)" : "Hermes đã trả lời");
                        vibrate(70); logLine("Hermes trả lời trong app (" + state + ")"); return;
                    }
                    if (hermesStatus != null) hermesStatus.setText("queued".equals(state)
                        ? "Hermes đang xếp hàng trả lời…" : "Hermes đang trả lời…");
                }
            } catch (Exception ignored) {}
            if (System.currentTimeMillis() > hermesPollDeadline) {
                appendHermes("assistant", "Hermes trả lời lâu quá, anh nhắn lại giúp em nhé.");
                setHermesSending(false, "Quá thời gian chờ"); return;
            }
            handler.postDelayed(() -> pollHermes(jobId), 1500);
        });
    }
    void sendHermes() {
        if (hermesSending || hermesInput == null) return;
        String text = hermesInput.getText().toString().trim();
        if (text.isEmpty()) return;
        hermesInput.setText(""); appendHermes("user", text);
        setHermesSending(true, "Hermes đang trả lời…");
        logLine("Chat Hermes trong app: " + text.substring(0, Math.min(80, text.length())));
        try {
            JSONObject body = new JSONObject(); body.put("message", text);
            http("POST", "/hermes/chat", body.toString(), (code, resp) -> {
                try {
                    JSONObject o = new JSONObject(resp);
                    if (code == 202 && o.has("id")) {
                        hermesPollDeadline = System.currentTimeMillis() + 125000;
                        pollHermes(o.optString("id")); return;
                    }
                    appendHermes("assistant", "Chưa gửi được tới Hermes trên máy: "
                        + o.optString("err", "HTTP " + code) + ". Anh kiểm tra Tailscale rồi nhắn lại nhé.");
                } catch (Exception e) {
                    appendHermes("assistant", "Chưa gửi được tới Hermes trên máy (HTTP " + code + "). Anh kiểm tra Tailscale rồi nhắn lại nhé.");
                }
                setHermesSending(false, "Chưa gửi được — thử lại");
            });
        } catch (Exception e) {
            appendHermes("assistant", "Chưa gửi được tới Hermes: " + e.getMessage());
            setHermesSending(false, "Chưa gửi được — thử lại");
        }
    }
    void showHermesChat() {
        loadHermesCache();
        LinearLayout lay = new LinearLayout(this);
        lay.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (14 * getResources().getDisplayMetrics().density);
        lay.setPadding(pad, pad / 2, pad, pad / 2);
        hermesStatus = new TextView(this);
        hermesStatus.setText("Hermes trả lời ngay trong app"); hermesStatus.setTextSize(13);
        lay.addView(hermesStatus);
        hermesTranscript = new TextView(this);
        hermesTranscript.setTextSize(16); hermesTranscript.setTextIsSelectable(true);
        hermesTranscript.setPadding(pad, pad, pad, pad);
        hermesScroll = new ScrollView(this); hermesScroll.addView(hermesTranscript);
        LinearLayout.LayoutParams scrollLp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, (int) (360 * getResources().getDisplayMetrics().density));
        scrollLp.topMargin = pad / 2; lay.addView(hermesScroll, scrollLp);
        LinearLayout quick = new LinearLayout(this); quick.setOrientation(LinearLayout.HORIZONTAL);
        String[][] prompts = {
            {"6 khung", "Trạng thái 6 khung hiện tại thế nào?"},
            {"Farm rùa", "Tổ đội farm rùa đang thế nào, traxanhnet được mấy con rồi?"},
            {"Máy Solare", "Máy Solare hiện tại CPU/RAM/đĩa thế nào?"}
        };
        for (String[] item : prompts) {
            Button b = new Button(this); b.setText(item[0]); b.setTextSize(12);
            b.setOnClickListener(v -> { if (hermesInput != null) hermesInput.setText(item[1]); sendHermes(); });
            quick.addView(b, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        }
        lay.addView(quick);
        LinearLayout row = new LinearLayout(this); row.setOrientation(LinearLayout.HORIZONTAL);
        hermesInput = new EditText(this); hermesInput.setHint("Nhắn Hermes…");
        hermesInput.setSingleLine(false); hermesInput.setMaxLines(3);
        row.addView(hermesInput, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        hermesSendBtn = new Button(this); hermesSendBtn.setText("Gửi");
        hermesSendBtn.setOnClickListener(v -> sendHermes()); row.addView(hermesSendBtn);
        lay.addView(row); renderHermes();
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("💬 Hermes — " + pname())
            .setView(lay).setNegativeButton("Đóng", null).setNeutralButton("Xoá lịch sử", null).create();
        dialog.setOnShowListener(d -> {
            dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(v -> {
                if (hermesSending) { toast("Hermes đang trả lời, chờ xong rồi xoá"); return; }
                http("POST", "/hermes/clear", "{}", (code, body) -> {
                    hermesMessages = new JSONArray(); saveHermesCache(); renderHermes();
                    if (hermesStatus != null) hermesStatus.setText("Đã xoá lịch sử chat");
                });
            });
            if (hermesInput != null) hermesInput.requestFocus();
        });
        dialog.show(); fetchHermesHistory();
    }

    void showTouchModes() {
        String[] items = {"👆 Màn cảm ứng trực tiếp (chạm đâu tới đó, kéo/vuốt)", "Chỉ xem (không gửi chạm)",
            "Trackpad tương đối (kéo dời con trỏ, chạm = click)",
            "Khóa kéo (chạm = giữ chuột, chạm nữa = thả)",
            "Chuột giữa: " + (middleMode ? "Bật" : "Tắt")};
        new AlertDialog.Builder(this).setTitle("Màn cảm ứng Linux")
            .setItems(items, (d, w) -> {
                if (w < 4) {
                    touchMode = w;
                    cursorView.setVisibility(w == 2 ? View.VISIBLE : View.GONE);
                    if (w == 2) { cursorSX = cropX + cropW / 2; cursorSY = cropY + cropH / 2; placeCursor(); }
                } else middleMode = !middleMode;
                saveSettings();
            }).show();
    }
    void showHelp() {
        new AlertDialog.Builder(this).setTitle("Hướng dẫn cử chỉ")
            .setMessage("• Chạm = click trái, kéo = giữ kéo, giữ lâu = chuột phải\n"
                + "• 2 ngón chạm = chuột phải, vuốt 2 ngón = cuộn, chụm = zoom vùng\n"
                + "• 3 ngón chạm = ẩn/hiện thanh công cụ\n"
                + "• 3 ngón vuốt xuống = chụp màn hình\n"
                + "• 🎮 Game: joystick WASD + nút H/J/K/L/Space giữ-thả; bật ✥ Dời nút để kéo vị trí\n"
                + "• Tay cầm/bàn phím/chuột Bluetooth/bút stylus dùng trực tiếp được\n"
                + "• Khung 1-6 cắt đúng 1 nhân vật trong lưới 3x2")
            .setPositiveButton("Đóng", null).show();
    }
    void openUrl(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
        catch (Exception e) { toast("Không mở được: " + url); }
    }

    // ---------- overlay game ----------
    void toggleOverlay() {
        overlayOn = !overlayOn;
        saveSettings();
        overlay.setVisibility(overlayOn ? View.VISIBLE : View.GONE);
        refreshBarColors();
    }
    void buildOverlay() {
        overlay = new FrameLayout(this);
        overlay.setVisibility(overlayOn ? View.VISIBLE : View.GONE);
        root.addView(overlay, new FrameLayout.LayoutParams(-1, -1));
        // joystick trái
        JoyView joy = new JoyView(this);
        joy.setId(2001);
        FrameLayout.LayoutParams jlp = new FrameLayout.LayoutParams(dp(150), dp(150));
        overlay.addView(joy, jlp);
        // nút skill phải
        String[][] skills = {{"H", "h"}, {"J", "j"}, {"K", "k"}, {"L", "l"}, {"␣", "space"}};
        for (int i = 0; i < skills.length; i++) {
            final String key = skills[i][1];
            Button b = new Button(this);
            b.setText(skills[i][0]);
            b.setTextSize(18);
            b.setTextColor(Color.WHITE);
            b.setBackgroundColor(0x662E7D32);
            b.setFocusable(false);
            b.setId(2010 + i);
            b.setTag(key);
            b.setOnTouchListener((v, e) -> {
                if (moveControls) return dragControl(v, e);
                if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
                    send(keyHoldEv("keydown", key));
                    v.setBackgroundColor(0xCCFF8000);
                } else if (e.getActionMasked() == MotionEvent.ACTION_UP
                        || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                    send(keyHoldEv("keyup", key));
                    v.setBackgroundColor(0x662E7D32);
                }
                return true;
            });
            overlay.addView(b, new FrameLayout.LayoutParams(dp(64), dp(64)));
        }
        Button moveBtn = new Button(this);
        moveBtn.setText("✥ Dời nút");
        moveBtn.setTextSize(12);
        moveBtn.setTextColor(Color.WHITE);
        moveBtn.setBackgroundColor(0x8C000000);
        moveBtn.setFocusable(false);
        moveBtn.setId(2020);
        moveBtn.setOnClickListener(v -> {
            moveControls = !moveControls;
            moveBtn.setText(moveControls ? "✥ Đang dời (kéo nút)" : "✥ Dời nút");
            moveBtn.setBackgroundColor(moveControls ? 0xCCFF8000 : 0x8C000000);
        });
        overlay.addView(moveBtn, new FrameLayout.LayoutParams(-2, dp(40)));
        overlay.post(this::placeOverlayControls);
    }
    void placeOverlayControls() {
        int w = overlay.getWidth(), h = overlay.getHeight();
        if (w == 0) { overlay.post(this::placeOverlayControls); return; }
        placeControl(2001, dp(16), h - dp(150) - dp(60));
        for (int i = 0; i < 5; i++)
            placeControl(2010 + i, w - dp(80) - (i % 2) * dp(76),
                h - dp(140) - (i / 2) * dp(76));
        placeControl(2020, w / 2 - dp(60), dp(36));
    }
    void placeControl(int id, float defX, float defY) {
        View v = overlay.findViewById(id);
        if (v == null) return;
        v.setX(sp.getFloat("pos" + id + "x", defX));
        v.setY(sp.getFloat("pos" + id + "y", defY));
    }
    float dragOffX, dragOffY;
    boolean dragControl(View v, MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
            dragOffX = e.getRawX() - v.getX();
            dragOffY = e.getRawY() - v.getY();
        } else if (e.getActionMasked() == MotionEvent.ACTION_MOVE) {
            v.setX(e.getRawX() - dragOffX);
            v.setY(e.getRawY() - dragOffY);
        } else if (e.getActionMasked() == MotionEvent.ACTION_UP) {
            sp.edit().putFloat("pos" + v.getId() + "x", v.getX())
                .putFloat("pos" + v.getId() + "y", v.getY()).apply();
        }
        return true;
    }
    void joyUpdate(Set<String> want) {
        for (String k : new ArrayList<>(joyKeys))
            if (!want.contains(k)) { send(keyHoldEv("keyup", k)); joyKeys.remove(k); }
        for (String k : want)
            if (!joyKeys.contains(k)) { send(keyHoldEv("keydown", k)); joyKeys.add(k); }
    }
    class JoyView extends View {
        float knobX = 0, knobY = 0;
        JoyView(Context c) { super(c); }
        protected void onDraw(Canvas cv) {
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            float cx = getWidth() / 2f, cy = getHeight() / 2f, r = Math.min(cx, cy) - 4;
            p.setColor(0x44000000);
            cv.drawCircle(cx, cy, r, p);
            p.setStyle(Paint.Style.STROKE);
            p.setColor(0xAAFFFFFF);
            p.setStrokeWidth(3);
            cv.drawCircle(cx, cy, r, p);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xCC2E7D32);
            cv.drawCircle(cx + knobX, cy + knobY, r * 0.38f, p);
            p.setColor(Color.WHITE);
            p.setTextSize(28);
            p.setTextAlign(Paint.Align.CENTER);
            cv.drawText("WASD", cx + knobX, cy + knobY + 10, p);
        }
        public boolean onTouchEvent(MotionEvent e) {
            if (moveControls) return dragControl(this, e);
            float cx = getWidth() / 2f, cy = getHeight() / 2f;
            float dx = e.getX() - cx, dy = e.getY() - cy;
            float max = Math.min(cx, cy) * 0.62f;
            if (e.getActionMasked() == MotionEvent.ACTION_UP
                    || e.getActionMasked() == MotionEvent.ACTION_CANCEL) {
                knobX = 0; knobY = 0;
                joyUpdate(new HashSet<>());
            } else {
                double len = Math.hypot(dx, dy);
                if (len > max) { dx = (float) (dx / len * max); dy = (float) (dy / len * max); }
                knobX = dx; knobY = dy;
                Set<String> want = new HashSet<>();
                float th = max * 0.35f;
                if (dx < -th) want.add("a");
                if (dx > th) want.add("d");
                if (dy < -th) want.add("w");
                if (dy > th) want.add("s");
                joyUpdate(want);
            }
            invalidate();
            return true;
        }
    }

    // ---------- HTTP ----------
    interface Cb { void done(int code, String body); }
    void http(String method, String path, String jsonBody, Cb cb) {
        final String url = base() + path, tok = token();
        new Thread(() -> {
            int code = -1; String body = "";
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setRequestMethod(method);
                c.setRequestProperty("X-Token", tok);
                c.setConnectTimeout(6000); c.setReadTimeout(10000);
                if (jsonBody != null) {
                    c.setRequestProperty("Content-Type", "application/json");
                    c.setDoOutput(true);
                    c.getOutputStream().write(jsonBody.getBytes("UTF-8"));
                }
                code = c.getResponseCode();
                InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                if (in != null) body = readAll(in);
                c.disconnect();
            } catch (Exception e) { body = String.valueOf(e.getMessage()); }
            final int fc = code; final String fb = body;
            if (cb != null) handler.post(() -> cb.done(fc, fb));
        }).start();
    }
    String readAll(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) {
            o.write(buf, 0, n);
            if (o.size() > 4_000_000) break;
        }
        return o.toString("UTF-8");
    }
    byte[] readAllBytes(InputStream in, int cap) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) {
            o.write(buf, 0, n);
            if (o.size() > cap) break;
        }
        return o.toByteArray();
    }

    // ---------- stream ----------
    void connect() {
        final int gen = ++streamGen;
        streaming = true;
        historyLogged = false;
        final String url = base() + "/stream?x=" + (int) cropX
            + "&y=" + (int) cropY + "&w=" + (int) cropW + "&h=" + (int) cropH
            + "&out=" + qualities[qualityIdx][0] + "&fps=" + qualities[qualityIdx][1]
            + "&q=" + qualities[qualityIdx][2];
        final String tok = token();
        status.setText("Đang nối " + pname() + "…");
        streamThread = new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setRequestProperty("X-Token", tok);
                c.setConnectTimeout(8000);
                c.setReadTimeout(15000);
                InputStream in = new BufferedInputStream(c.getInputStream(), 65536);
                ByteArrayOutputStream buf = new ByteArrayOutputStream();
                byte[] chunk = new byte[65536];
                int n;
                while (gen == streamGen && (n = in.read(chunk)) > 0) {
                    buf.write(chunk, 0, n);
                    byte[] data = buf.toByteArray();
                    int start = indexOf(data, (byte) 0xFF, (byte) 0xD8, 0);
                    while (start >= 0) {
                        int end = indexOf(data, (byte) 0xFF, (byte) 0xD9, start + 2);
                        if (end < 0) break;
                        final Bitmap bmp = BitmapFactory.decodeByteArray(data, start, end + 2 - start);
                        if (bmp != null) {
                            frameCount++;
                            lastBitmap = bmp;
                            disconnectAlerted = false;
                            if (!historyLogged) { historyLogged = true; logHistory(); }
                            handler.post(() -> { if (gen == streamGen) imageView.setImageBitmap(bmp); });
                        }
                        byte[] rest = Arrays.copyOfRange(data, end + 2, data.length);
                        buf.reset(); buf.write(rest, 0, rest.length);
                        data = rest;
                        start = indexOf(data, (byte) 0xFF, (byte) 0xD8, 0);
                    }
                    if (buf.size() > 2_000_000) buf.reset();
                }
                if (gen == streamGen) throw new IOException("luồng đóng");
            } catch (Exception e) {
                if (gen == streamGen) {
                    logLine("Mất kết nối: " + e.getMessage());
                    handler.post(() -> {
                        status.setText("Mất kết nối, nối lại…");
                        if (!disconnectAlerted) {
                            disconnectAlerted = true;
                            vibratePattern(new long[]{0, 200, 100, 200});
                            notifyUser("Solare Touch mất kết nối",
                                pname() + " rớt mạng, đang tự nối lại");
                        }
                        handler.postDelayed(() -> { if (gen == streamGen) discoverTunnel(this::connect); }, 2000);
                    });
                }
            } finally {
                if (c != null) c.disconnect();
            }
        });
        streamThread.start();
    }
    int indexOf(byte[] d, byte a, byte b, int from) {
        for (int i = from; i + 1 < d.length; i++)
            if (d[i] == a && d[i + 1] == b) return i;
        return -1;
    }

    // ---------- input ----------
    JSONObject ev(String type, double x, double y) {
        JSONObject o = new JSONObject();
        try { o.put("type", type); o.put("x", x); o.put("y", y); } catch (Exception ignored) {}
        return o;
    }
    JSONObject wheel(double x, double y, int delta) {
        JSONObject o = ev("wheel", x, y);
        try { o.put("delta", delta); } catch (Exception ignored) {}
        return o;
    }
    JSONObject keyEv(String key) {
        JSONObject o = new JSONObject();
        try { o.put("type", "key"); o.put("key", key); } catch (Exception ignored) {}
        return o;
    }
    JSONObject keyHoldEv(String type, String key) { // keydown / keyup
        JSONObject o = new JSONObject();
        try { o.put("type", type); o.put("key", key); } catch (Exception ignored) {}
        return o;
    }
    JSONObject textEv(String text) {
        JSONObject o = new JSONObject();
        try { o.put("type", "text"); o.put("text", text); } catch (Exception ignored) {}
        return o;
    }
    JSONObject comboEv(String... keys) {
        JSONObject o = new JSONObject();
        try {
            o.put("type", "combo");
            JSONArray a = new JSONArray();
            for (String k : keys) a.put(k);
            o.put("keys", a);
        } catch (Exception ignored) {}
        return o;
    }
    JSONObject dblEv(double x, double y) {
        JSONObject o = ev("dblclick", x, y);
        try { o.put("button", 1); } catch (Exception ignored) {}
        return o;
    }
    void send(JSONObject o) {
        if (macroRecording && !"macro".equals(o.optString("type"))
                && macroEvents.length() < 500) {
            try {
                JSONObject rec = new JSONObject(o.toString());
                long now = System.currentTimeMillis();
                rec.put("delay", macroEvents.length() == 0 ? 0 : now - macroLastTime);
                macroLastTime = now;
                macroEvents.put(rec);
            } catch (Exception ignored) {}
        }
        postInput(base(), token(), o);
    }
    void postInput(String baseUrl, String tok, JSONObject o) {
        final String url = baseUrl + "/input";
        final String body = o.toString();
        // Tuan tu dung thu tu cham (down -> move -> up); loi bao ngay.
        inputExec.execute(() -> {
            int code = 0;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setRequestMethod("POST");
                c.setRequestProperty("X-Token", tok);
                c.setRequestProperty("Content-Type", "application/json");
                c.setConnectTimeout(4000); c.setReadTimeout(4000);
                c.setDoOutput(true);
                c.getOutputStream().write(body.getBytes("UTF-8"));
                code = c.getResponseCode();
                c.disconnect();
            } catch (Exception ignored) {}
            if (code != 200 && System.currentTimeMillis() - lastInputFailToast > 8000) {
                lastInputFailToast = System.currentTimeMillis();
                final int fc = code;
                handler.post(() -> {
                    toast("Chạm chưa tới máy (mã " + fc + ") — đang tự nối lại…");
                    vibrate(120); discoverTunnel(this::connect);
                });
            }
        });
    }
    void sendBtn(String type, double x, double y, int button) {
        JSONObject o = ev(type, x, y);
        try { o.put("button", button); } catch (Exception ignored) {}
        send(o);
    }
    int activeButton() { return middleMode ? 2 : rightMode ? 3 : 1; }
    double[] toScreen(float px, float py) {
        double bw = imageView.getWidth(), bh = imageView.getHeight();
        double scale = Math.min(bw / cropW, bh / cropH);
        double w = cropW * scale, h = cropH * scale;
        double ox = (bw - w) / 2, oy = (bh - h) / 2;
        return new double[]{cropX + (px - ox) / w * cropW, cropY + (py - oy) / h * cropH};
    }
    void placeCursor() {
        double bw = imageView.getWidth(), bh = imageView.getHeight();
        if (bw == 0) return;
        double scale = Math.min(bw / cropW, bh / cropH);
        double w = cropW * scale, h = cropH * scale;
        double ox = (bw - w) / 2, oy = (bh - h) / 2;
        cursorView.setX((float) (ox + (cursorSX - cropX) / cropW * w) - dp(11));
        cursorView.setY((float) (oy + (cursorSY - cropY) / cropH * h) - dp(16));
    }
    void sendMove(double x, double y) { sendMoveType("move", x, y); }
    void sendTouchMove(double x, double y) { sendMoveType("touchmove", x, y); }
    void sendMoveType(String type, double x, double y) { // throttle 30ms
        long now = System.currentTimeMillis();
        if (now - lastMoveSent < 30) return;
        lastMoveSent = now;
        send(ev(type, x, y));
    }

    // ---------- màn cảm ứng Linux trực tiếp ----------
    void showTouchRipple(float x, float y) {
        TextView ripple = new TextView(this);
        ripple.setText("◎"); ripple.setTextSize(34); ripple.setTextColor(0xFF00E5FF);
        ripple.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(dp(56), dp(56));
        lp.leftMargin = Math.max(0, (int) x - dp(28));
        lp.topMargin = Math.max(0, (int) y - dp(28));
        root.addView(ripple, lp);
        ripple.animate().scaleX(1.55f).scaleY(1.55f).alpha(0f).setDuration(380)
            .withEndAction(() -> root.removeView(ripple)).start();
    }
    boolean onTouch(View v, MotionEvent e) {
        int action = e.getActionMasked();
        int tool = e.getToolType(0);
        // chuột Bluetooth: nút phải/giữa thật, hover dời chuột
        if (tool == MotionEvent.TOOL_TYPE_MOUSE) {
            double[] s = toScreen(e.getX(), e.getY());
            lastTouchSX = (long) s[0]; lastTouchSY = (long) s[1];
            if (action == MotionEvent.ACTION_HOVER_MOVE) { sendMove(s[0], s[1]); return true; }
            if (action == MotionEvent.ACTION_BUTTON_PRESS
                    || action == MotionEvent.ACTION_BUTTON_RELEASE) {
                int bs = e.getButtonState();
                int btn = (bs & MotionEvent.BUTTON_SECONDARY) != 0 ? 3
                    : (bs & MotionEvent.BUTTON_TERTIARY) != 0 ? 2 : 1;
                if (touchMode != 1)
                    sendBtn(action == MotionEvent.ACTION_BUTTON_PRESS ? "down" : "up",
                        s[0], s[1], btn);
                return true;
            }
            if (action == MotionEvent.ACTION_SCROLL) {
                float vs = e.getAxisValue(MotionEvent.AXIS_VSCROLL);
                send(wheel(s[0], s[1], vs > 0 ? 3 : -3));
                return true;
            }
        }
        // 3 ngón: chạm = ẩn/hiện thanh, vuốt xuống = chụp màn hình
        if (e.getPointerCount() >= 3) {
            float midY = 0;
            for (int i = 0; i < e.getPointerCount(); i++) midY += e.getY(i);
            midY /= e.getPointerCount();
            if (action == MotionEvent.ACTION_POINTER_DOWN && e.getPointerCount() == 3) {
                threeActive = true;
                threeStartTime = System.currentTimeMillis();
                threeStartY = midY;
                if (mouseDown) {
                    sendBtn("up", lastTouchSX, lastTouchSY, activeButton());
                    mouseDown = false;
                }
                if (longPress != null) handler.removeCallbacks(longPress);
            } else if (action == MotionEvent.ACTION_POINTER_UP && threeActive) {
                threeActive = false;
                float dy = midY - threeStartY;
                long dt = System.currentTimeMillis() - threeStartTime;
                if (dy > dp(80)) screenshot();
                else if (dt < 500) toggleBar();
            }
            return true;
        }
        if (e.getPointerCount() == 2) {
            float x0 = e.getX(0), y0 = e.getY(0), x1 = e.getX(1), y1 = e.getY(1);
            float midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
            float dist = (float) Math.hypot(x0 - x1, y0 - y1);
            if (action == MotionEvent.ACTION_POINTER_DOWN) {
                if (mouseDown) {
                    double[] s = toScreen(touchStartX, touchStartY);
                    sendBtn("up", s[0], s[1], activeButton()); mouseDown = false;
                }
                if (longPress != null) handler.removeCallbacks(longPress);
                pinchStartDist = dist; pinchStartCropW = cropW;
                pinchCenterX = midX; pinchCenterY = midY;
                twoStartX = midX; twoStartY = midY; lastTwoY = midY;
            } else if (action == MotionEvent.ACTION_MOVE) {
                if (cropW < SW && Math.abs(midX - twoStartX) + Math.abs(midY - twoStartY) > 60
                        && Math.abs(dist - pinchStartDist) < 40) {
                    double bw = imageView.getWidth();
                    double scale = Math.min(bw / cropW, imageView.getHeight() / cropH);
                    cropX = clamp(cropX - (midX - twoStartX) / scale, 0, SW - cropW);
                    cropY = clamp(cropY - (midY - twoStartY) / scale, 0, SH - cropH);
                    twoStartX = midX; twoStartY = midY;
                    connect();
                } else if (cropW >= SW && touchMode != 1) {
                    float dy = midY - lastTwoY;
                    if (Math.abs(dy) > 40) {
                        double[] s = toScreen(midX, midY);
                        send(wheel(s[0], s[1], dy > 0 ? -2 : 2));
                        lastTwoY = midY;
                    }
                }
            } else if (action == MotionEvent.ACTION_POINTER_UP) {
                if (pinchStartDist > 0 && Math.abs(dist - pinchStartDist) > 40) {
                    double[] c = toScreen(pinchCenterX, pinchCenterY);
                    double w = clamp(pinchStartCropW * pinchStartDist / Math.max(dist, 1), 320, SW);
                    double h = frameMode >= 2 ? w * 720.0 / 640.0 : w * 0.75;
                    if (h > SH) { h = SH; w = h * cropW / cropH; }
                    cropW = w; cropH = h;
                    cropX = clamp(c[0] - w / 2, 0, SW - w);
                    cropY = clamp(c[1] - h / 2, 0, SH - h);
                    connect();
                } else if (Math.hypot(midX - twoStartX, midY - twoStartY) < 20
                        && touchMode != 1) {
                    double[] s = toScreen(midX, midY);
                    sendBtn("click", s[0], s[1], 3);
                }
                pinchStartDist = 0;
            }
            return true;
        }
        float x = e.getX(), y = e.getY();
        double[] s = toScreen(x, y);
        lastTouchSX = (long) s[0]; lastTouchSY = (long) s[1];
        if (touchMode == 1) { // chỉ xem: bao ro thay vi man hinh chet im lang
            if (action == MotionEvent.ACTION_DOWN)
                toast("Đang Chỉ xem — vào ☰ Thêm > Màn cảm ứng để chạm điều khiển");
            return true;
        }
        // bút stylus: di chuột chính xác khi hover/chạm nhẹ
        if (tool == MotionEvent.TOOL_TYPE_STYLUS
                && action == MotionEvent.ACTION_HOVER_MOVE) {
            sendMove(s[0], s[1]);
            return true;
        }
        if (touchMode == 2) { // trackpad tương đối
            switch (action) {
                case MotionEvent.ACTION_DOWN:
                    touchStartX = lastX = x; touchStartY = lastY = y;
                    touchStartTime = System.currentTimeMillis(); movedFar = false;
                    break;
                case MotionEvent.ACTION_MOVE: {
                    double scale = Math.min(imageView.getWidth() / cropW,
                        imageView.getHeight() / cropH);
                    cursorSX = clamp(cursorSX + (x - lastX) / scale * 1.6, 0, SW);
                    cursorSY = clamp(cursorSY + (y - lastY) / scale * 1.6, 0, SH);
                    lastX = x; lastY = y;
                    if (Math.hypot(x - touchStartX, y - touchStartY) > 14) movedFar = true;
                    placeCursor();
                    sendMove(cursorSX, cursorSY);
                    break;
                }
                case MotionEvent.ACTION_UP:
                    if (!movedFar && System.currentTimeMillis() - touchStartTime < 350)
                        sendBtn("click", cursorSX, cursorSY, activeButton());
                    break;
            }
            return true;
        }
        if (touchMode == 3) { // khóa kéo
            switch (action) {
                case MotionEvent.ACTION_DOWN:
                    if (!dragLocked) {
                        sendBtn("down", s[0], s[1], activeButton());
                        dragLocked = true; vibrate(30);
                    } else {
                        sendBtn("up", s[0], s[1], activeButton());
                        dragLocked = false; vibrate(30);
                    }
                    break;
                case MotionEvent.ACTION_MOVE:
                    if (dragLocked) sendMove(s[0], s[1]);
                    break;
            }
            return true;
        }
        switch (action) {
            case MotionEvent.ACTION_DOWN:
                touchStartX = x; touchStartY = y; longFired = false;
                showTouchRipple(x, y);
                sendBtn("touchdown", s[0], s[1], activeButton());
                mouseDown = true;
                longPress = () -> {
                    if (!mouseDown) return;
                    double[] ss = toScreen(touchStartX, touchStartY);
                    sendBtn("touchup", ss[0], ss[1], activeButton());
                    sendBtn("touchtap", ss[0], ss[1], 3);
                    mouseDown = false; longFired = true;
                    vibrate(40);
                };
                handler.postDelayed(longPress, 550);
                break;
            case MotionEvent.ACTION_MOVE:
                if (mouseDown) {
                    if (Math.hypot(x - touchStartX, y - touchStartY) > 16 && longPress != null)
                        handler.removeCallbacks(longPress);
                    sendTouchMove(s[0], s[1]);
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                if (longPress != null) handler.removeCallbacks(longPress);
                if (mouseDown) {
                    sendBtn(action == MotionEvent.ACTION_CANCEL ? "touchcancel" : "touchup",
                        s[0], s[1], activeButton());
                    mouseDown = false;
                }
                break;
        }
        return true;
    }
    void toggleBar() {
        View hsv = root.findViewById(1001);
        if (hsv != null)
            hsv.setVisibility(hsv.getVisibility() == View.VISIBLE ? View.GONE : View.VISIBLE);
    }
    double clamp(double v, double lo, double hi) { return Math.max(lo, Math.min(hi, v)); }

    // ---------- tay cầm + bàn phím rời ----------
    @Override public boolean onGenericMotionEvent(MotionEvent e) {
        if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK) {
            float hx = e.getAxisValue(MotionEvent.AXIS_HAT_X);
            float hy = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
            float ax = e.getAxisValue(MotionEvent.AXIS_X);
            float ay = e.getAxisValue(MotionEvent.AXIS_Y);
            Set<String> want = new HashSet<>();
            if (hx < -0.5 || ax < -0.5) want.add("a");
            if (hx > 0.5 || ax > 0.5) want.add("d");
            if (hy < -0.5 || ay < -0.5) want.add("w");
            if (hy > 0.5 || ay > 0.5) want.add("s");
            for (String k : new ArrayList<>(padKeys))
                if (!want.contains(k)) { send(keyHoldEv("keyup", k)); padKeys.remove(k); }
            for (String k : want)
                if (!padKeys.contains(k)) { send(keyHoldEv("keydown", k)); padKeys.add(k); }
            return true;
        }
        return super.onGenericMotionEvent(e);
    }
    String gamepadKey(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_BUTTON_A: return "space";
            case KeyEvent.KEYCODE_BUTTON_B: return "Escape";
            case KeyEvent.KEYCODE_BUTTON_X: return "h";
            case KeyEvent.KEYCODE_BUTTON_Y: return "j";
            case KeyEvent.KEYCODE_BUTTON_L1: return "k";
            case KeyEvent.KEYCODE_BUTTON_R1: return "l";
            case KeyEvent.KEYCODE_DPAD_UP: return "w";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "s";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "a";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "d";
            default: return null;
        }
    }
    String keysym(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_NUMPAD_ENTER: return "Return";
            case KeyEvent.KEYCODE_ESCAPE: return "Escape";
            case KeyEvent.KEYCODE_TAB: return "Tab";
            case KeyEvent.KEYCODE_SPACE: return "space";
            case KeyEvent.KEYCODE_DEL: return "BackSpace";
            case KeyEvent.KEYCODE_FORWARD_DEL: return "Delete";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "Left";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "Right";
            case KeyEvent.KEYCODE_DPAD_UP: return "Up";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "Down";
            case KeyEvent.KEYCODE_MOVE_HOME: return "Home";
            case KeyEvent.KEYCODE_MOVE_END: return "End";
            case KeyEvent.KEYCODE_PAGE_UP: return "Prior";
            case KeyEvent.KEYCODE_PAGE_DOWN: return "Next";
            default:
                if (code >= KeyEvent.KEYCODE_F1 && code <= KeyEvent.KEYCODE_F12)
                    return "F" + (code - KeyEvent.KEYCODE_F1 + 1);
                return null;
        }
    }
    @Override public boolean onKeyDown(int code, KeyEvent e) {
        String gk = gamepadKey(code);
        if (gk != null && (e.getSource() & InputDevice.SOURCE_GAMEPAD) != 0) {
            if (e.getRepeatCount() == 0) send(keyHoldEv("keydown", gk));
            return true;
        }
        if ((e.getSource() & InputDevice.SOURCE_KEYBOARD) != 0
                && e.getDeviceId() != KeyCharacterMap.VIRTUAL_KEYBOARD) {
            boolean ctrl = e.isCtrlPressed(), alt = e.isAltPressed();
            String sym = keysym(code);
            int uni = e.getUnicodeChar();
            if (ctrl || alt) {
                String k = sym != null ? sym
                    : uni > 0 ? String.valueOf((char) uni).toLowerCase(Locale.US) : null;
                if (k != null) {
                    if (ctrl && alt) send(comboEv("ctrl", "alt", k));
                    else if (ctrl) send(comboEv("ctrl", k));
                    else send(comboEv("alt", k));
                    return true;
                }
            }
            if (sym != null) { send(keyHoldEv("keydown", sym)); return true; }
            if (uni > 0) { send(textEv(String.valueOf((char) uni))); return true; }
        }
        return super.onKeyDown(code, e);
    }
    @Override public boolean onKeyUp(int code, KeyEvent e) {
        String gk = gamepadKey(code);
        if (gk != null && (e.getSource() & InputDevice.SOURCE_GAMEPAD) != 0) {
            send(keyHoldEv("keyup", gk));
            return true;
        }
        if ((e.getSource() & InputDevice.SOURCE_KEYBOARD) != 0
                && e.getDeviceId() != KeyCharacterMap.VIRTUAL_KEYBOARD) {
            String sym = keysym(code);
            if (sym != null) { send(keyHoldEv("keyup", sym)); return true; }
        }
        return super.onKeyUp(code, e);
    }

    // ---------- chụp màn hình ----------
    void screenshot() {
        toast("Đang chụp màn hình…");
        final String url = base() + "/snapshot", tok = token();
        new Thread(() -> {
            byte[] data = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setRequestProperty("X-Token", tok);
                c.setConnectTimeout(6000); c.setReadTimeout(10000);
                if (c.getResponseCode() == 200)
                    data = readAllBytes(c.getInputStream(), 20_000_000);
                c.disconnect();
            } catch (Exception ignored) {}
            if (data == null || data.length == 0) { // dự phòng: khung hình đang xem
                Bitmap bmp = lastBitmap;
                if (bmp != null) {
                    ByteArrayOutputStream o = new ByteArrayOutputStream();
                    bmp.compress(Bitmap.CompressFormat.JPEG, 92, o);
                    data = o.toByteArray();
                    logLine("Chụp bằng khung hình hiện tại (/snapshot không trả ảnh)");
                }
            }
            if (data == null) { toast("Chụp thất bại: máy chủ không trả ảnh"); return; }
            final byte[] img = data;
            handler.post(() -> saveImage(img));
        }).start();
    }
    void saveImage(byte[] img) {
        try {
            String name = "SolareTouch_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US)
                .format(new Date()) + ".jpg";
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Images.Media.DISPLAY_NAME, name);
            cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            if (Build.VERSION.SDK_INT >= 29)
                cv.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/SolareTouch");
            Uri uri = getContentResolver().insert(
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) throw new IOException("MediaStore trả null");
            OutputStream out = getContentResolver().openOutputStream(uri);
            out.write(img);
            out.close();
            vibrate(50);
            logLine("Đã chụp " + name);
            new AlertDialog.Builder(this).setTitle("Đã lưu ảnh")
                .setMessage(name + " trong Pictures/SolareTouch")
                .setNegativeButton("Đóng", null)
                .setPositiveButton("Chia sẻ", (d, w) -> shareUri(uri, "image/jpeg"))
                .show();
        } catch (Exception e) {
            toast("Lưu ảnh lỗi: " + e.getMessage());
            logLine("Lưu ảnh lỗi: " + e.getMessage());
        }
    }
    void shareUri(Uri uri, String mime) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType(mime);
        i.putExtra(Intent.EXTRA_STREAM, uri);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivity(Intent.createChooser(i, "Chia sẻ"));
    }
    void shareText(String title, String text) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_SUBJECT, title);
        i.putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(i, title));
    }

    // ---------- ghi màn hình MP4 (MediaCodec surface + MediaMuxer) ----------
    void startRecording() {
        if (recording) return;
        try {
            int w = 1280, h = 960;
            MediaFormat fmt = MediaFormat.createVideoFormat(
                MediaFormat.MIMETYPE_VIDEO_AVC, w, h);
            fmt.setInteger(MediaFormat.KEY_COLOR_FORMAT,
                MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
            fmt.setInteger(MediaFormat.KEY_BIT_RATE, 4_000_000);
            fmt.setInteger(MediaFormat.KEY_FRAME_RATE, 10);
            fmt.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 2);
            recCodec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC);
            recCodec.configure(fmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            recSurface = recCodec.createInputSurface();
            recFile = new File(getCacheDir(),
                "SolareTouch_" + System.currentTimeMillis() + ".mp4");
            recMuxer = new MediaMuxer(recFile.getAbsolutePath(),
                MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
            recCodec.start();
            recording = true;
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            recWake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SolareTouch:rec");
            recWake.acquire(30 * 60 * 1000L);
            recDrain = new Thread(this::drainEncoder);
            recDrain.start();
            handler.post(recDrawTick);
            toast("⏺ Đang ghi màn hình (1280x960) — vào ☰ Thêm để dừng");
            logLine("Bắt đầu ghi màn hình");
        } catch (Exception e) {
            recording = false;
            toast("Không ghi được: " + e.getMessage());
            logLine("Ghi màn hình lỗi: " + e.getMessage());
            cleanupRecorder();
        }
    }
    final Runnable recDrawTick = new Runnable() {
        public void run() {
            if (!recording) return;
            Bitmap bmp = lastBitmap;
            if (bmp != null && recSurface != null) {
                Canvas cv = null;
                try {
                    cv = recSurface.lockCanvas(null);
                    cv.drawColor(Color.BLACK);
                    float scale = Math.min(cv.getWidth() / (float) bmp.getWidth(),
                        cv.getHeight() / (float) bmp.getHeight());
                    float dw = bmp.getWidth() * scale, dh = bmp.getHeight() * scale;
                    RectF dst = new RectF((cv.getWidth() - dw) / 2, (cv.getHeight() - dh) / 2,
                        (cv.getWidth() + dw) / 2, (cv.getHeight() + dh) / 2);
                    cv.drawBitmap(bmp, null, dst, new Paint(Paint.FILTER_BITMAP_FLAG));
                } catch (Exception ignored) {
                } finally {
                    if (cv != null) {
                        try { recSurface.unlockCanvasAndPost(cv); } catch (Exception ignored) {}
                    }
                }
            }
            handler.postDelayed(this, 100);
        }
    };
    void drainEncoder() {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        int track = -1;
        boolean muxerStarted = false;
        try {
            while (true) {
                int idx = recCodec.dequeueOutputBuffer(info, 10000);
                if (idx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    track = recMuxer.addTrack(recCodec.getOutputFormat());
                    recMuxer.start();
                    muxerStarted = true;
                } else if (idx >= 0) {
                    ByteBuffer buf = recCodec.getOutputBuffer(idx);
                    if (buf != null && info.size > 0 && muxerStarted
                            && (info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0) {
                        buf.position(info.offset);
                        buf.limit(info.offset + info.size);
                        recMuxer.writeSampleData(track, buf, info);
                    }
                    recCodec.releaseOutputBuffer(idx, false);
                    if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) break;
                } else if (!recording && idx == MediaCodec.INFO_TRY_AGAIN_LATER) {
                    // chờ EOS sau signalEndOfInputStream; vòng lặp thoát ở EOS
                }
            }
        } catch (Exception e) {
            logLine("Drain encoder lỗi: " + e.getMessage());
        } finally {
            try { if (muxerStarted) recMuxer.stop(); } catch (Exception ignored) {}
            try { recMuxer.release(); } catch (Exception ignored) {}
        }
    }
    void stopRecording() {
        if (!recording) return;
        recording = false;
        handler.removeCallbacks(recDrawTick);
        new Thread(() -> {
            try {
                recCodec.signalEndOfInputStream();
                recDrain.join(4000);
            } catch (Exception ignored) {}
            cleanupRecorder();
            handler.post(this::saveRecording);
        }).start();
    }
    void cleanupRecorder() {
        try { if (recCodec != null) { recCodec.stop(); recCodec.release(); } }
        catch (Exception ignored) {}
        recCodec = null;
        try { if (recSurface != null) recSurface.release(); } catch (Exception ignored) {}
        recSurface = null;
        if (recWake != null && recWake.isHeld()) recWake.release();
        recWake = null;
    }
    void saveRecording() {
        try {
            if (recFile == null || !recFile.exists() || recFile.length() == 0)
                throw new IOException("file ghi trống");
            String name = "SolareTouch_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US)
                .format(new Date()) + ".mp4";
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Video.Media.DISPLAY_NAME, name);
            cv.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            if (Build.VERSION.SDK_INT >= 29)
                cv.put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/SolareTouch");
            Uri uri = getContentResolver().insert(
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) throw new IOException("MediaStore trả null");
            InputStream in = new FileInputStream(recFile);
            OutputStream out = getContentResolver().openOutputStream(uri);
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            in.close(); out.close();
            recFile.delete();
            logLine("Đã lưu video " + name);
            new AlertDialog.Builder(this).setTitle("Đã lưu video")
                .setMessage(name + " trong Movies/SolareTouch")
                .setNegativeButton("Đóng", null)
                .setPositiveButton("Chia sẻ", (d, w) -> shareUri(uri, "video/mp4"))
                .show();
        } catch (Exception e) {
            toast("Lưu video lỗi: " + e.getMessage());
            logLine("Lưu video lỗi: " + e.getMessage());
        }
    }

    // ---------- clipboard ----------
    void clipboardSend() {
        ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        String text = "";
        if (cm.hasPrimaryClip() && cm.getPrimaryClip().getItemCount() > 0) {
            CharSequence cs = cm.getPrimaryClip().getItemAt(0).coerceToText(this);
            if (cs != null) text = cs.toString();
        }
        final String t = text;
        inputDialog("Gửi clipboard lên máy", "Nội dung", t, val -> {
            JSONObject o = new JSONObject();
            try { o.put("text", val); } catch (Exception ignored) {}
            http("POST", "/clipboard", o.toString(), (code, body) -> {
                if (code >= 200 && code < 300) toast("Đã gửi clipboard lên " + pname());
                else { // dự phòng qua /input type=clipboard
                    JSONObject io = new JSONObject();
                    try { io.put("type", "clipboard"); io.put("text", val); }
                    catch (Exception ignored) {}
                    send(io);
                    toast("Đã gửi qua /input (máy chủ trả " + code + " cho /clipboard)");
                }
            });
        });
    }
    void clipboardReceive() {
        http("GET", "/clipboard", null, (code, body) -> {
            String text = body;
            try {
                JSONObject o = new JSONObject(body);
                text = o.optString("text", o.optString("clipboard", body));
            } catch (Exception ignored) {}
            if (code < 200 || code >= 300) {
                toast("Không nhận được clipboard (máy chủ trả " + code + ")");
                return;
            }
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("SolareTouch", text));
            new AlertDialog.Builder(this).setTitle("Clipboard từ " + pname())
                .setMessage(text.isEmpty() ? "(trống)" : text)
                .setPositiveButton("Đã chép vào điện thoại", null).show();
        });
    }

    // ---------- giọng nói ----------
    void startVoice() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 8);
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN");
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Nói để gửi chữ lên " + pname());
        try { startActivityForResult(i, 42); }
        catch (Exception e) { toast("Máy không có nhận diện giọng nói"); }
    }
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 42 && res == RESULT_OK && data != null) {
            ArrayList<String> r = data.getStringArrayListExtra(
                RecognizerIntent.EXTRA_RESULTS);
            if (r != null && !r.isEmpty()) {
                String text = r.get(0);
                new AlertDialog.Builder(this).setTitle("Giọng nói nhận được")
                    .setMessage(text)
                    .setNegativeButton("Huỷ", null)
                    .setPositiveButton("Gửi lên máy", (d, w) -> send(textEv(text)))
                    .show();
            }
        } else if (req == 43 && res == RESULT_OK && data != null && data.getData() != null) {
            uploadFile(data.getData());
        }
    }

    // ---------- macro ----------
    void showMacro() {
        String saved = sp.getString("macro", "");
        String[] items = {
            macroRecording ? "⏹ Dừng ghi macro (" + macroEvents.length() + " lệnh)"
                           : "⏺ Bắt đầu ghi macro",
            "💾 Lưu macro vừa ghi",
            "▶️ Phát macro đã lưu" + (saved.isEmpty() ? " (chưa có)" : ""),
            "🗑 Xoá macro đã lưu"};
        new AlertDialog.Builder(this).setTitle("Macro")
            .setItems(items, (d, w) -> {
                if (w == 0) {
                    macroRecording = !macroRecording;
                    if (macroRecording) {
                        macroEvents = new JSONArray();
                        macroLastTime = System.currentTimeMillis();
                        toast("Đang ghi macro — thao tác bình thường, xong vào ☰ > Macro > Dừng");
                    } else toast("Đã ghi " + macroEvents.length() + " lệnh");
                } else if (w == 1) {
                    if (macroEvents.length() == 0) toast("Chưa ghi lệnh nào");
                    else {
                        sp.edit().putString("macro", macroEvents.toString()).apply();
                        toast("Đã lưu macro " + macroEvents.length() + " lệnh");
                    }
                } else if (w == 2) playMacro();
                else { sp.edit().remove("macro").apply(); toast("Đã xoá macro"); }
            }).show();
    }
    void playMacro() {
        String saved = sp.getString("macro", "");
        if (saved.isEmpty()) { toast("Chưa có macro đã lưu"); return; }
        try {
            JSONArray events = new JSONArray(saved);
            JSONObject o = new JSONObject();
            o.put("type", "macro");
            o.put("events", events);
            // thử máy chủ chạy macro; không nhận thì phát lại cục bộ theo delay
            http("POST", "/input", o.toString(), (code, body) -> {
                if (code >= 200 && code < 300) toast("Máy chủ đang chạy macro");
                else {
                    toast("Máy chủ không nhận macro (" + code + "), phát lại từ điện thoại");
                    playMacroLocal(events);
                }
            });
        } catch (Exception e) { toast("Macro hỏng: " + e.getMessage()); }
    }
    void playMacroLocal(JSONArray events) {
        new Thread(() -> {
            for (int i = 0; i < events.length(); i++) {
                try {
                    JSONObject e = events.getJSONObject(i);
                    long delay = Math.min(e.optLong("delay", 100), 10000);
                    if (delay > 0) Thread.sleep(delay);
                    JSONObject copy = new JSONObject(e.toString());
                    copy.remove("delay");
                    postInput(base(), token(), copy);
                } catch (Exception ignored) {}
            }
        }).start();
    }

    // ---------- hẹn giờ / phát tất cả / phím tắt ----------
    JSONObject commandFromChoice(int choice, String val) {
        if (choice == 0) return textEv(val);
        if (choice == 1) return keyEv(val.trim());
        String[] parts = val.split("[+,]");
        for (int i = 0; i < parts.length; i++) parts[i] = parts[i].trim();
        return comboEv(parts);
    }
    void showSchedule() {
        String[] items = {"Gửi chữ", "Bấm phím (vd Return, F5)", "Combo (vd ctrl,c)"};
        new AlertDialog.Builder(this).setTitle("Hẹn giờ: loại lệnh")
            .setItems(items, (d, choice) -> {
                LinearLayout lay = new LinearLayout(this);
                lay.setOrientation(LinearLayout.VERTICAL);
                EditText mins = field(lay, "Sau bao nhiêu phút", "5");
                mins.setInputType(InputType.TYPE_CLASS_NUMBER);
                EditText val = field(lay, items[choice], "");
                new AlertDialog.Builder(this).setTitle("Hẹn giờ gửi lệnh")
                    .setView(lay).setNegativeButton("Huỷ", null)
                    .setPositiveButton("Đặt hẹn", (dd, w) -> {
                        int m = 5;
                        try { m = Integer.parseInt(mins.getText().toString().trim()); }
                        catch (Exception ignored) {}
                        JSONObject action = commandFromChoice(choice, val.getText().toString());
                        JSONObject o = new JSONObject();
                        try {
                            o.put("delay_sec", m * 60);
                            o.put("delay", m * 60);
                            o.put("minutes", m);
                            o.put("action", action);
                            o.put("event", action);
                        } catch (Exception ignored) {}
                        final int fm = m;
                        http("POST", "/schedule", o.toString(), (code, body) ->
                            toast(code >= 200 && code < 300
                                ? "Đã hẹn sau " + fm + " phút trên " + pname()
                                : "Máy chủ trả " + code + " cho /schedule"));
                    }).show();
            }).show();
    }
    void showBroadcast() {
        String[] items = {"Gửi chữ tới tất cả", "Bấm phím ở tất cả", "Combo ở tất cả"};
        new AlertDialog.Builder(this).setTitle("Phát lệnh tới " + profiles.length() + " máy")
            .setItems(items, (d, choice) ->
                inputDialog(items[choice], "Nội dung lệnh", "", val -> {
                    JSONObject cmd = commandFromChoice(choice, val);
                    for (int i = 0; i < profiles.length(); i++) {
                        try {
                            JSONObject p = profiles.getJSONObject(i);
                            postInput(baseOf(p), p.optString("token"), cmd);
                        } catch (Exception ignored) {}
                    }
                    toast("Đã phát tới " + profiles.length() + " máy");
                    logLine("Phát lệnh tới tất cả máy: " + cmd.optString("type"));
                })).show();
    }
    String[] customKey(int i) {
        String[] def = {"Ctrl+S|ctrl,s", "Alt+Tab|alt,Tab", "F5|F5", "Esc|Escape"};
        String v = sp.getString("ck" + i, def[i]);
        int bar = v.indexOf('|');
        if (bar < 0) return new String[]{v, v};
        return new String[]{v.substring(0, bar), v.substring(bar + 1)};
    }
    void showCustomKeys() {
        String[] items = new String[6];
        for (int i = 0; i < 4; i++) items[i] = "▶ " + customKey(i)[0];
        items[4] = "✏️ Sửa phím tắt";
        items[5] = "Đóng";
        new AlertDialog.Builder(this).setTitle("Phím tắt tùy chỉnh")
            .setItems(items, (d, w) -> {
                if (w < 4) {
                    String[] parts = customKey(w)[1].split(",");
                    for (int i = 0; i < parts.length; i++) parts[i] = parts[i].trim();
                    if (parts.length == 1) send(keyEv(parts[0]));
                    else send(comboEv(parts));
                } else if (w == 4) editCustomKeys();
            }).show();
    }
    void editCustomKeys() {
        LinearLayout lay = new LinearLayout(this);
        lay.setOrientation(LinearLayout.VERTICAL);
        ScrollView sv = new ScrollView(this);
        sv.addView(lay);
        EditText[] labels = new EditText[4];
        EditText[] keys = new EditText[4];
        for (int i = 0; i < 4; i++) {
            labels[i] = field(lay, "Tên phím " + (i + 1), customKey(i)[0]);
            keys[i] = field(lay, "Phím (vd ctrl,s hoặc F5)", customKey(i)[1]);
        }
        new AlertDialog.Builder(this).setTitle("Sửa 4 phím tắt")
            .setView(sv).setNegativeButton("Huỷ", null)
            .setPositiveButton("Lưu", (d, w) -> {
                SharedPreferences.Editor ed = sp.edit();
                for (int i = 0; i < 4; i++)
                    ed.putString("ck" + i, labels[i].getText().toString().trim()
                        + "|" + keys[i].getText().toString().trim());
                ed.apply();
                toast("Đã lưu phím tắt");
            }).show();
    }

    // ---------- giám sát /stats ----------
    final Runnable statsTick = new Runnable() {
        public void run() {
            fetchStats(null);
            handler.postDelayed(this, 5000);
        }
    };
    void fetchStats(Cb cb) {
        long t0 = System.currentTimeMillis();
        http("GET", "/stats", null, (code, body) -> {
            long ping = System.currentTimeMillis() - t0;
            if (code >= 200 && code < 300) {
                try {
                    JSONObject o = new JSONObject(body);
                    StringBuilder sb = new StringBuilder();
                    appendStat(sb, o, "CPU", "cpu", "cpu_percent", "%");
                    appendStat(sb, o, "RAM", "ram", "ram_percent", "%");
                    if (sb.length() == 0) appendStat(sb, o, "RAM", "mem", "mem_percent", "%");
                    appendStat(sb, o, "load", "load", "load1", "");
                    appendStat(sb, o, "đĩa", "disk", "disk_percent", "%");
                    sb.append(sb.length() > 0 ? " • " : "").append("ping ").append(ping).append("ms");
                    statsLine = sb.toString();
                } catch (Exception e) { statsLine = "ping " + ping + "ms"; }
            } else statsLine = "";
            if (cb != null) cb.done(code, body);
        });
    }
    void appendStat(StringBuilder sb, JSONObject o, String label,
                    String k1, String k2, String unit) {
        Object v = o.has(k1) ? o.opt(k1) : o.has(k2) ? o.opt(k2) : null;
        if (v == null) return;
        if (sb.length() > 0) sb.append(" • ");
        if (v instanceof Number)
            sb.append(label).append(' ')
              .append(String.format(Locale.US, "%.0f", ((Number) v).doubleValue()))
              .append(unit);
        else sb.append(label).append(' ').append(v).append(unit);
    }
    void showStats() {
        toast("Đang lấy số liệu " + pname() + "…");
        fetchStats((code, body) -> {
            String msg;
            if (code >= 200 && code < 300) {
                try { msg = new JSONObject(body).toString(2); }
                catch (Exception e) { msg = body; }
                msg = statsLine + "\n\n" + msg;
            } else msg = "Máy chủ trả " + code + " cho /stats (bản máy chủ cũ chưa có?)";
            new AlertDialog.Builder(this).setTitle("📊 Giám sát " + pname())
                .setMessage(msg).setPositiveButton("Đóng", null).show();
        });
    }

    // ---------- OCR / cảnh báo boss ----------
    JSONArray parseOcr(String body) {
        try {
            JSONObject o = new JSONObject(body);
            for (String k : new String[]{"words", "items", "results", "texts", "ocr"})
                if (o.optJSONArray(k) != null) return o.optJSONArray(k);
        } catch (Exception ignored) {}
        try { return new JSONArray(body); } catch (Exception ignored) {}
        return new JSONArray();
    }
    double[] ocrCenter(JSONObject w) {
        double x = w.optDouble("x", w.optDouble("left", 0));
        double y = w.optDouble("y", w.optDouble("top", 0));
        double ww = w.optDouble("w", w.optDouble("width", 0));
        double hh = w.optDouble("h", w.optDouble("height", 0));
        if (x <= 1 && y <= 1 && ww <= 1) { // tọa độ chuẩn hoá 0..1
            x *= SW; y *= SH; ww *= SW; hh *= SH;
        }
        return new double[]{x + ww / 2, y + hh / 2};
    }
    void showOcr() {
        toast("Đang nhận diện chữ trên màn hình…");
        http("GET", "/ocr", null, (code, body) -> {
            if (code == 501) {
                new AlertDialog.Builder(this).setTitle("🔎 OCR chưa sẵn sàng")
                    .setMessage("Máy chủ trả 501: chưa cài tesseract phía máy chủ. "
                        + "Cài tesseract trên máy " + pname() + " rồi thử lại.")
                    .setPositiveButton("Đóng", null).show();
                return;
            }
            if (code < 200 || code >= 300) {
                toast("OCR lỗi: máy chủ trả " + code);
                return;
            }
            JSONArray words = parseOcr(body);
            if (words.length() == 0) { toast("Không nhận diện được chữ nào"); return; }
            String[] items = new String[words.length()];
            for (int i = 0; i < words.length(); i++) {
                JSONObject w = words.optJSONObject(i);
                items[i] = w == null ? "?" : w.optString("text", w.optString("word", "?"));
            }
            new AlertDialog.Builder(this).setTitle("Chạm chữ để click vào vị trí đó")
                .setItems(items, (d, which) -> {
                    JSONObject w = words.optJSONObject(which);
                    if (w == null) return;
                    double[] c = ocrCenter(w);
                    sendBtn("click", c[0], c[1], 1);
                    toast("Đã click \"" + items[which] + "\" tại "
                        + (int) c[0] + "," + (int) c[1]);
                }).show();
        });
    }
    final Runnable bossTick = new Runnable() {
        public void run() {
            if (bossWatch) checkBoss();
            handler.postDelayed(this, 15000);
        }
    };
    void checkBoss() {
        http("GET", "/ocr", null, (code, body) -> {
            if (code < 200 || code >= 300) return;
            String lower = body.toLowerCase(Locale.US);
            String[] kws = sp.getString("bossKeywords", "boss").split(",");
            for (String kw : kws) {
                String k = kw.trim().toLowerCase(Locale.US);
                if (!k.isEmpty() && lower.contains(k)
                        && System.currentTimeMillis() - lastBossAlert > 60000) {
                    lastBossAlert = System.currentTimeMillis();
                    vibratePattern(new long[]{0, 300, 150, 300, 150, 300});
                    notifyUser("👹 Cảnh báo boss", "Thấy từ khóa \"" + kw.trim()
                        + "\" trên màn hình " + pname());
                    logLine("Cảnh báo boss: " + kw.trim());
                    break;
                }
            }
        });
    }
    void showBossWatch() {
        String[] items = {(bossWatch ? "Tắt" : "Bật") + " quét OCR mỗi 15 giây",
            "✏️ Từ khóa (cách nhau dấu phẩy)"};
        new AlertDialog.Builder(this).setTitle("👹 Cảnh báo boss (mặc định tắt)")
            .setItems(items, (d, w) -> {
                if (w == 0) {
                    bossWatch = !bossWatch;
                    saveSettings();
                    toast("Cảnh báo boss: " + (bossWatch ? "Bật" : "Tắt"));
                } else inputDialog("Từ khóa boss", "vd boss,BOSS,quái vương",
                    sp.getString("bossKeywords", "boss"),
                    v -> sp.edit().putString("bossKeywords", v).apply());
            }).show();
    }

    // ---------- file ----------
    void showFiles() {
        String[] items = {"⬆️ Tải file lên máy chủ", "📋 Danh sách file trên máy chủ"};
        new AlertDialog.Builder(this).setTitle("📁 File")
            .setItems(items, (d, w) -> {
                if (w == 0) {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.setType("*/*");
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    try { startActivityForResult(i, 43); }
                    catch (Exception e) { toast("Không mở được trình chọn file"); }
                } else listFiles();
            }).show();
    }
    String queryName(Uri uri) {
        String name = "file.bin";
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0 && c.getString(idx) != null) name = c.getString(idx);
            }
        } catch (Exception ignored) {}
        return name;
    }
    void uploadFile(Uri uri) {
        final String name = queryName(uri);
        toast("Đang tải " + name + " lên " + pname() + "…");
        new Thread(() -> {
            int code = -1;
            try {
                InputStream in = getContentResolver().openInputStream(uri);
                byte[] data = readAllBytes(in, 50_000_000);
                in.close();
                String url = base() + "/file?name="
                    + URLEncoder.encode(name, "UTF-8");
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setRequestMethod("POST");
                c.setRequestProperty("X-Token", token());
                c.setRequestProperty("Content-Type", "application/octet-stream");
                c.setConnectTimeout(8000); c.setReadTimeout(60000);
                c.setDoOutput(true);
                c.getOutputStream().write(data);
                code = c.getResponseCode();
                c.disconnect();
            } catch (Exception e) { logLine("Tải file lỗi: " + e.getMessage()); }
            final int fc = code;
            toast(fc >= 200 && fc < 300 ? "Đã tải " + name + " lên " + pname()
                : "Tải file thất bại (máy chủ trả " + fc + ")");
        }).start();
    }
    void listFiles() {
        http("GET", "/files", null, (code, body) -> {
            if (code < 200 || code >= 300) {
                toast("Máy chủ trả " + code + " cho /files");
                return;
            }
            JSONArray arr = null;
            try {
                JSONObject o = new JSONObject(body);
                arr = o.optJSONArray("files");
                if (arr == null) arr = o.optJSONArray("items");
            } catch (Exception ignored) {}
            if (arr == null) {
                try { arr = new JSONArray(body); } catch (Exception ignored) {}
            }
            if (arr == null || arr.length() == 0) {
                new AlertDialog.Builder(this).setTitle("📁 File trên " + pname())
                    .setMessage(arr == null ? body : "(chưa có file nào)")
                    .setPositiveButton("Đóng", null).show();
                return;
            }
            String[] items = new String[arr.length()];
            for (int i = 0; i < arr.length(); i++) {
                Object it = arr.opt(i);
                if (it instanceof JSONObject) {
                    JSONObject f = (JSONObject) it;
                    items[i] = f.optString("name", "?")
                        + (f.has("size") ? " (" + f.optLong("size") / 1024 + " KB)" : "");
                } else items[i] = String.valueOf(it);
            }
            new AlertDialog.Builder(this).setTitle("📁 File trên " + pname())
                .setItems(items, null).setPositiveButton("Đóng", null).show();
        });
    }

    // ---------- âm thanh / PiP / vân tay ----------
    void tryAudio() {
        toast("Đang thử /audio…");
        new Thread(() -> {
            int code = -1;
            try {
                HttpURLConnection c = (HttpURLConnection)
                    new URL(base() + "/audio").openConnection();
                c.setRequestProperty("X-Token", token());
                c.setConnectTimeout(5000); c.setReadTimeout(5000);
                code = c.getResponseCode();
                c.disconnect();
            } catch (Exception ignored) {}
            if (code == 501)
                toast("Máy chủ chưa hỗ trợ âm thanh (/audio trả 501) — chưa nghe được tiếng máy");
            else if (code >= 200 && code < 300)
                toast("Máy chủ có /audio (" + code + ") nhưng app chưa phát tiếng trực tiếp");
            else toast("/audio trả " + code + " — chưa dùng được âm thanh");
            logLine("Thử /audio: " + code);
        }).start();
    }
    void enterPip() {
        try {
            PictureInPictureParams params = new PictureInPictureParams.Builder()
                .setAspectRatio(new Rational(4, 3)).build();
            if (!enterPictureInPictureMode(params))
                toast("Máy không cho PiP (kiểm tra quyền Picture-in-picture của app)");
        } catch (Exception e) { toast("PiP lỗi: " + e.getMessage()); }
    }
    @Override public void onPictureInPictureModeChanged(boolean inPip, android.content.res.Configuration cfg) {
        super.onPictureInPictureModeChanged(inPip, cfg);
        View hsv = root.findViewById(1001);
        if (hsv != null) hsv.setVisibility(inPip ? View.GONE : View.VISIBLE);
        status.setVisibility(inPip ? View.GONE : View.VISIBLE);
        if (overlay != null)
            overlay.setVisibility(!inPip && overlayOn ? View.VISIBLE : View.GONE);
    }
    void authenticate(Runnable onOk, Runnable onFail) {
        if (Build.VERSION.SDK_INT < 28) {
            toast("Android cũ hơn 9: không có BiometricPrompt hệ thống, bỏ khóa vân tay");
            onFail.run();
            return;
        }
        Executor exec = getMainExecutor();
        BiometricPrompt prompt = new BiometricPrompt.Builder(this)
            .setTitle("Solare Touch")
            .setSubtitle("Xác thực để mở điều khiển máy")
            .setNegativeButton("Huỷ", exec, (d, w) -> onFail.run())
            .build();
        prompt.authenticate(new CancellationSignal(), exec,
            new BiometricPrompt.AuthenticationCallback() {
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                    onOk.run();
                }
                public void onAuthenticationError(int code, CharSequence msg) {
                    toast("Xác thực lỗi: " + msg);
                    onFail.run();
                }
                public void onAuthenticationFailed() {
                    toast("Vân tay chưa khớp, thử lại");
                }
            });
    }
    void toggleBiometric() {
        if (Build.VERSION.SDK_INT < 28) {
            toast("Android cũ hơn 9: không hỗ trợ khóa vân tay hệ thống");
            return;
        }
        if (Build.VERSION.SDK_INT >= 29) {
            BiometricManager bm = (BiometricManager) getSystemService(BIOMETRIC_SERVICE);
            if (bm != null && bm.canAuthenticate() != BiometricManager.BIOMETRIC_SUCCESS
                    && !sp.getBoolean("biometricLock", false)) {
                toast("Máy chưa đăng ký vân tay/khuôn mặt hoặc không có cảm biến");
                return;
            }
        }
        boolean now = sp.getBoolean("biometricLock", false);
        if (now) {
            authenticate(() -> {
                sp.edit().putBoolean("biometricLock", false).apply();
                toast("Đã tắt khóa vân tay");
            }, () -> {});
        } else {
            authenticate(() -> {
                sp.edit().putBoolean("biometricLock", true).apply();
                toast("Đã bật khóa vân tay khi mở app");
            }, () -> toast("Chưa bật được khóa vân tay"));
        }
    }

    // ---------- lịch sử máy ----------
    void logHistory() {
        try {
            JSONArray h = new JSONArray(sp.getString("history", "[]"));
            JSONArray out = new JSONArray();
            JSONObject entry = new JSONObject();
            entry.put("name", pname());
            entry.put("host", host());
            entry.put("time", System.currentTimeMillis());
            out.put(entry);
            for (int i = 0; i < h.length() && out.length() < 10; i++) {
                JSONObject e = h.optJSONObject(i);
                if (e != null && !host().equals(e.optString("host"))) out.put(e);
            }
            sp.edit().putString("history", out.toString()).apply();
        } catch (Exception ignored) {}
    }
    void showHistory() {
        try {
            JSONArray h = new JSONArray(sp.getString("history", "[]"));
            if (h.length() == 0) { toast("Chưa có lịch sử máy"); return; }
            String[] items = new String[h.length()];
            SimpleDateFormat df = new SimpleDateFormat("dd/MM HH:mm", Locale.US);
            for (int i = 0; i < h.length(); i++) {
                JSONObject e = h.optJSONObject(i);
                items[i] = e.optString("name") + " — " + e.optString("host")
                    + " • " + df.format(new Date(e.optLong("time")));
            }
            new AlertDialog.Builder(this).setTitle("🕘 Máy gần nhất")
                .setItems(items, (d, w) -> {
                    String hst = h.optJSONObject(w).optString("host");
                    for (int i = 0; i < profiles.length(); i++) {
                        if (hst.equals(profiles.optJSONObject(i).optString("host"))) {
                            current = i; saveProfiles(); historyLogged = false; connect();
                            return;
                        }
                    }
                    toast("Máy này không còn trong danh sách đã lưu");
                }).show();
        } catch (Exception e) { toast("Lịch sử hỏng"); }
    }

    // ---------- sao lưu cấu hình ----------
    void showBackup() {
        String[] items = {"⬆️ Xuất JSON (chia sẻ)", "⬇️ Nhập JSON (dán vào)"};
        new AlertDialog.Builder(this).setTitle("💾 Sao lưu cấu hình")
            .setMessage("Bản xuất chứa mật khẩu các máy — chỉ gửi cho chính mình")
            .setItems(items, (d, w) -> {
                if (w == 0) {
                    try {
                        JSONObject o = new JSONObject();
                        o.put("app", "SolareTouch");
                        o.put("version", "2.2.0");
                        o.put("profiles", profiles);
                        JSONObject s = new JSONObject();
                        s.put("quality", qualityIdx);
                        s.put("touchMode", touchMode);
                        s.put("frameMode", frameMode);
                        s.put("autoQuality", autoQuality);
                        s.put("vibrate", vibrateOn);
                        s.put("nightBar", nightBar);
                        s.put("lockLandscape", lockLandscape);
                        for (int i = 0; i < 4; i++)
                            s.put("ck" + i, sp.getString("ck" + i, ""));
                        o.put("settings", s);
                        shareText("Sao lưu Solare Touch", o.toString(2));
                    } catch (Exception e) { toast("Xuất lỗi: " + e.getMessage()); }
                } else {
                    EditText e = new EditText(this);
                    e.setHint("Dán JSON sao lưu vào đây");
                    e.setMinLines(6);
                    new AlertDialog.Builder(this).setTitle("Nhập cấu hình")
                        .setView(e).setNegativeButton("Huỷ", null)
                        .setPositiveButton("Nhập", (dd, ww) -> importBackup(e.getText().toString()))
                        .show();
                }
            }).show();
    }
    void importBackup(String json) {
        try {
            JSONObject o = new JSONObject(json);
            JSONArray p = o.optJSONArray("profiles");
            if (p == null || p.length() == 0) throw new Exception("không có profiles");
            profiles = p;
            current = 0;
            JSONObject s = o.optJSONObject("settings");
            if (s != null) {
                qualityIdx = s.optInt("quality", qualityIdx);
                touchMode = s.optInt("touchMode", touchMode);
                frameMode = s.optInt("frameMode", frameMode);
                autoQuality = s.optBoolean("autoQuality", autoQuality);
                vibrateOn = s.optBoolean("vibrate", vibrateOn);
                nightBar = s.optBoolean("nightBar", nightBar);
                lockLandscape = s.optBoolean("lockLandscape", lockLandscape);
                SharedPreferences.Editor ed = sp.edit();
                for (int i = 0; i < 4; i++)
                    if (s.has("ck" + i)) ed.putString("ck" + i, s.optString("ck" + i));
                ed.apply();
            }
            saveProfiles(); saveSettings();
            qualityBtn.setText("⚡ " + qLabels[qualityIdx]);
            refreshBarColors();
            applyFrameCrop(true);
            toast("Đã nhập cấu hình " + profiles.length() + " máy");
            logLine("Nhập sao lưu cấu hình");
        } catch (Exception e) { toast("JSON không hợp lệ: " + e.getMessage()); }
    }

    // ---------- cập nhật / log / restart / thông báo ----------
    void showUpdate() {
        String url = sp.getString("updateUrl",
            "https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases");
        String[] items = {"Mở trang release trên GitHub", "✏️ Sửa địa chỉ trang release"};
        new AlertDialog.Builder(this).setTitle("⬇️ Kiểm tra cập nhật (bản hiện tại 2.2.0)")
            .setMessage(url)
            .setItems(items, (d, w) -> {
                if (w == 0) openUrl(url);
                else inputDialog("Địa chỉ trang release", "https://github.com/.../releases",
                    url, v -> sp.edit().putString("updateUrl", v.trim()).apply());
            }).show();
    }
    void showServerLog(boolean share) {
        http("GET", "/log", null, (code, body) -> {
            String text;
            if (code >= 200 && code < 300 && !body.isEmpty()) {
                try {
                    JSONObject o = new JSONObject(body);
                    text = o.optString("log", body);
                } catch (Exception e) { text = body; }
            } else {
                text = "(máy chủ trả " + code + " cho /log)\n\nNhật ký trong app:\n"
                    + localLog.toString();
            }
            if (share) {
                shareText("Báo lỗi Solare Touch 2.2.0 — " + pname(),
                    "Máy: " + pname() + " (" + host() + ":" + port() + ")\n\n" + text);
            } else {
                TextView tv = new TextView(this);
                tv.setText(text);
                tv.setTextSize(12);
                tv.setPadding(24, 16, 24, 16);
                ScrollView sv = new ScrollView(this);
                sv.addView(tv);
                new AlertDialog.Builder(this).setTitle("📜 Nhật ký " + pname())
                    .setView(sv).setPositiveButton("Đóng", null).show();
            }
        });
    }
    void confirmRestart() {
        new AlertDialog.Builder(this).setTitle("♻️ Khởi động lại máy chủ?")
            .setMessage("Máy chủ Solare Touch trên " + pname()
                + " sẽ khởi động lại, kết nối ngắt vài giây rồi tự nối lại.")
            .setNegativeButton("Huỷ", null)
            .setPositiveButton("Khởi động lại", (d, w) ->
                http("POST", "/restart", "{}", (code, body) -> {
                    toast(code >= 200 && code < 300
                        ? "Đã gửi lệnh khởi động lại, chờ nối lại…"
                        : "Máy chủ trả " + code + " cho /restart");
                    logLine("Gửi /restart: " + code);
                    handler.postDelayed(this::connect, 3000);
                })).show();
    }
    void notifyUser(String title, String text) {
        try {
            NotificationManager nm = (NotificationManager)
                getSystemService(NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel("st_alerts",
                    "Cảnh báo Solare Touch", NotificationManager.IMPORTANCE_HIGH);
                nm.createNotificationChannel(ch);
            }
            Intent i = new Intent(this, MainActivity.class);
            PendingIntent pi = PendingIntent.getActivity(this, 0, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, "st_alerts")
                : new Notification.Builder(this);
            b.setSmallIcon(android.R.drawable.stat_sys_warning)
                .setContentTitle(title).setContentText(text)
                .setContentIntent(pi).setAutoCancel(true);
            nm.notify(notifId++, b.build());
        } catch (Exception ignored) {}
    }
    void updateWidget() {
        try {
            android.appwidget.AppWidgetManager mgr =
                android.appwidget.AppWidgetManager.getInstance(this);
            int[] ids = mgr.getAppWidgetIds(
                new ComponentName(this, SolareWidget.class));
            if (ids.length > 0) {
                Intent i = new Intent(this, SolareWidget.class);
                i.setAction(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_UPDATE);
                i.putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
                sendBroadcast(i);
            }
        } catch (Exception ignored) {}
    }

    @Override protected void onDestroy() {
        streamGen++;
        streaming = false;
        if (recording) stopRecording();
        handler.removeCallbacks(statusTick);
        handler.removeCallbacks(statsTick);
        handler.removeCallbacks(bossTick);
        super.onDestroy();
    }
}
