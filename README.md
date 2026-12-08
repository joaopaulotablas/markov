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
│   ├── img/ lib/          fotos, escudos dos clubes, lutadores, KaTeX
│   ├── audio/             notas de piano; notas.js tem as mesmas em base64 (som funciona sem servidor)
│   ├── src/               fontes: slides.html, style.css, core.js, demos1.js, demos2.js, olympus.js
│   ├── ascii/             gerar_ascii.py + estátuas de origem do slide final em ASCII
│   ├── build.py           junta src/ em index.html
│   └── capturar_slides.py captura todos os slides e lista erros de console
├── codigo/                A matemática, em Python + NumPy
│   ├── markov.py          biblioteca: Gauss, P^k, equilíbrio, H, S, G, método das potências, torre do UnDFight, times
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
    └── recursos/          fontes, fotos, mapas de profundidade e texturas da Terra
```

## Como usar

**Apresentar.** Online: https://claude.ai/artifact/96VC6Gttc96YkgpZV2xM6Z. Offline: abra `apresentacao/index.html` direto no Chrome (duplo clique). Filme, simulações e som funcionam sem internet; só as fontes de texto viram as do sistema, porque vêm do Google Fonts.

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
import numpy as np
import markov as mk
mk.estacionaria(mk.CLIMA)                      # [0.8333, 0.1667]  -> 5/6 e 1/6
mk.estacionaria(mk.hiperlinks(4, mk.ANTON))    # [12, 4, 9, 6] / 31
mk.sortear_torre("Rochard", np.random.default_rng())   # 6 rivais + Inganeis
```

**Refazer a apresentação.** Edite `apresentacao/src/` e rode `python apresentacao/build.py`.

**Refazer o filme.** `cd filme && ./renderizar.sh` (precisa de ffmpeg, Chrome e `pip install numpy scipy playwright`). Leva uns 10 minutos.

## Roteiro

| Bloco | Slides | Tempo | Simulações |
|---|---|---|---|
| Abertura: filme, por que ordenar páginas, o mensageiro | 1 a 6 | 5,5 min | busca sem ordem, spam de palavras, mensageiro | - Ricardo
| Ato 1 · São Petersburgo, 1906 a 1913 | 7 a 12 | 9,0 min | memória curta, Oniéguin letra a letra, diagrama V/C | - Ricardo
| Ato 2 · A conta de um dia (10.5) | 13 a 17 | 8,5 min | autovetor arrastável, P × x passo a passo, Pᵏ | - Gabriel
| Ato 3 · O equilíbrio (10.5) | 18 a 26 | 13,0 min | praça de 600 pessoas (Pπ = π), três começos, vasos + Gauss, Perron–Frobenius e o porquê da convergência | - Gabriel
| Ato 4 · A web vira cadeia (10.6) | 27 a 34 | 12,0 min | votos, mini web editável, caminhada, armadilhas, matriz Google | - João Paulo    
| Ato 5 · Bilhões de páginas (9.3) | 35 a 40 | 8,5 min | tamanho do problema, guardar só os links (mini web), método das potências, por que o erro encolhe, mini buscador, fazenda de links × TrustRank (grafo) | - João Paulo
| Ato 6 · Além do buscador | 41 a 44 | 7,5 min | torre do UnDFight (cadeia com máscara), por que não há π na torre, Brasileirão 2024 | - Lucas
| Encerramento | 45 a 49 | 3,0 min | síntese, glossário, código, referências, Olimpo em ASCII | - Lucas

## Conferência dos números

Cada número exibido nos slides é recalculado em `codigo/markov.py` e conferido pelos testes. O teste `test_javascript_dos_slides_bate_com_python` roda o próprio JavaScript da apresentação no Node.js e compara com o Python (equilíbrio do clima, mini web do Anton, torre e Brasileirão), com tolerância de 10⁻⁹.

| Resultado | Valor |
|---|---|
| Clima: equilíbrio e λ₂ | π = (5/6, 1/6), λ₂ = 0,4 |
| Praça de 600 pessoas | 500 no Sol, 100 na Chuva; saem 50 = entram 50 |
| Três estados (Sol, Nublado, Chuva) | π = (7/18, 1/3, 5/18) |
| Mini web do Anton | r = (12, 4, 9, 6)/31 = 38,7%, 12,9%, 29,0%, 19,4% |
| Torre do UnDFight (com Rochard) | 720 ordens possíveis; Jamal na luta 5 em 32,0%, na luta 1 em 5,1%; chefe sempre na 7ª |
| Brasileirão 2024 | Vasco 4º nos pontos → 2º no PageRank; Flamengo 2º → 4º |

