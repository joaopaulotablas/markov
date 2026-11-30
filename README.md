# Cadeias de Markov e o PageRank

Seminário de Álgebra Linear · Anton e Rorres, *Álgebra Linear com Aplicações*, seções **9.3**, **10.5** e **10.6**.

**João Paulo · Lucas Vinícius · Ricardo Daniel · Gabriel de Menezes**

Como a matemática decide qual página da internet aparece primeiro: de Andrei Markov contando letras de um poema em 1913 até a matriz Google, passando por clima, potências de matrizes, equilíbrio, método das potências e duas aplicações próprias (a torre de um jogo de luta e o Brasileirão 2024).

---

## O que tem aqui

```text
markov/
├── apresentacao/          Os 47 slides interativos (abra index.html no navegador)
│   ├── index.html         Gerado por build.py; tudo num arquivo, com os assets ao lado
│   ├── media/             abertura.mp4 (filme de 72 s com trilha) e pôster
│   ├── img/ audio/ lib/   fotos, escudos, lutadores, notas de piano, KaTeX
│   ├── src/               fontes: slides.html, style.css, core.js, demos1.js, demos2.js, olympus.js
│   ├── ascii/             gerar_ascii.py + estátuas de origem do slide final em ASCII
│   ├── build.py           junta src/ em index.html
│   └── capturar_slides.py captura todos os slides e lista erros de console
├── codigo/                A matemática, em Python + NumPy
│   ├── markov.py          biblioteca: Gauss, P^k, equilíbrio, H, S, G, método das potências, Kac, times
│   ├── markov.ipynb       notebook executado, ato por ato, com gráficos
│   ├── tests/             17 testes (pytest) + conferência cruzada com o JavaScript dos slides
│   ├── dados/             estrofe de Púchkin, soneto de Camões, 30 jogos do Brasileirão 2024
│   └── requirements.txt
└── filme/                 Como o filme de abertura é gerado
    ├── timeline.py        linha do tempo única (80 BPM): cada corte, salto e letra numa batida
    ├── score.py           trilha original: a melodia é sorteada por uma cadeia de Markov
    ├── film.html          renderizador (Canvas + three.js): Hermes, São Petersburgo, Oniéguin, Terra 3D…
    ├── capturar.py        captura os quadros no Chrome headless
    ├── renderizar.sh      faz tudo: amostras → trilha → quadros → vídeo final
    └── a/                 fontes, fotos, mapas de profundidade e texturas da Terra
```

## Como usar

**Apresentar.** Abra `apresentacao/index.html` no Chrome (de preferência servindo a pasta: `cd apresentacao && python -m http.server` e acesse `http://localhost:8000`). As fontes vêm do Google Fonts, então é bom ter internet; sem ela o deck funciona com fontes do sistema.

| Tecla | Ação |
|---|---|
| → / ← | avançar ou voltar (passos e slides) |
| N | notas do apresentador com cronômetro |
| O | visão geral de todos os slides |
| M | liga e desliga o som |
| F | tela cheia |
| 12 + Enter | ir para o slide 12 |

**Rodar o código.**

```bash
cd codigo
pip install -r requirements.txt
python -m pytest tests -q          # 17 testes: todos os números dos slides
jupyter notebook markov.ipynb      # o notebook comentado
```

Exemplo rápido:

```python
import markov as mk
mk.estacionaria(mk.CLIMA)                      # [0.8333, 0.1667]  -> 5/6 e 1/6
mk.estacionaria(mk.hiperlinks(4, mk.ANTON))    # [12, 4, 9, 6] / 31
mk.retorno_kac(mk.matriz_torre(0), mk.CHEFE)   # 12.47 lutas
```

**Refazer a apresentação.** Edite `apresentacao/src/` e rode `python apresentacao/build.py`.

**Refazer o filme.** `cd filme && ./renderizar.sh` (precisa de ffmpeg, Chrome e `pip install numpy scipy playwright`). Leva uns 10 minutos.

## Roteiro (≈ 64 min)

