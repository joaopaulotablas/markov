"""Testes: cada número exibido nos slides, recalculado em Python.

Rode na raiz do repositório:  python -m pytest codigo/tests -q
"""
import json
import pathlib
import shutil
import subprocess
import sys

import numpy as np
import pytest

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
import markov as mk  # noqa: E402

DADOS = AQUI.parent / "dados"


def texto(nome):
    return "".join(l for l in open(DADOS / nome, encoding="utf-8") if not l.startswith("#"))


def jogos():
    return [tuple(j) for j in json.load(open(DADOS / "brasileirao_2024.json", encoding="utf-8"))["jogos"]]


# --- Ato 1 -----------------------------------------------------------------
def test_markov_1913_proporcao_de_vogais():
    # 8.638 vogais em 20.000 letras e, pelo equilíbrio da cadeia V/C, a mesma proporção
    assert mk.MARKOV_1913["vogais"] / 20000 == pytest.approx(0.4319)
    assert mk.vogais_longo_prazo(0.128, 0.663) == pytest.approx(0.432, abs=1e-3)


def test_oneguin_dependencia_forte():
    r = mk.contagem_vc(mk.letras(texto("oneguin_estrofe1.txt"), mk.VOGAIS_RU, "ъь"))
    assert r["p_VV"] < 0.2 < 0.5 < r["p_CV"]           # vogal raramente segue vogal
    assert r["p_VV"] + r["p_VC"] == pytest.approx(1)


def test_camoes_tambem_depende():
    r = mk.contagem_vc(mk.letras(texto("camoes_alma_minha.txt"), mk.VOGAIS_PT))
    assert r["p_VV"] < r["p_CV"]


# --- Atos 2 e 3 -------------------------------------------------------------
def test_clima_estocastica_e_passos():
    assert mk.eh_estocastica(mk.CLIMA)
    x = mk.trajetoria(mk.CLIMA, [1, 0], 2)
    assert x[1] == pytest.approx([0.9, 0.1])
    assert x[2] == pytest.approx([0.86, 0.14])         # slide da Simulação 2


def test_potencias_P2_e_colunas_convergindo():
    P2 = np.linalg.matrix_power(mk.CLIMA, 2)
    assert P2[0, 1] == pytest.approx(0.70)              # Chuva hoje -> Sol em 2 dias
    for k in range(1, 15):
        Pk = np.linalg.matrix_power(mk.CLIMA, k)
        assert abs(Pk[0, 0] - Pk[0, 1]) == pytest.approx(0.4 ** k)


def test_equilibrio_do_clima():
    pi = mk.estacionaria(mk.CLIMA)
    assert pi == pytest.approx([5 / 6, 1 / 6])
    assert mk.passo(mk.CLIMA, pi) == pytest.approx(pi)  # P pi = pi
    assert mk.segundo_autovalor(mk.CLIMA) == pytest.approx(0.4)


def test_praca_das_600_pessoas():
    for inicio in (600, 300, 500):
        s, sai, volta = mk.praca(no_sol=inicio, dias=10)[-1]
        assert (s, sai, volta) == (500, 50, 50)          # saem = entram


def test_tres_estados_gauss():
    passos = []
    pi = mk.estacionaria(mk.CLIMA3, passos)
    assert pi == pytest.approx([7 / 18, 1 / 3, 5 / 18])
    assert len(passos) == 3
    assert mk.trajetoria(mk.CLIMA3, [1, 0, 0], 40)[-1] == pytest.approx(pi)


def test_perron_frobenius():
    assert mk.eh_regular(mk.CLIMA)
    assert not mk.eh_regular(np.array([[0, 1], [1, 0]]))          # periódica
    red = np.array([[.5, .4, 0], [.3, .4, 0], [.2, .2, 1]])
    assert not mk.eh_regular(red)                                  # redutível
    assert mk.trajetoria(red, [1, 0, 0], 200)[-1] == pytest.approx([0, 0, 1], abs=1e-9)


# --- Atos 4 e 5 -------------------------------------------------------------
def test_mini_web_do_anton():
    A = mk.adjacencia(4, mk.ANTON)
    assert A.sum(axis=0).tolist() == [3, 2, 1, 2]                  # links que saem de cada página
    r = mk.estacionaria(mk.hiperlinks(4, mk.ANTON))
    assert r * 31 == pytest.approx([12, 4, 9, 6])                  # 38,7% 12,9% 29,0% 19,4%


