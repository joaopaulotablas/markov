"""Cadeias de Markov e PageRank: toda a matemática do seminário em Python + NumPy.

Convenção do Anton (seções 9.3, 10.5 e 10.6): COLUNA = estado de origem, LINHA = destino.
Assim cada coluna de uma matriz de transição soma 1 e o passo é x(k+1) = P x(k).

Cada função abaixo corresponde a uma simulação dos slides; os testes em
tests/test_markov.py conferem os números que aparecem na apresentação.
"""
from __future__ import annotations

import math
import re
import unicodedata

import numpy as np

# ---------------------------------------------------------------------------
# Ato 1 · Markov conta letras (1913)
# ---------------------------------------------------------------------------
VOGAIS_RU = set("аеёиоуыэюя")
VOGAIS_PT = set("aeiouáàâãéêíóôõú")


def letras(texto: str, vogais: set[str], ignorar: str = "") -> list[bool]:
    """Sequência de letras do texto: True = vogal, False = consoante.

    Como Markov, descarta espaços e pontuação (e, no russo, os sinais ъ e ь)."""
    out = []
    for ch in texto:
        lo = ch.lower()
        if ch.isalpha() and lo not in ignorar:
            out.append(lo in vogais)
    return out


def contagem_vc(seq: list[bool]) -> dict:
    """Conta transições vogal/consoante entre letras vizinhas e devolve as chances."""
    c = {"VV": 0, "VC": 0, "CV": 0, "CC": 0}
    for a, b in zip(seq, seq[1:]):
        c[("V" if a else "C") + ("V" if b else "C")] += 1
    dv, dc = c["VV"] + c["VC"], c["CV"] + c["CC"]
    return {
        "contagens": c,
        "p_VV": c["VV"] / dv, "p_VC": c["VC"] / dv,   # depois de vogal
        "p_CV": c["CV"] / dc, "p_CC": c["CC"] / dc,   # depois de consoante
        "fracao_vogais": sum(seq) / len(seq),
        "n_letras": len(seq),
    }


# Números publicados por Markov (1913) para 20.000 letras de Eugênio Oniéguin
MARKOV_1913 = {"vogais": 8638, "consoantes": 11362, "p_VV": 0.128, "p_CV": 0.663}


def vogais_longo_prazo(p_vv: float, p_cv: float) -> float:
    """Fração de vogais no equilíbrio da cadeia de 2 estados (V, C).

    p_vv = P(vogal | vogal), p_cv = P(vogal | consoante).  pi_V = p_cv / (1 - p_vv + p_cv)."""
    return p_cv / (1 - p_vv + p_cv)


# ---------------------------------------------------------------------------
# Atos 2 e 3 · matriz de transição, potências e equilíbrio
# ---------------------------------------------------------------------------
CLIMA = np.array([[0.9, 0.5],
                  [0.1, 0.5]])        # colunas: hoje Sol, hoje Chuva

CLIMA3 = np.array([[0.6, 0.3, 0.2],   # colunas: de Sol, de Nublado, de Chuva
                   [0.3, 0.4, 0.3],
                   [0.1, 0.3, 0.5]])


def eh_estocastica(P: np.ndarray, tol: float = 1e-12) -> bool:
    """Quadrada, entradas >= 0 e cada coluna somando 1."""
    P = np.asarray(P, float)
    return P.shape[0] == P.shape[1] and (P >= -tol).all() and np.allclose(P.sum(axis=0), 1, atol=tol)


def passo(P: np.ndarray, x: np.ndarray) -> np.ndarray:
    """Um dia: x(k+1) = P x(k)."""
    return np.asarray(P) @ np.asarray(x)


def trajetoria(P: np.ndarray, x0, k: int) -> np.ndarray:
    """Matriz (k+1) x n com x(0), x(1), ..., x(k)."""
    xs = [np.asarray(x0, float)]
    for _ in range(k):
        xs.append(passo(P, xs[-1]))
    return np.array(xs)


