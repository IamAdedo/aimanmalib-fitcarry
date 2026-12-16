#!/usr/bin/env bash
# Render the upright cut OFF the host in a Depot sandbox (house rule: render and ffmpeg run through `berat`), bring the loudness to
# the target in video/reel.json, and write video/REEL.json (length, size, loudness, sha256 of the file and of each voice take).
#   node video/reel.mjs
#   REEL_DROP=<file drop .mp4> bash video/render-reel.sh
set -eu
V="$(cd "$(dirname "$0")" && pwd)"
HF_VERSION="0.9.52"
DROP="${REEL_DROP:?set REEL_DROP to the file-drop path of the MP4}"
node "$V/reel.mjs" --check
ST="$(mktemp -d)"
trap 'rm -rf "$ST"' EXIT
mkdir -p "$ST/work/suara"
cp "$V/reel.html" "$ST/index.html"
cp "$V/hyperframes.json" "$V/reel.json" "$V/reel-measure.mjs" "$ST/"
cp -r "$V/assets" "$ST/"
cp "$V"/work/suara/*.mp3 "$ST/work/suara/"
cat > "$ST/render.sh" <<IN
set -e
command -v ffmpeg > \$KELUAR/tools.log 2>&1 || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg) >> \$KELUAR/tools.log 2>&1
export HYPERFRAMES_NO_TELEMETRY=1
npx --yes hyperframes@$HF_VERSION render --output \$KELUAR/raw.mp4 --crf 18 > \$KELUAR/render.log 2>&1 || { tail -20 \$KELUAR/render.log; exit 1; }
node reel-measure.mjs \$KELUAR
IN
OUT="$HOME/kolam-hasil/fitcarry-reel-$(date +%Y%m%d-%H%M%S)"
berat --hanya sandbox --rangkaian --jam 1 --dari "$ST" --ke "$OUT" -- 'bash render.sh'
test -s "$OUT/reel.mp4"
cp "$OUT/reel.mp4" "$V/reel.mp4"
cp "$OUT/REEL.json" "$V/REEL.json"
cp "$V/reel.mp4" "$DROP"
sha256sum "$V/reel.mp4" "$DROP"
