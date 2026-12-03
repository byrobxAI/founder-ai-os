// Content OS, local server. Only node: modules (plus the optional @anthropic-ai/sdk for the AI connection).
// Start: `node server.mjs` (port 4790, or PORT=...). Listens on 127.0.0.1 only: files stay on this machine.
// Data: data/ (or CONTENT_OS_DATA=...): media/, thumbs/, state.json, config.local.json, settings.local.json. Nothing leaves the machine,
// except an AI request the user starts (to the Claude API or the local Claude Code).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAI } from './lib/ai.mjs';
import { createPlaybook } from './lib/playbook.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4790);
// Demo mode (CONTENT_OS_DEMO=1 or CONTENT_OS_DEMO_DIR): local only, for screen recordings. Never writes to the real
// data: uses demo-data/ by default, and refuses to start if the data folder is data/.
const DEMO_MODE = process.env.CONTENT_OS_DEMO === '1' || !!process.env.CONTENT_OS_DEMO_DIR;
const DATA = path.resolve(root, process.env.CONTENT_OS_DATA || (DEMO_MODE ? 'demo-data' : '../../content'));
// sample photos: CONTENT_OS_DEMO_DIR, else the demo company's own photos (examples/demo-company/photos/) if there are any
const DEMO_PHOTOS = path.join(root, 'examples', 'demo-company', 'photos');
const DEMO = process.env.CONTENT_OS_DEMO_DIR ? path.resolve(process.env.CONTENT_OS_DEMO_DIR) : (DEMO_MODE && fs.existsSync(DEMO_PHOTOS) ? DEMO_PHOTOS : null);
if (DEMO_MODE && DATA === path.resolve(root, 'data')) { console.error('Demo mode never writes to data/. Choose another CONTENT_OS_DATA or leave it empty (demo-data/).'); process.exit(1); }
// UI kit: the product package has its own copy in ./kit; the development folder uses the shared ../os-ui-kit
const KIT = fs.existsSync(path.join(root, 'kit', 'kit.js')) ? path.join(root, 'kit') : path.resolve(root, '../os-ui-kit');
const WEB = path.join(root, 'web');
const CONFIG_FILE = path.join(root, 'config', 'content-os.config.json');
const LOCAL_CONFIG = path.join(DATA, 'config.local.json');
for (const d of ['media', 'thumbs', 'briefs']) fs.mkdirSync(path.join(DATA, d), { recursive: true });

const readJSON = (p, fb) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fb; } };
const writeJSON = (p, v) => { fs.writeFileSync(p + '.tmp', JSON.stringify(v, null, 2)); fs.renameSync(p + '.tmp', p); };