def test_caminhada_converge_para_r():
    v = mk.caminhada(4, mk.ANTON, 200_000, semente=1)
    assert v == pytest.approx(np.array([12, 4, 9, 6]) / 31, abs=0.01)


def test_matriz_google():
    ilha = {0: [1, 2, 3], 1: [2, 3], 2: [0, 4], 3: [0, 2], 4: [5], 5: [4]}
    G = mk.matriz_google(6, ilha, 0.85)
    assert mk.eh_estocastica(G) and (G > 0).all()
    assert mk.segundo_autovalor(G) <= 0.85 + 1e-9
    pr = mk.pagerank(6, ilha, 0.85)
    assert pr.sum() == pytest.approx(1) and (pr > 0).all()


def test_metodo_das_potencias():
    web = mk.web_sintetica(2000)
    x, erros = mk.metodo_potencias(2000, web, 0.85, tol=1e-10)
    assert erros[-1] < 1e-10
    G_x = mk.matriz_google(2000, web, 0.85) @ x
    assert G_x == pytest.approx(x, abs=1e-9)
    for k in range(1, len(erros)):                    # erro cai pelo menos o fator alpha
        assert erros[k] <= 0.85 * erros[k - 1] + 1e-12


# --- Ato 6 -----------------------------------------------------------------
def test_torre_regras_do_jogo():
    rng = np.random.default_rng(2026)
    for jogador in [n for n, _, _ in mk.LUTADORES if n != mk.CHEFE]:
        for _ in range(50):
            torre = mk.sortear_torre(jogador, rng)
            assert len(torre) == 7 and torre[-1] == mk.CHEFE              # chefe sempre na 7ª luta
            assert sorted(torre[:6]) == sorted(mk.rivais(jogador))        # os 6 rivais, cada um uma vez
            assert jogador not in torre


def test_torre_probabilidades_exatas():
    T = mk.torres_possiveis("Rochard")
    assert len(T) == 720 and sum(T.values()) == pytest.approx(1)
    nomes, M = mk.mapa_posicoes("Rochard")
    assert M.sum(axis=0) == pytest.approx(1) and M.sum(axis=1) == pytest.approx(1)
    assert M[nomes.index("Jamal"), 4] == pytest.approx(0.320, abs=1e-3)   # o pesado fica para o fim
    assert M[nomes.index("Jamal"), 0] == pytest.approx(0.051, abs=1e-3)
    assert M[nomes.index("Tiago"), 0] == pytest.approx(0.357, abs=1e-3)
    d = mk.distribuicao_proximo("Rochard", mk.rivais("Rochard"), 0)
    assert sum(d.values()) == pytest.approx(1)


def test_torre_simulacao_bate_com_a_conta():
    rng = np.random.default_rng(7)
    nomes, M = mk.mapa_posicoes("Gabubu")
    E = np.zeros_like(M)
    for _ in range(20000):
        for t, n in enumerate(mk.sortear_torre("Gabubu", rng)[:6]):
            E[nomes.index(n), t] += 1 / 20000
    assert np.abs(E - M).max() < 0.015


def test_brasileirao():
    R = mk.ranking_times(jogos())
    assert R["pontos"]["Botafogo"] == 24
    assert R["posicao_pontos"]["Vasco"] == 4 and R["posicao_pagerank"]["Vasco"] == 2
    assert R["posicao_pontos"]["Flamengo"] == 2 and R["posicao_pagerank"]["Flamengo"] == 4
    assert R["pagerank"]["Botafogo"] == pytest.approx(0.235, abs=5e-4)


# --- conferência cruzada: o JavaScript dos slides dá os mesmos números ------
@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js não instalado")
def test_javascript_dos_slides_bate_com_python():
    out = subprocess.run(["node", str(AQUI / "deck_math.cjs")], capture_output=True, text=True, check=True).stdout
    js = json.loads(out)
    assert js["clima"] == pytest.approx(mk.estacionaria(mk.CLIMA).tolist(), abs=1e-12)
    assert js["anton"] == pytest.approx(mk.estacionaria(mk.hiperlinks(4, mk.ANTON)).tolist(), abs=1e-12)
    for jogador, mapa in js["torre"].items():                     # torre: mesmas 720 ordens nos dois lados
        nomes, M = mk.mapa_posicoes(jogador)
        for i, n in enumerate(nomes):
            assert mapa[n] == pytest.approx(M[i], abs=1e-12)
    R = mk.ranking_times(jogos())
    assert js["times_pr"] == pytest.approx([R["pagerank"][t] for t in mk.TIMES], abs=1e-9)
