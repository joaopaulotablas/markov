// ============================================================ utilidades
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const eout = k => 1 - Math.pow(1 - k, 3);
const dec = (x, d = 3) => x.toFixed(d).replace('.', ',');
const decT = (x, d = 3) => dec(x, d).replace(',', '{,}');
const pct = (x, d = 1) => (x * 100).toFixed(d).replace('.', ',') + '%';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RND = mulberry(20261126);
function sample(w, r = Math.random) { let s = 0; for (const v of w) s += v; let u = r() * s; for (let i = 0; i < w.length; i++) { u -= w[i]; if (u <= 0) return i; } return w.length - 1; }
const SVGNS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, parent) { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function tex(s, display = false) { try { return katex.renderToString(s, { displayMode: display, throwOnError: false }); } catch (e) { return esc(s); } }
function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
const COL = { ink: '#1F1E1B', ink2: '#46433C', muted: '#777166', line: '#D8D0C0', line2: '#C6BCA9', clay: '#D97757', clayD: '#C4603E', clayS: '#F3DDD2', olive: '#788C5D', sky: '#6A9BCC', sun: '#D49A3A', paper: '#F0EBE1', card: '#FAF8F3', oat: '#E7E0D2', cream: '#F3EDE3' };
function rangeFill(inp) { const p = (inp.value - inp.min) / (inp.max - inp.min) * 100; inp.style.setProperty('--p', p + '%'); }
function canvasFit(cv, host) { const w = host.offsetWidth, h = host.offsetHeight; const k = Math.min(2, Math.max(1, (window.devicePixelRatio || 1) * STAGE.scale)); if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); return { c, w, h }; }
function svgFit(svg, host) { const w = host.offsetWidth, h = host.offsetHeight; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); return { w, h }; }
function loop(fn) { let id, last = performance.now(), alive = true; const f = now => { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt, now / 1000); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { alive = false; cancelAnimationFrame(id); }; }
function stagePt(e, host) { const r = host.getBoundingClientRect(); return [(e.clientX - r.left) / STAGE.scale, (e.clientY - r.top) / STAGE.scale]; }

// ============================================================ matemática
const LA = {
  mv(P, x) { return P.map(row => row.reduce((s, v, j) => s + v * x[j], 0)); },
  mm(A, B) { return A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))); },
  pow(P, k) { let R = P.map((r, i) => r.map((_, j) => +(i === j))); for (let i = 0; i < k; i++) R = LA.mm(R, P); return R; },
  // resolve (I-P)π = 0 com soma 1, por Gauss com pivoteamento
  stationary(P) {
    const n = P.length; const A = P.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) - v)); const b = Array(n).fill(0);
    A[n - 1] = Array(n).fill(1); b[n - 1] = 1;
    return LA.solve(A, b);
  },
  solve(A0, b0) {
    const n = A0.length; const A = A0.map(r => r.slice()), b = b0.slice();
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-12) return null;
      [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
      for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
    return x;
  },
  // H por colunas a partir de listas de saída; becos viram 1/n (matriz S) se fixDangling
  hyper(n, outs, fixDangling = true) {
    const H = Array.from({ length: n }, () => Array(n).fill(0));
    for (let j = 0; j < n; j++) { const o = outs[j] || []; if (o.length) for (const i of o) H[i][j] += 1 / o.length; else if (fixDangling) for (let i = 0; i < n; i++) H[i][j] = 1 / n; }
    return H;
  },
  google(n, outs, a = .85) { const S = LA.hyper(n, outs, true); return S.map(r => r.map(v => a * v + (1 - a) / n)); },
  powerIt(G, it = 200) { const n = G.length; let x = Array(n).fill(1 / n); for (let k = 0; k < it; k++) x = LA.mv(G, x); const s = x.reduce((a, b) => a + b, 0); return x.map(v => v / s); },
};

