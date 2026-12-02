// Ads OS, local server. Only node: modules (plus the optional @anthropic-ai/sdk for the API key route).
// Start: `node server.mjs` (port 4800, or PORT=...). Listens on 127.0.0.1 only: files stay on this machine.
// Workspace: ads/ (one folder per ad, see docs/ad-format.md) and intelligence/ (the brand). App data: data/
// (settings, keys). Nothing leaves the machine, except a request the user starts: Claude, an image model, or
// reading a brand website.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAI } from './lib/ai.mjs';
import { createStore, NAME_RE } from './lib/store.mjs';
import { readSite } from './lib/brand.mjs';
import { generateImage, MODELS, withRule } from './lib/images.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4800);
// Demo mode (ADS_OS_DEMO=1): sample ads of a made-up brand, in demo-data/. Never touches the real workspace.
const DEMO = process.env.ADS_OS_DEMO === '1';
const DATA = path.resolve(root, process.env.ADS_OS_DATA || (DEMO ? 'demo-data' : 'data'));
if (DEMO && DATA === path.resolve(root, 'data')) { console.error('Demo mode never uses data/. Leave ADS_OS_DATA empty (demo-data/).'); process.exit(1); }
const KIT = fs.existsSync(path.join(root, 'kit', 'kit.js')) ? path.join(root, 'kit') : path.resolve(root, '../os-ui-kit');
const WEB = path.join(root, 'web');
const CONFIG_FILE = path.join(root, 'config', 'ads-os.config.json');
const LOCAL_CONFIG = path.join(DATA, 'config.local.json');
fs.mkdirSync(DATA, { recursive: true });

