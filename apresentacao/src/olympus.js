// ============================================================ final: o Olimpo em ASCII
DEMOS.olympus = {
  RAMP: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  LV: '0123456789abcdefghijklmnopqrstuvwxyz',
  GODS: [
    { k: 'zeus', n: 'Zeus', p: 'Página 1', note: 'C5' },
    { k: 'apolo', n: 'Apolo', p: 'Página 2', note: 'E4' },
    { k: 'atena', n: 'Atena', p: 'Página 3', note: 'G4' },
    { k: 'poseidon', n: 'Poseidon', p: 'Página 4', note: 'A4' },
  ],
  R: [12 / 31, 4 / 31, 9 / 31, 6 / 31],
  BG: '#191816',
  async init(sl) {
    this.sl = sl; this.cv = $('#olyCv', sl);
    await Promise.all([document.fonts.load('16px "JetBrains Mono"'), document.fonts.load('160px Newsreader'), document.fonts.load('italic 30px Newsreader')]).catch(() => { });
    this.cw = 5; this.ch = 8.6;
    // atlas de glifos: 3 tons normais + 3 tons acesos + argila
    this.TINTS = ['#5F5A51', '#ADA493', '#EFE8DC', '#8C5A47', '#E39B7E', '#FFE7DA', '#D97757'];
    const fs = 9.4; this.fs = fs;
    const A = document.createElement('canvas'); const gw = 8, gh = 12; A.width = gw * this.RAMP.length; A.height = gh * this.TINTS.length;
    const g = A.getContext('2d'); g.font = `500 ${fs}px "JetBrains Mono"`; g.textBaseline = 'top';
    this.TINTS.forEach((t, r) => { g.fillStyle = t; for (let i = 0; i < this.RAMP.length; i++) g.fillText(this.RAMP[i], i * gw + 1, r * gh + 1); });
    this.atlas = A; this.gw = gw; this.gh = gh;
    const B = document.createElement('canvas'); B.width = 12 * this.RAMP.length; B.height = 18 * this.TINTS.length; const gb = B.getContext('2d'); gb.font = '600 13.5px "JetBrains Mono"'; gb.textBaseline = 'top';
    this.TINTS.forEach((t, r) => { gb.fillStyle = t; for (let i = 0; i < this.RAMP.length; i++) gb.fillText(this.RAMP[i], i * 12 + 1, r * 18 + 1); });
    this.atlasT = B;
    // retratos -> grade de níveis 0..69 (ou -1)
    this.P = this.GODS.map(gd => { const G = ASCII_GODS[gd.k]; return { c: G.c, r: G.r, cells: G.rows.map(row => [...row].map(ch => ch === ' ' ? -1 : Math.round(this.LV.indexOf(ch) / 35 * (this.RAMP.length - 2)) + 1)) }; });
    const H = ASCII_GODS.hermes; this.HER = { c: H.c, r: H.r, cells: H.rows.map(row => [...row].map(ch => ch === ' ' ? -1 : Math.round(this.LV.indexOf(ch) / 35 * (this.RAMP.length - 2)) + 1)) };
    // caches dos retratos (normal e aceso)
    const pw = this.P[0].c * this.cw, ph = this.P[0].r * this.ch; this.pw = pw; this.ph = ph;
    this.cache = this.P.map(p => [0, 1].map(lit => { const c = document.createElement('canvas'); c.width = Math.ceil(pw); c.height = Math.ceil(ph); const x = c.getContext('2d'); this.drawGrid(x, p, 0, 0, lit); return c; }));
    // título em ASCII
    this.buildTitle();
    // estado da cadeia
    this.outs = { 0: [1, 2, 3], 1: [2, 3], 2: [0], 3: [0, 2] };
    this.cur = 0; this.from = 0; this.fly = 1; this.visits = [0, 0, 0, 0]; this.total = 0; this.ripple = []; this.fast = false; this.paused = false; this.wait = 0;
    this.mouse = null;
    this.cv.addEventListener('pointermove', e => { this.mouse = stagePt(e, sl); });
    this.cv.addEventListener('pointerleave', () => { this.mouse = null; });
    this.cv.addEventListener('click', e => { const [x, y] = stagePt(e, sl); const i = this.hit(x, y); if (i >= 0 && i !== this.cur && this.fly >= 1) this.launch(i, false); });
    $('#olyPause', sl).onclick = () => { this.paused = !this.paused; $('#olyPause', sl).textContent = this.paused ? 'Continuar' : 'Pausar'; };
    $('#olyFast', sl).onclick = () => { this.fast = !this.fast; $('#olyFast', sl).textContent = this.fast ? 'Desacelerar' : 'Acelerar'; };
    this.ready = true; if (this.wantEnter) this.enter(sl);
  },
  lvTint(v, lit) { const b = v < 22 ? 0 : v < 44 ? 1 : 2; return lit ? 3 + b : b; },
  glyph(x, i, tint, px, py) { x.drawImage(this.atlas, i * this.gw, tint * this.gh, this.gw, this.gh, px, py, this.gw, this.gh); },
  drawGrid(x, p, ox, oy, lit) { for (let r = 0; r < p.r; r++) for (let c = 0; c < p.c; c++) { const v = p.cells[r][c]; if (v < 0) continue; this.glyph(x, v, this.lvTint(v, lit), ox + c * this.cw - 1, oy + r * this.ch - 1); } },
  buildTitle() {
    const T = document.createElement('canvas'), W = 1200, Hh = 205; T.width = W; T.height = Hh; const g = T.getContext('2d');
    g.fillStyle = '#fff'; g.font = '600 184px Newsreader'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('Obrigado.', W / 2, 160);
    const d = g.getImageData(0, 0, W, Hh).data; const cw = 8, ch = 13.5, cols = Math.floor(W / cw), rows = Math.floor(Hh / ch);
    const wDot = g.measureText('Obrigado').width; const xDot = W / 2 + g.measureText('Obrigado.').width / 2 - (g.measureText('Obrigado.').width - wDot);
    this.title = { cols, rows, cw, ch, cells: [] };
    const r = mulberry(9);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let s = 0, n = 0; for (let yy = 0; yy < ch; yy += 2) for (let xx = 0; xx < cw; xx += 2) { s += d[((Math.floor(y * ch + yy)) * W + Math.floor(x * cw + xx)) * 4 + 3]; n++; }
      const cov = s / n / 255; if (cov < .08) continue;
      const lv = Math.round(clamp(.55 + cov * .45) * (this.RAMP.length - 2)) + 1;
      this.title.cells.push({ x, y, lv, dot: x * cw > xDot - 4, t: .2 + r() * 1.8 });
    }
    this.title.ox = 800 - W / 2; this.title.oy = 28;
  },
  hit(x, y) { for (let i = 0; i < 4; i++) { const [px, py] = this.ppos(i); if (x > px && x < px + this.pw && y > py && y < py + this.ph + 120) return i; } return -1; },
  ppos(i) { const gap = 72, tot = 4 * this.pw + 3 * gap; return [800 - tot / 2 + i * (this.pw + gap), 318]; },
  pcenter(i) { const [x, y] = this.ppos(i); return [x + this.pw / 2, y + this.ph * .42]; },
  launch(to, counted = true) {
    this.from = this.cur; this.cur = to; this.fly = 0; this.counted = counted;
  },
  land() {
    const i = this.cur; if (this.counted) { this.visits[i]++; this.total++; }
    SND.note(this.GODS[i].note, .42, (this.pcenter(i)[0] - 800) / 800, 1.2);
    this.ripple.push({ i, t: 0 });
  },
  enter(sl) {
    if (!this.ready) { this.wantEnter = true; return; }
    const { c, w, h } = canvasFit(this.cv, sl); this.t0 = performance.now() / 1000;
    this.stop = loop((dt, now) => {
      const T = now - this.t0;
      // dinâmica da cadeia
      if (!this.paused) {
        if (this.fast) { for (let k = 0; k < 40; k++) { const o = this.outs[this.cur]; this.cur = o[Math.floor(Math.random() * o.length)]; this.visits[this.cur]++; this.total++; } this.fly = 1; if (Math.random() < .25) SND.note(this.GODS[this.cur].note, .16, 0, .4); }
        else if (this.fly < 1) { this.fly = Math.min(1, this.fly + dt / .62); if (this.fly >= 1) { this.land(); this.wait = 0; } }
        else { this.wait += dt; if (this.wait > .55 && T > 2.2) { const o = this.outs[this.cur]; this.launch(o[Math.floor(Math.random() * o.length)]); } }
      }
      c.fillStyle = this.BG; c.fillRect(0, 0, w, h);
      this.drawTitle(c, T);
      // retratos
      for (let i = 0; i < 4; i++) {
        const [x, y] = this.ppos(i), on = i === this.cur && this.fly >= 1 ? 1 : 0;
        const a = ss(.3 + i * .25, 1.3 + i * .25, T);
        c.globalAlpha = a * (on ? .25 : .82); c.drawImage(this.cache[i][0], x, y);
        c.globalAlpha = a * (on ? 1 : 0); if (on) c.drawImage(this.cache[i][1], x, y);
        c.globalAlpha = 1;
        this.drawLabel(c, i, x, y + this.ph + 18, a);
      }
      // ondulação ao pousar
      this.ripple = this.ripple.filter(rp => (rp.t += dt) < .8);
      for (const rp of this.ripple) this.drawRipple(c, rp);
      // mouse: letras se espalham
      if (this.mouse) this.drawMouse(c);
      // Hermes em voo
      if (this.fly < 1 && !this.fast) this.drawHermes(c);
      $('#olyN', this.sl).textContent = this.total ? `${this.total.toLocaleString('pt-BR')} recados entregues` : 'clique num deus para mandar Hermes até ele';
    });
  },
  drawTitle(c, T) {
    const tt = this.title, r = Math.random;
    for (const cell of tt.cells) {
      const px = tt.ox + cell.x * tt.cw, py = tt.oy + cell.y * tt.ch;
      const gT = (i, tint) => c.drawImage(this.atlasT, i * 12, tint * 18, 12, 18, px, py, 12, 18);
      if (T < cell.t) { if (T > cell.t - .9 && r() < .6) gT(1 + Math.floor(r() * (this.RAMP.length - 2)), 0); continue; }
      gT(cell.lv, cell.dot ? 6 : 2);
    }
    const a = ss(2.0, 2.8, T);
    c.globalAlpha = a; c.textAlign = 'center'; c.fillStyle = '#E2D9CA'; c.font = 'italic 400 30px Newsreader'; c.fillText('O mensageiro chegou ao equilíbrio.', 800, 262);
    c.fillStyle = '#8E877A'; c.font = '600 15px "Plus Jakarta Sans"'; c.fillText('João Paulo · Lucas Vinícius · Ricardo Daniel · Gabriel de Menezes', 800, 292); c.globalAlpha = 1;
  },
  drawLabel(c, i, x, y, a) {
    const g = this.GODS[i], cx = x + this.pw / 2, share = this.total ? this.visits[i] / this.total : 0, on = i === this.cur;
    c.globalAlpha = a; c.textAlign = 'center';
    c.fillStyle = on ? '#F2B9A2' : '#EFE8DC'; c.font = '400 32px Newsreader'; c.fillText(g.n, cx, y + 26);
    c.fillStyle = '#8E877A'; c.font = '600 13px "Plus Jakarta Sans"'; c.fillText(`${g.p} · envia para ${this.outs[i].map(j => this.GODS[j].n).join(', ')}`, cx, y + 50);
    // barra em ASCII
    const n = 20, f = share / .45 * n, bx = cx - 110;
    c.font = '500 13px "JetBrains Mono"'; c.textAlign = 'left';
    let s1 = '', s2 = ''; for (let k = 0; k < n; k++) { if (k < Math.floor(f)) s1 += '█'; else s2 += '·'; }
    c.fillStyle = on ? '#D97757' : '#ADA493'; c.fillText(s1, bx, y + 78); const w1 = c.measureText(s1).width;
    c.fillStyle = '#4A463F'; c.fillText(s2, bx + w1, y + 78);
    const tx = bx + this.R[i] / .45 * n * c.measureText('█').width; c.fillStyle = '#D97757'; c.fillRect(tx, y + 64, 2, 18);
    c.textAlign = 'right'; c.fillStyle = '#EFE8DC'; c.font = '400 22px Newsreader'; c.fillText(this.total ? pct(share) : '—', x + this.pw + 34, y + 80);
    c.fillStyle = '#6E685E'; c.font = '600 12px "Plus Jakarta Sans"'; c.fillText('teoria ' + pct(this.R[i]), x + this.pw + 34, y + 100);
    c.globalAlpha = 1;
  },
  drawRipple(c, rp) {
    const p = this.P[rp.i], [ox, oy] = this.ppos(rp.i), [cx, cy] = this.pcenter(rp.i);
    const R = eout(rp.t / .8) * 420, wv = 34;
    c.fillStyle = this.BG;
    for (let r = 0; r < p.r; r++) for (let q = 0; q < p.c; q++) {
      const v = p.cells[r][q]; if (v < 0) continue; const px = ox + q * this.cw, py = oy + r * this.ch; const d = Math.hypot(px - cx, (py - cy) * 1.1);
      if (Math.abs(d - R) > wv) continue;
      c.fillRect(px - 1, py - 1, this.cw, this.ch);
      this.glyph(c, 1 + Math.floor(Math.random() * (this.RAMP.length - 2)), 6, px - 1, py - 1);
    }
  },
  drawMouse(c) {
    const [mx, my] = this.mouse, R = 86;
    for (let i = 0; i < 4; i++) {
      const p = this.P[i], [ox, oy] = this.ppos(i);
      if (mx < ox - R || mx > ox + this.pw + R || my < oy - R || my > oy + this.ph + R) continue;
      c.save(); c.beginPath(); c.arc(mx, my, R, 0, 7); c.fillStyle = this.BG; c.fill(); c.clip();
      const lit = i === this.cur && this.fly >= 1;
      for (let r = Math.max(0, Math.floor((my - R - oy) / this.ch) - 2); r < Math.min(p.r, Math.ceil((my + R - oy) / this.ch) + 2); r++)
        for (let q = Math.max(0, Math.floor((mx - R - ox) / this.cw) - 2); q < Math.min(p.c, Math.ceil((mx + R - ox) / this.cw) + 2); q++) {
          const v = p.cells[r][q]; if (v < 0) continue; const px = ox + q * this.cw, py = oy + r * this.ch, dx = px - mx, dy = py - my, d = Math.hypot(dx, dy); if (d > R) continue;
          const k = 1 - d / R, push = 18 * k * k;
          const ch = Math.random() < k * .7 ? 1 + Math.floor(Math.random() * (this.RAMP.length - 2)) : v;
          this.glyph(c, ch, k > .5 ? 6 : this.lvTint(v, lit), px + dx / (d || 1) * push - 1, py + dy / (d || 1) * push - 1);
        }
      c.restore();
    }
  },
  drawHermes(c) {
    const a = this.pcenter(this.from), b = this.pcenter(this.cur), k = eio(this.fly);
    const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 80;
    const H = this.HER, cw = 3.7, chh = 6.2, dir = b[0] >= a[0] ? 1 : -1, ox = x - H.c * cw / 2, oy = y - H.r * chh / 2;
    // rastro
    for (let s = 1; s <= 14; s++) { const kk = eio(Math.max(0, this.fly - s * .018)); const tx = lerp(a[0], b[0], kk), ty = lerp(a[1], b[1], kk) - Math.sin(kk * Math.PI) * 80; c.globalAlpha = (1 - s / 14) * .8; this.glyph(c, s % 3 ? 7 : 13, 6, tx, ty + 30); }
    c.globalAlpha = 1;
    for (let r = 0; r < H.r; r++) for (let q = 0; q < H.c; q++) {
      const v = H.cells[r][dir > 0 ? q : H.c - 1 - q]; if (v < 0) continue;
      const px = ox + q * cw, py = oy + r * chh;
      c.fillStyle = this.BG; c.fillRect(px - 1, py - 1, cw + 1, chh + 1);
      this.glyph(c, v, v > 44 ? 5 : 4, px - 1, py - 2);
    }
  },
  leave() { this.wantEnter = false; this.stop && this.stop(); },
};
