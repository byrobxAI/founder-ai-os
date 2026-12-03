// Founder AIOS, Mission Control app (apps/mission-control/): one local app with the OS tree in the sidebar (Home, Brain, Marketing, Playbook, Settings).
// No dependencies and no database: it reads and writes plain files in this folder. Listens on 127.0.0.1 only.
//
//   npm start (root folder)          your own company   http://localhost:4780
//   npm run demo     made-up demo company (examples/demo/), read-only   http://localhost:4785
//
// Mission Control (Today, Approve) comes from apps/mission-control/mission_control.py, so the app and Claude Code see the same queue.
// Content and Ads are their own apps in apps/; the shell starts them on request and shows them inside the page.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createOps, CURRENCIES, VAT_PRESETS } from './ops.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const WEB = path.join(HERE, 'web');
const DEMO = process.argv.includes('--demo') || process.env.FOUNDER_AI_OS_DEMO === '1';
const DATA = DEMO ? path.join(ROOT, 'examples', 'demo') : ROOT;
const BRAIN = path.join(DATA, 'brain');
const PORT = Number(process.env.PORT) || (DEMO ? 4785 : 4780);
const STATE = path.join(ROOT, 'founder-ai-os.json');
const PY = process.platform === 'win32' ? 'python' : 'python3';
const children = new Map();
const OPS = createOps({ root: ROOT, data: DATA, demo: DEMO });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const readText = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const version = () => readText(path.join(ROOT, 'VERSION')).trim() || '0.0.0';
const modulesFile = () => readJSON(path.join(ROOT, 'modules.json'), { modules: [] });

// ---------- add-ons ----------
// addons.json lists the studios, packs and other AIOS products. Founder AIOS works fully without them.
// Installed = the folder is there (a studio in apps/<id>/, a pack as packs/<id>/pack.json; {module} in the path means
// one folder per part, as the Agent Pack has). Nothing is fetched online.
const addonsFile = () => readJSON(path.join(ROOT, 'addons.json'), { studios: [], packs: [], os: [] });
const exists = (rel) => { const f = inside(ROOT, rel); return !!f && f !== ROOT && fs.existsSync(f); };
const isInstalled = (a) => {
  const d = a.detect || {};
  if (!d.path) return false;
  if (d.path.includes('{module}')) return (a.modules || []).some((m) => exists(d.path.replace('{module}', m)));
  return exists(d.type === 'folder' ? path.join(d.path, d.file || '') : d.path);
};
const installedModules = (a) => {
  const d = a.detect || {};
  if (!d.path || !d.path.includes('{module}')) return isInstalled(a) ? a.modules || [] : [];
  return (a.modules || []).filter((m) => exists(d.path.replace('{module}', m)));
};
// add-on hints (menu placeholders, one hint per screen, footer link): on unless switched off in Settings > Add-ons
const hintsOn = () => (DEMO ? readJSON(path.join(DATA, 'company.json'), {}).addonHints !== false : readJSON(STATE, {}).addonHints !== false);
function addons() {
  const a = addonsFile();
  const pick = (x) => ({ ...x, installed: isInstalled(x), installedModules: installedModules(x) });
  return { site: a.site || '', studios: (a.studios || []).map(pick), packs: (a.packs || a.teams || []).map(pick), os: a.os || [] };
}
// an installed studio becomes a part of the menu like Content and Ads (group and name from addons.json)
function studioModules() {
  return addons().studios.filter((x) => x.installed).map((x) => ({
    id: x.id, group: (x.menu && x.menu.group) || 'marketing', name: (x.menu && x.menu.name) || x.name, enabled: true, agent: 'studio',
    path: `apps/${x.id}/`, standalone: true, addon: true,
    // start, port, and for demo mode demoPort plus the env or args that put the studio on its own sample data
    ...(x.app && x.app.port ? { app: { start: x.app.start || 'npm start', port: x.app.port, ...(x.app.demoPort ? { demoPort: x.app.demoPort } : {}), ...(x.app.demo ? { demo: x.app.demo } : {}) } } : {}),
    sections: [{ id: 'app', name: 'Open app' }],
  }));
}
const allModules = () => [...modulesFile().modules, ...studioModules()];
// a path from the browser must stay inside its base folder
const inside = (base, rel) => { const f = path.resolve(base, '.' + path.sep + String(rel || '')); return f === base || f.startsWith(base + path.sep) ? f : null; };