// ============================================================ som (WebAudio + piano Salamander)
const SND = {
  ctx: null, on: true, buf: {}, ready: false, master: null, rev: null,
  NAMES: ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'],
  midiOf(n) { if (typeof n === 'number') return n; const m = /^([A-G])(s|#|b)?(\d)$/.exec(n); const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === 's' || m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 12 * (+m[3] + 1) + base; },
  async init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.8;
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      // reverb curto sintético
      const len = this.ctx.sampleRate * 2.2, ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      this.rev = this.ctx.createConvolver(); this.rev.buffer = ir; const rg = this.ctx.createGain(); rg.gain.value = 0.28; this.rev.connect(rg); rg.connect(this.master);
      const bytes = n => { const b = atob(window.PIANO_NOTAS[n]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
      await Promise.all(this.NAMES.map(async n => {
        try { const ab = window.PIANO_NOTAS && window.PIANO_NOTAS[n] ? bytes(n) : await (await fetch(`audio/${n}.mp3`)).arrayBuffer(); this.buf[this.midiOf(n)] = await this.ctx.decodeAudioData(ab); } catch (e) { }
      }));
      this.ready = Object.keys(this.buf).length > 0;
    } catch (e) { this.ctx = null; }
  },
  note(n, vel = .5, pan = 0, dur = 1.6) {
    if (!this.on || !this.ctx || !this.ready) return;
    const m = this.midiOf(n); const keys = Object.keys(this.buf).map(Number); let k = keys[0];
    for (const q of keys) if (Math.abs(q - m) < Math.abs(k - m)) k = q;
    const t = this.ctx.currentTime, s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.playbackRate.value = Math.pow(2, (m - k) / 12);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vel * vel, t); g.gain.setTargetAtTime(0, t + dur, 0.35);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    s.connect(g); if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.master); p.connect(this.rev); } else { g.connect(this.master); g.connect(this.rev); }
    s.start(t); s.stop(t + dur + 2.5);
  },
  tick(vel = .25, f = 2400) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime, n = Math.floor(this.ctx.sampleRate * .03), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 7));
    const s = this.ctx.createBufferSource(); s.buffer = b; const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2;
    const g = this.ctx.createGain(); g.gain.value = vel; s.connect(bp); bp.connect(g); g.connect(this.master); s.start(t);
  },
  whoosh(vel = .18, up = true) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime, dur = .7, n = Math.floor(this.ctx.sampleRate * dur), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2;
    const s = this.ctx.createBufferSource(); s.buffer = b; const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9;
    bp.frequency.setValueAtTime(up ? 300 : 2500, t); bp.frequency.exponentialRampToValueAtTime(up ? 2500 : 300, t + dur);
    const g = this.ctx.createGain(); g.gain.value = vel; s.connect(bp); bp.connect(g); g.connect(this.master); g.connect(this.rev); s.start(t);
  },
  chord(ns, vel = .35, spread = .03) { ns.forEach((n, i) => setTimeout(() => this.note(n, vel, (i / (ns.length - 1 || 1) - .5) * .6, 2.2), i * spread * 1000)); },
};
// ---- sites usados como páginas (logos em img/sites; reais: Simple Icons e SVG Logos, CC0; fictícios: desenhos próprios)
const SITE = {
  wiki: { n: 'Wikipédia', f: 'wikipedia', u: 'pt.wikipedia.org' }, reddit: { n: 'Reddit', f: 'reddit', u: 'reddit.com' },
  yt: { n: 'YouTube', f: 'youtube', u: 'youtube.com' }, gh: { n: 'GitHub', f: 'github', u: 'github.com' },
  pdf: { n: 'manual.pdf', f: 'pdf' }, bolo: { n: 'Clube do Bolo', f: 'bolo' }, vo: { n: 'Receitas da Vó', f: 'vo' },
  pombo: { n: 'O Pombo-Correio', f: 'pombo', u: 'opombocorreio.blog' }, loja: { n: 'compre-agora.biz', f: 'loja' },
};
const WEB4 = [SITE.wiki, SITE.reddit, SITE.yt, SITE.gh];
const siteSrc = s => `img/sites/${s.f}.svg`;
const siteTag = s => `<span class="site"><img src="${siteSrc(s)}" alt="">${s.n}</span>`;
const _siteImg = {};
function siteImg(s) { if (!_siteImg[s.f]) { const i = new Image(); i.src = siteSrc(s); _siteImg[s.f] = i; } return _siteImg[s.f]; }
// desenha o logo do site dentro de um quadrado de lado L centrado em (x, y), mantendo a proporção
function drawSite(c, s, x, y, L) { const im = siteImg(s); if (!im.complete || !im.naturalWidth) return; const k = Math.min(L / im.naturalWidth, L / im.naturalHeight); c.drawImage(im, x - im.naturalWidth * k / 2, y - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); }
const PENTA = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'];

