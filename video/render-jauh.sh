#!/usr/bin/env bash
# Render the demo film OFF the host in a Depot sandbox (house rule: render and ffmpeg run through `berat`; it has ffmpeg and node), then loudness-normalise and write
# video/JANA.json with the house video kit, and copy the MP4 to the file drop the submission reads.
#   node video/tangkap.mjs <live site>        (fresh captures; through ujian-pelayar.sh)
#   $VIDEO_KIT bina <repo> --semak-sahaja
#   VIDEO_KIT="<video kit command>" VIDEO_DROP=<file drop .mp4> bash video/render-jauh.sh
set -eu
V="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$V")"
HF_VERSION="0.9.52"
KIT="${VIDEO_KIT:?set VIDEO_KIT to the video kit command (init|suara|bina|akhir|ukur)}"
DROP="${VIDEO_DROP:?set VIDEO_DROP to the file-drop path of the MP4}"
ST="$(mktemp -d)"
trap 'rm -rf "$ST"' EXIT
mkdir -p "$ST/work/suara"
cp "$V/index.html" "$V/hyperframes.json" "$ST/"
cp -r "$V/assets" "$ST/"
cp "$V"/work/suara/*.mp3 "$ST/work/suara/"
cat > "$ST/render.sh" <<IN
command -v ffmpeg > \$KELUAR/tools.log 2>&1 || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >> \$KELUAR/tools.log 2>&1 || true
export HYPERFRAMES_NO_TELEMETRY=1
npx --yes hyperframes@$HF_VERSION render --output \$KELUAR/mentah.mp4 --crf 18 > \$KELUAR/render.log 2>&1
tail -5 \$KELUAR/render.log
IN
OUT="$HOME/kolam-hasil/fitcarry-render-$(date +%Y%m%d-%H%M%S)"
berat --hanya sandbox --rangkaian --jam 1 --dari "$ST" --ke "$OUT" -- 'bash render.sh'
test -s "$OUT/mentah.mp4"
berat --hanya hos --mem-gb 3 --cpu 2 -- "$KIT akhir $REPO --masuk $OUT/mentah.mp4 && $KIT ukur $REPO"
cp "$V/demo.mp4" "$DROP"
VIDEO_DROP_SRT="${DROP%.mp4}.srt" python3 -I "$V/srt.py"
sha256sum "$V/demo.mp4" "$DROP"
