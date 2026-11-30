"""Linha do tempo única do filme de abertura.

Gera timeline.json, lido pelo renderizador (film.html) e pela trilha (score.py),
para que cada salto, letra marcada e corte caia exatamente na mesma batida.
80 BPM: batida = 0,75 s; compasso (4/4) = 3 s; 24 compassos = 72 s.
"""
import json, math, random

BPM = 80
BEAT = 60 / BPM
BAR = 4 * BEAT
T_END = 72.0

# ---------------------------------------------------------------- cenas
SCENES = [
    ("passo",     0.0,  9.0),
    ("hermes",    9.0, 15.0),
    ("spb",      15.0, 21.0),
    ("onegin",   21.0, 30.0),
    ("stanford", 30.0, 33.75),
    ("web",      33.75, 39.0),
    ("earth",    39.0, 51.0),
    ("equil",    51.0, 60.0),
    ("title",    60.0, 72.0),
]

# ---------------------------------------------------------------- legendas
# (texto, entra, sai, estilo)
CAPTIONS = [
    ("Dado onde você está agora,", 1.50, 8.30, "ivory-l1"),
    ("qual é o próximo passo?", 4.50, 8.30, "ivory-l2"),
    ("Hermes, o mensageiro dos deuses,", 9.75, 14.40, "dark-l1"),
    ("ia de destino em destino, sem olhar para trás.", 11.25, 14.40, "dark-l2"),
    ("São Petersburgo, 1913.", 15.75, 20.40, "photo-l1"),
    ("Andrei Markov abre um poema de Púchkin.", 17.25, 20.40, "photo-l2"),
    ("20.000 letras, contadas à mão.", 22.50, 26.60, "page"),
    ("A próxima letra depende só da letra atual.", 28.00, 29.70, "ink"),
    ("Stanford, 1998.", 30.75, 33.40, "photo-l1"),
    ("Larry Page e Sergey Brin olham para os links.", 31.90, 33.40, "photo-l2"),
    ("Cada link é um voto,", 34.10, 38.40, "web-l1"),
    ("e o voto de quem é muito citado vale mais.", 35.60, 38.40, "web-l2"),
    ("Hoje, bilhões de páginas.", 40.50, 45.20, "night"),
    ("Milhões de passos ao acaso.", 45.75, 50.20, "night"),
    ("Até que tudo se aquieta num único equilíbrio.", 51.75, 58.60, "ivory-top"),
    ("Esse equilíbrio é o PageRank.", 56.25, 58.60, "ivory-under"),
]

rng = random.Random(1913)

# ---------------------------------------------------------------- M1: constelação de estados
CONST = [  # (x, y) no quadro 1920x1080
    (520, 700), (700, 640), (860, 735), (1020, 655), (1180, 745), (1330, 660), (1460, 720)
]
CONST_EDGES = {0: [1, 2], 1: [0, 2, 3], 2: [1, 3, 0], 3: [2, 4, 1, 5], 4: [3, 5], 5: [4, 6, 3], 6: [5, 4]}
CONST_NOTES = ["G4", "A4", "C5", "D5", "E5", "G5", "A5"]

def walk(edges, start, n, r, avoid_back=True):
    seq = [start]
    for _ in range(n):
        cur = seq[-1]
        opts = edges[cur][:]
        if avoid_back and len(seq) > 1 and len(opts) > 1 and seq[-2] in opts and r.random() < 0.7:
            opts.remove(seq[-2])
        seq.append(r.choice(opts))
    return seq

m1_seq = walk(CONST_EDGES, 2, 10, rng)
m1_hops = []
for k in range(1, 11):          # saltos aterrissam nas batidas 2..11
    m1_hops.append({"t": round(0.75 + k * BEAT, 4), "from": m1_seq[k - 1], "to": m1_seq[k]})

# ---------------------------------------------------------------- M2c: Onegin
ONEGIN = """Мой дядя самых честных правил,
Когда не в шутку занемог,
Он уважать себя заставил
И лучше выдумать не мог.
Его пример другим наука;
Но, боже мой, какая скука
С больным сидеть и день и ночь,
Не отходя ни шагу прочь!
Какое низкое коварство
Полуживого забавлять,
Ему подушки поправлять,
Печально подносить лекарство,
Вздыхать и думать про себя:
Когда же чёрт возьмёт тебя!"""
VOW = set("аеёиоуыэюяАЕЁИОУЫЭЮЯ")
letters = []  # (linha, coluna, vogal?)
for li, line in enumerate(ONEGIN.split("\n")):
    for ci, ch in enumerate(line):
        if ch.isalpha() and ch.lower() not in "ъь":
            letters.append((li, ci, ch in VOW))