// ============================================================ motor do deck
const STAGE = { scale: 1, el: null };
const DEMOS = {};
const deck = { slides: [], cur: -1, steps: [], stepIdx: [], t0: null, inited: new Set() };
const ACTS = ['Abertura', 'Ato 1', 'Ato 2', 'Ato 3', 'Ato 4', 'Ato 5', 'Ato 6', 'Encerramento'];

function fitStage() {
  const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  STAGE.scale = s; STAGE.el.style.transform = `translate(-50%,-50%) scale(${s})`;
}
function stepsOf(sl) { return [...new Set($$('[data-step]', sl).map(e => +e.dataset.step))].sort((a, b) => a - b); }
function applySteps(i) {
  const sl = deck.slides[i], st = deck.steps[i], k = deck.stepIdx[i];
  $$('[data-step]', sl).forEach(e => { const v = +e.dataset.step; const shown = st.indexOf(v) < k; e.classList.toggle('pending', !shown); e.classList.toggle('past', shown && st.indexOf(v) < k - 1); });
}
function go(i, opts = {}) {
  i = clamp(i, 0, deck.slides.length - 1); if (i === deck.cur && !opts.force) return;
  const prev = deck.cur, back = i < prev;
  if (prev >= 0) { const ps = deck.slides[prev]; ps.classList.remove('active'); const d = DEMOS[ps.dataset.demo]; if (d && d.leave) try { d.leave(ps); } catch (e) { console.error(e); } }
  deck.cur = i; const sl = deck.slides[i];
  deck.stepIdx[i] = back ? deck.steps[i].length : 0; applySteps(i);
  sl.classList.add('active');
  const d = DEMOS[sl.dataset.demo];
  if (d) { try { if (!deck.inited.has(sl.id)) { deck.inited.add(sl.id); d.init && d.init(sl); } d.enter && d.enter(sl); } catch (e) { console.error(e); } }
  STAGE.el.classList.toggle('on-dark', sl.classList.contains('dark'));
  STAGE.el.classList.toggle('on-intro', sl.id === 'abertura');
  const act = +sl.dataset.act;
  $$('#chrome .acts i b').forEach((b, k) => { const inAct = deck.slides.filter(s => +s.dataset.act === k); const pos = inAct.indexOf(sl); b.style.transform = `scaleX(${k < act ? 1 : k > act ? 0 : (pos + 1) / inAct.length})`; });
  $('#chrome .pg').textContent = `${i + 1} / ${deck.slides.length}`;
  $('#chrome .an').textContent = ACTS[act];
  try { history.replaceState(null, '', '#' + sl.id); } catch (e) { }
  renderNotes(); renderOverview();
  if (prev >= 0 && !opts.silent) { if (sl.classList.contains('act-open')) SND.whoosh(.16); else SND.tick(.08, 1800); }
  if (deck.t0 === null && i > 0) deck.t0 = performance.now();
}
function next() { const i = deck.cur, st = deck.steps[i]; if (deck.stepIdx[i] < st.length) { deck.stepIdx[i]++; applySteps(i); SND.tick(.1, 2000); const d = DEMOS[deck.slides[i].dataset.demo]; d && d.step && d.step(deck.slides[i], deck.stepIdx[i]); return; } go(i + 1); }
function prev() { const i = deck.cur; if (deck.stepIdx[i] > 0) { deck.stepIdx[i]--; applySteps(i); return; } go(i - 1); }
function goId(id) { const k = deck.slides.findIndex(s => s.id === id); if (k >= 0) go(k); }

