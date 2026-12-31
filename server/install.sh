#!/bin/bash
# Cai Solare Touch server len may Linux/VPS co man hinh X11 (Xvfb hoac desktop).
# Dung: bash install.sh [mat-khau]
set -e
TOKEN="${1:-gmn8h824}"
apt-get update -qq
apt-get install -y -qq ffmpeg python3 libxtst6 libx11-6 curl
# Goi phu cho clipboard + OCR: thieu cung khong lam fail cai dat.
apt-get install -y -qq xclip || true
apt-get install -y -qq tesseract-ocr || true
apt-get install -y -qq tesseract-ocr-vie || true
mkdir -p /root/solare-touch
mkdir -p /root/solare-touch-files
cp "$(dirname "$0")/server.py" /root/solare-touch/server.py
cat > /etc/systemd/system/solare-touch.service <<EOF
[Unit]
Description=Solare Touch stream+input
After=network.target tailscaled.service
[Service]
Environment=SOLARE_TOUCH_TOKEN=$TOKEN
Environment=SOLARE_TOUCH_FILES_DIR=/root/solare-touch-files
ExecStart=/usr/bin/python3 /root/solare-touch/server.py
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable solare-touch
systemctl restart solare-touch
sleep 2
systemctl is-active solare-touch
echo "IP Tailscale cua may: $(tailscale ip -4 2>/dev/null | head -1)"
echo "Trong app Solare Touch: Them may, nhap IP tren, cong 6081, mat khau: $TOKEN"
echo "File trao doi nam o /root/solare-touch-files"
