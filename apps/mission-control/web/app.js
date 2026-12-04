// AIOS Core shell, front-end. Vanilla ES module on the workspace theme of the UI kit (/ui-kit/werkruimte.css).
// The sidebar is the folder tree of the OS: groups, parts from modules.json, their sections. Nothing is posted or sent.
import { $, esc, api, toast, route, go, head, empty, sec, stat, icon, illustration, money } from './lib.js';
import { salesViews } from './sales.js';
import { projectViews } from './projects.js';

// ---------- tiny markdown renderer (escapes everything first; no raw HTML from files) ----------
function md(src) {
  const lines = String(src || '').replace(/^---\n[\s\S]*?\n---\n?/, '').split('\n');
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1<em>$2</em>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="fa-link" title="$2">$1</span>');
  let out = '', list = null, table = null, code = null;
  const close = () => { if (list) { out += `</${list}>`; list = null; } if (table) { out += '</tbody></table></div>'; table = null; } };
  for (const raw of lines) {
    const l = raw.replace(/\s+$/, '');
    if (code !== null) { if (l.startsWith('```')) { out += `<pre><code>${esc(code)}</code></pre>`; code = null; } else code += (code ? '\n' : '') + raw; continue; }
    if (l.startsWith('```')) { close(); code = ''; continue; }
    if (/^<!--.*-->$/.test(l.trim())) continue;
    let m;
    if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) { close(); const n = Math.min(m[1].length + 1, 5); out += `<h${n}>${inline(m[2])}</h${n}>`; continue; }
    if (/^\|.*\|$/.test(l.trim())) {
      const cells = l.trim().slice(1, -1).split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      if (!table) { close(); out += `<div class="fa-tbl"><table><thead><tr>${cells.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>`; table = true; }
      else out += `<tr>${cells.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`;
      continue;
    }
    if ((m = /^\s*([-*]|\d+\.)\s+(.*)$/.exec(l))) { const kind = /\d/.test(m[1]) ? 'ol' : 'ul'; if (table) close(); if (list !== kind) { if (list) out += `</${list}>`; out += `<${kind}>`; list = kind; } out += `<li>${inline(m[2])}</li>`; continue; }
    if (!l.trim()) { close(); continue; }
    if (l.startsWith('>')) { close(); out += `<blockquote>${inline(l.replace(/^>\s?/, ''))}</blockquote>`; continue; }
    close(); out += `<p>${inline(l)}</p>`;
  }
  close();
  return out;
}

// ---------- state ----------
let S = null;
const GROUPS = [
  { id: 'home', name: 'Home', os: 'home' },
  { id: 'brain', name: 'Brain', os: 'brain' },
  { id: 'marketing', name: 'Marketing', os: 'marketing' },
  { id: 'operations', name: 'Operations', os: 'operations' },
];
const SECTION_ICON = { agents: 'agents', today: 'today', approve: 'approvals', rhythm: 'calendar', overview: 'dashboard', knowledge: 'knowledge', wiki: 'notes', proposals: 'proposals', capture: 'plus', app: 'board', playbook: 'library', leads: 'list', pipeline: 'pipeline', table: 'list', board: 'board' };
const PART_ICON = { home: 'home', brain: 'brain', content: 'content', ads: 'ads', sales: 'sales', projects: 'projects', finance: 'finance' };
// add-ons: small icons the UI kit does not have (same stroke style)
const SVG = (d, cls = '') => `<svg class="wr-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EXTRA = {
  lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  out: '<path d="M8 16 16 8M9.5 8H16v6.5"/>',
  visual: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9.5" cy="10" r="1.6"/><path d="m20 15.5-4.5-4.5L6 19"/>',
  video: '<rect x="3.5" y="6" width="12.5" height="12" rx="2"/><path d="m16 10.5 4.5-2.5v8L16 13.5"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.2"/>',
  avatar: '<circle cx="12" cy="9" r="3.5"/><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"/><path d="M18.5 5.5c.8.8.8 2.2 0 3"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
};
const ic = (name, cls = '') => (EXTRA[name] ? SVG(EXTRA[name], cls) : icon(name, cls));
const hints = () => !!(S && S.hints);
const studios = () => (S.addons && S.addons.studios) || [];
const packs = () => (S.addons && (S.addons.packs || S.addons.teams)) || [];
const osList = () => (S.addons && S.addons.os) || [];
// the pack that adds skills to a part, with installed meaning: installed for that part
const teamFor = (moduleId) => { const t = packs().find((p) => p.kind !== 'skills' && (p.modules || []).includes(moduleId)); return t && { ...t, installed: (t.installedModules || []).includes(moduleId) }; };
// a link to byrobxai.com: opens in a new tab, only ?ref=founder-aios in the address (no tracking)
const outLink = (url, text, cls = 'fa-hint') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}${ic('out', 'wr-ic-sm')}</a>`;
const closed = new Set(JSON.parse((() => { try { return localStorage.getItem('faios-closed') || '[]'; } catch { return '[]'; } })()));
const saveClosed = () => { try { localStorage.setItem('faios-closed', JSON.stringify([...closed])); } catch {} };


