#!/bin/bash
# Deploy FitCarry to https://fitcarry.sasateguh.com (ADR 0011): compose + own route file + current/previous tag.
#   deploy/deploy.sh             build from a CLEAN tree (git archive HEAD) with $FITCARRY_IMAGE_BUILDER, run, install the route,
#                                check /api/health and / publicly; on failure it rolls back to the previous image by itself
#   deploy/deploy.sh --rollback  back to the previous image (deploy/PREVIOUS_TAG, held by the stopped `fitcarry-server-undur`)
#   deploy/deploy.sh --status    container, tags, rollback image, public /api/health
# CURRENT_TAG/PREVIOUS_TAG are host state (gitignored). Secrets never enter the image (.dockerignore).
# Host-specific settings come from the environment or from deploy/host.env (gitignored; see host.env.example):
#   FITCARRY_IMAGE_BUILDER  command that builds and tags the image (default: docker build)
#   FITCARRY_ALIAS_CHECK    optional command run before `up` to catch network alias clashes on a shared Docker network
set -eu
cd "$(dirname "$0")"
# shellcheck disable=SC1091
[ -f host.env ] && . ./host.env
BUILDER="${FITCARRY_IMAGE_BUILDER:-docker build}"
NAMA=fitcarry-server
IMEJ=fitcarry
DC="docker compose -p fitcarry -f compose.yaml"
URL="${FITCARRY_URL:-https://fitcarry.sasateguh.com}"
ROUTE=/traefik/dynamic/fitcarry.yaml
export FITCARRY_UID FITCARRY_GID FITCARRY_TAG
FITCARRY_UID=$(id -u); FITCARRY_GID=$(id -g)
mkdir -p ../state

lbl() { docker inspect -f '{{index .Config.Labels "sasateguh.tag"}}' "$1" 2>/dev/null || true; }
# Image pruning on this host can drop a tag name while the image is still held by a container: restore names first.
pulih_nama() {
  local ctr tag id
  while read -r ctr tag; do
    [ -n "$tag" ] && [ "$tag" != - ] || continue
    docker image inspect "$IMEJ:$tag" >/dev/null 2>&1 && continue
    id=$(docker inspect -f '{{.Image}}' "$ctr" 2>/dev/null) || continue
    [ "$ctr" = "$NAMA" ] || [ "$(lbl "$ctr")" = "$tag" ] || continue
    docker tag "$id" "$IMEJ:$tag" && echo "name restored: $IMEJ:$tag <- $ctr"
  done <<EOF2
$NAMA $(cat CURRENT_TAG 2>/dev/null || echo -)
$NAMA-undur $(cat PREVIOUS_TAG 2>/dev/null || echo -)
EOF2
}
# Hold the image the replaced container ran in a stopped container, so pruning cannot delete the rollback image.
pegang() {
  local prev id="${1:-}"
  prev=$(cat PREVIOUS_TAG 2>/dev/null) || { echo "note: first deploy, no rollback image"; return 0; }
  [ -n "$id" ] || id=$(docker image inspect -f '{{.Id}}' "$IMEJ:$prev" 2>/dev/null) || id=""
  [ -n "$id" ] || { echo "WARNING: rollback image $IMEJ:$prev not held" >&2; return 1; }
  docker rm -f "$NAMA-undur" >/dev/null 2>&1 || true
  docker tag "$id" "$IMEJ:$prev"
  docker create --name "$NAMA-undur" --network none --restart no --label sasateguh.peranan=undur \
    --label "sasateguh.tag=$prev" --label entri=2026-zura-hack-beta-edition "$IMEJ:$prev" >/dev/null
  echo "rollback held: $IMEJ:$prev (${id:7:12})"
}
# A fresh route or certificate can take a while: wait and retry before declaring failure.
awam() {
  local laluan kod
  for laluan in /api/health / /check; do
    kod=000
    for _ in $(seq 9); do
      kod=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$URL$laluan" || true)
      [ "$kod" = 200 ] && break; sleep 10
    done
    echo "public $laluan $kod"
    [ "$kod" = 200 ] || return 1
  done
}
jalan() {  # start $FITCARRY_TAG and install the route
  if [ -n "${FITCARRY_ALIAS_CHECK:-}" ]; then
    $FITCARRY_ALIAS_CHECK >/dev/null 2>&1 || echo "note: alias check did not pass — check network aliases" >&2
  fi
  $DC up -d --force-recreate fitcarry-server
  docker cp fitcarry.traefik.yaml "coolify-proxy:$ROUTE"
  for _ in $(seq 30); do [ "$(docker inspect -f '{{.State.Health.Status}}' "$NAMA")" = healthy ] && break; sleep 3; done
}

