// UI kit of Founder AI OS. Vanilla ES module, no dependencies.

const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
export const reducedMotion = () => mq.matches || document.documentElement.dataset.motion === 'off';

export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k === 'html') n.innerHTML = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}

export const THEME_KEY = 'osk-theme';
export const THEMES = ['dark', 'light', 'system'];
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark'||t==='system')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;
export function getTheme() { const t = document.documentElement.getAttribute('data-theme'); return THEMES.includes(t) ? t : 'dark'; }
export function resolvedTheme() { const t = getTheme(); return t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t; }
export function setTheme(t, { persist = true } = {}) {
  if (!THEMES.includes(t)) t = 'dark';
  document.documentElement.setAttribute('data-theme', t);
  if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch { /* geen opslag: alleen deze sessie */ } }
  dispatchEvent(new CustomEvent('osk-theme', { detail: { theme: t, resolved: resolvedTheme() } }));
  return t;
}
const THEME_ICONS = {
  sun: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="3.6"/><path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M4.5 15.5l1.1-1.1M14.4 5.6l1.1-1.1"/></svg>',
  moon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 12.1A6.8 6.8 0 0 1 7.9 3.5a6.8 6.8 0 1 0 8.6 8.6Z"/></svg>',
};
export function themeToggle(node, { labels = {}, showText = false } = {}) {
  const L = { toLight: 'Switch to light theme', toDark: 'Switch to dark theme', light: 'Light', dark: 'Dark', ...labels };
  const btn = node || el('button');
  btn.classList.add('osk-theme'); if (btn.tagName === 'BUTTON') btn.type = 'button';
  const paint = () => {
    const light = resolvedTheme() === 'light';
    btn.setAttribute('aria-pressed', String(light));
    btn.setAttribute('aria-label', light ? L.toDark : L.toLight); btn.title = light ? L.toDark : L.toLight;
    btn.innerHTML = (light ? THEME_ICONS.sun : THEME_ICONS.moon) + `<span class="osk-theme__txt">${showText ? (light ? L.light : L.dark) : ''}</span>`;
  };
  const onClick = () => setTheme(resolvedTheme() === 'light' ? 'dark' : 'light');
  btn.addEventListener('click', onClick);
  addEventListener('osk-theme', paint);
  paint();
  return { node: btn, set: (t) => setTheme(t), destroy() { btn.removeEventListener('click', onClick); removeEventListener('osk-theme', paint); } };
}
export const cssToken = (name, fallback = '') => (getComputedStyle(document.documentElement).getPropertyValue(`--osk-${name}`).trim() || fallback);