// ---------- shell ----------
function sidebar() {
  const r = route();
  const mods = S.modules.filter((m) => m.enabled);
  const nav = (href, ic, label, active, extra = '') => `<a class="wr-nav${active ? ' wr-active' : ''}" href="#/${href}"${active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${esc(label)}</span>${extra}</a>`;
  const tree = GROUPS.map((g) => {
    const parts = mods.filter((m) => m.group === g.id);
    // studios that are not installed: a lighter menu item with a small lock (hidden when add-on hints are off)
    const holders = hints() ? studios().filter((x) => !x.installed && x.menu && x.menu.group === g.id) : [];
    if (!parts.length && !holders.length) return '';
    const body = parts.map((m) => {
      const secs = m.sections || [];
      if (m.group === 'home' || m.group === 'brain') return secs.map((s) => nav(`${m.id}/${s.id}`, SECTION_ICON[s.id] || 'list', s.name, r.part === m.id && r.section === s.id)).join('');
      const isOpen = !closed.has(`part:${m.id}`);
      const label = m.agent === 'basic' ? 'basic' : String(m.agent).startsWith('agent-pack-') ? 'Agent Pack' : m.agent;
      const partIcon = PART_ICON[m.id] || (m.addon && (studios().find((x) => x.id === m.id)?.menu?.icon)) || 'board';
      return `<div class="wr-disc${isOpen ? '' : ' wr-closed'}" data-part="${esc(m.id)}">
        <button class="wr-nav fa-disc" type="button" aria-expanded="${isOpen}" data-toggle="part:${esc(m.id)}">${icon('chevron', 'wr-tw')}${ic(partIcon)}<span>${esc(m.name)}</span><span class="fa-label">${esc(label)}</span></button>
        <div class="wr-sub">${secs.map((s) => nav(`${m.id}/${s.id}`, SECTION_ICON[s.id] || 'list', s.name, r.part === m.id && r.section === s.id)).join('')}</div></div>`;
    }).join('') + holders.map((x) => `<a class="wr-nav fa-addon${r.part === x.id ? ' wr-active' : ''}" href="#/${esc(x.id)}/about"${r.part === x.id ? ' aria-current="page"' : ''} title="${esc(x.name)}, not installed">${ic(x.menu.icon || 'board')}<span>${esc(x.menu.name)}</span>${ic('lock', 'fa-lock')}<span class="wr-sr">not installed</span></a>`).join('');
    const gOpen = !closed.has(`grp:${g.id}`);
    return `<div class="wr-grp${gOpen ? '' : ' wr-closed'}"><button class="wr-grp-head" type="button" aria-expanded="${gOpen}" data-toggle="grp:${g.id}"><span class="wr-os-dot" style="background:var(--wr-os-${g.os}-soft);color:var(--wr-os-${g.os})">${icon(g.os)}</span><span>${g.name}</span>${icon('chevron', 'wr-caret')}</button><div class="wr-grp-body">${body}</div></div>`;
  }).join('');
  const theme = document.documentElement.getAttribute('data-theme');
  return `<aside class="wr-side" aria-label="AIOS Core">
    <div class="wr-ws"><span class="wr-ws-mark">${icon('agents')}</span><div><div class="wr-ws-name">${esc(S.company.name || 'Your company')}</div><div class="wr-ws-sub">AIOS Core ${esc(S.version)}</div></div><button class="wr-iconbtn fa-menu" type="button" aria-label="Menu" aria-expanded="false" data-menu>${icon('list')}</button></div>
    <nav class="wr-tree">${tree}
      <div class="wr-grp"><button class="wr-grp-head" type="button" data-toggle="grp:playbook"><span class="wr-os-dot" style="background:var(--wr-moss-soft);color:var(--wr-moss)">${icon('library')}</span><span>Playbook</span>${icon('chevron', 'wr-caret')}</button>
        <div class="wr-grp-body">${nav('playbook/skills', 'agents', 'Skills and agents', r.part === 'playbook' && r.section !== 'context' && r.section !== 'docs')}${nav('playbook/context', 'knowledge', 'Context', r.part === 'playbook' && r.section === 'context')}${nav('playbook/docs', 'notes', 'Docs', r.part === 'playbook' && r.section === 'docs')}</div></div>
    </nav>
    <div class="wr-side-foot">
      ${nav('settings/integrations', 'settings', 'Settings', r.part === 'settings')}
      <button class="wr-nav fa-theme" type="button" role="switch" aria-checked="${theme === 'dark'}" data-theme-toggle>${icon(theme === 'dark' ? 'moon' : 'sun')}<span>${theme === 'dark' ? 'Dark' : 'Light'}</span><kbd>Shift D</kbd></button>
      <p class="fa-foot">${hints() && S.addons.site ? `<a href="${esc(S.addons.site)}" target="_blank" rel="noopener">by byrobxAI</a>` : 'by byrobxAI'} · runs on this computer</p>
    </div></aside>`;
}

// ---------- views ----------
const VIEWS = {};
salesViews(VIEWS);
projectViews(VIEWS);

