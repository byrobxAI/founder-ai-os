// Content OS, front end. One app shell from the interface kit (/kit/kit.js), in the A1 style (/a1.css).
// Screens: Plan (Upload Bay + calendar), Write (hooks first, then the caption, slide text for carousels),
// Approve (one queue), Mix (pillars against target), Playbook (context, skills, docs), Settings. First start: a setup wizard.
// Content OS writes text and plans. It renders no images: you attach your own image, video or carousel file per post.
// Nothing is ever posted. Without AI the app shows empty states, never made-up text.
import { el, appShell, panel, Counter, Orb, reducedMotion, } from '/kit/kit.js';
import { icon, illustration } from '/kit/werkruimte/icons.js';
import { themeSwitch, themeChoice, themeKeys, THEME_SHORTCUT } from '/theme.js';

const qs = new URLSearchParams(location.search);
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || r.statusText); e.code = j.code; throw e; }
  return j;
};

let config = await api('/api/config');
let S = await api('/api/state');           // { posts, duplicates }
let ai = await api('/api/settings');
const DEMO = await api('/api/demo').then((j) => (j.demo ? j : null)).catch(() => null);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = new Date(); today.setHours(0, 0, 0, 0);
const todayIso = iso(today);
const brand = () => ({ name: '', ...(config.brand || {}) });
const hasAI = () => ai.provider !== 'none';
// tasks whose skill comes with an agent pack: without the skill the button stays off and says so (no hidden rules)
const TASK_SKILL = { hooks: 'hook-writer', caption: 'caption-writer', cleanup: 'cleanup', review: 'post-reviewer', slides: 'carousel-writer', ideas: 'month-ideas' };
const hasSkill = (kind) => !ai.skills || ai.skills[TASK_SKILL[kind]] !== false;
const packText = 'Part of the Founder AIOS Agent Pack. Add it to the packs folder and it works here.';
// Founder AIOS opens this app with ?hints=1 while add-on hints are on: then one link to the Agent Pack, next to the task
const teamLink = () => (qs.get('hints') === '1' ? [' ', el('a', { href: 'https://byrobxai.com/agent-pack?ref=founder-aios', target: '_blank', rel: 'noopener', class: 'team-link' }, 'See the Agent Pack')] : []);
const canRun = (kind) => hasAI() && hasSkill(kind);

// default: this month, or the next one if less than a week is left
let view = (() => {
  if (qs.get('month')) { const [y, m] = qs.get('month').split('-').map(Number); return { y, m: m - 1 }; }
  const left = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() - today.getDate();
  const d = left < 7 ? new Date(today.getFullYear(), today.getMonth() + 1, 1) : today;
  return { y: d.getFullYear(), m: d.getMonth() };
})();

// older state (v1.0) gets the fields of v1.1. Formats: single (one image), carousel, reel, text.
const OLD_FORMAT = { photo: 'single', image: 'single', video: 'reel', visual: 'single' };
for (const p of S.posts) {
  p.format = OLD_FORMAT[p.format] || p.format || (p.kind === 'video' ? 'reel' : p.kind === 'image' ? 'single' : 'text');
  p.hooks ||= []; p.slides ||= []; p.status ||= 'planned';
}

let saving = Promise.resolve();
const save = () => (saving = saving.then(() => api('/api/state', { method: 'PUT', body: JSON.stringify({ posts: S.posts, duplicates: S.duplicates }) })).catch(() => {}));
const isMedia = (p) => p.kind === 'image' || p.kind === 'video';
const thumbUrl = (p) => (p.thumbAt ? `/thumbs/${p.id}.jpg?v=${p.thumbAt}` : isMedia(p) ? `/thumbs/${p.id}.jpg` : null);
const pillarName = (id) => config.pillars.find((p) => p.id === id)?.name || 'No pillar';
const monthKey = () => `${view.y}-${String(view.m + 1).padStart(2, '0')}`;
const monthPosts = () => S.posts.filter((p) => p.date && p.date.startsWith(monthKey()));
const FORMATS = ['single', 'carousel', 'reel', 'text'];
const FORMAT_LABEL = { single: 'Single', carousel: 'Carousel', reel: 'Reel', text: 'Text' };
const slideList = (p) => (p.slides || []).filter((x) => (x.title || '').trim() || (x.body || '').trim());
const fmtDate = (d) => (d ? new Date(d + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : 'No date');
const titleOf = (p) => p.hook || p.name || p.brief || 'Untitled post';
const hasGap = (t) => /\[[^\]]{1,40}\]/.test(t || '');
let sel = null;
const fresh = new Set();
const pending = [];

// ---------------- shell ----------------
// Workspace line icons from the kit (24 grid, 1.6 stroke). One icon per screen, also used large in the page header.
const ICONS = {
  plan: icon('calendar'),
  write: icon('content'),
  approve: icon('approvals'),
  mix: icon('numbers'),
  playbook: icon('knowledge'),
  settings: icon('settings'),
};
const app = appShell({ name: 'Content OS', by: 'by byrobxAI', start: 'plan', nav: [
  { id: 'plan', label: 'Plan', icon: ICONS.plan },
  { id: 'write', label: 'Write', icon: ICONS.write },
  { id: 'approve', label: 'Approve', icon: ICONS.approve },
  { id: 'mix', label: 'Mix', icon: ICONS.mix },
  { id: 'playbook', label: 'Playbook', icon: ICONS.playbook },
  { id: 'settings', label: 'Settings', icon: ICONS.settings },
] });
document.body.prepend(app.shell);
const aiState = el('div', { class: 'ai-state' }, el('i'), el('span'));
app.foot.append(themeSwitch(), el('div', { class: 'foot-row' }, aiState), el('p', { class: 'foot-note' }, 'Your files stay on this computer. Nothing is posted.'));
themeKeys();
const screen = (id, ...kids) => { const s = el('section', { class: 'osk-screen', 'data-screen': id, hidden: true }, ...kids); app.main.append(s); return s; };

// Workspace header per screen: large page icon, serif italic title, a lead line, the date, a short brief from real numbers, actions
function osHead(id, name) {
  const accent = el('p', { class: 'a1-os__lead' }), brief = el('p', { class: 'a1-os__brief' }), acts = el('div', { class: 'a1-os__acties' });
  const node = el('header', { class: 'a1-os' },
    el('span', { class: 'a1-sym', html: ICONS[id] }),
    el('h1', {}, name), accent,
    el('p', { class: 'a1-os__datum', html: icon('calendar') }, new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })), brief, acts);
  return { node, set(a, b) { accent.textContent = a; brief.textContent = b; brief.hidden = !b; }, acts };
}
// Empty state with a small line illustration (tea, plane, flag, sprout or box) and one friendly line
const emptyIll = (name, text) => el('div', { class: 'empty empty--ill' }, el('span', { class: 'empty__ill', html: illustration(name) }), el('p', {}, text));
const sectionHead = (title, note, ...tools) => el('div', { class: 'sec-h' }, el('div', {}, el('h2', {}, title), note ? el('p', {}, note) : ''), tools.filter(Boolean).length ? el('div', { class: 'sec-h__tools' }, ...tools) : '');
const busy = async (btn, label, fn) => { const old = btn.textContent; btn.disabled = true; btn.textContent = label; try { return await fn(); } finally { btn.disabled = false; btn.textContent = old; } };
const noAIText = 'No AI connected, so there are no suggestions here. Content OS never fills this with made-up text. Connect Claude in Settings.';

// ---------------- Plan: Upload Bay + calendar ----------------
const planHead = osHead('plan', 'Plan');
const addBtn = el('button', { class: 'osk-btn osk-btn--vol', type: 'button', onclick: () => document.getElementById('picker').click() }, 'Add photos and videos');
const ideasBtn = el('button', { class: 'osk-btn', type: 'button', onclick: () => monthIdeas() }, 'Ideas for open days');
planHead.acts.append(addBtn, ideasBtn);
const counterBox = el('div', { class: 'osk-counters' });
const C = {};
for (const [k, label, opt] of [['items', 'Items'], ['looked', 'Looked at', { pen: true }], ['planned', 'Planned this month'], ['dups', 'Duplicates'], ['photos', 'Photos'], ['videos', 'Videos'], ['mb', 'Size', { unit: 'MB', decimals: 1 }]]) {
  const n = el('div'); counterBox.append(n); C[k] = new Counter(n, { label, ...(opt || {}) });
}
const calTitle = el('h2');
const monthNav = () => el('span', { class: 'month-nav' },
  el('button', { type: 'button', 'aria-label': 'Previous month', onclick: () => shiftMonth(-1) }, '‹'),
  el('button', { type: 'button', 'aria-label': 'Next month', onclick: () => shiftMonth(1) }, '›'));
const drop = el('div', { class: 'drop', id: 'drop' },
  el('div', { class: 'drop__empty', html: `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="7" y="11" width="34" height="26" rx="5" stroke="currentColor" stroke-width="1.6"/><circle cx="18" cy="21" r="3.2" stroke="currentColor" stroke-width="1.6"/><path d="m9 34 9-8 6 5 6-7 10 10" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><b>Drop a month of content here</b><span>Photos and videos. They stay on this computer.</span>` }));
const orbStage = el('div'); drop.append(orbStage);
// Full screen for the Upload Bay (Fullscreen API). The orb follows the new size through its ResizeObserver.
const FULL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const fullBtn = el('button', { type: 'button', class: 'drop__full', 'aria-label': 'Full screen', title: 'Full screen', html: FULL_ICON });
fullBtn.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : drop.requestFullscreen?.())?.catch?.(() => {}));
document.addEventListener('fullscreenchange', () => { const on = document.fullscreenElement === drop; fullBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); fullBtn.title = on ? 'Exit full screen' : 'Full screen'; });
if (document.fullscreenEnabled) drop.append(fullBtn);
const status = el('div', { class: 'status', role: 'status' }, 'Ready.');
const tray = (label, id, cls = '') => el('div', { class: `tray ${cls}` }, el('div', { class: 'tray__h' }, el('b', {}, label), el('span', { 'data-n': '' }, '0')), el('div', { class: 'tray__items osk-target', id }));
const trayUnplanned = tray('Unplanned', 'tray-unplanned'), trayDup = tray('Duplicates', 'tray-dup', 'tray--dup');
const calGrid = el('div', { class: 'cal__grid' });
screen('plan', planHead.node,
  el('div', { class: 'osk-panel counters' }, counterBox),
  el('div', { class: 'plan-grid' },
    el('div', { class: 'osk-panel dock' }, drop, status, el('div', { class: 'trays' }, trayUnplanned, trayDup)),
    el('div', { class: 'osk-panel cal' },
      el('div', { class: 'cal__head' }, calTitle, monthNav(), el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => { view = { y: today.getFullYear(), m: today.getMonth() }; renderAll(); } }, 'Today')),
      el('div', { class: 'cal__dow' }, DOW.map((d) => el('span', {}, d))), calGrid)));
const orb = new Orb(orbStage, { radius: 0.46 });
if (DEMO) {
  const tag = () => el('span', { class: 'demo-tag', title: 'Sample items for filming. Stored in demo-data/, never in your real data.' }, 'Demo mode · sample items, not your data');
  planHead.acts.prepend(tag()); app.foot.prepend(tag());
}

