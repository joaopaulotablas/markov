// ============================================================ Ato 3: 600 pontos assentando
DEMOS.settle = {
  init(sl) { this.cv = $('#settleCv', sl); const r = mulberry(3); this.p = Array.from({ length: 600 }, (_, i) => ({ s: i % 2, x: r(), y: r(), tx: 0, ty: 0, jx: r(), jy: r() })); this.acc = 0; this.k = 0; },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, sl);
    const P = [[.9, .5], [.1, .5]];
    const zone = s => s === 0 ? [w * .5, w * .78] : [w * .82, w * .96];
    for (const q of this.p) { q.x = q.x * w; q.y = q.y * h; }
    this.stop = loop(dt => {
      this.acc += dt;
      if (this.acc > .9 && this.k < 14) { this.acc = 0; this.k++; for (const q of this.p) q.s = sample(P.map(r => r[q.s])); SND.tick(.05, 1400 + this.k * 60); }
      c.fillStyle = 'rgba(25,24,22,.35)'; c.fillRect(0, 0, w, h);
      let ns = 0;
      for (const q of this.p) {
        const z = zone(q.s); const tx = lerp(z[0], z[1], q.jx), ty = lerp(h * .12, h * .88, q.jy);
        q.x = lerp(q.x, tx, dt * 2.4); q.y = lerp(q.y, ty, dt * 2.4); ns += q.s === 0;
        c.fillStyle = q.s === 0 ? 'rgba(236,180,90,.9)' : 'rgba(120,165,215,.9)'; c.fillRect(q.x, q.y, 3, 3);
      }
      c.fillStyle = 'rgba(243,237,227,.75)'; c.font = '600 15px "Plus Jakarta Sans"'; c.textAlign = 'center';
      c.fillText(`☀ Sol · ${ns}`, w * .64, h * .07); c.fillText(`☂ Chuva · ${600 - ns}`, w * .89, h * .07);
      c.fillText(`dia ${this.k}`, w * .77, h * .96);
    });
  },
  leave() { this.stop && this.stop(); this.k = 0; for (const q of this.p) q.s = Math.random() < .5 ? 0 : 1; },
};

// ============================================================ três começos
DEMOS.threestarts = {
  init(sl) {
    this.host = $('#tsFig', sl); this.svg = $('svg', this.host); this.prog = 1;
    const a = $('#tsA', sl), b = $('#tsB', sl);
    a.oninput = b.oninput = () => { rangeFill(a); rangeFill(b); this.prog = 1; this.draw(sl); };
    $('#tsPlay', sl).onclick = () => this.play(sl);
    $('#tsReset', sl).onclick = () => { a.value = .1; b.value = .5; rangeFill(a); rangeFill(b); this.play(sl); };
  },
  enter(sl) { this.prog = 0; this.draw(sl); clearTimeout(this.to); this.to = setTimeout(() => this.play(sl), 700); },
  play(sl) {
    cancelAnimationFrame(this.raf); const t0 = performance.now(); let lastDay = -1;
    const f = now => { this.prog = clamp((now - t0) / 3200); const d = Math.floor(this.prog * 15); if (d !== lastDay) { lastDay = d; SND.note(PENTA[Math.min(10, d % 11)], .25, 0, .4); } this.draw(sl); if (this.prog < 1) this.raf = requestAnimationFrame(f); else SND.chord(['C4', 'G4', 'E5'], .3); };
    this.raf = requestAnimationFrame(f);
  },
  draw(sl) {
    const a = +$('#tsA', sl).value, b = +$('#tsB', sl).value; $('#tsAO', sl).textContent = dec(a, 2); $('#tsBO', sl).textContent = dec(b, 2);
    const pi = b / (a + b), l2 = 1 - a - b;
    $('#tsPi', sl).textContent = pct(pi); $('#tsL2', sl).innerHTML = `${tex('\\lambda_2 = 1 - a - b')} = <b>${dec(l2, 2)}</b> · o erro encolhe ×${dec(Math.abs(l2), 2)} por dia`;
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const L = 70, R = w - 30, T = 30, B = h - 60, X = d => L + (R - L) * d / 15, Y = p => B - (B - T) * p;
    for (let p = 0; p <= 1.001; p += .25) { el('line', { x1: L, x2: R, y1: Y(p), y2: Y(p), stroke: 'rgba(31,30,27,.08)' }, s); const t = el('text', { x: L - 12, y: Y(p) + 5, 'text-anchor': 'end', 'font-size': 14, fill: COL.muted }, s); t.textContent = pct(p, 0); }
    for (let d = 0; d <= 15; d += 5) { const t = el('text', { x: X(d), y: B + 26, 'text-anchor': 'middle', 'font-size': 14, fill: COL.muted }, s); t.textContent = 'dia ' + d; }
    el('line', { x1: L, x2: R, y1: Y(pi), y2: Y(pi), stroke: COL.ink, 'stroke-dasharray': '6 6', 'stroke-width': 1.5 }, s);
    const tl = el('text', { x: R, y: Y(pi) - 10, 'text-anchor': 'end', 'font-size': 15, 'font-weight': 600, fill: COL.ink }, s); tl.textContent = 'equilíbrio ' + pct(pi);
    const nd = this.prog * 15;
    [[1, COL.sun, '100% Sol'], [.5, COL.clay, '50/50'], [0, COL.sky, '0% Sol']].forEach(([x0, col, lbl]) => {
      let x = x0, pts = [[X(0), Y(x)]];
      for (let d = 1; d <= 15; d++) { x = (1 - a) * x + b * (1 - x); if (d <= Math.ceil(nd)) { const k = Math.min(1, nd - (d - 1)); const prev = pts[pts.length - 1]; pts.push([lerp(prev[0], X(d), k), lerp(prev[1], Y(x), k)]); } }
      el('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, s);
      pts.forEach((p, i) => i && el('circle', { cx: p[0], cy: p[1], r: 4, fill: col }, s));
      const t = el('text', { x: X(0) + 10, y: Y(x0) + (x0 === 1 ? 22 : -10), 'font-size': 15, 'font-weight': 600, fill: col }, s); t.textContent = lbl;
    });
  },
  leave() { cancelAnimationFrame(this.raf); clearTimeout(this.to); },
};

// ============================================================ vasos com 3 estados + Gauss
DEMOS.vessels = {
  P: [[.6, .3, .2], [.3, .4, .3], [.1, .3, .5]],
  S: [['☀ Sol', COL.sun], ['☁ Nublado', '#9C978C'], ['☂ Chuva', COL.sky]],
  init(sl) {
    this.host = $('#vsFig', sl); this.svg = $('svg', this.host); this.pi = LA.stationary(this.P); this.reset(sl);
    $('#vsStep', sl).onclick = () => this.step(sl);
    $('#vsRun', sl).onclick = () => { let n = 0; clearInterval(this.iv); this.iv = setInterval(() => { this.step(sl); if (++n >= 20) clearInterval(this.iv); }, 260); };
    $('#vsReset', sl).onclick = () => { clearInterval(this.iv); this.reset(sl); };
    $('#vsP', sl).innerHTML = tex(`P=\\begin{bmatrix}${this.P.map(r => r.map(v => decT(v, 1)).join('&')).join('\\\\')}\\end{bmatrix}`, true);
    this.gauss(sl);
  },
  reset(sl) { this.x = [1, 0, 0]; this.day = 0; this.draw(sl); },
  step(sl) { this.x = LA.mv(this.P, this.x); this.day++; SND.note(PENTA[2 + (this.day % 7)], .25, 0, .5); this.draw(sl); },
  draw(sl) {
    $('#vsDay', sl).textContent = 'Dia ' + this.day;
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const bw = 130, gap = (w - 3 * bw) / 4, top = 40, base = h - 60, H = base - top;
    this.S.forEach(([lbl, col], i) => {
      const x = gap + i * (bw + gap), v = this.x[i], y = base - H * v;
      el('rect', { x, y: top, width: bw, height: H, rx: 16, fill: 'rgba(255,255,255,.55)', stroke: 'rgba(31,30,27,.4)', 'stroke-width': 2 }, s);
      const wv = el('path', { d: `M${x + 3} ${y} q${bw / 4} -8 ${bw / 2 - 3} 0 t${bw / 2 - 3} 0 V${base - 3} H${x + 3} Z`, fill: col, opacity: .85 }, s);
      const ty = base - H * this.pi[i];
      el('line', { x1: x - 10, x2: x + bw + 10, y1: ty, y2: ty, stroke: COL.ink, 'stroke-dasharray': '5 5', 'stroke-width': 1.5 }, s);
      const t = el('text', { x: x + bw / 2, y: base + 32, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 600, fill: COL.ink2 }, s); t.textContent = lbl;
      const vt = el('text', { x: x + bw / 2, y: Math.min(y - 14, ty - 10), 'text-anchor': 'middle', 'font-size': 28, fill: COL.ink, 'font-family': 'Newsreader' }, s); vt.textContent = pct(v);
    });
  },
  gauss(sl) {
    const P = this.P, n = 3; let A = P.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) - v)); let b = [0, 0, 0]; A[2] = [1, 1, 1]; b[2] = 1;
    const show = (A, b) => `\\left[\\begin{array}{ccc|c}${A.map((r, i) => r.map(v => decT(Math.abs(v) < 5e-10 ? 0 : v, 2)).join('&') + '&' + decT(b[i], 2)).join('\\\\')}\\end{array}\\right]`;
    const st = [['Sistema $(I-P)\\pi=0$, última linha trocada por $\\pi_1+\\pi_2+\\pi_3=1$', show(A, b)]];
    A = A.map(r => r.slice()); b = b.slice();
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
      for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
      if (c < n - 1) st.push([`Zerando abaixo do pivô da coluna ${c + 1}`, show(A, b)]);
    }
    const pi = this.pi;
    $('#vsGauss', sl).innerHTML = st.map(([l, m]) => `<div class="gs"><span class="label">${l.replace(/\$(.+?)\$/g, (_, x) => tex(x))}</span>${tex(m)}</div>`).join('') +
      `<div class="gs" style="background:var(--ink);color:var(--cream);border-color:var(--ink)"><span class="label" style="color:#B6AE9F">Substituição de trás para frente</span>${tex(`\\pi \\approx (${pi.map(v => decT(v, 3)).join(';\\ ')})`)}</div>`;
  },
  leave() { clearInterval(this.iv); },
};