function send(res, code, body, type = 'application/json; charset=utf-8') {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(data);
}
function sendFile(res, f) {
  fs.readFile(f, (err, buf) => (err ? send(res, 404, { error: 'not found' }) : send(res, 200, buf, TYPES[path.extname(f)] || 'application/octet-stream')));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const parts = [];
    req.on('data', (c) => { n += c.length; if (n > 1_000_000) { reject(new Error('too large')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { resolve(parts.length ? JSON.parse(Buffer.concat(parts).toString('utf8')) : {}); } catch { reject(new Error('bad json')); } });
  });
}
const run = (cmd, args, opts = {}) => new Promise((resolve) => {
  execFile(cmd, args, { timeout: 20000, maxBuffer: 8_000_000, ...opts }, (err, stdout, stderr) => resolve({ ok: !err, out: String(stdout || ''), err: String(stderr || (err && err.message) || '') }));
});
const portOpen = (port) => new Promise((resolve) => {
  const s = net.connect({ port, host: '127.0.0.1' });
  s.setTimeout(400);
  s.on('connect', () => { s.destroy(); resolve(true); });
  s.on('error', () => resolve(false));
  s.on('timeout', () => { s.destroy(); resolve(false); });
});
const frontmatter = (text) => {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!m) return { fm: {}, body: text };
  const fm = {};
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0 && !line.startsWith(' ')) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"|"$/g, ''); }
  return { fm, body: m[2] };
};
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'note';
const today = () => new Date().toISOString().slice(0, 10);

// ---------- state ----------
function company() {
  if (DEMO) return readJSON(path.join(DATA, 'company.json'), { name: 'Demo company' });
  const s = readJSON(STATE, {});
  return { name: s.company || '', oneLine: s.oneLine || '' };
}
// base currency plus country and VAT preset (set in the wizard and in Settings); Sales shows values in this currency,
// Finance will use the same setting. Without a currency, values show as plain numbers.
function money() {
  const m = (DEMO ? readJSON(path.join(DATA, 'company.json'), {}).money : readJSON(STATE, {}).money) || {};
  return { currency: CURRENCIES.includes(m.currency) ? m.currency : '', country: m.country || '', vat: typeof m.vat === 'number' ? m.vat : null };
}
function setMoney(input) {
  const currency = String(input.currency || '').toUpperCase();
  if (!CURRENCIES.includes(currency)) return { error: 'Choose a currency from the list.' };
  const preset = VAT_PRESETS.find((p) => p.id === input.country) || VAT_PRESETS.find((p) => p.id === 'custom');
  const rate = preset.rate ?? Number(input.vat);
  if (!Number.isFinite(rate) || rate < 0 || rate > 50) return { error: 'Fill in a VAT rate between 0 and 50.' };
  const s = readJSON(STATE, {});
  s.money = { currency, country: preset.id, vat: rate };
  fs.writeFileSync(STATE, JSON.stringify(s, null, 2) + '\n');
  return { ok: true, money: s.money };
}
async function appStatus(m) {
  if (!m.app) return null;
  const port = DEMO ? m.app.demoPort || m.app.port : m.app.port;
  return { port, running: await portOpen(port), demo: DEMO && !!m.app.demo };
}
async function state() {
  const s = readJSON(STATE, {});
  const mods = [];
  for (const m of allModules()) mods.push({ ...m, status: await appStatus(m) });
  return { demo: DEMO, hints: hintsOn(), addons: addons(), version: version(), company: company(), money: money(), currencies: CURRENCIES, vatPresets: VAT_PRESETS, onboarded: DEMO || !!s.onboarded, modules: mods };
}

// ---------- Mission Control ----------
async function missionControl(args) {
  const r = await run(PY, [path.join(HERE, 'mission_control.py'), ...args], { cwd: ROOT, env: { ...process.env, FOUNDER_AI_OS_ROOT: DATA, ...(DEMO ? { FOUNDER_AI_OS_READONLY: '1' } : {}) } });
  return r;
}

