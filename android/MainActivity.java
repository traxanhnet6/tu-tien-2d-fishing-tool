package com.traxanhnet.solaretouch;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.util.*;

public class MainActivity extends Activity {
    static final double SW = 1920, SH = 1440;
    JSONArray profiles;
    int current = 0;
    double cropX = 0, cropY = 0, cropW = SW, cropH = SH;
    int qualityIdx = 1;
    final int[][] qualities = {{1024, 12, 12}, {1280, 12, 12}, {1600, 10, 8}};
    final String[] qLabels = {"Nhẹ", "Vừa", "Nét"};
    ImageView imageView;
    TextView status;
    Button rightBtn, qualityBtn;
    boolean rightMode = false;
    volatile boolean streaming = false;
    Thread streamThread;
    int frameCount = 0;
    Handler handler = new Handler(Looper.getMainLooper());
    // touch
    float touchStartX, touchStartY;
    boolean mouseDown = false, longFired = false;
    Runnable longPress;
    float pinchStartDist = 0;
    double pinchStartCropW = SW;
    float pinchCenterX, pinchCenterY;
    float twoStartX, twoStartY, lastTwoY;

    JSONObject profile() {
        try { return profiles.getJSONObject(current); } catch (Exception e) { return new JSONObject(); }
    }
    String host() { return profile().optString("host", "100.87.37.127"); }
    int port() { return profile().optInt("port", 6081); }
    String token() { return profile().optString("token", "gmn8h824"); }
    String pname() { return profile().optString("name", "Solare"); }

