// Ads OS, front end. One app shell from the interface kit (/kit/kit.js), in the A1 style (/a1.css).
// Screens: Board (every ad, in rows per round), Briefs (concept matrix), Brand (intelligence/), Tests (status per ad),
// Settings. The editor opens over the Board inside the same shell.
// The Board reads the ads/ folder, also what a skill or Claude Code writes there, and checks for changes every few seconds.
// Nothing is ever published. Without AI the app shows empty states, never made-up text.
import { el, appShell, drawer } from '/kit/kit.js';
import { icon } from '/kit/werkruimte/icons.js';
import { themeSwitch, themeChoice, themeKeys, THEME_SHORTCUT } from '/theme.js';
import { preview, ensureFonts, registerBrandFonts, checkVariant, renderCanvas, BUILTIN_FONTS } from '/render.js';
import { buildVariant, PRESETS, layerId } from '/layouts.js';
import { layoutText } from '/render.js';
import { createEditor } from '/editor.js';

export const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || r.statusText); e.code = j.code; e.status = r.status; e.diskRev = j.diskRev; throw e; }
  return j;
};
const put = (url, b) => api(url, { method: 'PUT', body: JSON.stringify(b) });
const post = (url, b) => api(url, { method: 'POST', body: JSON.stringify(b || {}) });

const S = {
  config: await api('/api/config'),
  ai: await api('/api/settings'),
  data: { sig: '', rounds: [] },
  brand: await api('/api/brand'),
  fonts: [],
  filter: { round: 'all', status: 'all', angle: 'all', q: '' },
};
// View and demo parameters. ?view=wall|rows. Demo mode only: ?demo=<20..200> shows the demo wall,
// &build=1 lets the frames land one by one (&tempo=<ms per item>, &stopAt=<n> for stills), &fps=1 shows a frame meter.
const QS = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
S.demoN = S.config.demo && QS.has('demo') ? Math.min(200, Math.max(20, parseInt(QS.get('demo'), 10) || 120)) : 0;
const STATUSES = ['draft', 'approved', 'live', 'winner', 'stopped'];
const STATUS_LABEL = { draft: 'Draft', approved: 'Approved', live: 'Live', winner: 'Winner', stopped: 'Stopped' };
const hasAI = () => S.ai.provider !== 'none';
const fmtOf = (ratio) => S.config.formats[ratio];
const ratioOfId = (id) => Object.keys(S.config.formats).find((r) => S.config.formats[r].id === id);
const allConcepts = () => S.data.rounds.flatMap((r) => r.concepts);
const findConcept = (round, id) => S.data.rounds.find((r) => r.id === round)?.concepts.find((c) => c.id === id);
const ctxOf = (c) => ({ round: c.round, concept: c.id });

// ---------- toasts ----------
const toastBox = el('div', { class: 'toasts', 'aria-live': 'polite' });
export function toast(msg, kind = 'info', ms = 4200) { const t = el('div', { class: `toast toast--${kind}` }, msg); toastBox.append(t); setTimeout(() => t.remove(), ms); }

// ---------- brand helpers ----------
// brand colours: a list of hex strings; also accepts { hex } objects or { brand: [...] }, so a hand-written brand.json never breaks the board
const hexList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.brand) ? v.brand : []).map((c) => (typeof c === 'string' ? c : c?.hex)).filter((c) => /^#[0-9a-f]{6}$/i.test(c || ''));
export function brandKit() {
  const b = S.brand.brand || {};
  const logo = S.brand.logos[0] ? `brand:${S.brand.logos[0]}` : null;
  return { colours: hexList(b.colours), font: b.adFont || S.fonts[0] || null, logo, fonts: [...S.fonts, ...BUILTIN_FONTS] };
}
async function loadBrand() { S.brand = await api('/api/brand'); S.fonts = await registerBrandFonts(S.brand.fonts); }
await loadBrand();

// ---------- shell ----------
// Workspace line icons from the kit (24 grid, 1.6 stroke). One icon per screen, also used large in the page header.
const ICONS = {
  board: icon('board'),
  briefs: icon('notes'),
  brand: icon('library'),
  tests: icon('numbers'),
  settings: icon('settings'),
};
const app = appShell({ name: 'Ads OS', by: 'by byrobxAI', start: 'board', nav: [
  { id: 'board', label: 'Board', icon: ICONS.board },
  { id: 'briefs', label: 'Briefs', icon: ICONS.briefs },
  { id: 'brand', label: 'Brand', icon: ICONS.brand },
  { id: 'tests', label: 'Tests', icon: ICONS.tests },
  { id: 'settings', label: 'Settings', icon: ICONS.settings },
] });
document.body.prepend(app.shell);
document.body.append(toastBox);
const aiState = el('div', { class: 'ai-state' }, el('i'), el('span'));
app.foot.append(themeSwitch(), el('div', { class: 'foot-row' }, aiState), el('p', { class: 'foot-note' }, 'Your files stay on this computer. Nothing is published.'));
function paintAI() {
  const p = S.ai.provider;
  aiState.dataset.on = p !== 'none';
  aiState.querySelector('span').textContent = p === 'claude-code' ? 'Claude Code connected' : p === 'api' ? 'Claude API connected' : 'No AI connected';
}
paintAI();
themeKeys();
const demoBar = el('div', { class: 'demo-bar' }, el('span', {}, 'Demo mode · sample ads, not your data'));
if (S.config.demo) app.main.prepend(demoBar);
const screen = (id, ...kids) => { const s = el('section', { class: 'osk-screen', 'data-screen': id, hidden: true }, ...kids); app.main.append(s); return s; };
function osHead(id, name, accent, brief) {
  // Workspace header: large page icon, serif italic title, a lead line, the date, a short brief, actions
  const acts = el('div', { class: 'a1-os__acties' });
  const node = el('header', { class: 'a1-os' },
    el('span', { class: 'a1-sym', html: ICONS[id] }),
    el('h1', {}, name), el('p', { class: 'a1-os__lead' }, accent || ''),
    el('p', { class: 'a1-os__datum', html: icon('calendar') }, new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })),
    el('p', { class: 'a1-os__brief' }, brief || ''),
    acts);
  node.acts = acts; node.brief = node.querySelector('.a1-os__brief');
  return node;
}
const btn = (label, onclick, cls = '') => el('button', { class: `osk-btn ${cls}`.trim(), type: 'button', onclick }, label);
const busy = async (b, label, fn) => { const old = b.textContent; b.disabled = true; b.textContent = label; try { return await fn(); } finally { b.disabled = false; b.textContent = old; } };
const aiError = (e) => (e.code === 'NO_AI' ? 'No AI connected. Connect Claude Code or add an API key in Settings.' : e.code === 'NO_SKILL' ? 'This task comes with an agent pack. Add a pack to the packs folder and it works here. You can always write it yourself.' : e.message);
const copy = async (text, what = 'Copied') => { try { await navigator.clipboard.writeText(text); toast(what, 'ok'); } catch { toast('Copy did not work in this browser. Select the text and copy it yourself.', 'warn'); } };

// ---------- data ----------
async function refresh({ quiet = false } = {}) {
  try { S.data = scopeData(await api('/api/ads')); await renderAll(); if (!quiet) toast('Board refreshed', 'ok', 1600); }
  catch (e) { toast(`Could not read the ads folder: ${e.message}`, 'warn'); }
}
// Demo mode: the demo wall (rounds demo-01 ...) shows only with ?demo=<n>, the first n ads; otherwise it stays hidden.
function scopeData(d) {
  if (!S.config.demo) return d;
  const pre = S.demoInfo?.prefix || 'demo-';
  if (!S.demoN) return { ...d, rounds: d.rounds.filter((r) => !r.id.startsWith(pre)) };
  let left = S.demoN; const rounds = [];
  for (const r of d.rounds.filter((x) => x.id.startsWith(pre))) { if (left <= 0) break; const cs = r.concepts.slice(0, left); left -= cs.length; rounds.push({ ...r, concepts: cs }); }
  return { ...d, rounds };
}
setInterval(async () => {
  if (document.hidden || editor.isOpen()) return;
  try { const { sig } = await api('/api/sig'); if (sig !== S.data.sig) await refresh({ quiet: true }); } catch {}
}, 4000);

