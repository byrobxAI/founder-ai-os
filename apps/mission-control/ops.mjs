// Sales and Projects of Founder AI OS: plain local JSON files, no database.
//
//   sales/leads.json          leads with their timeline (activity)
//   sales/drafts/*.md         outreach drafts; they show up in Approve and are never sent
//   projects/projects.json    projects with their tasks
//
// Demo mode never writes to disk: it works on a copy in memory (examples/demo/), gone when the app stops.
// The formats are described in sales/README.md and projects/README.md, so Claude Code can read and change them too.
import fs from 'node:fs';
import path from 'node:path';

export const STAGES = [
  ['new', 'New'], ['qualifying', 'Qualifying'], ['contacted', 'First contact'], ['discovery', 'Discovery call'],
  ['proposal', 'Proposal'], ['negotiation', 'Negotiation'], ['won', 'Won'], ['lost', 'Lost'], ['nurture', 'Nurture'],
];
export const LABELS = [['hot', 'Hot'], ['warm', 'Warm'], ['trigger', 'Waiting for trigger'], ['cold', 'Cold'], ['nofit', 'Not a fit']];
export const CHANNELS = [['email', 'Email'], ['dm', 'DM'], ['call', 'Call'], ['meeting', 'Meeting'], ['other', 'Other']];
export const STATUSES = [
  ['planned', 'Planned'], ['kickoff', 'Kickoff planned'], ['in_progress', 'In progress'], ['waiting', 'Waiting for input'],
  ['review', 'Review'], ['ready', 'Ready for delivery'], ['delivered', 'Delivered'], ['on_hold', 'On hold'], ['stopped', 'Stopped'],
];
export const NEXT_STEPS = ['Send proposal', 'Schedule kickoff', 'Wait for input', 'Do the work', 'Internal review', 'Send for feedback',
  'Process revisions', 'Prepare delivery', 'Hand over', 'Send invoice', 'Archive'];
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'SEK', 'DKK', 'NOK', 'PLN', 'CAD', 'AUD', 'NZD', 'JPY', 'SGD', 'INR', 'BRL', 'ZAR'];
// country plus VAT preset; the rate is the standard rate and can be changed. Finance uses the same setting later.
export const VAT_PRESETS = [
  { id: 'NL', name: 'Netherlands', rate: 21 }, { id: 'BE', name: 'Belgium', rate: 21 }, { id: 'DE', name: 'Germany', rate: 19 },
  { id: 'FR', name: 'France', rate: 20 }, { id: 'UK', name: 'United Kingdom', rate: 20 }, { id: 'US', name: 'United States (no VAT)', rate: 0 },
  { id: 'custom', name: 'Other country, own rate', rate: null },
];

const ids = (list) => new Set(list.map((x) => x[0]));
const STAGE_IDS = ids(STAGES), LABEL_IDS = ids(LABELS), CHANNEL_IDS = ids(CHANNELS), STATUS_IDS = ids(STATUSES);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const newId = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'lead';

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
function writeJSON(f, data) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, f);
}
// demo files use "@d+3" style dates, relative to today, so the demo always has something due
const relDates = (v) => (typeof v === 'string' && /^@d[+-]\d+$/.test(v) ? plusDays(Number(v.slice(2))) : Array.isArray(v) ? v.map(relDates)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, relDates(x)])) : v);

