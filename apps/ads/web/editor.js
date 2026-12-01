// Ads OS, editor. Opens one ad over the Board, inside the same app shell.
// Layers in the middle (HTML/CSS, the same layout engine as the export), the layer list on the left, properties on
// the right. Drag to move, corner handles to resize (Shift on a text layer scales the font), double-click a text to
// type in it. Undo and redo, save (raises rev), save a version, export PNG per format or a zip of all formats.
import { el } from '/kit/kit.js';
import { renderDom, renderCanvas, layoutText, layerHeight, fontOf, ensureFonts, checkVariant, srcUrl, sorted, BUILTIN_FONTS } from '/render.js';
import { PRESETS, THEMES, layerId } from '/layouts.js';
import { zip, canvasBytes, download } from '/export.js';

const ROLES = ['headline', 'subhead', 'cta', 'body', 'offer', 'proof', 'disclaimer', 'background'];
const WEIGHTS = [300, 400, 500, 600, 700, 800, 900];
const clone = (x) => JSON.parse(JSON.stringify(x));
const round = (n) => Math.round(n);

export function createEditor(env) {
  const { app, put, post, S, toast, btn, busy, aiError, copy, brandKit, newVariant, fmtOf, ratioOfId, refresh, findConcept, uploadFiles, copyPrompt, promptText } = env;
  let c = null, ad = null, vid = null, sel = null, scale = 1, dirty = false, baseRev = null;
  let hist = [], fut = [], showSafe = true;

  const node = el('div', { class: 'editor', hidden: true, role: 'region', 'aria-label': 'Editor' });
  const title = el('h2', { class: 'editor__title' });
  const tabs = el('div', { class: 'editor__tabs', role: 'tablist' });
  const saveState = el('span', { class: 'save-state' });
  const presetSel = el('select', { 'aria-label': 'Layout' }, el('option', { value: '' }, 'Layout…'), ...PRESETS.map((p) => el('option', { value: p.id }, p.label)));
  const themeSel = el('select', { 'aria-label': 'Text colour' }, ...THEMES.map((t) => el('option', { value: t.id }, t.label)));
  const undoB = btn('Undo', () => undo(), 'osk-btn--klein'), redoB = btn('Redo', () => redo(), 'osk-btn--klein');
  const saveB = btn('Save', () => save(), 'osk-btn--vol osk-btn--klein');
  const top = el('header', { class: 'editor__top' },
    btn('← Board', () => close(), 'osk-btn--klein'), title, tabs,
    el('div', { class: 'editor__acts' }, undoB, redoB, presetSel, themeSel,
      btn('Check', () => runCheck(), 'osk-btn--klein'), btn('Save version', () => saveVersion(), 'osk-btn--klein'),
      btn('Export PNG', () => exportOne(), 'osk-btn--klein'), btn('Export all (zip)', () => exportAll(), 'osk-btn--klein'), saveState, saveB));
  const layersEl = el('div', { class: 'layers' });
  const addMenu = el('select', { 'aria-label': 'Add layer' }, el('option', { value: '' }, '+ Add layer'), ...[['text', 'Text'], ['cta', 'CTA button'], ['badge', 'Badge'], ['shape', 'Shape'], ['fade', 'Fade (readability)'], ['logo', 'Logo'], ['image', 'Image']].map(([v, l]) => el('option', { value: v }, l)));
  addMenu.addEventListener('change', () => { if (addMenu.value) addLayer(addMenu.value); addMenu.value = ''; });
  const safeCb = el('input', { type: 'checkbox', checked: true }); safeCb.addEventListener('change', () => { showSafe = safeCb.checked; paint(); });
  const left = el('aside', { class: 'editor__left' }, el('div', { class: 'sec-head' }, el('h3', {}, 'Layers'), addMenu), layersEl, el('label', { class: 'check' }, safeCb, 'Show safe zone'));
  const stageWrap = el('div', { class: 'editor__stage' });
  const stage = el('div', { class: 'stage' }); stageWrap.append(stage);
  const props = el('aside', { class: 'editor__right' });
  node.append(top, el('div', { class: 'editor__body' }, left, stageWrap, props));
  app.main.append(node);

  const V = () => ad?.variants.find((v) => v.id === vid);
  const L = () => V()?.layers.find((l) => l.id === sel);
  const ctx = () => ({ round: c.round, concept: c.id });
  const fmt = () => fmtOf(V().ratio) || { safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const setDirty = (d) => { dirty = d; saveState.textContent = d ? 'Unsaved changes' : `Saved · rev ${ad?.rev ?? 0}`; saveState.classList.toggle('is-dirty', d); };

  // ---------- history ----------
  function commit() { hist.push(JSON.stringify(ad)); if (hist.length > 120) hist.shift(); fut = []; setDirty(true); paintButtons(); }
  function snapshot() { return JSON.stringify(ad); }
  let pendingSnap = null, pendingTimer = null;
  function change(fn, { soft = false } = {}) { // soft: typing in a field, grouped into one undo step
    if (soft) { if (!pendingSnap) pendingSnap = snapshot(); fn(); clearTimeout(pendingTimer); pendingTimer = setTimeout(() => { hist.push(pendingSnap); pendingSnap = null; fut = []; paintButtons(); }, 500); setDirty(true); paint({ keepProps: true }); return; }
    const before = snapshot(); fn(); hist.push(before); if (hist.length > 120) hist.shift(); fut = []; setDirty(true); paint(); paintButtons();
  }
  function undo() { if (!hist.length) return; fut.push(snapshot()); ad = JSON.parse(hist.pop()); if (!V()) vid = ad.variants[0]?.id; if (!L()) sel = null; setDirty(true); paint(); paintButtons(); }
  function redo() { if (!fut.length) return; hist.push(snapshot()); ad = JSON.parse(fut.pop()); if (!L()) sel = null; setDirty(true); paint(); paintButtons(); }
  const paintButtons = () => { undoB.disabled = !hist.length; redoB.disabled = !fut.length; };

  // ---------- open / close ----------
  async function open(concept, variantId) {
    c = concept; ad = clone(concept.ad); baseRev = ad.rev ?? 0; vid = ad.variants.find((v) => v.id === variantId)?.id || ad.variants[0]?.id; sel = null; hist = []; fut = [];
    if (!vid) return toast('This ad has no formats yet. Build it from the Board first.', 'warn');
    await ensureFonts(ad.variants);
    node.hidden = false; document.body.classList.add('editing');
    setDirty(false); paint(); paintButtons();
  }
  function close() {
    if (node.hidden) return;
    if (dirty && !confirm('You have unsaved changes. Close the editor anyway?')) return;
    node.hidden = true; document.body.classList.remove('editing'); c = null; ad = null; refresh();
  }
  const isOpen = () => !node.hidden;
  addEventListener('beforeunload', (e) => { if (isOpen() && dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- paint ----------
  function fitScale() { const r = stageWrap.getBoundingClientRect(); const v = V(); return Math.max(0.05, Math.min((r.width - 48) / v.width, (r.height - 48) / v.height, 1)); }
  function paint({ keepProps = false } = {}) {
    if (!ad) return;
    const v = V();
    title.textContent = `${c.brief.meta.title || c.id}`;
    tabs.replaceChildren(...ad.variants.map((x) => el('button', { type: 'button', role: 'tab', class: `tab${x.id === vid ? ' is-on' : ''}`, 'aria-selected': String(x.id === vid), onclick: () => { vid = x.id; sel = null; paint(); } }, x.ratio)),
      ...Object.keys(S.config.formats).filter((r) => !ad.variants.some((x) => x.ratio === r)).map((r) => el('button', { type: 'button', class: 'tab tab--add', title: `Add ${r}`, onclick: () => addFormat(r) }, `+ ${r}`)));
    themeSel.value = v.theme || 'light-text';
    paintStage(); paintLayers(); if (!keepProps || !props.contains(document.activeElement)) paintProps();
  }
  function paintStage() {
    const v = V(); scale = fitScale();
    const dom = renderDom(v, ctx(), { editing: true });
    dom.style.transform = `scale(${scale})`;
    const holder = el('div', { class: 'stage__holder', style: { width: `${v.width * scale}px`, height: `${v.height * scale}px` } }, dom);
    if (showSafe) { const s = fmt().safe; dom.append(el('div', { class: 'safe', style: { left: `${s.left}px`, top: `${s.top}px`, right: `${s.right}px`, bottom: `${s.bottom}px` } })); }
    const l = L();
    if (l) {
      const h = layerHeight(l);
      const hs = 12 / scale;
      const box = el('div', { class: 'sel', style: { left: `${l.x}px`, top: `${l.y}px`, width: `${l.w}px`, height: `${h}px`, borderWidth: `${1.5 / scale}px` } },
        ...['nw', 'ne', 'sw', 'se'].map((k) => el('i', { class: `h h--${k}`, 'data-h': k, style: { width: `${hs}px`, height: `${hs}px`, margin: `${-hs / 2}px` } })));
      dom.append(box);
    }
    stage.replaceChildren(holder);
    dom.addEventListener('pointerdown', onDown);
  }
  addEventListener('resize', () => { if (isOpen()) paintStage(); });

  function paintLayers() {
    const v = V();
    layersEl.replaceChildren(...sorted(v.layers).reverse().map((l) => el('div', { class: `layer-row${l.id === sel ? ' is-on' : ''}`, onclick: () => { sel = l.id; paint(); } },
      el('span', { class: `layer-ic layer-ic--${l.type}` }),
      el('span', { class: 'layer-name' }, l.name || (l.text ? String(l.text).slice(0, 24) : l.type)),
      el('button', { type: 'button', class: 'mini', title: l.hidden ? 'Show' : 'Hide', 'aria-label': l.hidden ? 'Show layer' : 'Hide layer', onclick: (e) => { e.stopPropagation(); change(() => { l.hidden = !l.hidden; }); } }, l.hidden ? '○' : '●'),
      el('button', { type: 'button', class: 'mini', title: l.locked ? 'Unlock' : 'Lock', 'aria-label': l.locked ? 'Unlock layer' : 'Lock layer', onclick: (e) => { e.stopPropagation(); change(() => { l.locked = !l.locked; }); } }, l.locked ? '▣' : '□'))));
  }

  // ---------- pointer: select, drag, resize ----------
  let drag = null, lastDown = { id: null, t: 0 };
  function onDown(e) {
    if (e.target.isContentEditable) return;
    const v = V(); const h = e.target.dataset?.h;
    if (h && L()) { startDrag(e, 'resize', h); return; }
    const hit = e.target.closest('.ad-layer');
    if (!hit) { sel = null; paint(); return; }
    const l = v.layers.find((x) => x.id === hit.dataset.id);
    if (!l) return;
    const now = Date.now(), dbl = lastDown.id === l.id && now - lastDown.t < 450; lastDown = { id: l.id, t: now };
    if (dbl && (l.type === 'text' || l.type === 'badge')) { e.preventDefault(); sel = l.id; paint(); startInline(l); return; }
    if (sel !== l.id) { sel = l.id; paint(); }
    if (!l.locked) startDrag(e, 'move');
  }
  function startDrag(e, mode, handle) {
    const l = L(); if (!l) return;
    e.preventDefault();
    drag = { mode, handle, x0: e.clientX, y0: e.clientY, start: { x: l.x, y: l.y, w: l.w, h: layerHeight(l), size: fontOf(l).size, hSet: l.h }, before: snapshot(), moved: false };
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp, { once: true });
  }
  function snap(val, targets, tol) { for (const t of targets) if (Math.abs(val - t) <= tol) return t; return val; }
  function onMove(e) {
    const l = L(); if (!l || !drag) return;
    const dx = (e.clientX - drag.x0) / scale, dy = (e.clientY - drag.y0) / scale, st = drag.start, v = V(), s = fmt().safe, tol = 8 / scale;
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true;
    if (drag.mode === 'move') {
      let x = st.x + dx, y = st.y + dy;
      x = snap(x, [s.left, (v.width - st.w) / 2, v.width - s.right - st.w, 0, v.width - st.w], tol);
      y = snap(y, [s.top, (v.height - st.h) / 2, v.height - s.bottom - st.h, 0, v.height - st.h], tol);
      l.x = round(x); l.y = round(y);
    } else {
      const k = drag.handle; let { x, y, w, h } = st;
      if (k.includes('e')) w = st.w + dx; if (k.includes('s')) h = st.h + dy;
      if (k.includes('w')) { w = st.w - dx; x = st.x + dx; } if (k.includes('n')) { h = st.h - dy; y = st.y + dy; }
      w = Math.max(20, w); h = Math.max(20, h);
      if (l.type === 'text') {
        if (e.shiftKey) { const f = w / st.w; l.font = { ...fontOf(l), size: Math.max(10, round(st.size * f)) }; }
        if (st.hSet || k.includes('n') || k.includes('s')) l.h = round(h);
      } else l.h = round(h);
      l.x = round(x); l.y = round(y); l.w = round(w);
    }
    paintStage();
  }
  function onUp() {
    removeEventListener('pointermove', onMove);
    if (drag?.moved) { hist.push(drag.before); fut = []; setDirty(true); paintButtons(); paintProps(); }
    drag = null;
  }
  // ---------- inline text editing ----------
  function startInline(l) {
    const hit = stage.querySelector(`.ad-layer[data-id="${CSS.escape(l.id)}"]`); if (!hit) return;
    const f = fontOf(l);
    const ed = el('div', { class: 'inline-edit', contenteditable: 'plaintext-only', spellcheck: 'true' });
    ed.textContent = l.text || '';
    Object.assign(ed.style, { font: hit.style.font, letterSpacing: hit.style.letterSpacing, color: l.color, textAlign: l.type === 'badge' ? 'center' : (l.align || 'left'), lineHeight: `${f.size * f.lineHeight}px`, padding: hit.style.padding, textTransform: f.transform === 'uppercase' ? 'uppercase' : 'none' });
    hit.replaceChildren(ed); hit.classList.add('is-editing');
    ed.focus(); const selAll = () => { const r = document.createRange(); r.selectNodeContents(ed); const g = document.getSelection(); g.removeAllRanges(); g.addRange(r); }; selAll(); addEventListener('pointerup', () => setTimeout(selAll, 0), { once: true }); setTimeout(selAll, 250);
    const done = (keep) => { const t = ed.innerText.replace(/\n$/, ''); ed.remove(); if (keep && t !== l.text) change(() => { l.text = t.replace(/\s*\u2014\s*/g, ', '); }); else paint(); };
    ed.addEventListener('blur', () => done(true), { once: true });
    ed.addEventListener('keydown', (k) => { if (k.key === 'Escape') { k.preventDefault(); ed.blur(); } if (k.key === 'Enter' && (k.metaKey || k.ctrlKey)) { k.preventDefault(); ed.blur(); } k.stopPropagation(); });
  }

  // ---------- keyboard ----------
  addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); return; }
    if (typing) return;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && e.key.toLowerCase() === 'd' && L()) { e.preventDefault(); duplicate(); return; }
    const l = L(); if (!l) return;
    if (e.key === 'Escape') { sel = null; paint(); }
    if ((e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); removeLayer(); }
    const step = e.shiftKey ? 10 : 1;
    const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (mv && !l.locked) { e.preventDefault(); change(() => { l.x += mv[0]; l.y += mv[1]; }, { soft: true }); }
  });

  // ---------- layers ----------
  function nextZ() { return Math.max(0, ...V().layers.map((l) => l.z ?? 0)) + 1; }
  function addLayer(kind) {
    const v = V(), s = fmt().safe, kit = brandKit(), fam = kit.font || 'Hanken Grotesk', accent = kit.colours[0] || '#2F5A46';
    const base = { id: layerId(kind), z: nextZ(), opacity: 1 };
    const L0 = {
      text: { type: 'text', role: 'body', name: 'Text', x: s.left, y: Math.round(v.height / 2), w: v.width - s.left - s.right, text: 'New text', color: '#FFFFFF', align: 'left', maxLines: 3, font: { family: fam, weight: 600, size: 56, lineHeight: 1.1 } },
      cta: { type: 'badge', role: 'cta', name: 'CTA', x: s.left, y: v.height - s.bottom - 88, w: 320, h: 88, text: 'Shop now', fill: accent, color: '#FFFFFF', radius: 44, font: { family: fam, weight: 600, size: 34 } },
      badge: { type: 'badge', role: 'offer', name: 'Badge', x: v.width - s.right - 220, y: s.top, w: 220, h: 220, text: 'New', fill: accent, color: '#FFFFFF', radius: 110, font: { family: fam, weight: 700, size: 52 } },
      shape: { type: 'shape', name: 'Shape', shape: 'rect', x: s.left, y: s.top, w: 300, h: 200, fill: '#FFFEFB', radius: 24 },
      fade: { type: 'shape', name: 'Fade', shape: 'rect', x: 0, y: Math.round(v.height * 0.45), w: v.width, h: Math.round(v.height * 0.55), fill: { type: 'linear', angle: 180, stops: [['#14110E00', 0], ['#14110ECC', 1]] } },
      logo: { type: 'logo', name: 'Logo', x: s.left, y: s.top, w: 180, h: 56, src: kit.logo || '', fit: 'contain', focus: [0, 0.5] },
      image: { type: 'image', name: 'Image', x: s.left, y: s.top, w: 400, h: 400, src: c.images[0] || '', fit: 'cover', focus: [0.5, 0.5], radius: 0 },
    }[kind];
    change(() => { v.layers.push({ ...base, ...L0 }); sel = base.id; });
  }
  function removeLayer() { const v = V(); const l = L(); if (!l) return; change(() => { v.layers = v.layers.filter((x) => x.id !== l.id); sel = null; }); }
  function duplicate() { const v = V(); const l = L(); if (!l) return; const n = { ...clone(l), id: layerId(l.type), name: `${l.name || l.type} copy`, x: l.x + 24, y: l.y + 24, z: nextZ() }; change(() => { v.layers.push(n); sel = n.id; }); }
  function zMove(dir) { const v = V(), l = L(); if (!l) return; const list = sorted(v.layers); const i = list.indexOf(l); const j = i + dir; if (j < 0 || j >= list.length) return; change(() => { const o = list[j]; const zl = l.z ?? 0, zo = o.z ?? 0; l.z = zo; o.z = zl === zo ? zo - dir : zl; }); }
  function addFormat(ratio) {
    const from = V();
    const nv = newVariant({ ...c, ad }, ratio, { preset: from?.preset || 'bottom-stack', theme: from?.theme || 'light-text', keep: from?.layers });
    change(() => { ad.variants.push(nv); vid = nv.id; sel = null; });
    toast(`${ratio} added from the ${from.ratio} layers. Check the photo crop and the safe zone.`, 'info');
  }
  presetSel.addEventListener('change', () => {
    const p = presetSel.value; presetSel.value = ''; if (!p) return;
    const v = V(); const nv = newVariant({ ...c, ad }, v.ratio, { preset: p, theme: themeSel.value, keep: v.layers });
    // keep layers the preset does not make (extra badges, images)
    const made = new Set(nv.layers.map((l) => l.role || l.id));
    const extra = v.layers.filter((l) => !['photo', 'fade', 'card', 'panel', 'headline', 'subhead', 'cta', 'logo', 'sample'].includes(l.id) && !made.has(l.role));
    change(() => { Object.assign(v, { ...nv, layers: [...nv.layers, ...extra], qc: v.qc }); sel = null; });
  });
  themeSel.addEventListener('change', () => { const v = V(); const nv = newVariant({ ...c, ad }, v.ratio, { preset: v.preset || 'bottom-stack', theme: themeSel.value, keep: v.layers }); const extra = v.layers.filter((l) => !['photo', 'fade', 'card', 'panel', 'headline', 'subhead', 'cta', 'logo', 'sample'].includes(l.id)); change(() => { Object.assign(v, { ...nv, layers: [...nv.layers, ...extra], qc: v.qc }); }); });

  // ---------- properties ----------
  const row = (...k) => el('div', { class: 'prow' }, ...k);
  const lab = (t, input) => el('label', { class: 'pf' }, el('span', {}, t), input);
  function num(l, key, { min, max, step = 1, get, set } = {}) {
    const i = el('input', { type: 'number', step, min, max, value: get ? get() : l[key] ?? '' });
    i.addEventListener('input', () => { const n = Number(i.value); if (i.value === '' || Number.isNaN(n)) return; change(() => (set ? set(n) : (l[key] = n)), { soft: true }); });
    return i;
  }
  function colour(get, set, allowNone = false) {
    const kit = brandKit();
    const val = get() || '';
    const pick = el('input', { type: 'color', value: /^#[0-9a-f]{6}/i.test(val) ? val.slice(0, 7) : '#000000' });
    const hex = el('input', { type: 'text', value: val, class: 'hex', 'aria-label': 'Colour code' });
    pick.addEventListener('input', () => { const a = (hex.value.match(/^#[0-9a-f]{6}([0-9a-f]{2})$/i) || [])[1] || ''; hex.value = pick.value + a; change(() => set(hex.value), { soft: true }); });
    hex.addEventListener('change', () => { if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex.value) || (allowNone && !hex.value)) change(() => set(hex.value || undefined)); });
    const sw = [...kit.colours, '#FFFFFF', '#221D17', '#FFFEFB'].slice(0, 10).map((x) => el('button', { type: 'button', class: 'sw', style: { background: x }, title: x, 'aria-label': `Use ${x}`, onclick: () => change(() => set(x)) }));
    return el('div', { class: 'colour' }, el('div', { class: 'prow' }, pick, hex), el('div', { class: 'sws' }, ...sw, allowNone ? el('button', { type: 'button', class: 'sw sw--none', title: 'None', 'aria-label': 'No colour', onclick: () => change(() => set(undefined)) }) : null));
  }
  function fontFields(l) {
    const f = fontOf(l), kit = brandKit();
    const fam = el('select', {}, ...[...new Set([...kit.fonts, f.family])].map((x) => el('option', { value: x }, x))); fam.value = f.family;
    fam.addEventListener('change', async () => { change(() => { l.font = { ...fontOf(l), family: fam.value }; }); await ensureFonts([V()]); paint(); });
    const wt = el('select', {}, ...WEIGHTS.map((w) => el('option', { value: w }, String(w)))); wt.value = String(f.weight);
    wt.addEventListener('change', async () => { change(() => { l.font = { ...fontOf(l), weight: Number(wt.value) }; }); await ensureFonts([V()]); paint(); });
    const it = el('input', { type: 'checkbox', checked: f.style === 'italic' }); it.addEventListener('change', async () => { change(() => { l.font = { ...fontOf(l), style: it.checked ? 'italic' : 'normal' }; }); await ensureFonts([V()]); paint(); });
    const up = el('input', { type: 'checkbox', checked: f.transform === 'uppercase' }); up.addEventListener('change', () => change(() => { l.font = { ...fontOf(l), transform: up.checked ? 'uppercase' : 'none' }; }));
    const fset = (k) => (n) => { l.font = { ...fontOf(l), [k]: n }; };
    return [lab('Font', fam), row(lab('Weight', wt), lab('Size', num(l, null, { min: 8, get: () => f.size, set: fset('size') }))),
      row(lab('Line height', num(l, null, { step: 0.02, min: 0.6, get: () => f.lineHeight, set: fset('lineHeight') })), lab('Spacing', num(l, null, { step: 0.5, get: () => f.letterSpacing, set: fset('letterSpacing') }))),
      row(el('label', { class: 'check' }, it, 'Italic'), el('label', { class: 'check' }, up, 'Uppercase'))];
  }
  function imagePicker(l) {
    const kit = S.brand;
    const choices = [...c.images.map((x) => ({ src: x, url: srcUrl(x, ctx()) })), ...(l.type === 'logo' ? kit.logos : kit.products).map((x) => ({ src: `brand:${x}`, url: srcUrl(`brand:${x}`, ctx()) }))];
    const grid = el('div', { class: 'thumbs' }, ...choices.map((x) => el('button', { type: 'button', class: `thumb${l.src === x.src ? ' is-on' : ''}`, title: x.src, onclick: () => change(() => { l.src = x.src; }) }, el('img', { src: x.url, alt: '' }))));
    if (!choices.length) grid.append(el('p', { class: 'muted' }, l.type === 'logo' ? 'No logos yet. Add them in Brand.' : 'No images yet. Upload one, drop one on the canvas, or generate one.'));
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true });
    file.addEventListener('change', async () => { const [f] = await uploadFiles([...file.files], { round: c.round, concept: c.id }); if (f) { await reloadImages(); change(() => { l.src = f; }); } });
    return [grid, row(btn('Upload', () => file.click(), 'osk-btn--klein'), file)];
  }
  async function reloadImages() { const fresh = await env.api(`/api/concept?round=${c.round}&concept=${c.id}`); c.images = fresh.images; c.brief = fresh.brief; }

  function imageGen() {
    const v = V();
    const route = v.imageModel || c.brief.meta.imageModel || S.config.imageProvider || '';
    const sel2 = el('select', {}, el('option', { value: 'openai' }, 'OpenAI gpt-image'), el('option', { value: 'google' }, 'Google Nano Banana'), el('option', { value: 'import' }, 'Import (no key)'));
    sel2.value = route || 'import';
    sel2.addEventListener('change', () => change(() => { v.imageModel = sel2.value; }));
    const keys = S.ai.imageKeys || {};
    const gen = btn('Generate photo', async (e) => {
      const provider = sel2.value;
      if (provider === 'import') return toast('Import route: copy the prompt, make the image in ChatGPT or Gemini, then drop it on the canvas.', 'info', 6000);
      if (!keys[provider]) return toast(`Add your ${provider === 'openai' ? 'OpenAI' : 'Gemini'} key in Settings first, or use Import.`, 'warn', 6000);
      if (!confirm('This sends the prompt to the image model with your key. The provider bills you per image. Continue?')) return;
      await busy(e.currentTarget, 'Generating…', async () => {
        try {
          const prompt = pickPrompt(provider);
          const r = await post('/api/image/generate', { round: c.round, concept: c.id, ratio: v.ratio, provider, prompt });
          await reloadImages();
          const photo = v.layers.find((x) => x.role === 'background' && x.type === 'image') || v.layers.find((x) => x.type === 'image');
          change(() => { if (photo) photo.src = r.file; v.imageModel = provider; });
          toast('Photo generated and placed. Run Check to see if the text still reads well.', 'ok');
        } catch (er) { toast(er.message, 'warn', 7000); }
      });
    }, 'osk-btn--klein osk-btn--pen');
    return el('div', { class: 'gen' }, el('h3', {}, 'Photo for this format'), lab('Image route', sel2),
      row(btn('Copy image prompt', () => copyPrompt(c), 'osk-btn--klein'), gen),
      el('p', { class: 'muted small' }, 'Made the image elsewhere? Drop it on the canvas, or save it in the inbox folder of this ad. Images never contain text.'));
  }
  function pickPrompt(provider) {
    const t = c.brief.prompt || '';
    const part = t.split(/^##\s+/m).find((x) => (provider === 'openai' ? /^openai/i : /^google/i).test(x));
    return (part ? part.replace(/^[^\n]*\n/, '') : promptText(c)).trim();
  }

  function paintProps() {
    const v = V(), l = L();
    if (!l) {
      const bg = colour(() => v.background, (x) => { v.background = x; });
      const out = [el('h3', {}, `${v.ratio} · ${v.width} × ${v.height}`), lab('Background', bg), imageGen(),
        el('div', { class: 'row' }, btn('Let Claude choose the layout', (e) => aiLayout(e.currentTarget), 'osk-btn--klein'))];
      out.push(qcBlock());
      props.replaceChildren(...out);
      return;
    }
    const out = [el('div', { class: 'sec-head' }, el('h3', {}, l.name || l.type), el('span', { class: 'muted' }, l.type))];
    const nameIn = el('input', { type: 'text', value: l.name || '' }); nameIn.addEventListener('input', () => change(() => { l.name = nameIn.value; }, { soft: true }));
    out.push(lab('Name', nameIn));
    if (l.type === 'text' || l.type === 'badge') {
      const ta = el('textarea', { rows: 3 }); ta.value = l.text || '';
      ta.addEventListener('input', () => change(() => { l.text = ta.value.replace(/\u2014/g, ','); }, { soft: true }));
      out.push(lab('Text', ta));
      if (l.role === 'headline') out.push(hookOptions(l, ta));
      out.push(...fontFields(l), lab('Text colour', colour(() => l.color, (x) => { l.color = x; })));
      if (l.type === 'text') {
        const al = el('select', {}, ...['left', 'center', 'right'].map((a) => el('option', { value: a }, a))); al.value = l.align || 'left';
        al.addEventListener('change', () => change(() => { l.align = al.value; }));
        const shrink = el('input', { type: 'checkbox', checked: l.fit === 'shrink' }); shrink.addEventListener('change', () => change(() => { l.fit = shrink.checked ? 'shrink' : undefined; }));
        out.push(row(lab('Align', al), lab('Max lines', num(l, 'maxLines', { min: 1, max: 12 }))), el('label', { class: 'check' }, shrink, 'Shrink to fit'));
        out.push(lab('Box colour', colour(() => l.fill, (x) => { l.fill = x; }, true)));
      } else out.push(lab('Fill', colour(() => (typeof l.fill === 'string' ? l.fill : ''), (x) => { l.fill = x; }, true)), lab('Corner radius', num(l, 'radius', { min: 0 })));
      const role = el('select', {}, el('option', { value: '' }, 'none'), ...ROLES.map((r) => el('option', { value: r }, r))); role.value = l.role || '';
      role.addEventListener('change', () => change(() => { l.role = role.value || undefined; }));
      out.push(lab('Role', role));
    }
    if (l.type === 'image' || l.type === 'logo') {
      out.push(...imagePicker(l));
      const fitSel = el('select', {}, el('option', { value: 'cover' }, 'Fill (crop)'), el('option', { value: 'contain' }, 'Fit (no crop)')); fitSel.value = l.fit || (l.type === 'logo' ? 'contain' : 'cover');
      fitSel.addEventListener('change', () => change(() => { l.fit = fitSel.value; }));
      const fx = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: (l.focus || [0.5, 0.5])[0] }), fy = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: (l.focus || [0.5, 0.5])[1] });
      const setF = () => change(() => { l.focus = [Number(fx.value), Number(fy.value)]; }, { soft: true });
      fx.addEventListener('input', setF); fy.addEventListener('input', setF);
      out.push(lab('Fit', fitSel), lab('Focus left to right', fx), lab('Focus top to bottom', fy));
      if (l.type === 'image') out.push(lab('Corner radius', num(l, 'radius', { min: 0 })));
    }
    if (l.type === 'shape') {
      const grad = typeof l.fill === 'object' && l.fill?.type === 'linear';
      const sh = el('select', {}, el('option', { value: 'rect' }, 'Rectangle'), el('option', { value: 'ellipse' }, 'Ellipse')); sh.value = l.shape || 'rect';
      sh.addEventListener('change', () => change(() => { l.shape = sh.value; }));
      out.push(lab('Shape', sh));
      if (grad) {
        const stops = l.fill.stops;
        const end = stops[stops.length - 1];
        out.push(lab('Fade colour', colour(() => end[0], (x) => { const a = x.slice(0, 7); l.fill = { ...l.fill, stops: stops.map(([cc, p]) => [a + (cc.slice(7, 9) || 'FF'), p]) }; })));
        const ang = el('select', {}, ...[[180, 'Dark at the bottom'], [0, 'Dark at the top'], [90, 'Dark on the left'], [270, 'Dark on the right']].map(([a, t]) => el('option', { value: a }, t))); ang.value = String(l.fill.angle ?? 180);
        ang.addEventListener('change', () => change(() => { l.fill = { ...l.fill, angle: Number(ang.value), stops: Number(ang.value) === 90 || Number(ang.value) === 0 ? [...l.fill.stops].sort((a, b) => a[1] - b[1]) : l.fill.stops }; }));
        out.push(lab('Direction', ang));
      } else out.push(lab('Fill', colour(() => l.fill, (x) => { l.fill = x; }, true)));
      out.push(lab('Corner radius', num(l, 'radius', { min: 0 })));
    }
    out.push(el('h4', {}, 'Position'), row(lab('X', num(l, 'x')), lab('Y', num(l, 'y'))),
      row(lab('Width', num(l, 'w', { min: 10 })), lab('Height', num(l, 'h', { min: 10, get: () => (l.type === 'text' && !l.h ? '' : l.h) }))),
      lab('Opacity', (() => { const r = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: l.opacity ?? 1 }); r.addEventListener('input', () => change(() => { l.opacity = Number(r.value); }, { soft: true })); return r; })()),
      row(btn('Forward', () => zMove(1), 'osk-btn--klein'), btn('Back', () => zMove(-1), 'osk-btn--klein'), btn('Duplicate', () => duplicate(), 'osk-btn--klein'), btn('Remove', () => removeLayer(), 'osk-btn--klein ghost')));
    props.replaceChildren(...out);
  }
  function hookOptions(l, ta) {
    const list = el('div', { class: 'hook-list' });
    const b = btn('Hook options', async (e) => {
      await busy(e.currentTarget, 'Writing…', async () => {
        try {
          const r = await post('/api/ai/hooks', { round: c.round, concept: c.id });
          list.replaceChildren(...(r.hooks || []).map((h, i) => el('button', { type: 'button', class: `hook-opt${i === r.pick ? ' is-pick' : ''}`, onclick: () => { change(() => { l.text = h.text; const sub = V().layers.find((x) => x.role === 'subhead'); if (sub && h.subtext) sub.text = h.subtext; }); } }, el('b', {}, h.text), h.subtext ? el('span', {}, h.subtext) : null, el('small', {}, h.type))));
        } catch (er) { toast(aiError(er), 'warn'); }
      });
    }, 'osk-btn--klein');
    return el('div', {}, b, list);
  }

  // ---------- drop an image on the canvas: it becomes the photo of this format ----------
  stageWrap.addEventListener('dragover', (e) => { e.preventDefault(); stageWrap.classList.add('is-drop'); });
  stageWrap.addEventListener('dragleave', () => stageWrap.classList.remove('is-drop'));
  stageWrap.addEventListener('drop', async (e) => {
    e.preventDefault(); stageWrap.classList.remove('is-drop');
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/')); if (!files.length) return;
    const [f] = await uploadFiles(files.slice(0, 1), { round: c.round, concept: c.id }); if (!f) return;
    await reloadImages();
    const v = V(); let photo = v.layers.find((x) => x.role === 'background' && x.type === 'image') || v.layers.find((x) => x.type === 'image');
    change(() => { if (!photo) { photo = { id: 'photo', type: 'image', role: 'background', name: 'Photo', x: 0, y: 0, w: v.width, h: v.height, z: -1, fit: 'cover', focus: [0.5, 0.5] }; v.layers.unshift(photo); } photo.src = f; v.imageModel = 'import'; });
    toast('Image placed as the photo of this format.', 'ok');
  });

  // ---------- layout by Claude (skill static-html-overlay): looks at the photo, picks a preset and text colour ----------
  async function aiLayout(b) {
    await busy(b, 'Claude is looking…', async () => {
      try {
        const v = V();
        const photoOnly = { ...v, layers: v.layers.filter((l) => l.type === 'image') };
        const cv = await renderCanvas(photoOnly, ctx(), { scale: 0.5 });
        const r = await post('/api/ai/layout', { round: c.round, concept: c.id, ratio: v.ratio, png: cv.toDataURL('image/png') });
        const nv = newVariant({ ...c, ad }, v.ratio, { preset: r.preset, theme: r.theme, keep: v.layers });
        const extra = v.layers.filter((l) => !['photo', 'fade', 'card', 'panel', 'headline', 'subhead', 'cta', 'logo', 'sample'].includes(l.id));
        change(() => { Object.assign(v, { ...nv, layers: [...nv.layers, ...extra], qc: v.qc }); sel = null; });
        toast(`Layout: ${r.preset}, ${r.theme === 'light-text' ? 'light' : 'dark'} text. ${r.reason || ''}`, 'ok', 7000);
      } catch (er) { toast(aiError(er), 'warn'); }
    });
  }

  // ---------- check ----------
  function qcBlock() {
    const qc = V().qc;
    const box = el('div', { class: 'qc' }, el('div', { class: 'sec-head' }, el('h3', {}, 'Check'), qc ? el('span', { class: `pill pill--qc-${qc.verdict.toLowerCase()}` }, qc.verdict) : el('span', { class: 'muted' }, 'not checked')));
    if (qc) box.append(el('ul', {}, ...qc.items.map((i) => el('li', { class: `qc-${i.result.toLowerCase()}` }, el('b', {}, i.check), ' ', i.note))));
    box.append(el('div', { class: 'row' }, btn('Check now', () => runCheck(), 'osk-btn--klein'), btn('Ask Claude to look', (e) => aiCheck(e.currentTarget), 'osk-btn--klein')));
    return box;
  }
  async function runCheck() {
    const v = V();
    const r = await checkVariant(v, ctx(), { safe: fmt().safe, ...S.config.qc });
    v.qc = r;
    try { await post('/api/ad/qc', { round: c.round, concept: c.id, variant: v.id, qc: r }); } catch {}
    sel = null; paint();
    toast(r.verdict === 'PASS' ? 'Check passed.' : `${r.items.filter((i) => i.result === 'FIX').length} things to fix.`, r.verdict === 'PASS' ? 'ok' : 'warn');
    return r;
  }
  async function aiCheck(b) {
    await busy(b, 'Claude is looking…', async () => {
      try {
        const v = V(); const auto = await checkVariant(v, ctx(), { safe: fmt().safe, ...S.config.qc });
        const cv = await renderCanvas(v, ctx(), { scale: 0.6 });
        const r = await post('/api/ai/qc', { round: c.round, concept: c.id, ratio: v.ratio, png: cv.toDataURL('image/png'), texts: v.layers.filter((l) => l.text && !l.hidden).map((l) => l.text), auto: auto.items.map((i) => `${i.check}: ${i.result}`).join('; ') });
        const items = [...auto.items, ...(r.items || []).map((i) => ({ ...i, check: `Claude: ${i.check}` }))];
        v.qc = { verdict: items.some((i) => i.result === 'FIX') ? 'FIX' : 'PASS', checkedAt: new Date().toISOString(), items, by: 'auto+claude' };
        await post('/api/ad/qc', { round: c.round, concept: c.id, variant: v.id, qc: v.qc });
        sel = null; paint();
      } catch (er) { toast(aiError(er), 'warn'); }
    });
  }

  // ---------- save, versions, export ----------
  async function save(force = false) {
    if (!ad) return;
    await busy(saveB, 'Saving…', async () => {
      try {
        const saved = await put('/api/ad', { round: c.round, concept: c.id, ad, baseRev, force });
        ad.rev = saved.rev; ad.updatedAt = saved.updatedAt; baseRev = saved.rev; c.ad = clone(ad);
        setDirty(false); toast('Saved', 'ok', 1500);
      } catch (e) {
        if (e.status === 409) {
          if (confirm('This ad was changed outside the editor (for example by Claude Code) since you opened it.\n\nOK: keep your version and overwrite.\nCancel: load the version on disk (your changes stay in Undo).')) return save(true);
          const fresh = await env.api(`/api/concept?round=${c.round}&concept=${c.id}`);
          hist.push(snapshot()); ad = clone(fresh.ad); baseRev = ad.rev; c = { ...c, ...fresh }; if (!V()) vid = ad.variants[0]?.id; sel = null; setDirty(false); paint(); paintButtons();
          toast('Loaded the version on disk. Undo brings back your changes.', 'info', 6000);
        } else toast(e.message, 'warn');
      }
    });
  }
  async function saveVersion() {
    if (dirty) await save();
    try { const r = await post('/api/ad/version', { round: c.round, concept: c.id }); toast(`Version saved: versions/${r.version}`, 'ok'); } catch (e) { toast(e.message, 'warn'); }
  }
  const fileBase = () => `${c.id}`;
  async function pngOf(v) { const cv = await renderCanvas(v, ctx(), { scale: 1 }); return canvasBytes(cv, 'image/png'); }
  async function storeExport(name, bytes) { try { await fetch(`/api/export?${new URLSearchParams({ round: c.round, concept: c.id, name })}`, { method: 'POST', body: bytes }); } catch {} }
  async function exportOne() {
    const v = V(); const bytes = await pngOf(v); const name = `${fileBase()}-${v.id}.png`;
    download(new Blob([bytes], { type: 'image/png' }), name); await storeExport(name, bytes);
    toast(`Exported ${name} (also saved in exports/).`, 'ok');
  }
  async function exportAll() {
    const files = [];
    for (const v of ad.variants) { const bytes = await pngOf(v); const name = `${fileBase()}-${v.id}.png`; files.push({ name, data: bytes }); await storeExport(name, bytes); }
    download(zip(files), `${fileBase()}.zip`);
    toast(`Exported ${files.length} formats as a zip (also saved in exports/).`, 'ok');
  }

  return { open, close, isOpen };
}
export { BUILTIN_FONTS, layoutText };