// ---------- build an ad from its brief (no AI: the layout presets) ----------
export function measureText(text, font, maxWidth, maxLines) {
  const L = layoutText({ type: 'text', text, font, w: maxWidth, maxLines });
  return { height: L.height, lines: L.lines.length, width: Math.max(0, ...L.lines.map((x) => x.width)), size: L.size };
}
export function newVariant(c, ratio, { preset = 'bottom-stack', theme = 'light-text', keep = null, image } = {}) {
  const fmt = fmtOf(ratio);
  const fid = fmt.id;
  const img = image !== undefined ? image : (c.images.find((x) => x.includes(fid)) || c.images.find((x) => !/\.prompt\.txt$/.test(x)) || null);
  return buildVariant({ ratio, fmt, brief: c.brief, brand: brandKit(), preset, theme, image: img, measure: measureText, keep, sample: c.ad?.sample || c.brief.meta.sample === 'true' });
}
export async function buildAd(c, ratios) {
  const formats = ratios || (Array.isArray(c.brief.meta.formats) && c.brief.meta.formats.length ? c.brief.meta.formats : S.config.defaultFormats);
  const ad = c.ad && !c.ad._error ? structuredClone(c.ad) : { $schema: 'ads-os/ad@1', concept: c.id, round: c.round, title: c.brief.meta.title || '', status: c.status, rev: 0, variants: [] };
  for (const r of formats) if (fmtOf(r) && !ad.variants.some((v) => v.ratio === r)) ad.variants.push(newVariant(c, r));
  await ensureFonts(ad.variants);
  return put('/api/ad', { round: c.round, concept: c.id, ad, baseRev: c.ad?.rev ?? null });
}