    void loadProfiles() {
        SharedPreferences sp = getSharedPreferences("st", MODE_PRIVATE);
        try {
            profiles = new JSONArray(sp.getString("profiles", "[]"));
        } catch (Exception e) { profiles = new JSONArray(); }
        if (profiles.length() == 0) {
            try {
                JSONObject p = new JSONObject();
                p.put("name", "Solare"); p.put("host", "100.87.37.127");
                p.put("port", 6081); p.put("token", "gmn8h824");
                profiles.put(p);
            } catch (Exception ignored) {}
        }
        current = Math.min(sp.getInt("current", 0), profiles.length() - 1);
    }
    void saveProfiles() {
        getSharedPreferences("st", MODE_PRIVATE).edit()
            .putString("profiles", profiles.toString()).putInt("current", current).apply();
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        loadProfiles();
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        imageView = new ImageView(this);
        imageView.setScaleType(ImageView.ScaleType.FIT_CENTER);
        root.addView(imageView, new FrameLayout.LayoutParams(-1, -1));

        status = new TextView(this);
        status.setTextColor(Color.WHITE);
        status.setTextSize(12);
        status.setBackgroundColor(0x80000000);
        status.setPadding(12, 4, 12, 4);
        FrameLayout.LayoutParams slp = new FrameLayout.LayoutParams(-2, -2);
        slp.gravity = Gravity.TOP | Gravity.START;
        root.addView(status, slp);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        FrameLayout.LayoutParams blp = new FrameLayout.LayoutParams(-1, dp(48));
        blp.gravity = Gravity.BOTTOM;
        root.addView(bar, blp);
        addBtn(bar, "🖥 Máy", v -> showProfiles());
        addBtn(bar, "⌨️ Phím", v -> showKeyboard());
        rightBtn = addBtn(bar, "🖱 Phải", v -> {
            rightMode = !rightMode;
            rightBtn.setBackgroundColor(rightMode ? 0xCCFF8000 : 0x8C000000);
        });
        addBtn(bar, "⬆️", v -> send(wheel(cropX + cropW / 2, cropY + cropH / 2, 3)));
        addBtn(bar, "⬇️", v -> send(wheel(cropX + cropW / 2, cropY + cropH / 2, -3)));
        addBtn(bar, "🔍 Toàn", v -> resetZoom());
        qualityBtn = addBtn(bar, "⚡ Vừa", v -> {
            qualityIdx = (qualityIdx + 1) % 3;
            qualityBtn.setText("⚡ " + qLabels[qualityIdx]);
            connect();
        });
        addBtn(bar, "↻", v -> connect());

        imageView.setOnTouchListener(this::onTouch);
        setContentView(root);

        handler.postDelayed(new Runnable() {
            public void run() {
                status.setText(pname() + " • " + (frameCount / 2) + " fps • zoom "
                    + String.format("%.1f", SW / cropW) + "x");
                frameCount = 0;
                handler.postDelayed(this, 2000);
            }
        }, 2000);
        connect();
    }
    int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }
    Button addBtn(LinearLayout bar, String title, View.OnClickListener l) {
        Button btn = new Button(this);
        btn.setText(title);
        btn.setTextColor(Color.WHITE);
        btn.setTextSize(12);
        btn.setBackgroundColor(0x8C000000);
        btn.setOnClickListener(l);
        bar.addView(btn, new LinearLayout.LayoutParams(0, -1, 1));
        return btn;
    }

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
                    current = which; saveProfiles(); resetZoom();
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
                    saveProfiles(); resetZoom();
                } catch (Exception ignored) {}
            }).show();
    }
    EditText field(LinearLayout lay, String hint, String val) {
        EditText e = new EditText(this);
        e.setHint(hint); e.setText(val);
        lay.addView(e);
        return e;
    }

    // ---------- stream ----------
    void connect() {
        streaming = false;
        if (streamThread != null) streamThread.interrupt();
        final String url = "http://" + host() + ":" + port() + "/stream?x=" + (int) cropX
            + "&y=" + (int) cropY + "&w=" + (int) cropW + "&h=" + (int) cropH
            + "&out=" + qualities[qualityIdx][0] + "&fps=" + qualities[qualityIdx][1]
            + "&q=" + qualities[qualityIdx][2];
        final String tok = token();
        status.setText("Đang nối " + pname() + "…");
        streaming = true;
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
                while (streaming && (n = in.read(chunk)) > 0) {
                    buf.write(chunk, 0, n);
                    byte[] data = buf.toByteArray();
                    int start = indexOf(data, (byte) 0xFF, (byte) 0xD8, 0);
                    while (start >= 0) {
                        int end = indexOf(data, (byte) 0xFF, (byte) 0xD9, start + 2);
                        if (end < 0) break;
                        final Bitmap bmp = BitmapFactory.decodeByteArray(data, start, end + 2 - start);
                        if (bmp != null) {
                            frameCount++;
                            handler.post(() -> imageView.setImageBitmap(bmp));
                        }
                        byte[] rest = Arrays.copyOfRange(data, end + 2, data.length);
                        buf.reset(); buf.write(rest, 0, rest.length);
                        data = rest;
                        start = indexOf(data, (byte) 0xFF, (byte) 0xD8, 0);
                    }
                    if (buf.size() > 2_000_000) buf.reset();
                }
            } catch (Exception e) {
                if (streaming) {
                    handler.post(() -> {
                        status.setText("Mất kết nối, nối lại…");
                        handler.postDelayed(this::connect, 2000);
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
    void resetZoom() { cropX = 0; cropY = 0; cropW = SW; cropH = SH; connect(); }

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
    void send(JSONObject o) {
        final String url = "http://" + host() + ":" + port() + "/input";
        final String tok = token();
        final String body = o.toString();
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setRequestMethod("POST");
                c.setRequestProperty("X-Token", tok);
                c.setRequestProperty("Content-Type", "application/json");
                c.setConnectTimeout(4000); c.setReadTimeout(4000);
                c.setDoOutput(true);
                c.getOutputStream().write(body.getBytes("UTF-8"));
                c.getResponseCode();
                c.disconnect();
            } catch (Exception ignored) {}
        }).start();
    }
    void sendBtn(String type, double x, double y, int button) {
        JSONObject o = ev(type, x, y);
        try { o.put("button", button); } catch (Exception ignored) {}
        send(o);
    }
    double[] toScreen(float px, float py) {
        double bw = imageView.getWidth(), bh = imageView.getHeight();
        double scale = Math.min(bw / cropW, bh / cropH);
        double w = cropW * scale, h = cropH * scale;
        double ox = (bw - w) / 2, oy = (bh - h) / 2;
        return new double[]{cropX + (px - ox) / w * cropW, cropY + (py - oy) / h * cropH};
    }

    boolean onTouch(View v, MotionEvent e) {
        int action = e.getActionMasked();
        if (e.getPointerCount() == 2) {
            float x0 = e.getX(0), y0 = e.getY(0), x1 = e.getX(1), y1 = e.getY(1);
            float midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
            float dist = (float) Math.hypot(x0 - x1, y0 - y1);
            if (action == MotionEvent.ACTION_POINTER_DOWN) {
                if (mouseDown) {
                    double[] s = toScreen(touchStartX, touchStartY);
                    sendBtn("up", s[0], s[1], 1); mouseDown = false;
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
                } else if (cropW >= SW) {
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
                    double w = clamp(pinchStartCropW * pinchStartDist / Math.max(dist, 1), 480, SW);
                    double h = w * 0.75;
                    cropW = w; cropH = h;
                    cropX = clamp(c[0] - w / 2, 0, SW - w);
                    cropY = clamp(c[1] - h / 2, 0, SH - h);
                    connect();
                } else if (Math.hypot(midX - twoStartX, midY - twoStartY) < 20) {
                    double[] s = toScreen(midX, midY);
                    sendBtn("click", s[0], s[1], 3);
                }
                pinchStartDist = 0;
            }
            return true;
        }
        float x = e.getX(), y = e.getY();
        double[] s = toScreen(x, y);
        switch (action) {
            case MotionEvent.ACTION_DOWN:
                touchStartX = x; touchStartY = y; longFired = false;
                sendBtn("down", s[0], s[1], rightMode ? 3 : 1);
                mouseDown = true;
                longPress = () -> {
                    if (!mouseDown) return;
                    double[] ss = toScreen(touchStartX, touchStartY);
                    sendBtn("up", ss[0], ss[1], 1);
                    sendBtn("click", ss[0], ss[1], 3);
                    mouseDown = false; longFired = true;
                    Vibrator vib = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                    if (vib != null) vib.vibrate(40);
                };
                handler.postDelayed(longPress, 550);
                break;
            case MotionEvent.ACTION_MOVE:
                if (mouseDown) {
                    if (Math.hypot(x - touchStartX, y - touchStartY) > 16 && longPress != null)
                        handler.removeCallbacks(longPress);
                    send(ev("move", s[0], s[1]));
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                if (longPress != null) handler.removeCallbacks(longPress);
                if (mouseDown) {
                    sendBtn("up", s[0], s[1], rightMode ? 3 : 1);
                    mouseDown = false;
                }
                break;
        }
        return true;
    }
    double clamp(double v, double lo, double hi) { return Math.max(lo, Math.min(hi, v)); }

    // ---------- keyboard ----------
    void showKeyboard() {
        String[] items = {"Gõ chữ", "Enter", "Esc", "Tab", "⬅", "➡", "⬆", "⬇", "Space", "F5"};
        String[] keys = {null, "Return", "Escape", "Tab", "Left", "Right", "Up", "Down", "space", "F5"};
        new AlertDialog.Builder(this).setTitle("Bàn phím")
            .setItems(items, (d, w) -> {
                if (w == 0) {
                    EditText e = new EditText(this);
                    e.setHint("Nhập chữ rồi bấm Gửi");
                    new AlertDialog.Builder(this).setTitle("Gõ chữ").setView(e)
                        .setNegativeButton("Huỷ", null)
                        .setPositiveButton("Gửi", (dd, ww) -> {
                            JSONObject o = new JSONObject();
                            try {
                                o.put("type", "text");
                                o.put("text", e.getText().toString());
                            } catch (Exception ignored) {}
                            send(o);
                        }).show();
                } else {
                    JSONObject o = new JSONObject();
                    try { o.put("type", "key"); o.put("key", keys[w]); } catch (Exception ignored) {}
                    send(o);
                }
            }).show();
    }

    @Override protected void onDestroy() {
        streaming = false;
        super.onDestroy();
    }
}