// ---------- Brain ----------
const BRAIN_SKIP = new Set(['.claude', 'output', 'Archive', 'templates', 'governance', '.git']);
function brainTree() {
  const out = [];
  (function walk(dir, rel) {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith('.') || BRAIN_SKIP.has(e.name)) continue;
      const p = path.join(dir, e.name), r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(p, r);
      else if (e.name.endsWith('.md') && !['CLAUDE.md', 'AGENTS.md'].includes(e.name)) {
        const text = readText(p); const { fm, body: b } = frontmatter(text);
        const h1 = /^#\s+(.+)$/m.exec(b);
        // empty = a placeholder, or a skeleton page that is still a draft without an owner
        const isEmpty = /\{\{[^}]+\}\}|\[FILL IN\]/.test(text) || (fm.status === 'draft' && !fm.owner);
        out.push({ path: r, folder: rel.split('/')[0] || '', title: fm.title || (h1 ? h1[1].trim() : e.name.replace(/\.md$/, '').replace(/[-_]/g, ' ')),
          status: isEmpty ? 'empty' : 'filled', owner: fm.owner || '', review: fm.review || fm['review-by'] || '' });
      }
    }
  })(BRAIN, '');
  return out;
}
function proposals() {
  const dir = path.join(BRAIN, 'proposals');
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md'); } catch {}
  return files.sort().map((f) => { const t = readText(path.join(dir, f)); const { fm, body: b } = frontmatter(t); return { path: `proposals/${f}`, title: fm.title || f.replace(/\.md$/, ''), date: fm.date || '', target: fm.target || '', summary: b.trim().split('\n').find((l) => l.trim() && !l.startsWith('#')) || '' }; });
}