// =====================================================================
// Board
// =====================================================================
const boardHead = osHead('board', 'Board', 'every ad, every format', '');
const fRound = el('select', { 'aria-label': 'Round' }), fStatus = el('select', { 'aria-label': 'Status' }), fAngle = el('select', { 'aria-label': 'Angle' });
const fSearch = el('input', { type: 'search', placeholder: 'Search hooks and briefs', 'aria-label': 'Search' });
const viewport = el('div', { class: 'board-view', tabindex: '0' });
const world = el('div', { class: 'board-world' });
viewport.append(world);
// Three fixed views: Wall (everything fits), Row (one ad large), Ad (the editor).
// No free panning or wheel zoom: in Wall the wheel only scrolls up and down inside the board, in Row it steps rows.
const view = { x: 24, y: 24, z: 0.75 };
const B = { mode: 'wall', row: -1, wallY: null, scrolled: false };
const WALL_MIN_Z = 0.08;
const applyView = () => { world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`; scheduleSharpen(); };
const visibleH = (r) => Math.max(200, Math.min(r.height, innerHeight - Math.max(0, r.top)));
function wallView() {
  const r = viewport.getBoundingClientRect(), w = world.offsetWidth, h = world.offsetHeight; if (!w || !h) return null;
  const vh = visibleH(r);
  const z = Math.min(1, (r.width - 48) / w, Math.max(WALL_MIN_Z, (vh - 40) / h));
  const tall = h * z > vh - 40;
  return { z, x: (r.width - w * z) / 2, y: tall ? 20 : Math.max(20, (vh - h * z) / 2), minY: tall ? vh - 20 - h * z : null };
}
function clampWallY(y) { const wv = wallView(); if (!wv) return y; return wv.minY == null ? wv.y : Math.min(20, Math.max(wv.minY, y)); }
const rows = () => [...world.querySelectorAll('.ad-row')];
const paintMode = () => { rowBtn.setAttribute('aria-pressed', B.mode === 'row'); fitBtn.setAttribute('aria-pressed', B.mode === 'wall'); viewport.dataset.mode = B.mode; };
const fit = ({ animate = false, keepScroll = false } = {}) => {
  const wv = wallView(); if (!wv) return;
  B.mode = 'wall'; B.row = -1; paintMode();
  const to = { z: wv.z, x: wv.x, y: keepScroll && B.wallY != null ? clampWallY(B.wallY) : wv.y };
  if (animate) glide(to); else { Object.assign(view, to); applyView(); }
};
// glide the view to a target (instant with reduced motion)
let glideId = 0;
function glide(to, ms = 480) {
  const id = ++glideId, from = { ...view }, t0 = performance.now();
  if (reduceMotion) { Object.assign(view, to); applyView(); return; }
  const ease = (x) => 1 - (1 - x) ** 3;
  const step = (t) => { if (id !== glideId) return; const k = ease(Math.min(1, (t - t0) / ms)); view.x = from.x + (to.x - from.x) * k; view.y = from.y + (to.y - from.y) * k; view.z = from.z + (to.z - from.z) * k; applyView(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function showRow(i) {
  const list = rows(); if (!list.length) return;
  i = Math.max(0, Math.min(list.length - 1, i));
  if (B.mode === 'wall') B.wallY = view.y;
  const row = list[i], r = viewport.getBoundingClientRect(), vh = visibleH(r);
  const z = Math.min(1.1, (r.width - 64) / row.offsetWidth, (vh - 48) / row.offsetHeight);
  B.mode = 'row'; B.row = i; paintMode();
  glide({ z, x: (r.width - row.offsetWidth * z) / 2 - row.offsetLeft * z, y: (vh - row.offsetHeight * z) / 2 - row.offsetTop * z });
}
// the row closest to the middle of what is visible now
function middleRow() {
  const vr = viewport.getBoundingClientRect(), cy = vr.top + visibleH(vr) / 2; let best = 0, d = Infinity;
  rows().forEach((row, i) => { const r = row.getBoundingClientRect(); const dd = Math.abs((r.top + r.bottom) / 2 - cy) + Math.abs((r.left + r.right) / 2 - (vr.left + vr.width / 2)) * 0.25; if (dd < d) { d = dd; best = i; } });
  return best;
}
const inWall = () => B.mode === 'wall';
new ResizeObserver(() => { if (layoutCols()) B.scrolled = false; if (B.mode === 'wall') fit({ keepScroll: B.scrolled }); else if (B.row >= 0) showRow(B.row); }).observe(viewport);
let wheelLock = 0;
viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (B.mode === 'wall') { const y = clampWallY(view.y - e.deltaY); if (y !== view.y) { view.y = y; B.scrolled = true; B.wallY = y; applyView(); } return; }
  const now = performance.now(); if (now < wheelLock || Math.abs(e.deltaY) < 25) return;
  wheelLock = now + 450; showRow(B.row + (e.deltaY > 0 ? 1 : -1));
}, { passive: false });
// touch: drag up and down on the wall, swipe to the next or previous row (a tap stays a click)
let touch = null;
viewport.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; touch = { id: e.pointerId, y0: e.clientY, y: e.clientY, moved: false }; });
viewport.addEventListener('pointermove', (e) => {
  if (!touch || e.pointerId !== touch.id) return;
  const dy = e.clientY - touch.y; touch.y = e.clientY;
  if (Math.abs(e.clientY - touch.y0) > 8) touch.moved = true;
  if (touch.moved && B.mode === 'wall') { const y = clampWallY(view.y + dy); if (y !== view.y) { view.y = y; B.scrolled = true; B.wallY = y; applyView(); } }
});
const endTouch = (e) => {
  if (!touch || e.pointerId !== touch.id) return;
  const d = e.clientY - touch.y0, moved = touch.moved; touch = null;
  if (!moved) return;
  const eat = (c) => { c.stopPropagation(); c.preventDefault(); };
  viewport.addEventListener('click', eat, { capture: true, once: true });
  setTimeout(() => viewport.removeEventListener('click', eat, { capture: true }), 350);
  if (B.mode === 'row' && Math.abs(d) > 40) showRow(B.row + (d < 0 ? 1 : -1));
};
viewport.addEventListener('pointerup', endTouch); viewport.addEventListener('pointercancel', (e) => { if (touch && e.pointerId === touch.id) touch = null; });
document.addEventListener('keydown', (e) => {
  if (app.shell.querySelector('.osk-screen[data-screen="board"]')?.hidden || editor.isOpen() || document.querySelector('.osk-drawer.is-open, .wizard')) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (e.key === 'Escape' && B.mode === 'row') { e.preventDefault(); fit({ animate: true, keepScroll: true }); }
  else if (['ArrowDown', 'ArrowRight'].includes(e.key) && B.mode === 'row') { e.preventDefault(); showRow(B.row + 1); }
  else if (['ArrowUp', 'ArrowLeft'].includes(e.key) && B.mode === 'row') { e.preventDefault(); showRow(B.row - 1); }
  else if (['ArrowDown', 'ArrowUp'].includes(e.key) && B.mode === 'wall') { e.preventDefault(); const y = clampWallY(view.y + (e.key === 'ArrowDown' ? -240 : 240)); B.scrolled = true; B.wallY = y; glide({ ...view, y }, 220); }
});
for (const s of [fRound, fStatus, fAngle]) s.addEventListener('change', () => { S.filter = { ...S.filter, round: fRound.value, status: fStatus.value, angle: fAngle.value }; renderBoard(); });
fSearch.addEventListener('input', () => { S.filter.q = fSearch.value.trim().toLowerCase(); renderBoard(); });
const checkAllBtn = btn('Check all', () => checkAll(), 'osk-btn--klein');
const fitBtn = btn('Fit', () => { B.scrolled = false; fit({ animate: true }); }, 'osk-btn--klein');
const rowBtn = btn('Row', () => showRow(B.mode === 'row' ? B.row : middleRow()), 'osk-btn--klein');
fitBtn.title = 'Wall: every ad in view'; rowBtn.title = 'Row: one ad large. Arrow keys: previous or next, Esc: back to the wall';
const toolbar = el('div', { class: 'board-tools' },
  el('div', { class: 'board-tools__filters' }, fRound, fStatus, fAngle, fSearch),
  el('div', { class: 'board-tools__view' }, btn('Refresh', () => refresh(), 'osk-btn--klein'), checkAllBtn, fitBtn, rowBtn));
boardHead.acts.append(btn('New brief', () => { location.hash = '#briefs'; }, 'osk-btn--vol'));
screen('board', boardHead, toolbar, viewport);

const ROW_H = 420;
const matches = (c) => {
  const f = S.filter, b = c.brief;
  if (f.round !== 'all' && c.round !== f.round) return false;
  if (f.status !== 'all' && c.status !== f.status) return false;
  if (f.angle !== 'all' && (b.meta.angle || '') !== f.angle) return false;
  if (f.q && !`${b.hook} ${b.subtext} ${b.hypothesis} ${b.meta.title} ${b.meta.avatar} ${c.id}`.toLowerCase().includes(f.q)) return false;
  return true;
};
function fillSelect(sel, items, current, allLabel) {
  sel.replaceChildren(el('option', { value: 'all' }, allLabel), ...items.map(([v, l]) => el('option', { value: v }, l)));
  sel.value = items.some(([v]) => v === current) ? current : 'all';
}
const statusPill = (s) => el('span', { class: `pill pill--${s}` }, STATUS_LABEL[s] || s);
const qcDot = (qc) => el('span', { class: `qc-dot qc-dot--${qc ? qc.verdict.toLowerCase() : 'none'}`, title: qc ? `Check: ${qc.verdict}` : 'Not checked yet' });

function briefCard(c) {
  const b = c.brief, m = b.meta;
  return el('article', { class: 'brief-card', tabindex: '0', onclick: (e) => { if (inWall()) return showRow(rows().indexOf(e.currentTarget.parentElement)); openBrief(c); }, onkeydown: (e) => { if (e.key === 'Enter') openBrief(c); } },
    el('header', {}, el('span', { class: 'brief-card__id' }, c.id.match(/^c\d+/)?.[0] || c.id), statusPill(c.status), (c.ad?.sample || m.sample === 'true') ? el('span', { class: 'pill pill--sample' }, 'Sample') : null),
    el('h3', {}, m.title || b.hook || 'Untitled'),
    el('p', { class: 'brief-card__tags' }, [m.angle, m.avatar].filter(Boolean).join(' · ') || 'No angle or avatar yet'),
    b.hook ? el('p', { class: 'brief-card__hook' }, b.hook) : null,
    b.hypothesis ? el('p', { class: 'brief-card__hyp' }, b.hypothesis) : el('p', { class: 'brief-card__hyp is-empty' }, 'No hypothesis yet.'),
    el('footer', {}, btn('Copy image prompt', (e) => { e.stopPropagation(); copyPrompt(c); }, 'osk-btn--klein')));
}
function frame(c, ratio, v) {
  const fmt = fmtOf(ratio); const h = ROW_H; const w = Math.round((h * fmt.width) / fmt.height);
  const label = el('div', { class: 'frame__label' }, el('b', {}, ratio), el('span', {}, `${fmt.width} × ${fmt.height}`), v ? qcDot(v.qc) : null);
  if (!v) {
    const box = el('div', { class: 'frame__empty', style: { width: `${w}px`, height: `${h}px` } },
      el('p', {}, c.ad ? `No ${ratio} yet` : 'Not designed yet'),
      btn(c.ad ? `Add ${ratio}` : 'Build ad', async (e) => { e.stopPropagation(); const b = e.currentTarget; await busy(b, 'Building…', async () => { try { await buildAd(c, c.ad ? [ratio] : undefined); await refresh({ quiet: true }); } catch (er) { toast(er.message, 'warn'); } }); }, 'osk-btn--klein osk-btn--pen'));
    return el('div', { class: 'frame' }, label, box);
  }
  let inner;
  if (thumbMode) { inner = el('div', { class: 'thumb', style: { width: `${w}px`, height: `${h}px` } }); inner._v = v; inner._c = c; thumbFor(c, v, inner); }
  else inner = preview(v, ctxOf(c), h);
  const ad = el('button', { class: 'frame__ad', type: 'button', 'aria-label': `Edit ${c.id} ${ratio}`, onclick: (e) => { if (inWall()) return showRow(rows().indexOf(e.currentTarget.closest('.ad-row'))); editor.open(c, v.id); } }, inner);
  return el('div', { class: 'frame' }, label, ad);
}
// ---------- thumbnails: big boards draw each format once on a small canvas, and swap in the live view when zoomed in
const THUMB_H = 240;
let thumbMode = false;
const thumbCache = new Map();
const thumbQueue = [];
let pumping = false;
function thumbFor(c, v, holder) {
  const key = `${c.round}/${c.id}/${v.id}/${c.ad?.rev}/${c.ad?.updatedAt}`; holder._key = key;
  const hit = thumbCache.get(key);
  if (hit) { holder.append(hit); holder.classList.add('is-ready'); return; }
  thumbQueue.push(holder); pump();
}
async function pump() {
  if (pumping) return; pumping = true;
  try {
    while (thumbQueue.length) {
      // draw a batch off-screen, then put the whole batch in the page at once (one repaint per batch)
      const t0 = performance.now(), batch = [];
      while (thumbQueue.length && performance.now() - t0 < 40) {
        const h = thumbQueue.shift(); if (!h.isConnected) continue;
        let cv = thumbCache.get(h._key);
        if (!cv) {
          try { cv = await renderCanvas(h._v, ctxOf(h._c), { scale: THUMB_H / h._v.height }); } catch { h.append(preview(h._v, ctxOf(h._c), ROW_H)); h.classList.add('is-live', 'is-ready'); continue; }
          cv.className = 'thumb__img'; cv.setAttribute('aria-hidden', 'true'); thumbCache.set(h._key, cv);
        }
        batch.push([h, cv]);
      }
      for (const [h, cv] of batch) { if (!h.isConnected) continue; h.prepend(cv); h.classList.add('is-ready'); }
      await new Promise((r) => requestAnimationFrame(r));
      // a board that was redrawn meanwhile can leave a frame without its picture: queue those again
      if (!thumbQueue.length) for (const h of world.querySelectorAll('.thumb')) if (!h.querySelector('.thumb__img') && !h.classList.contains('is-live')) { h.classList.remove('is-ready'); thumbQueue.push(h); }
    }
  } finally { pumping = false; if (B.mode === 'wall' && !B.scrolled) fit(); }
}
let sharpenT = 0;
function scheduleSharpen() { if (!thumbMode) return; clearTimeout(sharpenT); sharpenT = setTimeout(sharpen, 160); }
function sharpen() {
  const vr = viewport.getBoundingClientRect(); const sharp = view.z * (devicePixelRatio || 1) * ROW_H > THUMB_H * 1.25;
  let added = 0;
  for (const h of world.querySelectorAll('.thumb')) {
    const r = h.getBoundingClientRect();
    const vis = r.right > vr.left && r.left < vr.right && r.bottom > vr.top && r.top < vr.bottom;
    if (sharp && vis && !h.classList.contains('is-live') && added < 60) { h.append(preview(h._v, ctxOf(h._c), ROW_H)); h.classList.add('is-live'); added++; }
    else if ((!sharp || !vis) && h.classList.contains('is-live')) { h.querySelector('.ad-preview')?.remove(); h.classList.remove('is-live'); }
  }
}

// ---------- build animation (frames land one by one) ----------
function runBuild({ tempo = 35, stopAt = 0 } = {}) {
  const items = [...world.querySelectorAll('.ad-row--wall > *, .ad-row > *')];
  const limit = stopAt ? Math.min(stopAt, items.length) : items.length;
  items.forEach((x) => x.classList.add('is-pending'));
  if (reduceMotion || tempo <= 0) { items.slice(0, limit).forEach((x) => x.classList.remove('is-pending')); return; }
  let k = 0; const t0 = performance.now();
  const step = (t) => { const want = Math.min(limit, Math.floor((t - t0) / tempo) + 1); while (k < want) items[k++].classList.remove('is-pending'); if (k < limit) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// columns of the wall grid, shaped like the visible board (also after a resize)
let wallCount = 0;
function layoutCols() {
  if (!wallCount) return false;
  const vr = viewport.getBoundingClientRect(); if (!vr.width) return false;
  const rowW = 240 + 336 + 236 + 2 * 18, rowH = 420 + 30 + 40, n = wallCount, vw = vr.width, vh = visibleH(vr);
  let cols = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * rowH * vw) / (rowW * vh)))));
  // a small screen cannot show everything at a readable size: fewer columns, scroll up and down instead
  if (Math.min((vw - 48) / (cols * rowW), (vh - 40) / (Math.ceil(n / cols) * rowH)) < WALL_MIN_Z) cols = Math.max(1, Math.min(cols, Math.floor((vw - 48) / (rowW * WALL_MIN_Z))));
  const v = `repeat(${cols}, max-content)`; if (world.style.gridTemplateColumns === v) return false;
  world.style.gridTemplateColumns = v; return true;
}
async function renderBoard() {
  const rounds = S.data.rounds;
  fillSelect(fRound, rounds.map((r) => [r.id, r.id]), S.filter.round, 'All rounds');
  fillSelect(fStatus, STATUSES.map((s) => [s, STATUS_LABEL[s]]), S.filter.status, 'Any status');
  const angles = [...new Set(allConcepts().map((c) => c.brief.meta.angle).filter(Boolean))].sort();
  fillSelect(fAngle, angles.map((a) => [a, a]), S.filter.angle, 'Any angle');
  const shown = rounds.map((r) => ({ ...r, concepts: r.concepts.filter(matches) })).filter((r) => r.concepts.length);
  const nAds = shown.reduce((a, r) => a + r.concepts.length, 0), nVar = shown.reduce((a, r) => a + r.concepts.reduce((b, c) => b + (c.ad?.variants?.length || 0), 0), 0);
  boardHead.brief.textContent = allConcepts().length ? `${nAds} ${nAds === 1 ? 'ad' : 'ads'} and ${nVar} ${nVar === 1 ? 'format' : 'formats'} shown, in ${shown.length} ${shown.length === 1 ? 'round' : 'rounds'}. Click an ad to see it large, then a format to edit it.` : 'No ads yet.';
  await ensureFonts(allConcepts().flatMap((c) => c.ad?.variants || []));
  world.replaceChildren(); wallCount = 0;
  world.classList.add('is-wall'); world.style.gridTemplateColumns = '';
  thumbMode = true;
  if (!allConcepts().length) {
    world.append(el('div', { class: 'empty-board' }, el('h2', {}, 'Your board is empty'),
      el('p', {}, 'Every ad you make lands here, with all its formats side by side. Start with a brief, or let Claude Code write ads into the ads folder (see docs/ad-format.md).'),
      el('div', { class: 'row' }, btn('Write briefs', () => (location.hash = '#briefs'), 'osk-btn--vol'), btn('Set up the brand', () => (location.hash = '#brand')))));
    Object.assign(view, { x: 24, y: 24, z: 1 }); applyView();
    return;
  }
  if (!shown.length) { world.append(el('div', { class: 'empty-board' }, el('h2', {}, 'Nothing matches these filters'), btn('Show everything', () => { S.filter = { round: 'all', status: 'all', angle: 'all', q: '' }; fSearch.value = ''; renderBoard(); }))); Object.assign(view, { x: 24, y: 24, z: 1 }); applyView(); return; }
  // one compact row per ad (brief, 4:5, 9:16), in a grid shaped like the screen
  const list = shown.flatMap((r) => r.concepts);
  wallCount = list.length; layoutCols();
  for (const c of list) {
    const variants = c.ad?.variants || [];
    const card = briefCard(c); card.classList.add('brief-card--wall');
    card.querySelector('.brief-card__id').textContent = `${c.round} · ${c.id.match(/^c\d+/)?.[0] || c.id}`;
    // the demo wall keeps two formats per ad; your own board shows every format the ad has or asks for
    const order = Object.keys(S.config.formats);
    const want = S.demoN ? ['4:5', '9:16'] : [...new Set([...variants.map((v) => v.ratio), ...(Array.isArray(c.brief.meta.formats) && c.brief.meta.formats.length ? c.brief.meta.formats : S.config.defaultFormats)])].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    world.append(el('div', { class: 'ad-row ad-row--wall' }, card, ...want.filter((x) => fmtOf(x)).map((ratio) => frame(c, ratio, variants.find((v) => v.ratio === ratio)))));
  }
  if (B.mode === 'row' && B.row >= 0) requestAnimationFrame(() => showRow(Math.min(B.row, rows().length - 1))); else applyView();
}
async function checkAll() {
  const list = S.data.rounds.flatMap((r) => r.concepts).filter(matches).filter((c) => c.ad?.variants?.length);
  if (!list.length) return toast('Nothing to check yet.', 'info');
  await busy(checkAllBtn, 'Checking…', async () => {
    let fixes = 0, n = 0;
    for (const c of list) for (const v of c.ad.variants) {
      const r = await checkVariant(v, ctxOf(c), { safe: fmtOf(v.ratio)?.safe, ...S.config.qc });
      n++; if (r.verdict === 'FIX') fixes++;
      await post('/api/ad/qc', { round: c.round, concept: c.id, variant: v.id, qc: r });
    }
    await refresh({ quiet: true });
    toast(`${n} formats checked: ${n - fixes} pass, ${fixes} to fix.`, fixes ? 'warn' : 'ok');
  });
}

// ---------- brief drawer ----------
const bd = drawer({ title: 'Brief' });
bd.node.classList.add('brief-drawer');
function promptText(c) { return (c.brief.prompt || '').trim() || [c.brief.visual, 'Photo for a social media ad.'].filter(Boolean).join('\n'); }
async function copyPrompt(c) {
  const t = promptText(c);
  if (!t.trim()) return toast('This brief has no visual direction or image prompt yet.', 'warn');
  const withRule = /no text, letters/i.test(t) ? t : `${t}\n\nImportant: no text, letters, numbers, words, logos, labels with writing, signs or watermarks anywhere in the image.`;
  copy(withRule, 'Image prompt copied. Paste it in ChatGPT or Gemini, then drop the image on the format.');
}
export function openBrief(c) {
  const b = c.brief, m = b.meta;
  const f = {};
  const field = (key, label, val, { area = false, rows = 3, hint } = {}) => {
    const i = area ? el('textarea', { rows, id: `bf-${key}` }) : el('input', { type: 'text', id: `bf-${key}` });
    i.value = val || ''; f[key] = i;
    return el('label', { class: 'field' }, el('span', {}, label), i, hint ? el('small', {}, hint) : null);
  };
  const formats = Object.keys(S.config.formats).map((r) => { const cb = el('input', { type: 'checkbox', value: r }); cb.checked = (Array.isArray(m.formats) ? m.formats : S.config.defaultFormats).includes(r); return el('label', { class: 'check' }, cb, r); });
  const route = el('select', {}, el('option', { value: '' }, 'Use the default from Settings'), el('option', { value: 'openai' }, 'OpenAI gpt-image (ChatGPT)'), el('option', { value: 'google' }, 'Google Nano Banana (Gemini)'), el('option', { value: 'import' }, 'Import an image I made elsewhere'));
  route.value = m.imageModel || '';
  const hooksOut = el('div', { class: 'hook-list' });
  const save = async () => {
    const fields = Object.fromEntries(Object.entries(f).map(([k, i]) => [k, i.value]));
    fields.formats = formats.map((l) => l.querySelector('input')).filter((x) => x.checked).map((x) => x.value);
    fields.imageModel = route.value;
    try { await put('/api/brief', { round: c.round, concept: c.id, fields }); toast('Brief saved', 'ok'); await refresh({ quiet: true }); } catch (e) { toast(e.message, 'warn'); }
  };
  const aiBtns = el('div', { class: 'row' },
    btn('Hook options', async (e) => {
      await busy(e.currentTarget, 'Writing…', async () => {
        try {
          const r = await post('/api/ai/hooks', { round: c.round, concept: c.id });
          hooksOut.replaceChildren(...(r.hooks || []).map((h, i) => el('button', { type: 'button', class: `hook-opt${i === r.pick ? ' is-pick' : ''}`, onclick: () => { f.hook.value = h.text; if (h.subtext) f.subtext.value = h.subtext; toast('Hook placed in the brief. Save to keep it.', 'info'); } },
            el('b', {}, h.text), h.subtext ? el('span', {}, h.subtext) : null, el('small', {}, h.type + (i === r.pick ? ' · test first' : '')))));
        } catch (er) { toast(aiError(er), 'warn'); }
      });
    }, 'osk-btn--klein'),
    btn('Clean up copy', async (e) => {
      await busy(e.currentTarget, 'Cleaning…', async () => {
        try { for (const k of ['hook', 'subtext', 'hypothesis']) { if (!f[k].value.trim()) continue; const r = await post('/api/ai/cleanup', { text: f[k].value }); f[k].value = r.text; } toast('Copy cleaned up. Save to keep it.', 'ok'); }
        catch (er) { toast(aiError(er), 'warn'); }
      });
    }, 'osk-btn--klein'),
    btn('Write image prompt', async (e) => {
      await busy(e.currentTarget, 'Writing…', async () => {
        try { await save(); const r = await post('/api/ai/prompt', { round: c.round, concept: c.id, ratio: (fields0()[0]) || '4:5' }); f.prompt.value = `## OpenAI gpt-image\n${r.openai}\n\n## Google Nano Banana\n${r.google}`; toast('Prompts written for both image models.', 'ok'); }
        catch (er) { toast(aiError(er), 'warn'); }
      });
    }, 'osk-btn--klein'));
  const fields0 = () => formats.map((l) => l.querySelector('input')).filter((x) => x.checked).map((x) => x.value);
  bd.body.replaceChildren(
    el('p', { class: 'muted' }, `${c.round} / ${c.id}`),
    field('title', 'Title', m.title),
    el('div', { class: 'grid2' }, field('avatar', 'Avatar (who it is for)', m.avatar), field('angle', 'Angle', m.angle)),
    field('hypothesis', 'Hypothesis', b.hypothesis, { area: true, rows: 3, hint: 'We believe [who] will respond to [what], because [why].' }),
    field('hook', 'Hook (headline on the image)', b.hook),
    hooksOut,
    field('subtext', 'Subtext', b.subtext),
    field('cta', 'CTA', b.cta),
    aiBtns,
    field('visual', 'Visual direction', b.visual, { area: true, rows: 3 }),
    field('prompt', 'Image prompt', b.prompt, { area: true, rows: 6, hint: 'Always without text in the image. Copy it into ChatGPT or Gemini, or generate from the editor.' }),
    el('div', { class: 'row' }, btn('Copy image prompt', () => copyPrompt({ brief: { ...b, prompt: f.prompt.value, visual: f.visual.value } }), 'osk-btn--klein')),
    el('div', { class: 'field' }, el('span', {}, 'Formats'), el('div', { class: 'row' }, ...formats)),
    el('label', { class: 'field' }, el('span', {}, 'Image route'), route),
    field('notes', 'Notes', b.notes, { area: true, rows: 2 }),
    el('div', { class: 'row drawer-actions' }, btn('Save brief', save, 'osk-btn--vol'),
      c.ad ? btn('Open editor', () => { bd.close(); editor.open(c, c.ad.variants?.[0]?.id); }) : btn('Build ad', async (e) => { await save(); const fresh = findConcept(c.round, c.id) || c; await busy(e.currentTarget, 'Building…', async () => { try { await buildAd(fresh); await refresh({ quiet: true }); bd.close(); } catch (er) { toast(er.message, 'warn'); } }); }),
      btn('Archive', async () => { if (!confirm('Move this ad to the archive folder of its round? Nothing is deleted.')) return; try { await post('/api/concept/archive', { round: c.round, concept: c.id }); bd.close(); await refresh({ quiet: true }); toast('Moved to the archive folder.', 'ok'); } catch (e) { toast(e.message, 'warn'); } }, 'osk-btn--klein ghost')),
  );
  bd.open(m.title || c.id);
}