// ============================================================ Perron–Frobenius: três cadeias
DEMOS.perron = {
  C: { reg: { P: [[.9, .5], [.1, .5]], x: [0, 1], L: ['1', '2'] }, per: { P: [[0, 1], [1, 0]], x: [1, 0], L: ['1', '2'] }, red: { P: [[.5, .4, 0], [.3, .4, 0], [.2, .2, 1]], x: [1, 0, 0], L: ['1', '2', '3'] } },
  init(sl) { $('#pfPlay', sl).onclick = () => this.play(sl); },
  enter(sl) { this.k = 0; this.draw(sl); },
  play(sl) { clearInterval(this.iv); this.k = 0; this.draw(sl); this.iv = setInterval(() => { this.k++; this.draw(sl); SND.note(this.k % 2 ? 'E4' : 'C4', .18, 0, .3); if (this.k >= 16) clearInterval(this.iv); }, 380); },
  draw(sl) {
    $$('.pfFig', sl).forEach(f => {
      const C = this.C[f.dataset.k]; let x = C.x.slice(); for (let i = 0; i < this.k; i++) x = LA.mv(C.P, x);
      const svg = $('svg', f), { w, h } = svgFit(svg, f); svg.innerHTML = '';
      const n = x.length, bw = Math.min(70, (w - 40) / n - 20), base = h - 40, H = base - 30;
      x.forEach((v, i) => { const cx = w / 2 + (i - (n - 1) / 2) * (bw + 24); el('rect', { x: cx - bw / 2, y: base - H * v, width: bw, height: Math.max(2, H * v), rx: 6, fill: i === n - 1 && f.dataset.k === 'red' ? COL.clay : COL.ink }, svg); const t = el('text', { x: cx, y: base + 26, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: COL.muted }, svg); t.textContent = 'estado ' + C.L[i]; const vt = el('text', { x: cx, y: base - H * v - 8, 'text-anchor': 'middle', 'font-size': 20, fill: COL.ink, 'font-family': 'Newsreader' }, svg); vt.textContent = pct(v, 0); });
      const kt = el('text', { x: 8, y: 20, 'font-size': 14, 'font-weight': 600, fill: COL.muted }, svg); kt.textContent = 'passo k = ' + this.k;
    });
  },
  leave() { clearInterval(this.iv); },
};