// ---------------- Write: hooks first, then the caption ----------------
const writeHead = osHead('write', 'Write');
const batchHooks = el('button', { class: 'osk-btn osk-btn--vol', type: 'button', onclick: () => runBatch('hooks') });
const batchCaps = el('button', { class: 'osk-btn', type: 'button', onclick: () => runBatch('caption') });
const batchStop = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', hidden: true, onclick: () => { batchStop.dataset.stop = '1'; } }, 'Stop');
const batchMsg = el('p', { class: 'hint', role: 'status' });
writeHead.acts.append(batchHooks, batchCaps, batchStop);
const writeBody = el('div', { class: 'stack' });
screen('write', writeHead.node, batchMsg, writeBody);

// ---------------- Approve ----------------
const apHead = osHead('approve', 'Approve');
const apBody = el('div', { class: 'stack' });
screen('approve', apHead.node, apBody);

// ---------------- Mix ----------------
const mixHead = osHead('mix', 'Mix');
const mixBigs = el('div', { class: 'bigs' });
const mixNode = el('div', { class: 'mix' });
const mixFacts = el('div', { class: 'mix__facts' });
screen('mix', mixHead.node, mixBigs,
  el('div', { class: 'two' },
    panel({ title: 'Pillars against target', body: mixNode }),
    panel({ title: 'Formats and channels', body: el('div', { class: 'stack-s' }, mixFacts, el('p', { class: 'hint' }, 'New items get the pillar that is furthest below its target. Change it per post, or change the targets in Settings.')) })));

// ---------------- Playbook: context, skills, docs ----------------
const pbHead = osHead('playbook', 'Playbook');
const pbBody = el('div', { class: 'pb' });
screen('playbook', pbHead.node, pbBody);
// Navigation stays in the sidebar: the sections of Playbook sit under it, open while Playbook is the active screen.
const PB_SECTIONS = [['context', 'Context'], ['skills', 'Skills'], ['docs', 'Docs']];
const pbSub = el('div', { class: 'osk-subnav', role: 'group', 'aria-label': 'Playbook sections', hidden: true });
app.shell.querySelector('[data-nav="playbook"]')?.after(pbSub);
const paintPbSub = () => pbSub.replaceChildren(...PB_SECTIONS.map(([id, label]) => el('a', { href: '#playbook', 'data-sub': id, ...(pbTab === id ? { 'aria-current': 'location' } : {}),
  onclick: () => { pbTab = id; pbOpen = null; try { localStorage.setItem('cos-playbook-tab', id); } catch {} if (location.hash === '#playbook') renderPlaybook(); } }, label)));
app.shell.addEventListener('screen', (e) => { pbSub.hidden = e.detail !== 'playbook'; });

// ---------------- Settings ----------------
const setHead = osHead('settings', 'Settings');
const setNode = el('div');
screen('settings', setHead.node, panel({ body: setNode }));

// ---------------- drawer ----------------
const scrim = el('div', { class: 'scrim', onclick: () => closeDrawer() });
const drawer = el('aside', { class: 'drawer', 'aria-label': 'Post details', role: 'dialog' });
document.body.append(scrim, drawer);

// ---------------- render ----------------
function shiftMonth(d) { const x = new Date(view.y, view.m + d, 1); view = { y: x.getFullYear(), m: x.getMonth() }; renderAll(); }
function slotDays() {
  const days = new Date(view.y, view.m + 1, 0).getDate(), out = [];
  for (let i = 1; i <= days; i++) { const d = new Date(view.y, view.m, i); if (d >= today && config.postDays.includes(d.getDay())) out.push(iso(d)); }
  return out;
}
const openDays = () => slotDays().filter((d) => !S.posts.some((p) => p.date === d));
const waiting = () => S.posts.filter((p) => p.status === 'ready' || ((p.hooks || []).length && !p.hook));

function renderHeads() {
  const mp = monthPosts(), M = MONTHS[view.m], open = openDays().length, w = waiting().length;
  planHead.set(`Your ${M}, in one view.`, mp.length || S.posts.length
    ? `${mp.length} post${mp.length === 1 ? '' : 's'} planned for ${M}, ${open} open posting day${open === 1 ? '' : 's'}.${w ? ` ${w} waiting for you in Approve.` : ''}`
    : 'Drop a month of photos and videos, or ask Claude for ideas for the open days. Every item finds a day.');
  calTitle.innerHTML = `${M} <span class="osk-muted">${view.y}</span>`;
  ideasBtn.disabled = !canRun('ideas') || !open; ideasBtn.title = !hasAI() ? 'Connect Claude in Settings first' : !hasSkill('ideas') ? packText : !open ? 'No open posting days left this month' : `One idea per open posting day (${open})`;
  mixHead.set(`The ${M} mix.`, '');
  const st = writeStages();
  writeHead.set('Hooks first, then the caption.', `${M}: ${st.hooks.length} need hooks, ${st.pick.length} need a hook picked, ${st.caption.length} need a caption, ${st.slides.length} carousels need slide text, ${st.done.length} written.`);
  batchHooks.textContent = `Write hooks for ${st.hooks.length}`; batchHooks.disabled = !hasAI() || !st.hooks.length || batchRunning;
  batchCaps.textContent = `Write captions for ${st.caption.length}`; batchCaps.disabled = !hasAI() || !st.caption.length || batchRunning;
  const r = S.posts.filter((p) => p.status === 'ready').length, pk = S.posts.filter((p) => (p.hooks || []).length && !p.hook).length;
  apHead.set('Nothing goes out without you.', r || pk ? `${pk} hook${pk === 1 ? '' : 's'} to pick, ${r} post${r === 1 ? '' : 's'} ready for approval.` : 'All clear. Nothing is waiting for you.');
  setHead.set('Your account, your month, your AI.', '');
}

function renderCal() {
  calGrid.replaceChildren();
  const first = new Date(view.y, view.m, 1), lead = (first.getDay() + 6) % 7, days = new Date(view.y, view.m + 1, 0).getDate();
  const slots = new Set(slotDays());
  const total = Math.ceil((lead + days) / 7) * 7;
  for (let i = 0; i < total; i++) {
    const d = new Date(view.y, view.m, i - lead + 1), di = iso(d), inMonth = d.getMonth() === view.m;
    const posts = S.posts.filter((p) => p.date === di);
    const cell = el('div', { class: `day${posts.length > 4 ? ' is-dense' : ''}${inMonth ? '' : ' is-out'}${d < today ? ' is-past' : ''}${di === todayIso ? ' is-today' : ''}${slots.has(di) ? ' is-slot' : ''}${posts.length ? ' has-post' : ''}`, 'data-date': di },
      el('div', { class: 'day__n' }, el('b', {}, d.getDate()), posts.length > 1 ? el('span', {}, posts.length) : ''),
      el('div', { class: 'day__posts' }, posts.map(postEl)));
    if (inMonth) dropTarget(cell, di);
    calGrid.append(cell);
  }
  fresh.clear();
}

function postEl(p) {
  const t = thumbUrl(p);
  const flag = p.status === 'ready' ? el('span', { class: 'post__flag post__flag--ready' }, 'Ready') : p.status === 'approved' ? el('span', { class: 'post__flag post__flag--approved' }, 'OK') : el('span', { class: 'post__flag' }, (pillarName(p.pillar)[0] || '').toUpperCase());
  const b = el('button', { class: `post${t ? '' : ' post--text'}${sel === p.id ? ' is-sel' : ''}${fresh.has(p.id) ? ' is-new' : ''}`, type: 'button', draggable: 'true', 'data-id': p.id, 'data-kind': p.kind, 'data-format': p.format, title: `${titleOf(p)} · ${FORMAT_LABEL[p.format]} · ${pillarName(p.pillar)} · ${p.channel}`, onclick: () => openDrawer(p.id) },
    flag, t ? '' : el('span', { class: 'post__fmt' }, FORMAT_LABEL[p.format] || 'Post'));
  if (t) b.style.backgroundImage = `url("${t}")`;
  b.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-post', p.id); e.dataTransfer.effectAllowed = 'move'; b.classList.add('is-dragging'); });
  b.addEventListener('dragend', () => b.classList.remove('is-dragging'));
  return b;
}

function dropTarget(node, date) {
  node.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-post')) { e.preventDefault(); node.classList.add('is-drop'); } });
  node.addEventListener('dragleave', () => node.classList.remove('is-drop'));
  node.addEventListener('drop', (e) => {
    const id = e.dataTransfer.getData('text/x-post'); node.classList.remove('is-drop');
    if (!id) return; e.preventDefault(); e.stopPropagation();
    const p = S.posts.find((x) => x.id === id); if (!p) return;
    p.date = date || null; save(); renderAll(); if (sel === id) openDrawer(id);
  });
}
dropTarget(document.getElementById('tray-unplanned'), '');

function renderTrays() {
  const un = S.posts.filter((p) => !p.date);
  document.getElementById('tray-unplanned').replaceChildren(...un.map((p) => { const m = postEl(p); m.className = `mini${thumbUrl(p) ? '' : ' mini--text'}`; return m; }));
  trayUnplanned.querySelector('[data-n]').textContent = un.length;
  document.getElementById('tray-dup').replaceChildren(...S.duplicates.slice(-40).map((d) => el('span', { class: 'mini', title: `${d.name} is the same file as ${d.ofName || 'an earlier upload'}`, style: { backgroundImage: `url("/thumbs/${d.id}.jpg")` } })));
  trayDup.querySelector('[data-n]').textContent = S.duplicates.length;
}

function renderCounters(instant = false) {
  const set = (c, v) => (instant ? (c.duration = 0, c.set(v), c.duration = 700) : c.set(v));
  const media = S.posts.filter(isMedia);
  set(C.items, media.length + S.duplicates.length + orb.count);
  set(C.looked, media.length + S.duplicates.length);
  set(C.planned, monthPosts().length);
  set(C.dups, S.duplicates.length);
  set(C.photos, media.filter((p) => p.kind === 'image').length);
  set(C.videos, media.filter((p) => p.kind === 'video').length);
  set(C.mb, media.reduce((a, p) => a + (p.size || 0), 0) / 1048576);
}

// pillar shades: moss in steps, no extra colours
const shade = (i) => `color-mix(in oklab, var(--a1-moss) ${[100, 72, 50, 32, 20, 12][i % 6]}%, var(--a1-paper-2))`;
function renderMix() {
  const mp = monthPosts(), n = mp.length;
  const counts = Object.fromEntries(config.pillars.map((p) => [p.id, mp.filter((x) => x.pillar === p.id).length]));
  const open = openDays();
  const big = (v, l) => el('div', { class: 'big' }, el('b', {}, v), el('span', {}, l));
  const nf = (f) => mp.filter((p) => p.format === f).length;
  mixBigs.replaceChildren(el('div', {}, big(n, `posts in ${MONTHS[view.m]}`)), el('div', {}, big(open.length, 'open posting days')), el('div', {}, big(`${nf('single')} / ${nf('carousel')} / ${nf('reel')} / ${nf('text')}`, 'single / carousel / reel / text')));
  const bar = el('div', { class: 'mix__bar', role: 'img', 'aria-label': 'Share of posts per pillar this month' }, config.pillars.map((p, i) => el('span', { style: { flexGrow: String(counts[p.id] || 0), flexBasis: 0, background: shade(i) } })));
  const rows = el('div', { class: 'mix__rows' }, config.pillars.map((p, i) => {
    const pct = n ? Math.round(counts[p.id] / n * 100) : 0;
    const want = Math.round(p.target / 100 * n), diff = counts[p.id] - want;
    return el('div', { class: 'mix__row' }, el('span', { class: 'mix__sw', style: { background: shade(i) } }),
      el('div', {}, el('div', {}, p.name), el('div', { class: 'mix__track' }, el('span', { class: 'mix__fill', style: { width: `${pct}%`, background: shade(i) } }), el('span', { class: 'mix__target', style: { left: `${p.target}%` }, title: `Target ${p.target}%` }))),
      el('span', { class: 'mix__num' }, `${counts[p.id]} · ${pct}% of ${p.target}%`, n ? el('span', { class: 'osk-muted' }, diff < 0 ? ` · ${-diff} short` : diff > 0 ? ` · ${diff} over` : ' · on target') : ''));
  }));
  mixNode.replaceChildren(n ? bar : emptyIll('sprout', `No posts in ${MONTHS[view.m]} yet. Drop content in Plan and the mix fills in here.`), rows);
  const none = mp.filter((p) => !p.pillar).length;
  mixFacts.replaceChildren(
    ...FORMATS.map((f) => el('span', { class: 'osk-pill' }, `${FORMAT_LABEL[f]}: ${nf(f)}`)),
    ...config.channels.map((c) => el('span', { class: 'osk-pill' }, `${c}: ${mp.filter((p) => p.channel === c).length}`)),
    el('span', { class: `osk-pill${open.length ? ' osk-pill--pen' : ''}`, title: open.slice(0, 12).join(', ') }, `${open.length} open posting days`),
    none ? el('span', { class: 'osk-pill' }, `${none} without pillar`) : '');
}

