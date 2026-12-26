#!/bin/sh
# Stack two complete 840 x 526 captures from scripts/qa/passages.py.
# Keep the original frame size and timing. Both tracks share one playhead.
set -eu
if [ "$#" -ne 3 ]; then
  echo "Usage: sh scripts/qa/passages.sh before after comparison.mp4" >&2
  exit 2
fi
before=$1
after=$2
output=$3
# Set PREVIEW_FRAMES for a short test using the beginning of both captures.
frames=${PREVIEW_FRAMES:-630}
case "$frames" in
  ""|*[!0-9]*) echo "Invalid frame count" >&2; exit 2;;
esac
[ "$frames" -gt 0 ] && [ "$frames" -le 630 ] || exit 2

for dir in "$before" "$after"; do
  [ -r "$dir/report.json" ] || { echo "Missing capture report in $dir" >&2; exit 1; }
  size=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$dir/0000.jpg")
  [ "$size" = "840,526" ] || { echo "$dir: expected 840 × 526 desktop images" >&2; exit 1; }
  # Catch gaps before encoding. A missed frame would silently offset a comparison.
  awk -v n="$frames" 'BEGIN { for (i=0;i<n;i++) printf "%04d.jpg\n",i }' |
  while IFS= read -r frame; do
    [ -s "$dir/$frame" ] || { echo "Missing $dir/$frame" >&2; exit 1; }
  done
done
serif=node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff
sans=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
[ -r "$serif" ] || serif=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf
serif=${SERIF:-$serif}
sans=${SANS:-$sans}
[ -r "$serif" ] && [ -r "$sans" ] || { echo "Specify SERIF and SANS font paths" >&2; exit 1; }

panel() {
  printf '%s' "setsar=1,scale=in_range=full:out_range=limited,format=yuv420p,
    pad=896:640:28:86:color=0x090D0F,
    drawtext=fontfile=$serif:text='$1':x=28+(58-tw)/2:y=44-th/2:fontsize=39:fontcolor=0xF5C190,
    drawbox=x=101:y=44:w=49:h=1:color=0xA4714A:t=fill,
    drawtext=fontfile=$serif:text='$2':x=171:y=44-th/2:fontsize=39:fontcolor=0xF5E9DA"
}
# The labels change on the same frame as the corresponding mouse-up event.
cue() {
  printf '%s' "drawtext=fontfile=$sans:text='$1':x=w-28-tw:y=44-th/2:fontsize=16:fontcolor=0xECC39E:enable='between(n,$2,$3)'"
}
ticks=""
for pos in 27 165 270 378 502; do
  ticks="${ticks}drawbox=x=27+840*$pos/629:y=636:w=2:h=9:color=0xB37A51:t=fill,"
done
ffmpeg -v error -n -threads 1 -framerate 30 -start_number 0 -i "$before/%04d.jpg" \
  -threads 1 -framerate 30 -start_number 0 -i "$after/%04d.jpg" -filter_complex_threads 1 -filter_complex "
    [0:v]$(panel VI Avant),
      $(cue 'ÉVEIL' 0 26),
      $(cue 'DÉPLOIEMENT' 27 164),
      $(cue 'WORK' 165 269),
      $(cue 'RETOUR AU RÉSEAU' 270 377),
      $(cue 'CONTACT' 378 501),
      $(cue 'RETOUR AU RÉSEAU' 502 629)[a];
    [1:v]$(panel VII Après),
      drawtext=fontfile=$sans:text='THE COGNITIVE CORE':x=w-28-tw:y=44-th/2:fontsize=16:fontcolor=0xC6AD95[b];
    [a][b]vstack=inputs=2:shortest=1,
      drawbox=x=28:y=640:w=840:h=1:color=0x704D36:t=fill,
      ${ticks}
      drawtext=fontfile=$sans:text='◆':x=28+840*n/629-tw/2:y=640-th/2:fontsize=15:fontcolor=0xF8D1A5[out]" \
  -map '[out]' -an -frames:v "$frames" -fps_mode passthrough -threads 2 -c:v libx264 \
  -preset fast -crf 15 -pix_fmt yuv420p -movflags +faststart "$output"
count=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$output")
[ "$count" = "$frames" ] || { echo "Encoded $count of $frames frames" >&2; exit 1; }
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate -of compact "$output"