// ============================================================ voto de peso e voto dividido
DEMOS.votes = {
  init(sl) {
    this.host = $('#vtFig', sl); this.cv = $('canvas', this.host); this.r = .3; this.k = 1; this.parts = [];
    $$('#vtSrc button', sl).forEach(b => b.onclick = () => { $$('#vtSrc button', sl).forEach(x => x.classList.toggle('on', x === b)); this.r = +b.dataset.r; SND.tick(.1); });
    const k = $('#vtK', sl); k.oninput = () => { rangeFill(k); this.k = +k.value; $('#vtKO', sl).textContent = this.k; SND.note(PENTA[this.k + 2], .3); };
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.cv, this.host); let acc = 0;
    this.stop = loop((dt, now) => {
      const S = [w * .2, h * .5], k = this.k;
      const T = Array.from({ length: k }, (_, i) => [w * .78, h * (k === 1 ? .5 : .12 + .76 * i / (k - 1))]);
      acc += dt * (8 + this.r * 60);
      while (acc > 1) { acc -= 1; const i = Math.floor(Math.random() * k); this.parts.push({ i, t: 0, k }); }
      c.clearRect(0, 0, w, h);
      T.forEach((t, i) => { c.strokeStyle = 'rgba(31,30,27,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(S[0] + 60, S[1]); c.bezierCurveTo(w * .5, S[1], w * .5, t[1], t[0] - 50, t[1]); c.stroke(); });
      this.parts = this.parts.filter(p => p.t < 1 && p.k === k);
      for (const p of this.parts) { p.t += dt * .9; const t = T[p.i], u = p.t; const x = (1 - u) ** 3 * (S[0] + 60) + 3 * (1 - u) ** 2 * u * w * .5 + 3 * (1 - u) * u * u * w * .5 + u ** 3 * (t[0] - 50); const y = (1 - u) ** 3 * S[1] + 3 * (1 - u) ** 2 * u * S[1] + 3 * (1 - u) * u * u * t[1] + u ** 3 * t[1]; c.fillStyle = 'rgba(217,119,87,.85)'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
      const rs = 40 + 160 * this.r;
      c.fillStyle = COL.clayS; c.strokeStyle = COL.clay; c.lineWidth = 2; c.beginPath(); c.arc(S[0], S[1], Math.min(110, rs * .5 + 30), 0, 7); c.fill(); c.stroke();
      c.fillStyle = COL.ink; c.textAlign = 'center'; c.font = '400 28px Newsreader'; c.fillText('r = ' + dec(this.r, 2), S[0], S[1] + 10);
      T.forEach(t => { const got = this.r / k; c.fillStyle = COL.card; c.strokeStyle = COL.ink; c.lineWidth = 1.5; const rr = 26 + 90 * got; c.beginPath(); c.arc(t[0], t[1], Math.min(rr, k > 3 ? 34 : 60), 0, 7); c.fill(); c.stroke(); c.fillStyle = COL.ink; c.font = '400 24px Newsreader'; c.fillText('+' + dec(got, 3), t[0] + (k > 3 ? 96 : 120), t[1] + 8); });
    });
  },
  leave() { this.stop && this.stop(); },
};

// ============================================================ mini web editável
const ANTON = { 0: [1, 2, 3], 1: [2, 3], 2: [0], 3: [0, 2] };
const POS4 = [[.22, .25], [.78, .25], [.78, .78], [.22, .78]];
DEMOS.miniweb = {
  init(sl) {
    this.host = $('#mwFig', sl); this.svg = $('svg', this.host); this.outs = JSON.parse(JSON.stringify(ANTON)); this.sel = null;
    this.svg.addEventListener('click', e => {
      const g = e.target.closest('[data-n]'); if (!g) { this.sel = null; this.draw(sl); return; }
      const n = +g.dataset.n;
      if (this.sel === null) { this.sel = n; SND.tick(.15); }
      else if (this.sel === n) this.sel = null;
      else { const o = this.outs[this.sel]; const k = o.indexOf(n); if (k >= 0) { o.splice(k, 1); SND.note('C4', .3); } else { o.push(n); o.sort(); SND.note('G4', .35); } this.sel = null; }
      this.draw(sl);
    });
    $('#mwReset', sl).onclick = () => { this.outs = JSON.parse(JSON.stringify(ANTON)); this.sel = null; this.draw(sl); };
  },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    const n = 4, { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const P = POS4.map(p => [p[0] * w, p[1] * h]);
    const defs = el('defs', {}, s); defs.innerHTML = `<marker id="mwa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${COL.ink2}"/></marker>`;
    for (let j = 0; j < n; j++) for (const i of this.outs[j]) {
      const a = P[j], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const a2 = [a[0] + ux * 58, a[1] + uy * 58], b2 = [b[0] - ux * 62, b[1] - uy * 62]; const m = [(a2[0] + b2[0]) / 2 - uy * 26, (a2[1] + b2[1]) / 2 + ux * 26];
      el('path', { d: `M${a2[0]} ${a2[1]} Q${m[0]} ${m[1]} ${b2[0]} ${b2[1]}`, fill: 'none', stroke: this.sel === j ? COL.clay : COL.ink2, 'stroke-width': this.sel === j ? 3 : 2, 'marker-end': 'url(#mwa)' }, s);
    }
    P.forEach((p, i) => { const g = el('g', { 'data-n': i, style: 'cursor:pointer' }, s); el('circle', { cx: p[0], cy: p[1], r: 52, fill: this.sel === i ? COL.clayS : COL.card, stroke: this.sel === i ? COL.clay : COL.ink, 'stroke-width': 2 }, g); const t = el('text', { x: p[0], y: p[1] + 14, 'text-anchor': 'middle', 'font-size': 40, 'font-family': 'Newsreader', fill: COL.ink }, g); t.textContent = i + 1; });
    const A = Array.from({ length: n }, () => Array(n).fill(0)); for (let j = 0; j < n; j++) for (const i of this.outs[j]) A[i][j] = 1;
    const H = LA.hyper(n, this.outs, false);
    const frac = v => v === 0 ? '0' : v === 1 ? '1' : `\\tfrac{1}{${Math.round(1 / v)}}`;
    $('#mwA', sl).innerHTML = tex(`\\begin{bmatrix}${A.map(r => r.join('&')).join('\\\\')}\\end{bmatrix}`);
    $('#mwH', sl).innerHTML = tex(`\\begin{bmatrix}${H.map(r => r.map(frac).join('&')).join('\\\\')}\\end{bmatrix}`);
    const dang = [0, 1, 2, 3].filter(j => !this.outs[j].length);
    const r = LA.powerIt(LA.google(n, this.outs, .9999), 3000);
    $('#mwR', sl).innerHTML = r.map((v, i) => `<div class="bar"><span>Página ${i + 1}</span><div class="tr"><div class="fl" style="width:${v * 100 / Math.max(...r)}%;${v === Math.max(...r) ? 'background:var(--clay)' : ''}"></div></div><output>${pct(v)}</output></div>`).join('');
    $('#mwMsg', sl).textContent = dang.length ? `Página ${dang.map(d => d + 1).join(', ')} sem links: coluna de H zerada (beco sem saída, visto adiante).` : (this.sel !== null ? `Página ${this.sel + 1} selecionada: clique no destino.` : '');
  },
};

// ============================================================ caminhante genérico (canvas) para 4 a 6 páginas
function webCanvas(host, opts) {
  const o = Object.assign({ pos: POS4, labels: null, img: 'img/hermes.png' }, opts);
  const W = { host, cv: $('canvas', host), outs: o.outs, n: o.pos.length, cur: 0, from: 0, t: 1, tele: false, visits: Array(o.pos.length).fill(0), total: 0, img: new Image(), notes: o.notes };
  W.img.src = o.img;
  W.draw = (c, w, h, extra = {}) => {
    const P = o.pos.map(p => [p[0] * w, p[1] * h]); c.clearRect(0, 0, w, h);
    for (let j = 0; j < W.n; j++) for (const i of W.outs[j] || []) arrow(c, P[j], P[i], 'rgba(31,30,27,.38)', 58, .12, 1.8);
    if (extra.zones) extra.zones(c, P);
    const tot = Math.max(1, W.total);
    P.forEach((p, i) => {
      const share = W.visits[i] / tot, r = 44 + (extra.grow ? 40 * Math.sqrt(share) : 0);
      const isl = extra.island && extra.island.includes(i);
      c.fillStyle = i === W.cur ? COL.clayS : (isl ? '#EEE7DA' : COL.card); c.strokeStyle = i === W.cur ? COL.clay : COL.ink; c.lineWidth = 2;
      c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = COL.ink; c.font = '400 36px Newsreader'; c.textAlign = 'center'; c.fillText(o.labels ? o.labels[i] : i + 1, p[0], p[1] + 12);
      if (!(W.outs[i] || []).length) { c.fillStyle = COL.clayD; c.font = '700 13px "Plus Jakarta Sans"'; c.fillText('PDF · sem links', p[0], p[1] + r + 22); }
    });
    const a = P[W.from], b = P[W.cur], k = eio(clamp(W.t / .4));
    if (W.tele && W.t < .5) { c.setLineDash([4, 7]); c.strokeStyle = COL.clay; c.lineWidth = 2; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]); }
    const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * (W.tele ? 160 : 70) - 50;
    if (W.img.complete && W.img.naturalWidth) { const hh = 84, ww = hh * W.img.naturalWidth / W.img.naturalHeight; c.save(); c.globalAlpha = W.tele ? .4 + .6 * Math.abs(1 - 2 * k) : 1; c.translate(x, y); if (b[0] < a[0]) c.scale(-1, 1); c.drawImage(W.img, -ww / 2, -hh / 2, ww, hh); c.restore(); }
  };
  W.hop = (G, quiet) => {
    W.from = W.cur; const col = G.map(r => r[W.cur]);
    const outs = W.outs[W.cur] || [];
    const nxt = sample(col); W.tele = !outs.includes(nxt) || (outs.length === 0);
    if (G.tele !== undefined) W.tele = G.teleFlag;
    W.cur = nxt; W.visits[nxt]++; W.total++; W.t = 0;
    if (!quiet && W.notes) SND.note(W.notes[nxt], .38, (o.pos[nxt][0] - .5), .8);
    return nxt;
  };
  return W;
}
function barsHTML(labels, vals, targets, hl) { const mx = Math.max(...vals, ...(targets || [0]), 1e-9); return labels.map((l, i) => `<div class="bar"><span>${l}</span><div class="tr"><div class="fl" style="width:${vals[i] / mx * 100}%;${hl === i ? 'background:var(--clay)' : ''}"></div>${targets ? `<i class="tg" style="left:${targets[i] / mx * 100}%"></i>` : ''}</div><output>${pct(vals[i])}</output></div>`).join(''); }

