// Ads OS, renderer. One layout engine for screen and export: text is broken into lines with canvas measuring, and
// both the HTML/CSS view (Board, editor) and the PNG export (canvas) draw exactly those lines. So what you see in
// the editor is what you export. No outside service: everything runs in the browser.
import { contrast, luminance } from './layouts.js';

const FALLBACK = { 'Hanken Grotesk': 'ui-sans-serif, system-ui, sans-serif', Newsreader: 'Georgia, serif', Georgia: 'serif', Helvetica: 'Arial, sans-serif', Arial: 'sans-serif' };
export const BUILTIN_FONTS = ['Hanken Grotesk', 'Newsreader', 'Georgia', 'Helvetica', 'Arial'];
const mctx = document.createElement('canvas').getContext('2d');

export const fontOf = (l) => ({ family: 'Hanken Grotesk', weight: 400, style: 'normal', size: 48, lineHeight: 1.15, letterSpacing: 0, transform: 'none', ...(l.font || {}) });
export const fontCss = (f, size = f.size) => `${f.style === 'italic' ? 'italic ' : ''}${f.weight} ${size}px "${f.family}", ${FALLBACK[f.family] || 'ui-sans-serif, system-ui, sans-serif'}`;
const tx = (l) => { const t = String(l.text ?? ''); return fontOf(l).transform === 'uppercase' ? t.toUpperCase() : t; };

// ---------- fonts ----------
const registered = new Set();
/** Brand fonts from intelligence/fonts/: the family name is the file name ("acme-sans-bold.woff2" -> "Acme Sans Bold"). */
export function fontFamilyFromFile(file) { return file.split('/').pop().replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim(); }
export async function registerBrandFonts(files = []) {
  const out = [];
  for (const f of files) {
    const family = fontFamilyFromFile(f); out.push(family);
    if (registered.has(f)) continue; registered.add(f);
    try { const face = new FontFace(family, `url("/ws/intelligence/${f.split('/').map(encodeURIComponent).join('/')}")`); document.fonts.add(await face.load()); } catch { /* unreadable font: the fallback is used */ }
  }
  return out;
}
export async function ensureFonts(variants) {
  const want = new Set();
  for (const v of variants) for (const l of v.layers || []) if (l.type === 'text' || l.type === 'badge') want.add(fontCss({ ...fontOf(l), size: 40 }));
  await Promise.all([...want].map((f) => document.fonts.load(f).catch(() => null)));
}

// ---------- text layout ----------
function width(s, ls) { return mctx.measureText(s).width + (ls ? ls * [...s].length : 0); }
function metrics(f, size) {
  mctx.font = fontCss(f, size);
  const m = mctx.measureText('Hg');
  const asc = m.fontBoundingBoxAscent ?? size * 0.8, desc = m.fontBoundingBoxDescent ?? size * 0.22;
  return { asc, desc };
}
function wrap(text, f, size, maxW) {
  mctx.font = fontCss(f, size);
  const ls = f.letterSpacing || 0, lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/ +/)) {
      const t = line ? `${line} ${word}` : word;
      if (width(t, ls) <= maxW) { line = t; continue; }
      if (line) { lines.push(line); line = ''; }
      if (width(word, ls) <= maxW) { line = word; continue; }
      let part = ''; // one word wider than the box: break it
      for (const ch of word) { if (width(part + ch, ls) > maxW && part) { lines.push(part); part = ch; } else part += ch; }
      line = part;
    }
    lines.push(line);
  }
  return lines.map((t) => ({ text: t, width: width(t, ls) }));
}
/** Lines, size and height of a text layer (canvas units). */
export function layoutText(l) {
  const f = fontOf(l), pad = l.fill ? (l.padding ?? Math.round(f.size * 0.35)) : (l.padding || 0);
  const maxW = Math.max(10, l.w - pad * 2), maxLines = l.maxLines || 99;
  let size = f.size, lines = wrap(tx(l), f, size, maxW);
  const tooBig = (ls, sz) => ls.length > maxLines || (l.h && ls.length * sz * f.lineHeight > l.h - pad * 2 + 0.5);
  const overflow = tooBig(lines, size);
  if (l.fit === 'shrink') while (tooBig(lines, size) && size > 12) { size = Math.floor(size * 0.95); lines = wrap(tx(l), f, size, maxW); }
  const lh = size * f.lineHeight, { asc, desc } = metrics(f, size);
  return { size, lines, lh, pad, asc, desc, height: Math.ceil(lines.length * lh + pad * 2), overflow: tooBig(lines, size), overflowBefore: overflow };
}
/** Badge: one or more centred lines, shrunk to fit the box. */
export function layoutBadge(l) {
  const f = fontOf(l), padX = l.padding ?? Math.round(l.h * 0.32);
  let size = f.size, lines = wrap(tx(l), f, size, Math.max(10, l.w - padX * 2));
  while ((lines.length * size * f.lineHeight > l.h * 0.9 || lines.some((x) => x.width > l.w - padX * 2)) && size > 10) { size = Math.floor(size * 0.94); lines = wrap(tx(l), f, size, Math.max(10, l.w - padX * 2)); }
  const lh = size * f.lineHeight, { asc, desc } = metrics(f, size);
  return { size, lines, lh, padX, asc, desc };
}
export const layerHeight = (l) => (l.type === 'text' && !l.h ? layoutText(l).height : l.h);

