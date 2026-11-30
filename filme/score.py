"""Trilha original do filme: cada nota melódica é um salto de uma cadeia de Markov.

Lê timeline.json, usa amostras reais (Salamander Grand Piano, violino/cello de
tonejs-instruments, pads/coro/celesta FluidR3) e sintetiza os efeitos.
Saída: score.wav (48 kHz, estéreo, float).
"""
import json, math, subprocess, sys, os
import numpy as np
from scipy.signal import fftconvolve, lfilter, butter, sosfilt

SR = 48000
import pathlib
AQUI = pathlib.Path(__file__).resolve().parent
A = str(AQUI / "amostras")
TL = json.load(open(AQUI / "timeline.json"))
T = TL["end"] + 1.0
N = int(T * SR)
rng = np.random.default_rng(7)

BASE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

def midi(name):
    i = 1
    semi = BASE[name[0]]
    if name[i] in "sb#":
        semi += 1 if name[i] in "s#" else -1
        i += 1
    return 12 * (int(name[i:]) + 1) + semi

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()

def make_loop(x, a=0.5, b=2.5, xf=0.35, total=16.0):
    """Estende uma amostra curta num sustain em laço com crossfade (pads/coro/cello)."""
    a_i, b_i, xf_i = int(a * SR), int(b * SR), int(xf * SR)
    b_i = min(b_i, len(x) - 1)
    seg = x[a_i:b_i]
    out = [x[:b_i]]
    L = int(total * SR)
    cur = b_i
    fade_in = np.linspace(0, 1, xf_i)[:, None]
    while cur < L:
        piece = seg.copy()
        prev = out[-1]
        # crossfade cauda anterior com início do novo pedaço
        prev[-xf_i:] = prev[-xf_i:] * (1 - fade_in) + piece[:xf_i] * fade_in
        out.append(piece[xf_i:])
        cur += len(piece) - xf_i
    return np.concatenate(out)[:L]

class Sampler:
    def __init__(self, folder, loop=None, gain=1.0):
        self.s = {}
        for f in os.listdir(folder):
            if f.endswith(".mp3"):
                x = load(os.path.join(folder, f))
                pk = np.max(np.abs(x)) + 1e-9
                x = x / pk
                if loop:
                    x = make_loop(x, *loop)
                self.s[midi(f[:-4])] = x
        self.keys = np.array(sorted(self.s))
        self.gain = gain

    def render(self, note, dur, vel=0.7, attack=0.004, release=0.8, bright=1.0):
        m = midi(note) if isinstance(note, str) else note
        k = self.keys[np.argmin(np.abs(self.keys - m))]
        src = self.s[int(k)]
        r = 2 ** ((m - k) / 12)
        n_out = int((dur + release) * SR)
        idx = np.arange(n_out) * r
        idx = idx[idx < len(src) - 1]
        y = np.empty((len(idx), 2), np.float32)
        for c in range(2):
            y[:, c] = np.interp(idx, np.arange(len(src)), src[:, c])
        env = np.ones(len(y), np.float32)
        a = max(1, int(attack * SR))
        env[:a] = np.linspace(0, 1, a)
        d = int(dur * SR)
        if d < len(y):
            tail = np.arange(len(y) - d) / SR
            env[d:] = np.exp(-tail / (release / 4.6))
        y *= env[:, None]
        # brilho dependente da velocidade (passa-baixa de 1 polo)
        cutoff = 900 + 9000 * (vel ** 1.3) * bright
        alpha = 1 - math.exp(-2 * math.pi * cutoff / SR)
        y = lfilter([alpha], [1, alpha - 1], y, axis=0).astype(np.float32)
        return y * (vel ** 1.6) * self.gain

print("carregando amostras…", file=sys.stderr)
piano = Sampler(f"{A}/piano", gain=0.9)
violin = Sampler(f"{A}/violin", gain=0.55)
cello = Sampler(f"{A}/cello", loop=(0.6, 2.6, 0.4, 14.0), gain=0.6)
pad = Sampler(f"{A}/pad", loop=(0.6, 2.8, 0.5, 16.0), gain=0.35)
choir = Sampler(f"{A}/choir", loop=(0.7, 2.8, 0.5, 18.0), gain=0.32)
celesta = Sampler(f"{A}/celesta", gain=0.35)

stems = {k: np.zeros((N, 2), np.float32) for k in ["piano", "keys", "strings", "pad", "choir", "cel", "sfx", "amb"]}

