#!/bin/sh
# Join the two full-resolution centred studies. No frame interpolation.
set -eu
[ "$#" -eq 3 ] || { echo "Usage: sh scripts/qa/slow.sh VI.mp4 VII.mp4 out.mp4" >&2; exit 2; }
for src in "$1" "$2"; do
  format=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "$src" | sed -n '1s/,*$//p')
  [ "$format" = '960,600,30/1,840' ] || { echo "Unexpected input $src ($format)" >&2; exit 1; }
done
serif=node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff
sans=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
[ -r "$serif" ] || serif=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf
serif=${SERIF:-$serif}
sans=${SANS:-$sans}
title() {
  printf '%s' "setsar=1,pad=1008:710:24:86:color=0x090D0F,
    drawtext=fontfile=$serif:text='$1':x=28+(62-tw)/2:y=47-th/2:fontsize=43:fontcolor=0xF5C190,
    drawbox=x=106:y=47:w=59:h=1:color=0xA4714A:t=fill,
    drawtext=fontfile=$serif:text='$2':x=193:y=47-th/2:fontsize=43:fontcolor=0xF5E9DA"
}
cue() {
  printf '%s' "drawtext=fontfile=$sans:text='$1':x=w-32-tw:y=47-th/2:fontsize=19:fontcolor=0xECC39E:enable='between(n,$2,$3)'"
}
ffmpeg -v error -n -threads 1 -i "$1" -threads 1 -i "$2" -filter_complex_threads 1 -filter_complex "
  [0:v]$(title VI Avant),
    $(cue '01    /    OUVERTURE' 0 209),
    $(cue '02    /    DÉCOMPOSITION' 210 419),
    $(cue '03    /    DÉPLOIEMENT' 420 629),
    $(cue '04    /    CONVERGENCE' 630 839)[a];
  [1:v]$(title VII Après),
    $(cue 'DURÉES ÉGALES     × 0,5' 0 839)[b];
  [a][b]vstack=shortest=1,
    drawbox=x=28:y=710:w=952:h=1:color=0x704D36:t=fill,
    drawtext=fontfile=$sans:text='◆':x=28+952*clip((mod(n\,210)-15)/180\,0\,1)-tw/2:y=710-th/2:fontsize=17:fontcolor=0xF8D1A5[out]" \
  -map '[out]' -an -fps_mode passthrough -threads 2 -c:v libx264 -preset fast -crf 15 \
  -pix_fmt yuv420p -movflags +faststart "$3"
[ "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$3")" = 840 ]
