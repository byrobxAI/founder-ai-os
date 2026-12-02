// Sales of Founder AI OS: Overview, Leads (table with columns, filters, views, inline edit, bulk), Pipeline (drag
// between stages) and the lead page with its timeline. Data: sales/leads.json through /api/sales.
// Outreach drafts only go to Approve as a file. Nothing is ever sent from here.
import { $, $$, esc, api, toast, head, empty, sec, stat, dialog, icon, route, setQuery, today, plusDays, niceDate, money, store } from './lib.js';

const LIST = [['stage', 'Stage'], ['label', 'Label'], ['source', 'Source'], ['channel', 'Channel'], ['service', 'Service'], ['sector', 'Sector'],
  ['city', 'City'], ['language', 'Language'], ['batch', 'Batch']];
const NONE = 'none';
const DUE = { overdue: 'Overdue', today: 'Today', todate: 'Today or overdue', week: 'Next 7 days', none: 'No next step' };
const QUIET = [7, 14, 30];
const STAGE_PILL = { new: 'none', qualifying: 'idea', contacted: 'write', discovery: 'sched', proposal: 'review', negotiation: 'review', won: 'done', lost: 'risk', nurture: 'none' };
const LABEL_PILL = { hot: 'risk', warm: 'review', trigger: 'idea', cold: 'none', nofit: 'none' };
const CLOSED = ['won', 'lost', 'nurture'];
const KEYS = [...LIST.map((x) => x[0]), 'srcq', 'q', 'smin', 'smax', 'due', 'quiet', 'open', 'outreach', 'sort', 'dir', 'group'];
const GROUPS = { stage: 'Stage', label: 'Label', source: 'Source', sector: 'Sector', batch: 'Batch' };
const FIXED_VIEWS = [
  { id: 'all', name: 'All leads', q: '' },
  { id: 'follow', name: 'Follow up today', q: 'due=todate&open=1' },
  { id: 'hot', name: 'Hot, no next step', q: 'label=hot&due=none&open=1' },
  { id: 'magnet', name: 'New from lead magnet', q: 'stage=new&srcq=lead magnet' },
  { id: 'qualify', name: 'To qualify', q: 'label=none&open=1' },
  { id: 'outreach', name: 'Outreach ready', q: 'outreach=1' },
  { id: 'quiet', name: 'Quiet 14+ days', q: 'quiet=14&open=1' },
  { id: 'nurture', name: 'Nurture', q: 'stage=nurture' },
];
const VIEWS_KEY = 'faios-lead-views', COLS_KEY = 'faios-lead-cols';

const norm = (params) => { const p = new URLSearchParams(); for (const k of KEYS) { const v = params.get(k); if (v) p.set(k, v); } return p.toString(); };
const list = (P, k) => (P.get(k) || '').split(',').filter(Boolean);
const nameOf = (pairs, id) => (pairs.find((x) => x[0] === id) || [id, id])[1];
const pill = (cls, label) => `<span class="wr-pill wr-st-${cls}">${esc(label)}</span>`;
const stagePill = (D, id) => pill(STAGE_PILL[id] || 'none', nameOf(D.stages, id));
const labelPill = (D, id) => (id ? pill(LABEL_PILL[id] || 'none', nameOf(D.labels, id)) : '<span class="wr-muted fa-small">No label</span>');
const optName = (D, k, v) => (v === NONE ? (k === 'label' ? 'No label' : 'Empty') : k === 'stage' ? nameOf(D.stages, v) : k === 'label' ? nameOf(D.labels, v) : v);

function options(D, k) {
  if (k === 'stage') return D.stages.map((s) => s[0]);
  if (k === 'label') return [...D.labels.map((s) => s[0]), NONE];
  const m = new Map();
  for (const l of D.leads) { const v = (l[k] || '').trim(); if (v && !m.has(v.toLowerCase())) m.set(v.toLowerCase(), v); }
  return [...[...m.values()].sort((a, b) => a.localeCompare(b)), NONE];
}

function applyFilter(leads, P) {
  const t = (P.get('q') || '').toLowerCase(), srcq = (P.get('srcq') || '').toLowerCase(), td = today(), wk = plusDays(6);
  const smin = P.get('smin'), smax = P.get('smax'), quiet = Number(P.get('quiet'));
  return leads.filter((l) => {
    for (const [k] of LIST) {
      const s = list(P, k); if (!s.length) continue;
      const w = (l[k] || '').trim().toLowerCase();
      if (!s.some((x) => (x === NONE ? !w : x.toLowerCase() === w))) return false;
    }
    if (P.get('open') && CLOSED.includes(l.stage)) return false;
    if (srcq && !(l.source || '').toLowerCase().includes(srcq)) return false;
    if (smin && (l.score ?? -1) < Number(smin)) return false;
    if (smax && (l.score == null || l.score > Number(smax))) return false;
    const d = l.nextDate;
    switch (P.get('due')) {
      case 'overdue': if (!d || d >= td) return false; break;
      case 'today': if (d !== td) return false; break;
      case 'todate': if (!d || d > td) return false; break;
      case 'week': if (!d || d < td || d > wk) return false; break;
      case 'none': if (d || (l.nextAction || '').trim()) return false; break;
    }
    if (quiet && (l.lastContact || l.created || '') > plusDays(-quiet)) return false;
    if (P.get('outreach') && !l.outreach) return false;
    if (t && ![l.company, l.contact, l.email, l.service, l.sector, l.keywords, l.nextAction, l.batch, l.city, l.notes].some((v) => (v || '').toLowerCase().includes(t))) return false;
    return true;
  });
}

