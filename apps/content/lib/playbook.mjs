// Playbook of Content OS: what Claude knows (context files) and what it can do (skills).
// One source for the app and for Claude Code: playbook.json describes the cards and which skill reads which card,
// the context folder holds the files, the skill folders hold the skills. Nothing here calls the AI.
//
// Card status:
//   missing   the file is absent, still a skeleton (_status: skeleton), or has a [FILL IN ...] left
//   outdated  last updated (front matter "updated:", else the file date) longer ago than staleAfterDays
//   current   everything else
import fs from 'node:fs';
import path from 'node:path';
// A pack only counts for this app when its pack.json names the app under modules (or has no modules).
const servesApp = (dir) => { try { const j = JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8')); return !Array.isArray(j.modules) || j.modules.includes('content'); } catch { return true; } };

const readIf = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
const DAY = 86400000;

// front matter between the first two --- lines: simple "key: value" pairs only
export function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text || '');
  if (!m) return { meta: {}, body: text || '' };
  const meta = {};
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { meta, body: text.slice(m[0].length) };
}
export const isFilled = (text) => !!text && !/_status:\s*skeleton/.test(text) && !/\[FILL IN/i.test(text);

// first sentence of a skill description, for the one-line summary
const firstSentence = (t) => { const s = String(t || '').trim(); const m = /^(.+?[.!?])(\s|$)/.exec(s); return m ? m[1] : s; };

export function createPlaybook({ root, config, contextDir, examplesDir, usageFile }) {
  const abs = (p) => path.resolve(root, p);
  const spec = () => JSON.parse(readIf(path.join(root, 'playbook.json')) || '{"cards":[],"docs":[],"skills":[]}');
  const items = () => { const s = spec(); return [...s.cards.map((c) => ({ ...c, kind: 'context' })), ...(s.docs || []).map((d) => ({ ...d, kind: 'doc' }))]; };
  const item = (id) => items().find((x) => x.id === id) || null;
  const fileOf = (it) => path.join(contextDir(), it.file);
  const usage = () => JSON.parse(readIf(usageFile) || '{}');

  function cardStatus(it) {
    const file = fileOf(it), text = readIf(file);
    if (!isFilled(text)) return { status: 'missing', updated: null, exists: text !== null };
    const { meta } = frontMatter(text);
    let updated = /^\d{4}-\d{2}-\d{2}$/.test(meta.updated || '') ? meta.updated : null;
    if (!updated) { try { updated = fs.statSync(file).mtime.toISOString().slice(0, 10); } catch {} }
    const days = updated ? (Date.now() - new Date(updated + 'T00:00:00').getTime()) / DAY : 0;
    return { status: days > (spec().staleAfterDays || 90) ? 'outdated' : 'current', updated, exists: true };
  }

  // skill folders: packs/<id>/skills/<name>/SKILL.md first, then the basic skills folder.
  // packsPath is one folder or a list, searched in order (inside Founder AI OS: the app's own packs/, then the root packs/).
  function skillDirs() {
    const out = [];
    const list = [].concat(config().packsPath || 'packs');
    for (const pp of list) {
      const packs = abs(pp);
      try { for (const p of fs.readdirSync(packs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) if (p.isDirectory() && !/^[_.]/.test(p.name) && servesApp(path.join(packs, p.name))) out.push({ dir: path.join(packs, p.name, 'skills'), label: p.name }); } catch {}
    }
    out.push({ dir: abs(config().skillsPath || 'skills'), label: 'basic' });
    return out;
  }
  function findSkill(name) {
    for (const d of skillDirs()) { const f = path.join(d.dir, name, 'SKILL.md'); const t = readIf(f); if (t) return { file: f, text: t, label: d.label }; }
    return null;
  }
  const skillText = (name) => findSkill(name)?.text || null;

  function skills() {
    const s = spec(), use = usage(), seen = new Map();
    for (const d of skillDirs()) {
      let names = []; try { names = fs.readdirSync(d.dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch {}
      for (const n of names) {
        if (seen.has(n)) continue;
        const text = readIf(path.join(d.dir, n, 'SKILL.md')); if (!text) continue;
        const { meta } = frontMatter(text);
        seen.set(n, { id: n, name: meta.name || n, summary: firstSentence(meta.description), label: d.label, installed: true });
      }
    }
    const out = [];
    for (const k of s.skills) {
      const found = seen.get(k.id); seen.delete(k.id);
      if (found) out.push({ ...found, reads: k.reads || [], usedIn: k.usedIn || '', lastUsed: use[k.id] || null });
      else if (k.pack && k.pack !== 'basic') out.push({ id: k.id, name: k.id, summary: '', label: k.pack, installed: false, reads: k.reads || [], usedIn: k.usedIn || '', lastUsed: null });
    }
    // skills on disk that playbook.json does not list: show them, without context
    for (const x of seen.values()) out.push({ ...x, reads: [], usedIn: '', lastUsed: use[x.id] || null });
    return out;
  }

  function list() {
    const s = spec(), sk = skills();
    const ex = (it) => !!examplesDir && fs.existsSync(path.join(examplesDir, it.file));
    const card = (it) => ({ id: it.id, kind: it.kind, title: it.title, summary: it.summary, file: path.relative(root, fileOf(it)) || it.file,
      questions: it.questions || [], sections: it.sections || [], example: ex(it), readBy: sk.filter((k) => k.reads.includes(it.id)).map((k) => k.id), ...cardStatus(it) });
    return { discipline: s.discipline, staleAfterDays: s.staleAfterDays || 90, cards: s.cards.map((c) => card({ ...c, kind: 'context' })),
      docs: (s.docs || []).map((d) => card({ ...d, kind: 'doc' })), skills: sk, guides: guides() };
  }

  const read = (id) => { const it = item(id); if (!it) return null; return { id, file: path.relative(root, fileOf(it)), text: readIf(fileOf(it)) ?? '' }; };
  function write(id, text) {
    const it = item(id); if (!it) return null;
    let t = String(text || '').replace(/\r\n/g, '\n').replace(/\s*\u2014\s*/g, ', ');
    const today = new Date().toISOString().slice(0, 10);
    // keep the front matter, set "updated" to today; a skeleton stays a skeleton until no [FILL IN is left
    const { meta, body } = frontMatter(t);
    if (isFilled(body)) delete meta._status; else meta._status = 'skeleton';
    meta.updated = today;
    t = `---\n${Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body.replace(/^\n+/, '')}`;
    const f = fileOf(it); fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f);
    return { ok: true, ...cardStatus(it) };
  }
  const example = (id) => { const it = item(id); if (!it || !examplesDir) return null; const t = readIf(path.join(examplesDir, it.file)); return t === null ? null : { id, text: t }; };
  function skill(id) { const s = findSkill(id); return s ? { id, label: s.label, file: path.relative(root, s.file), text: s.text } : null; }

  // the app's own guides (docs/*.md): title and first line, read only
  function guides() {
    const dir = abs(config().docsPath || 'docs'); let names = [];
    try { names = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort(); } catch {}
    return names.map((f) => { const t = readIf(path.join(dir, f)) || ''; const title = (/^#\s+(.+)$/m.exec(t) || [])[1] || f; const line = t.split('\n').find((l) => l.trim() && !/^[#|`>-]/.test(l.trim())) || ''; return { id: f.replace(/\.md$/, ''), title, summary: line.trim() }; });
  }
  function guide(id) { if (!/^[a-z0-9-]+$/.test(id)) return null; const t = readIf(path.join(abs(config().docsPath || 'docs'), `${id}.md`)); return t === null ? null : { id, text: t }; }

  // context for one skill: only the filled-in cards that skill reads, without front matter
  function contextFor(skillName) {
    const s = spec(); const k = s.skills.find((x) => x.id === skillName || x.id === `${skillName}-basic`);
    const ids = skillName === '*' ? s.cards.map((c) => c.id) : (k?.reads || []);
    const out = [];
    for (const id of ids) {
      const it = item(id); if (!it) continue; const t = readIf(fileOf(it));
      if (isFilled(t)) out.push({ id, title: it.title, body: frontMatter(t).body.trim() });
    }
    return out;
  }
  const filledCount = () => { const s = spec(); return { filled: s.cards.filter((c) => isFilled(readIf(fileOf({ ...c })))).length, total: s.cards.length }; };
  function markUsed(name) { try { const u = usage(); u[name] = new Date().toISOString(); fs.writeFileSync(usageFile, JSON.stringify(u, null, 2)); } catch {} }

  return { list, read, write, example, skill, guide, item, contextFor, filledCount, skillText, markUsed };
}
