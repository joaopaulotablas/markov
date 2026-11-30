#!/usr/bin/env bash
# Baixa as amostras de instrumentos usadas pela trilha (score.py) para filme/amostras/.
# Piano: Salamander Grand Piano (Alexander Holm, CC BY 3.0) via Tonejs/audio
# Violino e cello: nbrosowsky/tonejs-instruments · Pad, coro, celesta: FluidR3 GM (MIT) via gleitz/midi-js-soundfonts
set -e
cd "$(dirname "$0")"; mkdir -p amostras/{piano,cello,violin,pad,choir,celesta}
R=https://raw.githubusercontent.com/Tonejs/audio/master/salamander
for n in A0 C1 Ds1 Fs1 A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6 Ds6 Fs6 A6 C7; do curl -sfo amostras/piano/$n.mp3 $R/$n.mp3; done
T=https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/master/samples
for n in A2 C2 C3 E2 E3 G2 G3 A3 C4 E4 G4 A4 C5 D3 D4 F3 F4 B3 B4 As2 As3 Cs3 Cs4 Ds3 Ds4 Fs3 Fs4 Gs3 Gs4; do curl -sfo amostras/cello/$n.mp3 $T/cello/$n.mp3 || true; done
for n in A3 C4 E4 G4 A4 C5 E5 G5 A5 C6 E6 G6 A6 C7; do curl -sfo amostras/violin/$n.mp3 $T/violin/$n.mp3 || true; done
F=https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM
for n in C2 E2 G2 C3 E3 G3 C4 E4 G4 C5 E5 G5 A2 A3 A4 F2 F3 F4 D3 D4 B2 B3; do curl -sfo amostras/pad/$n.mp3 $F/pad_2_warm-mp3/$n.mp3; curl -sfo amostras/choir/$n.mp3 $F/choir_aahs-mp3/$n.mp3; done
for n in C5 E5 G5 C6 E6 G6 A5 A6 D6 C7; do curl -sfo amostras/celesta/$n.mp3 $F/celesta-mp3/$n.mp3; done
echo "amostras prontas em filme/amostras/"