// ============================================================ caminhada na mini web
DEMOS.surfer = {
  R: [12 / 31, 4 / 31, 9 / 31, 6 / 31], NOTES: ['C5', 'E4', 'G4', 'A4'],
  init(sl) {
    this.W = webCanvas($('#sfFig', sl), { outs: ANTON, notes: this.NOTES }); this.H = LA.hyper(4, ANTON); this.run = false;
    $('#sfGo', sl).onclick = () => { this.run = !this.run; $('#sfGo', sl).textContent = this.run ? 'Pausar' : 'Continuar'; SND.init(); };
    $('#sf1k', sl).onclick = () => { for (let i = 0; i < 1000; i++) this.W.hop(this.H, true); this.W.t = 1; SND.chord(['C5', 'G4', 'A4', 'E4'], .28, .05); this.bars(sl); };
    $('#sfReset', sl).onclick = () => { this.W.visits = [0, 0, 0, 0]; this.W.total = 0; this.bars(sl); };
    this.bars(sl);
  },
  bars(sl) { const W = this.W, v = W.visits.map(x => x / Math.max(1, W.total)); $('#sfBars', sl).innerHTML = barsHTML(['Página 1', 'Página 2', 'Página 3', 'Página 4'], v, this.R, W.cur); $('#sfN', sl).textContent = W.total.toLocaleString('pt-BR'); },
  enter(sl) {
    const { c, w, h } = canvasFit(this.W.cv, this.W.host); let acc = 0;
    this.stop = loop(dt => { this.W.t += dt; if (this.run) { acc += dt; if (acc > .42) { acc = 0; this.W.hop(this.H); this.bars(sl); } } this.W.draw(c, w, h, { grow: true }); });
  },
  leave(sl) { this.stop && this.stop(); this.run = false; $('#sfGo', sl).textContent = 'Iniciar caminhada'; },
};

// ============================================================ armadilhas
const POS6 = [[.18, .2], [.58, .14], [.62, .52], [.2, .6], [.86, .82], [.5, .88]];
const DEAD = { 0: [1, 2, 3], 1: [2, 3], 2: [0, 4], 3: [0, 2], 4: [] };
const ISL = { 0: [1, 2, 3], 1: [2, 3], 2: [0, 4], 3: [0, 2], 4: [5], 5: [4] };
DEMOS.traps = {
  TXT: { dead: 'A Página 5 é um PDF sem links. Quando o mensageiro chega lá, não tem para onde ir: a coluna de $H$ é zero e a cadeia simplesmente para.', island: 'As Páginas 5 e 6 só apontam uma para a outra. Quem entra nunca mais sai: a ilha suga toda a importância.' },
  init(sl) {
    this.mode = 'dead';
    $$('#trMode button', sl).forEach(b => b.onclick = () => { $$('#trMode button', sl).forEach(x => x.classList.toggle('on', x === b)); this.mode = b.dataset.m; this.setup(sl); });
    $('#trGo', sl).onclick = () => { this.setup(sl); this.run = true; SND.init(); };
    this.setup(sl);
  },
  setup(sl) {
    const outs = this.mode === 'dead' ? DEAD : ISL, n = this.mode === 'dead' ? 5 : 6;
    this.W = webCanvas($('#trFig', sl), { outs, pos: POS6.slice(0, n), notes: ['C5', 'E4', 'G4', 'A4', 'D5', 'G5'] });
    this.H = LA.hyper(n, outs, false); this.run = false; this.stuck = 0;
    $('#trTxt', sl).innerHTML = this.TXT[this.mode].replace(/\$(.+?)\$/g, (_, x) => tex(x));
    this.bars(sl);
    if (this.active) this.enter(sl);
  },
  bars(sl) { const W = this.W, n = W.n, v = W.visits.map(x => x / Math.max(1, W.total)); $('#trBars', sl).innerHTML = barsHTML(Array.from({ length: n }, (_, i) => 'Página ' + (i + 1)), v, null, W.cur); },
  enter(sl) {
    this.active = true; this.stop && this.stop();
    const { c, w, h } = canvasFit(this.W.cv, this.W.host); let acc = 0;
    this.stop = loop(dt => {
      this.W.t += dt;
      if (this.run) { acc += dt; if (acc > .3) { acc = 0; const outs = this.W.outs[this.W.cur]; if (!outs.length) { this.stuck++; if (this.stuck % 3 === 1) SND.note('D5', .3); this.W.visits[this.W.cur]++; this.W.total++; } else { this.W.hop(this.H); } this.bars(sl); } }
      this.W.draw(c, w, h, { island: this.mode === 'island' ? [4, 5] : null });
      if (this.run && !this.W.outs[this.W.cur].length) { c.fillStyle = COL.clayD; c.font = '600 18px "Plus Jakarta Sans"'; c.textAlign = 'center'; c.fillText('travado', POS6[4][0] * w, POS6[4][1] * h - 80); }
    });
  },
  leave() { this.active = false; this.stop && this.stop(); this.run = false; },
};

