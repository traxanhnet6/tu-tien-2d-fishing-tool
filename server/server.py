#!/usr/bin/env python3
# Solare Touch server v2.1: MJPEG stream (crop/zoom) + touch input injection (XTest)
# + stats/snapshot/clipboard/files/schedule/restart/log/OCR/Hermes chat/touchscreen.
# Binds only to the Tailscale IP (override: SOLARE_TOUCH_BIND). Token on every
# request except basic /health (X-Token header or ?token=).
# Backward compatible with v1 clients: GET /stream?x&y&w&h&out&fps&q,
# POST /input events move/down/up/click/wheel/key/text (dict or list).
import csv, ctypes, io, json, os, re, secrets, select, shutil, socket, subprocess, threading, time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, quote

VERSION = "2.1.1"
TOKEN = os.environ.get("SOLARE_TOUCH_TOKEN", "gmn8h824")
PORT = int(os.environ.get("SOLARE_TOUCH_PORT", "6081"))
BIND = os.environ.get("SOLARE_TOUCH_BIND", "")  # empty = Tailscale IP
FILES_DIR = os.path.expanduser(os.environ.get("SOLARE_TOUCH_FILES_DIR", "~/solare-touch-files"))
SW, SH = 1920, 1440
STARTED = time.time()

MAX_JSON_BODY = 1_000_000          # /input, /clipboard, /schedule, /restart
MAX_FILE_BODY = 50 * 1024 * 1024   # /file upload
MAX_MACRO_EVENTS = 200
MAX_MACRO_DELAY_SEC = 60.0
MAX_SCHEDULES = 100
MAX_TYPE_TEXT = 5000               # chars typed per event (~60s at 12ms/char)
MAX_CLIPBOARD_TEXT = 100_000
RESTART_WHITELIST = ("solare-touch", "multiview", "x11vnc")
HERMES_BIN = os.environ.get("SOLARE_TOUCH_HERMES_BIN", "")
HERMES_STATE = os.path.expanduser(os.environ.get(
    "SOLARE_TOUCH_HERMES_STATE", "~/.solare-touch-hermes-chat.json"))
MAX_HERMES_MESSAGE = 2000
MAX_HERMES_HISTORY = 100

_DISPLAY_CACHE = {"at": 0.0, "value": None}
_DISPLAY_LOCK = threading.Lock()

def find_display():
    # Cached 2s: clipboard/macro paths call this often, pgrep each time is waste.
    with _DISPLAY_LOCK:
        if _DISPLAY_CACHE["value"] and time.time() - _DISPLAY_CACHE["at"] < 2:
            return _DISPLAY_CACHE["value"]
    try:
        out = subprocess.check_output(["pgrep", "-a", "Xvfb"], text=True, timeout=5)
        line = out.strip().splitlines()[0]
        disp = re.search(r"(:\d+)", line).group(1)
        m = re.search(r"-auth (\S+)", line)
        value = (disp, (m.group(1) if m else None))
    except Exception:
        value = (os.environ.get("DISPLAY", ":99"), None)
    with _DISPLAY_LOCK:
        _DISPLAY_CACHE.update(at=time.time(), value=value)
    return value

def display_env():
    disp, auth = find_display()
    env = dict(os.environ)
    env["DISPLAY"] = disp
    if auth:
        env["XAUTHORITY"] = auth
    return disp, env

def tailscale_ip():
    # Only for the startup log line. The server binds 0.0.0.0 (unless
    # SOLARE_TOUCH_BIND is set) and rejects non-Tailscale/non-local clients
    # per request, so a slow/failed `tailscale ip` at boot (CPU overload ->
    # 5s timeout) can never strand the server on 127.0.0.1 where the phone
    # cannot reach it. That fallback was the 2026-12-31 touch outage:
    # restart at 08:39 VN bound 127.0.0.1:6081, stream+touch+chat all dead.
    try:
        return subprocess.check_output(["tailscale", "ip", "-4"], text=True, timeout=5).strip().splitlines()[0]
    except Exception:
        return "?"

def client_allowed(addr):
    """True for loopback and Tailscale CGNAT 100.64.0.0/10 only."""
    try:
        parts = [int(p) for p in str(addr).split(".")]
    except Exception:
        return False
    if len(parts) != 4 or any(p < 0 or p > 255 for p in parts):
        return False
    if parts[0] == 127:
        return True
    return parts[0] == 100 and 64 <= parts[1] <= 127

# ---------- event log (ring, 200 lines) ----------
LOG_LOCK = threading.Lock()
LOG_ENTRIES = deque(maxlen=200)

def log_event(msg):
    now = time.time()
    line = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(now)) + " " + str(msg)
    with LOG_LOCK:
        LOG_ENTRIES.append({"ts": now, "time": line[:19], "msg": str(msg), "line": line})
    print(line, flush=True)

# ---------- stats ----------
STREAM_LOCK = threading.Lock()
STREAM = {"clients": 0, "last_fps": 0.0, "last_frame_at": 0.0, "frames": 0}
_CPU_CACHE = {"at": 0.0, "value": 0.0}
_CPU_LOCK = threading.Lock()

def _cpu_times():
    with open("/proc/stat") as f:
        parts = [int(v) for v in f.readline().split()[1:]]
    idle = parts[3] + (parts[4] if len(parts) > 4 else 0)  # idle + iowait
    return idle, sum(parts)

def cpu_percent():
    with _CPU_LOCK:
        now = time.time()
        if now - _CPU_CACHE["at"] < 1.0:
            return _CPU_CACHE["value"]
        try:
            idle1, total1 = _cpu_times()
            time.sleep(0.08)
            idle2, total2 = _cpu_times()
            dt = total2 - total1
            value = round(100.0 * (1.0 - (idle2 - idle1) / dt), 1) if dt > 0 else 0.0
        except Exception:
            try:
                value = round(min(100.0, os.getloadavg()[0] / (os.cpu_count() or 1) * 100.0), 1)
            except Exception:
                value = 0.0
        _CPU_CACHE.update(at=time.time(), value=value)
        return value

def mem_mb():
    total = avail = None
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                if line.startswith("MemTotal:"):
                    total = int(line.split()[1]) // 1024
                elif line.startswith("MemAvailable:"):
                    avail = int(line.split()[1]) // 1024
                if total is not None and avail is not None:
                    break
    except Exception:
        pass
    if total is None:
        return 0, 0
    used = total - avail if avail is not None else 0
    return used, total