// ---------- Playbook ----------
function skillsIn(dir, label, where) {
  const out = [];
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const f = path.join(dir, e.name, 'SKILL.md');
    if (!fs.existsSync(f)) continue;
    const { fm } = frontmatter(readText(f));
    out.push({ name: fm.name || e.name, description: (fm.description || '').replace(/^["']|["']$/g, ''), label, where, path: path.relative(ROOT, f) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
// Installed agent packs: a folder in packs/ with a valid pack.json. Folders without pack.json, or whose name starts
// with _ or ., are not packs (examples, drafts).
function installedPacks() {
  let dirs = [];
  try { dirs = fs.readdirSync(path.join(ROOT, 'packs'), { withFileTypes: true }).filter((e) => e.isDirectory() && !/^[_.]/.test(e.name)); } catch {}
  const out = [];
  for (const d of dirs) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'packs', d.name, 'pack.json'), 'utf8'));
      if (j.id !== d.name) continue;
      out.push({ id: j.id, type: j.type || 'team', name: j.name || j.id, version: j.version || '', modules: Array.isArray(j.modules) ? j.modules : [], worker: j.worker, lead: j.lead, summary: j.summary || '' });
    } catch {}
  }
  return out;
}
function playbook() {
  // copies install.py made of pack skills and agents in .claude/ are shown under their pack, not as basic
  const owned = new Set(Object.values(readJSON(path.join(ROOT, '.claude', 'packs.json'), {})).flat());
  const notOwned = (x) => !owned.has(path.dirname(x.path)) && !owned.has(x.path);
  const groups = [
    { id: 'rhythm', name: 'Operator, rhythm and brain', where: '.claude/skills/', skills: skillsIn(path.join(ROOT, '.claude', 'skills'), 'basic', 'root').filter(notOwned) },
  ];
  for (const m of allModules()) {
    if (!m.enabled || m.group === 'home' || m.group === 'brain') continue;
    groups.push({ id: m.id, name: m.name, where: `${m.path}skills/`, skills: skillsIn(path.join(ROOT, m.path, 'skills'), 'basic', m.path) });
  }
  const packs = installedPacks();
  for (const p of packs) {
    groups.push({ id: `pack-${p.id}`, name: p.name, where: `packs/${p.id}/skills/`, skills: skillsIn(path.join(ROOT, 'packs', p.id, 'skills'), p.id, `packs/${p.id}`) });
    // a skill pack (type "skills") has no team folder: only its skills/ count
    if (p.type === 'skills' && !p.worker) continue;
    const team = path.join(ROOT, 'packs', p.id, p.worker || p.id, '.claude', 'skills');
    groups.push({ id: `pack-${p.id}-team`, name: `${p.name}: team`, where: `packs/${p.id}/${p.worker || p.id}/.claude/skills/`, skills: skillsIn(team, p.id, `packs/${p.id}/${p.worker || p.id}`) });
  }
  const agentsIn = (dir, label, rel) => {
    try {
      return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
        const { fm } = frontmatter(readText(path.join(dir, f)));
        return { name: fm.name || f.replace(/\.md$/, ''), description: (fm.description || '').replace(/^["']|["']$/g, ''), label, path: `${rel}/${f}` };
      });
    } catch { return []; }
  };
  const agents = agentsIn(path.join(ROOT, '.claude', 'agents'), 'basic', '.claude/agents').filter(notOwned);
  for (const p of packs) agents.push(...agentsIn(path.join(ROOT, 'packs', p.id, p.worker || p.id, '.claude', 'agents'), p.id, `packs/${p.id}/${p.worker || p.id}/.claude/agents`));
  const context = brainTree().filter((p) => p.path.startsWith('knowledge/brand-core/'));
  const docs = [{ name: 'README', path: 'README.md' }, { name: 'Operator', path: 'CLAUDE.md' }, { name: 'Packs', path: 'packs/README.md' }];
  for (const m of modulesFile().modules) if (m.enabled && m.group !== 'home' && m.group !== 'brain') docs.push({ name: m.app ? `${m.name} app` : m.name, path: `${m.path}README.md` }, { name: `${m.name} setup`, path: `${m.path}SETUP.md` });
  for (const p of packs) docs.push({ name: p.name, path: `packs/${p.id}/README.md` });
  return { groups, agents, packs, context, docs: docs.filter((d) => fs.existsSync(path.join(ROOT, d.path))) };
}

// ---------- Integrations ----------
async function integrations() {
  const ver = async (cmd, args) => { const r = await run(cmd, args, { timeout: 8000 }); return r.ok ? (r.out || r.err).trim().split('\n')[0] : ''; };
  const [claude, node, py] = await Promise.all([ver('claude', ['--version']), Promise.resolve(process.version), ver(PY, ['--version'])]);
  const keyFile = (rel) => { const j = readJSON(path.join(ROOT, rel), null); return !!(j && Object.entries(j).some(([k, v]) => /key/i.test(k) && typeof v === 'string' && v.length > 8)); };
  const items = [
    { id: 'claude-code', name: 'Claude Code', kind: 'Engine', on: !!claude, detail: claude || 'Not found. Install it from claude.com/claude-code. The operator and the AI buttons in the apps use it.' },
    { id: 'node', name: 'Node.js', kind: 'Runtime', on: true, detail: `${node}. Runs this app and the Content and Ads apps.` },
    { id: 'python', name: 'Python', kind: 'Runtime', on: !!py, detail: py || 'Not found. Mission Control (Today, Approve) needs Python 3.8 or newer.' },
  ];
  const mods = modulesFile().modules;
  const cdata = (mods.find((m) => m.id === 'content')?.data || 'content/').replace(/\/$/, '');
  if (mods.find((m) => m.id === 'content' && m.enabled)) items.push({ id: 'content-api', name: 'Claude API key (Content)', kind: 'Optional', on: keyFile(`${cdata}/settings.local.json`), detail: `Only needed without Claude Code. Set it in the Content app, Settings. Stored in ${cdata}/, never in git.` });
  if (mods.find((m) => m.id === 'ads' && m.enabled)) items.push({ id: 'ads-keys', name: 'Image model keys (Ads)', kind: 'Optional', on: keyFile('apps/ads/data/config.local.json'), detail: 'OpenAI or Google key for generating images, or import your own images. Set it in the Ads app, Settings. Stored in apps/ads/data/, never in git.' });
  return { items };
}

// ---------- apps ----------
async function startApp(id) {
  const m = allModules().find((x) => x.id === id && x.enabled && x.app);
  if (!m) return { error: 'unknown app' };
  const st = await appStatus(m);
  if (st.running) return { ok: true, port: st.port, already: true };
  if (DEMO && !m.app.demo) return { error: `${m.name} has no demo mode. Run the shell without --demo to use it.` };
  const cwd = path.join(ROOT, m.path);
  const env = { ...process.env, PORT: String(st.port) };
  Object.assign(env, m.app.env || {});
  if (DEMO && m.app.demo) Object.assign(env, m.app.demo.env || {});
  const child = spawn(process.execPath, ['server.mjs', ...(DEMO && m.app.demo ? m.app.demo.args || [] : [])], { cwd, env, stdio: 'ignore' });
  children.set(id, child);
  child.on('exit', () => children.delete(id));
  for (let i = 0; i < 30; i++) { if (await portOpen(st.port)) return { ok: true, port: st.port }; await new Promise((r) => setTimeout(r, 200)); }
  return { error: `${m.name} did not start on port ${st.port}. Run npm start inside ${m.path} to see why.` };
}

// ---------- setup ----------
function setup(input) {
  const s = readJSON(STATE, {});
  const name = String(input.company || '').trim().slice(0, 120);
  if (!name) return { error: 'Fill in the name of your company.' };
  Object.assign(s, { version: version(), company: name, oneLine: String(input.oneLine || '').trim().slice(0, 300), onboarded: true, setupDate: today() });
  const cur = String(input.currency || '').toUpperCase(), preset = VAT_PRESETS.find((p) => p.id === input.country);
  if (CURRENCIES.includes(cur)) s.money = { currency: cur, country: preset ? preset.id : '', vat: preset && preset.rate != null ? preset.rate : null };
  fs.writeFileSync(STATE, JSON.stringify(s, null, 2) + '\n');
  // the answers go into the brain as a raw note; /start turns them into pages (never direct edits)
  const raw = path.join(BRAIN, 'raw');
  fs.mkdirSync(raw, { recursive: true });
  const bullets = [`- Company: ${name}`, input.oneLine && `- What we do: ${String(input.oneLine).trim()}`,
    input.audience && `- Who we serve: ${String(input.audience).trim()}`, input.goal && `- Goal for the next 90 days: ${String(input.goal).trim()}`].filter(Boolean);
  fs.writeFileSync(path.join(raw, `${today()}-setup-answers.md`), `---\ntype: raw-note\ndate: ${today()}\nsource: setup wizard\n---\n\n# Setup answers\n\n${bullets.join('\n')}\n\nRun /start in Claude Code to turn this into brain pages.\n`);
  // modules on or off
  if (Array.isArray(input.modules)) {
    const mf = modulesFile();
    for (const m of mf.modules) if (m.group === 'marketing' || m.group === 'operations') m.enabled = input.modules.includes(m.id);
    fs.writeFileSync(path.join(ROOT, 'modules.json'), JSON.stringify(mf, null, 2) + '\n');
  }
  return { ok: true };
}

// ---------- routes ----------
const readOnly = (res) => send(res, 403, { error: 'Demo mode is read-only. Start without --demo to work on your own company.' });

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const p = decodeURIComponent(u.pathname);
  try {
    if (p === '/api/state') return send(res, 200, await state());
    if (p === '/api/today') {
      const r = await missionControl(['--json']);
      if (!r.ok) return send(res, 500, { error: 'Mission Control did not run. Is Python 3.8 or newer installed?', detail: r.err.slice(-400) });
      return send(res, 200, JSON.parse(r.out));
    }
    if (p === '/api/approve' && req.method === 'POST') {
      if (DEMO) return readOnly(res);
      const b = await body(req);
      if (!/^(task|outreach):[\w.-]+$/.test(b.id || '') || !['done', 'back'].includes(b.action)) return send(res, 400, { error: 'Only tasks and outreach drafts can be set here.' });
      const r = await missionControl([`--${b.action}`, b.id, '--note', String(b.note || '').slice(0, 400)]);
      return send(res, r.ok ? 200 : 400, r.ok ? { ok: true } : { error: (r.err || r.out).trim().split('\n').pop() });
    }
    if (p === '/api/brain') return send(res, 200, { pages: brainTree(), proposals: proposals() });
    if (p === '/api/file') {
      let base = u.searchParams.get('base') === 'brain' ? BRAIN : ROOT;
      let f = inside(base, u.searchParams.get('path'));
      // demo: files of the demo company (outreach drafts) live in examples/demo/
      if (DEMO && base === ROOT && (!f || !fs.existsSync(f))) { base = DATA; f = inside(DATA, u.searchParams.get('path')); }
      if (!f || !f.endsWith('.md') || !fs.existsSync(f)) return send(res, 404, { error: 'not found' });
      return send(res, 200, { path: path.relative(base, f), text: readText(f) });
    }
    if (p === '/api/capture' && req.method === 'POST') {
      if (DEMO) return readOnly(res);
      const b = await body(req);
      const text = String(b.text || '').trim();
      if (!text) return send(res, 400, { error: 'Write something first.' });
      const dir = path.join(BRAIN, 'raw'); fs.mkdirSync(dir, { recursive: true });
      const name = `${today()}-${slug(text.split('\n')[0])}.md`;
      fs.writeFileSync(path.join(dir, name), `---\ntype: raw-note\ndate: ${today()}\nsource: capture in the app\n---\n\n${text}\n`);
      return send(res, 200, { ok: true, path: `raw/${name}` });
    }
    if (p === '/api/playbook') return send(res, 200, playbook());
    if (p === '/api/money' && req.method === 'POST') {
      if (DEMO) return readOnly(res);
      const r = setMoney(await body(req));
      return send(res, r.error ? 400 : 200, r);
    }
    // Sales and Projects: in demo mode changes stay in memory (never written), so you can try everything
    if (p.startsWith('/api/sales') || p.startsWith('/api/projects')) {
      const parts = p.split('/').filter(Boolean); // api, sales|projects, ...
      const reply = (r) => send(res, r && r.error ? 400 : r ? 200 : 404, r || { error: 'not found' });
      if (req.method === 'GET') {
        if (p === '/api/sales') return send(res, 200, { ...OPS.sales.list(), money: money() });
        if (p === '/api/projects') return send(res, 200, OPS.projects.list());
        if (parts[1] === 'sales' && parts[2] === 'leads' && parts[3]) return reply(OPS.sales.get(parts[3]) && { lead: OPS.sales.get(parts[3]), ...OPS.sales.list(), money: money() });
        if (parts[1] === 'projects' && parts[2]) return reply(OPS.projects.get(parts[2]) && { project: OPS.projects.get(parts[2]), ...OPS.projects.list() });
        return reply(null);
      }
      if (req.method !== 'POST') return send(res, 405, { error: 'method' });
      const b = await body(req);
      if (parts[1] === 'sales') {
        if (parts[2] === 'leads' && !parts[3]) return reply(OPS.sales.create(b));
        if (parts[2] === 'leads' && parts[3] && !parts[4]) return reply(OPS.sales.update(parts[3], b));
        if (parts[2] === 'leads' && parts[4] === 'log') return reply(OPS.sales.log(parts[3], b));
        if (parts[2] === 'leads' && parts[4] === 'note') return reply(OPS.sales.note(parts[3], b));
        if (parts[2] === 'bulk') return reply(OPS.sales.bulk(b));
        if (parts[2] === 'restore') return reply(OPS.sales.restore(b));
        if (parts[2] === 'outreach') return reply(OPS.sales.outreach(b));
      } else {
        if (!parts[2]) return reply(OPS.projects.create(b));
        if (parts[2] && !parts[3]) return reply(OPS.projects.update(parts[2], b));
        if (parts[3] === 'task') return reply(OPS.projects.task(parts[2], b));
      }
      return reply(null);
    }
    if (p === '/api/hints' && req.method === 'POST') {
      if (DEMO) return readOnly(res);
      const b = await body(req); const s = readJSON(STATE, {});
      s.addonHints = !!b.on; fs.writeFileSync(STATE, JSON.stringify(s, null, 2) + '\n');
      return send(res, 200, { ok: true, hints: s.addonHints });
    }
    if (p === '/api/integrations') return send(res, 200, await integrations());
    if (p.startsWith('/api/apps/') && p.endsWith('/start') && req.method === 'POST') {
      const r = await startApp(p.split('/')[3]);
      return send(res, r.error ? 400 : 200, r);
    }
    if (p === '/api/modules' && req.method === 'POST') {
      if (DEMO) return readOnly(res);
      const b = await body(req); const mf = modulesFile(); const m = mf.modules.find((x) => x.id === b.id);
      if (!m || m.group === 'home' || m.group === 'brain') return send(res, 400, { error: 'This part is always on.' });
      m.enabled = !!b.enabled; fs.writeFileSync(path.join(ROOT, 'modules.json'), JSON.stringify(mf, null, 2) + '\n');
      return send(res, 200, { ok: true });
    }
    if (p === '/api/setup' && req.method === 'POST') {
      if (DEMO) return readOnly(res);
      const r = setup(await body(req));
      return send(res, r.error ? 400 : 200, r);
    }
    if (p.startsWith('/api/')) return send(res, 404, { error: 'unknown' });
    if (p.startsWith('/ui-kit/')) { const f = inside(path.join(ROOT, 'apps', 'ui-kit'), p.slice(8)); return f ? sendFile(res, f) : send(res, 403, {}); }
    const f = inside(WEB, p === '/' ? 'index.html' : p.slice(1));
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return sendFile(res, f);
    return sendFile(res, path.join(WEB, 'index.html'));
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Founder AIOS ${version()}${DEMO ? ' (demo, read-only)' : ''}: http://localhost:${PORT}`);
});
const stop = () => { for (const c of children.values()) c.kill(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