export function appShell({ name, by = 'by byrobxAI', nav = [], start } = {}) {
  const links = nav.map((n) => el('a', { href: `#${n.id}`, 'data-nav': n.id, html: `${n.icon || ''}<span>${n.label}</span><span class="osk-nav__n"></span>` }));
  const foot = el('div', { class: 'osk-side__foot' });
  const main = el('main', { class: 'osk-main', id: 'main' });
  const shell = el('div', { class: 'osk-shell' },
    el('aside', { class: 'osk-side' }, el('div', { class: 'osk-brand' }, el('b', {}, name), el('span', {}, by)), el('nav', { class: 'osk-nav', 'aria-label': name }, links), foot),
    main);
  const go = (id) => {
    const ids = nav.map((n) => n.id); if (!ids.includes(id)) id = start || ids[0];
    for (const s of main.querySelectorAll('[data-screen]')) s.hidden = s.dataset.screen !== id;
    for (const a of links) { if (a.dataset.nav === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    shell.dispatchEvent(new CustomEvent('screen', { detail: id }));
  };
  addEventListener('hashchange', () => go(location.hash.slice(1)));
  const setCount = (id, n) => { const a = links.find((l) => l.dataset.nav === id); if (a) a.querySelector('.osk-nav__n').textContent = n ? String(n) : ''; };
  return { shell, main, foot, go, setCount };
}

export function panel({ title = '', tools = null, body = null, className = '' } = {}) {
  const b = el('div', { class: 'osk-panel__body' }, body);
  const p = el('section', { class: `osk-panel ${className}`.trim() },
    title || tools ? el('header', { class: 'osk-panel__head' }, el('span', { class: 'osk-panel__title' }, title), tools ? el('span', { class: 'osk-panel__tools' }, tools) : null) : null,
    b);
  p.body = b;
  lightFollow(p);
  return p;
}

export function lightFollow(node) {
  if (reducedMotion()) return;
  node.addEventListener('pointermove', (e) => {
    const r = node.getBoundingClientRect();
    node.style.setProperty('--mx', `${e.clientX - r.left}px`);
    node.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

export function card({ thumb, kind = 'image', title = '', meta = '', badge = null } = {}) {
  const t = el('span', { class: 'osk-card__thumb', 'data-kind': kind });
  if (thumb) t.style.backgroundImage = `url("${thumb}")`;
  return el('div', { class: 'osk-card' }, t,
    el('span', { class: 'osk-card__txt' }, el('span', { class: 'osk-card__title' }, title), meta ? el('span', { class: 'osk-card__meta' }, meta) : null),
    badge ? el('span', { class: 'osk-card__badge' }, badge) : null);
}

export class Counter {
  constructor(node, { label = '', value = 0, unit = '', decimals = 0, pen = false, duration = 700 } = {}) {
    this.node = node; this.v = value; this.shown = value; this.decimals = decimals; this.duration = duration;
    node.classList.add('osk-counter'); if (pen) node.classList.add('osk-counter--pen');
    this.valEl = el('span', { class: 'osk-counter__value' });
    this.unitEl = unit ? el('span', { class: 'osk-counter__unit' }, unit) : null;
    node.replaceChildren(el('span', { class: 'osk-counter__label' }, label), this.valEl);
    this.render(value);
  }
  fmt(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: this.decimals, maximumFractionDigits: this.decimals }); }
  render(n) { this.valEl.textContent = this.fmt(n); if (this.unitEl) this.valEl.append(this.unitEl); }
  set(target) {
    this.v = target;
    if (reducedMotion() || this.duration <= 0) { this.shown = target; this.render(target); return; }
    const from = this.shown, t0 = performance.now(), d = this.duration;
    cancelAnimationFrame(this.raf);
    const step = (t) => {
      const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
      this.shown = from + (target - from) * e; this.render(this.shown);
      if (p < 1) this.raf = requestAnimationFrame(step); else { this.shown = target; this.render(target); }
    };
    this.raf = requestAnimationFrame(step);
  }
  add(n = 1) { this.set(this.v + n); }
}

let flyLayer = null;
function layer() { if (!flyLayer) { flyLayer = el('div', { class: 'osk-fly-layer', 'aria-hidden': 'true' }); document.body.append(flyLayer); } return flyLayer; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TILE = 64;

function tileFrom(src, kind) {
  const c = document.createElement('canvas'); c.width = c.height = TILE;
  const g = c.getContext('2d'), w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  const r = Math.max(TILE / w, TILE / h);
  g.beginPath(); g.roundRect(0, 0, TILE, TILE, 9); g.clip();
  g.fillStyle = cssToken('grond-4', '#33312E'); g.fillRect(0, 0, TILE, TILE);
  g.drawImage(src, (TILE - w * r) / 2, (TILE - h * r) / 2, w * r, h * r);
  g.strokeStyle = `rgba(${cssToken('tekst-rgb', '242, 237, 228')},.18)`; g.lineWidth = 2; g.stroke();
  if (kind === 'video') { g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.moveTo(TILE - 18, TILE - 20); g.lineTo(TILE - 8, TILE - 14); g.lineTo(TILE - 18, TILE - 8); g.closePath(); g.fill(); }
  return c;
}
const tileCache = new Map();
function loadTile(thumb, kind) {
  const key = `${kind}|${thumb}`;
  if (!tileCache.has(key)) tileCache.set(key, new Promise((res) => { const img = new Image(); img.onload = () => res(tileFrom(img, kind)); img.onerror = () => res(null); img.src = thumb; }));
  return tileCache.get(key);
}

export class Orb {
  constructor(container, { size = 0, speed = 0.12, radius = 0.46 } = {}) {
    this.c = container; this.fixedSize = size; this.speed = speed; this.radiusF = radius;
    container.classList.add('osk-orb');
    container.append(el('span', { class: 'osk-orb__glow' }));
    this.cv = el('canvas', { class: 'osk-orb__canvas', 'aria-hidden': 'true' }); container.append(this.cv);
    this.g = this.cv.getContext('2d');
    this.items = []; this.angle = 0; this.tilt = -0.35; this.running = false; this.paused = false;
    this.fps = 0; this._frames = 0; this._fpsT = performance.now();
    this._tick = this._tick.bind(this);
    new ResizeObserver(() => this._layout()).observe(container);
  }
  get count() { return this.items.length; }
  add({ id, thumb, kind = 'image' }) {
    const it = { id, thumb, kind, born: performance.now(), tile: null, lit: false, dup: false, c: null };
    if (thumb) loadTile(thumb, kind).then((t) => { it.tile = t; if (reducedMotion()) this._draw(); });
    this.items.push(it); this._reindex();
    if (!this.w) this._layout();
    if (!this.running) this.start(); else if (reducedMotion()) this._draw();
    return it;
  }
  setThumb(id, thumb) { const it = this.items.find((i) => i.id === id); if (it) { it.thumb = thumb; loadTile(thumb, it.kind).then((t) => { it.tile = t; }); } }
  mark(id, cls) { const it = this.items.find((i) => i.id === id); if (!it) return; if (cls === 'is-dup') it.dup = true; if (cls === 'is-lit') it.lit = true; }
  _reindex() {
    const N = this.items.length;
    this.items.forEach((it, i) => {
      const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      it.p = [Math.cos(th) * r, y, Math.sin(th) * r];
      if (!it.c) it.c = [it.p[0], it.p[1] + 0.6, it.p[2]];
    });
  }
  _layout() {
    const r = this.c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.cv.style.width = `${r.width}px`; this.cv.style.height = `${r.height}px`;
    this.R = Math.min(r.width, r.height) * this.radiusF;
    this._draw();
  }
  start() { this.running = true; if (reducedMotion()) { this._draw(); return; } if (this._on) return; this._on = true; this.last = performance.now(); requestAnimationFrame(this._tick); }
  stop() { this.running = false; }
  freeze(on = true) { this.paused = on; }
  _tick(t) {
    if (!this.running) { this._on = false; return; }
    const dt = Math.min(64, t - this.last); this.last = t;
    if (!this.paused) this.angle += dt / 1000 * this.speed * Math.PI * 2 * 0.25;
    this._draw(t);
    this._frames++; if (t - this._fpsT > 1000) { this.fps = Math.round(this._frames * 1000 / (t - this._fpsT)); this._frames = 0; this._fpsT = t; }
    requestAnimationFrame(this._tick);
  }
  _metrics() {
    const N = Math.max(1, this.items.length);
    const Rr = this.R * Math.max(0.42, Math.min(1, Math.sqrt(N / 160) + 0.2));
    const size = this.fixedSize || Math.max(13, Math.min(46, Math.sqrt(4 * Math.PI * Rr * Rr / N) * 0.92));
    return { Rr, size };
  }
  _draw(t = performance.now()) {
    const { w, h, g } = this; if (!w) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, w, h);
    const flat = reducedMotion();
    const { Rr, size } = this._metrics();
    const ca = Math.cos(this.angle), sa = Math.sin(this.angle), ct = Math.cos(this.tilt), st = Math.sin(this.tilt);
    const list = [];
    if (flat) {
      const N = this.items.length, cols = Math.max(1, Math.ceil(Math.sqrt(N * w / h))), s = Math.min(46, (w * 0.86) / cols), rows = Math.ceil(N / cols);
      this.items.forEach((it, i) => { const x = w / 2 + ((i % cols) - (cols - 1) / 2) * s, y = h / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * s; it.sx = x; it.sy = y; it.sz = s * 0.9; list.push({ it, z: 0, a: 1 }); });
    } else {
      for (const it of this.items) {
        const k = 0.08; it.c[0] += (it.p[0] - it.c[0]) * k; it.c[1] += (it.p[1] - it.c[1]) * k; it.c[2] += (it.p[2] - it.c[2]) * k;
        let [x, y, z] = it.c;
        const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        const age = Math.min(1, (t - it.born) / 600);
        const s = size * (0.58 + (z2 + 1) * 0.21) * (it.lit ? 2.3 : 1);
        it.sx = w / 2 + x1 * Rr; it.sy = h / 2 + y2 * Rr; it.sz = s;
        list.push({ it, z: it.lit ? 9 : z2, a: (0.3 + (z2 + 1) * 0.35) * age });
      }
      list.sort((a, b) => a.z - b.z);
    }
    const penRgb = cssToken('pen-rgb', '169, 180, 255'), pen = cssToken('pen', '#A9B4FF'), g4 = cssToken('grond-4', '#33312E');
    for (const { it, a } of list) {
      const s = it.sz, x = it.sx - s / 2, y = it.sy - s / 2;
      g.globalAlpha = it.dup ? a * 0.45 : a;
      if (it.lit) {
        g.globalAlpha = 1;
        g.save(); g.shadowColor = `rgba(${penRgb},.55)`; g.shadowBlur = 28;
        g.fillStyle = `rgba(${penRgb},.16)`; g.beginPath(); g.roundRect(x - 6, y - 6, s + 12, s + 12, 12); g.fill(); g.restore();
      }
      if (it.tile) g.drawImage(it.tile, x, y, s, s);
      else { g.fillStyle = g4; g.beginPath(); g.roundRect(x, y, s, s, s * 0.14); g.fill(); }
      if (it.lit) { g.strokeStyle = pen; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x - 0.5, y - 0.5, s + 1, s + 1, s * 0.14); g.stroke(); }
    }
    g.globalAlpha = 1;
  }
  async process(id, target, { look = 380, fly = 750, onLook, onLand } = {}) {
    const it = this.items.find((i) => i.id === id); if (!it) return;
    const reduce = reducedMotion();
    it.lit = true; onLook?.(it);
    if (!reduce) await wait(look);
    const box = this.cv.getBoundingClientRect();
    const fs = it.sz || 40, from = { left: box.left + (it.sx ?? this.w / 2) - fs / 2, top: box.top + (it.sy ?? this.h / 2) - fs / 2, width: fs };
    const to = target?.getBoundingClientRect?.();
    this.items = this.items.filter((i) => i !== it); this._reindex();
    if (reduce) this._draw();
    if (!reduce && to && to.width) {
      const f = el('span', { class: 'osk-fly' });
      f.style.width = f.style.height = `${from.width}px`;
      if (it.thumb) f.style.backgroundImage = `url("${it.thumb}")`;
      layer().append(f);
      const tx = to.left + to.width / 2 - from.width / 2, ty = to.top + Math.min(to.height / 2, 28) - from.width / 2;
      const mx = (from.left + tx) / 2, my = Math.min(from.top, ty) - 60;
      const sc = Math.min(1, 24 / from.width);
      const a = f.animate([
        { transform: `translate(${from.left}px, ${from.top}px) scale(1)`, opacity: 1 },
        { transform: `translate(${mx}px, ${my}px) scale(${(1 + sc) / 2})`, opacity: 1, offset: 0.45 },
        { transform: `translate(${tx}px, ${ty}px) scale(${sc})`, opacity: 0.2 },
      ], { duration: fly, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
      await a.finished.catch(() => {});
      f.remove();
    }
    if (target?.classList) { target.classList.add('osk-target', 'is-hit'); setTimeout(() => target.classList.remove('is-hit'), reduce ? 0 : 650); }
    onLand?.(it);
  }
}

export class Queue {
  constructor(node, { title = 'Your approval', note = 'Nothing goes live without it.', empty = 'Nothing waiting for you.', onApprove, onSendBack } = {}) {
    this.node = node; this.onApprove = onApprove; this.onSendBack = onSendBack; this.emptyText = empty;
    node.classList.add('osk-queue');
    this.list = el('div', { class: 'osk-queue__list', style: { display: 'grid', gap: '8px' } });
    node.replaceChildren(el('div', { class: 'osk-queue__head' }, el('span', { class: 'osk-pill osk-pill--pen' }, title), el('span', {}, note)), this.list);
    this.set([]);
  }
  set(items) {
    this.list.replaceChildren();
    if (!items.length) { this.list.append(el('div', { class: 'osk-queue__empty' }, this.emptyText)); return; }
    for (const it of items) {
      const row = el('div', { class: 'osk-queue__item', 'data-id': it.id },
        card(it),
        el('span', { class: 'osk-queue__acts' },
          el('button', { class: 'osk-btn osk-btn--klein osk-btn--pen', type: 'button', onclick: () => this._out(row, () => this.onApprove?.(it)) }, 'Approve'),
          el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => this._out(row, () => this.onSendBack?.(it)) }, 'Send back')));
      this.list.append(row);
    }
  }
  _out(row, fn) { row.classList.add('is-out'); setTimeout(fn, reducedMotion() ? 0 : 320); }
}

export class DataPanel {
  constructor(node, { metrics = [], series = null, sources = [], emptyChart = 'Connect a source to see your numbers here.' } = {}) {
    this.node = node; node.classList.add('osk-data'); this.emptyChart = emptyChart;
    this.update({ metrics, series, sources });
  }
  update({ metrics = [], series = null, sources = [] }) {
    const nums = el('div', { class: 'osk-data__nums' });
    this.counters = metrics.slice(0, 3).map((m) => {
      const box = el('div', { class: `osk-data__num${m.value == null ? ' is-empty' : ''}` });
      nums.append(box);
      if (m.value == null) { box.append(el('span', { class: 'osk-counter__label' }, m.label), el('span', { class: 'osk-counter__value' }, m.emptyText || 'No data yet')); box.classList.add('osk-counter'); return null; }
      const c = new Counter(box, { label: m.label, value: 0, unit: m.unit, decimals: m.decimals || 0 });
      requestAnimationFrame(() => c.set(m.value));
      return c;
    });
    const chart = el('div', { class: 'osk-data__chart' });
    if (series && series.length > 1) chart.append(this._svg(series)); else chart.append(el('div', { class: 'osk-data__chart-empty' }, this.emptyChart));
    const src = sources.length ? el('div', { class: 'osk-data__sources' }, sources.map((s) => el('span', { class: `osk-data__src${s.connected ? ' is-on' : ''}`, title: s.note || '' }, `${s.name}: ${s.connected ? 'connected' : 'not connected'}`))) : null;
    this.node.replaceChildren(nums, chart, src || '');
  }
  _svg(series) {
    const W = 600, H = 160, pad = 14, max = Math.max(...series), min = Math.min(...series), span = max - min || 1;
    const pts = series.map((v, i) => [pad + i * (W - pad * 2) / (series.length - 1), H - pad - (v - min) / span * (H - pad * 2)]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const svg = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs><linearGradient id="oskg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: var(--osk-pen); stop-opacity: .22"/><stop offset="1" style="stop-color: var(--osk-pen); stop-opacity: 0"/></linearGradient></defs>
      <path d="${d} L${W - pad} ${H} L${pad} ${H} Z" fill="url(#oskg)"/>
      <path class="osk-line" d="${d}" fill="none" style="stroke: var(--osk-pen)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`, 'image/svg+xml').documentElement;
    const node = document.importNode(svg, true);
    if (!reducedMotion()) {
      const line = node.querySelector('.osk-line'); const len = 2000;
      line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
      requestAnimationFrame(() => line.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }));
    }
    return node;
  }
}

export function drawer({ title = '', onClose } = {}) {
  const h = el('h2', {}, title);
  const body = el('div', { class: 'osk-drawer__body' });
  const close = () => { node.classList.remove('is-open'); onClose?.(); };
  const node = el('div', { class: 'osk-drawer', role: 'dialog', 'aria-modal': 'true' },
    el('div', { class: 'osk-drawer__scrim', onclick: close }),
    el('aside', { class: 'osk-drawer__vlak' },
      el('header', { class: 'osk-drawer__head' }, h, el('button', { class: 'osk-btn osk-btn--klein osk-drawer__close', type: 'button', onclick: close }, 'Close')),
      body));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && node.classList.contains('is-open')) close(); });
  document.body.append(node);
  return { node, body, open(t) { if (t != null) h.textContent = t; node.classList.add('is-open'); }, close };
}