function renderAI() {
  aiState.classList.toggle('is-on', hasAI());
  aiState.querySelector('span').textContent = { api: 'Claude API', 'claude-code': 'Claude Code', none: 'AI not connected' }[ai.provider];
}
function renderBadge() { app.setCount('approve', waiting().length); }

function renderAll(instant) { renderHeads(); renderCal(); renderTrays(); renderCounters(instant); renderMix(); renderBadge(); const cur = location.hash.slice(1); if (cur === 'write') renderWrite(); if (cur === 'approve') renderApprove(); }

// ---------------- scheduling ----------------
function nextPillar(pool) {
  const n = pool.length + 1;
  let best = config.pillars[0]?.id || null, gap = -Infinity;
  for (const p of config.pillars) { const g = p.target / 100 * n - pool.filter((x) => x.pillar === p.id).length; if (g > gap) { gap = g; best = p.id; } }
  return best;
}
function monthDays() { const n = new Date(view.y, view.m + 1, 0).getDate(); return Array.from({ length: n }, (_, i) => iso(new Date(view.y, view.m, i + 1))); }
function nextSlot() {
  const slots = DEMO ? monthDays() : slotDays(); if (!slots.length) return null;
  const load = (d) => S.posts.filter((p) => p.date === d).length + pending.filter((p) => p.date === d).length;
  if (DEMO) return slots.reduce((a, b) => (load(b) < load(a) ? b : a));
  for (let cap = config.postsPerDay || 1; cap <= (config.postsPerDay || 1) + 2; cap++) { const d = slots.find((s) => load(s) < cap); if (d) return d; }
  return null;
}
function newPost(extra) {
  return { id: crypto.randomUUID(), kind: 'text', format: 'text', name: '', date: null, channel: config.channels[0] || 'Instagram', pillar: nextPillar(monthPosts()), status: 'planned', brief: '', hooks: [], hook: '', caption: '', slides: [], createdAt: new Date().toISOString(), ...extra };
}

// ---------------- intake: thumbnails + upload ----------------
const ACCEPT = /^(image|video)\//;
function thumbFromImage(file) { return createImageBitmap(file).then((bmp) => drawCover(bmp, bmp.width, bmp.height)).catch(() => null); }
function thumbFromVideo(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.playsInline = true;
    const url = URL.createObjectURL(file); let done = false;
    const end = (val) => { if (done) return; done = true; URL.revokeObjectURL(url); resolve(val); };
    setTimeout(() => end({ thumb: null, duration: null }), 6000);
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
    v.onseeked = () => end({ thumb: drawCover(v, v.videoWidth, v.videoHeight), duration: v.duration });
    v.onerror = () => end({ thumb: null, duration: null });
    v.src = url;
  });
}
function drawCover(src, w, h, S0 = 240) {
  const c = document.createElement('canvas'); c.width = S0; c.height = Math.round(S0 * 1.25);
  const g = c.getContext('2d'), r = Math.max(c.width / w, c.height / h);
  g.drawImage(src, (c.width - w * r) / 2, (c.height - h * r) / 2, w * r, h * r);
  return c.toDataURL('image/jpeg', 0.82);
}
function placeholder(name) {
  const c = document.createElement('canvas'); c.width = 240; c.height = 300; const g = c.getContext('2d');
  g.fillStyle = '#E2D9C9'; g.fillRect(0, 0, 240, 300); g.fillStyle = '#6B6254'; g.font = '500 28px sans-serif'; g.textAlign = 'center';
  g.fillText((name.split('.').pop() || '?').toUpperCase(), 120, 160); return c.toDataURL('image/jpeg', 0.8);
}

let running = false;
const inbox = [];
async function ingest(files) {
  files = [...files].filter((f) => ACCEPT.test(f.type) || /\.(heic|mov|mp4|m4v|jpe?g|png|webp)$/i.test(f.name));
  if (!files.length) return;
  if (location.hash !== '#plan') { location.hash = 'plan'; app.go('plan'); }
  drop.classList.add('has-items');
  const batchHashes = new Map();
  let i = 0, read = 0;
  const worker = async () => {
    while (i < files.length) {
      const f = files[i++], kind = f.type.startsWith('video') || /\.(mov|mp4|m4v|webm)$/i.test(f.name) ? 'video' : 'image';
      const id = crypto.randomUUID();
      let thumb = null, duration = null;
      if (kind === 'video') ({ thumb, duration } = await thumbFromVideo(f)); else thumb = await thumbFromImage(f);
      thumb = thumb || placeholder(f.name);
      orb.add({ id, thumb, kind }); C.items.add(1);
      status.replaceChildren(el('span', { class: 'dot' }), `Reading ${++read} of ${files.length}`, el('span', { class: 'osk-muted' }, ` · ${f.name}`));
      const up = await fetch(`/api/media?name=${encodeURIComponent(f.name)}&type=${encodeURIComponent(f.type)}`, { method: 'POST', body: f }).then((r) => r.json());
      await api(`/api/thumb/${id}`, { method: 'PUT', body: JSON.stringify({ dataUrl: thumb }) });
      const dupOf = up.duplicateOf || batchHashes.get(up.hash) || null;
      if (!dupOf) batchHashes.set(up.hash, id);
      inbox.push({ id, name: f.name, kind, mime: f.type, size: f.size, duration, hash: up.hash, file: up.file, thumb, dupOf });
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, files.length) }, worker));
  kick();
}

const stopAt = qs.has('stopAt') ? Number(qs.get('stopAt')) : null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let processed = 0, expected = 0, rq = 0;
const soon = () => { if (!rq) rq = setTimeout(() => { rq = 0; renderAll(); }, 140); };
async function kick() {
  if (running) return; running = true;
  const reduce = reducedMotion();
  if (!reduce) await wait(processed ? 0 : 1400);
  const flights = [];
  let launched = processed;
  while (inbox.length) {
    const it = inbox.shift();
    const total = Math.max(launched + inbox.length + 1, expected), many = total > 60;
    const hold = stopAt != null && expected && launched >= Math.floor(expected * stopAt);
    let target, slot = null;
    if (it.dupOf) target = document.getElementById('tray-dup');
    else {
      const date = nextSlot();
      slot = { date, pillar: nextPillar([...monthPosts(), ...pending.filter((x) => x.date && x.date.startsWith(monthKey()))]) };
      pending.push(slot);
      target = (date && calGrid.querySelector(`[data-date="${date}"]`)) || document.getElementById('tray-unplanned');
    }
    const n = ++launched;
    const fl = orb.process(it.id, target, {
      look: hold ? 1e9 : (many ? 260 : 300), fly: many ? 640 : 720,
      onLook: () => { C.looked.add(1); status.replaceChildren(el('span', { class: 'dot' }), `Looking at ${n} of ${total}`, el('span', { class: 'osk-muted' }, ` · ${it.name}`)); if (hold) window.__cosStage = 'half'; },
      onLand: () => {
        if (it.dupOf) {
          const of = S.posts.find((p) => p.id === it.dupOf);
          S.duplicates.push({ id: it.id, name: it.name, hash: it.hash, duplicateOf: it.dupOf, ofName: of?.name || null, size: it.size });
        } else {
          pending.splice(pending.indexOf(slot), 1);
          S.posts.push(newPost({ id: it.id, file: it.file, hash: it.hash, name: it.name, kind: it.kind, format: it.kind === 'video' ? 'reel' : 'single', mime: it.mime, size: it.size, duration: it.duration, date: slot.date, pillar: slot.pillar, source: 'upload' }));
          fresh.add(it.id);
        }
        processed++; if (many) soon(); else renderAll();
      },
    });
    flights.push(fl);
    if (hold) await fl;
    if (reduce || !many) await fl; else await wait(Math.max(40, 12000 / total));
  }
  await Promise.all(flights);
  clearTimeout(rq); rq = 0; renderAll();
  running = false;
  await save();
  status.replaceChildren(`Done. ${S.posts.length} posts in your calendar, ${S.duplicates.length} duplicates set aside.`);
  if (!orb.count) drop.classList.remove('has-items');
  window.__cosStage = 'done';
}

drop.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); drop.classList.add('is-over'); } });
drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
drop.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); drop.classList.remove('is-over'); expected += e.dataTransfer.files.length; ingest(e.dataTransfer.files); });
document.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', (e) => { if (e.dataTransfer.files.length && !drop.contains(e.target)) { e.preventDefault(); expected += e.dataTransfer.files.length; ingest(e.dataTransfer.files); } });
document.getElementById('picker').addEventListener('change', (e) => { expected += e.target.files.length; ingest(e.target.files); e.target.value = ''; });

// ---------------- month ideas (month-ideas skill) ----------------
async function monthIdeas() {
  const days = openDays(); if (!days.length || !canRun('ideas')) return;
  await busy(ideasBtn, 'Claude is thinking...', async () => {
    status.replaceChildren(el('span', { class: 'dot' }), `Asking Claude for ${days.length} ideas for ${MONTHS[view.m]}`);
    try {
      const r = await api('/api/ai/ideas', { method: 'POST', body: JSON.stringify({ month: monthKey(), count: days.length, days, existing: monthPosts().map(titleOf) }) });
      const list = (r.ideas || []).slice(0, days.length);
      list.forEach((x, i) => {
        const fmt = FORMATS.includes(x.format) ? x.format : 'text';
        S.posts.push(newPost({ date: days[i], format: fmt, name: x.subject, brief: x.question || x.subject, pillar: config.pillars.some((p) => p.id === x.pillar) ? x.pillar : nextPillar(monthPosts()), source: 'idea',
          idea: { finalImage: x.finalImage, sourceNeeded: x.sourceNeeded } }));
      });
      await save(); renderAll();
      status.textContent = `${list.length} ideas added to open days. They are proposals: open one to keep, change or move it.`;
    } catch (e) { status.textContent = e.message; }
  });
}