const readJSON = (p, fb) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fb; } };
const writeJSON = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + '.tmp', JSON.stringify(v, null, 2) + '\n'); fs.renameSync(p + '.tmp', p); };
const config = () => { const c = { ...readJSON(CONFIG_FILE, {}), ...readJSON(LOCAL_CONFIG, {}) }; delete c._toelichting; delete c._note; return c; };
const WORKSPACE = DEMO ? DATA : path.resolve(root, process.env.ADS_OS_WORKSPACE || config().workspace || '.');
const INTEL = path.join(WORKSPACE, 'intelligence');
fs.mkdirSync(INTEL, { recursive: true });
const SETTINGS = path.join(DATA, 'settings.local.json');
const settings = () => readJSON(SETTINGS, {});
const store = createStore({ workspace: WORKSPACE });
const ai = createAI({ root, config, settings, intelligence: () => INTEL });
const imageKeys = () => ({ openai: process.env.OPENAI_API_KEY || settings().openaiKey || null, google: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || settings().googleKey || null });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function sendFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, { error: 'not found' });
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'cache-control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}
function inside(base, rel) { let r; try { r = decodeURIComponent(rel); } catch { return null; } const p = path.resolve(base, '.' + path.sep + r); return p.startsWith(base + path.sep) || p === base ? p : null; }
function body(req, limit = 30e6) {
  return new Promise((ok, no) => { let n = 0; const c = []; req.on('data', (d) => { n += d.length; if (n > limit) { no(Object.assign(new Error('too large'), { status: 413 })); req.destroy(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });
}
const json = async (req) => JSON.parse((await body(req, 40e6)).toString('utf8') || '{}');
const fail = (res, e) => send(res, e.status || ((e.code === 'NO_AI' || e.code === 'NO_SKILL') ? 409 : 500), { error: e.message, code: e.code || undefined, diskRev: e.diskRev });
const safeName = (n, fb = 'file') => (String(n || fb).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[-.]+/, '').slice(0, 80) || fb);
const IMG_EXT = /\.(png|jpe?g|webp|svg|gif)$/i, FONT_EXT = /\.(woff2?|ttf|otf)$/i;

// ---------- brand (intelligence/) ----------
const BRAND_MD = ['voice.md', 'offer.md', 'products.md', 'audience.md'];
function listAssets(sub, re) { try { return fs.readdirSync(path.join(INTEL, sub)).filter((f) => re.test(f)).sort().map((f) => `${sub}/${f}`); } catch { return []; } }
function brand() {
  const md = {}; for (const f of BRAND_MD) { try { md[f] = fs.readFileSync(path.join(INTEL, f), 'utf8'); } catch { md[f] = ''; } }
  return { brand: readJSON(path.join(INTEL, 'brand.json'), {}), md, logos: listAssets('assets/logos', IMG_EXT), products: listAssets('assets/products', IMG_EXT), fonts: listAssets('fonts', FONT_EXT), hasSource: fs.existsSync(path.join(INTEL, 'sources', 'site.md')) };
}
const mdList = (title, items) => items?.length ? `${title}\n\n${items.map((x) => `- ${x}`).join('\n')}\n` : '';
function writeBrandMd(b) {
  const files = {
    'voice.md': `# Voice\n\n${b.voice?.summary || ''}\n\n${mdList('## Traits', b.voice?.traits)}\n${mdList('## Say', b.voice?.doSay)}\n${mdList('## Do not say', b.voice?.dontSay)}`,
    'offer.md': `# Offer\n\n${b.offer || ''}\n\n${mdList('## Proof found on the site', b.proof)}`,
    'products.md': `# Products\n\n${(b.products || []).map((p) => `## ${p.name}\n\n${p.description || ''}\n`).join('\n')}`,
    'audience.md': `# Audience\n\n${b.audience || ''}\n`,
  };
  for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(INTEL, f), t.replace(/\n{3,}/g, '\n\n').replace(/\s*\u2014\s*/g, ', '));
}
function archiveBrandFile(rel) {
  const p = inside(INTEL, rel); if (!p || !fs.existsSync(p) || !/^(assets|fonts)\//.test(rel)) throw Object.assign(new Error('not found'), { status: 404 });
  const dest = path.join(INTEL, '_archive', `${Date.now()}-${path.basename(p)}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.renameSync(p, dest);
  return path.relative(INTEL, dest);
}

// ---------- uploads (raw bytes in the body, name in the query) ----------
async function upload(req, res, q) {
  const name = safeName(q.get('name'), 'image.png');
  const target = q.get('target');
  let dir;
  if (target === 'brand') {
    const kind = q.get('kind');
    if (!['logos', 'products', 'fonts'].includes(kind)) return send(res, 400, { error: 'unknown kind' });
    if (kind === 'fonts' ? !FONT_EXT.test(name) : !IMG_EXT.test(name)) return send(res, 400, { error: kind === 'fonts' ? 'Use a .woff2, .woff, .ttf or .otf file.' : 'Use a PNG, JPG, WEBP or SVG file.' });
    dir = kind === 'fonts' ? path.join(INTEL, 'fonts') : path.join(INTEL, 'assets', kind);
  } else {
    if (!IMG_EXT.test(name)) return send(res, 400, { error: 'Use a PNG, JPG, WEBP or SVG file.' });
    dir = path.join(store.conceptDir(q.get('round'), q.get('concept')), 'images');
  }
  const buf = await body(req, 40e6);
  fs.mkdirSync(dir, { recursive: true });
  let file = name; if (fs.existsSync(path.join(dir, file))) file = file.replace(/(\.[a-z0-9]+)$/, `-${Date.now()}$1`);
  fs.writeFileSync(path.join(dir, file), buf);
  const rel = target === 'brand' ? path.relative(INTEL, path.join(dir, file)).split(path.sep).join('/') : `images/${file}`;
  send(res, 200, { file: rel });
}

const conceptOf = (b) => store.readConcept(b.round, b.concept);
const safeOf = (ratio) => config().formats?.[ratio]?.safe || { top: 60, right: 60, bottom: 60, left: 60 };

// ---------- demo wall (demo mode only; the helper lives in scripts/, which is not part of the package) ----------
let wallMod = null;
const wallLib = async () => {
  if (!wallMod) { try { wallMod = await import('./scripts/demo-wall.mjs'); } catch { throw Object.assign(new Error('The demo tools are not included in this copy.'), { status: 404 }); } }
  return wallMod;
};
let dirSet = null;
async function demoApi(req, res, p, m, u) {
  const w = await wallLib();
  const current = () => w.wallState(DATA).set || dirSet || 'placeholders';
  if (p === '/api/demo' && m === 'GET') {
    const set = current();
    return send(res, 200, { demo: true, set, sets: w.listSets(DATA), dir: !!dirSet, max: w.WALL_MAX, prefix: w.WALL_PREFIX, state: w.wallState(DATA), images: w.listSet(DATA, set).map((f) => `/ws/intelligence/assets/demo-images/${set}/${f}`) });
  }
  if (p === '/api/demo/wall' && m === 'POST') {
    const b = await json(req);
    let set = b.set || current();
    if (set === 'placeholders') w.ensurePlaceholders(DATA);
    if (!/^[a-z0-9-]+$/.test(set)) return send(res, 400, { error: 'bad set' });
    return send(res, 200, w.buildWall(DATA, { set, formats: config().formats, force: !!b.force }));
  }
  if (p === '/api/demo/set' && m === 'POST') return send(res, 200, { set: w.newPickSet(DATA) });
  if (p === '/api/demo/image' && m === 'POST') {
    const set = u.searchParams.get('set') || '';
    if (!/^pick-[a-z0-9]+$/.test(set)) return send(res, 400, { error: 'bad set' });
    const name = safeName(u.searchParams.get('name'), 'image.jpg').replace(/\.[a-z0-9]+$/, '') + '.jpg';
    const dir = path.join(INTEL, 'assets', 'demo-images', set); fs.mkdirSync(dir, { recursive: true });
    const n = fs.readdirSync(dir).length + 1;
    fs.writeFileSync(path.join(dir, `img-${String(n).padStart(3, '0')}-${name}`), await body(req, 20e6));
    return send(res, 200, { ok: true, count: n });
  }
  return send(res, 404, { error: 'not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'); const p = u.pathname; const m = req.method;
    // config and settings
    if (p === '/api/config' && m === 'GET') return send(res, 200, { ...config(), demo: DEMO, imageModelsInfo: MODELS });
    if (p === '/api/config' && m === 'PUT') { const b = await json(req); const keep = {}; for (const k of ['angles', 'avatars', 'defaultFormats', 'imageProvider', 'onboarded', 'qc']) if (b[k] !== undefined) keep[k] = b[k]; writeJSON(LOCAL_CONFIG, { ...readJSON(LOCAL_CONFIG, {}), ...keep }); return send(res, 200, config()); }
    if (p === '/api/settings' && m === 'GET') { const k = imageKeys(); return send(res, 200, { ...ai.status(), imageKeys: { openai: !!k.openai, google: !!k.google } }); }
    if (p === '/api/settings' && m === 'PUT') {
      const b = await json(req); const s = settings();
      for (const [k, f] of [['apiKey', 'apiKey'], ['openaiKey', 'openaiKey'], ['googleKey', 'googleKey']]) if (b[k] !== undefined) s[f] = b[k] ? String(b[k]).trim() : undefined;
      if (b.provider) s.provider = b.provider;
      writeJSON(SETTINGS, s); try { fs.chmodSync(SETTINGS, 0o600); } catch {}
      const k = imageKeys(); return send(res, 200, { ...ai.status(), imageKeys: { openai: !!k.openai, google: !!k.google } });
    }
    if (p === '/api/ai/check' && m === 'POST') return send(res, 200, await ai.check());

    if (DEMO && p.startsWith('/api/demo')) return await demoApi(req, res, p, m, u);

    // ads
    if (p === '/api/ads' && m === 'GET') return send(res, 200, store.list());
    if (p === '/api/sig' && m === 'GET') return send(res, 200, { sig: store.signature() });
    if (p === '/api/concept' && m === 'GET') return send(res, 200, store.readConcept(u.searchParams.get('round'), u.searchParams.get('concept')));
    if (p === '/api/concept' && m === 'POST') { const b = await json(req); return send(res, 200, store.createConcept(b.round, b)); }
    if (p === '/api/concept/archive' && m === 'POST') { const b = await json(req); return send(res, 200, { moved: store.archiveConcept(b.round, b.concept) }); }
    if (p === '/api/brief' && m === 'PUT') { const b = await json(req); return send(res, 200, store.saveBrief(b.round, b.concept, b.fields || {})); }
    if (p === '/api/ad' && m === 'PUT') { const b = await json(req); return send(res, 200, store.saveAd(b.round, b.concept, b.ad, { baseRev: b.baseRev, force: b.force })); }
    if (p === '/api/ad/version' && m === 'POST') { const b = await json(req); return send(res, 200, { version: store.saveVersion(b.round, b.concept) }); }
    if (p === '/api/ad/status' && m === 'POST') { const b = await json(req); return send(res, 200, store.setStatus(b.round, b.concept, b.status)); }
    if (p === '/api/ad/qc' && m === 'POST') { const b = await json(req); return send(res, 200, { qc: store.setQc(b.round, b.concept, b.variant, b.qc) }); }
    if (p === '/api/upload' && m === 'POST') return await upload(req, res, u.searchParams);
    if (p === '/api/export' && m === 'POST') {
      const q = u.searchParams; const dir = path.join(store.conceptDir(q.get('round'), q.get('concept')), 'exports');
      const name = safeName(q.get('name'), 'ad.png').replace(/\.png$/, '') + '.png';
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), await body(req, 40e6));
      return send(res, 200, { file: `exports/${name}` });
    }

    // brand
    if (p === '/api/brand' && m === 'GET') return send(res, 200, brand());
    if (p === '/api/brand' && m === 'PUT') {
      const b = await json(req);
      if (b.brand) writeJSON(path.join(INTEL, 'brand.json'), { ...readJSON(path.join(INTEL, 'brand.json'), {}), ...b.brand, updatedAt: new Date().toISOString() });
      for (const f of BRAND_MD) if (typeof b.md?.[f] === 'string') fs.writeFileSync(path.join(INTEL, f), b.md[f].replace(/\s*\u2014\s*/g, ', '));
      return send(res, 200, brand());
    }
    if (p === '/api/brand/archive' && m === 'POST') { const b = await json(req); return send(res, 200, { moved: archiveBrandFile(String(b.file || '')) }); }
    if (p === '/api/brand/fetch' && m === 'POST') {
      const b = await json(req); const log = [];
      const site = await readSite(String(b.url || ''), { intelligence: INTEL, log: (x) => log.push(x) });
      const prev = readJSON(path.join(INTEL, 'brand.json'), {});
      const next = { ...prev, url: site.url, name: prev.name || site.name, readAt: new Date().toISOString(), pages: site.pages,
        colours: site.colours.brand.map((c) => c.hex).concat(site.colours.neutral.slice(0, 2).map((c) => c.hex)),
        fonts: site.fonts.map((f) => f.family), logos: site.logos, productImages: site.products };
      let aiNote = null;
      if (b.useAI !== false) {
        try {
          const r = await ai.run('brand', site);
          Object.assign(next, { name: r.name || next.name, summary: r.summary, voice: r.voice, offer: r.offer, audience: r.audience, products: r.products, proof: r.proof, unknown: r.unknown, aiProvider: r.provider });
          writeBrandMd(next);
        } catch (e) { aiNote = e.code === 'NO_AI' ? 'No AI connected: colours, fonts, logos and images are saved; voice, offer and products stay empty.' : e.code === 'NO_SKILL' ? 'Colours, fonts, logos and images are saved. Describing voice, offer and products comes with an agent pack; until then you can write them yourself.' : `Claude could not describe the brand: ${e.message}`; }
      }
      writeJSON(path.join(INTEL, 'brand.json'), next);
      return send(res, 200, { ...brand(), note: aiNote, log: log.slice(0, 20) });
    }

    // AI tasks
    if (p === '/api/ai/matrix' && m === 'POST') {
      const b = await json(req);
      if (!NAME_RE.test(b.round || '')) return send(res, 400, { error: 'Round name: lowercase letters, digits and dashes.' });
      const cells = (b.cells || []).slice(0, 24); if (!cells.length) return send(res, 400, { error: 'Pick at least one cell in the matrix.' });
      const existing = (store.list().rounds.find((r) => r.id === b.round)?.concepts || []).map((c) => c.brief.hook).filter(Boolean);
      try {
        const r = await ai.run('matrix', { round: b.round, cells, formats: b.formats || config().defaultFormats, existing, note: b.note });
        const made = (r.concepts || []).slice(0, cells.length).map((c, i) => store.createConcept(b.round, { ...c, avatar: c.avatar || cells[i].avatar, angle: c.angle || cells[i].angle, formats: b.formats, imageModel: b.imageModel }));
        return send(res, 200, { provider: r.provider, concepts: made });
      } catch (e) { return fail(res, e); }
    }
    if (p === '/api/ai/hooks' && m === 'POST') { const b = await json(req); try { return send(res, 200, await ai.run('hooks', { concept: conceptOf(b) })); } catch (e) { return fail(res, e); } }
    if (p === '/api/ai/cleanup' && m === 'POST') { const b = await json(req); try { return send(res, 200, await ai.run('cleanup', { text: String(b.text || '').slice(0, 4000) })); } catch (e) { return fail(res, e); } }
    if (p === '/api/ai/prompt' && m === 'POST') {
      const b = await json(req); const c = conceptOf(b); const f = config().formats?.[b.ratio || '4:5'] || {};
      try {
        const r = await ai.run('prompt', { concept: c, ratio: b.ratio || '4:5', width: f.width, height: f.height, textZone: b.textZone, products: brand().products.slice(0, 6) });
        const both = `## OpenAI gpt-image\n${withRule(r.openai)}\n\n## Google Nano Banana\n${withRule(r.google)}`;
        store.saveBrief(b.round, b.concept, { prompt: both });
        return send(res, 200, { ...r, openai: withRule(r.openai), google: withRule(r.google) });
      } catch (e) { return fail(res, e); }
    }
    if ((p === '/api/ai/layout' || p === '/api/ai/qc') && m === 'POST') {
      const b = await json(req); const c = conceptOf(b); const f = config().formats?.[b.ratio] || {};
      const dir = path.join(store.conceptDir(b.round, b.concept), 'qc'); fs.mkdirSync(dir, { recursive: true });
      let imagePath = null;
      if (b.png) { imagePath = path.join(dir, `${p.endsWith('qc') ? 'check' : 'layout'}-${f.id || 'ad'}.png`); fs.writeFileSync(imagePath, Buffer.from(String(b.png).replace(/^data:image\/\w+;base64,/, ''), 'base64')); }
      try {
        if (p.endsWith('layout')) return send(res, 200, await ai.run('layout', { concept: c, ratio: b.ratio, width: f.width, height: f.height, palette: brand().brand.colours }, { imagePath }));
        return send(res, 200, await ai.run('qc', { concept: c, ratio: b.ratio, width: f.width, height: f.height, safe: safeOf(b.ratio), texts: b.texts || [], auto: b.auto }, { imagePath }));
      } catch (e) { return fail(res, e); }
    }
    if (p === '/api/image/generate' && m === 'POST') {
      const b = await json(req); const f = config().formats?.[b.ratio] || {};
      try { return send(res, 200, await generateImage({ provider: b.provider, keys: imageKeys(), models: config().imageModels, prompt: b.prompt, ratio: b.ratio, variantId: f.id, conceptDir: store.conceptDir(b.round, b.concept) })); }
      catch (e) { return fail(res, e); }
    }

    // files
    let mm;
    if ((mm = p.match(/^\/ws\/ads\/(.+)$/))) { const f = inside(store.ADS, mm[1]); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    if ((mm = p.match(/^\/ws\/intelligence\/(.+)$/))) { const f = inside(INTEL, mm[1]); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    if (p.startsWith('/kit/')) { const f = inside(KIT, p.slice(5)); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    if (DEMO && p.startsWith('/demo-site/')) { const f = inside(path.join(root, 'scripts', 'demo-site'), p.slice(11) || 'index.html'); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    const f = inside(WEB, p === '/' ? 'index.html' : p.slice(1));
    return f ? sendFile(req, res, f) : send(res, 403, {});
  } catch (e) { fail(res, e); }
});
server.listen(PORT, '127.0.0.1', () => console.log(`Ads OS is running at http://localhost:${PORT}  (workspace: ${WORKSPACE})${DEMO ? '  DEMO MODE: sample ads, not your data' : ''}`));
// Demo with your own images: ADS_OS_DEMO_DIR=/path/to/images npm run demo, then open /?demo
if (DEMO && process.env.ADS_OS_DEMO_DIR) wallLib().then((w) => { dirSet = w.importDir(DATA, path.resolve(process.env.ADS_OS_DEMO_DIR)); if (dirSet && w.wallState(DATA).set !== dirSet) w.buildWall(DATA, { set: dirSet, formats: config().formats }); console.log(dirSet ? `Demo images from ${process.env.ADS_OS_DEMO_DIR}: set ${dirSet}` : `No images found in ${process.env.ADS_OS_DEMO_DIR}`); }).catch((e) => console.error(e.message));