// ============================================================ matriz Google
DEMOS.google = {
  init(sl) {
    const a = $('#ggA', sl); this.alpha = .85;
    a.oninput = () => { rangeFill(a); this.alpha = +a.value; this.calc(sl); };
    $('#ggGo', sl).onclick = () => { this.run = !this.run; $('#ggGo', sl).textContent = this.run ? 'Pausar' : 'Caminhar'; SND.init(); };
    this.W = webCanvas($('#ggFig', sl), { outs: ISL, pos: POS6, notes: ['C5', 'E4', 'G4', 'A4', 'D5', 'G5'] });
    this.calc(sl);
  },
  calc(sl) {
    $('#ggAO', sl).textContent = dec(this.alpha, 2);
    this.G = LA.google(6, ISL, this.alpha); this.pr = LA.powerIt(this.G, 600);
    $('#ggBars', sl).innerHTML = barsHTML(['Página 1', 'Página 2', 'Página 3', 'Página 4', 'Página 5 (ilha)', 'Página 6 (ilha)'], this.pr, null, this.W.cur);
    const isl = this.pr[4] + this.pr[5];
    $('#ggTxt', sl).innerHTML = `A ilha fica com <b>${pct(isl)}</b> da importância · ${tex('|\\lambda_2| \\le \\alpha = ' + decT(this.alpha, 2))}`;
  },
  enter(sl) {
    const { c, w, h } = canvasFit(this.W.cv, this.W.host); let acc = 0;
    this.stop = loop(dt => {
      this.W.t += dt;
      if (this.run) { acc += dt; if (acc > .4) { acc = 0; const W = this.W; W.from = W.cur; const outs = W.outs[W.cur]; const follow = Math.random() < this.alpha && outs.length; const nxt = follow ? outs[Math.floor(Math.random() * outs.length)] : Math.floor(Math.random() * 6); W.tele = !follow; W.cur = nxt; W.visits[nxt]++; W.total++; W.t = 0; if (W.tele) SND.whoosh(.08); SND.note(W.notes[nxt], .34, POS6[nxt][0] - .5, .7); } }
      this.W.draw(c, w, h, { island: [4, 5] });
    });
  },
  leave(sl) { this.stop && this.stop(); this.run = false; $('#ggGo', sl).textContent = 'Caminhar'; },
};