// ---------------- hook picker (the hook gate) ----------------
function hookPicker(p, onPick) {
  const box = el('div', { class: 'hooks', role: 'radiogroup', 'aria-label': 'Hooks' });
  for (const h of p.hooks || []) {
    const gap = hasGap(h.text);
    box.append(el('label', { class: `hook${p.hook === h.text ? ' is-on' : ''}${gap ? ' is-gap' : ''}` },
      el('input', { type: 'radio', name: `hook-${p.id}`, checked: p.hook === h.text, disabled: gap, onchange: () => onPick(h.text) }),
      el('span', {}, el('small', {}, h.pick ? el('b', { class: 'star', title: "Claude's pick" }, '★ ') : '', h.type || 'Hook', gap ? el('span', { class: 'a1-gat' }, 'Needs filling in') : ''), el('span', { class: 'hook__t' }, h.text))));
  }
  return box;
}
const pickHook = (p, text) => { p.hook = text; save(); renderAll(); if (sel === p.id) openDrawer(p.id); };

// ---------------- Write screen ----------------
function writeStages() {
  const mp = monthPosts().filter((p) => p.status !== 'approved');
  return {
    hooks: mp.filter((p) => !(p.hooks || []).length),
    pick: mp.filter((p) => (p.hooks || []).length && !p.hook),
    caption: mp.filter((p) => p.hook && !p.caption),
    slides: mp.filter((p) => p.hook && p.caption && p.format === 'carousel' && !slideList(p).length),
    done: mp.filter((p) => p.hook && p.caption && (p.format !== 'carousel' || slideList(p).length)),
  };
}
function rowThumb(p) { const t = thumbUrl(p); return el('span', { class: `row__th${t ? '' : ' row__th--text'}`, style: t ? { backgroundImage: `url("${t}")` } : {} }, t ? '' : (FORMAT_LABEL[p.format] || '')[0]); }
function rowMeta(p) { return el('span', { class: 'row__meta' }, `${fmtDate(p.date)} · ${FORMAT_LABEL[p.format]} · ${pillarName(p.pillar)} · ${p.channel}`); }
function renderWrite() {
  const st = writeStages();
  const sec = (title, note, list, row) => el('section', { class: 'sec' }, sectionHead(`${title} · ${list.length}`, note), list.length ? el('div', { class: 'rows' }, list.map(row)) : el('p', { class: 'empty' }, 'Nothing here.'));
  const open = (p, label = 'Open') => el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => openDrawer(p.id) }, label);
  const BUSY = { hooks: 'Writing hooks...', caption: 'Writing caption...', slides: 'Writing slide text...' };
  const one = (kind, p, label) => { const b = el('button', { class: 'osk-btn osk-btn--klein osk-btn--pen', type: 'button', disabled: !canRun(kind) || (kind !== 'hooks' && !p.hook), title: hasAI() && !hasSkill(kind) ? packText : '' }, label); b.onclick = () => busy(b, BUSY[kind], () => runOne(kind, p).catch((e) => { batchMsg.textContent = e.message; })); return b; };
  writeBody.replaceChildren(
    !hasAI() ? el('div', { class: 'empty' }, noAIText) : '',
    sec('1 · Needs hooks', 'Add a one-line brief per post, then let Claude write five hooks.', st.hooks, (p) => el('div', { class: 'row' }, rowThumb(p), el('div', { class: 'row__main' }, el('b', {}, titleOf(p)), rowMeta(p), p.brief ? '' : el('span', { class: 'row__warn' }, isMedia(p) ? 'No brief yet: Claude will only use the image.' : 'No brief yet: add one line first.')), el('div', { class: 'row__acts' }, one('hooks', p, 'Write hooks'), open(p)))),
    sec('2 · Pick a hook', 'Pick one per post. ★ is the one Claude would choose. The caption comes after.', st.pick, (p) => el('div', { class: 'row row--tall' }, rowThumb(p), el('div', { class: 'row__main' }, el('b', {}, p.name || p.brief || 'Post'), rowMeta(p), hookPicker(p, (t) => pickHook(p, t))), el('div', { class: 'row__acts' }, open(p)))),
    sec('3 · Needs a caption', 'The chosen hook stays the first line.', st.caption, (p) => el('div', { class: 'row' }, rowThumb(p), el('div', { class: 'row__main' }, el('b', { class: 'a1-accent row__hook' }, p.hook), rowMeta(p)), el('div', { class: 'row__acts' }, one('caption', p, 'Write caption'), open(p)))),
    sec('4 · Slide text for carousels', hasSkill('slides') ? 'Claude writes the text per slide. You design the slides in your own tool.' : `${packText} Until then, type the slides yourself in the post.`, st.slides, (p) => el('div', { class: 'row' }, rowThumb(p), el('div', { class: 'row__main' }, el('b', { class: 'a1-accent row__hook' }, p.hook), rowMeta(p)), el('div', { class: 'row__acts' }, one('slides', p, 'Write slide text'), open(p)))),
    sec('5 · Written', 'Check it, clean it up, then mark it ready for approval in the post.', st.done, (p) => el('div', { class: 'row' }, rowThumb(p), el('div', { class: 'row__main' }, el('b', { class: 'a1-accent row__hook' }, p.hook), rowMeta(p)), el('div', { class: 'row__acts' }, p.status === 'ready' ? el('span', { class: 'osk-pill osk-pill--pen' }, 'Ready') : '', open(p)))));
}
async function runOne(kind, p) {
  await save();
  const r = await api(`/api/ai/${kind}`, { method: 'POST', body: JSON.stringify({ postId: p.id }) });
  if (kind === 'hooks') p.hooks = r.hooks;
  else if (kind === 'slides') { p.slides = (r.slides || []).slice(0, 12).map((x) => ({ role: x.role || '', title: x.title || '', body: x.body || '' })); p.slideNote = r.note || ''; }
  else { p.caption = r.caption; p.note = r.note || ''; }
  await save(); renderAll();
}
let batchRunning = false;
async function runBatch(kind) {
  const list = kind === 'hooks' ? writeStages().hooks : writeStages().caption;
  if (!list.length || batchRunning) return;
  batchRunning = true; batchStop.hidden = false; delete batchStop.dataset.stop; renderHeads();
  let n = 0, failed = 0;
  for (const p of list) {
    if (batchStop.dataset.stop) break;
    batchMsg.textContent = `${kind === 'hooks' ? 'Writing hooks' : 'Writing captions'}: ${++n} of ${list.length} · ${titleOf(p)}`;
    try { await runOne(kind, p); } catch (e) { failed++; batchMsg.textContent = e.message; if (e.code === 'NO_AI' || e.code === 'NO_SKILL') break; }
  }
  batchRunning = false; batchStop.hidden = true;
  batchMsg.textContent = `${batchStop.dataset.stop ? 'Stopped' : 'Done'}: ${n - failed} of ${list.length}${failed ? `, ${failed} failed` : ''}.`;
  renderAll();
}

// ---------------- slide text (carousel posts): text only, no rendering ----------------
const slidesAsText = (p) => slideList(p).map((x, i) => `Slide ${i + 1}${x.role ? ` (${x.role})` : ''}\n${x.title}${x.body ? `\n${x.body}` : ''}`).join('\n\n');
async function copySlides(p, btn) {
  const txt = slidesAsText(p); if (!txt) return;
  try { await navigator.clipboard.writeText(txt); } catch { const t = el('textarea', {}, txt); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  const old = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = old; }, 1400);
}
async function exportBrief(p, out) {
  await save();
  const r = await api(`/api/brief/${p.id}`, { method: 'POST', body: '{}' });
  out.textContent = `Saved: ${r.files.join(' and ')}`;
}
function slideEditor(p, onChange) {
  const box = el('div', { class: 'stack-s' });
  const paint = () => {
    box.replaceChildren(...(p.slides || []).map((s, i) => el('div', { class: 'slide-ed' },
      el('div', { class: 'slide-ed__h' }, el('b', {}, `Slide ${i + 1}`), s.role ? el('span', { class: 'osk-muted' }, s.role) : '',
        el('span', { class: 'slide-ed__tools' },
          el('button', { type: 'button', class: 'mini-b', 'aria-label': 'Move up', disabled: !i, onclick: () => { p.slides.splice(i - 1, 0, p.slides.splice(i, 1)[0]); save(); paint(); onChange?.(); } }, '\u2191'),
          el('button', { type: 'button', class: 'mini-b', 'aria-label': 'Move down', disabled: i === p.slides.length - 1, onclick: () => { p.slides.splice(i + 1, 0, p.slides.splice(i, 1)[0]); save(); paint(); onChange?.(); } }, '\u2193'),
          el('button', { type: 'button', class: 'mini-b', 'aria-label': 'Remove slide', onclick: () => { p.slides.splice(i, 1); save(); paint(); onChange?.(); } }, '\u00D7'))),
      el('input', { value: s.title || '', placeholder: 'Headline', 'aria-label': `Slide ${i + 1} headline`, oninput: (e) => { s.title = e.target.value; }, onchange: () => { save(); onChange?.(); } }),
      el('textarea', { rows: 2, placeholder: 'Text (optional)', 'aria-label': `Slide ${i + 1} text`, oninput: (e) => { s.body = e.target.value; }, onchange: () => { save(); onChange?.(); } }, s.body || ''))),
    el('button', { class: 'osk-btn osk-btn--klein', type: 'button', disabled: (p.slides || []).length >= 12, onclick: () => { (p.slides ||= []).push({ role: '', title: '', body: '' }); save(); paint(); } }, 'Add a slide'));
  };
  paint();
  return box;
}

// ---------------- attach your own file to a post ----------------
const attachPicker = el('input', { type: 'file', accept: 'image/*,video/*,application/pdf', hidden: true });
document.body.append(attachPicker);
let attachFor = null;
attachPicker.addEventListener('change', async (e) => {
  const f = e.target.files[0]; const p = S.posts.find((x) => x.id === attachFor); e.target.value = '';
  if (!f || !p) return;
  const kind = f.type.startsWith('video') || /\.(mov|mp4|m4v|webm)$/i.test(f.name) ? 'video' : f.type.startsWith('image') ? 'image' : 'file';
  let thumb = null, duration = null;
  if (kind === 'video') ({ thumb, duration } = await thumbFromVideo(f)); else if (kind === 'image') thumb = await thumbFromImage(f);
  thumb = thumb || placeholder(f.name);
  const up = await fetch(`/api/media?name=${encodeURIComponent(f.name)}&type=${encodeURIComponent(f.type)}`, { method: 'POST', body: f }).then((r) => r.json());
  await api(`/api/thumb/${p.id}`, { method: 'PUT', body: JSON.stringify({ dataUrl: thumb }) });
  Object.assign(p, { file: up.file, hash: up.duplicateOf ? null : up.hash, name: p.name || f.name, kind, mime: f.type, size: f.size, duration, thumbAt: Date.now() });
  if (p.format === 'text') p.format = kind === 'video' ? 'reel' : kind === 'file' ? 'carousel' : 'single';
  await save(); renderAll(); if (sel === p.id) openDrawer(p.id);
});
const attach = (p) => { attachFor = p.id; attachPicker.click(); };

