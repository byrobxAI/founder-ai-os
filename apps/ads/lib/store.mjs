// Ads OS, file store. Every ad is a folder: <workspace>/ads/<round>/<concept>/ with brief.md, ad.json, images/,
// exports/, versions/ and qc/. The format is described in docs/ad-format.md. Nothing is ever deleted: removed
// things move to an _archive/ folder next to them.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const NAME_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const STATUSES = ['draft', 'approved', 'live', 'winner', 'stopped'];
const IMG_RE = /\.(png|jpe?g|webp|svg|gif)$/i;
const SECTIONS = [['hypothesis', 'Hypothesis'], ['hook', 'Hook'], ['subtext', 'Subtext'], ['cta', 'CTA'], ['visual', 'Visual direction'], ['prompt', 'Image prompt'], ['notes', 'Notes']];

export const slug = (s, n = 32) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, n).replace(/-+$/, '') || 'ad';
const readText = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
const readJSON = (p) => { const t = readText(p); if (t == null) return null; try { return JSON.parse(t); } catch { return { _error: 'ad.json is not valid JSON' }; } };
export const writeJSON = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + '.tmp', JSON.stringify(v, null, 2) + '\n'); fs.renameSync(p + '.tmp', p); };
const listDir = (p) => { try { return fs.readdirSync(p, { withFileTypes: true }); } catch { return []; } };
const noDash = (s) => String(s ?? '').replace(/\s*\u2014\s*/g, ', ');

// ---------- brief.md ----------
export function parseBrief(text) {
  const out = { meta: {}, hypothesis: '', hook: '', subtext: '', cta: '', visual: '', prompt: '', notes: '' };
  if (!text) return out;
  let body = text;
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (fm) {
    body = text.slice(fm[0].length);
    for (const line of fm[1].split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/); if (!m) continue;
      let v = m[2].trim();
      if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
      else v = v.replace(/^["']|["']$/g, '');
      out.meta[m[1]] = v;
    }
  }
  const byHead = Object.fromEntries(SECTIONS.map(([k, h]) => [h.toLowerCase(), k]));
  let cur = null; const buf = {};
  for (const line of body.split(/\r?\n/)) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { cur = byHead[h[1].toLowerCase()] || null; if (cur) buf[cur] = []; continue; }
    if (cur) buf[cur].push(line);
  }
  for (const [k, lines] of Object.entries(buf)) out[k] = lines.join('\n').trim();
  return out;
}
export function briefText(b) {
  const m = b.meta || {};
  const fmt = (v) => Array.isArray(v) ? `[${v.join(', ')}]` : String(v ?? '').replace(/\n/g, ' ');
  const BASE = ['concept', 'round', 'title', 'avatar', 'angle', 'formats', 'imageModel', 'status', 'created'];
  const keys = [...BASE, ...Object.keys(m).filter((k) => !BASE.includes(k))];
  const fm = keys.filter((k) => m[k] !== undefined && m[k] !== '').map((k) => `${k}: ${noDash(fmt(m[k]))}`);
  return ['---', ...fm, '---', '', ...SECTIONS.flatMap(([k, h]) => [`## ${h}`, noDash(b[k] || ''), ''])].join('\n');
}