def get_stats():
    mem_used, mem_total = mem_mb()
    try:
        load = [round(v, 2) for v in os.getloadavg()]
    except Exception:
        load = [0.0, 0.0, 0.0]
    try:
        with open("/proc/uptime") as f:
            uptime = int(float(f.read().split()[0]))
    except Exception:
        uptime = int(time.time() - STARTED)
    try:
        disk_free = shutil.disk_usage(os.path.expanduser("~")).free // (1024 * 1024)
    except Exception:
        disk_free = 0
    with STREAM_LOCK:
        clients = STREAM["clients"]
        fps = STREAM["last_fps"] if time.time() - STREAM["last_frame_at"] <= 3 else 0.0
        frames = STREAM["frames"]
    return {
        "ok": True, "version": VERSION, "w": SW, "h": SH, "x": bool(XIN.dpy),
        "cpu": cpu_percent(), "cpuPercent": cpu_percent(),
        "memUsedMB": mem_used, "memTotalMB": mem_total,
        "mem_used_mb": mem_used, "mem_total_mb": mem_total,
        "load": load, "load1": load[0], "load5": load[1], "load15": load[2],
        "uptime": uptime, "uptimeSec": uptime,
        "serverUptimeSec": int(time.time() - STARTED),
        "streamClients": clients, "clients": clients,
        "streamFps": round(fps, 1), "fps": round(fps, 1), "streamFrames": frames,
        "diskFreeMB": int(disk_free), "disk_free_mb": int(disk_free),
        "hermes": bool(hermes_binary()), "touchscreen": True,
    }

# ---------- XTest input ----------
_KEY_RE = re.compile(r"^[A-Za-z0-9_]{1,32}$")

def _num(ev, name):
    v = ev.get(name)
    if isinstance(v, bool) or v is None:
        raise ValueError(f"missing {name}")
    try:
        return float(v)
    except Exception:
        raise ValueError(f"bad {name}")

def _button(ev):
    b = ev.get("button", 1)
    if isinstance(b, bool):
        raise ValueError("bad button")
    try:
        b = int(b)
    except Exception:
        raise ValueError("bad button")
    if not 1 <= b <= 7:
        raise ValueError("bad button")
    return b

def _key_name(ev):
    k = ev.get("key")
    if not isinstance(k, str) or not _KEY_RE.match(k):
        raise ValueError("bad key")
    return k