// =====================================================================
// Briefs: the concept matrix
// =====================================================================
const briefsHead = osHead('briefs', 'Briefs', 'who, why and what to say', 'Pick avatars and angles. Each cell becomes one concept with a hypothesis and a hook.');
const roundIn = el('input', { type: 'text', placeholder: 'round-01', 'aria-label': 'Round' });
const roundList = el('datalist', { id: 'rounds' }); roundIn.setAttribute('list', 'rounds');
const avatarIn = el('input', { type: 'text', placeholder: 'Add an avatar, for example: busy parent who commutes' });
const angleIn = el('input', { type: 'text', placeholder: 'Add an angle' });
const avatarChips = el('div', { class: 'chips' }), angleChips = el('div', { class: 'chips' });
const matrixEl = el('div', { class: 'matrix' });
const noteIn = el('textarea', { rows: 2, placeholder: 'Optional: what this round is about (offer, season, product). Claude only uses what you write here and in the Brand screen.' });
const fmtChecks = el('div', { class: 'row' });
const routeSel = el('select', {}, el('option', { value: '' }, 'Default from Settings'), el('option', { value: 'openai' }, 'OpenAI gpt-image'), el('option', { value: 'google' }, 'Google Nano Banana'), el('option', { value: 'import' }, 'Import'));
const roundBriefs = el('div', { class: 'brief-grid' });
const picked = new Set();
const writeBtn = btn('Write briefs', () => writeBriefs(), 'osk-btn--vol');
const handBtn = btn('Add brief by hand', async () => {
  const round = roundIn.value.trim() || 'round-01';
  try { const c = await post('/api/concept', { round, title: 'New ad', formats: checkedFormats() }); await refresh({ quiet: true }); openBrief(findConcept(round, c.id) || c); } catch (e) { toast(e.message, 'warn'); }
});
const checkedFormats = () => [...fmtChecks.querySelectorAll('input:checked')].map((x) => x.value);
briefsHead.acts.append(handBtn);
screen('briefs', briefsHead,
  el('div', { class: 'briefs-grid' },
    el('section', { class: 'osk-panel pad' },
      el('h2', { class: 'h2' }, 'Concept matrix'),
      el('div', { class: 'grid2' }, el('label', { class: 'field' }, el('span', {}, 'Round'), roundIn, roundList), el('label', { class: 'field' }, el('span', {}, 'Image route for these ads'), routeSel)),
      el('div', { class: 'field' }, el('span', {}, 'Formats'), fmtChecks),
      el('div', { class: 'field' }, el('span', {}, 'Avatars'), avatarChips, avatarIn),
      el('div', { class: 'field' }, el('span', {}, 'Angles'), angleChips, angleIn),
      el('p', { class: 'muted' }, 'Click cells to choose which combinations to write. Up to 24 at a time.'),
      matrixEl,
      el('label', { class: 'field' }, el('span', {}, 'Round note'), noteIn),
      el('div', { class: 'row' }, writeBtn, el('span', { class: 'muted pick-count' }))),
    el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Briefs in this round'), roundBriefs)));
const pickCount = () => document.querySelector('.pick-count');
avatarIn.addEventListener('keydown', async (e) => { if (e.key !== 'Enter' || !avatarIn.value.trim()) return; S.config.avatars = [...new Set([...(S.config.avatars || []), avatarIn.value.trim()])]; avatarIn.value = ''; await put('/api/config', { avatars: S.config.avatars }); renderBriefs(); });
angleIn.addEventListener('keydown', async (e) => { if (e.key !== 'Enter' || !angleIn.value.trim()) return; S.config.angles = [...new Set([...(S.config.angles || []), angleIn.value.trim()])]; angleIn.value = ''; await put('/api/config', { angles: S.config.angles }); renderBriefs(); });
roundIn.addEventListener('input', () => renderRoundBriefs());
function chips(box, items, key) {
  box.replaceChildren(...items.map((x) => el('span', { class: 'chip' }, x, el('button', { type: 'button', 'aria-label': `Remove ${x}`, onclick: async () => { S.config[key] = items.filter((y) => y !== x); await put('/api/config', { [key]: S.config[key] }); renderBriefs(); } }, '×'))));
  if (!items.length) box.append(el('span', { class: 'muted' }, key === 'avatars' ? 'No avatars yet. Type one and press Enter.' : 'No angles yet.'));
}
function renderBriefs() {
  const rounds = S.data.rounds.map((r) => r.id);
  roundList.replaceChildren(...rounds.map((r) => el('option', { value: r })));
  if (!roundIn.value) roundIn.value = rounds.at(-1) || 'round-01';
  if (!fmtChecks.children.length) fmtChecks.append(...Object.keys(S.config.formats).map((r) => { const cb = el('input', { type: 'checkbox', value: r }); cb.checked = S.config.defaultFormats.includes(r); return el('label', { class: 'check' }, cb, r); }));
  const avatars = S.config.avatars || [], angles = S.config.angles || [];
  chips(avatarChips, avatars, 'avatars'); chips(angleChips, angles, 'angles');
  matrixEl.replaceChildren();
  if (avatars.length && angles.length) {
    const t = el('table', { class: 'matrix__t' });
    t.append(el('tr', {}, el('th', {}), ...angles.map((a) => el('th', { scope: 'col' }, a))));
    for (const av of avatars) t.append(el('tr', {}, el('th', { scope: 'row' }, av), ...angles.map((an) => {
      const k = `${av}\u0001${an}`;
      const b = el('button', { type: 'button', class: `cell${picked.has(k) ? ' is-on' : ''}`, 'aria-pressed': String(picked.has(k)), 'aria-label': `${av} × ${an}`, onclick: () => { picked.has(k) ? picked.delete(k) : picked.add(k); renderBriefs(); } }, picked.has(k) ? '✓' : '');
      return el('td', {}, b);
    })));
    matrixEl.append(t);
  } else matrixEl.append(el('p', { class: 'muted' }, 'Add at least one avatar and one angle to see the matrix.'));
  const pc = pickCount(); if (pc) pc.textContent = picked.size ? `${picked.size} selected` : '';
  writeBtn.disabled = !picked.size;
  renderRoundBriefs();
}
function renderRoundBriefs() {
  const r = S.data.rounds.find((x) => x.id === roundIn.value.trim());
  roundBriefs.replaceChildren(...(r?.concepts || []).map((c) => briefCard(c)));
  if (!r?.concepts.length) roundBriefs.append(el('p', { class: 'muted' }, 'No briefs in this round yet.'));
}
async function writeBriefs() {
  const round = roundIn.value.trim() || 'round-01';
  if (!hasAI()) return toast('Writing briefs needs Claude. Connect Claude Code or add an API key in Settings, or add a brief by hand.', 'warn', 6000);
  const cells = [...picked].map((k) => { const [avatar, angle] = k.split('\u0001'); return { avatar, angle }; });
  await busy(writeBtn, `Writing ${cells.length}…`, async () => {
    try { const r = await post('/api/ai/matrix', { round, cells, formats: checkedFormats(), note: noteIn.value, imageModel: routeSel.value || undefined }); picked.clear(); await refresh({ quiet: true }); toast(`${r.concepts.length} briefs written in ${round}.`, 'ok'); }
    catch (e) { toast(aiError(e), 'warn', 6000); }
  });
}

// =====================================================================
// Brand
// =====================================================================
const brandHead = osHead('brand', 'Brand', 'what the ads are made of', 'Name a website. Ads OS reads the colours, fonts, logos and product images; Claude writes the voice, offer and products. Everything stays editable.');
const urlIn = el('input', { type: 'url', placeholder: 'https://yourbrand.com', 'aria-label': 'Website' });
const readBtn = btn('Read site', () => readSite(), 'osk-btn--vol');
const brandBody = el('div', { class: 'brand-body' });
screen('brand', brandHead, el('section', { class: 'osk-panel pad brand-url' }, el('label', { class: 'field grow' }, el('span', {}, 'Website'), urlIn), readBtn), brandBody);
async function readSite() {
  if (!urlIn.value.trim()) return toast('Type a web address first.', 'warn');
  await busy(readBtn, 'Reading…', async () => {
    try { const r = await post('/api/brand/fetch', { url: urlIn.value.trim() }); S.brand = r; S.fonts = await registerBrandFonts(r.fonts); renderBrand(); toast(r.note || 'Brand read. Check everything below and correct what is wrong.', r.note ? 'warn' : 'ok', 7000); }
    catch (e) { toast(`Could not read the site: ${e.message}`, 'warn', 6000); }
  });
}
async function uploadFiles(files, q) {
  const out = [];
  for (const f of files) {
    const r = await fetch(`/api/upload?${new URLSearchParams({ ...q, name: f.name })}`, { method: 'POST', body: f });
    const j = await r.json().catch(() => ({})); if (!r.ok) { toast(j.error || 'Upload failed', 'warn'); continue; } out.push(j.file);
  }
  return out;
}
export { uploadFiles };
function assetGrid(title, kind, list, hint) {
  const input = el('input', { type: 'file', multiple: true, accept: kind === 'fonts' ? '.woff2,.woff,.ttf,.otf' : 'image/*', hidden: true });
  input.addEventListener('change', async () => { await uploadFiles([...input.files], { target: 'brand', kind }); await loadBrand(); renderBrand(); });
  const grid = el('div', { class: `asset-grid asset-grid--${kind}` }, ...list.map((f) => el('figure', {},
    kind === 'fonts' ? el('div', { class: 'font-sample', style: { fontFamily: `"${f.split('/').pop().replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}"` } }, 'Aa Bb 123') : el('img', { src: `/ws/intelligence/${f.split('/').map(encodeURIComponent).join('/')}`, alt: '' }),
    el('figcaption', {}, f.split('/').pop(), el('button', { type: 'button', class: 'link', onclick: async () => { await post('/api/brand/archive', { file: f }); await loadBrand(); renderBrand(); } }, 'Archive')))));
  if (!list.length) grid.append(el('p', { class: 'muted' }, hint));
  return el('section', { class: 'osk-panel pad' }, el('div', { class: 'sec-head' }, el('h2', { class: 'h2' }, title), btn('Upload', () => input.click(), 'osk-btn--klein')), grid, input);
}
function renderBrand() {
  const B = S.brand, b = B.brand || {};
  urlIn.value = b.url || urlIn.value;
  const nameIn = el('input', { type: 'text', value: b.name || '' }), sumIn = el('textarea', { rows: 3 }); sumIn.value = b.summary || '';
  const fontSel = el('select', {}, ...brandKit().fonts.map((f) => el('option', { value: f }, f))); fontSel.value = b.adFont || brandKit().font || 'Hanken Grotesk';
  const colours = hexList(b.colours);
  const swatches = el('div', { class: 'swatches' });
  const paintSw = () => swatches.replaceChildren(...colours.map((c, i) => {
    const inp = el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(c) ? c : '#000000', 'aria-label': `Colour ${i + 1}` });
    inp.addEventListener('input', () => { colours[i] = inp.value; lab.textContent = inp.value; });
    const lab = el('code', {}, c);
    return el('div', { class: 'swatch' }, inp, lab, el('button', { type: 'button', class: 'link', onclick: () => { colours.splice(i, 1); paintSw(); } }, 'Remove'));
  }), el('button', { type: 'button', class: 'osk-btn osk-btn--klein', onclick: () => { colours.push('#2F5A46'); paintSw(); } }, 'Add colour'));
  paintSw();
  const md = {}; const mdField = (f, label) => { const t = el('textarea', { rows: 8 }); t.value = B.md[f] || ''; md[f] = t; return el('label', { class: 'field' }, el('span', {}, label), t); };
  const saveBtn = btn('Save brand', async () => {
    try { S.brand = await put('/api/brand', { brand: { name: nameIn.value, summary: sumIn.value, colours, adFont: fontSel.value }, md: Object.fromEntries(Object.entries(md).map(([k, t]) => [k, t.value])) }); toast('Brand saved', 'ok'); }
    catch (e) { toast(e.message, 'warn'); }
  }, 'osk-btn--vol');
  brandBody.replaceChildren(
    el('div', { class: 'brand-cols' },
      el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Identity'),
        el('label', { class: 'field' }, el('span', {}, 'Brand name'), nameIn),
        el('label', { class: 'field' }, el('span', {}, 'In one paragraph'), sumIn),
        el('div', { class: 'field' }, el('span', {}, 'Colours'), swatches),
        el('label', { class: 'field' }, el('span', {}, 'Font for ads'), fontSel, el('small', {}, b.fonts?.length ? `Found on the site: ${b.fonts.join(', ')}. Upload the font file below to use it in ads.` : 'Upload a font file below to use your own font.')),
        b.unknown?.length ? el('div', { class: 'note' }, el('b', {}, 'Not found on the site: '), b.unknown.join('; ')) : null,
        el('div', { class: 'row' }, saveBtn)),
      el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Voice, offer, products, audience'),
        hasAI() || B.md['voice.md'] ? null : el('p', { class: 'muted' }, 'Claude writes these from the site. Without AI you can write them yourself.'),
        mdField('voice.md', 'Voice'), mdField('offer.md', 'Offer'), mdField('products.md', 'Products'), mdField('audience.md', 'Audience'))),
    el('div', { class: 'brand-cols' }, assetGrid('Logos', 'logos', B.logos, 'No logos yet.'), assetGrid('Product images', 'products', B.products, 'No product images yet.')),
    assetGrid('Font files', 'fonts', B.fonts, 'No font files yet. The included fonts (Hanken Grotesk, Newsreader) and system fonts always work.'));
}

