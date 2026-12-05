// Carrega o JavaScript real da apresentação (sem navegador) e imprime os números em JSON.
// Usado por tests/test_markov.py para conferir JS (slides) x Python (codigo/markov.py).
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'apresentacao', 'src');
const code = ['core.js', 'demos1.js', 'demos2.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const out = new Function('window', 'document', code + '\nreturn { LA, towerMap, towerNext, FIGHTERS, teamRank, ANTON };')({}, {});
const { LA, towerMap, towerNext, FIGHTERS, teamRank, ANTON } = out;
const P = [[.9, .5], [.1, .5]];
const tr = teamRank(.85);
console.log(JSON.stringify({
  clima: LA.stationary(P),
  anton: LA.stationary(LA.hyper(4, ANTON)),
  torre: Object.fromEntries(FIGHTERS.slice(0, 7).map((f, p) => [f.name, Object.fromEntries(towerMap(p).M.map((row, i) => [FIGHTERS[i].name, row]))])),
  times_pr: tr.pr,
  times_ordem_pr: tr.byPr,
  times_ordem_pontos: tr.byPts,
}));
