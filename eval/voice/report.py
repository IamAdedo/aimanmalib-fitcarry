# Step 3: write docs/eval/<reportPrefix>-<date>.md and .json from a finished run.
#   python3 eval/voice/report.py <job-folder> <run-output-folder> <date YYYY-MM-DD> [<repo>]
# The .json keeps every reading; tests/voice-eval.test.ts checks it against today's words and thresholds.
import json, os, sys

job, run, date = sys.argv[1:4]
repo = sys.argv[4] if len(sys.argv) > 4 else os.getcwd()
cfg = json.load(open(f"{job}/settings.json"))
texts = json.load(open(f"{job}/texts.json"))
rows = json.load(open(f"{run}/measure.json"))
gen = {g["file"]: g for g in json.load(open(f"{run}/gen.json"))}
versions = [" ".join(v.split()) for v in open(f"{run}/versions.txt").read().strip().splitlines()]
size = {f[:-4]: os.path.getsize(f"{run}/{f}") for f in os.listdir(run) if f.endswith(".mp3")}
passed = sorted({r["locale"] for r in rows if r["pass"]})
chosen = {loc: min((r for r in rows if r["locale"] == loc and r["pass"]), key=lambda r: r["cer"])["clip"] for loc in passed}
names = {"ha": "Hausa", "yo": "Yoruba", "ig": "Igbo"}
base = f"{repo}/{cfg['reportDir']}/{cfg['reportPrefix']}-{date}"
json.dump({"date": date, "texts": texts, "rows": rows, "passed": passed, "chosen": chosen,
           "clips": [{**gen[k], "bytes": size.get(k)} for k in gen], "versions": versions},
          open(f"{base}.json", "w"), ensure_ascii=False, indent=1)
open(f"{base}.json", "a").write("\n")

L = [f"# Hausa, Yoruba and Igbo Listen clips, measured {date}", "",
     "ADR 0051. Candidates made with YarnGPT2 (`saheedniyi/YarnGPT2`, Apache-2.0) from `eval/voice/prepare.ts` and",
     "`eval/voice/run.sh`, run off this machine; each MP3 as it would ship was read back by Whisper large-v3 (Hausa and",
     "Yoruba; it has no Igbo) and Omnilingual ASR CTC 1B (all three). A reading passes when its character error rate is",
     f"at most {cfg['maxCer']} and the verdict phrase is heard within an edit distance of {int(cfg['maxVerdictError'] * 100)}% of its length",
     "(tone marks removed on both sides). A recogniser is not a native speaker: a pass means the words are there, not",
     "that they sound right.", "",
     f"Passed: {', '.join(passed) if passed else 'none'}.", "",
     "## What each clip reads", "",
     "The made-up sample's verdict, then the installer-questions title and the first installer question, from keys each",
     "language already has (unit symbols read as words).", ""]
for loc, t in texts.items():
    L.append(f"- **{names.get(loc, loc)}** (`{loc}`): {t['text']}")
L += ["", "## Readings", "",
      "| Clip | Seconds | Bytes | Recogniser | CER | Verdict error (no spaces) | Result |",
      "| --- | --- | --- | --- | --- | --- | --- |"]
for r in rows:
    g = gen.get(r["clip"], {})
    L.append(f"| `{r['clip']}` | {g.get('audio_s', '')} | {size.get(r['clip'], '')} | {r['asr']} | {r['cer']:.3f} | "
             f"{r['verdict_err']:.3f} ({r['verdict_err_nospace']:.3f}) | {'pass' if r['pass'] else 'fail'} |")
L += ["", "## What was heard", ""]
for r in rows:
    L.append(f"- `{r['clip']}`, {r['asr']}: `{r['heard']}`")
L += ["", "## Outcome", ""]
for loc in texts:
    if loc in chosen:
        L.append(f"- {names.get(loc, loc)}: passes; candidate clip `{chosen[loc]}` ({size.get(chosen[loc])} bytes, kept outside the repository until it is wired in).")
    else:
        L.append(f"- {names.get(loc, loc)}: no clip passed; the language stays text only and plays the English clip.")
L += ["", "## Tools and licences", "",
      "- YarnGPT2 model: Apache-2.0. Its prompt helper and stock voice prompts (github.com/saheedniyi02/yarngpt) have no",
      "  licence file; they ran inside the job only and nothing from them is in this repository. The stock voices are",
      "  the model's training speakers, not an imitation of a known person.",
      "- WavTokenizer decoder (MIT), outetts 0.2.3 (Apache-2.0), uroman (asks to be acknowledged when used: it romanises",
      "  the text for the model), faster-whisper (MIT) with Whisper large-v3, Omnilingual ASR (Apache-2.0, code and models).",
      "- Versions: " + "; ".join(versions) + ".",
      "- Cost: no paid API; about 10 minutes on a rented build machine."]
open(f"{base}.md", "w").write("\n".join(L) + "\n")
print(base)
