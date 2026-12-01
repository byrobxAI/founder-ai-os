// Ads OS, brand intake. Reads a website the user names, without AI: page text, colours, fonts, logo candidates and
// product images. Claude then turns the text into voice, offer, products and audience (lib/ai.mjs, task "brand").
// Everything lands in <workspace>/intelligence/ and can be edited in the Brand screen. Only runs when the user asks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 AdsOS/1.0';
const MAX_PAGE = 3e6, MAX_ASSET = 8e6;

async function get(url, { as = 'text', limit = MAX_PAGE, timeout = 15000 } = {}) {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: as === 'text' ? 'text/html,text/css,*/*' : 'image/*,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > limit) throw new Error(`too large: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > limit) throw new Error(`too large: ${url}`);
  return { url: res.url, type: res.headers.get('content-type') || '', body: as === 'text' ? buf.toString('utf8') : buf };
}
const abs = (u, base) => { try { const x = new URL(u.replace(/&amp;/g, '&'), base); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>"']+))`, 'i')); return m ? (m[1] ?? m[2] ?? m[3]) : null; };
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

export function pageText(html) {
  const body = html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const lines = [];
  const re = /<(h[1-4]|p|li|a|button|blockquote|figcaption|td|span|div)\b[^>]*>([\s\S]*?)<\/\1>/gi; let m;
  const seen = new Set();
  while ((m = re.exec(body))) {
    const t = decode(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (t.length < 3 || t.length > 600 || seen.has(t)) continue;
    seen.add(t); lines.push(/^h/i.test(m[1]) ? `# ${t}` : t);
  }
  return lines.join('\n');
}

function colours(css) {
  const count = new Map();
  const add = (hex) => { hex = hex.toLowerCase(); if (hex.length === 4) hex = '#' + [...hex.slice(1)].map((c) => c + c).join(''); if (hex.length !== 7) return; count.set(hex, (count.get(hex) || 0) + 1); };
  for (const m of css.matchAll(/#([0-9a-f]{3}|[0-9a-f]{6})\b(?![0-9a-f])/gi)) add(m[0]);
  for (const m of css.matchAll(/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/gi)) add('#' + [m[1], m[2], m[3]].map((x) => Math.min(255, Number(x)).toString(16).padStart(2, '0')).join(''));
  const sat = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return Math.max(r, g, b) - Math.min(r, g, b); };
  const all = [...count.entries()].sort((a, b) => b[1] - a[1]);
  const brand = all.filter(([h]) => sat(h) > 0.12).slice(0, 8).map(([hex, n]) => ({ hex, uses: n }));
  const neutral = all.filter(([h]) => sat(h) <= 0.12).slice(0, 4).map(([hex, n]) => ({ hex, uses: n }));
  return { brand, neutral };
}
function fonts(css, html) {
  const count = new Map();
  const GENERIC = /^(inherit|initial|unset|serif|sans-serif|monospace|system-ui|cursive|fantasy|ui-[a-z-]+|-apple-system|blinkmacsystemfont|segoe ui|roboto|helvetica neue|helvetica|arial|apple color emoji|segoe ui emoji|segoe ui symbol|noto color emoji|var\(.*)$/i;
  for (const m of css.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    for (const f of m[1].split(',')) { const n = f.trim().replace(/^["']|["']$/g, '').replace(/\s*!important/, ''); if (n && !GENERIC.test(n) && n.length < 40) count.set(n, (count.get(n) || 0) + 1); }
  }
  for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'>]+)/gi)) for (const f of m[1].matchAll(/family=([^&:]+)/g)) { const n = decodeURIComponent(f[1]).replace(/\+/g, ' '); count.set(n, (count.get(n) || 0) + 5); }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([family, uses]) => ({ family, uses }));
}

/** Read a site: the page plus up to three related pages (about, shop, products). */
export async function readSite(url, { intelligence, log = () => {} }) {
  const start = abs(url.trim().match(/^https?:\/\//i) ? url.trim() : `https://${url.trim()}`);
  if (!start) throw Object.assign(new Error('That is not a web address.'), { status: 400 });
  const home = await get(start);
  const html = home.body;
  const pages = [{ url: home.url, html }];
  const links = [...html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>/gi)].map((m) => abs(m[1], home.url)).filter((u) => u && new URL(u).host === new URL(home.url).host);
  const pick = [...new Set(links)].filter((u) => /about|over-ons|story|shop|product|collection|winkel/i.test(new URL(u).pathname)).slice(0, 3);
  for (const u of pick) { try { pages.push({ url: u, html: (await get(u)).body }); } catch (e) { log(e.message); } }

  // stylesheets: inline plus up to four linked files
  let css = pages.map((p) => [...p.html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n') + [...p.html.matchAll(/style\s*=\s*"([^"]*)"/gi)].map((m) => m[1]).join(';')).join('\n');
  const sheets = [...new Set([...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).filter((t) => /stylesheet/i.test(attr(t, 'rel') || '')).map((t) => abs(attr(t, 'href') || '', home.url)).filter(Boolean))].slice(0, 4);
  for (const s of sheets) { try { css += '\n' + (await get(s)).body; } catch (e) { log(e.message); } }

  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
  const meta = (n) => { const t = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).find((t) => (attr(t, 'name') || attr(t, 'property') || '').toLowerCase() === n); return t ? decode(attr(t, 'content') || '') : ''; };
  const siteName = meta('og:site_name') || title.split(/[|\-:]/)[0].trim();

  // logo candidates and product images
  const imgs = [];
  for (const p of pages) for (const m of p.html.matchAll(/<img\b[^>]*>/gi)) {
    const t = m[0]; const src = abs(attr(t, 'src') || attr(t, 'data-src') || (attr(t, 'srcset') || '').split(/\s/)[0] || '', p.url);
    if (src && !/^data:/.test(src)) imgs.push({ src, alt: decode(attr(t, 'alt') || ''), cls: `${attr(t, 'class') || ''} ${attr(t, 'id') || ''}`, w: Number(attr(t, 'width')) || 0 });
  }
  const logoC = imgs.filter((i) => /logo/i.test(i.src + i.alt + i.cls)).map((i) => i.src);
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) { const t = m[0]; if (/apple-touch-icon|icon/i.test(attr(t, 'rel') || '')) { const u = abs(attr(t, 'href') || '', home.url); if (u) logoC.push(u); } }
  const productC = imgs.filter((i) => !/logo|icon|sprite|pixel|badge|payment|flag|avatar/i.test(i.src + i.cls) && (i.w === 0 || i.w >= 200)).map((i) => i.src);
  const og = meta('og:image'); if (og) productC.unshift(abs(og, home.url));

  const save = async (list, sub, max) => {
    const out = []; const dir = path.join(intelligence, 'assets', sub); fs.mkdirSync(dir, { recursive: true });
    for (const u of [...new Set(list.filter(Boolean))]) {
      if (out.length >= max) break;
      try {
        const r = await get(u, { as: 'buffer', limit: MAX_ASSET });
        const ext = /svg/.test(r.type) ? '.svg' : /png/.test(r.type) ? '.png' : /webp/.test(r.type) ? '.webp' : /jpe?g/.test(r.type) ? '.jpg' : /icon/.test(r.type) ? null : (path.extname(new URL(u).pathname).toLowerCase().match(/^\.(png|jpe?g|webp|svg)$/) || [])[0];
        if (!ext || r.body.length < 400) continue;
        const name = `${crypto.createHash('sha1').update(u).digest('hex').slice(0, 10)}${ext === '.jpeg' ? '.jpg' : ext}`;
        fs.writeFileSync(path.join(dir, name), r.body);
        out.push({ file: `assets/${sub}/${name}`, source: u });
      } catch (e) { log(e.message); }
    }
    return out;
  };
  const logos = await save(logoC, 'logos', 4);
  const products = await save(productC, 'products', 12);

  const text = pages.map((p) => `## Page: ${p.url}\n${pageText(p.html)}`).join('\n\n').slice(0, 60000);
  fs.mkdirSync(path.join(intelligence, 'sources'), { recursive: true });
  fs.writeFileSync(path.join(intelligence, 'sources', 'site.md'), `# Site text\n\nRead on ${new Date().toISOString()} from ${home.url}\n\n${text}\n`);
  return {
    url: home.url, name: siteName, title, description: meta('description') || meta('og:description'),
    pages: pages.map((p) => p.url), colours: colours(css), fonts: fonts(css, pages.map((p) => p.html).join('\n')), logos, products, text,
  };
}
