# Step 2b: read each 16 kHz clip back with Whisper (faster-whisper, int8 on CPU), forced to the clip's language.
# Languages Whisper does not have (settings whisper: null) are skipped. Audio goes in as an array (no PyAV file decoding).
import glob, json, os, wave
import numpy as np
from faster_whisper import WhisperModel

out = os.environ["KELUAR"]
cfg = json.load(open("settings.json"))
m = WhisperModel(cfg["whisperModel"], device="cpu", compute_type="int8")
res = {}
for f in sorted(glob.glob(f"{out}/*.16k.wav")):
    lang = cfg["locales"][os.path.basename(f)[:2]]["whisper"]
    if not lang:
        continue
    w = wave.open(f)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    segs, _ = m.transcribe(a, language=lang, beam_size=5, temperature=0)
    res[os.path.basename(f)] = " ".join(s.text.strip() for s in segs)
    print(os.path.basename(f), res[os.path.basename(f)], flush=True)
json.dump(res, open(f"{out}/asr-whisper.json", "w"), ensure_ascii=False, indent=1)