// ============================================================ Ato 5: escala
DEMOS.scale = {
  enter(sl) {
    const t0 = performance.now(); cancelAnimationFrame(this.raf);
    const fmt = e => { const n = Math.floor(e); const lead = Math.round(Math.pow(10, e - n)); return (lead >= 10 ? '1' + '0'.repeat(n + 1) : String(lead) + '0'.repeat(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
    const f = now => { const k = eout(clamp((now - t0 - 500) / 2600)); $('#sc1', sl).textContent = fmt(18 * k); $('#sc2', sl).textContent = fmt(27 * k); if (k < 1) this.raf = requestAnimationFrame(f); };
    this.raf = requestAnimationFrame(f);
  },
  leave() { cancelAnimationFrame(this.raf); },
};

// ============================================================ método das potências
DEMOS.power = {
  init(sl) {
    const n = 2000, r = mulberry(42); this.n = n; this.outs = [];
    for (let j = 0; j < n; j++) { if (r() < .06) { this.outs.push([]); continue; } const d = 1 + Math.floor(Math.pow(r(), 2.2) * 14); const o = new Set(); while (o.size < d) o.add(r() < .3 ? Math.floor(Math.pow(r(), 3) * 60) : Math.floor(r() * n)); o.delete(j); this.outs.push([...o]); }
    $('#pwN', sl).textContent = n.toLocaleString('pt-BR');
    this.host = $('#pwFig', sl); this.svg = $('svg', this.host);
    const a = $('#pwA', sl); a.oninput = () => { rangeFill(a); this.compute(sl); this.prog = 1; this.draw(sl); };
    $('#pwGo', sl).onclick = () => this.play(sl);
    this.compute(sl); this.prog = 1;
  },
  compute(sl) {
    const n = this.n, a = +$('#pwA', sl).value; $('#pwAO', sl).textContent = dec(a, 2);
    let x = new Float64Array(n).fill(1 / n); const err = [];
    for (let k = 0; k < 300; k++) {
      const y = new Float64Array(n); let dang = 0;
      for (let j = 0; j < n; j++) { const o = this.outs[j]; if (!o.length) { dang += x[j]; continue; } const s = x[j] / o.length; for (const i of o) y[i] += a * s; }
      const add = (a * dang + 1 - a) / n; let e = 0; for (let i = 0; i < n; i++) { y[i] += add; e += Math.abs(y[i] - x[i]); }
      x = y; err.push(e); if (e < 1e-10) break;
    }
    this.err = err; this.a = a; this.it = err.findIndex(e => e < 1e-8) + 1;
    $('#pwIt', sl).textContent = `ε = 10⁻⁸ em ${this.it} iterações`;
  },
  play(sl) { cancelAnimationFrame(this.raf); const t0 = performance.now(); let last = -1; const f = now => { this.prog = clamp((now - t0) / 2400); const k = Math.floor(this.prog * this.it); if (k !== last && k % 3 === 0) { last = k; SND.tick(.08, 1200 + k * 30); } this.draw(sl); if (this.prog < 1) this.raf = requestAnimationFrame(f); else SND.chord(['C4', 'E4', 'G4'], .3); }; this.raf = requestAnimationFrame(f); },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const L = 64, R = w - 20, T = 16, B = h - 44, kmax = Math.max(60, this.it + 5), X = k => L + (R - L) * k / kmax, Y = e => T + (B - T) * (Math.log10(Math.max(e, 1e-11)) - 1) / (-11 - 1) * -1 * -1;
    const Yl = e => T + (B - T) * (1 - Math.log10(Math.max(e, 1e-11)) - 1 + 1) / 12;
    for (let p = 0; p >= -10; p -= 2) { const y = T + (B - T) * (-p + 0) / 11; el('line', { x1: L, x2: R, y1: y, y2: y, stroke: 'rgba(31,30,27,.08)' }, s); const t = el('text', { x: L - 10, y: y + 5, 'text-anchor': 'end', 'font-size': 13, fill: COL.muted }, s); t.textContent = '10' + (p ? ['⁰', '⁻¹', '⁻²', '⁻³', '⁻⁴', '⁻⁵', '⁻⁶', '⁻⁷', '⁻⁸', '⁻⁹', '⁻¹⁰'][-p] : '⁰'); }
    const yv = e => T + (B - T) * (-Math.log10(Math.max(e, 1e-11))) / 11;
    for (let k = 0; k <= kmax; k += 20) { const t = el('text', { x: X(k), y: B + 26, 'text-anchor': 'middle', 'font-size': 13, fill: COL.muted }, s); t.textContent = 'k = ' + k; }
    const ref = []; for (let k = 0; k <= kmax; k++) ref.push([X(k), yv(2 * Math.pow(this.a, k))]);
    el('polyline', { points: ref.filter(p => p[1] <= B).map(p => p.join(',')).join(' '), fill: 'none', stroke: COL.clay, 'stroke-dasharray': '6 6', 'stroke-width': 2 }, s);
    const lt = el('text', { x: X(Math.min(kmax * .55, 30)), y: yv(2 * Math.pow(this.a, Math.min(kmax * .55, 30))) - 12, 'font-size': 15, 'font-weight': 600, fill: COL.clayD }, s); lt.textContent = '2·α^k';
    const m = Math.ceil(this.prog * this.err.length);
    el('polyline', { points: this.err.slice(0, m).map((e, k) => `${X(k + 1)},${yv(e)}`).join(' '), fill: 'none', stroke: COL.ink, 'stroke-width': 3 }, s);
    this.err.slice(0, m).forEach((e, k) => k % 4 === 0 && el('circle', { cx: X(k + 1), cy: yv(e), r: 3.5, fill: COL.ink }, s));
    const y8 = yv(1e-8); el('line', { x1: L, x2: R, y1: y8, y2: y8, stroke: COL.olive, 'stroke-width': 1.5 }, s); const t8 = el('text', { x: R, y: y8 - 8, 'text-anchor': 'end', 'font-size': 14, 'font-weight': 600, fill: COL.olive }, s); t8.textContent = 'ε = 10⁻⁸';
  },
  leave() { cancelAnimationFrame(this.raf); },
};

// ============================================================ mini buscador
DEMOS.engine = {
  PG: [
    { u: 'enciclopedia.org/markov', t: 'Enciclopédia: Cadeias de Markov e PageRank', w: { markov: 14, matriz: 6, grafo: 4 }, o: [1, 2, 4] },
    { u: 'universidade.edu/alglin', t: 'Notas de aula: autovetores e matriz estocástica', w: { markov: 9, matriz: 12, grafo: 3 }, o: [0, 5] },
    { u: 'wiki-mat.org/grafos', t: 'Wiki de Matemática: grafos dirigidos', w: { markov: 2, matriz: 3, grafo: 15 }, o: [0, 1] },
    { u: 'blog-da-ana.net/resumo', t: 'Resumo da Ana para a prova de Álgebra', w: { markov: 6, matriz: 5, grafo: 2 }, o: [0, 1, 2] },
    { u: 'noticias.com/google-1998', t: 'Como dois alunos de Stanford ordenaram a web', w: { markov: 3, matriz: 1, grafo: 1 }, o: [0, 6] },
    { u: 'biblioteca.br/anton', t: 'Biblioteca: Anton, Álgebra Linear com Aplicações', w: { markov: 4, matriz: 9, grafo: 1 }, o: [1] },
    { u: 'forum.dev/pagerank', t: 'Fórum: implementei o método das potências', w: { markov: 5, matriz: 4, grafo: 6 }, o: [0, 2, 1] },
    { u: 'compre-agora.biz/markov', t: 'COMPRE AGORA markov markov markov markov', w: { markov: 180, matriz: 120, grafo: 90 }, o: [], spam: true },
  ],
  init(sl) {
    this.q = 'markov'; this.farm = false;
    $$('#enQ button', sl).forEach(b => b.onclick = () => { $$('#enQ button', sl).forEach(x => x.classList.toggle('on', x === b)); this.q = b.dataset.q; this.draw(sl); SND.tick(.12); });
    $('#enFarm', sl).onchange = e => { this.farm = e.target.checked; this.draw(sl); SND.note(this.farm ? 'Fs3' : 'C4', .3); };
  },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    const base = this.PG.length, F = this.farm ? 20 : 0, n = base + F;
    const outs = this.PG.map(p => p.o.slice()); for (let i = 0; i < F; i++) outs.push([7]);
    const pr = LA.powerIt(LA.google(n, outs, .85), 300);
    const rows = this.PG.map((p, i) => ({ ...p, tf: p.w[this.q], pr: pr[i] }));
    const li = r => `<li class="${r.spam ? 'spam' : ''}"><div><div class="u">${r.u}</div><div class="t">${esc(r.t)}</div></div><div class="s">${r.s}</div></li>`;
    const byW = rows.slice().sort((a, b) => b.tf - a.tf).slice(0, 5).map(r => li({ ...r, s: r.tf + '× “' + this.q + '”' }));
    const byP = rows.map(r => ({ ...r, sc: (1 + Math.log(1 + r.tf)) * r.pr })).sort((a, b) => b.sc - a.sc).slice(0, 5).map(r => li({ ...r, s: 'PR ' + pct(r.pr) }));
    $('#enWords', sl).innerHTML = byW.join(''); $('#enPR', sl).innerHTML = byP.join('');
    const lojaPos = rows.map(r => ({ ...r, sc: (1 + Math.log(1 + r.tf)) * r.pr })).sort((a, b) => b.sc - a.sc).findIndex(r => r.spam) + 1;
    $('#enMsg', sl).innerHTML = this.farm
      ? `Com a fazenda, o PageRank da loja salta para <b>${pct(pr[7])}</b> e ela fica em <b>${lojaPos}º</b>. Fazendas de links enganam o PageRank puro; por isso buscadores reais somam detecção de spam, como o TrustRank.`
      : `Sem links apontando para ela, a loja tem PageRank de só <b>${pct(pr[7])}</b> e fica em ${lojaPos}º, fora do top 5, mesmo repetindo a palavra ${rows[7].tf} vezes.`;
  },
};

// ============================================================ torre UnDFight
const FIGHTERS = [
  { name: 'Rochard', tier: 0, k: 'leve · 67 kg' }, { name: 'Gabubu', tier: 0, k: 'leve · 67 kg' }, { name: 'Jompes', tier: 0, k: 'leve · 70 kg' }, { name: 'Isaac', tier: 0, k: 'leve · 73 kg' },
  { name: 'Enomoto', tier: 1, k: 'médio · 80 kg' }, { name: 'Tiago', tier: 1, k: 'médio · 87 kg' }, { name: 'Lucas', tier: 2, k: 'pesado · 92 kg' }, { name: 'Ibaneis', tier: 2, k: 'chefe · 120 kg', boss: true },
];
function towerMatrix(aggr = 0) {
  const F = FIGHTERS, n = F.length, P = Array.from({ length: n }, () => Array(n).fill(0));
  const wS = .45 * (1 - aggr), wU = .35 + .45 * aggr, wD = .15, wB = .05, boss = 7;
  const light = [0, 1, 2, 3];
  for (let j = 0; j < n; j++) {
    if (j === boss) { for (const i of light) P[i][j] = 1 / light.length; continue; }
    const t = F[j].tier, same = [], up = [], down = [];
    for (let i = 0; i < n; i++) { if (i === j || F[i].boss) continue; if (F[i].tier === t) same.push(i); else if (F[i].tier === t + 1) up.push(i); else if (F[i].tier === t - 1) down.push(i); }
    const B = [[wS, same], [wU, up], [wD, down], [wB, [boss]]].filter(([w, p]) => w > 0 && p.length);
    const tot = B.reduce((s, [w]) => s + w, 0);
    for (const [w, p] of B) for (const i of p) P[i][j] += w / tot / p.length;
  }
  return P;
}
DEMOS.tower = {
  init(sl) {
    const host = $('#twFig', sl); this.host = host; this.sel = 0; this.cur = 0; this.ag = 0;
    host.innerHTML = FIGHTERS.map((f, i) => `<div class="fighter ${f.boss ? 'boss' : ''}" data-i="${i}"><img src="img/f/${f.name.toLowerCase()}.png" alt="${f.name}"><div class="nm">${f.name}</div><div class="pr"></div></div>`).join('');
    this.place();
    $$('.fighter', host).forEach(e => e.onclick = () => { this.sel = this.cur = +e.dataset.i; SND.note(PENTA[3 + this.sel % 7], .35); this.draw(sl); });
    const a = $('#twAg', sl); a.oninput = () => { rangeFill(a); this.ag = +a.value; $('#twAgO', sl).textContent = pct(this.ag, 0); this.draw(sl); };
    $('#twDraw', sl).onclick = () => { const P = towerMatrix(this.ag); this.cur = sample(P.map(r => r[this.cur])); this.sel = this.cur; SND.note(FIGHTERS[this.cur].boss ? 'C3' : PENTA[3 + this.cur % 7], FIGHTERS[this.cur].boss ? .6 : .38); $('#twSim', sl).textContent = `Próxima luta: ${FIGHTERS[this.cur].name}${FIGHTERS[this.cur].boss ? ' · o chefe!' : ''}`; this.draw(sl); };
    $('#tw1k', sl).onclick = () => { const P = towerMatrix(this.ag); let c = this.cur, b = 0; for (let k = 0; k < 1000; k++) { c = sample(P.map(r => r[c])); if (c === 7) b++; } this.cur = c; $('#twSim', sl).innerHTML = `O chefe apareceu em <b>${b}</b> de 1.000 lutas (${pct(b / 1000)}) · teoria: ${pct(this.pi[7], 2)}`; SND.chord(['C4', 'G4', 'C5'], .3); this.draw(sl); };
    this.draw(sl);
  },
  place() { const w = this.host.offsetWidth || 760, h = this.host.offsetHeight || 610; $$('.fighter', this.host).forEach((e, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI * 2; e.style.left = (w / 2 + Math.cos(a) * w * .36) + 'px'; e.style.top = (h / 2 + Math.sin(a) * h * .37) + 'px'; }); },
  enter(sl) { this.place(); this.draw(sl); },
  draw(sl) {
    const P = towerMatrix(this.ag); this.pi = LA.stationary(P);
    $('#twPi', sl).textContent = pct(this.pi[7], 2); $('#twM', sl).innerHTML = `volta a cada <b>${dec(1 / this.pi[7], 2)}</b> lutas<br>${tex('m = 1/\\pi_{\\text{chefe}}')}`;
    $$('.fighter', this.host).forEach((e, i) => { e.classList.toggle('sel', i === this.sel); e.classList.toggle('cur', i === this.cur && i !== this.sel); const p = P[i][this.sel]; $('.pr', e).textContent = i === this.sel ? 'agora' : p > 0 ? pct(p, 1) : ''; });
  },
};

// ============================================================ Brasileirão 2024
const TEAMS = [{ n: 'Botafogo', s: 'BOT', c: '#1E1D1A', f: 'botafogo' }, { n: 'Flamengo', s: 'FLA', c: '#C8102E', f: 'flamengo' }, { n: 'São Paulo', s: 'SAO', c: '#D62828', f: 'sao-paulo' }, { n: 'Vasco', s: 'VAS', c: '#3B3A36', f: 'vasco' }, { n: 'Internacional', s: 'INT', c: '#B81D24', f: 'internacional' }, { n: 'Athletico-PR', s: 'CAP', c: '#A6192E', f: 'athletico-paranaense' }];
const MATCHES = [['Flamengo', 'Botafogo', 0, 2], ['Botafogo', 'Flamengo', 4, 1], ['Internacional', 'Flamengo', 1, 1], ['Flamengo', 'Internacional', 3, 2], ['Athletico-PR', 'Flamengo', 1, 1], ['Flamengo', 'Athletico-PR', 1, 0], ['Vasco', 'Flamengo', 1, 6], ['Flamengo', 'Vasco', 1, 1], ['Flamengo', 'São Paulo', 2, 1], ['São Paulo', 'Flamengo', 1, 0], ['Botafogo', 'Internacional', 1, 0], ['Internacional', 'Botafogo', 0, 1], ['Botafogo', 'Athletico-PR', 1, 1], ['Athletico-PR', 'Botafogo', 0, 1], ['Vasco', 'Botafogo', 1, 1], ['Botafogo', 'Vasco', 3, 0], ['São Paulo', 'Botafogo', 2, 2], ['Botafogo', 'São Paulo', 2, 1], ['Athletico-PR', 'Internacional', 1, 0], ['Internacional', 'Athletico-PR', 2, 2], ['Internacional', 'Vasco', 1, 2], ['Vasco', 'Internacional', 0, 1], ['Internacional', 'São Paulo', 0, 0], ['São Paulo', 'Internacional', 1, 3], ['Athletico-PR', 'Vasco', 1, 0], ['Vasco', 'Athletico-PR', 2, 1], ['Athletico-PR', 'São Paulo', 1, 2], ['São Paulo', 'Athletico-PR', 2, 1], ['Vasco', 'São Paulo', 4, 1], ['São Paulo', 'Vasco', 3, 0]];
function teamRank(alpha) {
  const n = TEAMS.length, idx = Object.fromEntries(TEAMS.map((t, i) => [t.n, i]));
  const st = TEAMS.map(t => ({ t, pts: 0, w: 0, gd: 0, gf: 0 })); const W = Array.from({ length: n }, () => Array(n).fill(0));
  for (const [h, a, hg, ag] of MATCHES) {
    const hi = idx[h], ai = idx[a]; st[hi].gf += hg; st[ai].gf += ag; st[hi].gd += hg - ag; st[ai].gd += ag - hg;
    if (hg > ag) { st[hi].pts += 3; st[hi].w++; W[hi][ai] += hg - ag; } else if (ag > hg) { st[ai].pts += 3; st[ai].w++; W[ai][hi] += ag - hg; } else { st[hi].pts++; st[ai].pts++; W[hi][ai] += .5; W[ai][hi] += .5; }
  }
  const G = Array.from({ length: n }, () => Array(n).fill(0));
  for (let j = 0; j < n; j++) { let cs = 0; for (let i = 0; i < n; i++) cs += W[i][j]; for (let i = 0; i < n; i++) G[i][j] = alpha * (cs > 0 ? W[i][j] / cs : 1 / n) + (1 - alpha) / n; }
  const pr = LA.powerIt(G, 1000);
  const byPts = st.map((s, i) => i).sort((a, b) => st[b].pts - st[a].pts || st[b].w - st[a].w || st[b].gd - st[a].gd || st[b].gf - st[a].gf);
  const byPr = pr.map((p, i) => i).sort((a, b) => pr[b] - pr[a]);
  return { st, W, pr, byPts, byPr };
}
DEMOS.teams = {
  init(sl) { this.host = $('#tmFig', sl); this.svg = $('svg', this.host); this.sel = null; this.alpha = .85; const a = $('#tmA', sl); a.oninput = () => { rangeFill(a); this.alpha = +a.value; this.draw(sl); }; this.svg.addEventListener('click', e => { const g = e.target.closest('[data-t]'); this.sel = g ? (this.sel === +g.dataset.t ? null : +g.dataset.t) : null; SND.tick(.12); this.draw(sl); }); },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    $('#tmAO', sl).textContent = dec(this.alpha, 2);
    const R = teamRank(this.alpha), n = TEAMS.length, { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const P = TEAMS.map((_, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [w / 2 + Math.cos(a) * w * .36, h / 2 + Math.sin(a) * h * .38]; });
    const defs = el('defs', {}, s); defs.innerHTML = `<marker id="tma" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${COL.ink2}"/></marker><marker id="tmb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${COL.clay}"/></marker>`;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = R.W[i][j]; if (!v || (this.sel !== null && i !== this.sel && j !== this.sel)) continue; // j perdeu -> i venceu
      const a = P[j], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; const a2 = [a[0] + ux * 46, a[1] + uy * 46], b2 = [b[0] - ux * 50, b[1] - uy * 50]; const m = [(a2[0] + b2[0]) / 2 - uy * 22, (a2[1] + b2[1]) / 2 + ux * 22];
      const hl = this.sel !== null && i === this.sel;
      el('path', { d: `M${a2[0]} ${a2[1]} Q${m[0]} ${m[1]} ${b2[0]} ${b2[1]}`, fill: 'none', stroke: hl ? COL.clay : 'rgba(70,67,60,.55)', 'stroke-width': .8 + v * 1.4, 'marker-end': hl ? 'url(#tmb)' : 'url(#tma)' }, s); }
    TEAMS.forEach((t, i) => { const g = el('g', { 'data-t': i, style: 'cursor:pointer', opacity: this.sel === null || this.sel === i ? 1 : .55 }, s); const r = 30 + 110 * R.pr[i]; el('circle', { cx: P[i][0], cy: P[i][1], r, fill: '#fff', stroke: this.sel === i ? COL.clay : t.c, 'stroke-width': this.sel === i ? 4 : 2.5 }, g); const im = r * 1.35; el('image', { href: `img/teams/${t.f}.svg`, x: P[i][0] - im / 2, y: P[i][1] - im / 2, width: im, height: im, preserveAspectRatio: 'xMidYMid meet' }, g); el('title', {}, g).textContent = t.n; });
    const posPts = i => R.byPts.indexOf(i) + 1, posPr = i => R.byPr.indexOf(i) + 1;
    $('#tmTab', sl).innerHTML = `<tr><th>clube</th><th>pontos</th><th>pos.</th><th>PageRank</th><th>pos.</th><th></th></tr>` + R.byPr.map(i => { const d = posPts(i) - posPr(i); return `<tr${this.sel === i ? ' style="background:var(--clay-s)"' : ''}><td><img class="crest" src="img/teams/${TEAMS[i].f}.svg" alt="">${TEAMS[i].n}</td><td>${R.st[i].pts}</td><td>${posPts(i)}º</td><td>${pct(R.pr[i])}</td><td><b>${posPr(i)}º</b></td><td>${d > 0 ? `<span class="up">▲ ${d}</span>` : d < 0 ? `<span class="down">▼ ${-d}</span>` : ''}</td></tr>`; }).join('');
    const vi = 3, fi = 1;
    $('#tmTxt', sl).innerHTML = `Vasco: ${posPts(vi)}º nos pontos → <b>${posPr(vi)}º no PageRank</b>, pelas vitórias de peso (4×1 no São Paulo, 2×1 no Internacional). Flamengo: ${posPts(fi)}º → ${posPr(fi)}º.`;
  },
};

