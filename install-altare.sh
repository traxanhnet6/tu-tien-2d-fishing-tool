#!/usr/bin/env bash
# Cài MultiView Tu Tiên Pixel v22 Linux lên Altare bui-ubuntu (Ubuntu 24.04)
# 3 khung: tutienlo1 / thanhvan2 / nguoitantu — KHÔNG chứa mật khẩu, đăng nhập làm sau.
# CẢNH BÁO: Solare cũng đang giữ đúng 3 acc này (đang ngoại tuyến).
# Khi Solare lên lại, chỉ để MỘT nơi đăng nhập, tránh trùng phiên hai máy.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
APP_URL="https://github.com/traxanhnet6/tu-tien-2d-fishing-tool/releases/download/multiview-linux-v22/TuTienPixel-MultiView-2026-12-30-v22-linux.AppImage"
APP_MD5="8be85a3eb3de7afff4527f3c8bfeb694"
APP_FILE="/root/TuTienPixel-MultiView-v22-linux.AppImage"
CFG_DIR="/root/.config/tutienpixel-multiview"

echo "[1/5] Cài thư viện Electron/Chromium + Xvfb..."
apt-get update -qq
apt-get install -y -qq --no-install-recommends \
  wget ca-certificates xvfb dbus-x11 fonts-dejavu-core \
  libnss3 libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libdrm2 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
  libgbm1 libasound2t64 libpango-1.0-0 libcairo2 libgtk-3-0t64 \
  || apt-get install -y -qq --no-install-recommends \
  wget ca-certificates xvfb dbus-x11 fonts-dejavu-core \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
  libgbm1 libasound2 libpango-1.0-0 libcairo2 libgtk-3-0

echo "[2/5] Tải AppImage v22..."
if [ ! -f "$APP_FILE" ] || ! echo "$APP_MD5  $APP_FILE" | md5sum -c - >/dev/null 2>&1; then
  wget -q -O "$APP_FILE.tmp" "$APP_URL"
  mv "$APP_FILE.tmp" "$APP_FILE"
fi
echo "$APP_MD5  $APP_FILE" | md5sum -c -
chmod +x "$APP_FILE"

echo "[3/5] Tạo config 3 khung (tutienlo1/thanhvan2/nguoitantu)..."
mkdir -p "$CFG_DIR"
if [ ! -f "$CFG_DIR/config.json" ]; then
cat > "$CFG_DIR/config.json" <<'JSON'
{
  "accounts": [
    { "name": "tutienlo1", "proxy": "", "proxyMode": "off" },
    { "name": "thanhvan2", "proxy": "", "proxyMode": "off" },
    { "name": "nguoitantu", "proxy": "", "proxyMode": "off" }
  ],
  "visibleCount": 3,
  "cols": 3,
  "autoUpdateTool": true,
  "cpuSaver": true,
  "rafThrottleGridMs": 50,
  "rafThrottleHiddenMs": 200,
  "hardwareAcceleration": false,
  "stripGameCsp": true
}
JSON
else
  echo "  config.json đã có, giữ nguyên (không ghi đè phiên/proxy cũ)."
fi
# Lưu ý: đồ họa "Siêu lỏ" + khóa FPS20 là cài đặt TRONG game/tool từng khung,
# lưu trong partition sau khi đăng nhập — script không đặt trước được, chỉnh ở bước đăng nhập.

echo "[4/5] Tạo script chạy nền + tự khởi động lại..."
cat > /root/run-multiview.sh <<'EOS'
#!/usr/bin/env bash
export HOME=/root
export DISPLAY=:99
APP="/root/TuTienPixel-MultiView-v22-linux.AppImage"
# Xvfb 1920x1440 như Solare
if ! pgrep -f "Xvfb :99" >/dev/null; then
  nohup Xvfb :99 -screen 0 1920x1440x24 -nolisten tcp >>/root/xvfb.log 2>&1 &
  sleep 2
fi
while true; do
  echo "[run-multiview] $(date '+%F %T') khởi động MultiView..." >>/root/multiview.log
  "$APP" --appimage-extract-and-run --no-sandbox --disable-gpu --disable-dev-shm-usage >>/root/multiview.log 2>&1
  echo "[run-multiview] $(date '+%F %T') app thoát (mã $?), chạy lại sau 10s" >>/root/multiview.log
  sleep 10
done
EOS
chmod +x /root/run-multiview.sh
# Móc tự khởi động khi máy restart (nếu có startup script của Altare / cron)
for f in /root/.sandbox/start.sh ./.sandbox/start.sh; do
  if [ -f "$f" ] && ! grep -q run-multiview "$f"; then
    echo 'nohup /root/run-multiview.sh >/dev/null 2>&1 &' >> "$f"
    echo "  đã móc autostart vào $f"
  fi
done
if command -v crontab >/dev/null; then
  (crontab -l 2>/dev/null | grep -v run-multiview; echo '@reboot /root/run-multiview.sh') | crontab - || true
fi

echo "[5/5] Chạy MultiView nền..."
if pgrep -f run-multiview.sh >/dev/null; then
  echo "  run-multiview.sh đã chạy, không chạy trùng."
else
  setsid nohup /root/run-multiview.sh >/dev/null 2>&1 &
fi
sleep 8
echo "--- Tiến trình ---"
pgrep -af "Xvfb :99|run-multiview|MultiView" || true
echo "--- Log cuối ---"
tail -n 20 /root/multiview.log 2>/dev/null || true
echo "XONG. 3 khung đang ở màn hình đăng nhập game (chưa đăng nhập acc nào)."
echo "Xem log: tail -f /root/multiview.log | Dừng: pkill -f run-multiview.sh; pkill -f MultiView"