export const icons = {
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4.2M12 17h.01"/></svg>',
  arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
  search: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 3.6 3.6"/></svg>',
  mic: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>',
};
const svgNode = (s) => el('span', { html: s, style: { display: 'contents' } });

export function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
export function fmtDuration(ms) {
  if (ms == null || Number.isNaN(ms)) return null;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
  return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
}
const hhmm = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function alertBanner(node, { title = (n) => (n === 1 ? '1 thing needs attention' : `${n} things need attention`) } = {}) {
  node.classList.add('osk-alert'); node.setAttribute('role', 'status'); node.setAttribute('aria-live', 'polite');
  const set = (alerts = []) => {
    node.hidden = !alerts.length;
    if (!alerts.length) { node.replaceChildren(); return; }
    node.replaceChildren(
      el('span', { class: 'osk-alert__icon', html: icons.alert }),
      el('p', { class: 'osk-alert__title' }, typeof title === 'function' ? title(alerts.length) : title),
      el('ul', { class: 'osk-alert__list' }, alerts.map((a) => el('li', { class: 'osk-alert__row' },
        el('span', { class: 'osk-alert__what' }, a.title),
        a.detail ? el('span', { class: 'osk-alert__detail' }, a.detail) : null,
        a.href ? el('span', { class: 'osk-alert__act' }, el('a', { href: a.href }, a.action || 'Open')) : null))));
  };
  set([]);
  return { node, set };
}