VIEWS['home/today'] = async (main) => {
  const t = await api('/api/today');
  const q = t.queue;
  main.innerHTML = head('home', 'today', 'Today', `Waiting for you: ${q.count}. Finished in the last 7 days: ${t.delivered.length}.` + (t.work ? ` Work: ${t.work.doing} doing, ${t.work.todo} to do, ${t.work.stuck} stuck.` : '')) +
    `<div class="wr-stats fa-stats">
      ${stat('Waiting for you', q.count, 'approvals')}${stat('Tasks', q.per_source.task, 'tasks')}${stat('Proposals', q.per_source.proposal, 'proposals')}${stat('Posts ready', q.per_source.post, 'content')}
    </div>` +
    sec('Waiting for you', q.count, `<a class="wr-more" href="#/${'home'}/approve">Open Approve</a>`) +
    (q.items.length ? `<div class="wr-approve-grid">${q.items.slice(0, 6).map((i) => card(i)).join('')}</div>` : empty('flag', 'Nothing waits for you. A clear desk.')) +
    `<div class="wr-two fa-two">
      <section class="wr-card fa-pad">${sec('Finished, last 7 days', t.delivered.length)}${t.delivered.length ? `<ul class="fa-list">${t.delivered.map((d) => `<li><b>${esc(d.task)}</b><small>${esc(d.date)} · ${esc(d.worker)} · ${esc(d.status)}</small></li>`).join('')}</ul>` : `<p class="wr-muted">Nothing finished yet. Give Claude Code work with <code>/task</code>.</p>`}</section>
      ${opsCard(t.operations)}
      <section class="wr-card fa-pad">${sec('Brain')}<ul class="fa-list"><li><b>${t.brain.pages} pages in knowledge</b><small>${t.brain.with_placeholders ? `${t.brain.with_placeholders} still empty. Run /start in Claude Code.` : 'All filled in.'}</small></li><li><b>Last weekly review</b><small>${esc(t.brain.last_weekly_review || 'None yet. Run /week review on Friday.')}</small></li></ul></section>
    </div>`;
};
const SOURCE = { task: ['review', 'Task'], proposal: ['idea', 'Proposal'], post: ['sched', 'Post'], outreach: ['write', 'Outreach draft'] };
const on = (id) => S.modules.some((m) => m.id === id && m.enabled);
function opsCard(o) {
  if (!o || (!on('sales') && !on('projects'))) return '';
  const rows = [];
  if (on('sales')) rows.push(`<li><b><a href="#/sales/leads?due=todate&open=1">${o.sales.due_today} lead${o.sales.due_today === 1 ? '' : 's'} to follow up</a></b><small>${o.sales.open} open, ${o.sales.no_next_step} without a next step</small></li>`);
  if (on('projects')) rows.push(`<li><b><a href="#/projects/table?deadline=week">${o.projects.due_week} project${o.projects.due_week === 1 ? '' : 's'} due this week</a></b><small>${o.projects.overdue} overdue, ${o.projects.ready} ready for delivery, ${o.projects.active} active</small></li>`);
  return `<section class="wr-card fa-pad">${sec('Sales and Projects')}<ul class="fa-list">${rows.join('')}</ul></section>`;
}
function card(i, actions = false) {
  const [st, label] = SOURCE[i.source] || ['none', i.source];
  const acts = actions && i.status === 'stuck'
    ? `<button class="wr-btn wr-btn-ghost" type="button" data-back="${esc(i.id)}">Answered in Claude Code, continue</button>`
    : actions && (i.source === 'task' || i.source === 'outreach')
    ? `<button class="wr-btn wr-btn-primary" type="button" data-done="${esc(i.id)}">${icon('check', 'wr-ic-sm')}${i.source === 'outreach' || i.status === 'waiting-approval' ? 'Approve' : 'Done'}</button><button class="wr-btn wr-btn-ghost" type="button" data-back="${esc(i.id)}">Send back</button>`
    : `<span class="wr-muted fa-small">${esc(i.action || '')}</span>`;
  return `<article class="wr-card wr-hov wr-ap" data-id="${esc(i.id)}"><div class="wr-ap-top"><span class="wr-pill wr-st-${st}">${label}</span><span class="wr-tag">${icon('calendar')}${esc(i.date || 'no date')}</span>${i.owner ? `<span class="wr-tag">${esc(i.owner)}</span>` : ''}</div>
    <h3>${esc(i.title)}</h3>${i.waits_on ? `<p class="wr-muted">${esc(i.status === 'stuck' ? 'Question: ' : 'Goes out: ')}${esc(i.waits_on)}</p>` : ''}${i.path ? `<p><a href="#/playbook/docs?path=${encodeURIComponent(i.path)}"><code>${esc(i.path)}</code></a></p>` : ''}<div class="wr-ap-foot">${acts}</div></article>`;
}

VIEWS['home/approve'] = async (main) => {
  const t = await api('/api/today');
  const items = t.queue.items;
  main.innerHTML = head('home', 'approvals', 'Approve', 'One queue for everything that waits for you. Done, Approve or Send back sets the status of a task or an outreach draft. Nothing is sent or published: you send an approved draft yourself.') +
    sec('In the queue', items.length) +
    (items.length ? `<div class="wr-approve-grid">${items.map((i) => card(i, !S.demo)).join('')}</div>` : empty('tea', 'The queue is empty. New results from /task land here.')) +
    `<p class="wr-muted fa-note">Proposals are approved in Claude Code with <code>/approve</code>. Posts are approved in the Content app.</p>`;
  main.onclick = async (e) => {
    const b = e.target.closest('[data-done],[data-back]');
    if (!b) return;
    const id = b.dataset.done || b.dataset.back, action = b.dataset.done ? 'done' : 'back';
    const note = action === 'back' ? prompt('What should change? (one line, optional)') ?? null : '';
    if (note === null) return;
    try { await api('/api/approve', { body: { id, action, note } }); b.closest('.wr-ap').classList.add('wr-leaving'); toast(action === 'done' ? (id.startsWith('outreach:') ? 'Approved. Send it yourself; nothing was sent.' : 'Marked as done') : 'Sent back'); setTimeout(render, 450); }
    catch (err) { toast('Not changed', err.message); }
  };
};

VIEWS['home/rhythm'] = async (main) => {
  main.innerHTML = head('home', 'calendar', 'Week and month', 'One rhythm with five words. You run it in Claude Code, in the root folder of AIOS Core. This app shows the result.') +
    `<div class="fa-tbl wr-card"><table><thead><tr><th>Command</th><th>When</th><th>What happens</th></tr></thead><tbody>
      <tr><td><code>/today</code></td><td>every morning</td><td>Mission Control page plus a five-point briefing</td></tr>
      <tr><td><code>/week plan</code></td><td>Monday</td><td>your goals become at most eight tasks, sent out after your yes</td></tr>
      <tr><td><code>/week review</code></td><td>Friday</td><td>what was delivered, what waits, three priorities for next week</td></tr>
      <tr><td><code>/month review</code> · <code>/month plan</code></td><td>first working day</td><td>the month next to your goals, three priorities</td></tr>
      <tr><td><code>/approve</code></td><td>any time</td><td>one queue for task results, brain proposals and posts</td></tr>
      <tr><td><code>/task</code></td><td>any time</td><td>one piece of work to the right worker, with a log</td></tr>
    </tbody></table></div>`;
};