marks = []
t = 21.75
for k in range(8):               # colcheias
    marks.append(t); t += BEAT / 2
for k in range(12):              # semicolcheias
    marks.append(t); t += BEAT / 4
musical_marks = len(marks)
# depois: uma marca por quadro até 27.75 (sem nota individual)
fr = 1 / 30
while t < 27.75 - 1e-6:
    marks.append(t); t += fr
onegin_marks = [{"t": round(m, 4), "line": letters[i][0], "col": letters[i][1], "v": letters[i][2], "musical": i < musical_marks}
                for i, m in enumerate(marks) if i < len(letters)]

# ---------------------------------------------------------------- M3: teia de 9 páginas
PAGES = [
    {"name": "enciclopédia", "x": 960, "y": 470},
    {"name": "universidade", "x": 620, "y": 330},
    {"name": "notícias",     "x": 1300, "y": 330},
    {"name": "blog da Ana",  "x": 1500, "y": 600},
    {"name": "fórum",        "x": 1190, "y": 760},
    {"name": "biblioteca",   "x": 420, "y": 590},
    {"name": "loja",         "x": 1610, "y": 820},
    {"name": "wiki",         "x": 730, "y": 760},
    {"name": "portal",       "x": 960, "y": 190},
]
LINKS = {0: [1, 2, 7], 1: [0, 5, 7], 2: [0, 3], 3: [2, 0], 4: [3, 7, 0], 5: [1, 0], 6: [2, 4], 7: [0, 1], 8: [2, 1, 0]}
N = len(PAGES)
alpha = 0.85
pi = [1 / N] * N
for _ in range(500):
    new = [(1 - alpha) / N] * N
    for j, outs in LINKS.items():
        for i in outs:
            new[i] += alpha * pi[j] / len(outs)
    pi = new
s = sum(pi); pi = [p / s for p in pi]

PAGE_NOTES = ["C5", "E4", "G4", "A4", "D5", "C4", "G5", "E5", "A3"]
web_seq = [3]
for _ in range(10):
    cur = web_seq[-1]
    if rng.random() < alpha:
        web_seq.append(rng.choice(LINKS[cur]))
    else:
        web_seq.append(rng.randrange(N))
web_hops = [{"t": round(35.25 + k * BEAT / 2, 4), "from": web_seq[k], "to": web_seq[k + 1]} for k in range(10)]

# ---------------------------------------------------------------- M4: Terra
CITIES = [
    ("São Paulo", -23.55, -46.63), ("Rio de Janeiro", -22.91, -43.17), ("Brasília", -15.79, -47.88),
    ("Recife", -8.05, -34.88), ("Fortaleza", -3.73, -38.52), ("Manaus", -3.12, -60.02),
    ("Belo Horizonte", -19.92, -43.94), ("Porto Alegre", -30.03, -51.23), ("Salvador", -12.97, -38.50),
    ("Buenos Aires", -34.60, -58.38), ("Montevidéu", -34.90, -56.16), ("Santiago", -33.45, -70.67),
    ("Lima", -12.05, -77.04), ("Bogotá", 4.71, -74.07), ("Caracas", 10.48, -66.90),
    ("Cidade do México", 19.43, -99.13), ("Havana", 23.11, -82.37), ("Miami", 25.76, -80.19),
    ("Nova York", 40.71, -74.01), ("Washington", 38.91, -77.04), ("Chicago", 41.88, -87.63),
    ("Toronto", 43.65, -79.38), ("Atlanta", 33.75, -84.39), ("Boston", 42.36, -71.06),
    ("Lisboa", 38.72, -9.14), ("Madri", 40.42, -3.70), ("Paris", 48.86, 2.35), ("Londres", 51.51, -0.13),
    ("Berlim", 52.52, 13.40), ("Roma", 41.90, 12.50), ("Atenas", 37.98, 23.73), ("Casablanca", 33.57, -7.59),
    ("Dakar", 14.72, -17.47), ("Lagos", 6.52, 3.38), ("Acra", 5.60, -0.19), ("Luanda", -8.84, 13.23),
    ("Kinshasa", -4.44, 15.27), ("Joanesburgo", -26.20, 28.05), ("Cairo", 30.04, 31.24), ("Argel", 36.75, 3.06),
    ("Estocolmo", 59.33, 18.07), ("Dublin", 53.35, -6.26),
]