export class ApprovalCells {
  constructor(node, { labels = { wait: 'Waiting', ok: 'Approved', back: 'Sent back' }, empty = 'Nothing in the gate today.', onSelect } = {}) {
    this.node = node; this.labels = labels; this.emptyText = empty; this.onSelect = onSelect; this.prev = new Map();
    node.classList.add('osk-cells');
    this.legend = el('div', { class: 'osk-cells__legend' });
    this.grid = el('div', { class: 'osk-cells__grid', role: 'list' });
    node.replaceChildren(this.legend, this.grid);
    this.set([]);
  }
  set(items) {
    const n = { wait: 0, ok: 0, back: 0 };
    for (const it of items) n[it.status] = (n[it.status] || 0) + 1;
    this.legend.replaceChildren(...['wait', 'ok', 'back'].map((s) => el('span', { class: 'osk-cells__key' }, el('i', { 'data-s': s }), el('b', {}, String(n[s])), this.labels[s])));
    if (!items.length) { this.grid.replaceChildren(el('p', { class: 'osk-cells__empty' }, this.emptyText)); this.prev.clear(); return; }
    const anim = !reducedMotion() && this.prev.size > 0;
    this.grid.replaceChildren(...items.map((it) => {
      const changed = anim && this.prev.get(it.id) !== it.status;
      return el('button', { type: 'button', role: 'listitem', class: `osk-cell${changed ? ' is-new' : ''}`, 'data-s': it.status, title: `${it.title}: ${this.labels[it.status]}`, 'aria-label': `${it.title}: ${this.labels[it.status]}`, onclick: () => this.onSelect?.(it) });
    }));
    this.prev = new Map(items.map((it) => [it.id, it.status]));
  }
}