// =====================================================================
// Tests: status per ad
// =====================================================================
const testsHead = osHead('tests', 'Tests', 'what runs, what wins', 'Set the status of each ad as it moves from draft to live. Ads OS does not connect to an ad account: you set the status yourself.');
const testsRound = el('select', { 'aria-label': 'Round' });
const testsTiles = el('div', { class: 'tiles' });
const testsTable = el('div', { class: 'tests-table' });
testsRound.addEventListener('change', () => renderTests());
screen('tests', testsHead, testsTiles, el('div', { class: 'row' }, testsRound), testsTable);
function renderTests() {
  fillSelect(testsRound, S.data.rounds.map((r) => [r.id, r.id]), testsRound.value || 'all', 'All rounds');
  const list = allConcepts().filter((c) => testsRound.value === 'all' || c.round === testsRound.value);
  testsTiles.replaceChildren(...STATUSES.map((s) => el('div', { class: `tile tile--${s}` }, el('b', {}, String(list.filter((c) => c.status === s).length)), el('span', {}, STATUS_LABEL[s]))));
  if (!list.length) { testsTable.replaceChildren(el('p', { class: 'muted' }, 'No ads yet.')); return; }
  const t = el('table', {}, el('thead', {}, el('tr', {}, ...['Ad', 'Hook', 'Angle · avatar', 'Formats', 'Exports', 'Status'].map((h) => el('th', { scope: 'col' }, h)))));
  const tb = el('tbody');
  for (const c of list) {
    const sel = el('select', { 'aria-label': `Status of ${c.id}`, class: `status-sel status-sel--${c.status}` }, ...STATUSES.map((s) => el('option', { value: s }, STATUS_LABEL[s])));
    sel.value = c.status;
    sel.addEventListener('change', async () => { try { await post('/api/ad/status', { round: c.round, concept: c.id, status: sel.value }); await refresh({ quiet: true }); toast(`${c.id}: ${STATUS_LABEL[sel.value]}`, 'ok', 1800); } catch (e) { toast(e.message, 'warn'); } });
    tb.append(el('tr', {},
      el('td', {}, el('button', { type: 'button', class: 'link', onclick: () => openBrief(c) }, `${c.round} / ${c.id.match(/^c\d+/)?.[0] || c.id}`)),
      el('td', { class: 'hook-cell' }, c.brief.hook || el('span', { class: 'muted' }, 'none')),
      el('td', {}, [c.brief.meta.angle, c.brief.meta.avatar].filter(Boolean).join(' · ')),
      el('td', {}, ...(c.ad?.variants || []).map((v) => el('span', { class: 'fmt' }, qcDot(v.qc), v.ratio))),
      el('td', {}, String(c.exports.length)),
      el('td', {}, sel)));
  }
  t.append(tb); testsTable.replaceChildren(t);
}