def put(stem, t, y, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= N:
        return
    y = y[: N - i]
    l = math.cos((pan + 1) * math.pi / 4) * math.sqrt(2)
    r = math.sin((pan + 1) * math.pi / 4) * math.sqrt(2)
    stems[stem][i:i + len(y), 0] += y[:, 0] * l * gain
    stems[stem][i:i + len(y), 1] += y[:, 1] * r * gain

# ------------------------------------------------------------------ harmonia
VOICING = {
    "C": (["C2", "G2"], ["E3", "G3", "C4", "E4"], ["C", "E", "G"]),
    "Am": (["A1", "E2"], ["E3", "A3", "C4", "E4"], ["A", "C", "E"]),
    "F": (["F1", "C2"], ["F3", "A3", "C4", "F4"], ["F", "A", "C"]),
    "G": (["G1", "D2"], ["D3", "G3", "B3", "D4"], ["G", "B", "D"]),
    "F/G": (["G1", "D2"], ["F3", "A3", "C4", "F4"], ["F", "A", "C"]),
}
BAR = TL["bar"]; BEAT = TL["beat"]
chords = TL["chords"]

def sec_level(t):
    """Intensidade geral por trecho (0..1), guia de dinâmica."""
    pts = [(0, .15), (9, .3), (15, .4), (21, .5), (27, .45), (30, .5), (36, .55), (39, .6), (45, .75), (50.9, 1.0),
           (51, .95), (54, .85), (57, .7), (60, .75), (66, .5), (72, .2)]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t0 <= t < t1:
            return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
    return .2

for b, ch in enumerate(chords):
    t = b * BAR
    lv = sec_level(t)
    bass, mid, _ = VOICING[ch]
    if b >= 1:
        for n in bass:
            put("keys", t, piano.render(n, BAR * 0.95, vel=0.32 + 0.25 * lv, release=1.6), pan=-0.15)
    # pad a partir do compasso 2
    if b >= 1:
        for n in mid:
            put("pad", t, pad.render(n, BAR + 0.2, vel=0.5 + 0.4 * lv, attack=0.6, release=1.5), pan=rng.uniform(-.4, .4))
    # cello do compasso 4 (Hermes) em diante
    if b >= 3:
        root = bass[0]
        cn = midi(root) + 12
        put("strings", t, cello.render(cn, BAR + 0.1, vel=0.45 + 0.45 * lv, attack=0.35, release=1.2), pan=-0.35)
    # arpejos suaves (Stanford e Terra)
    if 11 <= b <= 16:
        tones = mid[1:] + [mid[1][:-1] + str(int(mid[1][-1]) + 1)]
        for k in range(8):
            n = tones[k % len(tones)]
            put("keys", t + k * BEAT / 2, piano.render(n, BEAT * 0.9, vel=0.18 + 0.18 * lv, release=0.9), pan=0.25 * math.sin(k))

# ------------------------------------------------------------------ M1: saltos da constelação
m1 = TL["m1"]
put("piano", m1["appear"], piano.render(m1["notes"][m1["start"]], 1.8, vel=0.5, release=2.0))
for h in m1["hops"]:
    x = m1["points"][h["to"]][0]
    put("piano", h["t"], piano.render(m1["notes"][h["to"]], 1.3, vel=0.52 + 0.08 * math.sin(h["t"]), release=1.8),
        pan=(x - 960) / 1400)

# ------------------------------------------------------------------ Hermes: tema lento
for t, n, v in [(9.0, "E5", .45), (10.5, "D5", .38), (11.25, "C5", .42), (12.75, "A4", .40), (13.5, "G4", .35)]:
    put("piano", t, piano.render(n, 1.6, vel=v, release=2.2), pan=0.1)
put("strings", 12.0, violin.render("E5", 2.9, vel=0.35, attack=0.8, release=1.0), pan=0.3)

# São Petersburgo
for t, n, v in [(15.0, "C5", .42), (15.75, "E5", .45), (17.25, "D5", .40), (18.0, "C5", .38), (18.75, "A4", .4), (19.5, "C5", .36)]:
    put("piano", t, piano.render(n, 1.4, vel=v, release=2.0), pan=-0.1)
put("strings", 18.0, violin.render("A4", 2.8, vel=0.32, attack=0.7, release=1.2), pan=0.3)

# ------------------------------------------------------------------ Onegin: a cadeia vogal/consoante tocada
for mk in TL["onegin"]["marks"]:
    if mk["musical"]:
        n = "G5" if mk["v"] else "E5"
        put("piano", mk["t"], piano.render(n, 0.25, vel=0.42 if mk["v"] else 0.34, release=0.6), pan=0.35 if mk["v"] else -0.35)

# diagrama V⇄C: motivo alternado aterrissando
for t, n in [(27.0, "G5"), (27.375, "E5"), (27.75, "G5"), (28.5, "C5"), (29.25, "E5")]:
    put("piano", t, piano.render(n, 1.0, vel=0.42, release=1.6))
put("strings", 27.0, violin.render("C5", 2.8, vel=0.4, attack=0.5, release=1.0), pan=0.3)

# Stanford
for t, n, v in [(30.0, "E5", .45), (30.75, "G5", .42), (31.5, "A5", .4), (32.25, "G5", .38), (33.0, "E5", .36)]:
    put("piano", t, piano.render(n, 1.2, vel=v, release=1.8), pan=0.1)

# teia
web = TL["web"]
for h in web["hops"]:
    x = web["pages"][h["to"]]["x"]
    put("piano", h["t"], piano.render(web["notes"][h["to"]], 0.6, vel=0.46, release=1.2), pan=(x - 960) / 1300)

# ------------------------------------------------------------------ Terra
earth = TL["earth"]
for k, ev in enumerate(earth["arcs"]):
    if k % 5 == 0:
        n = ["C6", "E6", "G6", "A6", "D6", "C7"][k // 5 % 6]
        put("cel", ev["t"], celesta.render(n, 0.5, vel=0.35, release=1.4), pan=rng.uniform(-.7, .7))
for h in earth["hops"]:
    dt = h["dt"]
    vel = {0.375: .48, 0.1875: .40, 0.09375: .31, 0.046875: .24}.get(round(dt, 6), .3)
    lon = earth["cities"][h["to"]][2]
    n = earth["notes"][h["to"]]
    y = piano.render(n, max(dt * 1.5, 0.12), vel=vel, release=0.9 if dt > .1 else 0.6)
    put("piano", h["t"], y, pan=max(-.9, min(.9, (lon + 30) / 70)))
    if dt <= 0.1:  # eco estéreo para o brilho
        put("piano", h["t"] + 0.1875, y * 0.35, pan=-max(-.9, min(.9, (lon + 30) / 70)))

# violino: linha longa da Terra até o título
VLN = [(39.0, "E5", 3.0), (42.0, "F5", 1.5), (43.5, "A5", 1.5), (45.0, "G5", 3.0), (48.0, "B5", 1.5), (49.5, "D6", 1.5),
       (51.0, "C6", 3.0), (54.0, "E6", 3.0), (57.0, "C6", 1.5), (58.5, "D6", 1.5), (60.0, "C6", 6.0)]
for t, n, d in VLN:
    lv = sec_level(t)
    put("strings", t, violin.render(n, d, vel=0.35 + 0.45 * lv, attack=0.25, release=1.4), pan=0.3)
    put("strings", t, violin.render(midi(n) - 12, d, vel=0.25 + 0.35 * lv, attack=0.35, release=1.4), pan=-0.3)

# ------------------------------------------------------------------ equilíbrio: notas desacelerando até a tônica
desc = ["E6", "D6", "C6", "A5", "G5", "E5", "D5", "C5", "A4", "G4", "E4", "D4"]
eh = TL["equil"]["hops"]
for k, t in enumerate(eh):
    n = desc[min(k, len(desc) - 1)]
    put("piano", t, piano.render(n, 0.9, vel=0.42 - 0.012 * k, release=1.6), pan=0.4 * math.sin(k * 1.7))
teq = TL["equil"]["equation"]
for n in ["C3", "G3", "E4", "G4", "C5"]:
    put("piano", teq, piano.render(n, 3.0, vel=0.5, release=3.0))
for n in ["C4", "E4", "G4", "C5"]:
    put("choir", teq - 0.3, choir.render(n, 5.8, vel=0.75, attack=1.2, release=2.5), pan=rng.uniform(-.5, .5))
for k, n in enumerate(["C6", "E6", "G6", "C7"]):
    put("cel", teq + 0.1 + k * 0.1875, celesta.render(n, 0.6, vel=0.4, release=1.6), pan=-0.5 + k / 3)

# ------------------------------------------------------------------ título
tdot = TL["title"]["dot"]
for n in ["C2", "G2", "E3", "G3", "C4"]:
    put("piano", 60.0, piano.render(n, 6.0, vel=0.5, release=5.0))
put("piano", 60.75, piano.render("E5", 1.5, vel=0.42, release=3.0))
put("piano", tdot, piano.render("C5", 3.5, vel=0.55, release=4.5))
put("piano", tdot, piano.render("C6", 3.5, vel=0.4, release=4.5))
put("cel", tdot, celesta.render("C7", 1.0, vel=0.35, release=2.5))
for t, n in [(63.75, "G4"), (64.5, "A4"), (66.0, "C5"), (66.0, "E4"), (66.0, "G3")]:
    put("piano", t, piano.render(n, 4.0, vel=0.36, release=4.5))
for n in ["C4", "G4", "E5"]:
    put("choir", 60.0, choir.render(n, 9.0, vel=0.55, attack=1.5, release=3.0), pan=rng.uniform(-.5, .5))
for n in ["C3", "G3", "E4", "C5"]:
    put("pad", 60.0, pad.render(n, 9.0, vel=0.7, attack=1.0, release=3.0))
put("strings", 60.0, cello.render("C3", 8.0, vel=0.7, attack=0.6, release=3.0), pan=-0.3)

# ------------------------------------------------------------------ efeitos sintetizados
def noise(n):
    return rng.standard_normal(n).astype(np.float32)

def bandsweep(dur, f0, f1, q=1.2, gain=1.0, shape="arch"):
    n = int(dur * SR)
    x = noise(n)
    out = np.zeros(n, np.float32)
    blk = 512
    for s in range(0, n, blk):
        fr = s / n
        f = f0 * (f1 / f0) ** fr
        lo, hi = max(20, f / (1 + 1 / q)), min(SR / 2 - 100, f * (1 + 1 / q))
        sos = butter(2, [lo, hi], btype="band", fs=SR, output="sos")
        out[s:s + blk] = sosfilt(sos, x[max(0, s - 2048):s + blk])[-len(x[s:s + blk]):]
    tt = np.linspace(0, 1, n)
    env = np.sin(np.pi * tt) ** 2 if shape == "arch" else (tt ** 2.2 if shape == "rise" else np.exp(-tt * 6))
    y = out * env * gain
    return np.stack([y, y * 0.92], 1)

def whoosh(t, dur=1.2, f0=200, f1=2400, gain=0.5, pan=0.0):
    put("sfx", t - dur * 0.6, bandsweep(dur, f0, f1, 1.0, gain), pan=pan)

def boom(t, gain=0.9, f0=52, f1=34, dur=2.6):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (tt / dur)) / SR
    y = np.sin(ph) * np.exp(-tt / (dur / 4)) * gain
    y += sosfilt(butter(2, 180, fs=SR, output="sos"), noise(n)) * np.exp(-tt * 9) * gain * 0.6
    put("sfx", t, np.stack([y, y], 1).astype(np.float32))

def tick(t, gain=0.25, bright=4500):
    n = int(0.03 * SR)
    tt = np.arange(n) / SR
    y = sosfilt(butter(2, [bright, min(14000, bright * 2.4)], btype="band", fs=SR, output="sos"), noise(n)) * np.exp(-tt * 260)
    y += np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt * 400) * 0.25
    put("sfx", t, np.stack([y, y * 0.9], 1).astype(np.float32) * gain, pan=rng.uniform(-.25, .25))

