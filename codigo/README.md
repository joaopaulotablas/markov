# codigo/ · a matemática do seminário em Python

| Arquivo | O que é |
|---|---|
| `markov.py` | Biblioteca com tudo o que os slides calculam, documentada função por função |
| `markov.ipynb` | Notebook executado, na ordem dos atos, com gráficos e cada número dos slides |
| `tests/test_markov.py` | 17 testes (pytest): um por resultado exibido na apresentação |
| `tests/deck_math.cjs` | Roda o JavaScript dos slides no Node.js para o teste de conferência cruzada |
| `dados/` | Estrofe de Púchkin, soneto de Camões e os 30 jogos do Brasileirão 2024 |

## Rodar

```bash
pip install -r requirements.txt
python -m pytest tests -q        # 17 passed
jupyter notebook markov.ipynb
```

## Funções principais de `markov.py`

| Função | Slide | O que calcula |
|---|---|---|
| `letras`, `contagem_vc`, `vogais_longo_prazo` | Ato 1 · Oniéguin | transições vogal/consoante e a fração de vogais no equilíbrio |
| `passo`, `trajetoria`, `eh_estocastica` | Ato 2 · Simulação 2 | $x^{(k+1)} = P x^{(k)}$ |
| `estacionaria`, `gauss` | Ato 3 · vasos | resolve $(I-P)\pi = 0$ com soma 1, guardando cada etapa da eliminação |
| `segundo_autovalor`, `eh_regular` | Ato 3 · Perron–Frobenius | velocidade $\|\lambda_2\|$ e regularidade |
| `praca` | Ato 3 · praça | 600 pessoas: quantos saem e quantos entram a cada dia |
| `adjacencia`, `hiperlinks`, `matriz_google`, `pagerank` | Ato 4 | matrizes $A$, $H$, $S$ e $G$ |
| `caminhada` | Ato 4 · caminhada e Olimpo | o mensageiro aleatório simulado |
| `metodo_potencias`, `web_sintetica` | Ato 5 | PageRank sem montar $G$; erro cai pelo fator $\alpha$ |
| `sortear_torre`, `distribuicao_proximo`, `torres_possiveis`, `mapa_posicoes` | Ato 6 · torre | porta de `TowerMarkovSelector.cs` do jogo: sorteio dos 6 rivais e chance exata de cada um em cada luta |
| `ranking_times` | Ato 6 · Brasileirão | pontos × PageRank dos clubes |

Convenção do Anton em todo o código: **coluna = estado de origem, linha = destino**, colunas somando 1.