// ============================================================ Ato 6: lutadores
DEMOS.fstrip = { init(sl) { $('#fstrip', sl).innerHTML = FIGHTERS.slice().reverse().map((f, i) => `<img src="img/f/${f.name.toLowerCase()}.png" alt="${f.name}" style="animation-delay:${i * .08}s">`).join(''); } };

// ============================================================ Lema de Kac: linha do tempo de lutas
DEMOS.kac = {
  init(sl) {
    this.host = $('#kacFig', sl); this.svg = $('svg', this.host); this.P = towerMatrix(0);
    let c = 0, last = -1, gaps = 0, n = 0;
    const r = mulberry(1913);
    for (let k = 0; k < 100000; k++) { c = sample(this.P.map(row => row[c]), r); if (c === 7) { if (last >= 0) { gaps += k - last; n++; } last = k; } }
    $('#kacMean', sl).textContent = dec(gaps / n, 2);
    this.seed = 7; $('#kacNew', sl).onclick = () => { this.seed++; this.draw(); SND.tick(.12); };
  },
  enter() { this.draw(); },
  draw() {
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const r = mulberry(this.seed); let c = 0; const seq = [];
    for (let k = 0; k < 80; k++) { c = sample(this.P.map(row => row[c]), r); seq.push(c); }
    const cols = 40, cw = (w - 20) / cols, ch = 70;
    let last = null;
    seq.forEach((v, k) => {
      const x = 10 + (k % cols) * cw, y = 20 + Math.floor(k / cols) * (ch + 46), boss = v === 7;
      el('rect', { x: x + 1, y: boss ? y : y + 30, width: cw - 3, height: boss ? ch : ch - 30, rx: 3, fill: boss ? COL.clay : 'rgba(31,30,27,.18)' }, s);
      if (boss) { if (last !== null && Math.floor(last / cols) === Math.floor(k / cols)) { const x0 = 10 + (last % cols) * cw + cw / 2; const t = el('text', { x: (x0 + x + cw / 2) / 2, y: y + ch + 22, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: COL.clayD }, s); t.textContent = k - last; el('line', { x1: x0, x2: x + cw / 2, y1: y + ch + 6, y2: y + ch + 6, stroke: COL.clay, 'stroke-width': 1.5 }, s); } last = k; }
    });
  },
};
