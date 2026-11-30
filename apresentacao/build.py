import json, re
import pathlib
AQUI=pathlib.Path(__file__).resolve().parent
S=str(AQUI/"src")
css=open(f"{S}/style.css").read()
css=css.replace("#navl,#navr{position:absolute;top:0;bottom:46px;width:9%;z-index:15;cursor:pointer;background:transparent;border:0}\n#navl{left:0;cursor:w-resize}#navr{right:0;cursor:e-resize}\n","")
css=css.replace("#tools{position:absolute;top:18px;right:20px;z-index:30;display:flex;gap:8px;opacity:.0;transition:opacity .3s}","#tools{position:absolute;top:18px;right:20px;z-index:30;display:flex;gap:8px;opacity:.35;transition:opacity .3s}")
css+="""
#chrome .nav{pointer-events:auto;display:flex;gap:6px}
#chrome .nav button{width:34px;height:34px;border-radius:50%;border:1px solid rgba(120,110,95,.35);background:transparent;cursor:pointer;color:inherit;font:600 16px/1 var(--sans);display:grid;place-items:center}
#chrome .nav button:hover{background:rgba(120,110,95,.15)}
#chrome .an{min-width:110px}
.wx-day span{font:600 14px/1.4 var(--sans);color:#B6AE9F}
"""
slides=open(f"{S}/slides.html").read()
slides=slides.replace('<li><b>K. Bryan e T. Leise.</b>','<li class="no-tex"><b>K. Bryan e T. Leise.</b>')
gods=json.load(open(AQUI/"ascii"/"ascii_deuses.json"))
js="\n".join(open(f"{S}/{f}").read() for f in ["core.js","demos1.js","demos2.js","olympus.js"])
html=f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Seminário Markov e PageRank</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&family=Plus+Jakarta+Sans:wght@400..700&family=JetBrains+Mono:wght@400..600&family=EB+Garamond:wght@400..500&display=swap">
<link rel="stylesheet" href="lib/katex.css">
<style>
{css}
</style>
</head>
<body>
<div id="viewport"><div id="stage">
{slides}
<div id="chrome"><span class="an"></span><div class="acts"></div><span class="pg"></span><div class="nav"><button id="bPrev" aria-label="Slide anterior">‹</button><button id="bNext" aria-label="Próximo slide">›</button></div></div>
<div id="tools">
  <button id="bSound" aria-label="Som (M)"></button>
  <button id="bNotes" aria-label="Notas do apresentador (N)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/></svg></button>
  <button id="bOver" aria-label="Todos os slides (O)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/></svg></button>
  <button id="bFull" aria-label="Tela cheia (F)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
  <button id="bHelp" aria-label="Atalhos (H)">?</button>
</div>
<div id="notes" class="overlay"><div class="nh"><span id="notesTitle"></span><span class="timer" id="notesTimer">00:00</span></div><div id="notesBody"></div></div>
<div id="overview" class="overlay"><h2>Todos os slides</h2><div class="ov" id="ovList"></div></div>
<div id="help" class="overlay">
  <div><kbd>→</kbd>avançar passo ou slide</div><div><kbd>←</kbd>voltar</div><div><kbd>N</kbd>notas do apresentador e cronômetro</div>
  <div><kbd>O</kbd>visão geral dos slides</div><div><kbd>M</kbd>ligar ou desligar o som</div><div><kbd>F</kbd>tela cheia</div>
  <div><kbd>12</kbd><kbd>↵</kbd>ir para o slide 12</div><div><kbd>Esc</kbd>fechar painéis</div>
</div>
</div></div>
<script src="lib/katex.min.js"></script>
<script src="lib/auto-render.min.js"></script>
<script src="audio/notas.js"></script>
<script>
{{
const ASCII_GODS = {json.dumps(gods, ensure_ascii=False)};
{js}
const boot = () => {{ window.DECK = {{ deck, go, goId, next, prev, DEMOS, SND, LA }}; initDeck(); $('#bPrev').onclick = () => prev(); $('#bNext').onclick = () => {{ SND.init(); next(); }}; }};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}}
</script>
</body>
</html>
"""
open(AQUI/"index.html","w").write(html)
print(len(html)//1024,"KB")