def scribble(t0, t1, gain=0.18):
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sosfilt(butter(2, [2200, 7000], btype="band", fs=SR, output="sos"), noise(n))
    am = 0.5 + 0.5 * np.sin(2 * np.pi * 23 * tt + 3 * np.sin(2 * np.pi * 3 * tt))
    env = np.minimum(1, tt / 0.08) * np.minimum(1, (tt[::-1]) / 0.15)
    y = x * am * env * gain
    put("sfx", t0, np.stack([y, y * 0.95], 1).astype(np.float32))

def rustle(t, dur=0.9, gain=0.22):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    x = sosfilt(butter(2, [700, 6000], btype="band", fs=SR, output="sos"), noise(n))
    grains = (rng.random(n) < 0.004).astype(np.float32)
    grains = np.convolve(grains, np.exp(-np.arange(400) / 60), mode="same")
    y = x * (0.3 + grains) * np.sin(np.pi * tt / dur) ** 2 * gain
    put("sfx", t, np.stack([y, y * 0.9], 1).astype(np.float32))

def riser(t0, t1, gain=0.35):
    put("sfx", t0, bandsweep(t1 - t0, 300, 7000, 0.9, gain, "rise"))
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    f = 110 * (4 ** (tt / (t1 - t0)))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * (tt / (t1 - t0)) ** 3 * gain * 0.25
    put("sfx", t0, np.stack([y, y], 1).astype(np.float32))