// ---------------- Approve screen ----------------
function stamp(card, then) {
  card.append(el('div', { class: 'a1-stempel', 'aria-hidden': 'true' }, el('span', { class: 'a1-stempel__ring' }), el('span', { class: 'a1-stempel__vink', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' }), el('span', { class: 'a1-stempel__woord' }, 'Approved')));
  setTimeout(then, reducedMotion() ? 0 : 1300);
}
function mediaOf(p, cls = 'ap-media') {
  const t = thumbUrl(p);
  return t ? el('div', { class: cls, style: { backgroundImage: `url("${t}")` } }) : '';
}
function slidesBlock(p) {
  const list = slideList(p); if (!list.length) return '';
  return el('ol', { class: 'slides-ro' }, list.map((x) => el('li', {}, el('b', {}, x.title), x.body ? el('span', {}, x.body) : '')));
}
function verdictPill(p) { return p.review ? el('span', { class: `osk-pill ${p.review.verdict === 'PASS' ? 'osk-pill--ok' : 'osk-pill--mis'}`, title: 'Result of the post check' }, p.review.verdict) : ''; }
function renderApprove() {
  const pick = S.posts.filter((p) => (p.hooks || []).length && !p.hook).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const ready = S.posts.filter((p) => p.status === 'ready').sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const done = monthPosts().filter((p) => p.status === 'approved');
  const allStar = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', disabled: !pick.some((p) => p.hooks.some((h) => h.pick && !hasGap(h.text))) }, `Take every ★ (${pick.length})`);
  allStar.onclick = () => { for (const p of pick) { const h = p.hooks.find((x) => x.pick && !hasGap(x.text)); if (h) p.hook = h.text; } save(); renderAll(); };
  const hookCard = (p) => {
    let choice = p.hooks.find((h) => h.pick && !hasGap(h.text))?.text || p.hooks.find((h) => !hasGap(h.text))?.text || '';
    const card = el('article', { class: 'a1-keurkaart' });
    const picker = hookPicker({ ...p, hook: choice }, (t) => { choice = t; picker.querySelectorAll('.hook').forEach((l) => l.classList.toggle('is-on', l.querySelector('input').checked)); });
    card.append(el('header', { class: 'ap-h' }, `${fmtDate(p.date)} · ${p.channel} · ${FORMAT_LABEL[p.format]} · ${pillarName(p.pillar)}`), el('h3', {}, p.name || p.brief || 'Post'), mediaOf(p), picker,
      el('div', { class: 'a1-keuracties' },
        el('button', { class: 'osk-btn osk-btn--klein osk-btn--vol', type: 'button', disabled: !choice, onclick: () => stamp(card, () => pickHook(p, choice)) }, 'Approve hook'),
        el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => openDrawer(p.id) }, 'Open post')));
    return card;
  };
  const readyCard = (p) => {
    const card = el('article', { class: 'a1-keurkaart' });
    const cap = el('textarea', { rows: Math.min(14, Math.max(5, (p.caption || '').split('\n').length + 1)), 'aria-label': 'Caption', oninput: (e) => { p.caption = e.target.value; }, onchange: () => save() }, p.caption || '');
    const fb = el('textarea', { rows: 2, placeholder: 'Note for yourself when you send it back (optional)', 'aria-label': 'Note' }, '');
    card.append(el('header', { class: 'ap-h' }, `${fmtDate(p.date)} · ${p.channel} · ${FORMAT_LABEL[p.format]} · ${pillarName(p.pillar)} `, verdictPill(p)),
      el('h3', { class: 'a1-accent ap-hook' }, p.hook || titleOf(p)), mediaOf(p),
      p.format === 'carousel' ? slidesBlock(p) : '',
      el('label', { class: 'field' }, 'Caption, you can edit it here', cap),
      p.review?.verdict === 'FIX' ? el('ul', { class: 'review' }, p.review.items.filter((x) => x.result === 'FIX').map((x) => el('li', {}, el('b', {}, x.check), x.quote ? ` "${x.quote}"` : '', x.proposal ? el('span', {}, ` · ${x.proposal}`) : ''))) : '',
      fb,
      el('div', { class: 'a1-keuracties' },
        el('button', { class: 'osk-btn osk-btn--klein osk-btn--vol', type: 'button', onclick: () => stamp(card, () => setStatus(p.id, 'approved')) }, 'Approve'),
        el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => { p.feedback = fb.value.trim(); setStatus(p.id, 'planned'); } }, 'Send back'),
        el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => openDrawer(p.id) }, 'Open post')));
    return card;
  };
  apBody.replaceChildren(
    el('section', { class: 'sec' }, sectionHead(`1 · Pick a hook · ${pick.length}`, 'Pick the first line per post. ★ is the one Claude would choose. Hooks with a blank like [X] need filling in first.', pick.length ? allStar : null),
      pick.length ? el('div', { class: 'ap-grid' }, pick.map(hookCard)) : emptyIll('box', 'No hooks to pick. Write hooks in Write and they show up here.')),
    el('section', { class: 'sec' }, sectionHead(`2 · Ready for approval · ${ready.length}`, 'The last check. Approve sets the status, nothing is posted.'),
      ready.length ? el('div', { class: 'ap-grid' }, ready.map(readyCard)) : emptyIll('flag', 'Nothing waiting. Open a post and press "Ready for approval".')),
    done.length ? el('section', { class: 'sec' }, sectionHead(`Approved in ${MONTHS[view.m]} · ${done.length}`, 'Approved posts stay in your calendar. Post them yourself.'),
      el('div', { class: 'rows' }, done.map((p) => el('div', { class: 'row' }, rowThumb(p), el('div', { class: 'row__main' }, el('b', {}, titleOf(p)), rowMeta(p)), el('div', { class: 'row__acts' }, el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => openDrawer(p.id) }, 'Open')))))) : '');
}
function setStatus(id, st) { const p = S.posts.find((x) => x.id === id); if (!p) return; p.status = st; save(); renderAll(); if (sel === id) openDrawer(id); }

// ---------------- post details (drawer) ----------------
function closeDrawer() { sel = null; drawer.classList.remove('is-open'); scrim.classList.remove('is-on'); renderCal(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sel && !document.querySelector('.wiz')) closeDrawer(); });

function openDrawer(id) {
  const p = S.posts.find((x) => x.id === id); if (!p) return;
  sel = id; renderCal();
  const upd = (patch) => { Object.assign(p, patch); save(); renderAll(); };
  const fileLabel = p.file ? (p.kind === 'file' ? `${p.name || 'File'} (${(p.mime || 'file').split('/').pop().toUpperCase()})` : '') : '';
  const preview = el('div', { class: 'stack-s' },
    p.file && isMedia(p) ? el('div', { class: 'preview' }, p.kind === 'video' ? el('video', { src: `/media/${p.file}`, controls: true, muted: true, preload: 'metadata', poster: thumbUrl(p) }) : el('img', { src: `/media/${p.file}`, alt: '' })) : '',
    p.file && p.kind === 'file' ? el('a', { class: 'file-chip', href: `/media/${p.file}`, target: '_blank', rel: 'noopener' }, fileLabel) : '',
    el('div', { class: 'row-inline' },
      el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => attach(p) }, p.file ? 'Replace file' : 'Attach image, video or carousel file'),
      p.file ? '' : el('span', { class: 'hint' }, 'Optional. Your own file: an image, a video, or a PDF of your carousel.')));

  const pick = (opts, val, on) => el('select', { onchange: (e) => on(e.target.value) }, opts.map(([v, l]) => el('option', { value: v, selected: v === val }, l)));
  const fields = el('div', { class: 'fields' },
    el('label', { class: 'field' }, 'Date', el('input', { type: 'date', value: p.date || '', onchange: (e) => upd({ date: e.target.value || null }) })),
    el('label', { class: 'field' }, 'Channel', pick(config.channels.map((c) => [c, c]), p.channel, (v) => upd({ channel: v }))),
    el('label', { class: 'field' }, 'Pillar', pick([['', 'No pillar'], ...config.pillars.map((x) => [x.id, x.name])], p.pillar || '', (v) => upd({ pillar: v || null }))),
    el('label', { class: 'field' }, 'Format', pick(FORMATS.map((f) => [f, FORMAT_LABEL[f]]), p.format, (v) => { upd({ format: v }); openDrawer(p.id); })),
    el('label', { class: 'field field--full' }, 'Brief: what is this post about, in one line', el('textarea', { rows: 2, placeholder: 'For example: how I plan a week of posts in one hour', oninput: (e) => { p.brief = e.target.value; }, onchange: () => { save(); renderHeads(); } }, p.brief || '')));
  if (p.idea) fields.append(el('p', { class: 'hint field--full' }, `Idea from Claude. Final image: ${p.idea.finalImage || 'not given'}. Source needed: ${p.idea.sourceNeeded || 'not given'}.`));
  if (p.feedback) fields.append(el('p', { class: 'hint field--full' }, `Your earlier note: ${p.feedback}`));

  const hooksBox = el('div'), hookErr = el('p', { class: 'err' });
  hooksBox.replaceChildren((p.hooks || []).length ? hookPicker(p, (t) => pickHook(p, t)) : el('div', { class: 'empty' }, hasAI() ? 'No hooks yet. Add a one-line brief, then press "Write hooks".' : `${noAIText} Until then, type your own hook below.`));
  const genHooks = el('button', { class: 'osk-btn osk-btn--pen osk-btn--klein', type: 'button', disabled: !hasAI() }, (p.hooks || []).length ? 'Write new hooks' : 'Write hooks');
  genHooks.onclick = () => busy(genHooks, 'Writing hooks...', async () => { hookErr.textContent = ''; try { await runOne('hooks', p); openDrawer(p.id); } catch (e) { hookErr.textContent = e.message; } });
  const own = el('input', { placeholder: 'Or type your own hook', 'aria-label': 'Your own hook' });
  const addOwn = el('form', { class: 'add-hook', onsubmit: (e) => { e.preventDefault(); const t = own.value.trim(); if (!t) return; p.hooks = [...(p.hooks || []), { type: 'Your own', text: t }]; pickHook(p, t); } }, own, el('button', { class: 'osk-btn osk-btn--klein', type: 'submit' }, 'Add'));

  const capErr = el('p', { class: 'err' }), capNote = el('p', { class: 'hint' }, p.note || '');
  const cap = el('textarea', { rows: 9, placeholder: !p.hook ? 'Pick a hook first. The caption is written below it.' : hasAI() ? 'Let Claude write the caption, or write it yourself.' : 'Write the caption yourself, or connect Claude in Settings.', oninput: (e) => { p.caption = e.target.value; }, onchange: () => save() }, p.caption || '');
  const genCap = el('button', { class: 'osk-btn osk-btn--pen osk-btn--klein', type: 'button', disabled: !hasAI() || !p.hook, title: p.hook ? '' : 'Pick a hook first' }, 'Write caption');
  genCap.onclick = () => busy(genCap, 'Writing caption...', async () => { capErr.textContent = ''; try { await runOne('caption', p); cap.value = p.caption; capNote.textContent = p.note || ''; } catch (e) { capErr.textContent = e.message; } });
  const cleanBtn = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', disabled: !canRun('cleanup') || !(p.caption || '').trim(), title: hasSkill('cleanup') ? 'Removes phrases that sound like AI. Keeps every claim.' : packText }, 'Clean up');
  cleanBtn.onclick = () => busy(cleanBtn, 'Cleaning up...', async () => {
    capErr.textContent = '';
    try { p.caption = cap.value; await save(); const r = await api('/api/ai/cleanup', { method: 'POST', body: JSON.stringify({ postId: p.id }) }); if (r.text) { p.caption = r.text; cap.value = r.text; } capNote.textContent = (r.changes || []).length ? `Cleaned up: ${r.changes.join(', ')}.${r.note ? ` ${r.note}` : ''}` : `Nothing to clean up.${r.note ? ` ${r.note}` : ''}`; await save(); }
    catch (e) { capErr.textContent = e.message; }
  });

  const revBox = el('div'), revErr = el('p', { class: 'err' });
  const renderReview = () => revBox.replaceChildren(p.review ? el('div', { class: 'stack-s' }, el('div', {}, verdictPill(p), el('span', { class: 'osk-muted' }, ` checked ${new Date(p.review.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`)),
    el('ul', { class: 'review' }, p.review.items.map((x) => el('li', { class: x.result === 'FIX' ? 'is-fix' : '' }, el('b', {}, `${x.result} · ${x.check}`), x.quote ? ` "${x.quote}"` : '', x.proposal ? el('span', {}, ` · ${x.proposal}`) : ''))),
    (p.review.notChecked || []).length ? el('p', { class: 'hint' }, `Not checked: ${p.review.notChecked.join('; ')}`) : '') : el('p', { class: 'hint' }, hasSkill('review') ? 'Checks hook, caption and slides against the rules before you approve. It never rewrites.' : packText));
  const revBtn = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', disabled: !canRun('review') || !(p.caption || '').trim(), title: hasSkill('review') ? '' : packText }, 'Check post');
  revBtn.onclick = () => busy(revBtn, 'Checking...', async () => { revErr.textContent = ''; try { p.caption = cap.value; await save(); const r = await api('/api/ai/review', { method: 'POST', body: JSON.stringify({ postId: p.id }) }); p.review = { verdict: r.verdict, items: r.items || [], notChecked: r.notChecked || [], at: new Date().toISOString() }; await save(); renderReview(); renderAll(); } catch (e) { revErr.textContent = e.message; } });
  renderReview();

  let slidesSection = '';
  if (p.format === 'carousel') {
    const sErr = el('p', { class: 'err' }), sNote = el('p', { class: 'hint' }, p.slideNote || ''), sOut = el('p', { class: 'hint ok' });
    const copyBtn = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', disabled: !slideList(p).length }, 'Copy slide text');
    const briefBtn = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', disabled: !slideList(p).length, title: 'Saves the slide text as Markdown and JSON in data/briefs/, for the tool you design in' }, 'Export brief');
    const sync = () => { copyBtn.disabled = briefBtn.disabled = !slideList(p).length; };
    copyBtn.onclick = () => copySlides(p, copyBtn);
    briefBtn.onclick = () => busy(briefBtn, 'Saving...', () => exportBrief(p, sOut).catch((e) => { sErr.textContent = e.message; }));
    const genSlides = el('button', { class: 'osk-btn osk-btn--pen osk-btn--klein', type: 'button', disabled: !canRun('slides') || !p.hook, title: !hasSkill('slides') ? packText : p.hook ? '' : 'Pick a hook first' }, slideList(p).length ? 'Write new slide text' : 'Write slide text');
    genSlides.onclick = () => busy(genSlides, 'Writing slide text...', async () => { sErr.textContent = ''; try { p.caption = cap.value; await runOne('slides', p); openDrawer(p.id); } catch (e) { sErr.textContent = e.message; } });
    slidesSection = el('div', { class: 'block' }, el('div', { class: 'block__h' }, el('h3', {}, '3 · Slide text'), genSlides),
      (p.slides || []).length ? '' : el('div', { class: 'empty' }, !hasAI() ? `${noAIText} You can type the slides yourself.` : !hasSkill('slides') ? [`${packText} You can type the slides yourself.`, ...teamLink()] : 'No slide text yet. Pick a hook, then press "Write slide text". Or add slides yourself.'),
      slideEditor(p, sync), sNote, sErr,
      el('div', { class: 'row-inline' }, copyBtn, briefBtn), sOut,
      el('p', { class: 'hint' }, 'Text only. Design the slides in your own tool, then attach the finished file above.'));
  }

  const pnl = panel({ title: titleOf(p), tools: el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: closeDrawer, 'aria-label': 'Close (Esc)' }, 'Close'), body: el('div', { class: 'drawer__in' },
    preview, fields,
    el('div', { class: 'block' }, el('div', { class: 'block__h' }, el('h3', {}, '1 · Hook'), genHooks), hooksBox, addOwn, hookErr),
    el('div', { class: 'block' }, el('div', { class: 'block__h' }, el('h3', {}, '2 · Caption'), el('span', { class: 'block__tools' }, cleanBtn, genCap)), el('label', { class: 'field' }, cap), capNote, capErr),
    p.format === 'carousel' ? slidesSection : '',
    el('div', { class: 'block' }, el('div', { class: 'block__h' }, el('h3', {}, p.format === 'carousel' ? '4 · Check' : '3 · Check'), revBtn), revBox, revErr),
    el('div', { class: 'drawer__acts' },
      p.status === 'approved' ? el('span', { class: 'osk-pill osk-pill--ok' }, 'Approved') : p.status !== 'ready' ? el('button', { class: 'osk-btn osk-btn--vol', type: 'button', onclick: () => { p.caption = cap.value; setStatus(p.id, 'ready'); } }, 'Ready for approval') : el('span', { class: 'osk-pill osk-pill--pen' }, 'Waiting for your approval'),
      p.status !== 'planned' ? el('button', { class: 'osk-btn', type: 'button', onclick: () => setStatus(p.id, 'planned') }, 'Back to planned') : '',
      p.date ? el('button', { class: 'osk-btn', type: 'button', onclick: () => upd({ date: null }) }, 'Move to unplanned') : '')) });
  drawer.replaceChildren(pnl); drawer.classList.add('is-open'); scrim.classList.add('is-on');
}

