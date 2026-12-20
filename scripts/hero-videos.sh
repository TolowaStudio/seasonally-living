#!/usr/bin/env bash
# Living heroes (SL-134): writes the web cuts of one hero loop into public/hero/video/.
#   scripts/hero-videos.sh <master.mp4> <slug> [phone-crop-x]
#     master        1280x720 silent master loop
#     slug          output name, e.g. hot-tub-steam -> public/hero/video/hot-tub-steam-{1280,phone}.{webm,mp4}
#     phone-crop-x  where the 9:16 phone crop sits across the frame, 0 (left) .. 1 (right); default 0.5
# Each cut is re-encoded at a higher CRF until it fits its budget (src/lib/hero-video.ts: HERO_VIDEO_BUDGET):
# desktop <= 1.2 MB, phone <= 500 KB. Audio is always stripped. Needs ffmpeg with libvpx-vp9 and libx264.
set -euo pipefail
in=${1:?usage: hero-videos.sh <master.mp4> <slug> [phone-crop-x]}
slug=${2:?usage: hero-videos.sh <master.mp4> <slug> [phone-crop-x]}
cx=${3:-0.5}
# HERO_VIDEO_OUT redirects output (scripts/verify-sl-134-transcode.mjs writes a fixture to a temp dir).
out="${HERO_VIDEO_OUT:-$(cd "$(dirname "$0")/.." && pwd)/public/hero/video}"
mkdir -p "$out"
DESK_MAX=$((${HERO_VIDEO_DESK_MAX:-1258291}))   # 1.2 MiB (override only for the CI fixture)
PHONE_MAX=$((${HERO_VIDEO_PHONE_MAX:-512000}))  # 500 KiB

desk_vf="scale=1280:720:flags=lanczos,format=yuv420p"
# 9:16 crop of the full height, then even dimensions.
phone_vf="crop=trunc(ih*9/16/2)*2:ih:(iw-trunc(ih*9/16/2)*2)*${cx}:0,format=yuv420p"

size() { stat -c %s "$1" 2>/dev/null || stat -f %z "$1"; }

encode() { # <vf> <max-bytes> <file> <codec: webm|mp4>
  local vf=$1 max=$2 file=$3 kind=$4 crf top
  # CRF ceilings differ: libvpx-vp9 goes to 63, libx264 to 51.
  if [ "$kind" = webm ]; then crf=34; top=63; else crf=26; top=51; fi
  while :; do
    if [ "$kind" = webm ]; then
      ffmpeg -loglevel error -y -i "$in" -an -vf "$vf" -c:v libvpx-vp9 -crf "$crf" -b:v 0 -row-mt 1 -deadline good -cpu-used 1 "$file"
    else
      ffmpeg -loglevel error -y -i "$in" -an -vf "$vf" -c:v libx264 -preset slow -crf "$crf" -profile:v high -movflags +faststart "$file"
    fi
    local n; n=$(size "$file")
    if [ "$n" -le "$max" ]; then printf '%-40s %7d KB (crf %s)\n' "$(basename "$file")" $((n / 1024)) "$crf"; return; fi
    crf=$((crf + 2))
    if [ "$crf" -gt "$top" ]; then echo "$file: cannot fit $max bytes" >&2; exit 1; fi
  done
}

encode "$desk_vf"  "$DESK_MAX"  "$out/$slug-1280.webm"  webm
encode "$desk_vf"  "$DESK_MAX"  "$out/$slug-1280.mp4"   mp4
encode "$phone_vf" "$PHONE_MAX" "$out/$slug-phone.webm" webm
encode "$phone_vf" "$PHONE_MAX" "$out/$slug-phone.mp4"  mp4