function renderNotes() {
  const box = $('#notes'); if (!box.classList.contains('open')) return;
  const sl = deck.slides[deck.cur], a = $('aside.notes', sl);
  $('#notesBody').innerHTML = a ? a.innerHTML : '<p>Sem notas.</p>';
  $('#notesTitle').textContent = `${deck.cur + 1}. ${sl.dataset.title}`;
}
function renderOverview() {
  const box = $('#overview'); if (!box.classList.contains('open')) return;
  let h = '', act = -1;
  deck.slides.forEach((s, i) => { const a = +s.dataset.act; if (a !== act) { act = a; h += `<h4>${ACTS[a]}</h4>`; } h += `<button data-i="${i}" class="${i === deck.cur ? 'cur' : ''}"><span>${i + 1}</span>${esc(s.dataset.title)}</button>`; });
  $('#ovList').innerHTML = h;
}
function toggle(id) { const o = $('#' + id); o.classList.toggle('open'); if (id === 'notes') renderNotes(); if (id === 'overview') renderOverview(); }
function setSound(on) { SND.on = on; $('#bSound').innerHTML = on ? ICON.snd : ICON.mute; $('#bSound').setAttribute('aria-label', on ? 'Som ligado (M)' : 'Som desligado (M)'); const v = $('#film'); if (v) v.muted = !on; }
const ICON = {
  snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9c1.5 1.5 1.5 4.5 0 6M18.5 6.5c3 3 3 8 0 11"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
};
let numBuf = '';
function initDeck() {
  STAGE.el = $('#stage');
  deck.slides = $$('.slide');
  deck.steps = deck.slides.map(stepsOf); deck.stepIdx = deck.slides.map(() => 0);
  $('#chrome .acts').innerHTML = ACTS.map(() => '<i><b></b></i>').join('');
  fitStage(); window.addEventListener('resize', fitStage);
  if (window.katex && window.renderMathInElement) renderMathInElement(document.body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], ignoredClasses: ['no-tex'], throwOnError: false });
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea') && !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    if (e.target.matches('input[type=range]') && ['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const k = e.key;
    if (/^\d$/.test(k)) { numBuf += k; return; }
    if (k === 'Enter' && numBuf) { go(+numBuf - 1); numBuf = ''; return; }
    numBuf = '';
    if (['ArrowRight', 'PageDown', ' '].includes(k)) { e.preventDefault(); SND.init(); next(); }
    else if (['ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0); else if (k === 'End') go(deck.slides.length - 1);
    else if (k === 'n' || k === 'N') toggle('notes');
    else if (k === 'o' || k === 'O') toggle('overview');
    else if (k === 'h' || k === 'H' || k === '?') toggle('help');
    else if (k === 'm' || k === 'M') setSound(!SND.on);
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === 'Escape') $$('.overlay.open').forEach(o => o.classList.remove('open'));
  });
  $('#bSound').onclick = () => { SND.init(); setSound(!SND.on); };
  $('#bNotes').onclick = () => toggle('notes'); $('#bOver').onclick = () => toggle('overview'); $('#bFull').onclick = fullscreen; $('#bHelp').onclick = () => toggle('help');
  $('#ovList').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { go(+b.dataset.i); $('#overview').classList.remove('open'); } });
  $$('input[type=range]').forEach(r => { rangeFill(r); r.addEventListener('input', () => rangeFill(r)); });
  document.addEventListener('pointerdown', () => SND.init(), { once: true });
  let sx = null; STAGE.el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  STAGE.el.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && !e.target.closest('input,.fig,button')) dx < 0 ? next() : prev(); sx = null; });
  setInterval(() => { if (!$('#notes').classList.contains('open')) return; const s = deck.t0 ? (performance.now() - deck.t0) / 1000 : 0; $('#notesTimer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }, 500);
  setSound(true);
  const h = location.hash.slice(1); const k = deck.slides.findIndex(s => s.id === h);
  go(k >= 0 ? k : 0, { silent: true });
  window.addEventListener('hashchange', () => { const k = deck.slides.findIndex(s => s.id === location.hash.slice(1)); if (k >= 0 && k !== deck.cur) go(k); });
}
function fullscreen() { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); else document.exitFullscreen(); } catch (e) { } }

// demo genérico de passos (apenas revela)
DEMOS.steps = {};
