# Step 2c: read each 16 kHz clip back with Meta's Omnilingual ASR (Apache-2.0), which has Hausa, Yoruba and Igbo.
import glob, json, os
from omnilingual_asr.models.inference.pipeline import ASRInferencePipeline

out = os.environ["KELUAR"]
cfg = json.load(open("settings.json"))
p = ASRInferencePipeline(model_card=cfg["omniModel"])
files = sorted(glob.glob(f"{out}/*.16k.wav"))
heard = p.transcribe(files, lang=[cfg["locales"][os.path.basename(f)[:2]]["omni"] for f in files], batch_size=1)
res = {os.path.basename(f): t for f, t in zip(files, heard)}
for k, v in res.items():
    print(k, v, flush=True)
json.dump(res, open(f"{out}/asr-omni.json", "w"), ensure_ascii=False, indent=1)