// ---------------- settings ----------------
const CHANNELS = ['Instagram', 'LinkedIn', 'TikTok', 'Facebook', 'Threads', 'YouTube', 'X', 'Pinterest'];
const slugId = (name, taken) => { const base = (name || 'pillar').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pillar'; let id = base, n = 2; while (taken.has(id)) id = `${base}-${n++}`; taken.add(id); return id; };
const cleanPillars = (list) => { const taken = new Set(); return list.filter((p) => p.name.trim()).map((p) => ({ id: p.id && !taken.has(p.id) ? (taken.add(p.id), p.id) : slugId(p.name, taken), name: p.name.trim(), target: Number(p.target) || 0 })); };

function brandFields(b) {
  return el('label', { class: 'field' }, 'Your name or account name (Claude uses it to write in your voice)', el('input', { value: b.name || '', placeholder: 'For example: your name or studio name', oninput: (e) => { b.name = e.target.value; } }));
}
function pillarFields(list) {
  const box = el('div', { class: 'set__pillars' });
  const sum = el('p', { class: 'hint' });
  const total = () => { const t = list.reduce((a, p) => a + (Number(p.target) || 0), 0); sum.textContent = t === 100 ? 'Targets add up to 100%.' : `Targets add up to ${t}%. Aim for 100%.`; };
  const paint = () => {
    box.replaceChildren(...list.map((p, i) => el('div', { class: 'set__pillar' },
      el('input', { value: p.name, 'aria-label': 'Pillar name', placeholder: 'Pillar name', oninput: (e) => { p.name = e.target.value; } }),
      el('span', { class: 'pct' }, el('input', { type: 'number', min: 0, max: 100, value: p.target, 'aria-label': 'Target percent', oninput: (e) => { p.target = Number(e.target.value) || 0; total(); } }), '%'),
      el('button', { type: 'button', class: 'mini-b', 'aria-label': 'Remove pillar', disabled: list.length <= 1, onclick: () => { list.splice(i, 1); paint(); } }, '×'))),
      el('button', { type: 'button', class: 'osk-btn osk-btn--klein', disabled: list.length >= 8, onclick: () => { list.push({ id: '', name: '', target: 0 }); paint(); } }, 'Add a pillar'));
    total();
  };
  paint();
  return el('div', { class: 'stack-s' }, box, sum);
}
function channelFields(list) {
  const box = el('div', { class: 'chips' });
  const extra = el('input', { placeholder: 'Other channel', 'aria-label': 'Other channel' });
  const paint = () => box.replaceChildren(...[...new Set([...CHANNELS, ...list])].map((c) => el('label', { class: `chip${list.includes(c) ? ' is-on' : ''}` }, el('input', { type: 'checkbox', checked: list.includes(c), onchange: (e) => { if (e.target.checked) list.push(c); else list.splice(list.indexOf(c), 1); paint(); } }), c)));
  paint();
  const add = () => { const v = extra.value.trim(); if (v && !list.includes(v)) list.push(v); extra.value = ''; paint(); };
  return el('div', { class: 'stack-s' }, box, el('div', { class: 'add-hook' }, extra, el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: add }, 'Add')));
}
function dayFields(days) {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return el('div', { class: 'chips' }, [1, 2, 3, 4, 5, 6, 0].map((d) => el('label', { class: `chip${days.includes(d) ? ' is-on' : ''}` }, el('input', { type: 'checkbox', checked: days.includes(d), onchange: (e) => { if (e.target.checked) days.push(d); else days.splice(days.indexOf(d), 1); e.target.parentNode.classList.toggle('is-on', e.target.checked); } }), names[d])));
}
function aiFields(draft) {
  const key = el('input', { type: 'password', placeholder: ai.apiKeySet ? (ai.apiKeyFromEnv ? 'Set via ANTHROPIC_API_KEY' : 'A key is saved. Type to replace.') : 'sk-ant-...', autocomplete: 'off', oninput: (e) => { draft.apiKey = e.target.value; } });
  const prov = el('select', { onchange: (e) => { draft.provider = e.target.value; } }, [['auto', 'Automatic (API key first, then Claude Code)'], ['claude-code', 'Claude Code on this computer'], ['api', 'Claude API (your own key)']].map(([v, l]) => el('option', { value: v, selected: (draft.provider || ai.preference) === v }, l)));
  const res = el('p', { class: 'hint' });
  const btn = el('button', { class: 'osk-btn osk-btn--klein osk-btn--pen', type: 'button' }, 'Check connection');
  const sk = Object.values(ai.skills || {});
  res.textContent = `Now: ${{ api: 'Claude API', 'claude-code': 'Claude Code', none: 'not connected' }[ai.provider]}. Claude Code on this computer: ${ai.claudeCode ? 'found' : 'not found'}. Skills: ${sk.filter(Boolean).length} of ${sk.length} found. Context files: ${ai.context ? `${ai.context.filled} of ${ai.context.total} filled in (Playbook)` : (ai.brandFilled ? 'brand files filled in' : 'not filled in yet')}.`;
  btn.onclick = () => busy(btn, 'Checking...', async () => {
    try {
      ai = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ provider: draft.provider || ai.preference, ...(draft.apiKey ? { apiKey: draft.apiKey } : {}) }) });
      renderAI(); res.className = 'hint'; res.textContent = 'Asking Claude for one word...';
      const r = await api('/api/ai/check', { method: 'POST', body: '{}' });
      res.className = r.ok ? 'hint ok' : 'err';
      res.textContent = r.ok ? `Connected: ${{ api: 'Claude API', 'claude-code': 'Claude Code' }[r.provider]} answered in ${(r.ms / 1000).toFixed(1)} s.` : `Not connected. ${r.error}`;
    } catch (e) { res.className = 'err'; res.textContent = e.message; }
    renderAll();
  });
  return el('div', { class: 'stack-s' },
    el('label', { class: 'field' }, 'Use', prov),
    el('label', { class: 'field' }, 'Anthropic API key (optional, stored only in data/settings.local.json on this computer)', key),
    el('div', { class: 'row-inline' }, btn), el('div', { role: 'status' }, res));
}