class XInput:
    def __init__(self):
        self.lock = threading.RLock()
        self.dpy = None
        self.X11 = self.Xtst = None
        try:
            self.X11 = ctypes.CDLL("libX11.so.6")
            self.Xtst = ctypes.CDLL("libXtst.so.6")
            self.X11.XOpenDisplay.restype = ctypes.c_void_p
            self.X11.XStringToKeysym.restype = ctypes.c_ulong
            self.X11.XKeysymToKeycode.restype = ctypes.c_ubyte
            self.connect()
        except Exception:
            # No X libs: server still serves stats/files/etc; input -> 503.
            self.X11 = self.Xtst = None
            self.dpy = None

    def connect(self):
        if not self.X11:
            return False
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
        """Primitive input event. Raises ValueError on malformed event,
        returns False when X is unavailable, True when injected."""
        t = ev.get("type")
        # Validate first (400) before checking X availability (503).
        if t in ("move", "down", "up", "click", "wheel", "dblclick",
                 "touchdown", "touchmove", "touchup", "touchcancel", "touchtap", "swipe"):
            x, y = _num(ev, "x"), _num(ev, "y")
            btn = _button(ev) if t in ("down", "up", "click", "dblclick", "touchdown", "touchup", "touchcancel", "touchtap", "swipe") else 1
            if t == "swipe":
                x2, y2 = _num(ev, "x2"), _num(ev, "y2")
                duration = ev.get("durationMs", 220)
                if isinstance(duration, bool) or not isinstance(duration, (int, float)):
                    raise ValueError("bad durationMs")
                duration = max(40, min(2000, int(duration)))
            delta = ev.get("delta", 1)
            if t == "wheel" and (isinstance(delta, bool) or not isinstance(delta, (int, float))):
                try:
                    delta = float(delta)
                except Exception:
                    raise ValueError("bad delta")
        elif t in ("key", "keydown", "keyup"):
            key = _key_name(ev)
        elif t == "combo":
            keys = ev.get("keys")
            if (not isinstance(keys, list) or not 1 <= len(keys) <= 8
                    or any(not isinstance(k, str) or not _KEY_RE.match(k) for k in keys)):
                raise ValueError("bad keys")
        elif t == "text":
            text = ev.get("text", "")
            if not isinstance(text, str):
                raise ValueError("bad text")
            if len(text) > MAX_TYPE_TEXT:
                raise ValueError("text too long")
        else:
            raise ValueError("unknown type")
        with self.lock:
            if not self.ensure():
                return False
            if t in ("move", "touchmove"):
                self.move(x, y)
            elif t in ("down", "touchdown"):
                self.move(x, y); self.button(btn, True)
            elif t in ("up", "touchup", "touchcancel"):
                self.move(x, y); self.button(btn, False)
            elif t == "swipe":
                # Direct touchscreen swipe: press at finger start, glide through
                # intermediate points, release at finger end.
                self.move(x, y); self.button(btn, True); self.flush()
                steps = max(4, min(40, duration // 16))
                for i in range(1, steps + 1):
                    self.move(x + (x2 - x) * i / steps, y + (y2 - y) * i / steps)
                    self.flush(); time.sleep(duration / 1000 / steps)
                self.button(btn, False)
            elif t in ("click", "touchtap"):
                self.move(x, y)
                self.button(btn, True); self.flush(); time.sleep(0.05); self.button(btn, False)
            elif t == "dblclick":
                self.move(x, y)
                for i in range(2):
                    self.button(btn, True); self.flush(); time.sleep(0.05); self.button(btn, False)
                    if i == 0:
                        self.flush(); time.sleep(0.08)
            elif t == "wheel":
                self.move(x, y)
                b = 4 if delta > 0 else 5
                for _ in range(min(10, abs(int(delta)))):
                    self.button(b, True); self.button(b, False)
            elif t == "key":
                self.key(key, True); self.flush(); time.sleep(0.03); self.key(key, False)
            elif t == "keydown":
                self.key(key, True)
            elif t == "keyup":
                self.key(key, False)
            elif t == "combo":
                # Hold modifiers (all but last, in given order), tap last key,
                # release everything in reverse order.
                for k in keys[:-1]:
                    self.key(k, True)
                self.flush(); time.sleep(0.03)
                self.key(keys[-1], True); self.flush(); time.sleep(0.03); self.key(keys[-1], False)
                for k in reversed(keys[:-1]):
                    self.key(k, False)
            elif t == "text":
                self.type_text(text)
            self.flush()
            return True

XIN = XInput()

# ---------- clipboard ----------
_CLIP_LOCK = threading.Lock()
_CLIP_STORED = {"text": ""}

def _clipboard_get_x():
    cmds = [(["xclip", "-selection", "clipboard", "-o"], "xclip"),
            (["xsel", "--clipboard", "--output"], "xsel")]
    cmds = [(c, s) for c, s in cmds if shutil.which(c[0])]
    if not cmds:
        return None, None
    _, env = display_env()
    for cmd, source in cmds:
        try:
            r = subprocess.run(cmd, capture_output=True, timeout=3, env=env)
            if r.returncode == 0:
                return r.stdout.decode("utf-8", "replace"), source
        except Exception:
            pass
    return None, None

def get_clipboard():
    text, source = _clipboard_get_x()
    if text is not None:
        return text, source
    with _CLIP_LOCK:
        return _CLIP_STORED["text"], "stored"

def set_clipboard(text, type_it=False, quiet=False):
    """Store text, push to X clipboard if xclip/xsel present, optionally type it.
    Returns info dict; ok reflects storing, typed/clipboardSet report the rest."""
    if not isinstance(text, str):
        raise ValueError("bad text")
    if len(text) > MAX_CLIPBOARD_TEXT:
        raise ValueError("text too long")
    with _CLIP_LOCK:
        _CLIP_STORED["text"] = text
    cmds = [c for c in (["xclip", "-selection", "clipboard", "-i"],
                        ["xsel", "--clipboard", "--input"]) if shutil.which(c[0])]
    x_set = False
    if cmds:
        _, env = display_env()
    for cmd in cmds:
        try:
            r = subprocess.run(cmd, input=text.encode(), capture_output=True, timeout=3, env=env)
            if r.returncode == 0:
                x_set = True
                break
        except Exception:
            pass
    typed = False
    err = None
    if type_it:
        if len(text) > MAX_TYPE_TEXT:
            err = "text too long to type"
        else:
            typed = XIN.handle({"type": "text", "text": text})
            if not typed:
                err = "x-unavailable"
    if not quiet:
        log_event(f"clipboard set len={len(text)} x={'yes' if x_set else 'no'} typed={typed}")
    info = {"ok": True, "stored": True, "clipboardSet": x_set, "typed": typed}
    if err:
        info["err"] = err
    return info

# ---------- restart ----------
def _systemctl_restart(service):
    r = subprocess.run(["systemctl", "restart", service],
                       capture_output=True, text=True, timeout=30)
    return r.returncode, (r.stderr or r.stdout or "").strip()

def restart_service(service):
    """Returns result dict {ok, code, ...}. solare-touch answers first and
    restarts itself 1s later from a thread (restarting kills this process)."""
    if service not in RESTART_WHITELIST:
        return {"ok": False, "code": 400, "err": "service not allowed",
                "allowed": list(RESTART_WHITELIST)}
    if service == "solare-touch":
        def later():
            time.sleep(1)
            try:
                rc, out = _systemctl_restart(service)
                log_event(f"restart solare-touch rc={rc} {out[:200]}")
            except Exception as e:
                log_event(f"restart solare-touch error {e}")
        threading.Thread(target=later, daemon=True).start()
        log_event("restart solare-touch scheduled in 1s")
        return {"ok": True, "code": 200, "service": service, "restarting": True, "delaySec": 1}
    try:
        rc, out = _systemctl_restart(service)
    except Exception as e:
        log_event(f"restart {service} error {e}")
        return {"ok": False, "code": 500, "service": service, "err": str(e)}
    log_event(f"restart {service} rc={rc}" + (f" {out[:200]}" if out else ""))
    if rc == 0:
        return {"ok": True, "code": 200, "service": service}
    return {"ok": False, "code": 500, "service": service, "err": out or f"systemctl rc={rc}"}

# ---------- schedule ----------
_SCHED_LOCK = threading.Lock()
_SCHEDULES = {}

def create_schedule(delay_sec, event):
    if isinstance(delay_sec, bool) or not isinstance(delay_sec, (int, float)):
        try:
            delay_sec = float(delay_sec)
        except Exception:
            raise ValueError("bad delaySec")
    if not 0 <= delay_sec <= 86400:
        raise ValueError("delaySec out of range 0..86400")
    if not isinstance(event, dict) or "type" not in event:
        raise ValueError("bad event")
    if event.get("type") == "restart" and event.get("service") not in RESTART_WHITELIST:
        raise ValueError("service not allowed")
    sid = secrets.token_hex(6)
    run_at = time.time() + delay_sec
    timer = threading.Timer(delay_sec, _fire_schedule, args=(sid,))
    timer.daemon = True
    with _SCHED_LOCK:
        if len(_SCHEDULES) >= MAX_SCHEDULES:
            raise ValueError("too many schedules")
        _SCHEDULES[sid] = {"id": sid, "delaySec": delay_sec, "runAt": run_at,
                           "event": event, "timer": timer}
    timer.start()
    log_event(f"schedule {sid} in {delay_sec}s type={event.get('type')}")
    return {"id": sid, "delaySec": delay_sec, "runAt": run_at}

def _fire_schedule(sid):
    with _SCHED_LOCK:
        item = _SCHEDULES.pop(sid, None)
    if not item:
        return
    log_event(f"schedule {sid} fire type={item['event'].get('type')}")
    try:
        res = dispatch_event(item["event"])
        if not res.get("ok"):
            log_event(f"schedule {sid} failed {res.get('err')}")
    except Exception as e:
        log_event(f"schedule {sid} error {e}")

def list_schedules():
    now = time.time()
    with _SCHED_LOCK:
        items = list(_SCHEDULES.values())
    return [{"id": s["id"], "delaySec": s["delaySec"], "runAt": s["runAt"],
             "remainingSec": round(max(0.0, s["runAt"] - now), 3),
             "event": s["event"]} for s in sorted(items, key=lambda s: s["runAt"])]

def cancel_schedule(sid):
    with _SCHED_LOCK:
        item = _SCHEDULES.pop(sid, None)
    if not item:
        return False
    item["timer"].cancel()
    log_event(f"schedule {sid} cancelled")
    return True

# ---------- event dispatch (input / macro / clipboard / restart / schedule) ----------
def dispatch_event(ev, _depth=0):
    """Returns result dict {ok, code, err?, ...info}."""
    if not isinstance(ev, dict):
        return {"ok": False, "code": 400, "err": "bad event"}
    if not ev:
        return {"ok": True, "code": 200}  # v1 no-op
    t = ev.get("type")
    try:
        # {"type":"clipboard","text":..,"type":true} collapses in JSON to
        # type=true; treat a bool type with text as clipboard+type flag.
        if isinstance(t, bool) and "text" in ev:
            info = set_clipboard(ev.get("text", ""), type_it=t, quiet=_depth > 0)
            return {"code": 200, **info}
        if t == "clipboard":
            type_it = any(ev.get(k) for k in ("typeText", "typing", "paste", "doType", "type_text"))
            info = set_clipboard(ev.get("text", ""), type_it=bool(type_it), quiet=_depth > 0)
            return {"code": 200, **info}
        if t == "restart":
            return restart_service(ev.get("service"))
        if t == "schedule":
            info = create_schedule(ev.get("delaySec"), ev.get("event"))
            return {"ok": True, "code": 200, **info}
        if t == "macro":
            if _depth > 0:
                return {"ok": False, "code": 400, "err": "nested macro not allowed"}
            events = ev.get("events")
            if not isinstance(events, list):
                return {"ok": False, "code": 400, "err": "bad events"}
            truncated = len(events) > MAX_MACRO_EVENTS
            events = events[:MAX_MACRO_EVENTS]
            log_event(f"macro start events={len(events)} truncated={truncated}")
            budget = MAX_MACRO_DELAY_SEC
            executed = 0
            for item in events:
                if not isinstance(item, dict) or not isinstance(item.get("event"), dict):
                    return {"ok": False, "code": 400, "err": "bad macro item",
                            "executed": executed, "truncated": truncated}
                delay_ms = item.get("delayMs", 0)
                try:
                    delay = max(0.0, float(delay_ms) / 1000.0)
                except Exception:
                    return {"ok": False, "code": 400, "err": "bad delayMs",
                            "executed": executed, "truncated": truncated}
                if delay > budget:
                    truncated = True
                    break
                if delay:
                    time.sleep(delay)
                    budget -= delay
                res = dispatch_event(item["event"], _depth=_depth + 1)
                executed += 1
                if not res.get("ok"):
                    log_event(f"macro failed at {executed}/{len(events)} {res.get('err')}")
                    return {**res, "executed": executed, "truncated": truncated}
            log_event(f"macro done executed={executed} truncated={truncated}")
            return {"ok": True, "code": 200, "executed": executed, "truncated": truncated}
        if t not in ("move", "down", "up", "click", "wheel", "dblclick",
                     "touchdown", "touchmove", "touchup", "touchcancel", "touchtap", "swipe",
                     "key", "keydown", "keyup", "combo", "text"):
            return {"ok": False, "code": 400, "err": "unknown type"}
        ok = XIN.handle(ev)
        if ok:
            return {"ok": True, "code": 200}
        return {"ok": False, "code": 503, "err": "x-unavailable"}
    except ValueError as e:
        return {"ok": False, "code": 400, "err": str(e)}

# ---------- capture / snapshot / OCR ----------
def parse_region(q, default_out=1280, q_lo=4):
    def gi(name, default, lo, hi):
        try:
            return max(lo, min(hi, int(float(q.get(name, [default])[0]))))
        except Exception:
            return default
    cx = gi("x", 0, 0, SW - 64); cy = gi("y", 0, 0, SH - 64)
    cw = gi("w", SW, 64, SW - cx); ch = gi("h", SH, 64, SH - cy)
    cw -= cw % 2; ch -= ch % 2
    outw = gi("out", default_out, 64, 1920)
    fps = gi("fps", 12, 2, 24)
    qual = gi("q", 9, q_lo, 20)
    return cx, cy, cw, ch, outw, fps, qual

def capture_frame(cx, cy, cw, ch, outw, qual=9, fmt="jpeg"):
    """One frame via ffmpeg x11grab. Raises RuntimeError on failure."""
    disp, env = display_env()
    vf = f"crop={cw}:{ch}:{cx}:{cy},scale={outw}:-2:flags=bilinear"
    cmd = ["ffmpeg", "-loglevel", "error", "-f", "x11grab", "-draw_mouse", "1",
           "-video_size", f"{SW}x{SH}", "-framerate", "5", "-i", disp,
           "-frames:v", "1", "-vf", vf]
    if fmt == "png":
        cmd += ["-c:v", "png", "-f", "image2pipe", "pipe:1"]
    else:
        cmd += ["-q:v", str(qual), "-f", "mjpeg", "pipe:1"]
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=10, env=env)
    except Exception as e:
        raise RuntimeError(f"ffmpeg: {e}")
    data = r.stdout
    magic = b"\x89PNG" if fmt == "png" else b"\xff\xd8"
    if r.returncode != 0 or not data.startswith(magic):
        raise RuntimeError("capture failed: " + (" ".join(r.stderr.decode("utf-8", "replace").split())[:200] or "no frame"))
    return data

_TESS_LANGS = {"value": None}

def _tesseract_lang():
    if _TESS_LANGS["value"] is None:
        langs = []
        try:
            r = subprocess.run(["tesseract", "--list-langs"], capture_output=True, text=True, timeout=5)
            langs = [l.strip() for l in (r.stdout + r.stderr).splitlines()[1:] if l.strip()]
        except Exception:
            pass
        if "vie" in langs and "eng" in langs:
            _TESS_LANGS["value"] = "vie+eng"
        elif "vie" in langs:
            _TESS_LANGS["value"] = "vie"
        elif "eng" in langs:
            _TESS_LANGS["value"] = "eng"
        else:
            _TESS_LANGS["value"] = ""
    return _TESS_LANGS["value"]

def parse_tsv(tsv_text, cx, cy, scale=1.0):
    """Tesseract TSV -> (text, words with screen coordinates)."""
    words, lines = [], {}
    reader = csv.DictReader(io.StringIO(tsv_text), delimiter="\t", quoting=csv.QUOTE_NONE)
    for row in reader:
        try:
            if row.get("level") != "5":
                continue
            text = (row.get("text") or "").strip()
            if not text:
                continue
            x = cx + int(round(float(row["left"]) * scale))
            y = cy + int(round(float(row["top"]) * scale))
            w = int(round(float(row["width"]) * scale))
            h = int(round(float(row["height"]) * scale))
            conf = float(row.get("conf") or -1)
        except Exception:
            continue
        words.append({"text": text, "x": x, "y": y, "w": w, "h": h, "conf": round(conf, 1)})
        key = (row.get("block_num"), row.get("par_num"), row.get("line_num"))
        lines.setdefault(key, []).append(text)
    text = "\n".join(" ".join(v) for v in lines.values())
    return text, words

def ocr_region(cx, cy, cw, ch):
    """Returns (code, obj). Native-resolution capture so word coords map 1:1."""
    if not shutil.which("tesseract"):
        return 501, {"ok": False, "err": "no-tesseract"}
    # Downscale wide regions: Solare CPU is saturated by 6 game frames, OCR at
    # native 1920px times out. Word coords are scaled back to screen space.
    outw = min(cw, 800)
    scale = cw / outw
    try:
        png = capture_frame(cx, cy, cw, ch, outw, fmt="png")
    except RuntimeError as e:
        log_event(f"ocr capture error {e}")
        return 503, {"ok": False, "err": str(e)}
    lang = _tesseract_lang()
    base = ["tesseract", "stdin", "stdout", "--psm", "6"]
    attempts = [base + (["-l", lang] if lang else []) + ["tsv"]]
    if lang:
        attempts.append(base + ["tsv"])
    last_err = ""
    env = dict(os.environ, OMP_THREAD_LIMIT="1")
    for cmd in attempts:
        try:
            r = subprocess.run(cmd, input=png, capture_output=True, timeout=90, env=env)
        except Exception as e:
            return 500, {"ok": False, "err": f"tesseract: {e}"}
        if r.returncode == 0:
            text, words = parse_tsv(r.stdout.decode("utf-8", "replace"), cx, cy, scale)
            return 200, {"ok": True, "text": text, "words": words,
                         "region": {"x": cx, "y": cy, "w": cw, "h": ch}}
        last_err = " ".join(r.stderr.decode("utf-8", "replace").split())[:200]
    log_event(f"ocr tesseract error {last_err}")
    return 500, {"ok": False, "err": "tesseract failed: " + last_err}

# ---------- files ----------
def safe_filename(name):
    if not name or not isinstance(name, str):
        return None
    if name in (".", "..") or "/" in name or "\\" in name or "\x00" in name:
        return None
    if os.path.basename(name) != name or len(name.encode()) > 255:
        return None
    return name

def list_files():
    out = []
    try:
        names = os.listdir(FILES_DIR)
    except Exception:
        return out
    for name in sorted(names):
        path = os.path.join(FILES_DIR, name)
        try:
            st = os.stat(path)
        except Exception:
            continue
        if os.path.isfile(path):
            out.append({"name": name, "size": st.st_size, "mtime": int(st.st_mtime)})
    return out


# ---------- Hermes chat (directly on this machine, shown inside the app) ----------
_HERMES_LOCK = threading.Lock()
_HERMES_GAME_LOCK = threading.Lock()
_HERMES_FAST_SEM = threading.BoundedSemaphore(2)
_HERMES_JOBS = {}
_HERMES_HISTORY = None
_HERMES_GAME_RE = re.compile(
    r"tổ đội|farm|rùa|boss|hồi sinh|multiview|solare|tutien|tu tiên|"
    r"acc|khung|nhân vật|thảo dược|huyết xích|yên lãng|côn bằng|"
    r"linh sủng|dược công|kiểm tra game|xem đội|xem tổ|đang làm gì|"
    r"trạng thái|tiến độ|vào miếu|điều khiển|cho .* farm|bắt .* thú|"
    r"tool|game|máy chủ|server|cpu|ram|đĩa",
    re.IGNORECASE)

def hermes_binary():
    candidates = [HERMES_BIN, shutil.which("hermes") or "",
                  os.path.expanduser("~/.local/bin/hermes"),
                  "/root/.local/bin/hermes", "/usr/local/bin/hermes"]
    for candidate in candidates:
        if candidate and os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return None

def _hermes_load_history_locked():
    global _HERMES_HISTORY
    if _HERMES_HISTORY is not None:
        return _HERMES_HISTORY
    try:
        with open(HERMES_STATE, encoding="utf-8") as f:
            data = json.load(f)
        msgs = data.get("messages", []) if isinstance(data, dict) else []
        _HERMES_HISTORY = [m for m in msgs if isinstance(m, dict)
                           and m.get("role") in ("user", "assistant")
                           and isinstance(m.get("text"), str)][-MAX_HERMES_HISTORY:]
    except Exception:
        _HERMES_HISTORY = []
    return _HERMES_HISTORY

def _hermes_save_history_locked():
    try:
        parent = os.path.dirname(HERMES_STATE)
        if parent:
            os.makedirs(parent, exist_ok=True)
        tmp = HERMES_STATE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump({"messages": _HERMES_HISTORY[-MAX_HERMES_HISTORY:]},
                      f, ensure_ascii=False)
        os.replace(tmp, HERMES_STATE)
        try:
            os.chmod(HERMES_STATE, 0o600)
        except Exception:
            pass
    except Exception as e:
        log_event(f"hermes history save error {e}")

def hermes_history(limit=50):
    with _HERMES_LOCK:
        msgs = list(_hermes_load_history_locked())
    return msgs[-max(1, min(MAX_HERMES_HISTORY, limit)):]

def hermes_clear_history():
    global _HERMES_HISTORY
    with _HERMES_LOCK:
        _HERMES_HISTORY = []
        _hermes_save_history_locked()

def _hermes_append(role, text, lane):
    msg = {"id": secrets.token_hex(8), "role": role, "text": text,
           "lane": lane, "ts": int(time.time())}
    with _HERMES_LOCK:
        hist = _hermes_load_history_locked()
        hist.append(msg)
        del hist[:-MAX_HERMES_HISTORY]
        _hermes_save_history_locked()
    return msg

def sanitize_hermes_reply(reply):
    reply = re.sub(r"```.*?```", "", reply or "", flags=re.S)
    keep = []
    for line in reply.splitlines():
        stripped = line.strip()
        if (stripped.startswith(("|", "@@", "session_id:", "diff --git", "+++", "---"))
                or re.match(r"^[+-]\s*(import|from|def|class|return|print|try|except|if|for|while)\b", stripped)
                or re.match(r"^\S+\.(py|js|sh|md|json|log)(:\d+)?$", stripped)):
            continue
        keep.append(line.rstrip())
    out = re.sub(r"\n{3,}", "\n\n", "\n".join(keep)).strip()
    if len(out) > 4000:
        out = out[:4000].rsplit(" ", 1)[0] + "…"
    return out

def _hermes_prompt(message, lane, history):
    recent = []
    for msg in history[-8:]:
        who = "Anh Bui" if msg.get("role") == "user" else "Hermes"
        recent.append(f"{who}: {msg.get('text', '')[:700]}")
    context = "\n".join(recent)
    if lane == "game":
        rules = (
            "Bạn là Hermes chạy trực tiếp trên máy Solare, trả lời anh Bui ngay trong app Solare Touch "
            "về game Tu Tiên Pixel/máy Solare. LUẬT CỨNG: tiếng Việt, tối đa 900 ký tự, chỉ kết luận "
            "+ số liệu thật; TUYỆT ĐỐI không gửi code, diff, script, log thô, nội dung file; không tạo/viết "
            "file mới; kiểm trạng thái chỉ chạy MỘT lệnh probe gọn, tối đa 3 lần gọi tool, xong kết luận ngay. "
            "Đường có sẵn: log tool ~/multiview.log (tail/grep theo khung), CDP MultiView "
            "http://127.0.0.1:9223/json/list (6 trang game + toolbar). Chưa kiểm được thì nói rõ chưa kiểm được, "
            "không hỏi ngược anh. Nếu anh ra lệnh điều khiển game rõ ràng thì thực hiện theo skill/luật đã học, "
            "xong báo kết quả thật; không tự ý đổi việc đang farm nếu lệnh chưa rõ.")
    else:
        rules = (
            "Bạn là Hermes chạy trực tiếp trên máy Solare, trả lời anh Bui ngay trong app Solare Touch. "
            "Trả lời tiếng Việt ngắn gọn, rõ ý, tối đa 700 ký tự, không code. "
            "Chỉ dùng tool khi thật cần để trả lời đúng.")
    parts = [rules]
    if context:
        parts.append("Ngữ cảnh gần nhất trong app:\n" + context)
    parts.append("Tin nhắn mới của anh Bui: " + message)
    return "\n\n".join(parts)

def _run_hermes_job(job_id, message, lane, history):
    started = time.time()
    with _HERMES_LOCK:
        job = _HERMES_JOBS.get(job_id)
        if job is not None:
            job.update(status="running", startedAt=int(started))
    binary = hermes_binary()
    if not binary:
        reply = "Máy này chưa tìm thấy Hermes để trả lời trong app."
        status = "error"
    else:
        if lane == "game":
            cmd = [binary, "chat", "--query-file", "-", "--oneshot", "-Q",
                   "--reasoning", "minimal", "--max-turns", "3", "--run-budget", "60"]
            timeout = 80
        else:
            cmd = [binary, "chat", "--query-file", "-", "--oneshot", "-Q",
                   "--reasoning", "none", "--max-turns", "1", "--run-budget", "25",
                   "--ignore-rules"]
            timeout = 65
        env = dict(os.environ)
        env["PATH"] = os.path.expanduser("~/.local/bin") + ":/root/.local/bin:" + env.get("PATH", "")
        prompt = _hermes_prompt(message, lane, history)
        try:
            if lane == "game":
                with _HERMES_GAME_LOCK:
                    proc = subprocess.run(cmd, input=prompt.encode(), capture_output=True,
                                          timeout=timeout, env=env)
            else:
                with _HERMES_FAST_SEM:
                    proc = subprocess.run(cmd, input=prompt.encode(), capture_output=True,
                                          timeout=timeout, env=env)
            reply = sanitize_hermes_reply(proc.stdout.decode("utf-8", "replace"))
            if not reply:
                err = " ".join(proc.stderr.decode("utf-8", "replace").split())[:240]
                reply = ("Hermes chưa trả lời được" + (f": {err}" if err else ", anh nhắn lại giúp em."))
                status = "error"
            else:
                status = "done"
        except subprocess.TimeoutExpired:
            reply = "Hermes kiểm lâu quá nên em dừng lượt này, anh nhắn lại giúp em nhé."
            status = "error"
        except Exception as e:
            reply = f"Hermes chưa trả lời được: {e}"
            status = "error"
    elapsed = round(time.time() - started, 1)
    assistant = _hermes_append("assistant", reply, lane)
    with _HERMES_LOCK:
        job = _HERMES_JOBS.get(job_id)
        if job is not None:
            job.update(status=status, reply=reply, message=assistant,
                       elapsedSec=elapsed, finishedAt=int(time.time()))
        # Keep only recent jobs; history itself is persisted separately.
        if len(_HERMES_JOBS) > 50:
            old = sorted(_HERMES_JOBS.items(), key=lambda kv: kv[1].get("createdAt", 0))
            for old_id, _ in old[:-50]:
                _HERMES_JOBS.pop(old_id, None)
    log_event(f"hermes chat lane={lane} status={status} sec={elapsed} len={len(reply)}")

def start_hermes_chat(message, requested_lane=""):
    message = str(message or "").strip()
    if not message:
        raise ValueError("empty message")
    if len(message) > MAX_HERMES_MESSAGE:
        raise ValueError(f"message too long (max {MAX_HERMES_MESSAGE})")
    if requested_lane in ("fast", "game"):
        lane = requested_lane
    elif re.match(r"^(chào|chao|hi|hello|alo|ê|em ơi|hermes ơi)\b", message, re.IGNORECASE) and len(message) < 160:
        lane = "fast"
    else:
        lane = "game" if _HERMES_GAME_RE.search(message) else "fast"
    history = hermes_history(20)
    user_msg = _hermes_append("user", message, lane)
    job_id = secrets.token_hex(10)
    job = {"id": job_id, "status": "queued", "lane": lane,
           "userMessage": user_msg, "createdAt": int(time.time())}
    with _HERMES_LOCK:
        _HERMES_JOBS[job_id] = job
    threading.Thread(target=_run_hermes_job,
                     args=(job_id, message, lane, history), daemon=True).start()
    return dict(job)

def hermes_job(job_id):
    with _HERMES_LOCK:
        job = _HERMES_JOBS.get(str(job_id or ""))
        return dict(job) if job else None

# ---------- HTTP ----------
class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a):
        pass

    def authed(self, q):
        given = self.headers.get("X-Token") or q.get("token", [""])[0]
        return secrets.compare_digest(given or "", TOKEN)

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        try:
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def read_body(self, limit):
        """Returns bytes, or None after sending 400/413."""
        if (self.headers.get("Transfer-Encoding") or "").lower() == "chunked":
            chunks, total = [], 0
            while True:
                size_line = self.rfile.readline(64).strip()
                try:
                    size = int(size_line.split(b";")[0], 16)
                except Exception:
                    self.close_connection = True
                    self.send_json(400, {"ok": False, "err": "bad chunk"})
                    return None
                if size == 0:
                    while True:  # trailers until blank line
                        line = self.rfile.readline(4096)
                        if line in (b"\r\n", b"\n", b""):
                            break
                    break
                total += size
                if total > limit:
                    self.close_connection = True
                    self.send_json(413, {"ok": False, "err": "body too large", "limit": limit})
                    return None
                data = self.rfile.read(size)
                self.rfile.read(2)  # CRLF
                if len(data) < size:
                    self.close_connection = True
                    self.send_json(400, {"ok": False, "err": "short body"})
                    return None
                chunks.append(data)
            return b"".join(chunks)
        raw_len = self.headers.get("Content-Length")
        if raw_len is None:
            return b""
        try:
            n = int(raw_len)
        except Exception:
            self.send_json(400, {"ok": False, "err": "bad content-length"})
            return None
        if n < 0:
            self.send_json(400, {"ok": False, "err": "bad content-length"})
            return None
        if n > limit:
            self.close_connection = True
            self.send_json(413, {"ok": False, "err": "body too large", "limit": limit})
            return None
        data = self.rfile.read(n) if n else b""
        if len(data) < n:
            self.close_connection = True
            self.send_json(400, {"ok": False, "err": "short body"})
            return None
        return data

    def read_json(self, limit=MAX_JSON_BODY):
        raw = self.read_body(limit)
        if raw is None:
            return None
        if not raw:
            return {}
        try:
            return json.loads(raw)
        except Exception:
            self.send_json(400, {"ok": False, "err": "bad json"})
            return None

    # ----- GET -----
    def do_GET(self):
        if not client_allowed(self.client_address[0]):
            return self.send_json(403, {"ok": False, "err": "tailscale-only"})
        try:
            self._get()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            log_event(f"GET {self.path} error {e}")
            self.send_json(500, {"ok": False, "err": str(e)})

    def _get(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if u.path == "/health":
            if self.authed(q):
                return self.send_json(200, get_stats())
            return self.send_json(200, {"ok": True, "version": VERSION,
                                        "w": SW, "h": SH, "x": bool(XIN.dpy),
                                        "hermes": bool(hermes_binary()), "touchscreen": True})
        if not self.authed(q):
            return self.send_json(401, {"ok": False, "err": "token"})
        if u.path == "/stats":
            return self.send_json(200, get_stats())
        if u.path == "/stream":
            return self.stream(q)
        if u.path == "/snapshot":
            # Same region/scale defaults as /stream (out=1280, q=9);
            # clients pass out= explicitly for native resolution.
            cx, cy, cw, ch, outw, _fps, qual = parse_region(q, q_lo=2)
            try:
                data = capture_frame(cx, cy, cw, ch, outw, qual)
            except RuntimeError as e:
                log_event(f"snapshot error {e}")
                return self.send_json(503, {"ok": False, "err": str(e)})
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return
        if u.path == "/clipboard":
            text, source = get_clipboard()
            return self.send_json(200, {"ok": True, "text": text, "source": source})
        if u.path == "/files":
            return self.send_json(200, {"ok": True, "files": list_files()})
        if u.path == "/file":
            name = safe_filename(q.get("name", [""])[0])
            if not name:
                return self.send_json(400, {"ok": False, "err": "bad name"})
            path = os.path.join(FILES_DIR, name)
            if not os.path.isfile(path):
                return self.send_json(404, {"ok": False, "err": "not found"})
            size = os.path.getsize(path)
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(size))
            self.send_header("Content-Disposition",
                             "attachment; filename*=UTF-8''" + quote(name))
            self.end_headers()
            with open(path, "rb") as f:
                shutil.copyfileobj(f, self.wfile, 65536)
            log_event(f"file download {name} size={size}")
            return
        if u.path == "/schedules":
            return self.send_json(200, {"ok": True, "schedules": list_schedules()})
        if u.path == "/log":
            try:
                limit = max(1, min(200, int(q.get("limit", ["200"])[0])))
            except Exception:
                limit = 200
            with LOG_LOCK:
                entries = list(LOG_ENTRIES)[-limit:]
            return self.send_json(200, {"ok": True,
                                        "lines": [e["line"] for e in entries],
                                        "entries": entries})
        if u.path == "/ocr":
            cx, cy, cw, ch, _o, _f, _q = parse_region(q)
            code, obj = ocr_region(cx, cy, cw, ch)
            return self.send_json(code, obj)
        if u.path == "/hermes/history":
            try:
                limit = max(1, min(100, int(q.get("limit", ["50"])[0])))
            except Exception:
                limit = 50
            return self.send_json(200, {"ok": True, "available": bool(hermes_binary()),
                                        "messages": hermes_history(limit)})
        if u.path == "/hermes/status":
            job = hermes_job(q.get("id", [""])[0])
            if not job:
                return self.send_json(404, {"ok": False, "err": "job not found"})
            return self.send_json(200, {"ok": True, **job})
        if u.path == "/audio":
            return self.send_json(501, {"ok": False, "err": "Xvfb không có âm thanh"})
        return self.send_json(404, {"ok": False, "err": "not found"})

    # ----- POST -----
    def do_POST(self):
        if not client_allowed(self.client_address[0]):
            return self.send_json(403, {"ok": False, "err": "tailscale-only"})
        try:
            self._post()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            log_event(f"POST {self.path} error {e}")
            self.send_json(500, {"ok": False, "err": str(e)})

    def _post(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if not self.authed(q):
            return self.send_json(401, {"ok": False, "err": "token"})
        if u.path == "/file":
            name = safe_filename(q.get("name", [""])[0])
            if not name:
                return self.send_json(400, {"ok": False, "err": "bad name"})
            data = self.read_body(MAX_FILE_BODY)
            if data is None:
                return
            os.makedirs(FILES_DIR, exist_ok=True)
            tmp = os.path.join(FILES_DIR, f".upload-{secrets.token_hex(6)}")
            with open(tmp, "wb") as f:
                f.write(data)
            os.replace(tmp, os.path.join(FILES_DIR, name))
            log_event(f"file upload {name} size={len(data)}")
            return self.send_json(200, {"ok": True, "name": name, "size": len(data)})
        if u.path == "/clipboard":
            body = self.read_json()
            if body is None:
                return
            if not isinstance(body, dict):
                return self.send_json(400, {"ok": False, "err": "bad body"})
            try:
                info = set_clipboard(body.get("text", ""), type_it=bool(body.get("type")))
            except ValueError as e:
                return self.send_json(400, {"ok": False, "err": str(e)})
            return self.send_json(200, info)
        if u.path == "/schedule":
            body = self.read_json()
            if body is None:
                return
            if not isinstance(body, dict):
                return self.send_json(400, {"ok": False, "err": "bad body"})
            try:
                info = create_schedule(body.get("delaySec"), body.get("event"))
            except ValueError as e:
                return self.send_json(400, {"ok": False, "err": str(e)})
            return self.send_json(200, {"ok": True, **info})
        if u.path == "/schedule/cancel":
            body = self.read_json()
            if body is None:
                return
            sid = body.get("id") if isinstance(body, dict) else None
            if not sid or not cancel_schedule(sid):
                return self.send_json(404, {"ok": False, "err": "not found"})
            return self.send_json(200, {"ok": True, "id": sid})
        if u.path == "/hermes/chat":
            body = self.read_json()
            if body is None:
                return
            if not isinstance(body, dict):
                return self.send_json(400, {"ok": False, "err": "bad body"})
            try:
                job = start_hermes_chat(body.get("message", ""), body.get("lane", ""))
            except ValueError as e:
                return self.send_json(400, {"ok": False, "err": str(e)})
            return self.send_json(202, {"ok": True, **job})
        if u.path == "/hermes/clear":
            body = self.read_json()
            if body is None:
                return
            hermes_clear_history()
            return self.send_json(200, {"ok": True, "messages": []})
        if u.path == "/restart":
            body = self.read_json()
            if body is None:
                return
            service = body.get("service") if isinstance(body, dict) else None
            res = restart_service(service)
            code = res.pop("code", 200)
            return self.send_json(code, res)
        # /input (and any other path, as v1 treated every POST as input)
        body = self.read_json()
        if body is None:
            return
        events = body if isinstance(body, list) else [body]
        if len(events) > 1000:
            return self.send_json(413, {"ok": False, "err": "too many events"})
        result = {"ok": True, "code": 200}
        for ev in events:
            result = dispatch_event(ev)
            # Log touch/click (not moves) so a dead-touch report is
            # diagnosable from /log: no line = app never reached server.
            if isinstance(ev, dict) and ev.get("type") in (
                    "touchdown", "touchup", "touchcancel", "touchtap",
                    "down", "up", "click", "dblclick"):
                log_event(f"input {ev.get('type')} x={ev.get('x')} y={ev.get('y')} "
                          f"btn={ev.get('button', 1)} from={self.client_address[0]} "
                          f"ok={result.get('ok')}")
            if not result.get("ok"):
                break
        code = result.pop("code", 200 if result.get("ok") else 503)
        return self.send_json(code, result)

    def _client_gone(self):
        try:
            readable, _, _ = select.select([self.connection], [], [], 0)
            if not readable:
                return False
            return self.connection.recv(1, socket.MSG_PEEK) == b""
        except Exception:
            return True

    # ----- MJPEG stream (latest-frame-only, as v1) -----
    def stream(self, q):
        cx, cy, cw, ch, outw, fps, qual = parse_region(q)
        outw = max(320, outw)  # v1 clamp
        disp, env = display_env()
        vf = f"crop={cw}:{ch}:{cx}:{cy},scale={outw}:-2:flags=bilinear"
        cmd = ["ffmpeg", "-loglevel", "error", "-fflags", "nobuffer",
               "-flags", "low_delay", "-f", "x11grab", "-draw_mouse", "1",
               "-video_size", f"{SW}x{SH}", "-framerate", str(fps), "-i", disp,
               "-vf", vf, "-q:v", str(qual), "-f", "mjpeg", "pipe:1"]
        try:
            proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env)
        except Exception as e:
            log_event(f"stream ffmpeg error {e}")
            return self.send_json(503, {"ok": False, "err": f"ffmpeg: {e}"})
        with STREAM_LOCK:
            STREAM["clients"] += 1
        log_event(f"stream connect {self.client_address[0]} region={cx},{cy},{cw}x{ch} out={outw} fps={fps}")
        # Latest-frame-only: reader thread keeps newest frame, stale frames
        # are dropped instead of queueing up behind a slow phone link.
        slot = {"frame": None, "seq": 0, "done": False}
        cond = threading.Condition()
        frame_times = deque(maxlen=240)
        def reader():
            buf = b""
            try:
                while True:
                    # read1: return whatever is available now. Plain read(n)
                    # on a pipe waits to fill n bytes, batching small frames
                    # and adding up to ~0.7s latency on a blank/simple screen.
                    chunk = proc.stdout.read1(65536)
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
                        now = time.time()
                        frame_times.append(now)
                        while frame_times and now - frame_times[0] > 2.0:
                            frame_times.popleft()
                        fps_now = min(60.0, (len(frame_times) - 1) / (now - frame_times[0])
                                      if len(frame_times) > 1 and now > frame_times[0] else 0.0)
                        with STREAM_LOCK:
                            STREAM["last_fps"] = fps_now
                            STREAM["last_frame_at"] = now
                            STREAM["frames"] += 1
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
        sent = 0
        started = time.time()
        try:
            # Wait briefly for the first frame so a dead display returns a
            # clean 503 instead of an empty multipart stream.
            deadline = time.time() + 3
            with cond:
                while slot["seq"] == 0 and not slot["done"] and time.time() < deadline:
                    cond.wait(timeout=max(0.05, deadline - time.time()))
                dead = slot["done"] and slot["seq"] == 0
            if dead:
                log_event("stream error: ffmpeg produced no frame (display down?)")
                return self.send_json(503, {"ok": False, "err": "stream unavailable"})
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            sent_seq = 0
            while True:
                with cond:
                    while slot["seq"] == sent_seq and not slot["done"]:
                        cond.wait(timeout=1)
                        if slot["seq"] == sent_seq and self._client_gone():
                            return
                    if slot["done"] and slot["seq"] == sent_seq:
                        break
                    frame = slot["frame"]
                    sent_seq = slot["seq"]
                head = (b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: "
                        + str(len(frame)).encode() + b"\r\n\r\n")
                self.wfile.write(head + frame + b"\r\n")
                self.wfile.flush()
                sent += 1
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            with STREAM_LOCK:
                STREAM["clients"] = max(0, STREAM["clients"] - 1)
            log_event(f"stream disconnect {self.client_address[0]} sent={sent} "
                      f"dur={time.time() - started:.1f}s")
            try:
                proc.kill()
            except Exception:
                pass

if __name__ == "__main__":
    os.makedirs(FILES_DIR, exist_ok=True)
    # Bind all interfaces; client_allowed() restricts to loopback+Tailscale.
    # Never bind only the Tailscale IP looked up at boot: if that lookup
    # times out under load the old code fell back to 127.0.0.1 and the
    # phone lost stream+touch until the next restart.
    ip = BIND or "0.0.0.0"
    log_event(f"solare-touch v{VERSION} listening {ip}:{PORT} "
              f"tailscale={tailscale_ip()} files={FILES_DIR}")
    ThreadingHTTPServer((ip, PORT), H).serve_forever()