// ---------- columns (S1) ----------
const COLS = [
  { id: 'contact', name: 'Contact', def: true },
  { id: 'stage', name: 'Stage', def: true, sortv: (l, D) => D.stages.findIndex((s) => s[0] === l.stage) },
  { id: 'label', name: 'Label', def: true, sortv: (l, D) => (l.label ? D.labels.findIndex((s) => s[0] === l.label) : null) },
  { id: 'score', name: 'Score', def: true, num: true },
  { id: 'value', name: 'Value', def: true, num: true },
  { id: 'nextAction', name: 'Next action', def: true },
  { id: 'nextDate', name: 'Due', def: true },
  { id: 'lastContact', name: 'Last contact', def: true },
  { id: 'source', name: 'Source', def: true },
  { id: 'channel', name: 'Channel' }, { id: 'service', name: 'Service' }, { id: 'sector', name: 'Sector' }, { id: 'city', name: 'City' },
  { id: 'size', name: 'Company size' }, { id: 'role', name: 'Role' }, { id: 'email', name: 'Email' }, { id: 'phone', name: 'Phone' },
  { id: 'linkedin', name: 'LinkedIn' }, { id: 'website', name: 'Website' }, { id: 'language', name: 'Language' }, { id: 'batch', name: 'Batch' },
  { id: 'keywords', name: 'Sector keywords' }, { id: 'created', name: 'Created' }, { id: 'updated', name: 'Updated' },
];
const colsOn = () => store.get(COLS_KEY, COLS.filter((c) => c.def).map((c) => c.id)).filter((id) => COLS.some((c) => c.id === id));

function cell(c, l, D) {
  const td = today();
  switch (c.id) {
    case 'stage': return `<select class="fa-cell-in" data-edit="stage" data-id="${esc(l.id)}" aria-label="Stage of ${esc(l.company)}">${D.stages.map(([id, n]) => `<option value="${id}"${id === l.stage ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    case 'label': return `<select class="fa-cell-in" data-edit="label" data-id="${esc(l.id)}" aria-label="Label of ${esc(l.company)}"><option value="">No label</option>${D.labels.map(([id, n]) => `<option value="${id}"${id === l.label ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    case 'nextAction': return `<input class="fa-cell-in fa-cell-text" data-edit="nextAction" data-id="${esc(l.id)}" value="${esc(l.nextAction)}" placeholder="Add a next action" aria-label="Next action of ${esc(l.company)}">`;
    case 'nextDate': return `<input type="date" class="fa-cell-in${l.nextDate && l.nextDate < td && !CLOSED.includes(l.stage) ? ' fa-late' : ''}" data-edit="nextDate" data-id="${esc(l.id)}" value="${esc(l.nextDate)}" aria-label="Due date of ${esc(l.company)}">`;
    case 'lastContact': return `<span class="wr-num">${esc(niceDate(l.lastContact) || 'Never')}</span>`;
    case 'value': return `<span class="wr-num">${esc(money(l.value, D.money))}</span>`;
    case 'score': return `<span class="wr-num">${esc(l.score ?? '')}</span>`;
    case 'created': case 'updated': return `<span class="wr-num">${esc(niceDate(l[c.id]))}</span>`;
    default: return esc(l[c.id] || '');
  }
}
function sortRows(rows, P, D) {
  const s = P.get('sort'), dir = P.get('dir') === 'desc' ? -1 : 1;
  if (!s) return [...rows].sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));
  const c = s === 'company' ? { id: 'company' } : COLS.find((x) => x.id === s);
  if (!c) return rows;
  const v = (l) => (c.sortv ? c.sortv(l, D) : l[c.id]);
  return [...rows].sort((a, b) => {
    const x = v(a), y = v(b);
    if (x == null || x === '') return y == null || y === '' ? 0 : 1;
    if (y == null || y === '') return -1;
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { sensitivity: 'base' })) * dir;
  });
}

