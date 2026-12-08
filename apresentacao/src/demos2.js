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
    this.host = $('#vtFig', sl); this.cv = $('canvas', this.host); this.r = .3; this.k = 1; this.parts = []; this.src = SITE.wiki;
    $$('#vtSrc button', sl).forEach(b => b.onclick = () => { $$('#vtSrc button', sl).forEach(x => x.classList.toggle('on', x === b)); this.r = +b.dataset.r; this.src = SITE[b.dataset.s]; SND.tick(.1); });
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
      const R0 = Math.min(110, rs * .5 + 30); drawSite(c, this.src, S[0], S[1] - 8, R0 * 1.05); c.fillStyle = COL.ink; c.textAlign = 'center'; c.font = '700 16px "Plus Jakarta Sans"'; c.fillText(this.src.n, S[0], S[1] + R0 + 26); c.font = '400 24px Newsreader'; c.fillText('r = ' + dec(this.r, 2), S[0], S[1] + R0 + 54);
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
    P.forEach((p, i) => { const g = el('g', { 'data-n': i, style: 'cursor:pointer' }, s); el('circle', { cx: p[0], cy: p[1], r: 52, fill: this.sel === i ? COL.clayS : '#fff', stroke: this.sel === i ? COL.clay : COL.ink, 'stroke-width': 2 }, g); el('image', { href: siteSrc(WEB4[i]), x: p[0] - 32, y: p[1] - 32, width: 64, height: 64, preserveAspectRatio: 'xMidYMid meet' }, g); const t = el('text', { x: p[0], y: p[1] + (p[1] < h / 2 ? -64 : 82), 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, 'font-family': 'Plus Jakarta Sans', fill: COL.ink }, g); t.textContent = (i + 1) + ' · ' + WEB4[i].n; });
    const A = Array.from({ length: n }, () => Array(n).fill(0)); for (let j = 0; j < n; j++) for (const i of this.outs[j]) A[i][j] = 1;
    const H = LA.hyper(n, this.outs, false);
    const frac = v => v === 0 ? '0' : v === 1 ? '1' : `\\tfrac{1}{${Math.round(1 / v)}}`;
    $('#mwA', sl).innerHTML = tex(`\\begin{bmatrix}${A.map(r => r.join('&')).join('\\\\')}\\end{bmatrix}`);
    $('#mwH', sl).innerHTML = tex(`\\begin{bmatrix}${H.map(r => r.map(frac).join('&')).join('\\\\')}\\end{bmatrix}`);
    const dang = [0, 1, 2, 3].filter(j => !this.outs[j].length);
    const r = LA.powerIt(LA.google(n, this.outs, .9999), 3000);
    $('#mwR', sl).innerHTML = r.map((v, i) => `<div class="bar"><span>${siteTag(WEB4[i])}</span><div class="tr"><div class="fl" style="width:${v * 100 / Math.max(...r)}%;${v === Math.max(...r) ? 'background:var(--clay)' : ''}"></div></div><output>${pct(v)}</output></div>`).join('');
    $('#mwMsg', sl).textContent = dang.length ? `${dang.map(d => WEB4[d].n).join(', ')} sem links: coluna de H zerada (beco sem saída, visto adiante).` : (this.sel !== null ? `${WEB4[this.sel].n} selecionado: clique no destino.` : '');
  },
};