let brainCache = null;
const brainData = async () => (brainCache = await api('/api/brain'));
VIEWS['brain/overview'] = async (main) => {
  const b = await brainData();
  const k = b.pages.filter((p) => p.folder === 'knowledge'), w = b.pages.filter((p) => p.folder === 'wiki');
  const emptyN = k.filter((p) => p.status === 'empty').length;
  main.innerHTML = head('brain', 'brain', 'Brain', 'The memory of your company, in plain markdown files in brain/. Claude proposes changes, you approve them.') +
    `<div class="wr-stats fa-stats">${stat('Knowledge pages', k.length, 'knowledge')}${stat('Still empty', emptyN, 'flag')}${stat('Wiki pages', w.length, 'notes')}${stat('Open proposals', b.proposals.length, 'proposals')}</div>` +
    (emptyN ? `<div class="wr-card fa-pad fa-callout">${illustration('sprout')}<div><b>Fill in your brain first</b><p>${emptyN} knowledge pages still have placeholders. Open Claude Code in this folder and run <code>/start</code>: it asks about your company and writes the pages for your approval.</p></div></div>` : '') +
    sec('Brand core') + pageList(k.filter((p) => p.path.startsWith('knowledge/brand-core/')));
};
function pageList(pages) {
  if (!pages.length) return empty('box', 'No pages here yet.');
  return `<div class="wr-card fa-rows">${pages.map((p) => `<a class="fa-row" href="#/brain/page?path=${encodeURIComponent(p.path)}">${icon('notes')}<span><b>${esc(p.title)}</b><small>${esc(p.path)}</small></span><span class="wr-pill ${p.status === 'empty' ? 'wr-st-idea' : 'wr-st-done'}">${p.status === 'empty' ? 'Empty' : 'Filled'}</span></a>`).join('')}</div>`;
}
VIEWS['brain/knowledge'] = async (main) => { const b = await brainData(); main.innerHTML = head('brain', 'knowledge', 'Knowledge', 'What is true about your company. Folder: brain/knowledge/.') + pageList(b.pages.filter((p) => p.folder === 'knowledge')); };
VIEWS['brain/wiki'] = async (main) => { const b = await brainData(); main.innerHTML = head('brain', 'notes', 'Wiki', 'Clients, people, projects, meetings, processes and decisions. Folder: brain/wiki/.') + pageList(b.pages.filter((p) => p.folder === 'wiki' || p.folder === 'raw')); };
VIEWS['brain/proposals'] = async (main) => {
  const b = await brainData();
  main.innerHTML = head('brain', 'proposals', 'Proposals', 'Changes to the brain wait here for your yes. Approve them in Claude Code with /approve.') +
    (b.proposals.length ? `<div class="wr-approve-grid">${b.proposals.map((p) => `<a class="wr-card wr-hov wr-ap" href="#/brain/page?path=${encodeURIComponent(p.path)}"><div class="wr-ap-top"><span class="wr-pill wr-st-idea">Proposal</span><span class="wr-tag">${icon('calendar')}${esc(p.date || 'no date')}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${p.target ? `<div class="wr-ap-foot"><code>${esc(p.target)}</code></div>` : ''}</a>`).join('')}</div>` : empty('tea', 'No open proposals.'));
};
VIEWS['brain/page'] = async (main) => {
  const p = route().params.get('path');
  const f = await api(`/api/file?base=brain&path=${encodeURIComponent(p)}`);
  main.innerHTML = `<p class="fa-crumbs"><a href="#/brain/overview">Brain</a> / ${esc(f.path)}</p><article class="wr-card fa-doc">${md(f.text)}</article>`;
};
VIEWS['brain/capture'] = async (main) => {
  main.innerHTML = head('brain', 'plus', 'Capture', 'Write down what you know, heard or decided. It lands as a raw note in brain/raw/. Run /process in Claude Code to turn notes into proposals.') +
    `<form class="wr-card fa-pad fa-form" id="cap"><label for="cap-t">Note</label><textarea id="cap-t" rows="8" placeholder="A client asked for a monthly report instead of weekly. We said yes from January."></textarea>
     <div><button class="wr-btn wr-btn-primary" type="submit">${icon('plus', 'wr-ic-sm')}Save note</button></div></form>`;
  $('#cap', main).onsubmit = async (e) => {
    e.preventDefault();
    try { const r = await api('/api/capture', { body: { text: $('#cap-t', main).value } }); $('#cap-t', main).value = ''; toast('Saved', r.path); }
    catch (err) { toast('Not saved', err.message); }
  };
};