| Bloco | Slides | Tempo | Simulações |
|---|---|---|---|
| Abertura: filme, por que ordenar páginas, o mensageiro | 1 a 6 | 5,5 min | busca sem ordem, spam de palavras, mensageiro |
| Ato 1 · São Petersburgo, 1906 a 1913 | 7 a 12 | 9,0 min | memória curta, Oniéguin letra a letra, diagrama V/C |
| Ato 2 · A conta de um dia (10.5) | 13 a 17 | 8,5 min | autovetor arrastável, P × x passo a passo, Pᵏ |
| Ato 3 · O equilíbrio (10.5) | 18 a 26 | 13,0 min | praça de 600 pessoas (Pπ = π), três começos, vasos + Gauss, Perron–Frobenius e o porquê da convergência |
| Ato 4 · A web vira cadeia (10.6) | 27 a 34 | 12,0 min | votos, mini web editável, caminhada, armadilhas, matriz Google |
| Ato 5 · Bilhões de páginas (9.3) | 35 a 38 | 5,5 min | método das potências, prova de que o erro cai ×α, mini buscador |
| Ato 6 · Além do buscador | 39 a 42 | 7,5 min | torre do UnDFight, por que m = 1/π (Kac), Brasileirão 2024 |
| Encerramento | 43 a 47 | 3,0 min | síntese, glossário, código, referências, Olimpo em ASCII |

## Conferência dos números

Cada número exibido nos slides é recalculado em `codigo/markov.py` e conferido pelos testes. O teste `test_javascript_dos_slides_bate_com_python` roda o próprio JavaScript da apresentação no Node.js e compara com o Python (equilíbrio do clima, mini web do Anton, torre e Brasileirão), com tolerância de 10⁻⁹.

| Resultado | Valor |
|---|---|
| Clima: equilíbrio e λ₂ | π = (5/6, 1/6), λ₂ = 0,4 |
| Praça de 600 pessoas | 500 no Sol, 100 na Chuva; saem 50 = entram 50 |
| Três estados (Sol, Nublado, Chuva) | π = (7/18, 1/3, 5/18) |
| Mini web do Anton | r = (12, 4, 9, 6)/31 = 38,7%, 12,9%, 29,0%, 19,4% |
| Torre: chefe | π = 8,02%, volta a cada 12,47 lutas (9,09 com agressividade máxima) |
| Brasileirão 2024 | Vasco 4º nos pontos → 2º no PageRank; Flamengo 2º → 4º |

## Referências

1. H. Anton e C. Rorres. *Álgebra Linear com Aplicações*, seções 9.3, 10.5 e 10.6.
2. L. Page, S. Brin, R. Motwani e T. Winograd. *The PageRank Citation Ranking: Bringing Order to the Web.* Stanford InfoLab, 1999.
3. S. Brin e L. Page. *The Anatomy of a Large-Scale Hypertextual Web Search Engine.* Computer Networks 30, 1998.
4. K. Bryan e T. Leise. *The $25,000,000,000 Eigenvector.* SIAM Review 48(3), 2006.
5. A. N. Langville e C. D. Meyer. *Google's PageRank and Beyond.* Princeton, 2006.
6. T. Haveliwala e S. Kamvar. *The Second Eigenvalue of the Google Matrix.* Stanford, 2003.
7. A. A. Markov. *Exemplo de investigação estatística do texto de Eugênio Oniéguin* (1913). Trad. inglesa: Science in Context 19(4), 2006.
8. J. R. Norris. *Markov Chains.* Cambridge, 1997.
9. B. Hayes. *First Links in the Markov Chain.* American Scientist 101(2), 2013.

## Créditos de mídia

- **Trilha:** composição original; a melodia é sorteada por uma cadeia de Markov (`filme/score.py`). Piano: Salamander Grand Piano, Alexander Holm (CC BY 3.0). Violino e cello: *tonejs-instruments*. Pads, coro e celesta: FluidR3 GM (MIT). As amostras são baixadas por `filme/baixar_amostras.sh`.
- **Fotos (Wikimedia Commons):** São Petersburgo, Branson DeCou (domínio público); Stanford Main Quad, King of Hearts (CC BY-SA 3.0); Sounion, Oleksandr Troitskyi (CC BY-SA 4.0); busto de Zeus de Otricoli, Museus Vaticanos.
- **Terra:** texturas do repositório three.js (dados NASA). **Matemática na tela:** KaTeX (MIT). **Fontes:** Newsreader, Plus Jakarta Sans, JetBrains Mono, EB Garamond (SIL Open Font License).
- **Textos:** Púchkin, *Eugênio Oniéguin* (1833) e Camões, “Alma minha gentil” (séc. XVI), domínio público. **Placares:** CBF, Série A 2024.
- **Lutadores do UnDFight e escudos dos clubes:** usados apenas para fins didáticos neste seminário.
