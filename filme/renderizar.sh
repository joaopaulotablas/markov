#!/usr/bin/env bash
# Gera o filme de abertura do zero: linha do tempo -> trilha -> quadros -> vídeo final.
# Requisitos: Python 3 (numpy, scipy, playwright), ffmpeg e Chrome/Chromium (playwright install chromium).
set -e
cd "$(dirname "$0")"
[ -d amostras/piano ] || ./baixar_amostras.sh
python timeline.py                      # timeline.json: cada salto, letra e corte numa batida (80 BPM)
python score.py                         # trilha.wav: melodia sorteada pela própria cadeia de Markov
mkdir -p trechos
for r in "0 9 c01" "9 15 c02" "15 21 c03" "21 30 c04" "30 39 c05" "39 51 c06" "51 60 c07" "60 72 c08"; do
  set -- $r; [ -f trechos/$3.mp4 ] || python capturar.py chunk $1 $2 trechos/$3.mp4
done
ls trechos/*.mp4 | sed "s/^/file '/; s/$/'/" > trechos/lista.txt
ffmpeg -v error -y -f concat -safe 0 -i trechos/lista.txt -c copy trechos/junto.mp4
ffmpeg -v error -y -i trilha.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 trilha_norm.wav
ffmpeg -v error -y -i trechos/junto.mp4 -c:v libx264 -preset slow -tune film -b:v 1850k -pass 1 -passlogfile trechos/x264 -an -f null /dev/null
ffmpeg -v error -y -i trechos/junto.mp4 -i trilha_norm.wav -map 0:v -map 1:a -c:v libx264 -preset slow -tune film -b:v 1850k -maxrate 3500k -bufsize 7000k \
  -pass 2 -passlogfile trechos/x264 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart -shortest abertura.mp4
echo "pronto: filme/abertura.mp4 (copie para apresentacao/media/abertura.mp4)"