function renderSettings(savedMsg = '') {
  const d = { brand: brand(), pillars: config.pillars.map((p) => ({ ...p })), channels: [...config.channels], postDays: [...config.postDays], postsPerDay: config.postsPerDay || 1 };
  const aiDraft = {};
  const perDay = el('input', { type: 'number', min: 1, max: 5, value: d.postsPerDay, oninput: (e) => { d.postsPerDay = Number(e.target.value) || 1; } });
  const msg = el('p', { class: 'hint ok', role: 'status' }, savedMsg);
  const group = (title, note, ...kids) => el('section', { class: 'set__g' }, el('div', {}, el('h3', {}, title), note ? el('p', { class: 'hint' }, note) : ''), el('div', { class: 'stack-s' }, ...kids));
  setNode.replaceChildren(el('form', { class: 'set', onsubmit: async (e) => {
    e.preventDefault();
    const pillars = cleanPillars(d.pillars);
    config = await api('/api/config', { method: 'PUT', body: JSON.stringify({ brand: d.brand, pillars: pillars.length ? pillars : config.pillars, channels: d.channels.length ? d.channels : ['Instagram'], postDays: d.postDays.length ? d.postDays : config.postDays, postsPerDay: d.postsPerDay }) });
    ai = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ provider: aiDraft.provider || ai.preference, ...(aiDraft.apiKey ? { apiKey: aiDraft.apiKey } : {}) }) });
    renderAI(); renderAll(); renderSettings('Saved.');
  } },
    group('Appearance', `Light is the default. Dark is easier at night. Shortcut: ${THEME_SHORTCUT}.`, themeChoice()),
    group('Account', 'The name Claude writes for.', brandFields(d.brand)),
    group('Pillars and targets', 'What your posts are about, and the share you want for each.', pillarFields(d.pillars)),
    group('Channels', 'Where you post. Content OS does not post for you.', channelFields(d.channels)),
    group('Posting days', 'New items land on these days, emptiest day first.', dayFields(d.postDays), el('label', { class: 'field field--narrow' }, 'Posts per posting day', perDay)),
    group('AI', 'Claude writes ideas, hooks, captions and slide text only when you press a button.', aiFields(aiDraft)),
    group('Setup', 'Walk through the first-start setup again. Your posts stay.', el('div', { class: 'row-inline' }, el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => wizard() }, 'Run setup again'))),
    el('div', { class: 'set__save' }, el('button', { class: 'osk-btn osk-btn--vol', type: 'submit' }, 'Save settings'), msg)));
}

// ---------------- setup wizard (first start) ----------------
function wizard() {
  if (document.querySelector('.wiz')) return;
  const d = { brand: brand(), pillars: config.pillars.map((p) => ({ ...p })), channels: [...config.channels], postDays: [...config.postDays], postsPerDay: config.postsPerDay || 1 };
  const aiDraft = {};
  let step = 0;
  const STEPS = ['Welcome', 'Account', 'Pillars', 'Channels', 'Claude'];
  const body = el('div', { class: 'wiz__body' }), dots = el('ol', { class: 'wiz__dots' }), back = el('button', { class: 'osk-btn', type: 'button' }, 'Back'), next = el('button', { class: 'osk-btn osk-btn--vol', type: 'button' });
  const wrap = el('div', { class: 'wiz', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Set up Content OS' },
    el('div', { class: 'wiz__card' }, el('div', { class: 'wiz__top' }, el('b', {}, 'Content OS'), dots), body, el('div', { class: 'wiz__foot' }, back, el('span', { class: 'wiz__step' }), next)));
  const paint = () => {
    dots.replaceChildren(...STEPS.map((s, i) => el('li', { class: i === step ? 'is-on' : i < step ? 'is-done' : '' }, s)));
    back.hidden = step === 0;
    wrap.querySelector('.wiz__step').textContent = `Step ${step + 1} of ${STEPS.length}`;
    next.textContent = step === STEPS.length - 1 ? 'Open my month' : step === 0 ? 'Start' : 'Next';
    const h = (a, b) => el('h2', {}, a, ' ', el('em', {}, b));
    if (step === 0) body.replaceChildren(h('Plan a month of content.', 'In one view.'), el('p', {}, 'Five short steps: your name, what you post about, where you post, and the connection to Claude. You can change all of it later in Settings.'), el('ul', { class: 'wiz__list' }, el('li', {}, 'Your files stay on this computer.'), el('li', {}, 'Claude only writes when you press a button.'), el('li', {}, 'Nothing is ever posted for you.')));
    if (step === 1) body.replaceChildren(h('Your account.', 'Who Claude writes for.'), brandFields(d.brand), el('p', {}, 'Your voice, audience, pillars and hook rules live in the Playbook. Fill them in any time, yourself or with Claude. Claude reads them on every request.'));
    if (step === 2) body.replaceChildren(h('What you post about.', 'Three to five pillars.'), el('p', {}, 'Each pillar gets a target share of the month. New items get the pillar that is furthest below its target. The start values are neutral: rename them to your own.'), pillarFields(d.pillars));
    if (step === 3) body.replaceChildren(h('Where and when.', 'Your posting rhythm.'), el('div', { class: 'field' }, 'Channels', channelFields(d.channels)), el('div', { class: 'field' }, 'Posting days', dayFields(d.postDays)));
    if (step === 4) body.replaceChildren(h('Connect Claude.', 'For ideas, hooks, captions and slide text.'), el('p', {}, 'Use Claude Code on this computer (with your Claude plan), or your own Anthropic API key. Press "Check connection" to test it. You can skip this: Content OS then shows empty states, never made-up text.'), aiFields(aiDraft));
  };
  back.onclick = () => { step--; paint(); };
  next.onclick = async () => {
    if (step < STEPS.length - 1) { step++; paint(); return; }
    const pillars = cleanPillars(d.pillars);
    config = await api('/api/config', { method: 'PUT', body: JSON.stringify({ brand: d.brand, pillars: pillars.length ? pillars : config.pillars, channels: d.channels.length ? d.channels : ['Instagram'], postDays: d.postDays.length ? d.postDays : [1, 2, 3, 4, 5], postsPerDay: d.postsPerDay, onboarded: true }) });
    if (aiDraft.provider || aiDraft.apiKey) ai = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ provider: aiDraft.provider || ai.preference, ...(aiDraft.apiKey ? { apiKey: aiDraft.apiKey } : {}) }) });
    wrap.remove(); renderAI(); renderAll(); location.hash = 'plan';
  };
  document.body.append(wrap); paint(); next.focus();
}

// ---------------- Playbook ----------------
// Small Markdown reader for context files, skills and guides: headings, lists, tables, code, bold, italic.
// Everything is escaped first, so a file can never inject HTML.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/\[(FILL IN[^\]]*)\]/g, '<mark class="pb-gap">[$1]</mark>');
function md(src) {
  const lines = String(src || '').replace(/^---\n[\s\S]*?\n---\n?/, '').split('\n');
  const out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(esc(lines[i++])); i++; out.push(`<pre><code>${buf.join('\n')}</code></pre>`); continue; }
    let h; if ((h = /^(#{1,4})\s+(.*)$/.exec(l))) { const n = Math.min(4, h[1].length + 1); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (/^\s*\|/.test(l)) { const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]); const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim())); const body = rows.filter((r) => !/^\s*\|[\s:|-]+\|?\s*$/.test(r)); out.push(`<div class="pb-table"><table><thead><tr>${cells(body[0]).map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body.slice(1).map((r) => `<tr>${cells(r).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) { const ordered = /^\s*\d+\./.test(l); const items = []; while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(`<li>${inline(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>`); out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`); continue; }
    if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(inline(lines[i++].replace(/^>\s?/, ''))); out.push(`<blockquote>${buf.join(' ')}</blockquote>`); continue; }
    if (!l.trim()) { i++; continue; }
    const buf = []; while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*\||\s*([-*]|\d+\.)\s|>)/.test(lines[i])) buf.push(inline(lines[i++])); out.push(`<p>${buf.join(' ')}</p>`);
  }
  return out.join('');
}
const mdNode = (t) => el('div', { class: 'pb-md', html: md(t) });

let PB = null, pbTab = 'context', pbOpen = null;
const STATUS_LABEL = { current: 'Current', outdated: 'Outdated', missing: 'Missing' };
const pbTitle = (id) => PB?.cards.find((c) => c.id === id)?.title || id;
const fmtDay = (d) => (d ? new Date(d.length === 10 ? d + 'T00:00' : d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
try { const t = localStorage.getItem('cos-playbook-tab'); if (['context', 'skills', 'docs'].includes(t)) pbTab = t; } catch {}

async function renderPlaybook() {
  try { PB = await api('/api/playbook'); } catch (e) { pbBody.replaceChildren(el('p', { class: 'err' }, e.message)); return; }
  const n = (st) => PB.cards.filter((c) => c.status === st).length;
  pbHead.set({ context: 'What Claude knows.', skills: 'What Claude can do.', docs: 'How you work.' }[pbTab], `${n('current')} of ${PB.cards.length} context files current, ${n('outdated')} outdated, ${n('missing')} missing. ${PB.skills.filter((k) => k.installed).length} skills installed.`);
  const co = DEMO?.company;
  pbHead.acts.replaceChildren(...(DEMO ? [
    co ? el('span', { class: 'demo-co' }, co.logo ? el('img', { class: 'demo-co__logo', src: co.logo, alt: co.name }) : '', co.logoDark ? el('img', { class: 'demo-co__logo demo-co__logo--dark', src: co.logoDark, alt: co.name }) : '', el('span', {}, co.logo ? '' : el('b', {}, co.name), 'demo company')) : '',
    el('span', { class: 'demo-tag', title: co?.note || 'Demo context. Stored in demo-data/, never in your real files.' }, 'Demo mode · sample posts, not real data')] : []));
  paintPbSub();
  pbBody.setAttribute('aria-label', `Playbook, ${PB_SECTIONS.find((x) => x[0] === pbTab)[1]}`);
  if (pbOpen) return pbEditor(pbOpen);
  if (pbTab === 'context') pbBody.replaceChildren(
    el('p', { class: 'hint' }, `Claude reads these files on every request, each skill only the ones it needs. A file older than ${PB.staleAfterDays} days shows as outdated. They are plain text in ${PB.cards[0]?.file.replace(/[^/]+$/, '') || 'context/'}: edit them here or in any text editor.`),
    el('div', { class: 'pb-cards' }, PB.cards.map(pbCard)));
  if (pbTab === 'skills') pbBody.replaceChildren(
    el('p', { class: 'hint' }, 'Skills are the instructions Claude follows for each task. They come from the skill folders, so this list always matches what runs. Edit a skill in its SKILL.md: the next request uses it.'),
    el('div', { class: 'rows' }, PB.skills.map(pbSkill)));
  if (pbTab === 'docs') pbBody.replaceChildren(
    sectionHead('Your docs', 'How you work, and examples. For you, not read by Claude.'),
    el('div', { class: 'pb-cards' }, PB.docs.map(pbCard)),
    sectionHead('Guides', 'How Content OS works. Read only.'),
    el('div', { class: 'rows' }, PB.guides.map((g) => el('div', { class: 'row pb-row' }, el('div', { class: 'row__main' }, el('b', {}, g.title), el('span', { class: 'row__meta' }, g.summary)),
      el('div', { class: 'row__acts' }, el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => { pbOpen = { kind: 'guide', id: g.id, title: g.title }; renderPlaybook(); } }, 'Read'))))));
}