def eh_regular(P: np.ndarray, kmax: int = 100) -> bool:
    """Regular: alguma potência P^k tem todas as entradas > 0 (Perron–Frobenius)."""
    M = np.asarray(P, float)
    Q = M.copy()
    for _ in range(kmax):
        if (Q > 0).all():
            return True
        Q = Q @ M
    return False


def gauss(A: np.ndarray, b: np.ndarray, passos: list | None = None) -> np.ndarray:
    """Eliminação de Gauss com pivoteamento parcial (mostra o que o slide 'Vasos' mostra).

    Se `passos` for uma lista, recebe uma cópia da matriz aumentada após cada coluna zerada."""
    A = np.array(A, float)
    b = np.array(b, float)
    n = len(b)
    for c in range(n):
        p = c + int(np.argmax(np.abs(A[c:, c])))
        if abs(A[p, c]) < 1e-14:
            raise np.linalg.LinAlgError("sistema singular")
        A[[c, p]], b[[c, p]] = A[[p, c]], b[[p, c]]
        for r in range(c + 1, n):
            f = A[r, c] / A[c, c]
            A[r, c:] -= f * A[c, c:]
            b[r] -= f * b[c]
        if passos is not None:
            passos.append(np.column_stack([A, b]).copy())
    x = np.zeros(n)
    for r in range(n - 1, -1, -1):
        x[r] = (b[r] - A[r, r + 1:] @ x[r + 1:]) / A[r, r]
    return x


def estacionaria(P: np.ndarray, passos: list | None = None) -> np.ndarray:
    """Resolve (I - P) pi = 0 com soma 1: troca a última equação por pi_1 + ... + pi_n = 1."""
    P = np.asarray(P, float)
    n = P.shape[0]
    A = np.eye(n) - P
    b = np.zeros(n)
    A[-1, :] = 1.0
    b[-1] = 1.0
    return gauss(A, b, passos)


def segundo_autovalor(P: np.ndarray) -> float:
    """|lambda_2|: o fator pelo qual o erro encolhe a cada passo."""
    ev = np.sort(np.abs(np.linalg.eigvals(np.asarray(P, float))))[::-1]
    return float(ev[1])


def praca(n_pessoas: int = 600, no_sol: int = 600, dias: int = 10,
          sai_sol: float = 0.1, volta_sol: float = 0.5) -> list[tuple[int, int, int]]:
    """Slide 'Uma praça que nunca esvazia', com pessoas inteiras.

    Devolve [(no_sol, saem_do_sol, voltam_ao_sol), ...] dia a dia."""
    s = no_sol
    hist = []
    for _ in range(dias):
        sai = math.ceil(sai_sol * s - 1e-9)
        volta = math.floor(volta_sol * (n_pessoas - s) + 0.5)   # arredonda como Math.round do JS
        s = s - sai + volta
        hist.append((s, sai, volta))
    return hist


# ---------------------------------------------------------------------------
# Atos 4 e 5 · PageRank
# ---------------------------------------------------------------------------
# Mini web do Anton (seção 10.6): página j -> lista de páginas que ela cita (0-indexado)
ANTON = {0: [1, 2, 3], 1: [2, 3], 2: [0], 3: [0, 2]}
SITES_ANTON = ["Wikipédia", "Reddit", "YouTube", "GitHub"]   # como as páginas 1 a 4 aparecem nos slides


def adjacencia(n: int, saidas: dict[int, list[int]]) -> np.ndarray:
    """A[i, j] = 1 se a página j aponta para a página i."""
    A = np.zeros((n, n))
    for j, outs in saidas.items():
        for i in outs:
            A[i, j] = 1
    return A


def hiperlinks(n: int, saidas: dict[int, list[int]], corrigir_becos: bool = False) -> np.ndarray:
    """H: cada coluna de A dividida pelo número de links que saem de j.

    Com corrigir_becos=True vira a matriz S do Google: coluna sem links -> 1/n em tudo."""
    A = adjacencia(n, saidas)
    H = np.zeros((n, n))
    for j in range(n):
        s = A[:, j].sum()
        if s:
            H[:, j] = A[:, j] / s
        elif corrigir_becos:
            H[:, j] = 1 / n
    return H


