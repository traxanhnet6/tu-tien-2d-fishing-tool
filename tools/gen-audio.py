# Sinh sẵn audio giọng Đạt Phi cho mọi văn bản cố định của app Kinh Dịch Xem Mệnh.
# Chạy bằng venv vieneu, một tiến trình duy nhất (nạp model 1 lần).
# Bỏ qua đoạn đã có tệp mp3 -> chạy lại được sau khi bị ngắt (resume).
# Đầu ra: assets/audio/<id>.mp3 (40 kbps mono 22050 Hz).
import os, sys, time, json, subprocess
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

ROOT = Path("/home/hatch/workspace/kinh-dich-app")
APP_TTS = Path("/home/hatch/workspace/pc-tts-app/app")
hf_cache = APP_TTS / "hf-cache"
if hf_cache.exists():
    os.environ.setdefault("HF_HOME", str(hf_cache))

OUT = ROOT / "assets/audio"
OUT.mkdir(parents=True, exist_ok=True)
LOG = ROOT / "tools/gen-audio.log"

def log(msg):
    line = f"[{time.strftime('%H:%M:%S')}] {msg}"
    print(line, flush=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line + "\n")

items = json.load(open(ROOT / "tools/texts.json", encoding="utf-8"))
# Thứ tự ưu tiên: quẻ -> bài học -> chủ đề (texts.json đã đúng thứ tự này)
todo = [x for x in items if not (OUT / f"{x['id']}.mp3").exists()]
log(f"tong {len(items)} doan, con phai sinh {len(todo)}")
if not todo:
    log("DA XONG HET")
    sys.exit(0)

from vieneu import Vieneu
model_dir = os.environ.get("VIENEU_MODEL_DIR") or str(APP_TTS / "model")
t0 = time.time()
tts = Vieneu(backbone_repo=str(model_dir), onnx_dir=str(Path(model_dir) / "onnx_update"))
log(f"nap model {time.time()-t0:.0f}s")
ref = str(APP_TTS / "voices/ref-datphi.wav")

done = 0
start = time.time()
# Bộ nhớ tăng dần qua mỗi lần infer (OOM sau ~7 đoạn) -> mỗi phiên chỉ sinh
# tối đa GEN_LIMIT đoạn rồi thoát; vòng lặp ngoài khởi động lại (resume theo tệp đã có).
GEN_LIMIT = int(os.environ.get("GEN_LIMIT", "4"))
import gc
for x in todo:
    if done >= GEN_LIMIT:
        break
    dst = OUT / f"{x['id']}.mp3"
    if dst.exists():
        continue
    wav = Path(f"/tmp/gen-{x['id']}.wav")
    t1 = time.time()
    try:
        audio = tts.infer(x["text"], ref_audio=ref, denoise=True)
        tts.save(audio, str(wav))
        r = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(wav),
             "-ac", "1", "-ar", "22050", "-b:a", "40k", str(dst)],
            capture_output=True, text=True)
        wav.unlink(missing_ok=True)
        if r.returncode != 0 or not dst.exists():
            log(f"LOI nen {x['id']}: {r.stderr[:200]}")
            continue
        done += 1
        el = time.time() - start
        rate = done / el if el > 0 else 0
        remain = (len(todo) - done) / rate / 60 if rate > 0 else 0
        log(f"OK {x['id']} ({len(x['text'])} ky tu, {time.time()-t1:.0f}s, {dst.stat().st_size//1024}KB) "
            f"[{done}/{len(todo)}, con ~{remain:.0f} phut]")
        del audio
        gc.collect()
    except Exception as e:
        log(f"LOI {x['id']}: {e}")
log(f"HOAN TAT phien nay: {done} doan, tong {time.time()-start:.0f}s")