// ---------- helpers ----------
export function srcUrl(src, ctx) {
  if (!src) return null;
  if (/^(data:|blob:)/.test(src)) return src;
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
  if (src.startsWith('brand:')) return `/ws/intelligence/${enc(src.slice(6))}`;
  return `/ws/ads/${ctx.round}/${ctx.concept}/${enc(src)}`;
}
const imgCache = new Map();
export function loadImage(url) {
  if (!url) return Promise.resolve(null);
  if (!imgCache.has(url)) imgCache.set(url, new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => { imgCache.delete(url); ok(null); }; i.src = url; }));
  return imgCache.get(url);
}
export const forgetImage = (url) => imgCache.delete(url);
const cssFill = (fill) => {
  if (!fill) return 'transparent';
  if (typeof fill === 'string') return fill;
  if (fill.type === 'linear') return `linear-gradient(${fill.angle ?? 180}deg, ${(fill.stops || []).map(([c, p]) => `${c} ${Math.round(p * 1000) / 10}%`).join(', ')})`;
  return 'transparent';
};
export const sorted = (layers) => (layers || []).map((l, i) => [l, i]).sort((a, b) => (a[0].z ?? 0) - (b[0].z ?? 0) || a[1] - b[1]).map((x) => x[0]);

// ---------- HTML/CSS view ----------
/** One variant as positioned HTML in canvas units. Scale it with a CSS transform. */
export function renderDom(v, ctx, { editing = false } = {}) {
  const root = document.createElement('div');
  root.className = 'ad-canvas';
  Object.assign(root.style, { width: `${v.width}px`, height: `${v.height}px`, background: v.background || '#FFFFFF' });
  for (const l of sorted(v.layers)) {
    if (l.hidden && !editing) continue;
    const n = document.createElement('div');
    n.className = `ad-layer ad-layer--${l.type}`; n.dataset.id = l.id;
    const h = layerHeight(l);
    Object.assign(n.style, { left: `${l.x}px`, top: `${l.y}px`, width: `${l.w}px`, height: `${h}px`, opacity: l.hidden ? 0.25 : (l.opacity ?? 1), borderRadius: l.radius ? `${l.radius}px` : '' });
    if (l.type === 'image' || l.type === 'logo') {
      const url = srcUrl(l.src, ctx);
      const fit = l.fit || (l.type === 'logo' ? 'contain' : 'cover'), [fx, fy] = l.focus || [0.5, 0.5];
      if (url) Object.assign(n.style, { backgroundImage: `url("${url}")`, backgroundSize: fit, backgroundPosition: `${fx * 100}% ${fy * 100}%`, backgroundRepeat: 'no-repeat' });
      else if (editing || l.type === 'image') n.classList.add('ad-layer--empty');
    } else if (l.type === 'shape') {
      Object.assign(n.style, { background: cssFill(l.fill), borderRadius: l.shape === 'ellipse' ? '50%' : `${l.radius || 0}px` });
      if (l.stroke && l.strokeWidth) n.style.boxShadow = `inset 0 0 0 ${l.strokeWidth}px ${l.stroke}`;
    } else if (l.type === 'text') {
      const L = layoutText(l), f = fontOf(l);
      Object.assign(n.style, { background: cssFill(l.fill), padding: `${L.pad}px`, color: l.color || '#000', font: fontCss(f, L.size), letterSpacing: `${f.letterSpacing || 0}px`, textAlign: l.align || 'left' });
      for (const line of L.lines) { const d = document.createElement('div'); d.className = 'ad-line'; d.style.height = d.style.lineHeight = `${L.lh}px`; d.textContent = line.text || '​'; n.append(d); }
    } else if (l.type === 'badge') {
      const L = layoutBadge(l), f = fontOf(l);
      Object.assign(n.style, { background: cssFill(l.fill), color: l.color || '#000', font: fontCss(f, L.size), letterSpacing: `${f.letterSpacing || 0}px`, borderRadius: `${l.radius ?? 0}px` });
      if (l.stroke && l.strokeWidth) n.style.boxShadow = `inset 0 0 0 ${l.strokeWidth}px ${l.stroke}`;
      const inner = document.createElement('div'); inner.className = 'ad-badge';
      for (const line of L.lines) { const d = document.createElement('div'); d.className = 'ad-line'; d.style.height = d.style.lineHeight = `${L.lh}px`; d.textContent = line.text || '​'; inner.append(d); }
      n.append(inner);
    }
    root.append(n);
  }
  return root;
}
/** A scaled preview of a variant (for the Board and lists). */
export function preview(v, ctx, height) {
  const s = height / v.height;
  const box = document.createElement('div'); box.className = 'ad-preview';
  Object.assign(box.style, { width: `${Math.round(v.width * s)}px`, height: `${Math.round(height)}px` });
  const c = renderDom(v, ctx); c.style.transform = `scale(${s})`; box.append(c);
  return box;
}

