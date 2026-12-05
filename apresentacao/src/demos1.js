// ============================================================ filme de abertura
DEMOS.film = {
  init(sl) {
    const v = $('#film'), gate = $('#gate');
    const play = async () => {
      await SND.init();
      v.muted = !SND.on; v.currentTime = 0;
      try { await v.play(); } catch (e) { v.muted = true; try { await v.play(); } catch (e2) { } }
      gate.classList.add('hide'); sl.classList.add('playing');
    };
    $('#playFilm').onclick = play;
    $('#skipFilm').onclick = () => go(deck.cur + 1);
    v.addEventListener('timeupdate', () => { $('#filmProg').style.width = (v.currentTime / (v.duration || 72) * 100) + '%'; });
    v.addEventListener('ended', () => { if (deck.slides[deck.cur] === sl) go(deck.cur + 1); });
    v.addEventListener('click', () => { if (v.paused) v.play(); else v.pause(); });
  },
  enter(sl) { if (!sl.classList.contains('playing')) $('#gate').classList.remove('hide'); },
  leave(sl) { const v = $('#film'); v.pause(); sl.classList.remove('playing'); $('#gate').classList.remove('hide'); $('#filmProg').style.width = '0'; },
};

// ============================================================ capa: constelação viva
DEMOS.capa = {
  init(sl) {
    this.cv = $('#capaCv', sl);
    const r = mulberry(7);
    this.pts = [];
    for (let i = 0; i < 11; i++) this.pts.push([1130 + r() * 380, 330 + r() * 430]);
    this.pts.sort((a, b) => a[0] - b[0]);
    this.edges = this.pts.map((p, i) => this.pts.map((q, j) => [j, Math.hypot(p[0] - q[0], p[1] - q[1])]).filter(e => e[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 3).map(e => e[0]));
    this.cur = 0; this.from = 0; this.t = 0; this.trail = [];
    this.cv.addEventListener('pointerdown', e => {
      const [x, y] = stagePt(e, sl); let best = -1, bd = 60;
      this.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
      if (best >= 0) { this.from = this.cur; this.cur = best; this.t = 0; SND.note(PENTA[best % PENTA.length], .45); }
    });
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, sl); this.c = c;
    let acc = 0;
    this.stop = loop((dt, now) => {
      acc += dt; this.t += dt;
      if (acc > 0.9) { acc = 0; this.from = this.cur; this.cur = this.edges[this.cur][Math.floor(Math.random() * 3)]; this.t = 0; }
      c.clearRect(0, 0, w, h);
      c.lineWidth = 1.2;
      this.pts.forEach((p, i) => this.edges[i].forEach(j => { c.strokeStyle = 'rgba(31,30,27,.08)'; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(...p); c.lineTo(...this.pts[j]); c.stroke(); }));
      c.setLineDash([]);
      this.pts.forEach(p => { c.fillStyle = 'rgba(31,30,27,.28)'; c.beginPath(); c.arc(p[0], p[1], 5, 0, 7); c.fill(); });
      const a = this.pts[this.from], b = this.pts[this.cur], k = eio(clamp(this.t / .32));
      const ct = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 60];
      const pos = [(1 - k) ** 2 * a[0] + 2 * (1 - k) * k * ct[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * (1 - k) * k * ct[1] + k * k * b[1]];
      if (this.t < .9) { c.strokeStyle = `rgba(217,119,87,${.5 * (1 - this.t / .9)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...ct, ...pos); c.stroke(); }
      if (this.t > .32 && this.t < 1) { c.strokeStyle = `rgba(217,119,87,${.4 * (1 - (this.t - .32) / .68)})`; c.beginPath(); c.arc(b[0], b[1], 14 + 30 * eout((this.t - .32) / .68), 0, 7); c.stroke(); }
      c.fillStyle = COL.clay; c.beginPath(); c.arc(pos[0], pos[1], 12, 0, 7); c.fill();
    });
  },
  leave() { this.stop && this.stop(); },
};

// ============================================================ busca sem ordem
DEMOS.search = {
  R: [
    { u: 'compre-agora.biz/markov', d: 'Site comercial · repete “markov” no rodapé' },
    { u: 'universidade.edu/alglin', d: 'Notas de aula de Álgebra Linear' },
    { u: 'pt.wikipedia.org/wiki/Cadeias_de_Markov', d: 'Verbete da Wikipédia citado por dezenas de cursos', s: 'wiki' },
    { u: 'blog-da-ana.net/resumo', d: 'Resumo de uma estudante, poucas visitas' },
  ],
  init(sl) {
    const box = $('#sres', sl);
    box.innerHTML = this.R.map((r, i) => `<div class="res" data-i="${i}"><span class="pos">?</span><div><div class="u">${r.s ? `<img class="fav" src="${siteSrc(SITE[r.s])}" alt="">` : ''}${r.u}</div><div class="d">${r.d}</div></div></div>`).join('');
    this.order = [0, 1, 2, 3]; this.place();
    $('#sshuffle', sl).onclick = () => { for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; } this.place(); SND.whoosh(.1); };
  },
  place() { $$('#sres .res').forEach(e => { e.style.top = (this.order.indexOf(+e.dataset.i) * 94) + 'px'; }); },
  enter(sl) {
    const q = 'cadeias de markov', out = $('#sq', sl); out.textContent = ''; let i = 0;
    clearInterval(this.iv); this.iv = setInterval(() => { out.textContent = q.slice(0, ++i); SND.tick(.05, 3200); if (i >= q.length) clearInterval(this.iv); }, 70);
  },
  leave() { clearInterval(this.iv); },
};

// ============================================================ spam de palavras
DEMOS.spam = {
  P: [{ n: 'pt.wikipedia.org', s: 'wiki', w: 14, l: .41 }, { n: 'universidade.edu', w: 9, l: .33 }, { n: 'blog-da-ana.net', w: 6, l: .16 }, { n: 'compre-agora.biz', w: 3, l: .03, spam: true }],
  init(sl) {
    this.mode = 'words';
    $('#spamBars', sl).innerHTML = this.P.map((p, i) => `<div class="bar" data-i="${i}"><span>${p.s ? siteTag({ ...SITE[p.s], n: p.n }) : p.n}</span><div class="tr"><div class="fl" style="${p.spam ? 'background:var(--clay)' : ''}"></div></div><output></output></div>`).join('');
    const inp = $('#spamN', sl);
    inp.oninput = () => { rangeFill(inp); this.draw(sl); };
    $$('#spamMode button', sl).forEach(b => b.onclick = () => { $$('#spamMode button', sl).forEach(x => x.classList.toggle('on', x === b)); this.mode = b.dataset.m; this.draw(sl); SND.tick(.1); });
    this.wasTop = false; this.draw(sl);
  },
  draw(sl) {
    const N = +$('#spamN', sl).value; $('#spamOut', sl).textContent = N + '×';
    const vals = this.P.map(p => this.mode === 'words' ? p.w + (p.spam ? N : 0) : p.l);
    const mx = Math.max(...vals); const order = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]);
    const box = $('#spamBars', sl);
    order.forEach((i, r) => { const row = $(`.bar[data-i="${i}"]`, box); box.appendChild(row); $('.fl', row).style.width = (vals[i] / mx * 100) + '%'; $('output', row).textContent = this.mode === 'words' ? vals[i] + '×' : pct(vals[i], 0); });
    const top = order[0] === 3;
    if (top && !this.wasTop) SND.note('Fs3', .4); this.wasTop = top;
    $('#spamMsg', sl).textContent = this.mode === 'words'
      ? (top ? `Com ${N} repetições escondidas a loja virou a 1ª página. Ninguém confere o texto.` : 'Arraste: quantas repetições bastam para a loja roubar o 1º lugar?')
      : 'Por links, a loja fica em último: quase ninguém aponta para ela, e repetir palavra não muda isso.';
  },
};

// ============================================================ o mensageiro aleatório (6 páginas)
DEMOS.messenger = {
  N: [{ n: 'Wikipédia', s: 'wiki', x: .48, y: .30 }, { n: 'GitHub', s: 'gh', x: .16, y: .22 }, { n: 'O Pombo-Correio', s: 'pombo', x: .82, y: .2 }, { n: 'YouTube', s: 'yt', x: .86, y: .66 }, { n: 'Reddit', s: 'reddit', x: .5, y: .78 }, { n: 'compre-agora.biz', s: 'loja', x: .13, y: .7 }],
  L: { 0: [1, 2, 4], 1: [0, 5], 2: [0, 3], 3: [0, 4], 4: [0, 1, 2], 5: [1] },
  init(sl) {
    this.host = $('#msgFig', sl); this.cv = $('canvas', this.host);
    this.img = new Image(); this.img.src = 'img/hermes.png';
    this.visits = Array(6).fill(0); this.n = 0; this.cur = 0; this.from = 0; this.t = 1; this.speed = 1; this.paused = false;
    $('#msgToggle', sl).onclick = () => { this.paused = !this.paused; $('#msgToggle', sl).textContent = this.paused ? 'Continuar' : 'Pausar'; };
    $('#msgFast', sl).onclick = () => { this.speed = this.speed === 1 ? 14 : 1; $('#msgFast', sl).textContent = this.speed === 1 ? 'Acelerar' : 'Desacelerar'; };
  },
  hop() {
    this.from = this.cur;
    const o = this.L[this.cur];
    this.cur = Math.random() < .85 ? o[Math.floor(Math.random() * o.length)] : Math.floor(Math.random() * 6);
    this.visits[this.cur]++; this.n++; this.t = 0;
    if (this.speed === 1 || this.n % 4 === 0) SND.note(PENTA[[5, 2, 7, 9, 4, 0][this.cur]], this.speed === 1 ? .42 : .22, (this.N[this.cur].x - .5) * 1.2, .9);
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, this.host);
    const P = this.N.map(p => [p.x * w, p.y * h]);
    let acc = 0;
    this.stop = loop(dt => {
      if (!this.paused) { acc += dt * this.speed; this.t += dt * this.speed; while (acc > .62) { acc -= .62; this.hop(); } }
      c.clearRect(0, 0, w, h);
      // links
      c.lineWidth = 1.6;
      for (const [j, outs] of Object.entries(this.L)) for (const i of outs) arrow(c, P[j], P[i], 'rgba(31,30,27,.35)', 64);
      const tot = Math.max(1, this.n);
      this.N.forEach((p, i) => {
        const share = this.visits[i] / tot, r = 36 + 70 * Math.sqrt(share);
        c.fillStyle = i === this.cur ? COL.clayS : COL.card; c.strokeStyle = i === this.cur ? COL.clay : 'rgba(31,30,27,.55)'; c.lineWidth = 1.6;
        c.beginPath(); c.arc(P[i][0], P[i][1], r, 0, 7); c.fill(); c.stroke();
        c.fillStyle = COL.ink; c.font = '400 30px Newsreader'; c.textAlign = 'center'; const L = Math.max(24, r * .62); drawSite(c, SITE[p.s], P[i][0], P[i][1] - r * .3, L); c.font = `400 ${Math.round(Math.min(30, 16 + r * .2))}px Newsreader`; c.fillText(this.n ? pct(share, 0) : '—', P[i][0], P[i][1] + r * .3 + 12);
        c.fillStyle = COL.muted; c.font = '600 16px "Plus Jakarta Sans"'; c.fillText(p.n, P[i][0], P[i][1] + r + 24);
      });
      // Hermes
      const a = P[this.from], b = P[this.cur], k = eio(clamp(this.t / .45));
      const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 90 - 46;
      if (this.img.complete && this.img.naturalWidth) {
        const hh = 96, ww = hh * this.img.naturalWidth / this.img.naturalHeight;
        c.save(); c.translate(x, y); if (b[0] < a[0]) c.scale(-1, 1); c.drawImage(this.img, -ww / 2, -hh / 2, ww, hh); c.restore();
      }
      $('#msgCount', sl).textContent = this.n.toLocaleString('pt-BR') + ' saltos';
    });
  },
  leave() { this.stop && this.stop(); },
};
function arrow(c, a, b, col, pad = 40, bend = .12, w = 1.6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1) return;
  const ct = [(a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend];
  const q = k => [(1 - k) ** 2 * a[0] + 2 * (1 - k) * k * ct[0] + k * k * b[0], (1 - k) ** 2 * a[1] + 2 * (1 - k) * k * ct[1] + k * k * b[1]];
  const k0 = pad / L, k1 = 1 - pad / L; if (k1 <= k0) return;
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); const s = q(k0); c.moveTo(...s);
  for (let i = 1; i <= 20; i++) c.lineTo(...q(lerp(k0, k1, i / 20))); c.stroke();
  const e = q(k1), e0 = q(k1 - .03), an = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
  c.fillStyle = col; c.beginPath(); c.moveTo(...e); c.lineTo(e[0] - 11 * Math.cos(an - .45), e[1] - 11 * Math.sin(an - .45)); c.lineTo(e[0] - 11 * Math.cos(an + .45), e[1] - 11 * Math.sin(an + .45)); c.fill();
}

// ============================================================ roteiro
DEMOS.roadmap = { init(sl) { $$('[data-go]', sl).forEach(b => b.onclick = () => goId(b.dataset.go)); } };

// ============================================================ memória curta (diagrama vivo)
DEMOS.memory = {
  EX: {
    clima: { s: ['☀ Sol', '☂ Chuva'], pos: [[.29, .5], [.71, .5]], col: [COL.sun, COL.sky], P: [[.9, .5], [.1, .5]] },
    tab: { s: ['1', '2', '3', '4', '5', '6'], pos: null, col: null, P: null },
    web: { s: ['A', 'B', 'C'], pos: [[.5, .2], [.2, .78], [.8, .78]], col: [COL.ink, COL.ink, COL.ink], P: [[0, 0, 1], [.5, 0, 0], [.5, 1, 0]] },
  },
  init(sl) {
    const T = Array.from({ length: 6 }, () => Array(6).fill(0));
    for (let j = 0; j < 6; j++) for (let d = 1; d <= 3; d++) T[(j + d) % 6][j] += 1 / 3;
    this.EX.tab.P = T; this.EX.tab.pos = Array.from({ length: 6 }, (_, i) => [.5 + .34 * Math.cos(-Math.PI / 2 + i * Math.PI / 3), .5 + .38 * Math.sin(-Math.PI / 2 + i * Math.PI / 3)]); this.EX.tab.col = Array(6).fill(COL.ink);
    this.host = $('#memFig', sl); this.cv = $('canvas', this.host);
    this.ex = 'clima'; this.reset(sl);
    $$('#memEx button', sl).forEach(b => b.onclick = () => { $$('#memEx button', sl).forEach(x => x.classList.toggle('on', x === b)); this.ex = b.dataset.e; this.reset(sl); });
    $('#memStep', sl).onclick = () => this.step(sl);
    $('#memReset', sl).onclick = () => this.reset(sl);
    $('#memAuto', sl).onclick = () => { if (this.iv) this.stopAuto(sl); else { this.iv = setInterval(() => this.step(sl), 1100); $('#memAuto', sl).textContent = 'Parar'; } };
  },
  stopAuto(sl) { clearInterval(this.iv); this.iv = null; $('#memAuto', sl).textContent = 'Automático'; },
  reset(sl) { this.cur = 0; this.from = 0; this.t = 1; this.hist = []; this.n = 0; this.strip(sl); },
  step(sl) {
    const P = this.EX[this.ex].P; this.hist.push({ s: this.cur, born: performance.now() / 1000 });
    this.from = this.cur; this.cur = sample(P.map(r => r[this.cur])); this.t = 0; this.n++;
    SND.note(PENTA[3 + this.cur], .4, 0, .9); this.strip(sl);
  },
  strip(sl) {
    const E = this.EX[this.ex];
    $('#memHist', sl).innerHTML = this.hist.slice(-7).map((h, i, a) => `<span style="opacity:${.25 + .75 * (i + 1) / a.length}">${E.s[h.s]}</span>`).join('') || '<span style="background:transparent">ainda vazio</span>';
    $('#memNow', sl).textContent = E.s[this.cur]; $('#memDay', sl).textContent = 'passo ' + this.n;
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, this.host);
    this.stop = loop((dt, now) => {
      this.t = Math.min(1, this.t + dt / .5);
      const E = this.EX[this.ex], n = E.s.length, R = n === 2 ? 56 : n === 3 ? 50 : 40;
      const P = E.pos.map(p => [p[0] * w, p[1] * h]);
      c.clearRect(0, 0, w, h);
      const curve = (j, i) => { const a = P[j], b = P[i]; if (i === j) return null; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, bend = n === 2 ? 60 : 26; const a2 = [a[0] + ux * R, a[1] + uy * R], b2 = [b[0] - ux * (R + 4), b[1] - uy * (R + 4)]; return { a2, b2, ct: [(a2[0] + b2[0]) / 2 - uy * bend, (a2[1] + b2[1]) / 2 + ux * bend] }; };
      const settled = this.t >= 1;
      // setas
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const p = E.P[i][j]; if (!p) continue; const on = settled && j === this.cur;
        const col = on ? COL.clay : 'rgba(31,30,27,.16)', lw = on ? 2 + p * 9 : 1.4;
        if (i === j) { const a = P[j], dir = a[0] < w / 2 ? -1 : 1; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0] + dir * R * .7, a[1] - R * .7); c.bezierCurveTo(a[0] + dir * (R + 85), a[1] - 105, a[0] + dir * (R + 85), a[1] + 105, a[0] + dir * R * .7, a[1] + R * .7); c.stroke();
          if (on) { c.fillStyle = COL.clayD; c.font = '400 26px Newsreader'; c.textAlign = 'center'; c.fillStyle = COL.card; c.beginPath(); c.arc(a[0] + dir * (R + 64), a[1], 24, 0, 7); c.fill(); c.fillStyle = COL.clayD; c.fillText(pct(p, 0), a[0] + dir * (R + 64), a[1] + 9); } continue; }
        const q = curve(j, i); c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(...q.a2); c.quadraticCurveTo(...q.ct, ...q.b2); c.stroke();
        const an = Math.atan2(q.b2[1] - q.ct[1], q.b2[0] - q.ct[0]), hs = on ? 14 : 9; c.fillStyle = col; c.beginPath(); c.moveTo(...q.b2); c.lineTo(q.b2[0] - hs * Math.cos(an - .45), q.b2[1] - hs * Math.sin(an - .45)); c.lineTo(q.b2[0] - hs * Math.cos(an + .45), q.b2[1] - hs * Math.sin(an + .45)); c.fill();
        if (on) { const m = [.25 * q.a2[0] + .5 * q.ct[0] + .25 * q.b2[0], .25 * q.a2[1] + .5 * q.ct[1] + .25 * q.b2[1]]; c.fillStyle = COL.card; c.beginPath(); c.arc(m[0], m[1], 24, 0, 7); c.fill(); c.fillStyle = COL.clayD; c.font = '400 22px Newsreader'; c.textAlign = 'center'; c.fillText(pct(p, 0), m[0], m[1] + 8); }
      }
      // pegadas que se apagam
      const nowS = now; this.hist.slice(-6).forEach((hh, k, arr) => { const age = nowS - hh.born, a = Math.max(0, 1 - age / 2.4) * (k + 1) / arr.length; if (a <= 0) return; const p = P[hh.s]; c.fillStyle = `rgba(217,119,87,${.5 * a})`; c.beginPath(); c.arc(p[0] + (k - 3) * 9, p[1] + R + 16, 4, 0, 7); c.fill(); });
      // estados
      for (let i = 0; i < n; i++) { const on = i === this.cur && settled; c.fillStyle = on ? COL.clayS : COL.card; c.strokeStyle = on ? COL.clay : E.col[i]; c.lineWidth = on ? 3 : 1.8; c.beginPath(); c.arc(P[i][0], P[i][1], R, 0, 7); c.fill(); c.stroke(); c.fillStyle = E.col[i] === COL.ink ? COL.ink : E.col[i]; c.font = `400 ${n === 2 ? 28 : 30}px Newsreader`; c.textAlign = 'center'; c.fillText(E.s[i], P[i][0], P[i][1] + 10); }
      // ficha que salta
      const a = P[this.from], b = P[this.cur], k = eio(this.t), lift = this.from === this.cur ? 90 : 60;
      const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k) - R - 18 - Math.sin(k * Math.PI) * lift;
      c.fillStyle = COL.clay; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill();
    });
  },
  leave(sl) { this.stop && this.stop(); this.stopAuto(sl); },
};

// ============================================================ Oniéguin
DEMOS.onegin = {
  TX: {
    ru: { src: 'Eugênio Oniéguin, cap. 1, estrofe I · 1833', v: 'аеёиоуыэюя', skip: 'ъь', t: `Мой дядя самых честных правил,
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
Когда же чёрт возьмёт тебя!` },
    pt: { src: 'Camões, soneto “Alma minha gentil” · séc. XVI', v: 'aeiouáàâãéêíóôõú', skip: '', t: `Alma minha gentil, que te partiste
Tão cedo desta vida, descontente,
Repousa lá no Céu eternamente
E viva eu cá na terra sempre triste.
Se lá no assento etéreo, onde subiste,
Memória desta vida se consente,
Não te esqueças daquele amor ardente
Que já nos olhos meus tão puro viste.
E se vires que pode merecer-te
Alguma cousa a dor que me ficou
Da mágoa, sem remédio, de perder-te,
Roga a Deus, que teus anos encurtou,
Que tão cedo de cá me leve a ver-te,
Quão cedo de meus olhos te levou.` },
  },
  MK: { VV: .128, VC: .872, CV: .663, CC: .337 },
  init(sl) {
    this.lang = 'ru'; this.build(sl);
    $$('#poemLang button', sl).forEach(b => b.onclick = () => { $$('#poemLang button', sl).forEach(x => x.classList.toggle('on', x === b)); this.lang = b.dataset.l; this.pause(sl); this.build(sl); });
    $('#poemPlay', sl).onclick = () => this.iv ? this.pause(sl) : this.play(sl);
    $('#poemAll', sl).onclick = () => { this.pause(sl); while (this.i < this.L.length) this.adv(sl, true); this.stats(sl); SND.chord(['C4', 'E4', 'G4', 'C5'], .3); };
    $('#poemReset', sl).onclick = () => { this.pause(sl); this.build(sl); };
  },
  build(sl) {
    const T = this.TX[this.lang]; $('#poemSrc', sl).textContent = T.src;
    const box = $('#poem', sl); this.L = []; let h = '';
    for (const ch of T.t) {
      const lo = ch.toLowerCase();
      if (/\p{L}/u.test(ch) && !T.skip.includes(lo)) { h += `<span class="L" data-k="${this.L.length}">${esc(ch)}</span>`; this.L.push(T.v.includes(lo)); }
      else h += esc(ch);
    }
    box.innerHTML = h; this.spans = $$('.L', box);
    this.i = 0; this.cnt = { VV: 0, VC: 0, CV: 0, CC: 0 }; this.nv = 0; this.stats(sl);
  },
  adv(sl, quiet) {
    const k = this.i, v = this.L[k];
    if (k > 0) { const p = this.L[k - 1]; this.cnt[(p ? 'V' : 'C') + (v ? 'V' : 'C')]++; }
    if (v) this.nv++;
    const s = this.spans[k]; s.classList.add(v ? 'v' : 'c');
    if (!quiet) { this.spans.forEach(x => x.classList.remove('cur')); s.classList.add('cur'); if (v) SND.note(this.L[k - 1] ? 'E5' : 'A4', .4, .3, .5); else SND.tick(.07, 1600); this.last = k > 0 ? (this.L[k - 1] ? 'V' : 'C') + (v ? 'V' : 'C') : null; }
    this.i++;
  },
  play(sl) { $('#poemPlay', sl).textContent = 'Pausar'; this.iv = setInterval(() => { if (this.i >= this.L.length) { this.pause(sl); return; } this.adv(sl); this.stats(sl); }, 85); },
  pause(sl) { clearInterval(this.iv); this.iv = null; $('#poemPlay', sl).textContent = 'Ler'; },
  stats(sl) {
    const c = this.cnt, fromV = c.VV + c.VC, fromC = c.CV + c.CC;
    const cell = (key, lbl, num, den) => `<div class="vc-cell ${this.last === key ? 'hl' : ''}"><div class="k">${lbl}</div><div class="p">${den ? pct(num / den) : '—'}</div><div class="m">${num} de ${den} · Markov: ${pct(this.MK[key])}</div></div>`;
    $('#vcGrid', sl).innerHTML = cell('VV', 'vogal → vogal', c.VV, fromV) + cell('VC', 'vogal → consoante', c.VC, fromV) + cell('CV', 'consoante → vogal', c.CV, fromC) + cell('CC', 'consoante → consoante', c.CC, fromC);
    $('#vcShare', sl).textContent = this.i ? pct(this.nv / this.i) : '—';
    $('#vcCmp', sl).textContent = `${this.i} de ${this.L.length} letras lidas · Markov, 1913: 43,2% em 20.000 letras.`;
  },
  leave(sl) { this.pause(sl); },
};

// ============================================================ diagrama V/C com controles
DEMOS.vcdiagram = {
  init(sl) {
    this.host = $('#vcFig', sl); this.svg = $('svg', this.host);
    const a = $('#pvv', sl), b = $('#pvc', sl);
    a.oninput = b.oninput = () => { rangeFill(a); rangeFill(b); this.draw(sl); };
    $('#vcMarkov', sl).onclick = () => { a.value = .128; b.value = .663; rangeFill(a); rangeFill(b); this.draw(sl); SND.chord(['A4', 'E5'], .3); };
  },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    const pvv = +$('#pvv', sl).value, pvc = +$('#pvc', sl).value;
    $('#pvvO', sl).textContent = dec(pvv); $('#pvcO', sl).textContent = dec(pvc);
    const { w, h } = svgFit(this.svg, this.host); const s = this.svg; s.innerHTML = '';
    const V = [w * .37, h * .5], C = [w * .63, h * .5], R = 50;
    const curve = (a, b, bend, wd, col, lbl, ly) => {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + bend];
      el('path', { d: `M${a[0]} ${a[1] + Math.sign(bend) * 30} Q${m[0]} ${m[1] + bend * .6} ${b[0]} ${b[1] + Math.sign(bend) * 30}`, fill: 'none', stroke: col, 'stroke-width': 1 + wd * 14, 'stroke-linecap': 'round', opacity: .85 }, s);
      const t = el('text', { x: m[0], y: ly, 'text-anchor': 'middle', 'font-size': 24, fill: COL.ink, 'font-family': 'Newsreader' }, s); t.textContent = dec(lbl);
    };
    const loopP = (c0, dir, wd, lbl) => {
      const x = c0[0] + dir * R;
      el('path', { d: `M${x} ${c0[1] - 22} C${x + dir * 86} ${c0[1] - 80}, ${x + dir * 86} ${c0[1] + 80}, ${x} ${c0[1] + 22}`, fill: 'none', stroke: COL.ink2, 'stroke-width': 1 + wd * 14, opacity: .85, 'stroke-linecap': 'round' }, s);
      const t = el('text', { x: x + dir * 74, y: c0[1] + 8, 'text-anchor': dir > 0 ? 'start' : 'end', 'font-size': 24, fill: COL.ink, 'font-family': 'Newsreader' }, s); t.textContent = dec(lbl);
    };
    curve(V, C, -60, 1 - pvv, COL.ink2, 1 - pvv, h * .5 - 92);
    curve(C, V, 60, pvc, COL.clay, pvc, h * .5 + 112);
    loopP(V, -1, pvv, pvv); loopP(C, 1, 1 - pvc, 1 - pvc);
    for (const [p, l, f, tc] of [[V, 'V', COL.clayS, COL.clayD], [C, 'C', COL.card, COL.ink]]) {
      el('circle', { cx: p[0], cy: p[1], r: R, fill: f, stroke: tc, 'stroke-width': 2 }, s);
      const t = el('text', { x: p[0], y: p[1] + 16, 'text-anchor': 'middle', 'font-size': 46, fill: tc, 'font-family': 'Newsreader' }, s); t.textContent = l;
    }
    const piV = pvc / (1 - pvv + pvc || 1);
    $('#vcLong', sl).innerHTML = `A longo prazo: <b>${pct(piV)}</b> de vogais`;
  },
};

// ============================================================ 2 estados → novelo → matriz
DEMOS.explode = {
  init(sl) {
    this.host = $('#explFig', sl); this.svg = $('svg', this.host); this.mode = '2';
    $$('#explN button', sl).forEach(b => b.onclick = () => { $$('#explN button', sl).forEach(x => x.classList.toggle('on', x === b)); this.mode = b.dataset.n; this.draw(); SND.whoosh(.1); });
  },
  enter() { this.draw(); },
  draw() {
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const r = mulberry(12);
    if (this.mode === 'm') {
      const n = 12, cs = Math.min(w, h) * .8 / n, x0 = (w - cs * n) / 2, y0 = (h - cs * n) / 2;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const v = r() < .35 ? r() : 0;
        const c = el('rect', { x: x0 + j * cs + 2, y: y0 + i * cs + 2, width: cs - 4, height: cs - 4, rx: 4, fill: v ? `rgba(196,96,62,${.15 + v * .8})` : COL.oat }, s);
        c.innerHTML = `<animate attributeName="opacity" from="0" to="1" dur=".4s" begin="${(i + j) * .02}s" fill="freeze"/>`; c.setAttribute('opacity', 0);
      }
      const t = el('text', { x: w / 2, y: y0 - 16, 'text-anchor': 'middle', 'font-size': 18, fill: COL.muted }, s); t.textContent = 'coluna = de onde sai · linha = para onde vai';
      return;
    }
    const n = this.mode === '2' ? 2 : 12;
    const P = Array.from({ length: n }, (_, i) => n === 2 ? [w * (.3 + .4 * i), h / 2] : [w / 2 + Math.cos(i / n * 6.283) * w * .36, h / 2 + Math.sin(i / n * 6.283) * h * .38]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && (n === 2 || r() < .38)) {
      const a = P[i], b = P[j], m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * .15, (a[1] + b[1]) / 2 - (b[0] - a[0]) * .15];
      el('path', { d: `M${a[0]} ${a[1]} Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`, fill: 'none', stroke: 'rgba(31,30,27,.35)', 'stroke-width': n === 2 ? 3 : 1.2 }, s);
    }
    P.forEach((p, i) => { el('circle', { cx: p[0], cy: p[1], r: n === 2 ? 56 : 22, fill: i ? COL.card : COL.clayS, stroke: COL.ink, 'stroke-width': 1.5 }, s); if (n === 2) { const t = el('text', { x: p[0], y: p[1] + 14, 'text-anchor': 'middle', 'font-size': 40, 'font-family': 'Newsreader' }, s); t.textContent = i ? 'C' : 'V'; } });
  },
};

// ============================================================ Ato 2: céu como cadeia de Markov
DEMOS.weatherbg = {
  init(sl) { this.cv = $('#wxCv', sl); this.state = 0; this.mix = 0; this.day = 1; this.hist = [0]; this.drops = Array.from({ length: 420 }, () => [Math.random(), Math.random(), .6 + Math.random() * .8]); },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, sl); let acc = 0;
    this.stop = loop((dt, now) => {
      acc += dt;
      if (acc > 2.6) { acc = 0; const P = [[.9, .5], [.1, .5]]; this.state = sample(P.map(r => r[this.state])); this.day++; this.hist.push(this.state); this.hist = this.hist.slice(-12); SND.note(this.state ? 'E4' : 'G4', .22); }
      this.mix = lerp(this.mix, this.state, dt * 1.4);
      const m = this.mix;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, `rgb(${lerp(36, 24, m)},${lerp(52, 30, m)},${lerp(92, 40, m)})`);
      g.addColorStop(.62, `rgb(${lerp(196, 52, m)},${lerp(126, 62, m)},${lerp(84, 74, m)})`);
      g.addColorStop(1, `rgb(${lerp(64, 22, m)},${lerp(44, 26, m)},${lerp(34, 30, m)})`);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // sol
      const sx = w * .72, sy = h * .42 + m * 120;
      const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 360); sg.addColorStop(0, `rgba(255,226,170,${.95 * (1 - m)})`); sg.addColorStop(.2, `rgba(255,190,110,${.5 * (1 - m)})`); sg.addColorStop(1, 'rgba(255,160,90,0)');
      c.fillStyle = sg; c.fillRect(0, 0, w, h);
      // nuvens
      for (let i = 0; i < 7; i++) { const cx = (i * 260 + now * 14 * (1 + i % 3)) % (w + 400) - 200, cy = 120 + (i * 53) % 220; const cg = c.createRadialGradient(cx, cy, 10, cx, cy, 240); cg.addColorStop(0, `rgba(${lerp(255, 120, m)},${lerp(235, 128, m)},${lerp(220, 140, m)},${.10 + .32 * m})`); cg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = cg; c.fillRect(cx - 240, cy - 240, 480, 480); }
      // chuva
      if (m > .05) { c.strokeStyle = `rgba(190,210,235,${.35 * m})`; c.lineWidth = 1.2; c.beginPath(); for (const d of this.drops) { const x = ((d[0] * w + now * 60 * d[2]) % w), y = ((d[1] * h + now * 900 * d[2]) % h); c.moveTo(x, y); c.lineTo(x - 6, y + 22 * d[2]); } c.stroke(); }
      // horizonte
      c.fillStyle = 'rgba(10,8,6,.55)'; c.beginPath(); c.moveTo(0, h * .78); for (let x = 0; x <= w; x += 40) c.lineTo(x, h * .78 - Math.sin(x * .004) * 30 - Math.sin(x * .013) * 12); c.lineTo(w, h); c.lineTo(0, h); c.fill();
      const sun = this.hist.filter(s => s === 0).length;
      $('#wxDay', sl).innerHTML = `Dia ${this.day}<b>${this.state ? '☂ Chuva' : '☀ Sol'}</b><span>Sol em ${sun} dos últimos ${this.hist.length} dias</span>`;
    });
  },
  leave() { this.stop && this.stop(); },
};

// ============================================================ autovetor arrastável
DEMOS.eigen = {
  init(sl) {
    this.host = $('#eigFig', sl); this.cv = $('canvas', this.host); this.v = [1.2, 1.4]; this.snap = null;
    let drag = false;
    const pos = e => { const [x, y] = stagePt(e, this.host); return [(x - this.O[0]) / this.U, -(y - this.O[1]) / this.U]; };
    this.cv.addEventListener('pointerdown', e => { drag = true; this.cv.setPointerCapture(e.pointerId); this.v = pos(e); this.check(sl); });
    this.cv.addEventListener('pointermove', e => { if (drag) { this.v = pos(e); this.check(sl); } });
    this.cv.addEventListener('pointerup', () => drag = false);
  },
  check(sl) {
    const P = [[.9, .5], [.1, .5]], v = this.v, Pv = LA.mv(P, v);
    const ang = (a, b) => Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));
    let snap = null;
    for (const [d, l] of [[[5, 1], 1], [[1, -1], .4]]) { const L = Math.hypot(...v); const n = [d[0] / Math.hypot(...d), d[1] / Math.hypot(...d)]; const pr = v[0] * n[0] + v[1] * n[1]; if (ang(v, d) < .06 || ang(v, [-d[0], -d[1]]) < .06) { this.v = [n[0] * pr, n[1] * pr]; snap = l; } }
    if (snap !== null && this.snap !== snap) SND.chord(snap === 1 ? ['C5', 'E5', 'G5'] : ['A4', 'C5', 'E5'], .3);
    this.snap = snap;
    $('#eigRead', sl).textContent = snap === null ? 'Pv saiu da direção de v' : snap === 1 ? 'Pv = 1 · v  (autovalor 1)' : 'Pv = 0,4 · v  (autovalor 0,4)';
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, this.host); this.O = [w * .42, h * .62]; this.U = Math.min(w, h) / 5.2; this.check(sl);
    this.stop = loop(() => {
      const O = this.O, U = this.U, P = [[.9, .5], [.1, .5]];
      c.clearRect(0, 0, w, h);
      c.strokeStyle = 'rgba(31,30,27,.07)'; c.lineWidth = 1;
      for (let x = -6; x <= 6; x++) { c.beginPath(); c.moveTo(O[0] + x * U * .5, 0); c.lineTo(O[0] + x * U * .5, h); c.stroke(); }
      for (let y = -6; y <= 6; y++) { c.beginPath(); c.moveTo(0, O[1] + y * U * .5); c.lineTo(w, O[1] + y * U * .5); c.stroke(); }
      c.strokeStyle = 'rgba(31,30,27,.35)'; c.beginPath(); c.moveTo(0, O[1]); c.lineTo(w, O[1]); c.moveTo(O[0], 0); c.lineTo(O[0], h); c.stroke();
      c.setLineDash([6, 8]); c.lineWidth = 2;
      for (const [d, col, lb] of [[[5, 1], COL.olive, 'λ = 1  ·  direção (5, 1)'], [[1, -1], COL.sky, 'λ = 0,4  ·  direção (1, −1)']]) {
        const n = Math.hypot(...d); c.strokeStyle = col; c.beginPath(); c.moveTo(O[0] - d[0] / n * 900, O[1] + d[1] / n * 900); c.lineTo(O[0] + d[0] / n * 900, O[1] - d[1] / n * 900); c.stroke();
        c.fillStyle = col; c.font = '600 14px "Plus Jakarta Sans"'; c.fillText(lb, O[0] + d[0] / n * 2.4 * U + 8, O[1] - d[1] / n * 2.4 * U - 10);
      }
      c.setLineDash([]);
      const v = this.v, Pv = LA.mv(P, v);
      const vec = (q, col, wd, lbl) => { const e = [O[0] + q[0] * U, O[1] - q[1] * U]; arrowStraight(c, O, e, col, wd); c.fillStyle = col; c.font = '400 26px Newsreader'; c.fillText(lbl, e[0] + 10, e[1] - 10); return e; };
      vec(Pv, COL.clay, 4, 'Pv');
      const e = vec(v, COL.ink, 3, 'v');
      c.fillStyle = COL.card; c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.arc(e[0], e[1], 10, 0, 7); c.fill(); c.stroke();
    });
  },
  leave() { this.stop && this.stop(); },
};
function arrowStraight(c, a, b, col, w = 3) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] - 10 * Math.cos(an), b[1] - 10 * Math.sin(an)); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(...b); c.lineTo(b[0] - 18 * Math.cos(an - .4), b[1] - 18 * Math.sin(an - .4)); c.lineTo(b[0] - 18 * Math.cos(an + .4), b[1] - 18 * Math.sin(an + .4)); c.fill();
}

// ============================================================ lendo P
DEMOS.readP = {
  S: { '0,0': ['Se hoje faz <b>Sol</b>, há <b>90%</b> de chance de <b>Sol</b> amanhã.', 'p_{11}=0{,}9'], '1,0': ['Se hoje faz <b>Sol</b>, há <b>10%</b> de chance de <b>Chuva</b> amanhã.', 'p_{21}=0{,}1'], '0,1': ['Se hoje <b>chove</b>, há <b>50%</b> de chance de <b>Sol</b> amanhã.', 'p_{12}=0{,}5'], '1,1': ['Se hoje <b>chove</b>, há <b>50%</b> de chance de continuar <b>chovendo</b>.', 'p_{22}=0{,}5'] },
  init(sl) {
    this.host = $('#pdiag', sl); this.svg = $('svg', this.host); this.on = null;
    $$('td[data-c]', sl).forEach(td => { const f = () => { $$('td[data-c]', sl).forEach(x => x.classList.toggle('on', x === td)); this.on = td.dataset.c; const s = this.S[this.on]; $('#pread', sl).innerHTML = `${s[0]} <span class="small">(${tex(s[1])}: linha ${+this.on[0] + 1}, coluna ${+this.on[2] + 1})</span>`; this.draw(); SND.note(this.on[0] === '0' ? 'G4' : 'E4', .3); }; td.onmouseenter = f; td.onclick = f; });
  },
  enter() { this.draw(); },
  draw() {
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const S = [w * .34, h * .45], C = [w * .68, h * .45], R = 64;
    const on = this.on;
    const path = (d, key, lbl, lx, ly) => { const hl = on === key; el('path', { d, fill: 'none', stroke: hl ? COL.clay : 'rgba(31,30,27,.45)', 'stroke-width': hl ? 6 : 2.5, 'stroke-linecap': 'round', 'marker-end': hl ? 'url(#ah2)' : 'url(#ah)' }, s); const t = el('text', { x: lx, y: ly, 'text-anchor': 'middle', 'font-size': hl ? 34 : 28, fill: hl ? COL.clayD : COL.ink, 'font-family': 'Newsreader' }, s); t.textContent = lbl; };
    const defs = el('defs', {}, s);
    defs.innerHTML = `<marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="rgba(31,30,27,.6)"/></marker><marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${COL.clay}"/></marker>`;
    path(`M${S[0] + 40} ${S[1] - 58} Q${w / 2} ${S[1] - 170} ${C[0] - 40} ${C[1] - 60}`, '1,0', '0,1', w / 2 + 5, S[1] - 130);
    path(`M${C[0] - 40} ${C[1] + 58} Q${w / 2} ${S[1] + 170} ${S[0] + 40} ${S[1] + 60}`, '0,1', '0,5', w / 2, S[1] + 156);
    path(`M${S[0] - 30} ${S[1] - 62} C${S[0] - 170} ${S[1] - 150}, ${S[0] - 170} ${S[1] + 150}, ${S[0] - 32} ${S[1] + 62}`, '0,0', '0,9', S[0] - 150, S[1] + 10);
    path(`M${C[0] + 30} ${C[1] - 62} C${C[0] + 170} ${C[1] - 150}, ${C[0] + 170} ${C[1] + 150}, ${C[0] + 32} ${C[1] + 62}`, '1,1', '0,5', C[0] + 150, C[1] + 10);
    for (const [p, l, f, sub] of [[S, '☀', COL.sun, 'Sol'], [C, '☂', COL.sky, 'Chuva']]) {
      el('circle', { cx: p[0], cy: p[1], r: R, fill: COL.card, stroke: f, 'stroke-width': 3 }, s);
      const t = el('text', { x: p[0], y: p[1] + 18, 'text-anchor': 'middle', 'font-size': 54, fill: f }, s); t.textContent = l;
      const u = el('text', { x: p[0], y: p[1] + R + 34, 'text-anchor': 'middle', 'font-size': 18, fill: COL.muted, 'font-weight': 600 }, s); u.textContent = sub;
    }
  },
};

// ============================================================ P vezes x, passo a passo
DEMOS.matvec = {
  P: [[.9, .5], [.1, .5]],
  init(sl) {
    this.start = 'sol'; this.reset(sl);
    $$('#mvStart button', sl).forEach(b => b.onclick = () => { $$('#mvStart button', sl).forEach(x => x.classList.toggle('on', x === b)); this.start = b.dataset.s; this.reset(sl); });
    $('#mvNext', sl).onclick = () => this.next(sl);
    $('#mvReset', sl).onclick = () => this.reset(sl);
  },
  reset(sl) { this.x = this.start === 'sol' ? [1, 0] : [0, 1]; this.days = [this.x.slice()]; this.sub = 0; this.y = [null, null]; this.draw(sl); },
  next(sl) {
    if (this.sub === 0 && this.days.length >= 7) { this.reset(sl); return; }
    if (this.sub === 0) { this.y[0] = this.P[0][0] * this.x[0] + this.P[0][1] * this.x[1]; this.sub = 1; SND.note('G4', .35); }
    else if (this.sub === 1) { this.y[1] = this.P[1][0] * this.x[0] + this.P[1][1] * this.x[1]; this.sub = 2; SND.note('E4', .35); }
    else { this.x = this.y.slice(); this.days.push(this.x.slice()); this.y = [null, null]; this.sub = 0; SND.chord(['C4', 'G4', 'C5'], .25); }
    this.draw(sl);
  },
  draw(sl) {
    const d = this.days.length - 1, P = this.P, x = this.x, s = this.sub;
    const f = v => v === null ? '?' : dec(v, 2);
    const row = r => s === r + 1 ? 'hl' : '';
    const outc = r => this.y[r] !== null ? (s === r + 1 ? 'out now' : 'out') : '';
    const calc = s === 0
      ? (d >= 6 ? 'Dia 7 alcançado. Clique em <b>Próximo passo</b> para recomeçar.' : `Clique em <b>Próximo passo</b>: a linha 1 de P (destino Sol) multiplica o vetor de hoje.`)
      : s === 1 ? `☀ Sol amanhã = 0,9 × ${f(x[0])} + 0,5 × ${f(x[1])} = <b>${f(this.y[0])}</b>`
      : `☂ Chuva amanhã = 0,1 × ${f(x[0])} + 0,5 × ${f(x[1])} = <b>${f(this.y[1])}</b>`;
    $('#mvStage', sl).innerHTML = `<div class="mv-wrap">
      <div class="mv-row">
        <div><div class="mv-lbl">P · regra de um dia</div><div class="mv-mat">${P.map((r, i) => r.map(v => `<span class="${row(i)}">${dec(v, 1)}</span>`).join('')).join('')}</div></div>
        <div class="mv-op">×</div>
        <div><div class="mv-lbl">x<sup>(${d})</sup> · hoje (dia ${d})</div><div class="mv-vec"><span class="${s ? 'hl' : ''}">${f(x[0])}</span><span class="${s ? 'hl' : ''}">${f(x[1])}</span></div></div>
        <div class="mv-op">=</div>
        <div><div class="mv-lbl">x<sup>(${d + 1})</sup> · amanhã (dia ${d + 1})</div><div class="mv-vec"><span class="${outc(0)}">${f(this.y[0])}</span><span class="${outc(1)}">${f(this.y[1])}</span></div></div>
      </div>
      <div class="mv-calc">${calc}</div></div>`;
    $('#mvDays', sl).innerHTML = this.days.map((v, i) => `<div class="day"><div class="db"><div class="s" style="height:${v[0] * 100}%"></div><div class="r" style="height:${v[1] * 100}%"></div></div>Dia ${i}<b>☀ ${pct(v[0], 0)}</b></div>`).join('');
  },
};

// ============================================================ potências de P
DEMOS.powers = {
  init(sl) { this.host = $('#pkFig', sl); this.svg = $('svg', this.host); const k = $('#kpow', sl); k.oninput = () => { rangeFill(k); this.draw(sl); SND.tick(.08); }; },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    const k = +$('#kpow', sl).value; $('#kpowO', sl).textContent = k;
    const M = LA.pow([[.9, .5], [.1, .5]], k);
    $('#pkMat', sl).innerHTML = tex(`P^{${k}}=\\begin{bmatrix}${decT(M[0][0])} & ${decT(M[0][1])}\\\\ ${decT(M[1][0])} & ${decT(M[1][1])}\\end{bmatrix}`, true);
    $('#pkDiff', sl).innerHTML = `Diferença entre as colunas: ${tex(`0{,}4^{${k}}`)} = <b>${dec(Math.pow(.4, k), 5)}</b> (cada dia multiplica por ${tex('\\lambda_2 = 0{,}4')})`;
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const top = 60, base = h - 70, H = base - top;
    [[M[0][0], 'começou com Sol', w * .3], [M[0][1], 'começou com Chuva', w * .68]].forEach(([p, lbl, x]) => {
      el('rect', { x: x - 80, y: top, width: 160, height: H * (1 - p), fill: COL.sky, rx: 6 }, s);
      el('rect', { x: x - 80, y: top + H * (1 - p), width: 160, height: H * p, fill: COL.sun, rx: 6 }, s);
      const t = el('text', { x, y: base + 34, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 600, fill: COL.muted }, s); t.textContent = lbl;
      const v = el('text', { x, y: top + H * (1 - p) + 40, 'text-anchor': 'middle', 'font-size': 30, fill: '#fff', 'font-family': 'Newsreader' }, s); v.textContent = '☀ ' + pct(p);
    });
    const ye = top + H * (1 / 6);
    el('line', { x1: w * .12, x2: w * .88, y1: ye, y2: ye, stroke: COL.ink, 'stroke-dasharray': '6 6', 'stroke-width': 1.5 }, s);
    const t = el('text', { x: w * .88, y: ye - 10, 'text-anchor': 'end', 'font-size': 16, 'font-weight': 600, fill: COL.ink }, s); t.textContent = '5/6 ≈ 83,3%';
  },
};

// ============================================================ Ato 1: o leitor que esquece
DEMOS.act1 = {
  LINES: ['Мой дядя самых честных правил,', 'Когда не в шутку занемог,', 'Он уважать себя заставил', 'И лучше выдумать не мог.', 'Его пример другим наука;', 'Но, боже мой, какая скука'],
  V: 'аеёиоуыэюя',
  init(sl) {
    this.cv = $('#a1Cv', sl); this.img = new Image(); this.img.src = 'img/spb.jpg';
    this.seq = []; this.LINES.forEach((l, li) => [...l].forEach((ch, ci) => { const lo = ch.toLowerCase(); if (/\p{L}/u.test(ch) && !'ъь'.includes(lo)) this.seq.push({ li, ci, v: this.V.includes(lo) }); }));
    const r = mulberry(5); this.dust = Array.from({ length: 70 }, () => [r(), r(), r()]);
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, sl); const t0 = performance.now() / 1000;
    c.font = '400 33px "EB Garamond", Newsreader'; const X0 = 930, Y0 = 170, LH = 56;
    this.pos = this.LINES.map(l => { const p = []; for (let k = 0; k <= l.length; k++) p.push(c.measureText(l.slice(0, k)).width); return p; });
    let lastK = -1;
    this.stop = loop((dt, now) => {
      const T = now - t0;
      c.fillStyle = '#120e0b'; c.fillRect(0, 0, w, h);
      if (this.img.complete && this.img.naturalWidth) {
        const z = 1.06 + 0.05 * Math.min(1, T / 30), iw = w * z, ih = iw * this.img.naturalHeight / this.img.naturalWidth;
        c.save(); c.globalAlpha = .55 * ss(0, 1.6, T); c.filter = 'sepia(.55) saturate(.8) brightness(.7)';
        c.drawImage(this.img, (w - iw) / 2 - T * 2.2, (h - ih) / 2, iw, ih); c.restore();
      }
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(14,10,8,.92)'); g.addColorStop(.5, 'rgba(14,10,8,.55)'); g.addColorStop(1, 'rgba(14,10,8,.72)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // poeira de luz
      for (const d of this.dust) { const x = (d[0] * w + T * 8 * (d[2] + .3)) % w, y = (d[1] * h - T * 5 * d[2] + h) % h; c.fillStyle = `rgba(255,214,170,${.08 + .18 * d[2]})`; c.beginPath(); c.arc(x, y, .8 + d[2] * 1.6, 0, 7); c.fill(); }
      // ano que corre
      const yr = Math.round(lerp(1906, 1913, ss(.6, 3.2, T)));
      c.textAlign = 'left'; c.fillStyle = 'rgba(243,237,227,.13)'; c.font = '300 190px Newsreader'; c.fillText(yr, 84, 300);
      // versos escritos linha a linha
      c.textAlign = 'left'; c.font = '400 33px "EB Garamond", Newsreader';
      this.LINES.forEach((l, i) => {
        const k = ss(1.0 + i * .35, 1.9 + i * .35, T); if (k <= 0) return;
        c.save(); c.beginPath(); c.rect(X0 - 10, Y0 + i * LH - 40, (this.pos[i][l.length] + 20) * k, LH); c.clip();
        c.fillStyle = 'rgba(243,237,227,.82)'; c.fillText(l, X0, Y0 + i * LH); c.restore();
      });
      // o leitor: uma letra a cada 0,16 s; marcas somem em 1,1 s
      const RATE = .16, start = 3.4, n = this.seq.length;
      const kf = (T - start) / RATE, K = Math.floor(kf);
      if (K >= 0) {
        for (let j = Math.max(0, K - 8); j <= K; j++) {
          const m = this.seq[j % n], age = (kf - j) * RATE; if (age > 1.1) continue;
          const a = 1 - age / 1.1, x0 = X0 + this.pos[m.li][m.ci], x1 = X0 + this.pos[m.li][m.ci + 1], y = Y0 + m.li * LH;
          c.lineCap = 'round';
          if (m.v) { c.strokeStyle = `rgba(217,119,87,${a})`; c.lineWidth = 2.6; c.beginPath(); c.ellipse((x0 + x1) / 2, y - 11, (x1 - x0) / 2 + 6, 20, -.15, 0, Math.PI * 2 * Math.min(1, age / .12)); c.stroke(); }
          else { c.strokeStyle = `rgba(243,237,227,${.8 * a})`; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 + 1, y + 9); c.lineTo(lerp(x0 + 1, x1 - 1, Math.min(1, age / .1)), y + 9); c.stroke(); }
        }
        const cur = this.seq[K % n], prevV = this.seq[(K - 1 + n) % n];
        const cx = X0 + (this.pos[cur.li][cur.ci] + this.pos[cur.li][cur.ci + 1]) / 2, cy = Y0 + cur.li * LH - 44;
        c.fillStyle = COL.clay; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill();
        if (K !== lastK) { lastK = K; if (cur.v) SND.note('E5', .18, .4, .4); else SND.tick(.03, 1700); }
        // painel: só o presente importa
        const py = Y0 + this.LINES.length * LH + 40, ch = this.LINES[cur.li][cur.ci];
        c.fillStyle = 'rgba(25,24,22,.75)'; c.strokeStyle = 'rgba(243,237,227,.18)'; c.lineWidth = 1;
        c.beginPath(); c.roundRect ? c.roundRect(X0 - 20, py, 560, 150, 14) : c.rect(X0 - 20, py, 560, 150); c.fill(); c.stroke();
        c.fillStyle = '#B6AE9F'; c.font = '600 14px "Plus Jakarta Sans"'; c.fillText('letra de agora', X0, py + 30); c.fillText('chance da próxima letra (Markov, 1913)', X0 + 170, py + 30);
        c.fillStyle = cur.v ? '#F2B9A2' : '#F3EDE3'; c.font = '400 62px "EB Garamond", Newsreader'; c.fillText(ch, X0 + 6, py + 104);
        c.font = '600 15px "Plus Jakarta Sans"'; c.fillStyle = '#B6AE9F'; c.fillText(cur.v ? 'vogal' : 'consoante', X0 + 64, py + 98);
        const pv = cur.v ? .128 : .663;
        [['vogal', pv, COL.clay], ['consoante', 1 - pv, '#E9E1D3']].forEach(([lb, p, col], i) => {
          const by = py + 62 + i * 40;
          c.fillStyle = '#B6AE9F'; c.fillText(lb, X0 + 170, by + 13);
          c.fillStyle = 'rgba(243,237,227,.12)'; c.fillRect(X0 + 270, by, 190, 16);
          c.fillStyle = col; c.fillRect(X0 + 270, by, 190 * p, 16);
          c.fillStyle = '#F3EDE3'; c.textAlign = 'right'; c.fillText(pct(p), X0 + 532, by + 13); c.textAlign = 'left';
        });
        c.fillStyle = 'rgba(182,174,159,.8)'; c.font = 'italic 400 17px Newsreader'; c.fillText(`a letra anterior (“${this.LINES[prevV.li][prevV.ci]}”) já não conta`, X0, py + 178);
      }
      // grão
      c.fillStyle = 'rgba(255,255,255,.018)'; for (let i = 0; i < 260; i++) c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    });
  },
  leave() { this.stop && this.stop(); },
};