def matriz_google(n: int, saidas: dict[int, list[int]], alpha: float = 0.85) -> np.ndarray:
    """G = alpha * S + (1 - alpha)/n * E."""
    S = hiperlinks(n, saidas, corrigir_becos=True)
    return alpha * S + (1 - alpha) / n * np.ones((n, n))


def metodo_potencias(n: int, saidas: dict[int, list[int]], alpha: float = 0.85,
                     tol: float = 1e-8, kmax: int = 1000) -> tuple[np.ndarray, list[float]]:
    """PageRank sem nunca montar G (só a lista de links).

    G x = alpha * H x + (alpha * (soma de x nos becos) + 1 - alpha) / n * 1.
    Devolve (x, erros) com erros[k] = ||x(k+1) - x(k)||_1."""
    x = np.full(n, 1 / n)
    erros = []
    becos = [j for j in range(n) if not saidas.get(j)]
    for _ in range(kmax):
        y = np.zeros(n)
        for j, outs in saidas.items():
            if outs:
                y[outs] += alpha * x[j] / len(outs)
        y += (alpha * x[becos].sum() + 1 - alpha) / n
        erros.append(float(np.abs(y - x).sum()))
        x = y
        if erros[-1] < tol:
            break
    return x, erros


def pagerank(n: int, saidas: dict[int, list[int]], alpha: float = 0.85) -> np.ndarray:
    """PageRank exato (Gauss sobre G)."""
    return estacionaria(matriz_google(n, saidas, alpha))


def web_sintetica(n: int = 2000, semente: int = 42) -> dict[int, list[int]]:
    """Web aleatória com ~6% de becos e alguns 'hubs' muito citados (para o método das potências)."""
    rng = np.random.default_rng(semente)
    saidas = {}
    for j in range(n):
        if rng.random() < 0.06:
            saidas[j] = []
            continue
        d = 1 + int(rng.random() ** 2.2 * 14)
        alvos = set()
        while len(alvos) < d:
            alvos.add(int(rng.random() ** 3 * 60) if rng.random() < 0.3 else int(rng.integers(n)))
        alvos.discard(j)
        saidas[j] = sorted(alvos)
    return saidas


# ---------------------------------------------------------------------------
# Ato 6a · Torre do UnDFight: a cadeia de Markov que monta a escada de lutas
# ---------------------------------------------------------------------------
# Porta fiel de Assets/UnDFight/Scripts/Core/TowerMarkovSelector.cs e ArcadeTowerState.cs
# (repositório github.com/lucas-vinicius-rds/UnDFight-Remake).
#
# Regra do jogo: o jogador escolhe um lutador; a torre tem 7 lutas. As 6 primeiras são os
# 6 outros lutadores regulares, cada um uma única vez, numa ordem sorteada por uma cadeia
# de Markov que parte do lutador escolhido. A 7ª luta é sempre o chefe Inganeis.

ESTILOS = ("brutamontes", "briguento de rua", "ágil", "técnico", "chefe")
LUTADORES = [            # (nome, estilo, peso em kg), como em Assets/UnDFight/Data/FighterData_*.asset
    ("Rochard", 2, 60), ("Gabubu", 1, 67), ("Jomps", 3, 70), ("Isaac", 2, 72),
    ("Enomoto", 3, 81), ("Tiago", 1, 88), ("Jamal", 0, 95), ("Inganeis", 4, 120),
]
CHEFE = "Inganeis"
LUTAS_REGULARES = 6