function pbCard(c) {
  const open = (mode) => { pbOpen = { kind: 'file', id: c.id, title: c.title, mode }; renderPlaybook(); };
  return el('article', { class: `pb-card is-${c.status}` },
    el('div', { class: 'pb-card__top' }, el('h3', {}, c.title), el('span', { class: `pb-status pb-status--${c.status}` }, STATUS_LABEL[c.status])),
    el('p', {}, c.summary),
    el('p', { class: 'pb-card__meta' }, c.status === 'missing' ? (c.exists ? 'Not filled in yet.' : 'File not found.') : `Updated ${fmtDay(c.updated)}`, ' · ', el('code', {}, c.file)),
    c.kind === 'context' ? el('p', { class: 'pb-card__meta' }, c.readBy.length ? `Read by ${c.readBy.join(', ')}` : 'No skill reads this yet.') : '',
    el('div', { class: 'row-inline' },
      c.status === 'missing'
        ? el('button', { class: 'osk-btn osk-btn--klein osk-btn--pen', type: 'button', disabled: !hasAI(), title: hasAI() ? 'Claude asks a few questions and drafts the file. You check it before it is saved.' : 'Connect Claude in Settings first', onclick: () => open('agent') }, 'Fill with agent')
        : el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => open('read') }, 'Open'),
      el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => open('edit') }, c.status === 'missing' ? 'Fill in yourself' : 'Edit'),
      c.example ? el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => { pbOpen = { kind: 'example', id: c.id, title: c.title }; renderPlaybook(); } }, 'Example') : ''));
}

function pbSkill(k) {
  const reads = k.reads.map(pbTitle).join(', ');
  return el('div', { class: `row pb-row${k.installed ? '' : ' is-off'}` },
    el('div', { class: 'row__main' },
      el('b', {}, k.name, ' ', el('span', { class: `pb-label${k.label === 'basic' ? '' : ' pb-label--pack'}` }, k.label)),
      k.installed ? el('span', {}, k.summary) : el('span', {}, `Part of ${k.label}.`),
      el('span', { class: 'row__meta' }, [k.usedIn && `Used in ${k.usedIn}`, reads ? `Reads ${reads}` : 'Reads no context files', k.installed ? (k.lastUsed ? `Last used ${fmtDay(k.lastUsed)}` : 'Not used yet') : ''].filter(Boolean).join(' · '))),
    k.installed ? el('div', { class: 'row__acts' }, el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => { pbOpen = { kind: 'skill', id: k.id, title: k.name }; renderPlaybook(); } }, 'Read')) : '');
}

// one open item: a context file or doc (read, edit, fill with agent), an example, a skill or a guide
async function pbEditor(o) {
  const back = el('button', { class: 'osk-btn osk-btn--klein', type: 'button', onclick: () => { pbOpen = null; renderPlaybook(); } }, 'Back');
  const wrap = (sub, ...kids) => pbBody.replaceChildren(el('div', { class: 'pb-open' }, el('div', { class: 'pb-open__h' }, back, el('div', {}, el('h2', {}, o.title), sub ? el('p', { class: 'hint' }, sub) : '')), ...kids));
  if (o.kind !== 'file') {
    const url = { example: `/api/playbook/example/${o.id}`, skill: `/api/playbook/skill/${o.id}`, guide: `/api/playbook/guide/${o.id}` }[o.kind];
    try { const r = await api(url); wrap(o.kind === 'example' ? 'Example from the demo company. Use it as a model, not as your content.' : o.kind === 'skill' ? `${r.label === 'basic' ? 'Basic skill' : `From ${r.label}`} · ${r.file}` : 'Guide', panel({ body: mdNode(r.text) })); }
    catch (e) { wrap('', el('p', { class: 'err' }, e.message)); }
    return;
  }
  const card = [...PB.cards, ...PB.docs].find((c) => c.id === o.id);
  let r; try { r = await api(`/api/playbook/file/${o.id}`); } catch (e) { return wrap('', el('p', { class: 'err' }, e.message)); }
  const starter = r.text || ['---', '_status: skeleton', '---', '', `# ${card.title}`, '', ...card.sections.flatMap((x) => [`## ${x}`, '', `[FILL IN: ${x.toLowerCase()}]`, ''])].join('\n');
  const sub = `${STATUS_LABEL[card.status]}${card.updated ? ` · updated ${fmtDay(card.updated)}` : ''} · ${r.file}`;
  if (o.mode === 'read') return wrap(sub, el('div', { class: 'row-inline' }, el('button', { class: 'osk-btn osk-btn--vol', type: 'button', onclick: () => { o.mode = 'edit'; renderPlaybook(); } }, 'Edit')), panel({ body: mdNode(r.text) }));
  const ta = el('textarea', { class: 'pb-ta', spellcheck: 'true', 'aria-label': `${card.title}, Markdown` }); ta.value = o.draft ?? starter;
  const msg = el('p', { class: 'hint', role: 'status' }), err = el('p', { class: 'err', role: 'alert' });
  const save = el('button', { class: 'osk-btn osk-btn--vol', type: 'button' }, 'Save to file');
  save.onclick = () => busy(save, 'Saving...', async () => {
    err.textContent = '';
    try { const w = await api(`/api/playbook/file/${o.id}`, { method: 'PUT', body: JSON.stringify({ text: ta.value }) }); delete o.draft; msg.textContent = w.status === 'missing' ? 'Saved. Still marked missing: a [FILL IN ...] is left.' : 'Saved. The next request uses it.'; ai = await api('/api/settings'); PB = await api('/api/playbook'); }
    catch (e) { err.textContent = e.message; }
  });
  const editor = el('div', { class: 'stack-s' }, ta, el('div', { class: 'row-inline' }, save, el('button', { class: 'osk-btn', type: 'button', onclick: () => { o.mode = 'read'; delete o.draft; renderPlaybook(); } }, 'Cancel')), msg, err,
    el('p', { class: 'hint' }, 'Markdown. Replace every [FILL IN ...] with your own words; the card counts as filled in once none is left.'));
  if (o.mode !== 'agent') return wrap(sub, editor);
  // Fill with agent: a few questions, Claude drafts, you check the draft in the editor before anything is saved
  const answers = card.questions.map((q) => ({ q, a: '' }));
  const go = el('button', { class: 'osk-btn osk-btn--vol', type: 'button', disabled: !hasAI() }, 'Draft the file');
  const aErr = el('p', { class: 'err', role: 'alert' });
  go.onclick = () => busy(go, 'Claude is drafting...', async () => {
    aErr.textContent = '';
    try { const d = await api('/api/ai/context', { method: 'POST', body: JSON.stringify({ id: o.id, answers }) }); o.draft = d.markdown || ''; o.mode = 'edit'; o.note = d.note; await renderPlaybook(); if (o.note) pbBody.querySelector('.pb-open__h .hint')?.after(el('p', { class: 'hint' }, `Note from Claude: ${o.note}`)); }
    catch (e) { aErr.textContent = e.code === 'NO_AI' ? noAIText : e.message; }
  });
  wrap('Answer what you can. Claude drafts the file from your answers only and marks what is missing. You check the draft before it is saved.',
    panel({ body: el('div', { class: 'stack-s' }, ...answers.map((x, i) => el('label', { class: 'field' }, `${i + 1}. ${x.q}`, el('textarea', { rows: 3, oninput: (e) => { x.a = e.target.value; } }))),
      el('div', { class: 'row-inline' }, go, el('button', { class: 'osk-btn', type: 'button', onclick: () => { o.mode = 'edit'; renderPlaybook(); } }, 'Fill in yourself')), aErr) }));
}

// ---------------- start ----------------
app.shell.addEventListener('screen', (e) => {
  if (e.detail === 'playbook') renderPlaybook();
  if (e.detail === 'settings') renderSettings();
  if (e.detail === 'write') renderWrite();
  if (e.detail === 'approve') renderApprove();
});
renderAI(); renderAll(true);
app.go(location.hash.slice(1) || 'plan');
if (S.posts.length) status.textContent = `${S.posts.length} posts loaded. Drop more content to add to the plan.`;
if (!config.onboarded && !DEMO && !qs.has('nowizard')) wizard();

// demo mode, local only: ?demo or ?demo=450 creates hundreds of sample items for screen recordings.
// Variants of the images in CONTENT_OS_DEMO_DIR (crop, zoom, tone), or neutral placeholders without a folder.
// Every image is labelled "sample"; about 3% is an exact copy, so duplicates show up.
// Everything goes to the server's demo data folder, never to data/.
async function demoFiles(n) {
  const imgs = (await Promise.all((DEMO.files || []).map((nm) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = `/demo/${encodeURIComponent(nm)}`; })))).filter(Boolean);
  const c = document.createElement('canvas'); c.width = 360; c.height = 450; const g = c.getContext('2d');
  const tones = ['#D9CFBE', '#C9BBA4', '#E4DACB', '#B9C4B4', '#C7B6A4', '#A9B8A9'];
  const out = [];
  for (let i = 0; i < n; i++) {
    const name = `sample-${String(i + 1).padStart(3, '0')}.jpg`;
    if (i > 8 && i % 33 === 0) { out.push(new File([out[(i * 7) % out.length]], name, { type: 'image/jpeg' })); continue; }
    g.filter = 'none'; g.fillStyle = '#E2D9C9'; g.fillRect(0, 0, 360, 450);
    if (imgs.length) {
      const im = imgs[i % imgs.length], z = 1 + ((i * 37) % 70) / 100;
      const r = Math.max(360 / im.naturalWidth, 450 / im.naturalHeight) * z, w = im.naturalWidth * r, h = im.naturalHeight * r;
      g.filter = `hue-rotate(${((i * 23) % 40) - 20}deg) brightness(${0.82 + ((i * 13) % 34) / 100}) saturate(${0.8 + ((i * 7) % 40) / 100})`;
      g.drawImage(im, -((i * 53) % 100) / 100 * (w - 360), -((i * 29) % 100) / 100 * (h - 450), w, h);
      g.filter = 'none';
    } else {
      const gr = g.createLinearGradient(0, 0, 360, 450); gr.addColorStop(0, tones[i % tones.length]); gr.addColorStop(1, tones[(i * 5 + 2) % tones.length]);
      g.fillStyle = gr; g.fillRect(0, 0, 360, 450);
      g.fillStyle = 'rgba(34,29,23,.45)'; g.font = '500 44px sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1).padStart(3, '0'), 180, 240);
    }
    g.fillStyle = 'rgba(34,29,23,.72)'; g.fillRect(12, 12, 92, 30); g.fillStyle = '#FBF8F3'; g.font = '600 16px sans-serif'; g.textAlign = 'left'; g.fillText('SAMPLE', 24, 33);
    out.push(new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.72))], name, { type: 'image/jpeg' }));
  }
  return out;
}
if (qs.has('demo')) {
  if (!DEMO) status.textContent = 'Demo mode is off. Start it with npm run demo (port 4791, separate demo data).';
  else {
    const n = Math.min(800, Math.max(20, Number(qs.get('demo')) || 400));
    // ?demo=N tops the demo data up to N items, so opening the page again does not keep adding more
    const add = n - S.posts.length;
    if (add > 0) {
      status.replaceChildren(el('span', { class: 'dot' }), `Preparing ${add} sample items`);
      const files = await demoFiles(add);
      expected += files.length; ingest(files);
    }
  }
}
window.__cosReady = true;