export class Swimlanes {
  constructor(node, { from, to, now = () => Date.now(), empty = 'No jobs today yet.', labels = {} } = {}) {
    this.L = { running: 'running', failed: 'failed', done: 'done', ...labels };
    const d = new Date(); d.setHours(7, 0, 0, 0);
    this.node = node; this.from = from ?? d.getTime(); this.to = to ?? this.from + 14 * 3600e3; this.now = now; this.emptyText = empty;
    node.classList.add('osk-lanes'); this.lanes = []; this.jobs = [];
  }
  pct(t) { return Math.min(100, Math.max(0, ((t - this.from) / (this.to - this.from)) * 100)); }
  _place(job, start, end, next) {
    const a = this.pct(start), room = Math.max(0.001, 100 - a);
    job.style.left = `${a}%`; job.style.right = '0';
    job.style.setProperty('--w', `${((this.pct(end) - a) / room) * 100}%`);
    job.style.setProperty('--max', next != null ? `calc(${((this.pct(next) - a) / room) * 100}% - 6px)` : '100%');
  }
  set(lanes, jobs) { this.lanes = lanes; this.jobs = jobs; this.render(); }
  render() {
    const hours = Math.round((this.to - this.from) / 3600e3), now = this.now(), inWin = now >= this.from && now <= this.to;
    const axis = el('div', { class: 'osk-lanes__axis', 'aria-hidden': 'true' });
    for (let h = 0; h < hours; h += hours > 12 ? 2 : 1) {
      const x = (h / hours) * 100; if (inWin && x > this.pct(now) - 11 && x < this.pct(now) + 6) continue;
      axis.append(el('span', { class: 'osk-lanes__tick', style: { left: `${x}%` } }, hhmm(this.from + h * 3600e3)));
    }
    if (inWin) axis.append(el('span', { class: 'osk-lanes__now', style: { left: `${this.pct(now)}%` } }, hhmm(now)));
    const rows = [el('span', { class: 'osk-lanes__axis-pad' }), axis];
    if (!this.lanes.length) rows.push(el('p', { class: 'osk-lanes__empty' }, this.emptyText));
    this.running = [];
    for (const lane of this.lanes) {
      const track = el('div', { class: 'osk-lanes__track', 'data-os': lane.os, style: { '--osk-hours': hours } });
      track.style.setProperty('--osk-hours', hours);
      if (inWin) track.append(el('span', { class: 'osk-lanes__nowline', style: { left: `${this.pct(now)}%` } }));
      const lj = this.jobs.filter((x) => x.lane === lane.id).sort((a, b) => a.start - b.start);
      lj.forEach((j, i) => {
        const run = j.end == null, end = run ? now : j.end;
        const s = run ? 'run' : j.status === 'fail' ? 'fail' : 'ok';
        const clock = el('span', { class: 'osk-job__clock' }, run ? fmtClock(now - j.start) : fmtDuration(end - j.start));
        const bar = el('span', { class: 'osk-job__bar' });
        const job = el(j.href ? 'a' : 'span', { class: 'osk-job', 'data-s': s, href: j.href, title: `${j.title} · ${run ? this.L.running : s === 'fail' ? this.L.failed : this.L.done} · ${hhmm(j.start)}` },
          bar, el('span', { class: 'osk-job__lbl' }, el('span', { class: 'osk-job__t' }, j.title), clock));
        this._place(job, j.start, end, lj[i + 1]?.start);
        track.append(job);
        if (run) this.running.push({ j, job, clock, next: lj[i + 1]?.start });
      });
      rows.push(el('div', { class: 'osk-lanes__label', 'data-os': lane.os }, lane.label, lane.sub ? el('small', {}, lane.sub) : null), track);
    }
    this.node.replaceChildren(...rows);
    clearInterval(this.timer);
    if (this.running.length) this.timer = setInterval(() => this.tick(), 1000);
  }
  tick() {
    const now = this.now();
    if (now > this.to) { this.render(); return; }
    for (const { j, job, clock, next } of this.running) { clock.textContent = fmtClock(now - j.start); this._place(job, j.start, now, next); }
    for (const n of this.node.querySelectorAll('.osk-lanes__nowline, .osk-lanes__now')) n.style.left = `${this.pct(now)}%`;
    const lbl = this.node.querySelector('.osk-lanes__now'); if (lbl) lbl.textContent = hhmm(now);
  }
  destroy() { clearInterval(this.timer); }
}