def gc_dist(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[1], a[2], b[1], b[2]))
    d = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * math.asin(min(1, math.sqrt(d)))

nC = len(CITIES)
city_links = {}
for i in range(nC):
    ds = sorted(((gc_dist(CITIES[i], CITIES[j]), j) for j in range(nC) if j != i))
    outs = [j for _, j in ds[:3]]
    far = [j for _, j in ds[8:]]
    outs += rng.sample(far, 1)
    city_links[i] = outs

arcs = set()
for i, outs in city_links.items():
    for j in outs:
        arcs.add((min(i, j), max(i, j)))
arcs = sorted(arcs, key=lambda e: (rng.random()))
arc_events = []
ta, tb = 39.75, 43.5
for k, (i, j) in enumerate(arcs):
    arc_events.append({"t": round(ta + (tb - ta) * k / len(arcs), 4), "a": i, "b": j})

# π das cidades por simulação longa (para os brilhos)
visits = [0] * nC
cur = 0
for _ in range(300000):
    if rng.random() < 0.85:
        cur = rng.choice(city_links[cur])
    else:
        cur = rng.randrange(nC)
    visits[cur] += 1
city_pi = [v / sum(visits) for v in visits]

# saltos acelerando
earth_hops = []
t = 43.5
plan = [(45.75, BEAT / 2), (48.0, BEAT / 4), (50.25, BEAT / 8), (51.0, BEAT / 16)]
cur = 0  # começa em São Paulo
for end, dt in plan:
    while t < end - 1e-6:
        if rng.random() < 0.85:
            nxt = rng.choice(city_links[cur])
        else:
            nxt = rng.randrange(nC)
        earth_hops.append({"t": round(t + dt, 4), "dt": dt, "from": cur, "to": nxt})
        cur = nxt
        t += dt
earth_hops = [h for h in earth_hops if h["t"] <= 51.0 + 1e-6]

# pentatônica de 3 oitavas, cidades ordenadas por longitude -> nota
PENTA = ["C", "D", "E", "G", "A"]
def penta(k, base_oct=4):
    return f"{PENTA[k % 5]}{base_oct + k // 5}"
order = sorted(range(nC), key=lambda i: CITIES[i][2])
city_notes = [None] * nC
for rank, i in enumerate(order):
    city_notes[i] = penta(int(rank * 13 / nC), 4)   # C4..A6

# ---------------------------------------------------------------- M5: equilíbrio
equil_hops = []
t = 51.0
for dt, end in [(BEAT / 4, 52.5), (BEAT / 2, 54.0)]:
    while t < end - 1e-6:
        t += dt
        equil_hops.append(round(t, 4))
EQUATION_T = 54.0
TITLE_DOT_T = 61.5

# ---------------------------------------------------------------- acordes (para a trilha)
CHORDS = ["C", "C", "Am", "F", "G", "Am", "F", "C", "G", "Am", "F", "C", "G", "Am", "F", "C", "G",
          "F", "C", "F/G", "C", "C", "C", "C"]

out = {
    "bpm": BPM, "beat": BEAT, "bar": BAR, "end": T_END,
    "scenes": [{"id": s, "t0": a, "t1": b} for s, a, b in SCENES],
    "captions": [{"text": a, "t0": b, "t1": c, "style": d} for a, b, c, d in CAPTIONS],
    "m1": {"points": CONST, "edges": CONST_EDGES, "notes": CONST_NOTES, "start": m1_seq[0], "appear": 0.75, "hops": m1_hops},
    "onegin": {"text": ONEGIN, "marks": onegin_marks, "counter": {"t0": 21.75, "t1": 27.75, "v": 8638, "c": 11362}},
    "web": {"pages": PAGES, "links": LINKS, "pi": pi, "notes": PAGE_NOTES, "hops": web_hops, "start": web_seq[0]},
    "earth": {"cities": CITIES, "links": city_links, "arcs": arc_events, "pi": city_pi, "hops": earth_hops, "notes": city_notes},
    "equil": {"hops": equil_hops, "equation": EQUATION_T},
    "title": {"dot": TITLE_DOT_T},
    "chords": CHORDS,
}
import pathlib
json.dump(out, open(pathlib.Path(__file__).resolve().parent / "timeline.json", "w"), ensure_ascii=False, indent=1)
print("hops m1", len(m1_hops), "marks", len(onegin_marks), "musical", musical_marks, "web pi", [round(p, 3) for p in pi])
print("arcs", len(arc_events), "earth hops", len(earth_hops), "city pi max", max(city_pi))
