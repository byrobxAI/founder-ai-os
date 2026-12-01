// Ads OS, layout presets. Turns a brief (hook, subtext, CTA) plus a photo into the layers of one format.
// Pure functions: the text measuring is passed in, so the same code runs in the browser (exact measuring) and in a
// script (estimated). The rules follow the skill static-html-overlay: headline about 8.5% of the canvas width,
// subtext about 40% of the headline, a CTA band that carries the button, everything inside the safe zone,
// and a fade behind the text so it stays readable on any photo.

export const PRESETS = [
  { id: 'bottom-stack', label: 'Bottom stack' },
  { id: 'top-stack', label: 'Top stack' },
  { id: 'center-card', label: 'Card' },
  { id: 'split-top', label: 'Split, text on top' },
  { id: 'side-left', label: 'Side column' },
];
export const THEMES = [{ id: 'light-text', label: 'Light text' }, { id: 'dark-text', label: 'Dark text' }];
export const DEFAULT_FONT = 'Hanken Grotesk';
const INK = '#221D17', PAPER = '#FFFEFB', ACCENT = '#2F5A46';

export function luminance(hex) {
  const m = String(hex || '').match(/^#?([0-9a-f]{6})/i); if (!m) return 0;
  const [r, g, b] = [0, 2, 4].map((i) => { const c = parseInt(m[1].slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const onColour = (bg) => (contrast(bg, '#FFFFFF') >= contrast(bg, INK) ? '#FFFFFF' : INK);

/** Rough measure for scripts (no browser): average glyph width per weight. */
export function estimateMeasure(text, font, maxWidth, maxLines = 99) {
  const size = font.size, k = (font.weight || 400) >= 600 ? 0.54 : 0.5;
  const cw = (s) => s.length * size * k + (font.letterSpacing || 0) * s.length;
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const w of para.split(/ +/)) { const t = line ? `${line} ${w}` : w; if (cw(t) <= maxWidth || !line) line = t; else { lines.push(line); line = w; } }
    lines.push(line);
  }
  return { lines: lines.length, height: Math.ceil(Math.min(lines.length, maxLines) * size * (font.lineHeight || 1.15)), width: Math.max(...lines.map(cw)), size };
}

let uid = 0;
const id = (p) => `${p}-${Date.now().toString(36)}${(uid++).toString(36)}`;

/**
 * Build one variant.
 * fmt: { id, width, height, safe }. brief: { hook, subtext, cta }. brand: { colours, font, logo }.
 * keep: optional previous layers; their text, photo and logo are reused when the preset changes.
 */
export function buildVariant({ ratio, fmt, brief = {}, brand = {}, preset = 'bottom-stack', theme = 'light-text', image = null, measure = estimateMeasure, keep = null, sample = false }) {
  const W = fmt.width, H = fmt.height, S = fmt.safe;
  const old = (role) => keep?.find((l) => l.role === role);
  const family = brand.font || DEFAULT_FONT;
  const accent = brand.colours?.[0] || ACCENT;
  const light = theme === 'light-text';
  const textC = light ? '#FFFFFF' : INK;
  const scrimC = light ? '#14110E' : '#FBF8F3';
  const head = old('headline')?.text ?? brief.hook ?? '';
  const sub = old('subhead')?.text ?? brief.subtext ?? '';
  const cta = old('cta')?.text ?? brief.cta ?? '';
  const photo = old('background')?.src ?? image;
  const logoSrc = keep ? keep.find((l) => l.type === 'logo')?.src : brand.logo;

  const hs = Math.round(W * 0.085);
  const hFont = { family, weight: 700, style: 'normal', size: hs, lineHeight: 1.04, letterSpacing: -Math.round(hs * 0.015), transform: 'none' };
  const sFont = { family, weight: 450, style: 'normal', size: Math.round(Math.max(38, hs * 0.42)), lineHeight: 1.25, letterSpacing: 0, transform: 'none' };
  const cFont = { family, weight: 600, style: 'normal', size: 34, lineHeight: 1, letterSpacing: 0, transform: 'none' };
  const ctaH = 88, ctaW = cta ? Math.min(W - S.left - S.right, Math.round(measure(cta, cFont, 9999).width + 88)) : 0;
  const layers = [];
  const add = (l) => { layers.push({ opacity: 1, ...l }); return l; };

  let colX = S.left, colW = W - S.left - S.right;
  if (preset === 'side-left') colW = Math.round((W - S.left - S.right) * 0.62);
  if (preset === 'center-card') { colX = S.left + 48; colW = W - S.left - S.right - 96; }
  const hM = head ? measure(head, hFont, colW, 3) : { height: 0 };
  const sM = sub ? measure(sub, sFont, colW, 3) : { height: 0 };
  const blockH = hM.height + (sub ? 22 + sM.height : 0) + (cta ? 40 + ctaH : 0);
  const logoH = 56, logoW = 180;

  // photo
  let photoBox = { x: 0, y: 0, w: W, h: H };
  let panelH = 0;
  if (preset === 'split-top') { panelH = Math.round(Math.max(H * 0.42, S.top + blockH - (cta ? 40 + ctaH : 0) + 80)); photoBox = { x: 0, y: panelH, w: W, h: H - panelH }; }
  add({ id: 'photo', type: 'image', role: 'background', name: 'Photo', ...photoBox, z: 0, src: photo || '', fit: 'cover', focus: old('background')?.focus || [0.5, 0.5] });

  let y0; // top of the text block
  if (preset === 'bottom-stack') {
    y0 = H - S.bottom - blockH;
    add({ id: 'fade', type: 'shape', name: 'Fade', shape: 'rect', x: 0, y: Math.max(0, y0 - 300), w: W, h: H - Math.max(0, y0 - 300), z: 5, fill: { type: 'linear', angle: 180, stops: [[`${scrimC}00`, 0], [`${scrimC}${light ? 'B8' : 'E0'}`, 0.75], [`${scrimC}${light ? 'CC' : 'EB'}`, 1]] } });
  } else if (preset === 'top-stack') {
    y0 = S.top + (logoSrc ? logoH + 36 : 0);
    const end = Math.min(H, y0 + blockH + 300);
    add({ id: 'fade', type: 'shape', name: 'Fade', shape: 'rect', x: 0, y: 0, w: W, h: end, z: 5, fill: { type: 'linear', angle: 0, stops: [[`${scrimC}00`, 0], [`${scrimC}${light ? 'B8' : 'E0'}`, 0.3], [`${scrimC}${light ? 'CC' : 'EB'}`, 1]] } });
  } else if (preset === 'center-card') {
    const cardH = blockH + 96;
    const cardY = H - S.bottom - cardH;
    y0 = cardY + 48;
    add({ id: 'card', type: 'shape', name: 'Card', shape: 'rect', x: S.left, y: cardY, w: W - S.left - S.right, h: cardH, z: 5, radius: 32, fill: light ? '#14110EE0' : `${PAPER}F2` });
  } else if (preset === 'split-top') {
    add({ id: 'panel', type: 'shape', name: 'Panel', shape: 'rect', x: 0, y: 0, w: W, h: panelH, z: 4, fill: light ? (luminance(accent) < 0.2 ? accent : INK) : '#F4EFE6' });
    y0 = Math.max(S.top + (logoSrc ? logoH + 32 : 0), Math.round((panelH - (blockH - (cta ? 40 + ctaH : 0))) / 2));
  } else { // side-left
    y0 = Math.round(S.top + (H - S.top - S.bottom - blockH) / 2);
    add({ id: 'fade', type: 'shape', name: 'Fade', shape: 'rect', x: 0, y: 0, w: Math.round(W * 0.82), h: H, z: 5, fill: { type: 'linear', angle: 90, stops: [[`${scrimC}${light ? 'D0' : 'EB'}`, 0], [`${scrimC}${light ? 'A0' : 'C8'}`, 0.55], [`${scrimC}00`, 1]] } });
  }

  let y = y0;
  if (head) { add({ id: 'headline', type: 'text', role: 'headline', name: 'Headline', x: colX, y, w: colW, z: 10, text: head, color: textC, align: 'left', maxLines: 3, fit: 'shrink', font: hFont }); y += hM.height + 22; }
  if (sub) { add({ id: 'subhead', type: 'text', role: 'subhead', name: 'Subtext', x: colX, y, w: colW, z: 11, text: sub, color: light ? '#FFFFFFE6' : '#4A4339', align: 'left', maxLines: 3, font: sFont }); y += sM.height; }
  if (cta) {
    const cy = preset === 'split-top' ? H - S.bottom - ctaH : y + 40;
    add({ id: 'cta', type: 'badge', role: 'cta', name: 'CTA', x: colX, y: cy, w: ctaW, h: ctaH, z: 12, text: cta, fill: accent, color: onColour(accent), radius: ctaH / 2, font: cFont });
  }
  if (logoSrc) add({ id: 'logo', type: 'logo', name: 'Logo', x: S.left, y: S.top, w: logoW, h: logoH, z: 20, src: logoSrc, fit: 'contain', focus: [0, 0.5] });
  if (sample || keep?.some((l) => l.id === 'sample')) add({ id: 'sample', type: 'badge', role: 'disclaimer', name: 'Sample label', x: W - S.right - 190, y: S.top, w: 190, h: 56, z: 30, text: 'SAMPLE', fill: '#FFFEFBE6', color: INK, radius: 28, font: { family: DEFAULT_FONT, weight: 700, size: 24, letterSpacing: 3 } });
  return { id: fmt.id, ratio, width: W, height: H, background: light ? '#1C1916' : '#F4EFE6', layers, preset, theme };
}

export { id as layerId };