const RESULT = { ok: ['ok', 'done'], fail: ['mis', 'failed'], partial: ['pen', 'partial'] };
export const RECEIPT_LABELS = { done: 'Done', failed: 'Failed', partial: 'Partial', duration: 'Duration', cost: 'Cost', result: 'Result', unknown: 'Unknown', open: 'Open result' };
export function receipt(r, labels = {}) {
  const L = { ...RECEIPT_LABELS, ...labels };
  const [tone, key] = RESULT[r.status] || RESULT.ok, word = L[key];
  const cost = r.cost == null ? null : typeof r.cost === 'number' ? new Intl.NumberFormat('en-IE', { style: 'currency', currency: r.currency || 'EUR', maximumFractionDigits: r.cost < 1 ? 3 : 2 }).format(r.cost) : r.cost;
  const dur = typeof r.durationMs === 'number' ? fmtDuration(r.durationMs) : r.duration ?? null;
  const row = (k, v) => el('div', { class: 'osk-receipt__row' }, el('dt', {}, k), el('dd', { class: v == null ? 'is-empty' : '' }, v ?? L.unknown));
  return el('article', { class: 'osk-receipt', 'data-os': r.os },
    el('div', { class: 'osk-receipt__head' }, el('span', { class: `osk-pill osk-pill--${tone}` }, word), r.time != null ? el('span', { class: 'osk-receipt__time' }, typeof r.time === 'number' ? hhmm(r.time) : r.time) : null),
    el('p', { class: 'osk-receipt__title' }, r.title),
    r.by ? el('p', { class: 'osk-receipt__by' }, r.by) : null,
    el('dl', { class: 'osk-receipt__rows' }, row(L.duration, dur), row(L.cost, cost), row(L.result, r.result ?? null)),
    r.href ? el('a', { class: 'osk-receipt__link', href: r.href }, r.linkText || L.open, svgNode(icons.arrow)) : null);
}
export class ReceiptFeed {
  constructor(node, { max = 6, labels = {} } = {}) { this.node = node; this.max = max; this.labels = labels; node.classList.add('osk-receipts'); }
  set(list) { this.node.replaceChildren(...list.slice(0, this.max).map((r) => receipt(r, this.labels))); }
  add(r) {
    const n = receipt(r, this.labels); if (!reducedMotion()) n.classList.add('is-new');
    this.node.prepend(n); while (this.node.children.length > this.max) this.node.lastElementChild.remove();
  }
}

