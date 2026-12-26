#!/bin/sh
# Compare every frame of the two constant-rate 16:9 motion studies, uncropped.
set -eu
if [ "$#" -ne 3 ]; then
  echo "Usage: sh scripts/qa/compare.sh V.mp4 VI.mp4 comparison.mp4" >&2
  exit 2
fi
before=$1
after=$2
output=$3
serif=node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff
sans=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
[ -r "$serif" ] || serif=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf

for file in "$before" "$after"; do
  dimensions=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "$file")
  if [ "$dimensions" != "1280,720,25/1,501" ]; then
    echo "$file: unexpected capture format ($dimensions)" >&2
    exit 1
  fi
done

panel() {
  printf '%s' "settb=1/25,setpts=N,scale=896:504:flags=lanczos,setsar=1,pad=900:600:2:82:color=0x090D0F,
    drawtext=fontfile=$serif:text='$1':x=40+(45-tw)/2:y=47-th/2:fontsize=39:fontcolor=0xEDB480,
    drawbox=x=103:y=47:w=52:h=1:color=0xB67A51:t=fill,
    drawtext=fontfile=$serif:text='$2':x=178:y=47-th/2:fontsize=40:fontcolor=0xF5E9DA,
    drawtext=fontfile=$sans:text='$3':x=w-42-tw:y=47-th/2:fontsize=18:fontcolor=0xE2B893"
}

ffmpeg -v error -n -threads 1 -i "$before" -threads 1 -i "$after" -filter_complex_threads 1 -filter_complex "
  [0:v]$(panel V "Mouvement organique" "AVANT")[top];
  [1:v]$(panel VI "Le cœur vivant" "APRÈS")[bottom];
  [top][bottom]vstack=inputs=2,
    drawbox=x=42:y=599:w=816:h=1:color=0x614533:t=fill,
    drawtext=fontfile=$sans:text='◆':x=42+816*n/500-tw/2:y=600-th/2:fontsize=13:fontcolor=0xF5D7B3,
    format=yuv420p[out]" -map '[out]' -an -r 25 -fps_mode cfr -threads 2 -c:v libx264 -preset fast -crf 15 -movflags +faststart "$output"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate -of compact "$output"
