"""Transcribe each voice line of the demo film (video/work/suara/<id>.mp3) with faster-whisper and write video/dengar.json:
the words a listener's machine hears, per line, with the sha256 of the take. tests/film-script.test.ts compares it with the
captions (video/skrip.json) and the takes in video/JANA.json. Heavy (Whisper large-v3 on CPU): run it through `berat`, not on the host:
    berat --hanya hos --mem-gb 4 --cpu 3 -- 'python3 -P video/dengar.py large-v3'
Optional extra arguments = more audio files to transcribe into the same report (e.g. video/demo.mp4)."""
import hashlib, json, os, subprocess, sys

import numpy as np
from faster_whisper import WhisperModel

V = os.path.dirname(os.path.abspath(__file__))


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def main():
    model_name = sys.argv[1] if len(sys.argv) > 1 else "large-v3"
    model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("DENGAR_THREADS", "3")))
    skrip = json.load(open(os.path.join(V, "skrip.json")))
    files = [(b["id"], os.path.join(V, "work", "suara", b["id"] + ".mp3")) for b in skrip["baris"]]
    files += [(os.path.basename(f), f) for f in sys.argv[2:]]
    lines = []
    for lid, path in files:
        segs, _ = model.transcribe(load(path), language="en", beam_size=5)
        heard = " ".join(s.text.strip() for s in segs)
        lines.append({"id": lid, "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(), "heard": heard})
        print(lid, "::", heard, flush=True)
    out = {"_nota": "Written by video/dengar.py: what faster-whisper hears in each voice take of the film.",
           "model": "faster-whisper " + model_name, "lines": lines}
    with open(os.path.join(V, "dengar.json"), "w") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