# W_estilo[de, para]: contraste de estilos (repetir o mesmo estilo em seguida é raro)
W_ESTILO = np.array([
    [0.35, 1.25, 1.40, 1.20, 1.00],
    [1.25, 0.40, 1.35, 1.30, 1.00],
    [1.35, 1.30, 0.30, 1.25, 1.00],
    [1.30, 1.35, 1.25, 0.40, 1.00],
    [0.55, 1.35, 1.45, 1.15, 0.50],
])
# W_peso[de, para]: leve (<= 75 kg), médio (<= 90 kg), pesado
W_PESO = np.array([
    [0.65, 1.25, 1.15],
    [1.15, 0.75, 1.30],
    [1.35, 1.20, 0.35],
])
RIVALIDADES = {
    frozenset({"Jamal", "Tiago"}): 1.45, frozenset({"Jomps", "Enomoto"}): 1.35,
    frozenset({"Rochard", "Isaac"}): 1.35, frozenset({"Tiago", "Gabubu"}): 1.35,
    frozenset({"Jamal", "Enomoto"}): 1.25,
}
# W_fase[perfil][luta]: pesados e técnicos ficam para o fim, leves e ágeis abrem a torre
W_FASE = {
    "pesado":  [0.20, 0.35, 0.55, 0.75, 1.95, 2.35],
    "técnico": [0.90, 1.00, 1.10, 1.20, 1.35, 1.45],
    "leve":    [1.35, 1.25, 1.10, 1.00, 0.75, 0.65],
}
_DADOS = {nome: (estilo, kg) for nome, estilo, kg in LUTADORES}


def categoria_peso(kg: float) -> int:
    """0 = leve (<= 75 kg), 1 = médio (<= 90 kg), 2 = pesado."""
    return 0 if kg <= 75 else 1 if kg <= 90 else 2


def perfil_fase(nome: str) -> str:
    estilo, kg = _DADOS[nome]
    if estilo == 0 or categoria_peso(kg) == 2:
        return "pesado"
    return "técnico" if estilo == 3 else "leve"


def peso_transicao(atual: str, candidato: str, luta: int, total: int = LUTAS_REGULARES) -> float:
    """w(atual -> candidato | luta) = W_estilo * W_peso * W_rival * W_fase (antes de normalizar)."""
    ea, ka = _DADOS[atual]
    ec, kc = _DADOS[candidato]
    passo = luta if total == LUTAS_REGULARES else round(min(luta, total - 1) * 5 / (total - 1))
    return (W_ESTILO[ea, ec] * W_PESO[categoria_peso(ka), categoria_peso(kc)]
            * RIVALIDADES.get(frozenset({atual, candidato}), 1.0)
            * W_FASE[perfil_fase(candidato)][passo])


def distribuicao_proximo(atual: str, restantes: list[str], luta: int) -> dict[str, float]:
    """Probabilidade de cada lutador ainda não enfrentado ser o próximo (a 'máscara')."""
    w = {c: peso_transicao(atual, c, luta) for c in restantes}
    tot = sum(w.values())
    return {c: v / tot for c, v in w.items()}


def rivais(jogador: str) -> list[str]:
    return [n for n, _, _ in LUTADORES if n not in (jogador, CHEFE)]


def sortear_torre(jogador: str, rng: np.random.Generator) -> list[str]:
    """Uma torre completa: 6 lutas sorteadas pela cadeia + o chefe na 7ª."""
    restantes, atual, torre = rivais(jogador), jogador, []
    for luta in range(LUTAS_REGULARES):
        d = distribuicao_proximo(atual, restantes, luta)
        atual = rng.choice(list(d), p=list(d.values()))
        torre.append(str(atual))
        restantes.remove(atual)
    return torre + [CHEFE]


def torres_possiveis(jogador: str) -> dict[tuple[str, ...], float]:
    """Todas as 6! = 720 ordens possíveis e a probabilidade exata de cada uma.

    O estado da cadeia é (oponente atual, quem ainda falta); com ele, o próximo passo
    depende só do presente, então a probabilidade de uma ordem é o produto das transições."""
    saida: dict[tuple[str, ...], float] = {}

    def anda(atual, restantes, luta, prefixo, p):
        if not restantes:
            saida[tuple(prefixo)] = p
            return
        for c, q in distribuicao_proximo(atual, restantes, luta).items():
            anda(c, [r for r in restantes if r != c], luta + 1, prefixo + [c], p * q)

    anda(jogador, rivais(jogador), 0, [], 1.0)
    return saida