// =====================================================================
// Settings
// =====================================================================
const setHead = osHead('settings', 'Settings', 'connections and defaults', '');
const setBody = el('div', { class: 'settings' });
screen('settings', setHead, setBody);
function keyField(label, key, isSet, hint) {
  const i = el('input', { type: 'password', placeholder: isSet ? 'Saved. Type a new key to replace it.' : 'Paste your key', autocomplete: 'off' });
  const save = btn('Save key', async () => { try { S.ai = await put('/api/settings', { [key]: i.value }); i.value = ''; paintAI(); renderSettings(); toast('Key saved on this computer.', 'ok'); } catch (e) { toast(e.message, 'warn'); } }, 'osk-btn--klein');
  const clear = isSet ? btn('Remove', async () => { S.ai = await put('/api/settings', { [key]: '' }); paintAI(); renderSettings(); }, 'osk-btn--klein ghost') : null;
  return el('div', { class: 'field' }, el('span', {}, label), el('div', { class: 'row' }, i, save, clear), hint ? el('small', {}, hint) : null);
}
function renderSettings() {
  const a = S.ai;
  const prov = el('select', {}, el('option', { value: 'auto' }, 'Automatic (Claude Code first)'), el('option', { value: 'claude-code' }, 'Claude Code on this computer'), el('option', { value: 'api' }, 'Claude API with my key'));
  prov.value = a.preference || 'auto';
  prov.addEventListener('change', async () => { S.ai = await put('/api/settings', { provider: prov.value }); paintAI(); renderSettings(); });
  const checkOut = el('span', { class: 'muted' });
  const img = el('select', {}, el('option', { value: '' }, 'Ask per ad'), el('option', { value: 'openai' }, 'OpenAI gpt-image (ChatGPT)'), el('option', { value: 'google' }, 'Google Nano Banana (Gemini)'), el('option', { value: 'import' }, 'Import images I make elsewhere'));
  img.value = S.config.imageProvider || '';
  img.addEventListener('change', async () => { S.config = { ...S.config, ...(await put('/api/config', { imageProvider: img.value })) }; toast('Default image route saved.', 'ok'); });
  setBody.replaceChildren(
    el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Appearance'),
      el('p', { class: 'muted' }, `Light is the default. Dark is easier at night. Shortcut: ${THEME_SHORTCUT}. Exports never follow this: an ad looks the same in both.`),
      themeChoice()),
    el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Claude'),
      el('p', { class: 'muted' }, `Claude Code on this computer: ${a.claudeCode ? 'found' : 'not found'}. API key: ${a.apiKeySet ? (a.apiKeyFromEnv ? 'set in the environment' : 'saved') : 'none'}.`),
      el('label', { class: 'field' }, el('span', {}, 'Use'), prov),
      keyField('Anthropic API key', 'apiKey', a.apiKeySet && !a.apiKeyFromEnv, 'Only needed without Claude Code. Billed per use by Anthropic.'),
      el('div', { class: 'row' }, btn('Check connection', async (e) => { await busy(e.currentTarget, 'Checking…', async () => { const r = await post('/api/ai/check'); checkOut.textContent = r.ok ? `Works (${r.provider}, ${(r.ms / 1000).toFixed(1)} s)` : r.error; }); }, 'osk-btn--klein'), checkOut)),
    el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Images'),
      el('p', { class: 'muted' }, 'Two image models, both with your own key, plus importing images you make in the ChatGPT or Gemini app. You can switch per round, per ad and per format. Images never contain text: words are layers.'),
      el('label', { class: 'field' }, el('span', {}, 'Default route'), img),
      keyField('OpenAI API key (gpt-image)', 'openaiKey', a.imageKeys?.openai, 'From platform.openai.com. Billed per image by OpenAI.'),
      keyField('Google Gemini API key (Nano Banana)', 'googleKey', a.imageKeys?.google, 'From aistudio.google.com. Billed per image by Google.')),
    el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Formats and safe zones'),
      el('table', { class: 'plain' }, el('tr', {}, ...['Format', 'Size', 'Safe zone (top, right, bottom, left)'].map((h) => el('th', {}, h))),
        ...Object.entries(S.config.formats).map(([r, f]) => el('tr', {}, el('td', {}, r), el('td', {}, `${f.width} × ${f.height}`), el('td', {}, `${f.safe.top}, ${f.safe.right}, ${f.safe.bottom}, ${f.safe.left} px`)))),
      el('small', {}, 'Change these in config/ads-os.config.json.')),
    el('section', { class: 'osk-panel pad' }, el('h2', { class: 'h2' }, 'Where your ads are'),
      el('p', {}, 'Every ad is a folder in ', el('code', {}, 'ads/<round>/<concept>/'), ' inside the Ads OS folder. The brand is in ', el('code', {}, 'intelligence/'), '. Skills and Claude Code sessions can write there; the Board picks it up.')));
}

