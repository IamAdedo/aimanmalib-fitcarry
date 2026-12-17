# Step 2a: one candidate clip per configured voice with YarnGPT2 (Apache-2.0), saved as 24 kHz WAV in $KELUAR.
# YARN_DIR = a checkout of github.com/saheedniyi02/yarngpt (prompt helper + stock voice prompts, used as a tool only);
# WT_CKPT / WT_YAML = the WavTokenizer decoder the model card names.
import json, os, sys, time
import torch, torchaudio
sys.path.insert(0, os.environ["YARN_DIR"])
from audiotokenizer import AudioTokenizerV2
from transformers import AutoModelForCausalLM

out = os.environ["KELUAR"]
cfg = json.load(open("settings.json"))
texts = json.load(open("texts.json"))
g = cfg["generate"]
at = AudioTokenizerV2(cfg["model"], os.environ["WT_CKPT"], os.environ["WT_YAML"])
model = AutoModelForCausalLM.from_pretrained(cfg["model"], torch_dtype="auto").to(at.device)
log = []
for loc, spec in cfg["locales"].items():
    for i, voice in enumerate(spec["voices"], 1):
        t0 = time.time()
        ids = at.tokenize_prompt(at.create_prompt(texts[loc]["spoken"], lang=spec["language"], speaker_name=voice))
        o = model.generate(input_ids=ids, temperature=g["temperature"], repetition_penalty=g["repetitionPenalty"], max_length=g["maxLength"])
        audio = at.get_audio(at.get_codes(o))
        name = f"{loc}-{i}-{voice}"
        torchaudio.save(f"{out}/{name}.wav", audio, sample_rate=24000)
        log.append({"locale": loc, "attempt": i, "voice": voice, "file": name, "gen_s": round(time.time() - t0, 1),
                    "audio_s": round(audio.shape[-1] / 24000, 2)})
        print(log[-1], flush=True)
json.dump(log, open(f"{out}/gen.json", "w"), indent=1)