case "${1:-}" in
  --status)
    pulih_nama; $DC ps
    echo "current $(cat CURRENT_TAG 2>/dev/null) · previous $(cat PREVIOUS_TAG 2>/dev/null) · held $(lbl "$NAMA-undur")"
    curl -s -m 20 -o /dev/null -w "public /api/health %{http_code}\n" "$URL/api/health"; exit 0 ;;
  --rollback)
    pulih_nama
    FITCARRY_TAG=$(cat PREVIOUS_TAG 2>/dev/null) || { echo "no PREVIOUS_TAG"; exit 1; }
    docker image inspect "$IMEJ:$FITCARRY_TAG" >/dev/null || { echo "image $IMEJ:$FITCARRY_TAG not on disk"; exit 1; }
    lama=$(cat CURRENT_TAG 2>/dev/null || true)
    jalan
    echo "$FITCARRY_TAG" > CURRENT_TAG
    [ -n "$lama" ] && echo "$lama" > PREVIOUS_TAG
    awam && echo "rolled back to $FITCARRY_TAG"; exit $? ;;
  "") ;;
  *) echo "usage: deploy.sh [--status|--rollback]"; exit 2 ;;
esac

[ -z "$(git -C .. status --porcelain)" ] || { echo "dirty tree — commit first (the image is built from HEAD)"; exit 1; }
df -h / | awk 'NR==2 && $4+0 < 8 {print "less than 8G free on /, stopping"; f=1} END {exit f}'
FITCARRY_TAG=$(git -C .. rev-parse --short HEAD)-$(date -u +%Y%m%d%H%M)
ctx=$(mktemp -d); trap 'rm -rf "$ctx"' EXIT
git -C .. archive HEAD | tar -x -C "$ctx"   # clean clone: ignored files (.env, state/, dalaman/) never reach the image
$BUILDER -t "$IMEJ:$FITCARRY_TAG" -f "$ctx/deploy/Dockerfile" "$ctx"

pulih_nama
lama_tag=$(cat CURRENT_TAG 2>/dev/null || true)
lama_id=$(docker inspect -f '{{.Image}}' "$NAMA" 2>/dev/null || true)
[ -n "$lama_tag" ] && echo "$lama_tag" > PREVIOUS_TAG
jalan
echo "$FITCARRY_TAG" > CURRENT_TAG
tanpa_undur=0; pegang "$lama_id" || tanpa_undur=1
# Keep current + previous only; the host disk is shared, never touch other projects' images.
docker images "$IMEJ" --format '{{.Tag}}' | grep -vxF -e "$FITCARRY_TAG" -e "$(cat PREVIOUS_TAG 2>/dev/null || echo -)" \
  | sed "s/^/$IMEJ:/" | xargs -r docker rmi >/dev/null 2>&1 || true
if ! awam; then
  if [ -n "$lama_tag" ] && [ "$tanpa_undur" = 0 ]; then
    echo "public check failed — rolling back to $lama_tag"; exec bash "$0" --rollback
  fi
  echo "public check failed and there is no previous image — check the certificate/route"; exit 1
fi
echo "tag $FITCARRY_TAG deployed"
[ "$tanpa_undur" = 0 ] || { echo "site is live, but NO rollback image is held (warning above)"; exit 1; }