// =====================================================================
// first start: setup
// =====================================================================
function wizard() {
  const box = el('div', { class: 'wizard', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Set up Ads OS' });
  let step = 0;
  const steps = [
    () => [el('h2', {}, 'Welcome to ', el('em', {}, 'Ads OS')), el('p', {}, 'One board for every ad you make. Claude writes the briefs and copy, an image model makes the photo without text, and you edit every word as a layer before you export.'),
      el('p', { class: 'muted' }, `Claude: ${S.ai.claudeCode ? 'Claude Code found on this computer.' : S.ai.apiKeySet ? 'API key found.' : 'not connected yet. Install Claude Code and sign in, or add an API key in Settings later.'}`)],
    () => {
      const opts = [['openai', 'OpenAI gpt-image', 'The image model behind ChatGPT. Needs an OpenAI API key.'], ['google', 'Google Nano Banana', 'The Gemini image model. Needs a Gemini API key.'], ['import', 'Import only', 'Make images in the ChatGPT or Gemini app yourself and drop them in. No key needed.']];
      return [el('h2', {}, 'Which image route?'), el('p', { class: 'muted' }, 'No route is better than the others. You can switch per ad or per format later.'),
        el('div', { class: 'choice' }, ...opts.map(([v, t, d]) => el('button', { type: 'button', class: `choice__b${S.config.imageProvider === v ? ' is-on' : ''}`, 'aria-pressed': String(S.config.imageProvider === v), onclick: async () => { S.config = { ...S.config, ...(await put('/api/config', { imageProvider: v })) }; render(); } }, el('b', {}, t), el('span', {}, d))))];
    },
    () => [el('h2', {}, 'Your brand'), el('p', {}, 'Go to Brand and type your website. Ads OS reads colours, fonts, logos and product images, and Claude writes the voice and offer. You can also fill it in yourself.'),
      el('p', { class: 'muted' }, 'Then write briefs, build the ads and edit them on the Board.')],
  ];
  const render = () => {
    const last = step === steps.length - 1;
    box.replaceChildren(el('div', { class: 'wizard__card' }, ...steps[step](),
      el('div', { class: 'row wizard__nav' }, step ? btn('Back', () => { step--; render(); }) : el('span'),
        btn(last ? 'Start' : 'Next', async () => { if (!last) { step++; render(); return; } await put('/api/config', { onboarded: true }); box.remove(); location.hash = '#brand'; }, 'osk-btn--vol'))));
  };
  render(); document.body.append(box); box.querySelector('.osk-btn--vol')?.focus();
}

// ---------- editor ----------
const editor = createEditor({ app, api, put, post, S, toast, btn, busy, aiError, copy, brandKit, newVariant, fmtOf, ratioOfId, refresh: () => refresh({ quiet: true }), findConcept, uploadFiles, copyPrompt, promptText, openBrief });

function renderAll() { renderBriefs(); renderTests(); return renderBoard(); }
app.shell.addEventListener('screen', (e) => { editor.close(); if (e.detail === 'brand') renderBrand(); if (e.detail === 'settings') renderSettings(); if (e.detail === 'board') setTimeout(applyView); });
// ---------- demo wall controls (demo mode only) ----------
async function ensureWall(set) {
  S.demoInfo = await api('/api/demo');
  const want = set || S.demoInfo.set;
  if (set || S.demoInfo.state.set !== want || S.demoInfo.state.total < S.demoInfo.max) {
    toast('Building the demo wall…', 'info', 6000);
    await post('/api/demo/wall', { set: want });
    S.demoInfo = await api('/api/demo');
  }
}
function demoUrl(params) { const q = new URLSearchParams(location.search); for (const [k, v] of Object.entries(params)) v == null ? q.delete(k) : q.set(k, v); return `${location.pathname}?${q}${location.hash}`; }
async function shrink(file) {
  const bm = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bm.width, bm.height));
  const c = el('canvas', { width: Math.round(bm.width * s), height: Math.round(bm.height * s) });
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close?.();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('encode'))), 'image/jpeg', 0.86));
}
async function useImages(files) {
  const imgs = [...files].filter((f) => /^image\/(jpeg|png|webp|gif|avif)$/.test(f.type) || /\.(jpe?g|png|webp|avif)$/i.test(f.name)).slice(0, 300);
  if (!imgs.length) return toast('No images found. Use JPG, PNG or WEBP (HEIC: export as JPG first).', 'warn');
  const { set } = await post('/api/demo/set');
  let ok = 0, skipped = 0;
  for (const f of imgs) {
    try { const b = await shrink(f); const r = await fetch(`/api/demo/image?set=${set}&name=${encodeURIComponent(f.name)}`, { method: 'POST', body: b }); if (!r.ok) throw new Error(); ok++; }
    catch { skipped++; }
    if (ok % 10 === 0) toast(`Images: ${ok} of ${imgs.length}`, 'info', 1200);
  }
  if (!ok) return toast('None of these images could be read.', 'warn');
  await ensureWall(set); thumbCache.clear();
  toast(`${ok} images in the demo${skipped ? `, ${skipped} skipped` : ''}.`, 'ok');
  if (!S.demoN) { location.href = demoUrl({ demo: 120, build: 1 }); return; }
  await refresh({ quiet: true }); requestAnimationFrame(() => { fit(); runBuild({ tempo: 25 }); });
}
if (S.config.demo) {
  const pickFiles = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: (e) => useImages(e.target.files) });
  const pickDir = el('input', { type: 'file', multiple: true, webkitdirectory: true, hidden: true, onchange: (e) => useImages(e.target.files) });
  const count = el('select', { 'aria-label': 'Ads on the wall', onchange: (e) => { location.href = demoUrl({ demo: e.target.value }); } },
    ...[20, 60, 120, 200].map((n) => el('option', { value: n, selected: n === S.demoN }, `${n} ads`)));
  demoBar.append(
    S.demoN ? count : el('a', { class: 'demo-bar__link', href: demoUrl({ demo: 120, build: 1 }) }, 'Open the demo wall'),
    btn('Choose images', () => pickFiles.click(), 'osk-btn--klein'), btn('Choose folder', () => pickDir.click(), 'osk-btn--klein'),
    S.demoN ? btn('Placeholders', async () => { await ensureWall('placeholders'); thumbCache.clear(); await refresh({ quiet: true }); requestAnimationFrame(fit); }, 'osk-btn--klein') : '',
    S.demoN ? btn('Replay build', () => { fit(); runBuild({ tempo: Number(QS.get('tempo')) || 25 }); }, 'osk-btn--klein') : '',
    pickFiles, pickDir);
  // drop images or a folder's files on the board
  viewport.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); viewport.classList.add('is-drop'); } });
  viewport.addEventListener('dragleave', () => viewport.classList.remove('is-drop'));
  viewport.addEventListener('drop', (e) => { e.preventDefault(); viewport.classList.remove('is-drop'); if (e.dataTransfer?.files?.length) useImages(e.dataTransfer.files); });
}
// film mode (demo only): the board alone, full screen, for recordings
if (S.config.demo && S.demoN && QS.get('film') === '1') document.body.classList.add('is-film');
if (S.config.demo && QS.has('fps')) {
  window.__board = { view, applyView, fit, showRow, state: B };
  const meter = el('div', { class: 'fps-meter' }, '-- fps'); document.body.append(meter);
  let n = 0, t0 = performance.now(); const tick = (t) => { n++; if (t - t0 >= 1000) { meter.textContent = `${Math.round((n * 1000) / (t - t0))} fps`; window.__fps = Math.round((n * 1000) / (t - t0)); n = 0; t0 = t; } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}

if (S.config.demo) { try { await ensureWall(); } catch (e) { toast(e.message, 'warn'); } }
await refresh({ quiet: true });
renderBrand(); renderSettings();
app.go(location.hash.slice(1) || 'board');
requestAnimationFrame(() => {
  if (allConcepts().length) fit();
  if (S.demoN && QS.has('build')) runBuild({ tempo: QS.has('tempo') ? Number(QS.get('tempo')) : 35, stopAt: Number(QS.get('stopAt')) || 0 });
});
if (!S.config.onboarded && !S.config.demo) wizard();
export { PRESETS, layerId };