// ============================================================ Pπ = π: a praça das 600 pessoas
DEMOS.plaza = {
  N: 600, COLS: 24, CS: 11.2,
  init(sl) {
    this.host = $('#plFig', sl); this.cv = $('canvas', this.host);
    $$('#plStart button', sl).forEach(b => b.onclick = () => { $$('#plStart button', sl).forEach(x => x.classList.toggle('on', x === b)); this.reset(+b.dataset.s); });
    $('#plStep', sl).onclick = () => this.step();
    $('#plRun', sl).onclick = () => { clearInterval(this.iv); let k = 0; this.step(); this.iv = setInterval(() => { this.step(); if (++k >= 7) clearInterval(this.iv); }, 1300); };
    this.reset(600);
  },
  bx(side) { const bw = this.COLS * this.CS + 12; return side ? this.W - 14 - bw : 14; },
  slot(side, k) { return [this.bx(side) + 12 + (k % this.COLS) * this.CS, 100 + Math.floor(k / this.COLS) * this.CS]; },
  reset(sun) {
    clearInterval(this.iv); this.day = 0; this.last = null; this.xs = sun;
    this.p = Array.from({ length: this.N }, (_, i) => ({ s: i < sun ? 0 : 1, x: 0, y: 0, t: 1, fx: 0, fy: 0 }));
    this.W = this.host.offsetWidth || 760; this.layout(true);
  },
  layout(snap) {
    const cnt = [0, 0];
    for (const q of this.p) { const [x, y] = this.slot(q.s, cnt[q.s]++); if (snap) { q.x = q.fx = x; q.y = q.fy = y; q.t = 1; } else { q.fx = q.x; q.fy = q.y; q.t = 0; } q.tx = x; q.ty = y; }
  },
  step() {
    const S0 = this.p.filter(q => q.s === 0).length;
    const out = Math.ceil(.1 * S0 - 1e-9), back = Math.round(.5 * (this.N - S0));
    const sun = this.p.filter(q => q.s === 0), rain = this.p.filter(q => q.s === 1);
    sun.slice(sun.length - out).forEach(q => { q.s = 1; q.mv = 1; }); rain.slice(rain.length - back).forEach(q => { q.s = 0; q.mv = 1; });
    this.p.sort((a, b) => (a.mv || 0) - (b.mv || 0)); this.p.forEach(q => q.mv = 0);
    this.day++; this.last = { out, back }; this.layout(false);
    SND.note(out === back ? 'C5' : 'G4', .32); if (out === back) setTimeout(() => SND.chord(['C4', 'E4', 'G4'], .25), 250);
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, this.host); this.W = w; this.layout(true);
    this.stop = loop(dt => {
      c.clearRect(0, 0, w, h);
      const ns = this.p.filter(q => q.s === 0).length, nr = this.N - ns, bw = this.COLS * this.CS + 12, bh = 25 * this.CS + 16;
      [[0, '☀ Praça do Sol', COL.sun, ns], [1, '☂ Praça da Chuva', COL.sky, nr]].forEach(([s, lb, col, n]) => {
        const x0 = this.bx(s);
        c.fillStyle = s ? 'rgba(106,155,204,.08)' : 'rgba(212,154,58,.08)'; c.strokeStyle = col; c.lineWidth = 1.5;
        c.beginPath(); c.roundRect ? c.roundRect(x0, 86, bw, bh, 12) : c.rect(x0, 86, bw, bh); c.fill(); c.stroke();
        c.fillStyle = COL.ink2; c.font = '600 16px "Plus Jakarta Sans"'; c.textAlign = 'left'; c.fillText(lb, x0 + 4, 30);
        c.fillStyle = COL.ink; c.font = '400 46px Newsreader'; c.fillText(n, x0 + 4, 74);
      });
      for (const q of this.p) {
        q.t = Math.min(1, q.t + dt / 1.0); const k = eio(q.t);
        const lift = Math.abs(q.fx - q.tx) > 120 ? Math.sin(k * Math.PI) * 50 : 0;
        q.x = lerp(q.fx, q.tx, k); q.y = lerp(q.fy, q.ty, k) - lift;
        c.fillStyle = q.s === 0 ? COL.sun : COL.sky; c.beginPath(); c.arc(q.x, q.y, 4, 0, 7); c.fill();
      }
      // setas de fluxo no corredor entre as praças
      const L = this.last, xl = this.bx(0) + bw + 18, xr = this.bx(1) - 18, mx = (xl + xr) / 2;
      const arr = (y, dir, col, v, lb) => {
        const a = dir > 0 ? xl : xr, b = dir > 0 ? xr : xl; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2 + (v || 0) / 10;
        c.beginPath(); c.moveTo(a, y); c.lineTo(b - dir * 12, y); c.stroke();
        c.beginPath(); c.moveTo(b, y); c.lineTo(b - dir * 14, y - 8); c.lineTo(b - dir * 14, y + 8); c.fill();
        c.fillStyle = COL.ink2; c.font = '600 13px "Plus Jakarta Sans"'; c.textAlign = 'center'; c.fillText(lb, mx, y - 18);
        c.font = '400 30px Newsreader'; c.fillStyle = COL.ink; c.fillText(L ? v : '—', mx, y + 38);
      };
      arr(170, 1, COL.sun, L && L.out, 'saem do Sol');
      arr(290, -1, COL.sky, L && L.back, 'voltam ao Sol');
      // legenda
      c.textAlign = 'center'; const by = 86 + bh + 40;
      c.font = '600 17px "Plus Jakarta Sans"'; c.fillStyle = COL.ink2;
      c.fillText(L ? `Dia ${this.day}` : 'Dia 0 · clique em “Passar um dia”', w / 2, by);
      if (L) { const eq = L.out === L.back; c.font = '400 24px Newsreader'; c.fillStyle = eq ? '#5E7046' : COL.ink2;
        c.fillText(eq ? `saem ${L.out} = entram ${L.back}: a fotografia não muda mais. Isso é Pπ = π.` : `saem ${L.out}, entram ${L.back}: a fotografia ainda está mudando.`, w / 2, by + 34); }
    });
  },
  leave() { this.stop && this.stop(); clearInterval(this.iv); },
};