// user settings (pillars, channels, posting days) go to data/config.local.json; the default config stays untouched
const config = () => ({ ...readJSON(CONFIG_FILE, {}), ...readJSON(LOCAL_CONFIG, {}) });
const STATE = path.join(DATA, 'state.json');
const state = () => readJSON(STATE, { posts: [], duplicates: [], hashes: {} });
const SETTINGS = path.join(DATA, 'settings.local.json');
const settings = () => readJSON(SETTINGS, {});
// Playbook: context files in config.contextPath (default context/). Demo mode uses its own copy in the demo data
// folder, seeded once from the demo company in examples/demo-company/, so the real context files are never touched.
const COMPANY_DIR = path.join(root, 'examples', 'demo-company');
const EXAMPLES = path.join(COMPANY_DIR, 'context');
const COMPANY = readJSON(path.join(COMPANY_DIR, 'company.json'), null);
if (DEMO_MODE && COMPANY?.name && !fs.existsSync(LOCAL_CONFIG)) writeJSON(LOCAL_CONFIG, { brand: { name: COMPANY.name } });
const DEMO_CONTEXT = path.join(DATA, 'context');
if (DEMO_MODE && !fs.existsSync(DEMO_CONTEXT) && fs.existsSync(EXAMPLES)) fs.cpSync(EXAMPLES, DEMO_CONTEXT, { recursive: true });
const contextDir = () => (DEMO_MODE ? DEMO_CONTEXT : path.resolve(root, config().contextPath || 'context'));
const playbook = createPlaybook({ root, config, contextDir, examplesDir: fs.existsSync(EXAMPLES) ? EXAMPLES : null, usageFile: path.join(DATA, 'usage.json') });
const ai = createAI({ root, config, settings, playbook });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.heic': 'image/heic', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/mp4', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8', '.pdf': 'application/pdf' };

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function sendFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, { error: 'not found' });
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range && /^bytes=/.test(range)) { // needed for video
      const [s, e] = range.slice(6).split('-'); const start = Number(s) || 0, end = e ? Number(e) : st.size - 1;
      res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'cache-control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}
// keep a path inside its base folder (no ../ escape); symlinks inside the kit (fonts) are allowed
function inside(base, rel) { const p = path.resolve(base, '.' + path.sep + decodeURIComponent(rel)); return p.startsWith(base + path.sep) || p === base ? p : null; }
function body(req, limit = 5e6) {
  return new Promise((ok, no) => { let n = 0; const c = []; req.on('data', (d) => { n += d.length; if (n > limit) { no(new Error('too large')); req.destroy(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });
}
const json = async (req) => JSON.parse((await body(req)).toString('utf8') || '{}');

// upload: streams to a temporary file and hashes on the way; same hash = duplicate
function upload(req, res, q) {
  const name = (q.get('name') || 'file').slice(0, 200), type = q.get('type') || '';
  const ext = (path.extname(name) || '').toLowerCase().replace(/[^.a-z0-9]/g, '') || (type.startsWith('video') ? '.mp4' : '.jpg');
  const tmp = path.join(DATA, 'media', `.up-${crypto.randomUUID()}`);
  const hash = crypto.createHash('sha256'); let size = 0;
  const out = fs.createWriteStream(tmp);
  req.on('data', (d) => { hash.update(d); size += d.length; });
  req.pipe(out);
  out.on('finish', () => {
    const h = hash.digest('hex'); const st = state();
    const known = st.hashes[h];
    if (known) { fs.unlinkSync(tmp); return send(res, 200, { hash: h, size, duplicateOf: known, file: path.basename(st.posts.find((p) => p.id === known)?.file || '') }); }
    const file = `${h.slice(0, 16)}${ext}`;
    fs.renameSync(tmp, path.join(DATA, 'media', file));
    send(res, 200, { hash: h, size, duplicateOf: null, file });
  });
  out.on('error', (e) => send(res, 500, { error: e.message }));
}

// Carousel brief: the slide text of one post as Markdown and JSON in data/briefs/, for a design tool to read later.
// Content OS renders nothing itself.
function writeBrief(post) {
  const c = config();
  const slug = String(post.hook || post.brief || post.name || 'post').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48).replace(/^-+|-+$/g, '') || 'post';
  const base = `${post.date || 'unplanned'}-${slug}`;
  const pillar = c.pillars?.find((x) => x.id === post.pillar)?.name || null;
  const slides = (post.slides || []).filter((x) => (x.title || '').trim() || (x.body || '').trim()).map((x, i) => ({ n: i + 1, role: x.role || '', title: x.title || '', body: x.body || '' }));
  const brief = { type: 'content-os/carousel-brief', version: 1, createdAt: new Date().toISOString(), post: { id: post.id, date: post.date || null, channel: post.channel || null, pillar, format: post.format, brief: post.brief || '', hook: post.hook || '', caption: post.caption || '' }, brand: { name: c.brand?.name || '' }, slides };
  const md = [`# Carousel brief: ${post.hook || post.brief || 'post'}`, '', `- Date: ${post.date || 'unplanned'}`, `- Channel: ${post.channel || ''}`, `- Pillar: ${pillar || 'none'}`, `- Brief: ${post.brief || ''}`, '', '## Slides', '',
    ...slides.flatMap((x) => [`### ${x.n}${x.role ? ` · ${x.role}` : ''}`, '', x.title, ...(x.body ? ['', x.body] : []), '']),
    '## Caption', '', post.caption || '(empty)', ''].join('\n');
  writeJSON(path.join(DATA, 'briefs', `${base}.json`), brief);
  fs.writeFileSync(path.join(DATA, 'briefs', `${base}.md`), md);
  const show = (f) => { const r = path.relative(root, f); return r.startsWith('..') ? f : r; };
  return { ok: true, files: [show(path.join(DATA, 'briefs', `${base}.md`)), show(path.join(DATA, 'briefs', `${base}.json`))], slides: slides.length };
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'); const p = u.pathname; const m = req.method;
    if (p === '/api/config' && m === 'GET') return send(res, 200, config());
    if (p === '/api/config' && m === 'PUT') { const b = await json(req); const keep = {}; for (const k of ['channels', 'pillars', 'postDays', 'postsPerDay', 'brand', 'onboarded']) if (b[k] !== undefined) keep[k] = b[k]; writeJSON(LOCAL_CONFIG, { ...readJSON(LOCAL_CONFIG, {}), ...keep }); return send(res, 200, config()); }
    if (p === '/api/state' && m === 'GET') return send(res, 200, state());
    if (p === '/api/state' && m === 'PUT') { const b = await json(req); const st = { version: 2, posts: b.posts || [], duplicates: b.duplicates || [], hashes: {} }; for (const x of st.posts) if (x.hash) st.hashes[x.hash] = x.id; writeJSON(STATE, st); return send(res, 200, { ok: true }); }
    if (p === '/api/media' && m === 'POST') return upload(req, res, u.searchParams);
    let mm;
    if ((mm = p.match(/^\/api\/thumb\/([a-z0-9-]+)$/)) && m === 'PUT') { const b = await json(req); const data = String(b.dataUrl || '').replace(/^data:image\/\w+;base64,/, ''); fs.writeFileSync(path.join(DATA, 'thumbs', `${mm[1]}.jpg`), Buffer.from(data, 'base64')); return send(res, 200, { thumb: `/thumbs/${mm[1]}.jpg` }); }
    if (p === '/api/settings' && m === 'GET') return send(res, 200, ai.status());
    if (p === '/api/settings' && m === 'PUT') { const b = await json(req); const s = settings(); if (b.apiKey !== undefined) s.apiKey = b.apiKey ? String(b.apiKey).trim() : undefined; if (b.provider) s.provider = b.provider; writeJSON(SETTINGS, s); try { fs.chmodSync(SETTINGS, 0o600); } catch {} return send(res, 200, ai.status()); }
    if (p === '/api/ai/check' && m === 'POST') return send(res, 200, await ai.check());
    if (p === '/api/ai/ideas' && m === 'POST') {
      const b = await json(req);
      try { return send(res, 200, await ai.run('ideas', { month: String(b.month || ''), count: Math.max(1, Math.min(31, Number(b.count) || 1)), days: (b.days || []).slice(0, 31), existing: (b.existing || []).slice(0, 80) })); }
      catch (e) { return send(res, (e.code === 'NO_AI' || e.code === 'NO_SKILL') ? 409 : 502, { error: e.message, code: e.code || 'AI_ERROR' }); }
    }
    if ((mm = p.match(/^\/api\/ai\/(hooks|caption|cleanup|review|slides)$/)) && m === 'POST') {
      const b = await json(req); const post = state().posts.find((x) => x.id === b.postId);
      if (!post) return send(res, 404, { error: 'post not found' });
      Object.assign(post, b.patch || {});
      try {
        const out = await ai.run(mm[1], post, { thumbPath: path.join(DATA, 'thumbs', `${post.id}.jpg`), mediaPath: post.file ? path.join(DATA, 'media', post.file) : null });
        return send(res, 200, out);
      } catch (e) { return send(res, (e.code === 'NO_AI' || e.code === 'NO_SKILL') ? 409 : 502, { error: e.message, code: e.code || 'AI_ERROR' }); }
    }
    if (p === '/api/playbook' && m === 'GET') return send(res, 200, playbook.list());
    if ((mm = p.match(/^\/api\/playbook\/(file|example|skill|guide)\/([a-z0-9-]+)$/))) {
      const [, kind, id] = mm;
      if (kind === 'file' && m === 'PUT') { const b = await json(req); const r = playbook.write(id, b.text); return r ? send(res, 200, r) : send(res, 404, { error: 'not found' }); }
      if (m !== 'GET') return send(res, 405, { error: 'method not allowed' });
      const r = kind === 'file' ? playbook.read(id) : kind === 'example' ? playbook.example(id) : kind === 'skill' ? playbook.skill(id) : playbook.guide(id);
      return r ? send(res, 200, r) : send(res, 404, { error: 'not found' });
    }
    if (p === '/api/ai/context' && m === 'POST') {
      const b = await json(req); const it = playbook.item(String(b.id || ''));
      if (!it) return send(res, 404, { error: 'not found' });
      try { return send(res, 200, await ai.run('context', { title: it.title, file: it.file, summary: it.summary, sections: it.sections || [], answers: (b.answers || []).slice(0, 8).map((a) => ({ q: String(a.q || '').slice(0, 300), a: String(a.a || '').slice(0, 4000) })) })); }
      catch (e) { return send(res, (e.code === 'NO_AI' || e.code === 'NO_SKILL') ? 409 : 502, { error: e.message, code: e.code || 'AI_ERROR' }); }
    }
    if ((mm = p.match(/^\/api\/brief\/([a-z0-9-]+)$/)) && m === 'POST') {
      const post = state().posts.find((x) => x.id === mm[1]);
      if (!post) return send(res, 404, { error: 'post not found' });
      return send(res, 200, writeBrief(post));
    }
    if (p === '/api/demo') { if (!DEMO_MODE) return send(res, 200, { demo: false }); return send(res, 200, { demo: true, company: COMPANY ? { name: COMPANY.name, note: COMPANY.note, logo: COMPANY.logo ? '/demo-company/logo' : null, logoDark: COMPANY.logoDark ? '/demo-company/logo-dark' : null } : null, files: DEMO ? fs.readdirSync(DEMO).filter((f) => TYPES[path.extname(f).toLowerCase()]?.match(/^image/)).sort() : [] }); }
    if ((p === '/demo-company/logo' || p === '/demo-company/logo-dark') && DEMO_MODE && COMPANY?.logo) { const f = inside(COMPANY_DIR, p.endsWith('-dark') && COMPANY.logoDark ? COMPANY.logoDark : COMPANY.logo); return f ? sendFile(req, res, f) : send(res, 404, {}); }
    if (p.startsWith('/demo/') && DEMO) { const f = inside(DEMO, p.slice(6)); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    if (p.startsWith('/media/')) { const f = inside(path.join(DATA, 'media'), p.slice(7)); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    if (p.startsWith('/thumbs/')) { const f = inside(path.join(DATA, 'thumbs'), p.slice(8)); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    if (p.startsWith('/kit/')) { const f = inside(KIT, p.slice(5)); return f ? sendFile(req, res, f) : send(res, 403, {}); }
    const f = inside(WEB, p === '/' ? 'index.html' : p.slice(1));
    return f ? sendFile(req, res, f) : send(res, 403, {});
  } catch (e) { send(res, 500, { error: e.message }); }
});
server.requestTimeout = 0; // large videos
server.listen(PORT, '127.0.0.1', () => console.log(`Content OS is running at http://localhost:${PORT}  (data: ${DATA})${DEMO_MODE ? '  DEMO MODE' : ''}`));