// app parts (Content, Ads): start and show inside the page
async function appView(main, id) {
  const m = S.modules.find((x) => x.id === id);
  const st = m.status || {};
  main.classList.add('fa-full');
  // in demo mode the Content app fills itself with sample items from the demo company's photos (?demo=N tops up to N)
  // with add-on hints on, the app may show one link to the Agent Pack next to a task that needs it (?hints=1)
  const url = (port) => {
    const q = new URLSearchParams();
    if (S.demo && st.demo && id === 'content') q.set('demo', '36');
    if (hints() && teamFor(id) && !teamFor(id).installed) q.set('hints', '1');
    return `http://localhost:${port}/${q.toString() ? `?${q}` : ''}`;
  };
  const frame = (port) => `<div class="fa-appbar"><span>${icon(PART_ICON[id] || 'board', 'wr-ic-sm')} ${esc(m.name)} · localhost:${port}</span><a class="wr-tbtn" href="${url(port)}" target="_blank" rel="noopener">${icon('share', 'wr-ic-sm')}Open in its own tab</a></div><iframe class="fa-frame" src="${url(port)}" title="${esc(m.name)}"></iframe>`;
  if (st.running) { main.innerHTML = frame(st.port); return; }
  main.classList.remove('fa-full');
  if (!m.app) { main.innerHTML = studioInstalled(m); return; }
  main.innerHTML = head('marketing', PART_ICON[id] || 'board', m.name, `${m.name} is its own app in ${m.path}. Start it here, or run npm start in that folder.`) +
    `<div class="wr-card fa-pad fa-callout">${illustration('sprout')}<div><b>${esc(m.name)} is not running</b><p>Port ${st.port}. ${S.demo && !st.demo ? 'This app has no demo mode: start AIOS Core without --demo to use it.' : 'Your files stay in this folder. Nothing is posted.'}</p><button class="wr-btn wr-btn-primary" type="button" id="start">${icon('bolt', 'wr-ic-sm')}Start ${esc(m.name)}</button></div></div>`;
  $('#start', main).onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Starting...';
    try { await api(`/api/apps/${id}/start`, { method: 'POST' }); S = await api('/api/state'); render(); }
    catch (err) { toast('Did not start', err.message); e.target.disabled = false; e.target.textContent = `Start ${m.name}`; }
  };
}

let pbCache = null;
async function partPlaybook(main, id) {
  const pb = pbCache || (pbCache = await api('/api/playbook'));
  const m = S.modules.find((x) => x.id === id);
  const g = pb.groups.find((x) => x.id === id) || { skills: [], where: `${m.path}skills/` };
  main.innerHTML = head(m.group, 'library', `${m.name} playbook`, `What the agents know and can do for ${m.name}. Skills live in ${g.where}; an agent pack adds its own in packs/.`) +
    sec('Skills', g.skills.length) + skillCards(g.skills) +
    (hints() && teamFor(id) && !teamFor(id).installed ? `<p class="fa-note">${outLink(teamFor(id).url, `More skills for ${m.name} are part of the ${teamFor(id).name}`)}</p>` : '') +
    (m.app ? `<p class="wr-muted fa-note">Context files (pillars, tone of voice, audience, offer) are edited in the app itself, under Playbook.</p>` : `<p class="wr-muted fa-note">Data and format: <a href="#/playbook/docs?path=${encodeURIComponent(m.path + 'README.md')}"><code>${esc(m.path)}README.md</code></a>. Without an agent pack the base agent operator does the work with these skills.</p>`);
}
const skillCards = (skills) => (skills.length ? `<div class="wr-approve-grid">${skills.map((s) => `<article class="wr-card wr-ap"><div class="wr-ap-top"><b class="fa-skill">${esc(s.name)}</b><span class="wr-pill ${s.label === 'basic' ? 'wr-st-none' : 'wr-st-done'}">${esc(s.label)}</span></div><p>${esc(s.description)}</p><div class="wr-ap-foot"><code>${esc(s.path)}</code></div></article>`).join('')}</div>` : empty('box', 'No skills here.'));

VIEWS['playbook/skills'] = async (main) => {
  const pb = pbCache = await api('/api/playbook');
  main.innerHTML = head('home', 'agents', 'Skills and agents', 'Everything the operator and the apps can do, read from the skill folders. Same names as on disk.') +
    sec('Agents', pb.agents.length) + `<div class="wr-approve-grid">${pb.agents.map((a) => `<article class="wr-card wr-ap"><div class="wr-ap-top"><b class="fa-skill">${esc(a.name)}</b><span class="wr-pill ${(a.label || 'basic') === 'basic' ? 'wr-st-none' : 'wr-st-done'}">${esc(a.label || 'basic')}</span></div><p>${esc(a.description)}</p><div class="wr-ap-foot"><code>${esc(a.path)}</code></div></article>`).join('')}</div>` +
    pb.groups.map((g) => sec(g.name, g.skills.length, `<span class="wr-more"><code>${esc(g.where)}</code></span>`) + skillCards(g.skills)).join('') +
    missingTeamsLine();
};
// one quiet line: which parts get more skills from a pack that is not installed
function missingTeamsLine() {
  if (!hints()) return '';
  const names = S.modules.filter((m) => m.enabled && teamFor(m.id) && !teamFor(m.id).installed).map((m) => m.name);
  if (!names.length) return '';
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  return `<p class="fa-note">${outLink(teamFor(S.modules.find((m) => m.name === names[0]).id).url, `More skills for ${list} are part of the ${teamFor(S.modules.find((m) => m.name === names[0]).id).name}`)}</p>`;
}

// ---------- Home > Agents ----------
VIEWS['home/agents'] = async (main) => {
  const pb = pbCache = await api('/api/playbook');
  const open = packs().filter((t) => !t.installed && t.kind !== 'skills');
  const add = hints() && open.length
    ? `<a class="wr-card wr-hov wr-ap fa-addcard" href="${esc(open[0].url)}" target="_blank" rel="noopener"><div class="wr-ap-top"><b class="fa-skill">${icon('plus', 'wr-ic-sm')} ${esc(open[0].name)}</b>${ic('out', 'wr-ic-sm')}</div><p>${esc(open[0].summary)}</p><div class="wr-ap-foot"><span class="wr-muted fa-small">byrobxai.com</span></div></a>`
    : '';
  main.innerHTML = head('home', 'agents', 'Agents', 'Who does the work. The operator plans and does every task itself, with the skills of the part. The Agent Pack adds skills, context files, rules and checks for every part.') +
    sec('Your agents', pb.agents.length) +
    `<div class="wr-approve-grid">${pb.agents.map((a) => `<article class="wr-card wr-ap"><div class="wr-ap-top"><b class="fa-skill">${esc(a.name)}</b><span class="wr-pill ${(a.label || 'basic') === 'basic' ? 'wr-st-none' : 'wr-st-done'}">${esc(a.label || 'basic')}</span></div><p>${esc(a.description)}</p><div class="wr-ap-foot"><code>${esc(a.path)}</code></div></article>`).join('')}${add}</div>` +
    (pb.packs.length ? sec('Installed packs', pb.packs.length) + `<div class="wr-card fa-rows">${pb.packs.map((p) => `<div class="fa-row">${icon('agents')}<span><b>${esc(p.name)}</b><small>packs/${esc(p.id)}/ · ${esc((p.modules || []).join(', ') || 'all parts')}</small></span><span class="wr-pill wr-st-done">${esc(p.version || 'installed')}</span></div>`).join('')}</div>` : '');
};

