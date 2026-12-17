# Step 2 of the Hausa, Yoruba and Igbo Listen clips (ADR 0051), run inside the job folder that prepare.ts wrote, on a
# machine with network, about 8 CPUs and 16 GB of memory (no secrets needed). Results go to $KELUAR (default ./out):
# one MP3 per voice, gen.json, asr-whisper.json, asr-omni.json, measure.json, versions.txt.
set -u
export KELUAR="${KELUAR:-$PWD/out}" HF_HOME="${HF_HOME:-/tmp/hf}" PIP_DISABLE_PIP_VERSION_CHECK=1
JOB=$PWD; T=$(mktemp -d); mkdir -p "$KELUAR"; trap 'rm -rf "$T"' EXIT

echo "== voice"
python3 -m venv "$T/vy" && . "$T/vy/bin/activate"
pip install -q torch==2.5.1 torchaudio==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -q outetts==0.2.3 transformers==4.47.1 uroman inflect gdown
git clone -q https://github.com/saheedniyi02/yarngpt.git "$T/yarngpt"
echo "yarngpt $(git -C "$T/yarngpt" rev-parse HEAD)" > "$KELUAR/versions.txt"
curl -fsSL -o "$T/wt.yaml" https://huggingface.co/novateur/WavTokenizer-medium-speech-75token/resolve/main/wavtokenizer_mediumdata_frame75_3s_nq1_code4096_dim512_kmeans200_attn.yaml
# The decoder checkpoint the YarnGPT2 model card links (Google Drive id from the card).
gdown -q 1-ASeEkrn4HY49yZWHTASgfGFNXdVnLTt -O "$T/wt.ckpt"
echo "wavtokenizer $(sha256sum "$T/wt.ckpt" | cut -c1-64)" >> "$KELUAR/versions.txt"
YARN_DIR="$T/yarngpt" WT_CKPT="$T/wt.ckpt" WT_YAML="$T/wt.yaml" python3 gen.py 2>&1 | grep -v -i warn
deactivate
for w in "$KELUAR"/??-?-*.wav; do
  b=${w%.wav}
  case "$b" in *.16k) continue ;; esac
  ffmpeg -loglevel error -y -i "$w" -ac 1 -ar 44100 -b:a 64k "$b.mp3"
  ffmpeg -loglevel error -y -i "$b.mp3" -ac 1 -ar 16000 -sample_fmt s16 "$b.16k.wav"   # read back what ships
  rm -f "$w"
done

echo "== whisper"
python3 -m venv "$T/vw" && . "$T/vw/bin/activate"
pip install -q faster-whisper inflect
python3 asr_whisper.py 2>&1 | grep -v -i warn
deactivate

echo "== omnilingual"
python3 -m venv "$T/vo" && . "$T/vo/bin/activate"
pip install -q omnilingual-asr
V=$(python3 -c "import torch;print(torch.__version__.split('+')[0])")
pip install -q "torchaudio==$V" "pyarrow==20.0.0"   # torchaudio to match torch; pyarrow that works with NumPy 1.x
pip list 2>/dev/null | grep -iE "^(torch|torchaudio|fairseq2|omnilingual-asr) " >> "$KELUAR/versions.txt"
python3 asr_omni.py 2>&1 | grep -v -i warn
deactivate

echo "== measure"
. "$T/vw/bin/activate"
cd "$JOB" && python3 measure.py
deactivate
rm -f "$KELUAR"/*.16k.wav