export function miniBoard({ title, columns = [], max = 3, href, onOpen, openText, labels = {}, os } = {}) {
  const L = { open: 'Open board', empty: 'Empty', more: (n) => `+${n} more`, ...labels };
  openText = openText ?? L.open;
  const open = href ? el('a', { class: 'osk-mini__open', href }, openText, svgNode(icons.arrow))
    : onOpen ? el('button', { class: 'osk-mini__open', type: 'button', onclick: onOpen }, openText, svgNode(icons.arrow)) : null;
  return el('div', { class: 'osk-mini' },
    el('div', { class: 'osk-mini__head' }, el('span', { class: 'osk-mini__title', 'data-os': os }, os ? el('i', { class: 'osk-os-dot', 'aria-hidden': 'true' }) : null, title), open),
    el('div', { class: 'osk-mini__cols' }, columns.map((c) => el('div', { class: 'osk-mini__col' },
      el('div', { class: 'osk-mini__colhead' }, c.label, el('span', { class: 'osk-mini__n' }, String(c.items.length))),
      c.items.length ? c.items.slice(0, max).map((it) => el('div', { class: 'osk-mini__item' }, el('b', {}, it.title), it.meta ? el('span', {}, it.meta) : null)) : el('div', { class: 'osk-mini__empty' }, L.empty),
      c.items.length > max ? el('div', { class: 'osk-mini__more' }, L.more(c.items.length - max)) : null))));
}