// ---------- studios: placeholder page (not installed) ----------
function studioPage(x) {
  return head('marketing', 'board', x.menu.name, x.summary).replace(/<div class="wr-p-icon"[^>]*>[\s\S]*?<\/div>/, `<div class="wr-p-icon" style="background:var(--wr-os-marketing-soft);color:var(--wr-os-marketing)">${ic(x.menu.icon || 'board')}</div>`) +
    `<section class="wr-card fa-studio">
      <div class="fa-preview" role="img" aria-label="Preview of ${esc(x.name)}"><span>${ic(x.menu.icon || 'board')}</span><small>Preview of ${esc(x.name)}</small></div>
      <div class="fa-studio-body"><h2>${esc(x.name)}</h2>
        <ul class="fa-checks">${(x.lines || []).slice(0, 3).map((l) => `<li>${icon('check', 'wr-ic-sm')}<span>${esc(l)}</span></li>`).join('')}</ul>
        <a class="wr-btn wr-btn-primary" href="${esc(x.url)}" target="_blank" rel="noopener">See ${esc(x.name)} on byrobxai.com${ic('out', 'wr-ic-sm')}</a>
        <p class="wr-muted fa-small">${esc(x.name)} is a module of AIOS One. Put its folder in <code>apps/${esc(x.id)}/</code> and this item becomes ${esc(x.menu.name)} in your menu.</p>
      </div></section>`;
}
// installed studio without a known port: how to start it
function studioInstalled(m) {
  return head('marketing', 'board', m.name, `${m.name} is installed in ${m.path}.`) +
    `<div class="wr-card fa-pad fa-callout">${illustration('sprout')}<div><b>Start it in its own folder</b><p>Run <code>npm start</code> inside <code>${esc(m.path)}</code> and open the address it shows. Its README says more.</p></div></div>`;
}
async function studioView(main, id) {
  const x = studios().find((s) => s.id === id);
  const m = S.modules.find((s) => s.id === id);
  if (m) return appView(main, id);
  main.innerHTML = studioPage(x);
}
VIEWS['playbook/context'] = async (main) => {
  const pb = pbCache = await api('/api/playbook');
  main.innerHTML = head('brain', 'knowledge', 'Context', 'The brand core every agent reads first: company, offer, audience, voice, market. Folder: brain/knowledge/brand-core/.') + pageList(pb.context);
};
VIEWS['playbook/docs'] = async (main) => {
  const pb = pbCache = await api('/api/playbook');
  const p = route().params.get('path');
  if (p) { const f = await api(`/api/file?path=${encodeURIComponent(p)}`); main.innerHTML = `<p class="fa-crumbs"><a href="#/playbook/docs">Docs</a> / ${esc(f.path)}</p><article class="wr-card fa-doc">${md(f.text)}</article>`; return; }
  main.innerHTML = head('home', 'notes', 'Docs', 'How AIOS Core and its apps work.') +
    `<div class="wr-card fa-rows">${pb.docs.map((d) => `<a class="fa-row" href="#/playbook/docs?path=${encodeURIComponent(d.path)}">${icon('notes')}<span><b>${esc(d.name)}</b><small>${esc(d.path)}</small></span></a>`).join('')}</div>`;
};

