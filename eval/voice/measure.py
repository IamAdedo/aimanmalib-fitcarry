# Step 2d: score each back-transcription against the words read (settings maxCer, maxVerdictError).
# Both sides are normalised the same way: lower case, tone marks and under-dots removed (the recogniser, not the voice,
# decides how tones are spelt), Hausa hooked letters as plain ones, numbers as English words (that is how the voice
# reads them), punctuation dropped. verdict_err = smallest edit distance of the verdict phrase against any stretch of
# what was heard, divided by its length; verdict_err_nospace does the same with spaces removed (recognisers split
# unfamiliar words in different places) and is reported, not used to pass.
#   KELUAR=<folder with asr-*.json> python3 measure.py
import json, os, re, unicodedata

try:
    import inflect
    num = inflect.engine().number_to_words
except ImportError:  # small numbers only
    W = "zero one two three four five six seven eight nine ten eleven twelve".split()
    def num(n):
        a, _, b = n.partition(".")
        return W[int(a)] + ("" if not b else " point " + " ".join(W[int(d)] for d in b))

HOOK = str.maketrans({"ƙ": "k", "ɗ": "d", "ɓ": "b", "ƴ": "y", "Ƙ": "k", "Ɗ": "d", "Ɓ": "b", "’": "", "'": ""})

def norm(s):
    s = s.translate(HOOK)
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).lower()
    s = re.sub(r"\d+(\.\d+)?", lambda m: " " + num(m.group()) + " ", s)
    s = re.sub(r"[^a-z\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def lev(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]

def best_sub(p, t):
    prev = [0] * (len(t) + 1)
    for i, cp in enumerate(p, 1):
        cur = [i]
        for j, ct in enumerate(t, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (cp != ct)))
        prev = cur
    return min(prev)

out = os.environ["KELUAR"]
cfg = json.load(open("settings.json"))
texts = json.load(open("texts.json"))
rows = []
for asr in ("whisper", "omni"):
    path = f"{out}/asr-{asr}.json"
    if not os.path.exists(path):
        continue
    for f, hyp in json.load(open(path)).items():
        loc = f[:2]
        ref, h, v = norm(texts[loc]["spoken"]), norm(hyp), norm(texts[loc]["verdict"])
        cer = lev(ref, h) / max(1, len(ref))
        vd = best_sub(v, h) / max(1, len(v))
        v0, h0 = v.replace(" ", ""), h.replace(" ", "")
        vd0 = best_sub(v0, h0) / max(1, len(v0))
        rows.append({"asr": asr, "clip": f.replace(".16k.wav", ""), "locale": loc, "cer": round(cer, 3),
                     "verdict_err": round(vd, 3), "verdict_err_nospace": round(vd0, 3),
                     "pass": cer <= cfg["maxCer"] and vd <= cfg["maxVerdictError"], "heard": hyp})
for r in rows:
    print(f"{r['asr']:8} {r['clip']:24} CER {r['cer']:.3f} verdict {r['verdict_err']:.3f} ({r['verdict_err_nospace']:.3f}) {'PASS' if r['pass'] else 'fail'}")
json.dump(rows, open(f"{out}/measure.json", "w"), ensure_ascii=False, indent=1)
