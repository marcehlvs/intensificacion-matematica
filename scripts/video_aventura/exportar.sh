#!/usr/bin/env bash
# Une los tramos y el audio y deja los archivos del sitio en public/video/. Correr desde la raíz del repo.
set -euo pipefail
OUT=salida_video
ls $OUT/tramo_*.mp4 | sed "s|$OUT/|file '|;s|$|'|" > $OUT/lista.txt
ffmpeg -v error -y -f concat -safe 0 -i $OUT/lista.txt -c copy $OUT/mudo.mp4
ffmpeg -v error -y -i $OUT/mudo.mp4 -i $OUT/audio.wav -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 44100 -c:a aac -b:a 192k -shortest $OUT/master.mp4
ffmpeg -v error -y -i $OUT/master.mp4 -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart public/video/aventura-1080.mp4
ffmpeg -v error -y -i $OUT/master.mp4 -vf scale=1280:720:flags=lanczos -c:v libx264 -preset medium -crf 25 -maxrate 700k -bufsize 1400k -pix_fmt yuv420p -c:a aac -b:a 112k -movflags +faststart public/video/aventura.mp4
ffmpeg -v error -y -i $OUT/master.mp4 -vf scale=1280:720:flags=lanczos -c:v libvpx-vp9 -b:v 0 -crf 43 -deadline good -cpu-used 4 -row-mt 1 -c:a libopus -b:a 80k public/video/aventura.webm
ffmpeg -v error -y -i $OUT/master.mp4 -frames:v 1 -vf scale=1280:720 -c:v libwebp -quality 85 public/video/aventura-poster.webp
ffmpeg -v error -y -i $OUT/master.mp4 -frames:v 1 -vf scale=320:180 -c:v libwebp -quality 85 public/video/aventura-thumb.webp