export class CommandBar {
  constructor(node, { commands = [], placeholder, onSubmit, onRun, voice, submitLabel, labels = {} } = {}) {
    const L = { placeholder: 'Ask or give a command', dialog: 'Command bar', voiceOn: 'Speak a command', voiceOff: 'Voice not connected', none: 'No matching command.', taskGroup: 'Task', choose: 'choose', run: 'run', close: 'close', submit: (q) => `Send as task: “${q}”`, ...labels };
    placeholder = placeholder ?? L.placeholder; submitLabel = submitLabel ?? L.submit;
    Object.assign(this, { node, commands, onSubmit, onRun, voice, submitLabel, L, listening: false, sel: 0 });
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    node.classList.add('osk-cmdbar');
    const opener = el('button', { class: 'osk-cmdbar__open', type: 'button', 'aria-haspopup': 'dialog', onclick: () => this.open() }, svgNode(icons.search), el('span', {}, placeholder), el('kbd', { class: 'osk-kbd' }, mac ? '⌘K' : 'Ctrl K'));
    node.replaceChildren(opener);
    if (voice) {
      this.mic = el('button', { class: 'osk-voice', type: 'button', 'aria-pressed': 'false', 'aria-label': voice.onToggle ? L.voiceOn : L.voiceOff, title: voice.onToggle ? L.voiceOn : L.voiceOff, disabled: !voice.onToggle, html: icons.mic, onclick: () => this.setListening(!this.listening, true) });
      node.append(this.mic);
    }
    const lid = `osk-cmdk-${Math.random().toString(36).slice(2, 7)}`;
    this.input = el('input', { type: 'text', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': lid, 'aria-autocomplete': 'list', placeholder, autocomplete: 'off', spellcheck: 'false' });
    this.list = el('ul', { class: 'osk-cmdk__list', id: lid, role: 'listbox' });
    this.dlg = el('div', { class: 'osk-cmdk', role: 'dialog', 'aria-modal': 'true', 'aria-label': L.dialog, hidden: true },
      el('div', { class: 'osk-cmdk__scrim', onclick: () => this.close() }),
      el('div', { class: 'osk-cmdk__vlak' },
        el('div', { class: 'osk-cmdk__field' }, svgNode(icons.search), this.input),
        this.list,
        el('div', { class: 'osk-cmdk__foot' }, el('span', {}, el('kbd', { class: 'osk-kbd' }, '↑↓'), L.choose), el('span', {}, el('kbd', { class: 'osk-kbd' }, 'Enter'), L.run), el('span', {}, el('kbd', { class: 'osk-kbd' }, 'Esc'), L.close))));
    document.body.append(this.dlg);
    this.input.addEventListener('input', () => { this.sel = 0; this.render(); });
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = this.opts.length; if (n) { this.sel = (this.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; this.render(); } }
      else if (e.key === 'Enter') { e.preventDefault(); this.pick(this.opts[this.sel]); }
      else if (e.key === 'Escape') { e.preventDefault(); this.close(); }
    });
    this._key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.dlg.hidden ? this.open() : this.close(); } };
    addEventListener('keydown', this._key);
    this.opener = opener;
  }
  setListening(on, fromUser = false) {
    this.listening = on; this.mic?.setAttribute('aria-pressed', String(on));
    if (fromUser) this.voice?.onToggle?.(on);
  }
  open(q = '') { this.dlg.hidden = false; this.input.value = q; this.sel = 0; this.render(); this.input.focus(); }
  close() { this.dlg.hidden = true; this.opener.focus(); }
  get opts() {
    const q = this.input.value.trim().toLowerCase();
    const hits = this.commands.filter((c) => !q || `${c.label} ${c.hint || ''}`.toLowerCase().includes(q));
    return q && this.onSubmit ? [...hits, { id: '__submit', label: this.submitLabel(this.input.value.trim()), group: hits.length ? this.L.taskGroup : undefined, query: this.input.value.trim() }] : hits;
  }
  render() {
    const opts = this.opts, q = this.input.value.trim(), out = []; let group;
    if (!opts.length) { this.list.replaceChildren(el('li', { class: 'osk-cmdk__none' }, this.L.none)); this.input.removeAttribute('aria-activedescendant'); return; }
    opts.forEach((o, i) => {
      if (o.group && o.group !== group) { group = o.group; out.push(el('li', { class: 'osk-cmdk__group', role: 'presentation' }, group)); }
      const id = `${this.list.id}-${i}`;
      const lab = el('span');
      const at = q && o.id !== '__submit' ? o.label.toLowerCase().indexOf(q.toLowerCase()) : -1;
      if (at >= 0) lab.append(o.label.slice(0, at), el('mark', {}, o.label.slice(at, at + q.length)), o.label.slice(at + q.length)); else lab.append(o.label);
      out.push(el('li', { class: 'osk-cmdk__opt', id, role: 'option', 'aria-selected': String(i === this.sel), onmousemove: () => { if (this.sel !== i) { this.sel = i; this.render(); } }, onclick: () => this.pick(o) }, lab, o.hint ? el('small', {}, o.hint) : null));
    });
    this.list.replaceChildren(...out);
    this.input.setAttribute('aria-activedescendant', `${this.list.id}-${this.sel}`);
    this.list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  pick(o) {
    if (!o) return;
    this.close();
    if (o.id === '__submit') this.onSubmit?.(o.query); else { o.run?.(); this.onRun?.(o); }
  }
  destroy() { removeEventListener('keydown', this._key); this.dlg.remove(); }
}
