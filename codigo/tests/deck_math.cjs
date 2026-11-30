// Carrega o JavaScript real da apresentação (sem navegador) e imprime os números em JSON.
// Usado por tests/test_markov.py para conferir JS (slides) x Python (codigo/markov.py).
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'apresentacao', 'src');
const code = ['core.js', 'demos1.js', 'demos2.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const out = new Function('window', 'document', code + '\nreturn { LA, towerMatrix, teamRank, ANTON };')({}, {});
const { LA, towerMatrix, teamRank, ANTON } = out;
const P = [[.9, .5], [.1, .5]];
const tr = teamRank(.85);
console.log(JSON.stringify({
  clima: LA.stationary(P),
  anton: LA.stationary(LA.hyper(4, ANTON)),
  chefe: LA.stationary(towerMatrix(0))[7],
  chefe_agressivo: LA.stationary(towerMatrix(1))[7],
  times_pr: tr.pr,
  times_ordem_pr: tr.byPr,
  times_ordem_pontos: tr.byPts,
}));