## Referências (ABNT NBR 6023)

ANTON, Howard; RORRES, Chris. **Álgebra linear com aplicações**. 10. ed. Porto Alegre: Bookman, 2012. Seções 9.3, 10.5 e 10.6.

BRIN, Sergey; PAGE, Lawrence. The anatomy of a large-scale hypertextual Web search engine. **Computer Networks and ISDN Systems**, v. 30, n. 1-7, p. 107-117, 1998.

BRYAN, Kurt; LEISE, Tanya. The $25,000,000,000 eigenvector: the linear algebra behind Google. **SIAM Review**, v. 48, n. 3, p. 569-581, 2006.

CONFEDERAÇÃO BRASILEIRA DE FUTEBOL. **Campeonato Brasileiro Série A 2024**: tabela de jogos. Rio de Janeiro: CBF, 2024. Disponível em: https://www.cbf.com.br. Acesso em: 30 nov. 2026.

GYÖNGYI, Zoltán; GARCIA-MOLINA, Hector; PEDERSEN, Jan. Combating Web spam with TrustRank. *In*: INTERNATIONAL CONFERENCE ON VERY LARGE DATA BASES, 30., 2004, Toronto. **Proceedings** [...]. Toronto: VLDB Endowment, 2004. p. 576-587.

HAVELIWALA, Taher H.; KAMVAR, Sepandar D. **The second eigenvalue of the Google matrix**. Stanford: Stanford University, 2003. Relatório técnico.

HAYES, Brian. First links in the Markov chain. **American Scientist**, v. 101, n. 2, p. 92-97, 2013.

LANGVILLE, Amy N.; MEYER, Carl D. **Google's PageRank and beyond**: the science of search engine rankings. Princeton: Princeton University Press, 2006.

MARKOV, Andrei A. An example of statistical investigation of the text Eugene Onegin concerning the connection of samples in chains. **Science in Context**, v. 19, n. 4, p. 591-600, 2006. Original publicado em 1913.

NORRIS, James R. **Markov chains**. Cambridge: Cambridge University Press, 1997.

PAGE, Lawrence; BRIN, Sergey; MOTWANI, Rajeev; WINOGRAD, Terry. **The PageRank citation ranking**: bringing order to the Web. Stanford: Stanford InfoLab, 1999. Relatório técnico.

UNDFIGHT Remake: código-fonte do jogo. [*S. l.*]: GitHub, 2026. Disponível em: https://github.com/lucas-vinicius-rds/UnDFight-Remake. Acesso em: 5 dez. 2026.

## Créditos de mídia

- **Trilha:** composição original; a melodia é sorteada por uma cadeia de Markov (`filme/score.py`). Piano: Salamander Grand Piano, Alexander Holm (CC BY 3.0). Violino e cello: *tonejs-instruments*. Pads, coro e celesta: FluidR3 GM (MIT). As amostras são baixadas por `filme/baixar_amostras.sh`.
- **Fotos (Wikimedia Commons):** São Petersburgo, Branson DeCou (domínio público); Stanford Main Quad, King of Hearts (CC BY-SA 3.0); Sounion, Oleksandr Troitskyi (CC BY-SA 4.0); busto de Zeus de Otricoli, Museus Vaticanos.
- **Terra:** texturas do repositório three.js (dados NASA). **Matemática na tela:** KaTeX (MIT). **Fontes:** Newsreader, Plus Jakarta Sans, JetBrains Mono, EB Garamond (SIL Open Font License).
- **Textos:** Púchkin, *Eugênio Oniéguin* (1833) e Camões, “Alma minha gentil” (séc. XVI), domínio público. **Placares:** CBF, Série A 2024.
- **Logos de sites:** Wikipédia (Simple Icons, CC0); Google, Reddit, YouTube e GitHub (SVG Logos, CC0), marcas dos respectivos donos, usadas só para fins didáticos. O blog O Pombo-Correio, o manual.pdf, o Clube do Bolo e as Receitas da Vó são fictícios, com ícones desenhados para o seminário.
- **Lutadores do UnDFight:** modelos 3D do jogo [UnDFight Remake](https://github.com/lucas-vinicius-rds/UnDFight-Remake), feito pelo grupo; as regras da torre vêm de `TowerMarkovSelector.cs`. **Escudos dos clubes:** usados apenas para fins didáticos neste seminário.
