#!/usr/bin/env python3
"""Publish the current Cloudflare quick-tunnel URL so the Solare Touch app
can find the server without Tailscale on the phone.

cloudflared logs a random https://*.trycloudflare.com URL on each start.
This script reads it from the journal and posts it to a private ntfy.sh
topic (embedded in the app); the app fetches the latest message on launch
and connects straight to the tunnel over HTTPS. The control token is
still required for every endpoint, so knowing the URL alone grants nothing.
Re-posts every 30 minutes because ntfy caches messages ~12h.
"""
import os, re, subprocess, time, urllib.request

TOPIC = os.environ.get("SOLARE_TOUCH_NTFY_TOPIC", "")
STATE = "/root/solare-touch/tunnel-url.txt"

def current_url():
    try:
        out = subprocess.check_output(
            ["journalctl", "-u", "solare-tunnel", "--no-pager", "-n", "200"],
            text=True, timeout=20)
    except Exception:
        return ""
    urls = re.findall(r"https://[a-z0-9-]+\.trycloudflare\.com", out)
    return urls[-1] if urls else ""

def publish(url):
    if not TOPIC or not url:
        return False
    req = urllib.request.Request(
        f"https://ntfy.sh/{TOPIC}", data=url.encode(), method="POST",
        headers={"Title": "solare-touch-tunnel", "Priority": "min"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status == 200
    except Exception:
        return False

def main():
    last = ""
    last_pub = 0.0
    while True:
        url = current_url()
        if url and (url != last or time.time() - last_pub > 1800):
            if publish(url):
                last, last_pub = url, time.time()
                try:
                    with open(STATE, "w") as f:
                        f.write(url + "\n")
                except Exception:
                    pass
                print(f"published {url}", flush=True)
        time.sleep(20)

if __name__ == "__main__":
    main()