// ============================================================ caminhante genérico (canvas) para 4 a 6 páginas
function webCanvas(host, opts) {
  const o = Object.assign({ pos: POS4, sites: WEB4, img: 'img/hermes.png' }, opts);
  const W = { sites: o.sites, host, cv: $('canvas', host), outs: o.outs, n: o.pos.length, cur: 0, from: 0, t: 1, tele: false, visits: Array(o.pos.length).fill(0), total: 0, img: new Image(), notes: o.notes };
  W.img.src = o.img;
  W.draw = (c, w, h, extra = {}) => {
    const P = o.pos.map(p => [p[0] * w, p[1] * h]); c.clearRect(0, 0, w, h);
    for (let j = 0; j < W.n; j++) for (const i of W.outs[j] || []) arrow(c, P[j], P[i], 'rgba(31,30,27,.38)', 58, .12, 1.8);
    if (extra.zones) extra.zones(c, P);
    const tot = Math.max(1, W.total);
    P.forEach((p, i) => {
      const share = W.visits[i] / tot, r = 44 + (extra.grow ? 40 * Math.sqrt(share) : 0);
      const isl = extra.island && extra.island.includes(i);
      c.fillStyle = i === W.cur ? COL.clayS : (isl ? '#EEE7DA' : '#fff'); c.strokeStyle = i === W.cur ? COL.clay : COL.ink; c.lineWidth = 2;
      c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.stroke();
      drawSite(c, o.sites[i], p[0], p[1], r * 1.2); c.fillStyle = COL.ink; c.font = '700 15px "Plus Jakarta Sans"'; c.textAlign = 'center'; c.fillText(o.sites[i].n, p[0], p[1] + r + 20);
      if (!(W.outs[i] || []).length) { c.fillStyle = COL.clayD; c.font = '700 13px "Plus Jakarta Sans"'; c.fillText('sem links', p[0], p[1] + r + 38); }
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
  bars(sl) { const W = this.W, v = W.visits.map(x => x / Math.max(1, W.total)); $('#sfBars', sl).innerHTML = barsHTML(WEB4.map(siteTag), v, this.R, W.cur); $('#sfN', sl).textContent = W.total.toLocaleString('pt-BR'); },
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
const WEB6I = [...WEB4, SITE.bolo, SITE.vo];
DEMOS.traps = {
  TXT: { dead: 'O YouTube aponta para um <b>manual.pdf</b>, e um PDF não tem links. Quando o mensageiro chega lá, não tem para onde ir: a coluna de $H$ é zero e a cadeia simplesmente para.', island: 'O <b>Clube do Bolo</b> e as <b>Receitas da Vó</b> só apontam um para o outro. Quem entra nunca mais sai: a ilha suga toda a importância.' },
  init(sl) {
    this.mode = 'dead';
    $$('#trMode button', sl).forEach(b => b.onclick = () => { $$('#trMode button', sl).forEach(x => x.classList.toggle('on', x === b)); this.mode = b.dataset.m; this.setup(sl); });
    $('#trGo', sl).onclick = () => { this.setup(sl); this.run = true; SND.init(); };
    this.setup(sl);
  },
  setup(sl) {
    const outs = this.mode === 'dead' ? DEAD : ISL, n = this.mode === 'dead' ? 5 : 6;
    this.W = webCanvas($('#trFig', sl), { outs, pos: POS6.slice(0, n), sites: this.mode === 'dead' ? [...WEB4, SITE.pdf] : WEB6I, notes: ['C5', 'E4', 'G4', 'A4', 'D5', 'G5'] });
    this.H = LA.hyper(n, outs, false); this.run = false; this.stuck = 0;
    $('#trTxt', sl).innerHTML = this.TXT[this.mode].replace(/\$(.+?)\$/g, (_, x) => tex(x));
    this.bars(sl);
    if (this.active) this.enter(sl);
  },
  bars(sl) { const W = this.W, n = W.n, v = W.visits.map(x => x / Math.max(1, W.total)); $('#trBars', sl).innerHTML = barsHTML(W.sites.map(siteTag), v, null, W.cur); },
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
    this.W = webCanvas($('#ggFig', sl), { outs: ISL, pos: POS6, sites: WEB6I, notes: ['C5', 'E4', 'G4', 'A4', 'D5', 'G5'] });
    this.calc(sl);
  },
  calc(sl) {
    $('#ggAO', sl).textContent = dec(this.alpha, 2);
    this.G = LA.google(6, ISL, this.alpha); this.pr = LA.powerIt(this.G, 600);
    $('#ggBars', sl).innerHTML = barsHTML(WEB6I.map(siteTag), this.pr, null, this.W.cur);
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
    let x = new Float64Array(n).fill(1 / n); const err = [], xs = [x];
    for (let k = 0; k < 400; k++) {
      const y = new Float64Array(n); let dang = 0;
      for (let j = 0; j < n; j++) { const o = this.outs[j]; if (!o.length) { dang += x[j]; continue; } const s = x[j] / o.length; for (const i of o) y[i] += a * s; }
      const add = (a * dang + 1 - a) / n; let e = 0; for (let i = 0; i < n; i++) { y[i] += add; e += Math.abs(y[i] - x[i]); }
      xs.push(y); x = y; if (e < 1e-14) break;
    }
    // erro = quanto falta para o PageRank: distância (norma 1) de cada rodada até o vetor final
    const pi = x; for (const v of xs) { let d = 0; for (let i = 0; i < n; i++) d += Math.abs(v[i] - pi[i]); err.push(d); }
    this.err = err; this.a = a; this.it = err.findIndex(e => e < 1e-8);
    $('#pwIt', sl).textContent = `falta menos de 10⁻⁸ após ${this.it} rodadas`;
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
    const lt = el('text', { x: X(Math.min(kmax * .55, 30)), y: yv(2 * Math.pow(this.a, Math.min(kmax * .55, 30))) - 12, 'font-size': 15, 'font-weight': 600, fill: COL.clayD }, s); lt.textContent = 'teto garantido: 2·α^k';
    const m = Math.ceil(this.prog * this.err.length);
    el('polyline', { points: this.err.slice(0, m).filter(e => e > 1e-11).map((e, k) => `${X(k)},${yv(e)}`).join(' '), fill: 'none', stroke: COL.ink, 'stroke-width': 3 }, s);
    this.err.slice(0, m).forEach((e, k) => k % 4 === 0 && e > 1e-11 && el('circle', { cx: X(k), cy: yv(e), r: 3.5, fill: COL.ink }, s));
    const lx = el('text', { x: (L + R) / 2, y: B + 42, 'text-anchor': 'end', 'font-size': 13, fill: COL.muted }, s); lx.setAttribute('text-anchor', 'middle'); lx.textContent = 'rodadas →';
    const y8 = yv(1e-8); el('line', { x1: L, x2: R, y1: y8, y2: y8, stroke: COL.olive, 'stroke-width': 1.5 }, s); const t8 = el('text', { x: R, y: y8 - 8, 'text-anchor': 'end', 'font-size': 14, 'font-weight': 600, fill: COL.olive }, s); t8.textContent = 'ε = 10⁻⁸';
  },
  leave() { cancelAnimationFrame(this.raf); },
};

// ============================================================ guardar só os links (mini web)
DEMOS.linklist = {
  init(sl) {
    const n = 4, a = .85, lg = i => `<img src="${siteSrc(WEB4[i])}" alt="">`;
    this.G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => a * ((ANTON[j] || []).includes(i) ? 1 / ANTON[j].length : 0) + (1 - a) / n));
    let h = `<table class="ll-tab num"><tr><th></th>${WEB4.map((_, j) => `<th>${lg(j)}</th>`).join('')}</tr>`;
    for (let i = 0; i < n; i++) h += `<tr><th>${lg(i)}</th>${this.G[i].map(v => `<td style="background:rgba(217,119,87,${(.12 + v * .8).toFixed(2)})">${dec(v, 3)}</td>`).join('')}</tr>`;
    $('#llTab', sl).innerHTML = h + '</table>';
    $('#llList', sl).innerHTML = `<div class="ll-list">${WEB4.map((w, j) => `<div class="it">${lg(j)}<b>${w.n}</b><span class="ar">→</span>${ANTON[j].map(i => lg(i)).join('')}</div>`).join('')}</div>`;
    $('#llGo', sl).onclick = () => this.step(sl);
    $('#llReset', sl).onclick = () => { this.reset(sl); SND.tick(.1); };
    this.reset(sl);
  },
  enter(sl) { this.reset(sl); },
  reset(sl) { this.x = [.25, .25, .25, .25]; this.k = 0; this.links = null; this.draw(sl); },
  step(sl) {
    const n = 4, a = .85, y = [0, 0, 0, 0];
    for (let j = 0; j < n; j++) for (const i of ANTON[j]) y[i] += a * this.x[j] / ANTON[j].length; // ① só a lista
    this.links = y.slice(); this.x = y.map(v => v + (1 - a) / n); this.k++;                        // ② pulo igual
    SND.note(PENTA[2 + (this.k % 5)], .3); this.draw(sl);
  },
  draw(sl) {
    $('#llRows', sl).innerHTML = WEB4.map((w, i) => `<div><img src="${siteSrc(w)}" alt=""><b>${pct(this.x[i], 1)}</b><small>${this.links ? `${pct(this.links[i], 1)} + 3,75%` : 'começa igual'}</small></div>`).join('');
    $('#llK', sl).textContent = `rodada ${this.k}`;
  },
};

// ============================================================ mini buscador
DEMOS.engine = {
  PG: [
    { u: 'pt.wikipedia.org/wiki/Cadeias_de_Markov', site: 'wiki', t: 'Wikipédia: Cadeias de Markov e PageRank', w: { markov: 14, matriz: 6, grafo: 4 }, o: [1, 2, 4] },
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
  },
  enter(sl) { this.draw(sl); },
  draw(sl) {
    const base = this.PG.length, F = this.farm ? 20 : 0, n = base + F;
    const outs = this.PG.map(p => p.o.slice()); for (let i = 0; i < F; i++) outs.push([7]);
    const pr = LA.powerIt(LA.google(n, outs, .85), 300);
    const rows = this.PG.map((p, i) => ({ ...p, tf: p.w[this.q], pr: pr[i] }));
    const li = r => `<li class="${r.spam ? 'spam' : ''}"><div><div class="u">${r.site ? `<img class="fav" src="${siteSrc(SITE[r.site])}" alt="">` : ''}${r.u}</div><div class="t">${esc(r.t)}</div></div><div class="s">${r.s}</div></li>`;
    const byW = rows.slice().sort((a, b) => b.tf - a.tf).slice(0, 5).map(r => li({ ...r, s: r.tf + '× “' + this.q + '”' }));
    const byP = rows.map(r => ({ ...r, sc: (1 + Math.log(1 + r.tf)) * r.pr })).sort((a, b) => b.sc - a.sc).slice(0, 5).map(r => li({ ...r, s: 'PR ' + pct(r.pr) }));
    $('#enWords', sl).innerHTML = byW.join(''); $('#enPR', sl).innerHTML = byP.join('');
    const lojaPos = rows.map(r => ({ ...r, sc: (1 + Math.log(1 + r.tf)) * r.pr })).sort((a, b) => b.sc - a.sc).findIndex(r => r.spam) + 1;
    $('#enMsg', sl).innerHTML = `Sem links apontando para ela, a loja tem PageRank de só <b>${pct(pr[7])}</b> e fica em ${lojaPos}º, fora do top 5, mesmo repetindo a palavra ${rows[7].tf} vezes.`;
  },
};

// ============================================================ fazenda de links × TrustRank
// Reputação com pote do pulo: PageRank divide o pote entre todas as páginas; TrustRank só entre as confiáveis.
function reputation(n, outs, pot, a = .85) {
  let x = pot.slice();
  for (let it = 0; it < 300; it++) {
    const y = new Array(n).fill(0); let dang = 0;
    for (let j = 0; j < n; j++) { const o = outs[j] || []; if (!o.length) { dang += x[j]; continue; } for (const i of o) y[i] += a * x[j] / o.length; }
    for (let i = 0; i < n; i++) y[i] += (a * dang + 1 - a) * pot[i];
    x = y;
  }
  return x;
}
DEMOS.farm = {
  NAMES: ['Wikipédia', 'universidade', 'wiki-mat', 'blog da Ana', 'notícias', 'biblioteca', 'fórum', 'compre-agora.biz'],
  SEEDS: [0, 1, 5],
  POS: [[.36, .20], [.16, .44], [.58, .12], [.14, .78], [.54, .44], [.05, .13], [.36, .62], [.70, .62]],
  init(sl) {
    this.farm = false; this.mode = 'pr'; this.host = $('#fmFig', sl); this.svg = $('svg', this.host);
    $('#fmFarm', sl).onchange = e => { this.farm = e.target.checked; SND.note(this.farm ? 'Fs3' : 'C4', .3); this.draw(sl); };
    $$('#fmMode button', sl).forEach(b => b.onclick = () => { $$('#fmMode button', sl).forEach(x => x.classList.toggle('on', x === b)); this.mode = b.dataset.m; SND.tick(.12); this.draw(sl); });
  },
  enter(sl) { this.draw(sl); },
  calc() {
    const PG = DEMOS.engine.PG, F = this.farm ? 20 : 0, n = PG.length + F;
    const outs = PG.map(p => p.o.slice()); for (let i = 0; i < F; i++) outs.push([7]);
    const pot = new Array(n).fill(0);
    if (this.mode === 'pr') pot.fill(1 / n); else this.SEEDS.forEach(i => pot[i] = 1 / this.SEEDS.length);
    return { n, outs, r: reputation(n, outs, pot) };
  },
  draw(sl) {
    const { n, outs, r } = this.calc(), PG = DEMOS.engine.PG, tr = this.mode === 'tr';
    const { w, h } = svgFit(this.svg, this.host), s = this.svg; s.innerHTML = '';
    const P = i => i < 8 ? [this.POS[i][0] * w + 50, this.POS[i][1] * h + 20] : (() => { const k = i - 8, ang = -Math.PI * .45 + Math.PI * .9 * k / 19, [sx, sy] = [this.POS[7][0] * w + 50, this.POS[7][1] * h + 20]; return [sx + Math.cos(ang) * 150, sy + Math.sin(ang) * 150]; })();
    const R = i => 7 + Math.sqrt(r[i]) * 95;
    const defs = el('defs', {}, s); const m = el('marker', { id: 'fmA', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs); el('path', { d: 'M0 0L10 5L0 10z', fill: 'rgba(31,30,27,.45)' }, m);
    for (let j = 0; j < n; j++) for (const i of outs[j]) {
      const [x1, y1] = P(j), [x2, y2] = P(i), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      el('line', { x1: x1 + ux * R(j), y1: y1 + uy * R(j), x2: x2 - ux * (R(i) + 4), y2: y2 - uy * (R(i) + 4), stroke: j >= 8 ? 'rgba(196,96,62,.35)' : 'rgba(31,30,27,.28)', 'stroke-width': j >= 8 ? 1 : 1.6, 'marker-end': 'url(#fmA)' }, s);
    }
    for (let i = n - 1; i >= 0; i--) {
      const [x, y] = P(i), spam = i === 7, fake = i >= 8, seed = tr && this.SEEDS.includes(i), zero = r[i] < 1e-4;
      el('circle', { cx: x, cy: y, r: R(i), fill: spam || fake ? '#F3DDD2' : '#fff', stroke: seed ? COL.olive : spam ? COL.clay : 'rgba(31,30,27,.55)', 'stroke-width': seed ? 4 : 2, opacity: zero ? .35 : 1 }, s);
      if (fake) continue;
      if (i === 0 || spam) el('image', { href: siteSrc(i ? SITE.loja : SITE.wiki), x: x - R(i) * .55, y: y - R(i) * .55, width: R(i) * 1.1, height: R(i) * 1.1 }, s);
      const t = el('text', { x, y: y + R(i) + 18, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: COL.ink, opacity: zero ? .5 : 1 }, s); t.textContent = this.NAMES[i];
      const v = el('text', { x, y: y + R(i) + 34, 'text-anchor': 'middle', 'font-size': 13, fill: spam ? COL.clayD : COL.muted }, s); v.textContent = pct(r[i], 1);
      if (seed) { const b = el('text', { x: x + R(i) * .75, y: y - R(i) * .65, 'font-size': 18, fill: COL.olive, 'font-weight': 700 }, s); b.textContent = '✓'; }
    }
    if (this.farm) { const t = el('text', { x: this.POS[7][0] * w + 130, y: this.POS[7][1] * h + 20 - 172, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: COL.clayD }, s); t.textContent = '20 páginas falsas'; }
    const rows = PG.map((p, i) => ({ nm: this.NAMES[i], sc: (1 + Math.log(1 + p.w.markov)) * r[i], r: r[i], spam: !!p.spam })).sort((a, b) => b.sc - a.sc);
    const pos = rows.findIndex(x => x.spam) + 1;
    $('#fmRank', sl).innerHTML = rows.slice(0, 6).map(x => `<li class="${x.spam ? 'spam' : ''}"><span>${x.nm}</span><b>${pct(x.r, 1)}</b></li>`).join('') + (pos > 6 ? `<li class="spam more"><span>… loja em ${pos}º</span><b>${pct(r[7], 1)}</b></li>` : '');
    $('#fmMsg', sl).innerHTML = !tr
      ? (this.farm ? `<b>PageRank:</b> o pote do pulo vai para <b>todas</b> as páginas, inclusive as 20 falsas. Cada uma repassa sua parte para a loja, que fica com <b>${pct(r[7], 1)}</b> e sobe para <b>${pos}º</b>.`
                   : `<b>PageRank:</b> ninguém aponta para a loja; ela só recebe a parte do pote do pulo (${pct(r[7], 1)}) e fica em ${pos}º. Agora marque a fazenda.`)
      : `<b>TrustRank:</b> o pote do pulo vai só para as páginas <b>confiáveis</b> (✓). A reputação se espalha pelos links a partir delas. Nenhuma confiável aponta para ${this.farm ? 'a fazenda' : 'a loja'}, então a loja fica com <b>${pct(r[7], 1)}</b> e cai para <b>${pos}º</b>.`;
  },
};

// ============================================================ torre UnDFight
// Porta fiel de TowerMarkovSelector.cs (github.com/lucas-vinicius-rds/UnDFight-Remake).
// Você escolhe um lutador; as lutas 1 a 6 são os 6 outros regulares, cada um uma vez, numa ordem
// sorteada por uma cadeia de Markov que parte do seu lutador; a luta 7 é sempre o chefe Inganeis.
const FIGHTERS = [ // st: 0 brutamontes, 1 briguento, 2 ágil, 3 técnico, 4 chefe
  { name: 'Rochard', st: 2, kg: 60 }, { name: 'Gabubu', st: 1, kg: 67 }, { name: 'Jomps', st: 3, kg: 70 }, { name: 'Isaac', st: 2, kg: 72 },
  { name: 'Enomoto', st: 3, kg: 81 }, { name: 'Tiago', st: 1, kg: 88 }, { name: 'Jamal', st: 0, kg: 95 }, { name: 'Inganeis', st: 4, kg: 120, boss: true },
];
const BOSS = 7, NREG = 6;
const ST_NAME = ['brutamontes', 'briguento', 'ágil', 'técnico', 'chefe'], KG_NAME = ['leve', 'médio', 'pesado'];
const W_ST = [[.35, 1.25, 1.40, 1.20, 1], [1.25, .40, 1.35, 1.30, 1], [1.35, 1.30, .30, 1.25, 1], [1.30, 1.35, 1.25, .40, 1], [.55, 1.35, 1.45, 1.15, .5]];
const W_KG = [[.65, 1.25, 1.15], [1.15, .75, 1.30], [1.35, 1.20, .35]];
const RIVAL = { 'Jamal|Tiago': 1.45, 'Enomoto|Jomps': 1.35, 'Isaac|Rochard': 1.35, 'Gabubu|Tiago': 1.35, 'Enomoto|Jamal': 1.25 };
const W_FASE = { pesado: [.20, .35, .55, .75, 1.95, 2.35], 'técnico': [.90, 1, 1.10, 1.20, 1.35, 1.45], leve: [1.35, 1.25, 1.10, 1, .75, .65] };
const kgCls = kg => kg <= 75 ? 0 : kg <= 90 ? 1 : 2;
const perfil = i => { const f = FIGHTERS[i]; return f.st === 0 || kgCls(f.kg) === 2 ? 'pesado' : f.st === 3 ? 'técnico' : 'leve'; };
function towerWeight(a, c, t) {
  const A = FIGHTERS[a], C = FIGHTERS[c], key = [A.name, C.name].sort().join('|');
  return W_ST[A.st][C.st] * W_KG[kgCls(A.kg)][kgCls(C.kg)] * (RIVAL[key] || 1) * W_FASE[perfil(c)][t];
}
function towerNext(a, rest, t) { const w = rest.map(c => towerWeight(a, c, t)), s = w.reduce((x, y) => x + y, 0); return w.map(v => v / s); }
const rivalsOf = p => FIGHTERS.map((_, i) => i).filter(i => i !== p && i !== BOSS);
function towerDraw(p, r = Math.random) { let rest = rivalsOf(p), a = p; const seq = []; for (let t = 0; t < NREG; t++) { const c = rest[sample(towerNext(a, rest, t), r)]; seq.push(c); rest = rest.filter(x => x !== c); a = c; } return seq; }
// M[i][t]: chance exata de o rival i (índice no elenco) aparecer na luta t+1, somando as 720 ordens
function towerMap(p) {
  const M = FIGHTERS.map(() => Array(NREG).fill(0)); let best = { p: 0, seq: [] }, n = 0;
  (function walk(a, rest, t, seq, pr) {
    if (!rest.length) { n++; if (pr > best.p) best = { p: pr, seq: seq.slice() }; seq.forEach((c, k) => M[c][k] += pr); return; }
    const q = towerNext(a, rest, t); rest.forEach((c, k) => walk(c, rest.filter(x => x !== c), t + 1, [...seq, c], pr * q[k]));
  })(p, rivalsOf(p), 0, [], 1);
  return { M, best, n };
}
const TOWER = { player: 0 }; // lutador escolhido, compartilhado entre os dois slides
const fImg = i => `img/f/${FIGHTERS[i].name.toLowerCase()}.png`;

DEMOS.tower = {
  init(sl) {
    this.sl = sl;
    $('#twPick', sl).innerHTML = FIGHTERS.map((f, i) => f.boss ? '' : `<button class="tw-p" data-i="${i}"><img src="${fImg(i)}" alt="${f.name}"><b>${f.name}</b><span>${KG_NAME[kgCls(f.kg)]} · ${f.kg} kg</span><span>${ST_NAME[f.st]}</span></button>`).join('');
    $$('.tw-p', sl).forEach(b => b.onclick = () => { TOWER.player = +b.dataset.i; SND.note(PENTA[3 + TOWER.player], .35); this.reset(); });
    $('#twStep', sl).onclick = () => this.step();
    $('#twAll', sl).onclick = () => { if (this.seq.length >= NREG) this.reset(); this.auto(); };
    $('#twReset', sl).onclick = () => { SND.tick(.12); this.reset(); };
    this.reset();
  },
  enter() { this.reset(); },
  leave() { clearTimeout(this.tm); },
  reset() { clearTimeout(this.tm); this.seq = []; this.rest = rivalsOf(TOWER.player); this.draw(); },
  cur() { return this.seq.length ? this.seq[this.seq.length - 1] : TOWER.player; },
  step() {
    if (this.seq.length >= NREG) return;
    const t = this.seq.length, q = towerNext(this.cur(), this.rest, t), c = this.rest[sample(q)];
    this.last = q[this.rest.indexOf(c)]; this.seq.push(c); this.rest = this.rest.filter(x => x !== c);
    SND.note(PENTA[2 + t], .38); if (this.seq.length === NREG) setTimeout(() => SND.note('C3', .6), 380);
    this.draw();
  },
  auto() { this.step(); if (this.seq.length < NREG) this.tm = setTimeout(() => this.auto(), 520); },
  draw() {
    const sl = this.sl, p = TOWER.player, t = this.seq.length, done = t >= NREG;
    $$('.tw-p', sl).forEach(b => b.classList.toggle('sel', +b.dataset.i === p));
    let lad = '';
    for (let k = 0; k < NREG; k++) { const c = this.seq[k]; lad += `<div class="tw-slot ${c !== undefined ? 'on' : ''} ${k === t ? 'next' : ''}"><span class="lb">Luta ${k + 1}</span>${c !== undefined ? `<img src="${fImg(c)}" alt=""><b>${FIGHTERS[c].name}</b>` : `<div class="q">?</div><b>&nbsp;</b>`}</div>`; }
    lad += `<div class="tw-slot boss on"><span class="lb">Luta 7 · fixa</span><img src="${fImg(BOSS)}" alt=""><b>Inganeis</b></div>`;
    $('#twLadder', sl).innerHTML = lad;
    const cur = this.cur();
    $('#twFrom', sl).innerHTML = done ? `Torre completa. Só falta o chefe <b>Inganeis</b>, que é sempre a 7ª luta.` : `Luta ${t + 1}: o estado atual é <b>${FIGHTERS[cur].name}</b>${t ? ' (último oponente)' : ' (o seu lutador)'}. Concorrem só os <b>${this.rest.length}</b> que você ainda não enfrentou.`;
    const q = done ? [] : towerNext(cur, this.rest, t), mx = Math.max(...q, .01);
    $('#twBars', sl).innerHTML = done ? '' : this.rest.map((c, k) => ({ c, v: q[k] })).sort((a, b) => b.v - a.v).map(({ c, v }) => `<div class="tw-bar"><img src="${fImg(c)}" alt=""><span class="nm">${FIGHTERS[c].name}<small>${KG_NAME[kgCls(FIGHTERS[c].kg)]} · ${ST_NAME[FIGHTERS[c].st]}</small></span><span class="tr"><i style="width:${v / mx * 100}%"></i></span><span class="v num">${pct(v, 1)}</span></div>`).join('');
    $('#twStep', sl).disabled = done;
  },
};

DEMOS.towerMap = {
  init(sl) {
    this.sl = sl;
    $('#tmPick', sl).innerHTML = FIGHTERS.map((f, i) => f.boss ? '' : `<button data-i="${i}"><img src="${fImg(i)}" alt="">${f.name}</button>`).join('');
    $$('#tmPick button', sl).forEach(b => b.onclick = () => { TOWER.player = +b.dataset.i; this.emp = null; SND.tick(.12); this.draw(); });
    $('#tmSim', sl).onclick = () => {
      const E = FIGHTERS.map(() => Array(NREG).fill(0)), N = 1000;
      for (let k = 0; k < N; k++) towerDraw(TOWER.player).forEach((c, t) => E[c][t] += 1 / N);
      this.emp = E; SND.chord(['C4', 'G4', 'C5'], .3); this.draw();
    };
  },
  enter() { this.emp = null; this.draw(); },
  draw() {
    const sl = this.sl, p = TOWER.player, R = towerMap(p), rv = rivalsOf(p);
    $$('#tmPick button', sl).forEach(b => b.classList.toggle('sel', +b.dataset.i === p));
    let h = `<tr><th></th>${Array.from({ length: NREG }, (_, t) => `<th>Luta ${t + 1}</th>`).join('')}<th class="bs">Luta 7</th></tr>`;
    let gap = 0;
    for (const c of rv) {
      h += `<tr><th><img src="${fImg(c)}" alt="">${FIGHTERS[c].name}</th>` + R.M[c].map((v, t) => {
        const e = this.emp ? this.emp[c][t] : null; if (e !== null) gap = Math.max(gap, Math.abs(e - v));
        return `<td style="background:rgba(217,119,87,${(v * 2.4).toFixed(3)})"><b>${dec(v * 100, 1)}</b>${e !== null ? `<small>${dec(e * 100, 1)}</small>` : ''}</td>`;
      }).join('') + `<td class="bs">0</td></tr>`;
    }
    h += `<tr><th><img src="${fImg(BOSS)}" alt="">Inganeis</th>${Array(NREG).fill('<td class="bs">0</td>').join('')}<td class="bs on"><b>100</b></td></tr>`;
    $('#tmTab', sl).innerHTML = h;
    const J = 6, peak = p === J ? null : R.M[J].indexOf(Math.max(...R.M[J]));
    $('#tmTxt', sl).innerHTML = (peak !== null ? `Jogando com <b>${FIGHTERS[p].name}</b>, o pesado Jamal cai na luta ${peak + 1} em <b>${pct(R.M[J][peak], 1)}</b> das torres e quase nunca na 1ª (${pct(R.M[J][0], 1)}). ` : `Jogando com <b>Jamal</b>, não há outro pesado: os técnicos (Jomps, Enomoto) é que ficam para o fim. `)
      + `A ordem mais provável tem só <b>${pct(R.best.p, 2)}</b> de chance, entre ${R.n} possíveis.`
      + (this.emp ? ` <span class="up">1.000 torres simuladas: maior diferença de ${dec(gap * 100, 1)} ponto percentual.</span>` : '');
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