def ambience(t0, t1, lp=500, gain=0.05, mod=0.2):
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sosfilt(butter(2, lp, fs=SR, output="sos"), noise(n))
    env = np.minimum(1, tt / 1.0) * np.minimum(1, tt[::-1] / 1.0) * (0.7 + 0.3 * np.sin(2 * np.pi * mod * tt))
    xr = sosfilt(butter(2, lp, fs=SR, output="sos"), noise(n))
    put("amb", t0, np.stack([x * env * gain, xr * env * gain], 1).astype(np.float32))

# transições
whoosh(9.0, 1.4, 120, 1800, 0.45); boom(9.0, 0.45)
whoosh(15.0, 1.1, 300, 4200, 0.30)
rustle(20.7, 1.1, 0.26)
whoosh(30.0, 1.2, 250, 3800, 0.32)
rustle(33.6, 0.8, 0.18)
whoosh(39.0, 1.8, 80, 1500, 0.5, 0.0); boom(39.0, 0.6, 48, 30, 3.5)
riser(46.5, 51.0, 0.38)
boom(51.0, 1.0, 55, 28, 3.8); whoosh(51.0, 0.9, 3000, 300, 0.35)
whoosh(60.0, 1.6, 400, 1600, 0.22)
boom(60.0, 0.35, 44, 32, 4.0)