// ---------- shared actions ----------
export function logContact(lead, D, done) {
  dialog(`Log contact: ${lead.company}`, `
    <label for="lc-ch">How</label><select id="lc-ch" name="channel" required>${D.channels.map(([id, n]) => `<option value="${id}"${id === 'email' ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <label for="lc-note">What happened</label><textarea id="lc-note" name="note" rows="3" placeholder="Called, they want a trial first."></textarea>
    <label for="lc-next">Next action (required)</label><input id="lc-next" name="nextAction" required placeholder="Send the trial box">
    <label for="lc-date">Date of the next action (required)</label>
    <div class="fa-inline"><input id="lc-date" type="date" name="nextDate" required value="${plusDays(7)}">${[1, 3, 7, 14].map((n) => `<button type="button" class="wr-tbtn" data-plus="${n}">+${n}d</button>`).join('')}</div>
    <label for="lc-stage">Stage</label><select id="lc-stage" name="stage"><option value="">Keep: ${esc(nameOf(D.stages, lead.stage))}</option>${D.stages.filter((s) => s[0] !== lead.stage).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
    <p class="wr-muted fa-small">Last contact becomes today. Every lead keeps a next step.</p>`, 'Log contact', async (f) => {
    const r = await api(`/api/sales/leads/${encodeURIComponent(lead.id)}/log`, { body: Object.fromEntries(new FormData(f)) });
    toast('Contact logged', `Next: ${r.lead.nextAction}, ${niceDate(r.lead.nextDate)}`);
    await done();
  }).addEventListener('click', (e) => { const b = e.target.closest('[data-plus]'); if (b) e.currentTarget.querySelector('#lc-date').value = plusDays(Number(b.dataset.plus)); });
}
async function outreach(ids, done) {
  try {
    const r = await api('/api/sales/outreach', { body: { ids } });
    if (r.demo) toast('Demo: draft not written', 'In your own OS the draft lands in Approve as a file. Nothing is sent.');
    else toast(r.made ? `${r.made} outreach draft${r.made > 1 ? 's' : ''} in Approve` : 'No new drafts', `${r.skipped ? `${r.skipped} skipped: a draft is already waiting. ` : ''}Nothing was sent.`);
    await done();
  } catch (err) { toast('No draft made', err.message); }
}
function newLead(D, done) {
  dialog('New lead', `
    <label for="nl-co">Company or name</label><input id="nl-co" name="company" required>
    <label for="nl-ct">Contact</label><input id="nl-ct" name="contact">
    <label for="nl-em">Email</label><input id="nl-em" name="email" type="email">
    <label for="nl-src">Source</label><input id="nl-src" name="source" list="nl-srcs" placeholder="Website form"><datalist id="nl-srcs">${options(D, 'source').filter((x) => x !== NONE).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <label for="nl-sv">Service</label><input id="nl-sv" name="service" list="nl-svs"><datalist id="nl-svs">${options(D, 'service').filter((x) => x !== NONE).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <label for="nl-na">Next action</label><input id="nl-na" name="nextAction" placeholder="Qualify: one short call">
    <label for="nl-nd">Date of the next action</label><input id="nl-nd" name="nextDate" type="date" value="${plusDays(2)}">`, 'Add lead', async (f) => {
    const r = await api('/api/sales/leads', { body: Object.fromEntries(new FormData(f)) });
    toast('Lead added', r.lead.company + (D.demo ? '. Demo: kept until the app stops.' : ''));
    await done(r.lead);
  });
}
const demoNote = (D) => (D.demo ? `<span class="wr-tag">${icon('flag')}Demo: changes stay until the app stops, nothing is saved</span>` : '');

// ---------- views ----------
export function salesViews(VIEWS) {
  VIEWS['sales/overview'] = async (main) => {
    const D = await api('/api/sales');
    const open = D.leads.filter((l) => !CLOSED.includes(l.stage)), td = today();
    const due = open.filter((l) => l.nextDate && l.nextDate <= td).sort((a, b) => a.nextDate.localeCompare(b.nextDate));
    const hot = open.filter((l) => l.label === 'hot' && !l.nextDate && !(l.nextAction || '').trim());
    const value = open.reduce((n, l) => n + (Number(l.value) || 0), 0);
    main.innerHTML = head('operations', 'sales', 'Sales', 'Your leads in sales/leads.json. Log every contact with a next step; drafts go to Approve and are never sent.', demoNote(D)) +
      `<div class="wr-stats fa-stats">${stat('Open leads', open.length, 'sales')}${stat('Follow up today', due.length, 'flag')}${stat('Hot, no next step', hot.length, 'bolt')}${stat(`Open value${D.money.currency ? '' : ' (set a currency in Settings)'}`, money(value, D.money) || '0', 'numbers')}</div>` +
      sec('Follow up today', due.length, `<a class="wr-more" href="#/sales/leads?due=todate&open=1">Open in Leads</a>`) +
      (due.length ? `<div class="wr-card fa-rows">${due.slice(0, 8).map((l) => `<div class="fa-row"><span>${icon('user')}</span><span><b><a href="#/sales/lead?id=${encodeURIComponent(l.id)}">${esc(l.company)}</a></b><small>${esc(l.nextAction || 'No next action')} · ${esc(niceDate(l.nextDate))}</small></span><button class="wr-btn wr-btn-ghost" type="button" data-log="${esc(l.id)}">${icon('chat', 'wr-ic-sm')}Log contact</button></div>`).join('')}</div>` : empty('tea', 'Nobody to follow up today.')) +
      sec('Pipeline') + `<div class="wr-card fa-rows">${D.stages.filter(([id]) => !CLOSED.includes(id)).map(([id, n]) => { const ls = open.filter((l) => l.stage === id); return `<a class="fa-row" href="#/sales/leads?stage=${id}">${stagePill(D, id)}<span><b>${ls.length} lead${ls.length === 1 ? '' : 's'}</b><small>${esc(n)}</small></span><span class="wr-num">${esc(money(ls.reduce((s, l) => s + (Number(l.value) || 0), 0), D.money))}</span></a>`; }).join('')}</div>`;
    main.onclick = (e) => { const b = e.target.closest('[data-log]'); if (b) logContact(D.leads.find((l) => l.id === b.dataset.log), D, () => VIEWS['sales/overview'](main)); };
  };

  VIEWS['sales/leads'] = async (main) => {
    let D = await api('/api/sales');
    const sel = new Set();
    let panel = false, timer = null;
    const P = () => route().params;
    const views = () => [...FIXED_VIEWS.map((v) => ({ ...v, fixed: true })), ...store.get(VIEWS_KEY, [])];
    const reload = async () => { D = await api('/api/sales'); refresh(); };
    const setParam = (k, v) => { const p = P(); v ? p.set(k, v) : p.delete(k); setQuery(new URLSearchParams(norm(p))); };

    function tabs() {
      const cur = norm(P());
      const vs = views();
      const known = vs.some((v) => norm(new URLSearchParams(v.q)) === cur);
      return `<div class="wr-views fa-views" role="tablist">${vs.map((v) => `<a class="wr-view${norm(new URLSearchParams(v.q)) === cur ? ' wr-active' : ''}" href="#/sales/leads${v.q ? `?${norm(new URLSearchParams(v.q))}` : ''}" data-view="${esc(v.q)}">${esc(v.name)}${v.fixed ? '' : `<span class="fa-x" role="button" aria-label="Remove view ${esc(v.name)}" data-del-view="${esc(v.id)}">${icon('x', 'wr-ic-sm')}</span>`}</a>`).join('')}
        ${known ? '' : `<button class="wr-view wr-view-add" type="button" data-save-view>${icon('plus', 'wr-ic-sm')}Save view</button>`}</div>`;
    }
    function toolbar() {
      const p = P(), n = KEYS.filter((k) => !['sort', 'dir', 'group', 'q'].includes(k) && p.get(k)).length;
      return `<div class="fa-tools">
        <label class="fa-search">${icon('search', 'wr-ic-sm')}<input id="ls-q" type="search" placeholder="Search leads" value="${esc(p.get('q') || '')}" aria-label="Search leads"></label>
        <button class="wr-tbtn${panel ? ' fa-on' : ''}" type="button" data-panel aria-expanded="${panel}">${icon('filter', 'wr-ic-sm')}Filter${n ? ` <span class="wr-n">${n}</span>` : ''}</button>
        <details class="fa-dd"><summary class="wr-tbtn">${icon('list', 'wr-ic-sm')}Columns</summary><div class="fa-dd-body">${COLS.map((c) => `<label class="fa-check"><input type="checkbox" data-col="${c.id}"${colsOn().includes(c.id) ? ' checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></details>
        <label class="fa-group">${icon('sort', 'wr-ic-sm')}<select id="ls-group" aria-label="Group by"><option value="">No grouping</option>${Object.entries(GROUPS).map(([k, n]) => `<option value="${k}"${p.get('group') === k ? ' selected' : ''}>Group: ${n}</option>`).join('')}</select></label>
        <button class="wr-btn wr-btn-primary" type="button" data-new>${icon('plus', 'wr-ic-sm')}New lead</button></div>`;
    }
    function filterPanel() {
      if (!panel) return '';
      const p = P();
      return `<div class="wr-card fa-panel">${LIST.map(([k, n]) => { const s = list(p, k), opts = options(D, k); return `<details class="fa-dd fa-dd-f"${s.length ? ' open' : ''}><summary>${esc(n)}${s.length ? ` <span class="wr-n">${s.length}</span>` : ''}</summary><div class="fa-dd-body">${opts.length > 1 || k === 'stage' || k === 'label' ? opts.map((v) => `<label class="fa-check"><input type="checkbox" data-f="${k}" value="${esc(v)}"${s.includes(v) ? ' checked' : ''}> ${esc(optName(D, k, v))}</label>`).join('') : '<span class="wr-muted fa-small">No values yet</span>'}</div></details>`; }).join('')}
        <div class="fa-fld"><span>Score</span><div class="fa-inline"><input type="number" min="0" max="100" placeholder="from" data-p="smin" value="${esc(p.get('smin') || '')}" aria-label="Score from"><input type="number" min="0" max="100" placeholder="to" data-p="smax" value="${esc(p.get('smax') || '')}" aria-label="Score to"></div></div>
        <div class="fa-fld"><span>Next action</span><select data-p="due" aria-label="Next action"><option value="">Any</option>${Object.entries(DUE).map(([k, n]) => `<option value="${k}"${p.get('due') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="fa-fld"><span>Last contact</span><select data-p="quiet" aria-label="Last contact"><option value="">Any</option>${QUIET.map((d) => `<option value="${d}"${p.get('quiet') === String(d) ? ' selected' : ''}>More than ${d} days ago</option>`).join('')}</select></div>
        <div class="fa-fld"><span>Source contains</span><input data-p="srcq" value="${esc(p.get('srcq') || '')}" placeholder="lead magnet" aria-label="Source contains"></div>
        <label class="fa-check"><input type="checkbox" data-p="open" value="1"${p.get('open') ? ' checked' : ''}> Open leads only</label>
        <label class="fa-check"><input type="checkbox" data-p="outreach" value="1"${p.get('outreach') ? ' checked' : ''}> Outreach draft waiting</label></div>`;
    }
    function chips() {
      const p = P(), out = [];
      for (const [k, n] of LIST) for (const v of list(p, k)) out.push([`${n}: ${optName(D, k, v)}`, k, v]);
      if (p.get('smin') || p.get('smax')) out.push([`Score ${p.get('smin') || 0} to ${p.get('smax') || 100}`, 'score']);
      if (p.get('due')) out.push([`Next action: ${DUE[p.get('due')]}`, 'due']);
      if (p.get('quiet')) out.push([`No contact ${p.get('quiet')}+ days`, 'quiet']);
      if (p.get('srcq')) out.push([`Source contains "${p.get('srcq')}"`, 'srcq']);
      if (p.get('open')) out.push(['Open only', 'open']);
      if (p.get('outreach')) out.push(['Outreach waiting', 'outreach']);
      if (p.get('q')) out.push([`Search "${p.get('q')}"`, 'q']);
      return out.length ? `<div class="fa-chips">${out.map(([t, k, v]) => `<button class="fa-chip" type="button" data-unchip="${k}" data-v="${esc(v || '')}">${esc(t)}${icon('x', 'wr-ic-sm')}</button>`).join('')}<button class="wr-tbtn" type="button" data-clear>Clear all</button></div>` : '';
    }
    function table() {
      const p = P(), cols = colsOn().map((id) => COLS.find((c) => c.id === id));
      const rows = sortRows(applyFilter(D.leads, p), p, D);
      const sorted = p.get('sort'), dir = p.get('dir') || 'asc';
      const th = (id, name, num) => `<th${num ? ' class="fa-r"' : ''} aria-sort="${sorted === id ? (dir === 'desc' ? 'descending' : 'ascending') : 'none'}"><button type="button" class="fa-sort" data-sort="${id}">${esc(name)}${sorted === id ? icon(dir === 'desc' ? 'chevron' : 'updown', 'wr-ic-sm') : ''}</button></th>`;
      const tr = (l) => `<tr class="${sel.has(l.id) ? 'wr-sel' : ''}"><td class="wr-c-check"><input type="checkbox" data-sel="${esc(l.id)}"${sel.has(l.id) ? ' checked' : ''} aria-label="Select ${esc(l.company)}"></td>
        <td><div class="wr-name"><a href="#/sales/lead?id=${encodeURIComponent(l.id)}">${esc(l.company)}</a>${l.outreach ? `<span class="wr-pill wr-st-review wr-nodot" title="Outreach draft waiting in Approve">Draft</span>` : ''}</div></td>
        ${cols.map((c) => `<td${c.num ? ' class="fa-r"' : ''}>${cell(c, l, D)}</td>`).join('')}
        <td class="fa-r"><button class="wr-tbtn" type="button" data-log="${esc(l.id)}" aria-label="Log contact with ${esc(l.company)}">${icon('chat', 'wr-ic-sm')}Log</button></td></tr>`;
      let body;
      const g = p.get('group');
      if (g && GROUPS[g]) {
        const m = new Map();
        for (const l of rows) { const v = (l[g] || '').trim() || NONE; m.set(v, [...(m.get(v) || []), l]); }
        const order = g === 'stage' ? D.stages.map((s) => s[0]) : g === 'label' ? D.labels.map((s) => s[0]) : [...m.keys()].filter((k) => k !== NONE).sort((a, b) => a.localeCompare(b));
        body = [...order, NONE].filter((k) => m.has(k)).map((k) => `<tr class="fa-grp-row"><td colspan="${cols.length + 3}">${g === 'stage' ? stagePill(D, k) : g === 'label' && k !== NONE ? labelPill(D, k) : `<b>${esc(optName(D, g, k))}</b>`} <span class="wr-n">${m.get(k).length}</span></td></tr>${m.get(k).map(tr).join('')}`).join('');
      } else body = rows.map(tr).join('');
      const allSel = rows.length && rows.every((l) => sel.has(l.id));
      return chips() + (rows.length ? `<div class="wr-tbl-wrap fa-scroll"><table class="wr-tbl fa-leads"><thead><tr><th class="wr-c-check"><input type="checkbox" data-all${allSel ? ' checked' : ''} aria-label="Select all shown leads"></th>${th('company', 'Company')}${cols.map((c) => th(c.id, c.name, c.num)).join('')}<th></th></tr></thead><tbody>${body}</tbody></table>
        <div class="wr-tbl-foot">${rows.length} of ${D.leads.length} leads${rows.length ? ` · value ${esc(money(rows.reduce((s, l) => s + (Number(l.value) || 0), 0), D.money))}` : ''}</div></div>`
        : empty('box', D.leads.length ? 'No leads match these filters.' : 'No leads yet. Add one, or ask Claude Code to import a list (skill lead-update).'));
    }
    function bulk() {
      if (!sel.size) return '';
      return `<div class="wr-bulk" role="toolbar" aria-label="Bulk actions"><span class="wr-cnt">${sel.size} selected</span>
        <select class="fa-bulk-sel" data-bulk="stage" aria-label="Set stage"><option value="">Stage...</option>${D.stages.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
        <select class="fa-bulk-sel" data-bulk="label" aria-label="Set label"><option value="">Label...</option>${D.labels.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
        <button class="wr-bb" type="button" data-bulk-next>${icon('calendar', 'wr-ic-sm')}Next action</button>
        <button class="wr-bb wr-go" type="button" data-bulk-outreach>${icon('chat', 'wr-ic-sm')}Outreach draft</button><span class="wr-div"></span>
        <button class="wr-bb" type="button" data-bulk-clear aria-label="Clear selection">${icon('x', 'wr-ic-sm')}</button></div>`;
    }
    function refresh() {
      $('#ltabs', main).innerHTML = tabs();
      $('#lt', main).innerHTML = table();
      $('#lb', main).innerHTML = bulk();
      const n = KEYS.filter((k) => !['sort', 'dir', 'group', 'q'].includes(k) && P().get(k)).length;
      const fb = $('[data-panel]', main); if (fb) fb.innerHTML = `${icon('filter', 'wr-ic-sm')}Filter${n ? ` <span class="wr-n">${n}</span>` : ''}`;
    }
    function draw() {
      main.innerHTML = head('operations', 'list', 'Leads', 'Every lead with its stage, label and next step. Filters live in the address, so a view is a link.', demoNote(D)) +
        `<div id="ltabs">${tabs()}</div>${toolbar()}<div id="lpanel">${filterPanel()}</div><div id="lt">${table()}</div><div id="lb">${bulk()}</div>`;
    }
    async function bulkPatch(patch, label) {
      try {
        const r = await api('/api/sales/bulk', { body: { ids: [...sel], patch } });
        const before = r.before;
        toast(`${r.changed} lead${r.changed === 1 ? '' : 's'} changed`, label, { label: 'Undo', run: async () => { await api('/api/sales/restore', { body: { leads: before } }); toast('Undone'); await reload(); } });
        sel.clear(); await reload();
      } catch (err) { toast('Not changed', err.message); }
    }
    draw();

    main.onclick = async (e) => {
      const t = e.target;
      const del = t.closest('[data-del-view]');
      if (del) { e.preventDefault(); store.set(VIEWS_KEY, store.get(VIEWS_KEY, []).filter((v) => v.id !== del.dataset.delView)); refresh(); return; }
      const v = t.closest('[data-view]');
      if (v) { e.preventDefault(); setQuery(new URLSearchParams(norm(new URLSearchParams(v.dataset.view)))); sel.clear(); draw(); return; }
      if (t.closest('[data-save-view]')) {
        const name = prompt('Name of this view'); if (!name || !name.trim()) return;
        store.set(VIEWS_KEY, [...store.get(VIEWS_KEY, []), { id: `v${Date.now().toString(36)}`, name: name.trim().slice(0, 40), q: norm(P()) }]);
        toast('View saved', 'Saved in this browser.'); refresh(); return;
      }
      if (t.closest('[data-panel]')) { panel = !panel; $('#lpanel', main).innerHTML = filterPanel(); refresh(); return; }
      if (t.closest('[data-new]')) return newLead(D, reload);
      const so = t.closest('[data-sort]');
      if (so) {
        const p = P(), id = so.dataset.sort;
        if (p.get('sort') !== id) { p.set('sort', id); p.delete('dir'); } else if (p.get('dir') !== 'desc') p.set('dir', 'desc'); else { p.delete('sort'); p.delete('dir'); }
        setQuery(new URLSearchParams(norm(p))); refresh(); return;
      }
      const un = t.closest('[data-unchip]');
      if (un) {
        const p = P(), k = un.dataset.unchip;
        if (k === 'score') { p.delete('smin'); p.delete('smax'); } else if (LIST.some((x) => x[0] === k)) { const s = list(p, k).filter((x) => x !== un.dataset.v); s.length ? p.set(k, s.join(',')) : p.delete(k); } else p.delete(k);
        setQuery(new URLSearchParams(norm(p))); draw(); return;
      }
      if (t.closest('[data-clear]')) { const p = P(), keep = new URLSearchParams(); for (const k of ['sort', 'dir', 'group']) if (p.get(k)) keep.set(k, p.get(k)); setQuery(keep); draw(); return; }
      const lg = t.closest('[data-log]');
      if (lg) return logContact(D.leads.find((l) => l.id === lg.dataset.log), D, reload);
      if (t.closest('[data-bulk-clear]')) { sel.clear(); refresh(); return; }
      if (t.closest('[data-bulk-outreach]')) { const ids = [...sel]; sel.clear(); return outreach(ids, reload); }
      if (t.closest('[data-bulk-next]')) {
        return dialog(`Next action for ${sel.size} lead${sel.size === 1 ? '' : 's'}`, `<label for="bn-a">Next action</label><input id="bn-a" name="nextAction" required><label for="bn-d">Date</label><input id="bn-d" type="date" name="nextDate" required value="${plusDays(3)}">`,
          'Set next action', async (f) => { const d = Object.fromEntries(new FormData(f)); await bulkPatch(d, `Next action: ${d.nextAction}`); });
      }
    };
    main.onchange = async (e) => {
      const t = e.target;
      if (t.dataset.col) {
        const on = new Set(colsOn()); t.checked ? on.add(t.dataset.col) : on.delete(t.dataset.col);
        store.set(COLS_KEY, COLS.filter((c) => on.has(c.id)).map((c) => c.id)); refresh(); return;
      }
      if (t.id === 'ls-group') { setParam('group', t.value); refresh(); return; }
      if (t.dataset.f) {
        const p = P(), s = new Set(list(p, t.dataset.f)); t.checked ? s.add(t.value) : s.delete(t.value);
        s.size ? p.set(t.dataset.f, [...s].join(',')) : p.delete(t.dataset.f);
        setQuery(new URLSearchParams(norm(p))); sel.clear(); refresh(); return;
      }
      if (t.dataset.p) { setParam(t.dataset.p, t.type === 'checkbox' ? (t.checked ? '1' : '') : t.value.trim()); sel.clear(); refresh(); return; }
      if (t.dataset.all !== undefined) { const rows = applyFilter(D.leads, P()); rows.forEach((l) => (t.checked ? sel.add(l.id) : sel.delete(l.id))); refresh(); return; }
      if (t.dataset.sel) { t.checked ? sel.add(t.dataset.sel) : sel.delete(t.dataset.sel); t.closest('tr').classList.toggle('wr-sel', t.checked); $('#lb', main).innerHTML = bulk(); const a = $('[data-all]', main); if (a) a.checked = applyFilter(D.leads, P()).every((l) => sel.has(l.id)); return; }
      if (t.dataset.bulk) { if (t.value) await bulkPatch({ [t.dataset.bulk]: t.value }, `${t.dataset.bulk === 'stage' ? 'Stage' : 'Label'}: ${nameOf(t.dataset.bulk === 'stage' ? D.stages : D.labels, t.value)}`); return; }
      if (t.dataset.edit) {
        // S5: inline edit; a stage change can be undone
        const id = t.dataset.id, field = t.dataset.edit;
        try {
          const r = await api(`/api/sales/leads/${encodeURIComponent(id)}`, { body: { [field]: t.value } });
          D.leads = D.leads.map((l) => (l.id === id ? { ...r.lead, outreach: l.outreach } : l));
          if (field === 'stage' || field === 'label') toast(`${field === 'stage' ? 'Stage' : 'Label'} changed`, r.lead.company, { label: 'Undo', run: async () => { await api(`/api/sales/leads/${encodeURIComponent(id)}`, { body: { [field]: r.before[field] || '' } }); toast('Undone'); await reload(); } });
          if (field === 'nextDate') t.classList.toggle('fa-late', !!t.value && t.value < today() && !CLOSED.includes(r.lead.stage));
        } catch (err) { toast('Not saved', err.message); await reload(); }
      }
    };
    main.oninput = (e) => {
      if (e.target.id !== 'ls-q') return;
      clearTimeout(timer);
      timer = setTimeout(() => { setParam('q', e.target.value.trim()); $('#ltabs', main).innerHTML = tabs(); $('#lt', main).innerHTML = table(); }, 250);
    };
  };

  // S7: pipeline, drag a lead to another stage, with Undo
  VIEWS['sales/pipeline'] = async (main) => {
    let D = await api('/api/sales');
    let q = '', showClosed = false;
    const td = today();
    const card = (l) => `<article class="wr-card wr-hov wr-bc" draggable="true" data-id="${esc(l.id)}">
      <h4><a href="#/sales/lead?id=${encodeURIComponent(l.id)}">${esc(l.company)}</a></h4>
      <div class="wr-row">${l.label ? labelPill(D, l.label) : ''}${l.value ? `<span class="wr-tag">${icon('numbers')}${esc(money(l.value, D.money))}</span>` : ''}${l.nextDate ? `<span class="wr-tag${l.nextDate < td && !CLOSED.includes(l.stage) ? ' fa-late-tag' : ''}">${icon('calendar')}${esc(niceDate(l.nextDate))}</span>` : ''}</div>
      ${l.nextAction ? `<p class="fa-small wr-muted fa-card-next">${esc(l.nextAction)}</p>` : ''}</article>`;
    function draw() {
      const rows = D.leads.filter((l) => !q || [l.company, l.contact, l.nextAction].some((v) => (v || '').toLowerCase().includes(q)));
      const stages = D.stages.filter(([id]) => showClosed || !['lost', 'nurture'].includes(id));
      main.innerHTML = head('operations', 'pipeline', 'Pipeline', 'Drag a lead to another stage. Every move lands in the timeline of the lead and can be undone.', demoNote(D)) +
        `<div class="fa-tools"><label class="fa-search">${icon('search', 'wr-ic-sm')}<input id="pl-q" type="search" placeholder="Search" value="${esc(q)}" aria-label="Search the pipeline"></label><label class="fa-check"><input type="checkbox" id="pl-closed"${showClosed ? ' checked' : ''}> Show lost and nurture</label></div>
        <div class="wr-board fa-board">${stages.map(([id, n]) => { const ls = rows.filter((l) => l.stage === id); return `<section class="wr-col wr-st-${STAGE_PILL[id]}" data-stage="${id}"><div class="wr-col-head">${pill(STAGE_PILL[id], n)}<span class="wr-n">${ls.length}</span><span class="wr-muted fa-small fa-col-sum">${esc(money(ls.reduce((s, l) => s + (Number(l.value) || 0), 0), D.money))}</span></div><div class="wr-col-body" data-drop="${id}">${ls.map(card).join('')}</div></section>`; }).join('')}</div>`;
      const qi = $('#pl-q', main); if (document.activeElement === document.body && q) { qi.focus(); qi.setSelectionRange(q.length, q.length); }
    }
    async function move(id, stage) {
      const l = D.leads.find((x) => x.id === id); if (!l || l.stage === stage) return;
      const prev = l.stage; l.stage = stage; draw();
      try {
        await api(`/api/sales/leads/${encodeURIComponent(id)}`, { body: { stage } });
        toast(`Moved to ${nameOf(D.stages, stage)}`, l.company, { label: 'Undo', run: async () => { await api(`/api/sales/leads/${encodeURIComponent(id)}`, { body: { stage: prev } }); D = await api('/api/sales'); draw(); toast('Undone'); } });
      } catch (err) { l.stage = prev; draw(); toast('Not moved', err.message); }
    }
    draw();
    main.ondragstart = (e) => { const c = e.target.closest('[data-id]'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('fa-drag'); } };
    main.ondragend = (e) => e.target.closest?.('[data-id]')?.classList.remove('fa-drag');
    main.ondragover = (e) => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); $$('.fa-over', main).forEach((x) => x !== z && x.classList.remove('fa-over')); z.classList.add('fa-over'); } };
    main.ondragleave = (e) => { const z = e.target.closest('[data-drop]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('fa-over'); };
    main.ondrop = (e) => { const z = e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('fa-over'); move(e.dataTransfer.getData('text/plain'), z.dataset.drop); };
    main.oninput = (e) => { if (e.target.id === 'pl-q') { q = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); const qi = $('#pl-q', main); qi.focus(); qi.setSelectionRange(pos, pos); } };
    main.onchange = (e) => { if (e.target.id === 'pl-closed') { showClosed = e.target.checked; draw(); } };
  };

  VIEWS['sales/lead'] = async (main) => {
    const id = route().params.get('id');
    let r = await api(`/api/sales/leads/${encodeURIComponent(id)}`);
    const reload = async () => { r = await api(`/api/sales/leads/${encodeURIComponent(id)}`); draw(); };
    const F = [['company', 'Company'], ['contact', 'Contact'], ['role', 'Role'], ['email', 'Email'], ['phone', 'Phone'], ['linkedin', 'LinkedIn'], ['website', 'Website'],
      ['sector', 'Sector'], ['keywords', 'Sector keywords'], ['size', 'Company size'], ['city', 'City'], ['source', 'Source'], ['channel', 'Channel'], ['service', 'Service'],
      ['language', 'Language'], ['batch', 'Batch'], ['score', 'Score (0 to 100)', 'number'], ['value', `Value${r.money.currency ? ` (${r.money.currency}, excl. VAT)` : ''}`, 'number'],
      ['nextAction', 'Next action'], ['nextDate', 'Date of the next action', 'date']];
    const KIND = { email: 'Email', dm: 'DM', call: 'Call', meeting: 'Meeting', other: 'Other', note: 'Note', stage: 'Stage' };
    function draw() {
      const l = r.lead;
      main.innerHTML = `<p class="fa-crumbs"><a href="#/sales/leads">Leads</a> / ${esc(l.company)}</p>` +
        head('operations', 'user', l.company, [l.contact, l.role].filter(Boolean).join(', '), `<span>${stagePill(r, l.stage)}</span><span>${labelPill(r, l.label)}</span><span>${icon('clock', 'wr-ic-sm')}Last contact: ${esc(niceDate(l.lastContact) || 'never')}</span>${demoNote(r)}`) +
        `<div class="fa-acts"><button class="wr-btn wr-btn-primary" type="button" data-log>${icon('chat', 'wr-ic-sm')}Log contact</button><button class="wr-btn wr-btn-ghost" type="button" data-outreach>${icon('newsletter', 'wr-ic-sm')}Outreach draft</button>${l.outreach ? `<span class="wr-pill wr-st-review">Draft waiting in Approve</span>` : ''}</div>
        <div class="fa-lead">
          <form class="wr-card fa-pad fa-form fa-grid" id="lf">
            <label class="fa-fld"><span>Stage</span><select name="stage">${r.stages.map(([v, n]) => `<option value="${v}"${v === l.stage ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
            <label class="fa-fld"><span>Label</span><select name="label"><option value="">No label</option>${r.labels.map(([v, n]) => `<option value="${v}"${v === l.label ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
            ${F.map(([k, n, type]) => `<label class="fa-fld"><span>${esc(n)}</span><input name="${k}" type="${type || 'text'}" value="${esc(l[k] ?? '')}"${type === 'number' ? ' min="0"' : ''}></label>`).join('')}
            <label class="fa-fld fa-wide"><span>Notes</span><textarea name="notes" rows="4">${esc(l.notes || '')}</textarea></label>
            <div class="fa-wide"><button class="wr-btn wr-btn-primary" type="submit">Save</button></div>
          </form>
          <section class="wr-card fa-pad">${sec('Timeline', (l.activity || []).length)}
            <form id="ln" class="fa-inline fa-note-form"><input name="note" placeholder="Add a note" aria-label="Add a note"><button class="wr-btn wr-btn-ghost" type="submit">Add</button></form>
            <ul class="fa-tl">${(l.activity || []).map((a) => `<li><span class="wr-pill wr-st-${a.kind === 'stage' ? 'sched' : a.kind === 'note' ? 'none' : 'write'} wr-nodot">${esc(KIND[a.kind] || a.kind)}</span><span>${esc(a.note)}</span><small>${esc(niceDate(a.date))}</small></li>`).join('') || '<li class="wr-muted">Nothing yet.</li>'}</ul></section>
        </div>`;
    }
    draw();
    main.onclick = (e) => {
      if (e.target.closest('[data-log]')) logContact(r.lead, r, reload);
      if (e.target.closest('[data-outreach]')) outreach([r.lead.id], reload);
    };
    main.onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        if (f.id === 'lf') { await api(`/api/sales/leads/${encodeURIComponent(id)}`, { body: Object.fromEntries(new FormData(f)) }); toast('Saved', r.demo ? 'Demo: kept until the app stops.' : 'sales/leads.json'); }
        if (f.id === 'ln') await api(`/api/sales/leads/${encodeURIComponent(id)}/note`, { body: Object.fromEntries(new FormData(f)) });
        await reload();
      } catch (err) { toast('Not saved', err.message); }
    };
  };
}