def mapa_posicoes(jogador: str) -> tuple[list[str], np.ndarray]:
    """M[i, t] = probabilidade de o rival i ser o oponente da luta t + 1 (exata)."""
    nomes = rivais(jogador)
    M = np.zeros((len(nomes), LUTAS_REGULARES))
    for ordem, p in torres_possiveis(jogador).items():
        for t, nome in enumerate(ordem):
            M[nomes.index(nome), t] += p
    return nomes, M


# ---------------------------------------------------------------------------
# Ato 6b · Brasileirão 2024: cada derrota é um voto no vencedor
# ---------------------------------------------------------------------------
TIMES = ["Botafogo", "Flamengo", "São Paulo", "Vasco", "Internacional", "Athletico-PR"]


def ranking_times(jogos: list[tuple[str, str, int, int]], alpha: float = 0.85) -> dict:
    """jogos = [(mandante, visitante, gols_mandante, gols_visitante), ...].

    Aresta do perdedor para o vencedor com peso = saldo de gols; empate dá 0,5 para cada lado."""
    idx = {t: k for k, t in enumerate(TIMES)}
    n = len(TIMES)
    W = np.zeros((n, n))
    pts = np.zeros(n, int)
    vit = np.zeros(n, int)
    saldo = np.zeros(n, int)
    gp = np.zeros(n, int)
    for m, v, gm, gv in jogos:
        a, b = idx[m], idx[v]
        gp[a] += gm; gp[b] += gv; saldo[a] += gm - gv; saldo[b] += gv - gm
        if gm > gv:
            pts[a] += 3; vit[a] += 1; W[a, b] += gm - gv
        elif gv > gm:
            pts[b] += 3; vit[b] += 1; W[b, a] += gv - gm
        else:
            pts[a] += 1; pts[b] += 1; W[a, b] += 0.5; W[b, a] += 0.5
    G = np.zeros((n, n))
    for j in range(n):
        cs = W[:, j].sum()
        G[:, j] = alpha * (W[:, j] / cs if cs else 1 / n) + (1 - alpha) / n
    pr = estacionaria(G)
    por_pontos = sorted(range(n), key=lambda k: (-pts[k], -vit[k], -saldo[k], -gp[k]))
    por_pr = sorted(range(n), key=lambda k: -pr[k])
    return {
        "pontos": dict(zip(TIMES, pts.tolist())),
        "pagerank": dict(zip(TIMES, pr.tolist())),
        "posicao_pontos": {TIMES[k]: p + 1 for p, k in enumerate(por_pontos)},
        "posicao_pagerank": {TIMES[k]: p + 1 for p, k in enumerate(por_pr)},
        "W": W,
    }


# ---------------------------------------------------------------------------
# Final · o Olimpo: a mesma mini web, com deuses no lugar das páginas
# ---------------------------------------------------------------------------
DEUSES = ["Zeus", "Apolo", "Atena", "Poseidon"]   # Páginas 1, 2, 3 e 4


def caminhada(n: int, saidas: dict[int, list[int]], passos: int, alpha: float = 1.0,
              inicio: int = 0, semente: int = 0) -> np.ndarray:
    """Simula o mensageiro aleatório e devolve a fração de visitas a cada página."""
    rng = np.random.default_rng(semente)
    cur = inicio
    vis = np.zeros(n)
    for _ in range(passos):
        outs = saidas.get(cur) or []
        if outs and rng.random() < alpha:
            cur = outs[rng.integers(len(outs))]
        else:
            cur = int(rng.integers(n))
        vis[cur] += 1
    return vis / vis.sum()


def normaliza_texto(s: str) -> str:
    return unicodedata.normalize("NFC", re.sub(r"\s+", " ", s)).strip()