// ---------- field cleaning ----------
const str = (v, n = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const txt = (v, n = 4000) => String(v ?? '').replace(/\r/g, '').trim().slice(0, n);
const num = (v, min, max) => { if (v === '' || v == null) return null; const x = Number(v); return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : null; };
const date = (v) => (DATE.test(String(v || '')) ? String(v) : '');
const pick = (v, set, d = '') => (set.has(v) ? v : d);
const stageName = (id) => STAGES.find((s) => s[0] === id)?.[1] || id;

const LEAD_TEXT = { company: 120, contact: 120, role: 120, email: 160, phone: 60, linkedin: 200, website: 200, sector: 80, keywords: 200,
  size: 40, city: 80, source: 80, channel: 60, service: 120, language: 40, batch: 80, nextAction: 200 };
function cleanLead(input, base = {}) {
  const l = { ...base };
  for (const [k, n] of Object.entries(LEAD_TEXT)) if (k in input) l[k] = str(input[k], n);
  if ('stage' in input) l.stage = pick(input.stage, STAGE_IDS, l.stage || 'new');
  if ('label' in input) l.label = pick(input.label, LABEL_IDS, '');
  if ('score' in input) l.score = num(input.score, 0, 100);
  if ('value' in input) l.value = num(input.value, 0, 1e9);
  if ('nextDate' in input) l.nextDate = date(input.nextDate);
  if ('lastContact' in input) l.lastContact = date(input.lastContact);
  if ('notes' in input) l.notes = txt(input.notes);
  return l;
}
const PROJECT_TEXT = { name: 140, client: 120, type: 60, nextStep: 120 };
function cleanProject(input, base = {}) {
  const p = { ...base };
  for (const [k, n] of Object.entries(PROJECT_TEXT)) if (k in input) p[k] = str(input[k], n);
  if ('status' in input) p.status = pick(input.status, STATUS_IDS, p.status || 'planned');
  if ('deadline' in input) p.deadline = date(input.deadline);
  if ('start' in input) p.start = date(input.start);
  if ('notes' in input) p.notes = txt(input.notes);
  return p;
}

// ---------- store ----------
export function createOps({ root, data, demo }) {
  const SALES = path.join(data, 'sales', 'leads.json');
  const DRAFTS = path.join(data, 'sales', 'drafts');
  const PROJECTS = path.join(data, 'projects', 'projects.json');
  const mem = {};
  const load = (f, key) => {
    if (demo) return (mem[f] ||= relDates(readJSON(f, { [key]: [] })));
    return readJSON(f, { version: 1, [key]: [] });
  };
  const save = (f, d) => { if (!demo) writeJSON(f, d); };

  // drafts on disk: status per lead, so the table knows which leads have a draft waiting
  function drafts() {
    let files = [];
    try { files = fs.readdirSync(DRAFTS).filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md'); } catch {}
    return files.map((f) => {
      const t = fs.readFileSync(path.join(DRAFTS, f), 'utf8');
      const fm = Object.fromEntries((/^---\n([\s\S]*?)\n---/.exec(t)?.[1] || '').split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
      return { file: `sales/drafts/${f}`, lead: fm.lead || '', status: fm.status || '', date: fm.date || '' };
    });
  }

  const sales = {
    list() {
      const d = load(SALES, 'leads');
      const waiting = new Map(drafts().filter((x) => x.status === 'draft' || x.status === 'approved').map((x) => [x.lead, x]));
      const leads = (d.leads || []).map((l) => ({ ...l, outreach: l.outreach || (waiting.get(l.id) && (demo || !l.lastContact || l.lastContact < waiting.get(l.id).date) ? waiting.get(l.id).file : '') }));
      return { leads, stages: STAGES, labels: LABELS, channels: CHANNELS, demo };
    },
    get(id) { return (load(SALES, 'leads').leads || []).find((l) => l.id === id) || null; },
    create(input) {
      const d = load(SALES, 'leads'); d.leads ||= [];
      if (!str(input.company)) return { error: 'Fill in the company or the name of the lead.' };
      const l = cleanLead({ stage: 'new', ...input }, { id: newId('l'), created: today(), activity: [] });
      l.updated = today(); l.activity.unshift({ date: today(), kind: 'note', note: 'Lead added' });
      d.leads.unshift(l); save(SALES, d); return { ok: true, lead: l };
    },
    update(id, input) {
      const d = load(SALES, 'leads'); const i = (d.leads || []).findIndex((l) => l.id === id);
      if (i < 0) return { error: 'Lead not found.' };
      const before = d.leads[i];
      const l = cleanLead(input, before);
      if (l.stage !== before.stage) (l.activity ||= []).unshift({ date: today(), kind: 'stage', note: `Stage: ${stageName(before.stage)} to ${stageName(l.stage)}` });
      l.updated = today(); d.leads[i] = l; save(SALES, d); return { ok: true, lead: l, before };
    },
    bulk(input) {
      const d = load(SALES, 'leads'); const set = new Set(Array.isArray(input.ids) ? input.ids : []);
      const patch = {};
      for (const k of ['stage', 'label', 'nextAction', 'nextDate']) if (k in (input.patch || {})) patch[k] = input.patch[k];
      if (!set.size || !Object.keys(patch).length) return { error: 'Select leads and a change.' };
      const before = [];
      d.leads = (d.leads || []).map((l) => {
        if (!set.has(l.id)) return l;
        before.push(l);
        const n = cleanLead(patch, l); n.updated = today();
        if (n.stage !== l.stage) (n.activity = [...(n.activity || [])]).unshift({ date: today(), kind: 'stage', note: `Stage: ${stageName(l.stage)} to ${stageName(n.stage)} (bulk)` });
        return n;
      });
      save(SALES, d); return { ok: true, changed: before.length, before };
    },
    // undo of a bulk or a single change: put the previous version back
    restore(input) {
      const d = load(SALES, 'leads'); const prev = new Map((Array.isArray(input.leads) ? input.leads : []).filter((l) => l && l.id).map((l) => [l.id, l]));
      d.leads = (d.leads || []).map((l) => (prev.has(l.id) ? { ...cleanLead(prev.get(l.id), l), activity: l.activity, updated: today() } : l));
      save(SALES, d); return { ok: true };
    },
    // S4: log contact. Last contact becomes today; the next action and its date are required.
    log(id, input) {
      const d = load(SALES, 'leads'); const l = (d.leads || []).find((x) => x.id === id);
      if (!l) return { error: 'Lead not found.' };
      const channel = pick(input.channel, CHANNEL_IDS, '');
      const nextAction = str(input.nextAction, 200), nextDate = date(input.nextDate);
      if (!channel) return { error: 'Choose how you had contact.' };
      if (!nextAction || !nextDate) return { error: 'Fill in the next action and its date. Every lead keeps a next step.' };
      l.activity ||= [];
      l.activity.unshift({ date: today(), kind: channel, note: str(input.note, 600) || `${CHANNELS.find((c) => c[0] === channel)[1]} contact` });
      if (input.stage && STAGE_IDS.has(input.stage) && input.stage !== l.stage) {
        l.activity.unshift({ date: today(), kind: 'stage', note: `Stage: ${stageName(l.stage)} to ${stageName(input.stage)}` });
        l.stage = input.stage;
      }
      Object.assign(l, { lastContact: today(), nextAction, nextDate, outreach: '', updated: today() });
      save(SALES, d); return { ok: true, lead: l };
    },
    note(id, input) {
      const d = load(SALES, 'leads'); const l = (d.leads || []).find((x) => x.id === id);
      if (!l) return { error: 'Lead not found.' };
      const note = str(input.note, 600); if (!note) return { error: 'Write a note first.' };
      (l.activity ||= []).unshift({ date: today(), kind: 'note', note }); l.updated = today();
      save(SALES, d); return { ok: true, lead: l };
    },
    // S6: outreach drafts. Only a draft file for Approve; nothing is ever sent from here.
    outreach(input) {
      const d = load(SALES, 'leads'); const set = new Set(Array.isArray(input.ids) ? input.ids.slice(0, 50) : []);
      const leads = (d.leads || []).filter((l) => set.has(l.id));
      if (!leads.length) return { error: 'Select one or more leads.' };
      const waiting = new Set(drafts().filter((x) => x.status === 'draft').map((x) => x.lead));
      let made = 0, skipped = 0;
      for (const l of leads) {
        if (waiting.has(l.id) || (demo && l.outreach)) { skipped++; continue; }
        const file = `${today()}-${slug(l.company)}-${l.id}.md`;
        if (!demo) {
          fs.mkdirSync(DRAFTS, { recursive: true });
          fs.writeFileSync(path.join(DRAFTS, file), draftText(l));
        }
        l.outreach = demo ? 'demo' : `sales/drafts/${file}`;
        (l.activity ||= []).unshift({ date: today(), kind: 'note', note: 'Outreach draft ready for Approve (not sent)' });
        l.updated = today(); made++;
      }
      save(SALES, d); return { ok: true, made, skipped, demo };
    },
  };

  const progress = (p) => { const t = p.tasks || []; return t.length ? Math.round((t.filter((x) => x.done).length / t.length) * 100) : null; };
  const withProgress = (p) => ({ ...p, progress: progress(p) });
  const projects = {
    list() { const d = load(PROJECTS, 'projects'); return { projects: (d.projects || []).map(withProgress), statuses: STATUSES, nextSteps: NEXT_STEPS, demo }; },
    get(id) { const p = (load(PROJECTS, 'projects').projects || []).find((x) => x.id === id); return p ? withProgress(p) : null; },
    create(input) {
      const d = load(PROJECTS, 'projects'); d.projects ||= [];
      if (!str(input.name)) return { error: 'Give the project a name.' };
      const p = cleanProject({ status: 'planned', ...input }, { id: newId('p'), created: today(), tasks: [] });
      p.updated = today(); d.projects.unshift(p); save(PROJECTS, d); return { ok: true, project: withProgress(p) };
    },
    update(id, input) {
      const d = load(PROJECTS, 'projects'); const i = (d.projects || []).findIndex((p) => p.id === id);
      if (i < 0) return { error: 'Project not found.' };
      const before = d.projects[i];
      const p = cleanProject(input, before);
      if (p.status === 'delivered' && before.status !== 'delivered') p.delivered = today();
      p.updated = today(); d.projects[i] = p; save(PROJECTS, d); return { ok: true, project: withProgress(p), before: withProgress(before) };
    },
    task(id, input) {
      const d = load(PROJECTS, 'projects'); const p = (d.projects || []).find((x) => x.id === id);
      if (!p) return { error: 'Project not found.' };
      p.tasks ||= [];
      if (input.add) { const title = str(input.add, 200); if (!title) return { error: 'Write the task first.' }; p.tasks.push({ id: newId('t'), title, done: false, due: date(input.due) }); }
      if (input.toggle) { const t = p.tasks.find((x) => x.id === input.toggle); if (t) t.done = !t.done; }
      if (input.remove) p.tasks = p.tasks.filter((x) => x.id !== input.remove);
      p.updated = today(); save(PROJECTS, d); return { ok: true, project: withProgress(p) };
    },
  };
  return { sales, projects };
}

function draftText(l) {
  const first = (l.contact || '').split(' ')[0] || 'there';
  const why = l.service ? `I am reaching out about ${l.service.toLowerCase()}.` : 'I am reaching out because I think we can help.';
  return `---
type: outreach-draft
status: draft
date: ${today()}
lead: ${l.id}
company: ${String(l.company).replace(/\n/g, ' ')}
channel: ${l.channel || 'email'}
---

# Outreach draft: ${l.company}

Starting point made by the app from the lead's fields. Not sent, and the app never sends it. Ask Claude Code to
tailor it (skill \`outreach-draft\` in \`sales/skills/\`), then approve it in Approve and send it yourself.

## To

${l.contact || 'Contact unknown'}${l.role ? `, ${l.role}` : ''}${l.email ? ` (${l.email})` : ''}

## Message

Hi ${first},

${why}

[One line on why ${l.company} in particular. Use what you know: ${[l.sector, l.city, l.notes].filter(Boolean).join(', ') || 'add a reason'}.]

Would a short call next week be useful?

## Approval
`;
}