VIEWS['settings/integrations'] = async (main) => {
  const [it] = await Promise.all([api('/api/integrations')]);
  const theme = document.documentElement.getAttribute('data-theme');
  main.innerHTML = head('operations', 'settings', 'Settings', 'Integrations, parts and appearance. Keys are stored in local files that git ignores.') +
    settingsTabs('integrations') +
    sec('Integrations', it.items.length) +
    `<div class="wr-card fa-rows">${it.items.map((i) => `<div class="fa-row"><span class="fa-dot ${i.on ? 'on' : ''}" aria-hidden="true"></span><span><b>${esc(i.name)}</b><small>${esc(i.detail)}</small></span><span class="wr-pill ${i.on ? 'wr-st-done' : 'wr-st-none'}">${i.on ? (i.kind === 'Runtime' ? 'Found' : 'Connected') : i.kind === 'Optional' ? 'Not set' : 'Missing'}</span></div>`).join('')}</div>` +
    sec('Parts', '', `<span class="wr-more">modules.json</span>`) +
    `<div class="wr-card fa-rows">${S.modules.filter((m) => !m.addon).map((m) => `<label class="fa-row"><span>${icon(PART_ICON[m.id] || 'board')}</span><span><b>${esc(m.name)}</b><small>${esc(m.path)} · agent: ${esc(String(m.agent).startsWith('agent-pack-') ? 'Agent Pack' : m.agent)}</small></span>${m.group === 'home' || m.group === 'brain' ? '<span class="wr-muted fa-small">always on</span>' : `<input type="checkbox" role="switch" data-mod="${esc(m.id)}" ${m.enabled ? 'checked' : ''} ${S.demo ? 'disabled' : ''}>`}</label>`).join('')}</div>` +
    sec('Money', '', `<span class="wr-more">used by Sales now, Finance later</span>`) +
    `<form class="wr-card fa-pad fa-form fa-grid" id="money"><label class="fa-fld"><span>Base currency</span><select name="currency" ${S.demo ? 'disabled' : ''}><option value="">Choose</option>${S.currencies.map((c) => `<option${c === S.money.currency ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="fa-fld"><span>Country and VAT preset</span><select name="country" ${S.demo ? 'disabled' : ''}>${S.vatPresets.map((v) => `<option value="${v.id}"${v.id === S.money.country ? ' selected' : ''}>${esc(v.name)}${v.rate != null ? `, ${v.rate}%` : ''}</option>`).join('')}</select></label>
      <label class="fa-fld"><span>VAT rate in % (own rate)</span><input name="vat" type="number" min="0" max="50" step="0.1" value="${S.money.vat ?? ''}" ${S.demo ? 'disabled' : ''}></label>
      <div class="fa-wide"><button class="wr-btn wr-btn-primary" type="submit" ${S.demo ? 'disabled' : ''}>Save</button> <span class="wr-muted fa-small">${S.demo ? 'Demo: made-up settings, read-only.' : 'Values in Sales show in this currency, without VAT. Stored in founder-ai-os.json.'}</span></div></form>` +
    sec('Appearance') +
    `<div class="wr-card fa-pad" role="radiogroup" aria-label="Theme"><div class="wr-seg fa-seg"><button type="button" role="radio" aria-checked="${theme !== 'dark'}" data-set-theme="light">${icon('sun', 'wr-ic-sm')}Light</button><button type="button" role="radio" aria-checked="${theme === 'dark'}" data-set-theme="dark">${icon('moon', 'wr-ic-sm')}Dark</button></div><p class="wr-muted fa-small">Shortcut: Shift + D. Remembered in this browser.</p></div>`;
  main.onchange = async (e) => {
    const c = e.target.closest('[data-mod]'); if (!c) return;
    try { await api('/api/modules', { body: { id: c.dataset.mod, enabled: c.checked } }); S = await api('/api/state'); render(); }
    catch (err) { toast('Not changed', err.message); c.checked = !c.checked; }
  };
  main.onclick = (e) => { const b = e.target.closest('[data-set-theme]'); if (b) setTheme(b.dataset.setTheme); };
  main.onsubmit = async (e) => {
    e.preventDefault();
    if (e.target.id !== 'money') return;
    try { await api('/api/money', { body: Object.fromEntries(new FormData(e.target)) }); S = await api('/api/state'); toast('Saved', 'Money settings'); render(); }
    catch (err) { toast('Not saved', err.message); }
  };
};

const settingsTabs = (active) => `<div class="wr-seg fa-seg fa-tabs" role="tablist" aria-label="Settings">${[['integrations', 'General'], ['addons', 'Add-ons']].map(([id, name]) => `<a role="tab" href="#/settings/${id}" aria-selected="${active === id}" aria-checked="${active === id}">${name}</a>`).join('')}</div>`;

// ---------- Settings > Add-ons ----------
VIEWS['settings/addons'] = async (main) => {
  const row = (x, kind) => {
    const where = kind === 'studio' ? `apps/${x.id}/` : x.id === 'agent-pack' ? 'packs/agent-pack-<part>/' : `packs/${x.id}/`;
    const how = x.install || (kind === 'studio' ? `put the folder in ${where}.` : `put the folder in ${where} and run python3 install.py.`);
    const icn = kind === 'studio' ? (x.menu && x.menu.icon) || 'board' : kind === 'os' ? 'agents' : x.kind === 'skills' ? 'library' : 'agents';
    if (kind === 'os') return `<div class="fa-row fa-addon-row">${ic(icn)}<span><b>${esc(x.name)}</b><small>${esc(x.summary)}</small><small>${x.status === 'coming-soon' ? '' : outLink(x.url, 'byrobxai.com', 'fa-hint fa-small')}</small></span><span class="wr-pill ${x.status === 'coming-soon' ? 'wr-st-none' : 'wr-st-done'}">${x.status === 'coming-soon' ? 'Coming soon' : 'Available'}</span></div>`;
    return `<div class="fa-row fa-addon-row">${ic(icn)}<span><b>${esc(x.name)}${kind === 'studio' && x.menu.name !== x.name ? ` <span class="wr-muted fa-small">· ${esc(x.menu.name)}</span>` : x.kind === 'skills' ? ' <span class="wr-muted fa-small">· skill pack</span>' : ''}</b><small>${esc(x.summary)}</small><small>${x.installed ? `Installed in <code>${esc(where)}</code>.` : `Install: ${esc(how)}`} ${x.installed ? '' : outLink(x.url, 'byrobxai.com', 'fa-hint fa-small')}</small></span><span class="wr-pill ${x.installed ? 'wr-st-done' : 'wr-st-none'}">${x.installed ? 'Installed' : 'Not installed'}</span></div>`;
  };
  main.innerHTML = head('operations', 'settings', 'Settings', 'The modules of AIOS One, the Agent Pack and other AIOS products. AIOS Core works fully without them.') +
    settingsTabs('addons') +
    `<div class="wr-card fa-rows fa-gap"><label class="fa-row"><span>${ic('lock')}</span><span><b>Show add-on hints</b><small>Menu items with a small lock, one link per screen where the Agent Pack or a studio fits, and the footer link. Off: only this page lists them.</small></span><input type="checkbox" role="switch" data-hints ${hints() ? 'checked' : ''} ${S.demo ? 'disabled' : ''}></label></div>` +
    sec('AIOS One modules', studios().length, '<span class="wr-more">apps/</span>') + `<div class="wr-card fa-rows">${studios().map((x) => row(x, 'studio')).join('')}</div>` +
    sec('Packs', packs().length, '<span class="wr-more">packs/</span>') + `<div class="wr-card fa-rows">${packs().map((x) => row(x, 'team')).join('')}</div>` +
    (osList().length ? sec('More AIOS', osList().length) + `<div class="wr-card fa-rows">${osList().map((x) => row(x, 'os')).join('')}</div>` : '') +
    `<p class="wr-muted fa-note">The list comes from <code>addons.json</code>. Links only carry <code>?ref=founder-aios</code>; nothing about you or your company leaves this computer.${S.demo ? ' Demo: settings are read-only.' : ''}</p>`;
  main.onchange = async (e) => {
    const c = e.target.closest('[data-hints]'); if (!c) return;
    try { await api('/api/hints', { body: { on: c.checked } }); S = await api('/api/state'); render(); }
    catch (err) { toast('Not changed', err.message); c.checked = !c.checked; }
  };
};

// ---------- setup wizard ----------
function wizard() {
  const marketing = S.modules.filter((m) => m.group === 'marketing' || m.group === 'operations');
  document.getElementById('app').innerHTML = `<main class="fa-wizard"><div class="wr-card fa-wiz">
    <div class="wr-p-icon" style="background:var(--wr-moss-soft);color:var(--wr-moss)">${icon('agents')}</div>
    <h1 class="wr-p-title">Set up AIOS Core</h1>
    <p class="wr-p-sub">A few questions. Your answers go into a raw note in your brain; <code>/start</code> in Claude Code turns them into pages. Nothing leaves this computer.</p>
    <form id="wiz" class="fa-form">
      <label for="w-name">Company name</label><input id="w-name" required autocomplete="organization">
      <label for="w-one">What you do, in one line</label><input id="w-one" placeholder="We roast coffee and sell it online and in our coffee bar.">
      <label for="w-aud">Who you do it for</label><input id="w-aud" placeholder="Home brewers and small offices in our region.">
      <label for="w-goal">Your goal for the next 90 days</label><input id="w-goal">
      <label for="w-cur">Base currency</label><select id="w-cur"><option value="">Choose later</option>${S.currencies.map((c) => `<option>${c}</option>`).join('')}</select>
      <label for="w-country">Country and VAT preset</label><select id="w-country"><option value="">Choose later</option>${S.vatPresets.filter((v) => v.id !== 'custom').map((v) => `<option value="${v.id}">${esc(v.name)}${v.rate ? `, ${v.rate}%` : ''}</option>`).join('')}</select>
      <fieldset><legend>Parts to switch on</legend>${marketing.map((m) => `<label class="fa-check"><input type="checkbox" value="${esc(m.id)}" checked> ${esc(m.name)}</label>`).join('')}</fieldset>
      <p class="fa-err" id="w-err" role="alert"></p>
      <div class="fa-wiz-acts"><button class="wr-btn wr-btn-primary" type="submit">Start</button><span class="wr-muted fa-small">Want to look around first? Run <code>npm run demo</code> for a made-up company.</span></div>
    </form></div></main>`;
  $('#w-name').focus();
  $('#wiz').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/setup', { body: { company: $('#w-name').value, oneLine: $('#w-one').value, audience: $('#w-aud').value, goal: $('#w-goal').value, currency: $('#w-cur').value, country: $('#w-country').value, modules: [...document.querySelectorAll('#wiz fieldset input:checked')].map((i) => i.value) } });
      S = await api('/api/state'); go('home/today'); render();
    } catch (err) { $('#w-err').textContent = err.message; }
  };
}

// ---------- theme ----------
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('faios-theme', t); } catch {}
  render();
}
document.addEventListener('keydown', (e) => {
  if (e.shiftKey && e.key.toLowerCase() === 'd' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  }
});

// ---------- render ----------
async function render() {
  if (!S.onboarded) return wizard();
  const r = route();
  const root = document.getElementById('app');
  root.innerHTML = `<div class="wr-shell">${sidebar()}<main class="wr-main"><div class="wr-topbar"><div class="wr-crumbs"><b>${esc(S.company.name || 'AIOS Core')}</b></div><div class="wr-top-actions">${S.demo ? '<span class="wr-demo-chip">Demo · made-up company, read-only</span>' : ''}</div></div><div class="wr-page" id="view"></div></main></div>`;
  root.querySelector('.wr-side').onclick = (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) { const k = t.dataset.toggle; closed.has(k) ? closed.delete(k) : closed.add(k); saveClosed(); t.parentElement.classList.toggle('wr-closed'); t.setAttribute('aria-expanded', !closed.has(k)); return; }
    const mb = e.target.closest('[data-menu]');
    if (mb) { const open = root.querySelector('.wr-side').classList.toggle('fa-open'); mb.setAttribute('aria-expanded', open); return; }
    if (e.target.closest('[data-theme-toggle]')) setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  };
  const main = $('#view');
  const key = `${r.part}/${r.section}`;
  try {
    if (VIEWS[key]) await VIEWS[key](main);
    else if (studios().some((x) => x.id === r.part)) await studioView(main, r.part);
    else if (r.section === 'app' && S.modules.some((m) => m.id === r.part && m.app)) await appView(main, r.part);
    else if (r.section === 'playbook' && S.modules.some((m) => m.id === r.part)) await partPlaybook(main, r.part);
    else if (r.part === 'playbook') await VIEWS['playbook/skills'](main);
    else if (r.part === 'settings') await VIEWS['settings/integrations'](main);
    else await VIEWS['home/today'](main);
  } catch (err) {
    main.innerHTML = empty('box', err.message);
  }
  document.title = `${(main.querySelector('h1')?.textContent || 'AIOS Core')} · AIOS Core`;
}
window.addEventListener('hashchange', () => { pbCache = null; render(); });
S = await api('/api/state');
render();
