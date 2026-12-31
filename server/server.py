#!/usr/bin/env python3
# Solare Touch server: MJPEG stream (crop/zoom) + touch input injection (XTest).
# Binds only to the Tailscale IP. Token required on every request.
import ctypes, json, os, re, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

TOKEN = os.environ.get("SOLARE_TOUCH_TOKEN", "gmn8h824")
PORT = int(os.environ.get("SOLARE_TOUCH_PORT", "6081"))
SW, SH = 1920, 1440

def find_display():
    try:
        out = subprocess.check_output(["pgrep", "-a", "Xvfb"], text=True)
        line = out.strip().splitlines()[0]
        disp = re.search(r"(:\d+)", line).group(1)
        m = re.search(r"-auth (\S+)", line)
        return disp, (m.group(1) if m else None)
    except Exception:
        return ":99", None

def tailscale_ip():
    try:
        return subprocess.check_output(["tailscale", "ip", "-4"], text=True, timeout=5).strip().splitlines()[0]
    except Exception:
        return "127.0.0.1"

# ---------- XTest input ----------
class XInput:
    def __init__(self):
        self.lock = threading.Lock()
        self.dpy = None
        self.X11 = ctypes.CDLL("libX11.so.6")
        self.Xtst = ctypes.CDLL("libXtst.so.6")
        self.X11.XOpenDisplay.restype = ctypes.c_void_p
        self.X11.XStringToKeysym.restype = ctypes.c_ulong
        self.X11.XKeysymToKeycode.restype = ctypes.c_ubyte
        self.connect()

    def connect(self):
        disp, auth = find_display()
        if auth:
            os.environ["XAUTHORITY"] = auth
        self.dpy = self.X11.XOpenDisplay(disp.encode())
        return bool(self.dpy)

    def flush(self):
        if self.dpy:
            self.X11.XFlush(ctypes.c_void_p(self.dpy))

    def ensure(self):
        if not self.dpy:
            self.connect()
        return bool(self.dpy)

    def move(self, x, y):
        x = max(0, min(SW - 1, int(x))); y = max(0, min(SH - 1, int(y)))
        self.Xtst.XTestFakeMotionEvent(ctypes.c_void_p(self.dpy), -1, x, y, 0)

    def button(self, btn, down):
        self.Xtst.XTestFakeButtonEvent(ctypes.c_void_p(self.dpy), int(btn), 1 if down else 0, 0)

    def key(self, keysym_name, down):
        ks = self.X11.XStringToKeysym(keysym_name.encode())
        if not ks:
            return
        kc = self.X11.XKeysymToKeycode(ctypes.c_void_p(self.dpy), ks)
        if kc:
            self.Xtst.XTestFakeKeyEvent(ctypes.c_void_p(self.dpy), kc, 1 if down else 0, 0)

    def type_text(self, text):
        shift_map = {c: c.lower() for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ"}
        sym = {" ": "space", "\n": "Return", "\t": "Tab", "-": "minus", "_": "underscore",
               "=": "equal", "+": "plus", ".": "period", ",": "comma", "/": "slash",
               ":": "colon", ";": "semicolon", "!": "exclam", "?": "question",
               "@": "at", "#": "numbersign", "$": "dollar", "%": "percent",
               "(": "parenleft", ")": "parenright", "'": "apostrophe", '"': "quotedbl"}
        for ch in text:
            need_shift = ch in shift_map or ch in '_+|{}:"<>?~!@#$%^&*()'
            name = shift_map.get(ch, sym.get(ch, ch))
            if need_shift:
                self.key("Shift_L", True)
            self.key(name, True); self.key(name, False)
            if need_shift:
                self.key("Shift_L", False)
            self.flush(); time.sleep(0.012)

    def handle(self, ev):
        with self.lock:
            if not self.ensure():
                return False
            t = ev.get("type")
            if t == "move":
                self.move(ev["x"], ev["y"])
            elif t == "down":
                self.move(ev["x"], ev["y"]); self.button(ev.get("button", 1), True)
            elif t == "up":
                self.move(ev["x"], ev["y"]); self.button(ev.get("button", 1), False)
            elif t == "click":
                self.move(ev["x"], ev["y"])
                b = ev.get("button", 1)
                self.button(b, True); self.flush(); time.sleep(0.05); self.button(b, False)
            elif t == "wheel":
                self.move(ev["x"], ev["y"])
                b = 4 if ev.get("delta", 1) > 0 else 5
                for _ in range(min(10, abs(int(ev.get("delta", 1))))):
                    self.button(b, True); self.button(b, False)
            elif t == "key":
                self.key(ev["key"], True); self.flush(); time.sleep(0.03); self.key(ev["key"], False)
            elif t == "text":
                self.type_text(ev.get("text", ""))
            self.flush()
            return True

XIN = XInput()

# ---------- HTTP ----------
class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a):
        pass

    def authed(self, q):
        return self.headers.get("X-Token") == TOKEN or q.get("token", [""])[0] == TOKEN

    def send_json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if u.path == "/health":
            return self.send_json(200, {"ok": True, "w": SW, "h": SH, "x": bool(XIN.dpy)})
        if not self.authed(q):
            return self.send_json(401, {"ok": False, "err": "token"})
        if u.path == "/stream":
            return self.stream(q)
        return self.send_json(404, {"ok": False})

    def do_POST(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if not self.authed(q):
            return self.send_json(401, {"ok": False, "err": "token"})
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n) if n else b"{}"
        try:
            ev = json.loads(raw)
        except Exception:
            return self.send_json(400, {"ok": False})
        events = ev if isinstance(ev, list) else [ev]
        ok = all(XIN.handle(e) for e in events)
        return self.send_json(200 if ok else 503, {"ok": ok})

    def stream(self, q):
        def gi(name, default, lo, hi):
            try:
                return max(lo, min(hi, int(float(q.get(name, [default])[0]))))
            except Exception:
                return default
        cx = gi("x", 0, 0, SW - 64); cy = gi("y", 0, 0, SH - 64)
        cw = gi("w", SW, 64, SW - cx); ch = gi("h", SH, 64, SH - cy)
        cw -= cw % 2; ch -= ch % 2
        outw = gi("out", 1280, 320, 1920)
        fps = gi("fps", 12, 2, 24)
        qual = gi("q", 9, 4, 20)
        disp, auth = find_display()
        env = dict(os.environ)
        if auth:
            env["XAUTHORITY"] = auth
        vf = f"crop={cw}:{ch}:{cx}:{cy},scale={outw}:-2:flags=bilinear"
        cmd = ["ffmpeg", "-loglevel", "error", "-fflags", "nobuffer",
               "-flags", "low_delay", "-f", "x11grab", "-draw_mouse", "1",
               "-video_size", f"{SW}x{SH}", "-framerate", str(fps), "-i", disp,
               "-vf", vf, "-q:v", str(qual), "-f", "mjpeg", "pipe:1"]
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env)
        # Latest-frame-only: reader thread keeps newest frame, stale frames
        # are dropped instead of queueing up behind a slow phone link.
        slot = {"frame": None, "seq": 0, "done": False}
        cond = threading.Condition()
        def reader():
            buf = b""
            try:
                while True:
                    chunk = proc.stdout.read(65536)
                    if not chunk:
                        break
                    buf += chunk
                    while True:
                        start = buf.find(b"\xff\xd8")
                        end = buf.find(b"\xff\xd9", start + 2) if start >= 0 else -1
                        if start < 0 or end < 0:
                            if len(buf) > 4_000_000:
                                buf = buf[-100000:]
                            break
                        frame = buf[start:end + 2]
                        buf = buf[end + 2:]
                        with cond:
                            slot["frame"] = frame
                            slot["seq"] += 1
                            cond.notify()
            except Exception:
                pass
            with cond:
                slot["done"] = True
                cond.notify()
        threading.Thread(target=reader, daemon=True).start()
        try:
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            sent_seq = 0
            while True:
                with cond:
                    while slot["seq"] == sent_seq and not slot["done"]:
                        cond.wait(timeout=5)
                    if slot["done"] and slot["seq"] == sent_seq:
                        break
                    frame = slot["frame"]
                    sent_seq = slot["seq"]
                head = (b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: "
                        + str(len(frame)).encode() + b"\r\n\r\n")
                self.wfile.write(head + frame + b"\r\n")
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            try:
                proc.kill()
            except Exception:
                pass

if __name__ == "__main__":
    ip = tailscale_ip()
    print(f"solare-touch listening {ip}:{PORT}", flush=True)
    ThreadingHTTPServer((ip, PORT), H).serve_forever()
