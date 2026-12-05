#!/bin/bash
# Vòng lặp sinh audio: mỗi phiên gen-audio.py sinh tối đa GEN_LIMIT đoạn rồi thoát
# (tránh OOM do bộ nhớ tăng dần), vòng lặp khởi động lại đến khi đủ tệp.
cd /home/hatch/workspace/kinh-dich-app
export VIENEU_MODEL_DIR="$HOME/.cache/huggingface/hub/models--pnnbao-ump--VieNeu-TTS-v3-Turbo/snapshots/61b85e3d937fbbacb387714180e8182823512523"
export GEN_LIMIT=6
PY=/home/hatch/workspace/tools/vieneu-venv/bin/python
TOTAL=$(python3 -c "import json;print(len(json.load(open('tools/texts.json'))))")
while true; do
  HAVE=$(ls assets/audio/*.mp3 2>/dev/null | wc -l)
  if [ "$HAVE" -ge "$TOTAL" ]; then
    echo "[gen-loop] DU $HAVE/$TOTAL - XONG" >> tools/gen-audio.log
    break
  fi
  echo "[gen-loop] phien moi: da co $HAVE/$TOTAL" >> tools/gen-audio.log
  $PY tools/gen-audio.py >> tools/gen-audio.log 2>&1
  sleep 3
done