// ---------- canvas (export and checks) ----------
function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function canvasFill(g, fill, x, y, w, h) {
  if (!fill) return null;
  if (typeof fill === 'string') return fill;
  if (fill.type !== 'linear') return null;
  const a = ((fill.angle ?? 180) * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
  const L = Math.abs(w * dx) + Math.abs(h * dy), cx = x + w / 2, cy = y + h / 2;
  const gr = g.createLinearGradient(cx - (dx * L) / 2, cy - (dy * L) / 2, cx + (dx * L) / 2, cy + (dy * L) / 2);
  for (const [c, p] of fill.stops || []) { try { gr.addColorStop(Math.max(0, Math.min(1, p)), c); } catch {} }
  return gr;
}
function drawLines(g, L, l, f, x0, top, boxW, align) {
  const ls = f.letterSpacing || 0;
  g.font = fontCss(f, L.size); g.fillStyle = l.color || '#000'; g.textBaseline = 'alphabetic';
  L.lines.forEach((line, i) => {
    const base = top + i * L.lh + (L.lh - (L.asc + L.desc)) / 2 + L.asc;
    let x = x0; if (align === 'center') x = x0 + (boxW - line.width) / 2; else if (align === 'right') x = x0 + boxW - line.width;
    if (!ls) { g.fillText(line.text, x, base); return; }
    for (const ch of line.text) { g.fillText(ch, x, base); x += g.measureText(ch).width + ls; }
  });
}
function drawImage(g, img, l) {
  const iw = img.naturalWidth || img.width || 300, ih = img.naturalHeight || img.height || 150;
  const fit = l.fit || (l.type === 'logo' ? 'contain' : 'cover'), [fx, fy] = l.focus || [0.5, 0.5];
  const s = fit === 'contain' ? Math.min(l.w / iw, l.h / ih) : Math.max(l.w / iw, l.h / ih);
  const dw = iw * s, dh = ih * s;
  g.save(); rr(g, l.x, l.y, l.w, l.h, l.radius || 0); g.clip();
  g.drawImage(img, l.x + (l.w - dw) * fx, l.y + (l.h - dh) * fy, dw, dh);
  g.restore();
}
/** Draw a variant on a canvas. upTo: stop before this layer id (used by the contrast check). */
export async function renderCanvas(v, ctx, { scale = 1, upTo = null, canvas = null } = {}) {
  await ensureFonts([v]);
  const c = canvas || document.createElement('canvas');
  c.width = Math.round(v.width * scale); c.height = Math.round(v.height * scale);
  const g = c.getContext('2d', { willReadFrequently: !!upTo });
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.fillStyle = v.background || '#FFFFFF'; g.fillRect(0, 0, v.width, v.height);
  const layers = sorted(v.layers).filter((l) => !l.hidden);
  const imgs = await Promise.all(layers.map((l) => (l.type === 'image' || l.type === 'logo' ? loadImage(srcUrl(l.src, ctx)) : null)));
  for (let i = 0; i < layers.length; i++) {
    const l = layers[i]; if (upTo && l.id === upTo) break;
    g.save(); g.globalAlpha = l.opacity ?? 1;
    if ((l.type === 'image' || l.type === 'logo') && imgs[i]) drawImage(g, imgs[i], l);
    else if (l.type === 'shape') {
      g.fillStyle = canvasFill(g, l.fill, l.x, l.y, l.w, l.h) || 'transparent';
      if (l.shape === 'ellipse') { g.beginPath(); g.ellipse(l.x + l.w / 2, l.y + l.h / 2, l.w / 2, l.h / 2, 0, 0, Math.PI * 2); } else rr(g, l.x, l.y, l.w, l.h, l.radius);
      g.fill();
      if (l.stroke && l.strokeWidth) { g.save(); g.clip(); g.lineWidth = l.strokeWidth * 2; g.strokeStyle = l.stroke; g.stroke(); g.restore(); }
    } else if (l.type === 'text') {
      const L = layoutText(l), f = fontOf(l), h = l.h || L.height;
      if (l.fill) { g.fillStyle = canvasFill(g, l.fill, l.x, l.y, l.w, h); rr(g, l.x, l.y, l.w, h, l.radius); g.fill(); }
      g.save(); g.beginPath(); g.rect(l.x, l.y, l.w, h); g.clip();
      drawLines(g, L, l, f, l.x + L.pad, l.y + L.pad, l.w - L.pad * 2, l.align);
      g.restore();
    } else if (l.type === 'badge') {
      const L = layoutBadge(l), f = fontOf(l);
      if (l.fill) { g.fillStyle = canvasFill(g, l.fill, l.x, l.y, l.w, l.h); rr(g, l.x, l.y, l.w, l.h, l.radius ?? 0); g.fill(); }
      if (l.stroke && l.strokeWidth) { g.save(); rr(g, l.x, l.y, l.w, l.h, l.radius ?? 0); g.clip(); g.lineWidth = l.strokeWidth * 2; g.strokeStyle = l.stroke; g.stroke(); g.restore(); }
      drawLines(g, L, l, f, l.x + L.padX, l.y + (l.h - L.lines.length * L.lh) / 2, l.w - L.padX * 2, 'center');
    }
    g.restore();
  }
  return c;
}

// ---------- automatic checks (vision-qc, the part a computer can measure) ----------
const hex6 = (r, g, b) => '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
/** Measure one variant: safe zone, text fit, size, contrast, missing photo, em-dashes. */
export async function checkVariant(v, ctx, { safe, minContrast = 3, minFontPx = 34 } = {}) {
  const items = [], S = safe || { top: 60, right: 60, bottom: 60, left: 60 };
  const push = (check, result, note) => items.push({ check, result, note });
  const layers = sorted(v.layers).filter((l) => !l.hidden);
  const words = layers.filter((l) => (l.type === 'text' || l.type === 'badge') && String(l.text || '').trim() && l.id !== 'sample');
  for (const l of layers.filter((x) => x.type === 'image')) {
    if (!l.src) push('Photo', 'FIX', `${l.name || 'Image layer'} has no photo yet.`);
    else if (!(await loadImage(srcUrl(l.src, ctx)))) push('Photo', 'FIX', `${l.name || 'Image layer'}: the file ${l.src} cannot be read.`);
  }
  for (const l of [...words, ...layers.filter((x) => x.type === 'logo')]) {
    const h = layerHeight(l), out = [];
    if (l.y < S.top - 0.5) out.push('top'); if (l.y + h > v.height - S.bottom + 0.5) out.push('bottom');
    if (l.x < S.left - 0.5) out.push('left'); if (l.x + l.w > v.width - S.right + 0.5) out.push('right');
    if (out.length) push('Safe zone', 'FIX', `${l.name || l.role || l.type} crosses the safe zone (${out.join(', ')}).`);
  }
  for (const l of words) {
    const L = l.type === 'text' ? layoutText(l) : layoutBadge(l);
    if (l.type === 'text' && L.overflow) push('Text fits', 'FIX', `${l.name || 'Text'} does not fit: ${L.lines.length} lines, the limit is ${l.maxLines || 'the box height'}.`);
    if (l.type === 'text' && l.fit === 'shrink' && L.size < fontOf(l).size) push('Text fits', 'PASS', `${l.name || 'Text'} was made smaller to fit (${L.size}px instead of ${fontOf(l).size}px).`);
    if (L.size < minFontPx && l.role !== 'disclaimer') push('Readable size', 'FIX', `${l.name || l.type} is ${L.size}px; on a phone ${minFontPx}px is the minimum on this canvas.`);
    if (/\u2014/.test(l.text)) push('Copy', 'FIX', `${l.name || 'Text'} contains an em-dash.`);
  }
  // contrast: draw everything below the text at quarter size and compare the text colour with every pixel under it
  const sc = 0.25, cv = document.createElement('canvas');
  for (const l of words) {
    let ratio;
    const solid = typeof l.fill === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(l.fill) && (l.fill.length === 7 || parseInt(l.fill.slice(7, 9), 16) > 230);
    if (solid) ratio = contrast(l.color || '#000000', l.fill.slice(0, 7));
    else {
      await renderCanvas(v, ctx, { scale: sc, upTo: l.id, canvas: cv });
      const h = layerHeight(l), g = cv.getContext('2d', { willReadFrequently: true });
      const x = Math.max(0, Math.floor(l.x * sc)), y = Math.max(0, Math.floor(l.y * sc)), w = Math.max(1, Math.min(cv.width - x, Math.ceil(l.w * sc))), hh = Math.max(1, Math.min(cv.height - y, Math.ceil(h * sc)));
      const d = g.getImageData(x, y, w, hh).data, rs = [];
      for (let i = 0; i < d.length; i += 4 * 3) rs.push(contrast(l.color || '#000000', hex6(d[i], d[i + 1], d[i + 2])));
      rs.sort((a, b) => a - b); ratio = rs[Math.floor(rs.length * 0.1)] ?? 21;
    }
    const r = Math.round(ratio * 10) / 10;
    push('Contrast', ratio >= minContrast ? 'PASS' : 'FIX', `${l.name || l.type}: ${r}:1 against what is behind it${ratio >= minContrast ? '' : `, aim for ${minContrast}:1 or more (add a fade, darken the photo or change the colour)`}.`);
  }
  if (!words.some((l) => l.role === 'headline')) push('Headline', 'FIX', 'There is no headline layer.');
  const verdict = items.some((i) => i.result === 'FIX') ? 'FIX' : 'PASS';
  return { verdict, checkedAt: new Date().toISOString(), items, by: 'auto' };
}
export { luminance };