export function createStore({ workspace }) {
  const ADS = path.basename(workspace) === 'ads' ? workspace : path.join(workspace, 'ads');
  fs.mkdirSync(ADS, { recursive: true });
  const conceptDir = (round, concept) => {
    if (!NAME_RE.test(round || '') || !NAME_RE.test(concept || '')) { const e = new Error('invalid round or concept name'); e.status = 400; throw e; }
    return path.join(ADS, round, concept);
  };
  const exists = (p) => fs.existsSync(p);

  function images(dir) {
    return listDir(path.join(dir, 'images')).filter((e) => e.isFile() && IMG_RE.test(e.name)).map((e) => `images/${e.name}`).sort();
  }
  function readConcept(round, concept) {
    const dir = conceptDir(round, concept);
    const briefRaw = readText(path.join(dir, 'brief.md'));
    const brief = parseBrief(briefRaw);
    const ad = readJSON(path.join(dir, 'ad.json'));
    let mtime = 0;
    for (const f of ['brief.md', 'ad.json']) { try { mtime = Math.max(mtime, fs.statSync(path.join(dir, f)).mtimeMs); } catch {} }
    const status = (ad && !ad._error && ad.status) || brief.meta.status || 'draft';
    return {
      id: concept, round, hasBrief: briefRaw != null, brief, ad, status: STATUSES.includes(status) ? status : 'draft',
      images: images(dir),
      exports: listDir(path.join(dir, 'exports')).filter((e) => e.isFile() && /\.png$/i.test(e.name)).map((e) => `exports/${e.name}`).sort(),
      versions: listDir(path.join(dir, 'versions')).filter((e) => /^ad\.r\d+\.json$/.test(e.name)).map((e) => e.name).sort((a, b) => Number(b.match(/\d+/)) - Number(a.match(/\d+/))),
      mtime,
    };
  }
  // inbox/: an image dropped here (for example made in the ChatGPT or Gemini app) becomes the photo of the ad.
  // A file name with 4x5, 9x16 or 1x1 goes to that format; otherwise it fills every format that has no photo yet.
  function processInbox(round, concept) {
    const dir = conceptDir(round, concept); const inbox = path.join(dir, 'inbox');
    const files = listDir(inbox).filter((e) => e.isFile() && IMG_RE.test(e.name) && !e.name.startsWith('.'));
    if (!files.length) return 0;
    fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
    const file = path.join(dir, 'ad.json'); const ad = readJSON(file); const ok = ad && !ad._error && Array.isArray(ad.variants);
    let changed = false;
    for (const e of files) {
      let name = `inbox-${e.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-')}`;
      if (exists(path.join(dir, 'images', name))) name = name.replace(/(\.[a-z0-9]+)$/, `-${Date.now()}$1`);
      fs.renameSync(path.join(inbox, e.name), path.join(dir, 'images', name));
      if (!ok) continue;
      const hint = (e.name.match(/(4x5|9x16|1x1)/i) || [])[1]?.toLowerCase();
      for (const v of ad.variants) {
        if (hint && v.id !== hint) continue;
        let layer = (v.layers || []).find((l) => l.type === 'image' && (l.role === 'background' || l.id === 'photo')) || (v.layers || []).find((l) => l.type === 'image');
        if (!hint && layer?.src) continue;
        if (!layer) { layer = { id: 'photo', type: 'image', name: 'Photo', role: 'background', x: 0, y: 0, w: v.width, h: v.height, z: 0, fit: 'cover', focus: [0.5, 0.5] }; (v.layers ||= []).unshift(layer); }
        layer.src = `images/${name}`; v.imageModel = 'import'; changed = true;
      }
    }
    if (changed) writeJSON(file, { ...ad, rev: (Number(ad.rev) || 0) + 1, updatedAt: new Date().toISOString() });
    return files.length;
  }
  function list() {
    const rounds = [];
    for (const r of listDir(ADS)) {
      if (!r.isDirectory() || !NAME_RE.test(r.name) || r.name === 'intelligence') continue;
      const concepts = [];
      for (const c of listDir(path.join(ADS, r.name))) {
        if (!c.isDirectory() || !NAME_RE.test(c.name)) continue;
        const dir = path.join(ADS, r.name, c.name);
        if (!exists(path.join(dir, 'brief.md')) && !exists(path.join(dir, 'ad.json'))) continue;
        try { processInbox(r.name, c.name); } catch {}
        concepts.push(readConcept(r.name, c.name));
      }
      concepts.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
      rounds.push({ id: r.name, concepts });
    }
    rounds.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
    return { sig: signature(), rounds };
  }
  // cheap change detection for the Board: names, sizes and modification times of every file in ads/
  function signature() {
    const h = crypto.createHash('sha1');
    (function walk(d, depth) {
      for (const e of listDir(d)) {
        if (e.name.startsWith('.') || e.name === '_archive') continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) { if (depth < 4) walk(p, depth + 1); continue; }
        try { const st = fs.statSync(p); h.update(`${p}:${st.size}:${st.mtimeMs}\n`); } catch {}
      }
    })(ADS, 0);
    return h.digest('hex').slice(0, 16);
  }

  function nextConceptId(round) {
    let max = 0;
    for (const c of listDir(path.join(ADS, round))) { const m = c.name.match(/^c(\d{3,})/); if (m) max = Math.max(max, Number(m[1])); }
    return `c${String(max + 1).padStart(3, '0')}`;
  }
  function createConcept(round, f = {}) {
    if (!NAME_RE.test(round || '')) { const e = new Error('invalid round name: use lowercase letters, digits and dashes'); e.status = 400; throw e; }
    const id = nextConceptId(round);
    const folder = `${id}-${slug(f.title || f.hook || f.angle || 'ad', 28)}`;
    const dir = conceptDir(round, folder);
    fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'inbox'), { recursive: true });
    const brief = {
      meta: { concept: id, round, title: f.title || f.hook || 'Untitled', avatar: f.avatar || '', angle: f.angle || '', formats: f.formats?.length ? f.formats : ['4:5', '9:16'], ...(f.imageModel ? { imageModel: f.imageModel } : {}), status: 'draft', created: new Date().toISOString().slice(0, 10), ...(f.sample ? { sample: 'true' } : {}) },
      hypothesis: f.hypothesis || '', hook: f.hook || '', subtext: f.subtext || '', cta: f.cta || '', visual: f.visual || '', prompt: f.prompt || '', notes: f.notes || '',
    };
    fs.writeFileSync(path.join(dir, 'brief.md'), briefText(brief));
    return readConcept(round, folder);
  }
  function saveBrief(round, concept, fields = {}) {
    const dir = conceptDir(round, concept);
    const b = parseBrief(readText(path.join(dir, 'brief.md')));
    for (const k of ['hypothesis', 'hook', 'subtext', 'cta', 'visual', 'prompt', 'notes']) if (fields[k] !== undefined) b[k] = String(fields[k]);
    for (const k of ['title', 'avatar', 'angle', 'formats', 'status', 'imageModel']) if (fields[k] !== undefined) b.meta[k] = fields[k];
    b.meta.concept ||= concept.match(/^c\d+/)?.[0] || concept; b.meta.round ||= round;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'brief.md'), briefText(b));
    return readConcept(round, concept);
  }
  function saveAd(round, concept, ad, { baseRev, force } = {}) {
    const dir = conceptDir(round, concept); const file = path.join(dir, 'ad.json');
    const cur = readJSON(file);
    const diskRev = cur && !cur._error ? Number(cur.rev) || 0 : 0;
    if (!force && cur && baseRev != null && diskRev > Number(baseRev)) { const e = new Error('This ad changed on disk since you opened it.'); e.status = 409; e.diskRev = diskRev; throw e; }
    const next = { ...ad, $schema: 'ads-os/ad@1', concept: ad.concept || concept, round, rev: Math.max(diskRev, Number(ad.rev) || 0) + 1, updatedAt: new Date().toISOString() };
    if (!STATUSES.includes(next.status)) next.status = 'draft';
    writeJSON(file, next);
    return next;
  }
  function saveVersion(round, concept) {
    const dir = conceptDir(round, concept); const cur = readJSON(path.join(dir, 'ad.json'));
    if (!cur || cur._error) { const e = new Error('Nothing to save yet: this concept has no ad.json.'); e.status = 400; throw e; }
    const name = `ad.r${cur.rev || 1}.json`;
    writeJSON(path.join(dir, 'versions', name), { ...cur, savedAt: new Date().toISOString() });
    return name;
  }
  function setStatus(round, concept, status) {
    if (!STATUSES.includes(status)) { const e = new Error('unknown status'); e.status = 400; throw e; }
    const dir = conceptDir(round, concept); const file = path.join(dir, 'ad.json');
    const cur = readJSON(file);
    if (cur && !cur._error) writeJSON(file, { ...cur, status, rev: (Number(cur.rev) || 0) + 1, updatedAt: new Date().toISOString() });
    if (exists(path.join(dir, 'brief.md'))) saveBrief(round, concept, { status });
    return readConcept(round, concept);
  }
  function setQc(round, concept, variant, qc) {
    const file = path.join(conceptDir(round, concept), 'ad.json'); const cur = readJSON(file);
    if (!cur || cur._error) return null;
    const v = (cur.variants || []).find((x) => x.id === variant); if (!v) return null;
    v.qc = qc; // the check result does not raise rev: it is not an edit of the design
    writeJSON(file, cur);
    return qc;
  }
  function archiveConcept(round, concept) {
    const dir = conceptDir(round, concept);
    const dest = path.join(ADS, round, '_archive', `${concept}-${Date.now()}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(dir, dest);
    return path.relative(workspace, dest);
  }
  return { ADS, conceptDir, processInbox, list, signature, readConcept, createConcept, saveBrief, saveAd, saveVersion, setStatus, setQc, archiveConcept };
}