# lápis em cada letra
for mk in TL["onegin"]["marks"]:
    tick(mk["t"], 0.22 if mk["musical"] else 0.12, 3800 if mk["v"] else 5200)
scribble(27.0, 27.8, 0.2)
# o ponto aparece / pousa
for h in TL["m1"]["hops"]:
    tick(h["t"] - 0.01, 0.06, 2500)
tick(tdot, 0.12, 2200)

# ambiências
ambience(9.0, 15.2, 700, 0.045, 0.15)     # vento quente
ambience(15.0, 21.2, 1200, 0.035, 0.35)   # cidade, água
ambience(39.0, 51.2, 160, 0.07, 0.08)     # órbita: rumor grave

# ------------------------------------------------------------------ reverb e mix
def make_ir(dur=3.2, predelay=0.022, damp=0.6):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    ir = np.zeros((n, 2), np.float32)
    for c in range(2):
        x = noise(n) * np.exp(-tt / (dur / 6.9))
        # amortecimento progressivo (agudos somem antes)
        lo = sosfilt(butter(1, 2500, fs=SR, output="sos"), x)
        mix = np.clip(tt / (dur * damp), 0, 1)
        ir[:, c] = x * (1 - mix) + lo * mix
    pd = int(predelay * SR)
    ir = np.concatenate([np.zeros((pd, 2), np.float32), ir])
    # primeiras reflexões
    for k, (d, g) in enumerate([(0.011, .5), (0.019, .35), (0.027, .3), (0.041, .22)]):
        ir[int(d * SR), k % 2] += g
    return ir / np.sqrt(np.sum(ir ** 2) / 2)

if os.environ.get("STEMS"):
    np.savez(str(AQUI / "stems.npz"), **stems)
print("reverb…", file=sys.stderr)
ir = make_ir()
send = {"piano": .32, "keys": .38, "strings": .42, "pad": .35, "choir": .5, "cel": .55, "sfx": .18, "amb": .0}
level = {"piano": 1.0, "keys": 0.75, "strings": 0.8, "pad": 0.55, "choir": 0.6, "cel": 0.7, "sfx": 0.9, "amb": 1.0}
dry = np.zeros((N, 2), np.float32)
wet_in = np.zeros((N, 2), np.float32)
for k, x in stems.items():
    dry += x * level[k]
    wet_in += x * level[k] * send[k]
wet = np.stack([fftconvolve(wet_in[:, c], ir[:, c])[:N] for c in range(2)], 1) * 0.42
mix = dry + wet

# passa-altas suave e compressão leve
mix = sosfilt(butter(2, 28, btype="high", fs=SR, output="sos"), mix, axis=0)
env = np.sqrt(np.convolve((mix ** 2).mean(1), np.ones(2400) / 2400, mode="same") + 1e-12)
thr = 0.12
gain = np.where(env > thr, (thr / env) ** 0.35, 1.0)
gain = np.convolve(gain, np.ones(1200) / 1200, mode="same")
mix = mix * gain[:, None]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
# fade final
fade = np.ones(N, np.float32)
f0, f1 = int(70.0 * SR), int(72.6 * SR)
fade[f0:f1] = np.linspace(1, 0, f1 - f0) ** 1.5
fade[f1:] = 0
mix *= fade[:, None]
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.89
mix = mix[: int(72.0 * SR)]

import wave
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
with wave.open(str(AQUI / "trilha.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("ok", mix.shape, file=sys.stderr)
