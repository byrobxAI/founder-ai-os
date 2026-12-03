// Projects of Founder AI OS: Overview, Table (type, next step, progress, inline status), Board (drag between
// statuses) and the project page (status, Mark delivered, tasks). Data: projects/projects.json through /api/projects.
import { $, $$, esc, api, toast, head, empty, sec, stat, dialog, icon, route, setQuery, today, plusDays, niceDate, store } from './lib.js';

const ST_PILL = { planned: 'none', kickoff: 'idea', in_progress: 'write', waiting: 'review', review: 'sched', ready: 'done', delivered: 'done', on_hold: 'none', stopped: 'risk' };
const CLOSED = ['delivered', 'stopped'];
const DEADLINE = { overdue: 'Overdue', week: 'Due this week', none: 'No deadline' };
const PROGRESS = { zero: 'Not started (0%)', under: 'Under way', full: 'All tasks done' };
const KEYS = ['status', 'type', 'client', 'deadline', 'progress', 'done', 'q', 'sort', 'dir'];
const FIXED_VIEWS = [
  { id: 'active', name: 'Active', q: '' },
  { id: 'waiting', name: 'Waiting for client', q: 'status=waiting' },
  { id: 'week', name: 'Due this week', q: 'deadline=week' },
  { id: 'late', name: 'Overdue', q: 'deadline=overdue' },
  { id: 'ready', name: 'Ready for delivery', q: 'status=ready' },
  { id: 'delivered', name: 'Delivered', q: 'status=delivered&done=1' },
];
const VIEWS_KEY = 'faios-project-views';

const norm = (params) => { const p = new URLSearchParams(); for (const k of KEYS) { const v = params.get(k); if (v) p.set(k, v); } return p.toString(); };
const list = (P, k) => (P.get(k) || '').split(',').filter(Boolean);
const nameOf = (D, id) => (D.statuses.find((s) => s[0] === id) || [id, id])[1];
const pill = (D, id) => `<span class="wr-pill wr-st-${ST_PILL[id] || 'none'}">${esc(nameOf(D, id))}</span>`;
const meter = (p) => (p == null ? '<span class="wr-muted fa-small">No tasks</span>' : `<span class="wr-meter"><b><i style="width:${p}%"></i></b><span>${p}%</span></span>`);
const valuesOf = (D, k) => [...new Set(D.projects.map((p) => (p[k] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const demoNote = (D) => (D.demo ? `<span class="wr-tag">${icon('flag')}Demo: changes stay until the app stops, nothing is saved</span>` : '');

function applyFilter(rows, P) {
  const td = today(), wk = plusDays(6), t = (P.get('q') || '').toLowerCase();
  const st = list(P, 'status'), ty = list(P, 'type').map((x) => x.toLowerCase()), cl = list(P, 'client').map((x) => x.toLowerCase());
  return rows.filter((p) => {
    // a chosen Delivered or Stopped status shows those also without "show delivered"
    if (!P.get('done') && CLOSED.includes(p.status) && !st.includes(p.status)) return false;
    if (st.length && !st.includes(p.status)) return false;
    if (ty.length && !ty.includes((p.type || '').toLowerCase())) return false;
    if (cl.length && !cl.includes((p.client || '').toLowerCase())) return false;
    const d = P.get('deadline');
    if (d === 'overdue' && !(p.deadline && p.deadline < td && !CLOSED.includes(p.status))) return false;
    if (d === 'week' && !(p.deadline && p.deadline >= td && p.deadline <= wk)) return false;
    if (d === 'none' && p.deadline) return false;
    const g = P.get('progress');
    if (g === 'zero' && p.progress !== 0) return false;
    if (g === 'under' && !(p.progress > 0 && p.progress < 100)) return false;
    if (g === 'full' && p.progress !== 100) return false;
    if (t && ![p.name, p.client, p.type, p.nextStep, p.notes].some((v) => (v || '').toLowerCase().includes(t))) return false;
    return true;
  });
}

async function setStatus(D, id, status, done) {
  const r = await api(`/api/projects/${encodeURIComponent(id)}`, { body: { status } });
  const prev = r.before.status;
  toast(status === 'delivered' ? 'Marked as delivered' : `Status: ${nameOf(D, status)}`, r.project.name, { label: 'Undo', run: async () => { await api(`/api/projects/${encodeURIComponent(id)}`, { body: { status: prev } }); toast('Undone'); await done(); } });
  await done();
}
function newProject(D, done) {
  dialog('New project', `
    <label for="np-n">Name</label><input id="np-n" name="name" required>
    <label for="np-c">Client</label><input id="np-c" name="client" list="np-cs"><datalist id="np-cs">${valuesOf(D, 'client').map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <label for="np-t">Type</label><input id="np-t" name="type" list="np-ts" placeholder="Client project"><datalist id="np-ts">${valuesOf(D, 'type').map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <label for="np-s">Status</label><select id="np-s" name="status">${D.statuses.filter(([id]) => !CLOSED.includes(id)).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
    <label for="np-x">Next step</label><select id="np-x" name="nextStep"><option value="">None</option>${D.nextSteps.map((x) => `<option>${esc(x)}</option>`).join('')}</select>
    <label for="np-d">Deadline</label><input id="np-d" name="deadline" type="date">`, 'Add project', async (f) => {
    const r = await api('/api/projects', { body: { ...Object.fromEntries(new FormData(f)), start: today() } });
    toast('Project added', r.project.name + (D.demo ? '. Demo: kept until the app stops.' : ''));
    await done(r.project);
  });
}
const nextSelect = (D, p, attrs) => `<select class="fa-cell-in" ${attrs}><option value="">None</option>${[...new Set([...(p.nextStep ? [p.nextStep] : []), ...D.nextSteps])].map((x) => `<option${x === p.nextStep ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`;

export function projectViews(VIEWS) {
  VIEWS['projects/overview'] = async (main) => {
    const D = await api('/api/projects');
    const act = D.projects.filter((p) => !CLOSED.includes(p.status)), td = today(), wk = plusDays(6);
    const late = act.filter((p) => p.deadline && p.deadline < td), week = act.filter((p) => p.deadline && p.deadline >= td && p.deadline <= wk);
    const ready = act.filter((p) => p.status === 'ready');
    const row = (p) => `<a class="fa-row" href="#/projects/project?id=${encodeURIComponent(p.id)}">${pill(D, p.status)}<span><b>${esc(p.name)}</b><small>${esc([p.client, p.nextStep].filter(Boolean).join(' · '))}</small></span><span class="wr-num">${esc(niceDate(p.deadline))}</span></a>`;
    main.innerHTML = head('operations', 'projects', 'Projects', 'Your projects in projects/projects.json. Progress comes from the tasks of each project.', demoNote(D)) +
      `<div class="wr-stats fa-stats">${stat('Active', act.length, 'projects')}${stat('Overdue', late.length, 'flag')}${stat('Due this week', week.length, 'calendar')}${stat('Ready for delivery', ready.length, 'check')}</div>` +
      sec('Overdue and due this week', late.length + week.length, `<a class="wr-more" href="#/projects/table?deadline=week">Open in Table</a>`) +
      ([...late, ...week].length ? `<div class="wr-card fa-rows">${[...late, ...week].map(row).join('')}</div>` : empty('tea', 'Nothing due this week.')) +
      sec('Ready for delivery', ready.length) + (ready.length ? `<div class="wr-card fa-rows">${ready.map(row).join('')}</div>` : empty('box', 'Nothing waits for delivery.'));
  };

  VIEWS['projects/table'] = async (main) => {
    let D = await api('/api/projects');
    let panel = false, timer = null;
    const P = () => route().params;
    const views = () => [...FIXED_VIEWS.map((v) => ({ ...v, fixed: true })), ...store.get(VIEWS_KEY, [])];
    const reload = async () => { D = await api('/api/projects'); refresh(); };
    const setParam = (k, v) => { const p = P(); v ? p.set(k, v) : p.delete(k); setQuery(new URLSearchParams(norm(p))); };
    const COLS = [['name', 'Project'], ['client', 'Client'], ['status', 'Status'], ['type', 'Type'], ['nextStep', 'Next step'], ['progress', 'Progress'], ['deadline', 'Deadline'], ['notes', 'Notes']];

    function tabs() {
      const cur = norm(P()), vs = views(), known = vs.some((v) => norm(new URLSearchParams(v.q)) === cur);
      return `<div class="wr-views fa-views">${vs.map((v) => `<a class="wr-view${norm(new URLSearchParams(v.q)) === cur ? ' wr-active' : ''}" href="#/projects/table${v.q ? `?${norm(new URLSearchParams(v.q))}` : ''}" data-view="${esc(v.q)}">${esc(v.name)}${v.fixed ? '' : `<span class="fa-x" role="button" aria-label="Remove view ${esc(v.name)}" data-del-view="${esc(v.id)}">${icon('x', 'wr-ic-sm')}</span>`}</a>`).join('')}${known ? '' : `<button class="wr-view wr-view-add" type="button" data-save-view>${icon('plus', 'wr-ic-sm')}Save view</button>`}</div>`;
    }
    const nFilters = () => ['status', 'type', 'client', 'deadline', 'progress'].filter((k) => P().get(k)).length;
    function toolbar() {
      const p = P();
      return `<div class="fa-tools"><label class="fa-search">${icon('search', 'wr-ic-sm')}<input id="pt-q" type="search" placeholder="Search projects" value="${esc(p.get('q') || '')}" aria-label="Search projects"></label>
        <button class="wr-tbtn" type="button" data-panel aria-expanded="${panel}">${icon('filter', 'wr-ic-sm')}Filter${nFilters() ? ` <span class="wr-n">${nFilters()}</span>` : ''}</button>
        <label class="fa-check"><input type="checkbox" data-p="done" value="1"${p.get('done') ? ' checked' : ''}> Show delivered</label>
        <button class="wr-btn wr-btn-primary" type="button" data-new>${icon('plus', 'wr-ic-sm')}New project</button></div>`;
    }
    function filterPanel() {
      if (!panel) return '';
      const p = P();
      const dd = (k, n, opts, label = (x) => x) => { const s = list(p, k); return `<details class="fa-dd fa-dd-f"${s.length ? ' open' : ''}><summary>${n}${s.length ? ` <span class="wr-n">${s.length}</span>` : ''}</summary><div class="fa-dd-body">${opts.length ? opts.map((v) => `<label class="fa-check"><input type="checkbox" data-f="${k}" value="${esc(v)}"${s.includes(v) ? ' checked' : ''}> ${esc(label(v))}</label>`).join('') : '<span class="wr-muted fa-small">No values yet</span>'}</div></details>`; };
      return `<div class="wr-card fa-panel">${dd('status', 'Status', D.statuses.map((s) => s[0]), (v) => nameOf(D, v))}${dd('type', 'Type', valuesOf(D, 'type'))}${dd('client', 'Client', valuesOf(D, 'client'))}
        <div class="fa-fld"><span>Deadline</span><select data-p="deadline" aria-label="Deadline"><option value="">Any</option>${Object.entries(DEADLINE).map(([k, n]) => `<option value="${k}"${p.get('deadline') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="fa-fld"><span>Progress</span><select data-p="progress" aria-label="Progress"><option value="">Any</option>${Object.entries(PROGRESS).map(([k, n]) => `<option value="${k}"${p.get('progress') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>`;
    }
    function table() {
      const p = P(), td = today(), s = p.get('sort'), dir = p.get('dir') === 'desc' ? -1 : 1;
      let rows = applyFilter(D.projects, p);
      if (s) rows = [...rows].sort((a, b) => { const v = (x) => (s === 'status' ? D.statuses.findIndex((st) => st[0] === x.status) : x[s]); const x = v(a), y = v(b); if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * dir; });
      const th = ([id, n]) => `<th aria-sort="${s === id ? (dir < 0 ? 'descending' : 'ascending') : 'none'}"><button type="button" class="fa-sort" data-sort="${id}">${n}${s === id ? icon(dir < 0 ? 'chevron' : 'updown', 'wr-ic-sm') : ''}</button></th>`;
      const tr = (x) => `<tr><td><div class="wr-name"><a href="#/projects/project?id=${encodeURIComponent(x.id)}">${esc(x.name)}</a></div></td><td>${esc(x.client || '')}</td>
        <td><select class="fa-cell-in" data-status="${esc(x.id)}" aria-label="Status of ${esc(x.name)}">${D.statuses.map(([id, n]) => `<option value="${id}"${id === x.status ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></td>
        <td>${esc(x.type || '')}</td><td>${nextSelect(D, x, `data-next="${esc(x.id)}" aria-label="Next step of ${esc(x.name)}"`)}</td><td>${meter(x.progress)}</td>
        <td><input type="date" class="fa-cell-in${x.deadline && x.deadline < td && !CLOSED.includes(x.status) ? ' fa-late' : ''}" data-deadline="${esc(x.id)}" value="${esc(x.deadline || '')}" aria-label="Deadline of ${esc(x.name)}"></td>
        <td class="fa-notes" title="${esc(x.notes || '')}">${esc(x.notes || '')}</td>
        <td class="fa-r">${x.status === 'delivered' ? '' : `<button class="wr-tbtn" type="button" data-deliver="${esc(x.id)}">${icon('check', 'wr-ic-sm')}Mark delivered</button>`}</td></tr>`;
      return rows.length ? `<div class="wr-tbl-wrap fa-scroll"><table class="wr-tbl"><thead><tr>${COLS.map(th).join('')}<th></th></tr></thead><tbody>${rows.map(tr).join('')}</tbody></table><div class="wr-tbl-foot">${rows.length} of ${D.projects.length} projects</div></div>`
        : empty('box', D.projects.length ? 'No projects match these filters.' : 'No projects yet. Add one, or ask Claude Code (skill project-update).');
    }
    function refresh() { $('#ptabs', main).innerHTML = tabs(); $('#pt', main).innerHTML = table(); const fb = $('[data-panel]', main); if (fb) fb.innerHTML = `${icon('filter', 'wr-ic-sm')}Filter${nFilters() ? ` <span class="wr-n">${nFilters()}</span>` : ''}`; }
    function draw() {
      main.innerHTML = head('operations', 'list', 'Projects', 'Status, type, next step and progress per project. Change the status in the row, or drag on the Board.', demoNote(D)) +
        `<div id="ptabs">${tabs()}</div>${toolbar()}<div id="ppanel">${filterPanel()}</div><div id="pt">${table()}</div>`;
    }
    draw();
    main.onclick = async (e) => {
      const t = e.target;
      const del = t.closest('[data-del-view]');
      if (del) { e.preventDefault(); store.set(VIEWS_KEY, store.get(VIEWS_KEY, []).filter((v) => v.id !== del.dataset.delView)); refresh(); return; }
      const v = t.closest('[data-view]');
      if (v) { e.preventDefault(); setQuery(new URLSearchParams(norm(new URLSearchParams(v.dataset.view)))); draw(); return; }
      if (t.closest('[data-save-view]')) {
        const name = prompt('Name of this view'); if (!name || !name.trim()) return;
        store.set(VIEWS_KEY, [...store.get(VIEWS_KEY, []), { id: `v${Date.now().toString(36)}`, name: name.trim().slice(0, 40), q: norm(P()) }]);
        toast('View saved', 'Saved in this browser.'); refresh(); return;
      }
      if (t.closest('[data-panel]')) { panel = !panel; $('#ppanel', main).innerHTML = filterPanel(); return; }
      if (t.closest('[data-new]')) return newProject(D, reload);
      const so = t.closest('[data-sort]');
      if (so) { const p = P(), id = so.dataset.sort; if (p.get('sort') !== id) { p.set('sort', id); p.delete('dir'); } else if (p.get('dir') !== 'desc') p.set('dir', 'desc'); else { p.delete('sort'); p.delete('dir'); } setQuery(new URLSearchParams(norm(p))); refresh(); return; }
      const dl = t.closest('[data-deliver]');
      if (dl) { try { await setStatus(D, dl.dataset.deliver, 'delivered', reload); } catch (err) { toast('Not changed', err.message); } }
    };
    main.onchange = async (e) => {
      const t = e.target;
      try {
        if (t.dataset.f) { const p = P(), s = new Set(list(p, t.dataset.f)); t.checked ? s.add(t.value) : s.delete(t.value); s.size ? p.set(t.dataset.f, [...s].join(',')) : p.delete(t.dataset.f); setQuery(new URLSearchParams(norm(p))); refresh(); return; }
        if (t.dataset.p) { setParam(t.dataset.p, t.type === 'checkbox' ? (t.checked ? '1' : '') : t.value); refresh(); return; }
        if (t.dataset.status) return await setStatus(D, t.dataset.status, t.value, reload);
        if (t.dataset.next) { await api(`/api/projects/${encodeURIComponent(t.dataset.next)}`, { body: { nextStep: t.value } }); toast('Next step saved', t.value || 'None'); return; }
        if (t.dataset.deadline) { await api(`/api/projects/${encodeURIComponent(t.dataset.deadline)}`, { body: { deadline: t.value } }); await reload(); }
      } catch (err) { toast('Not saved', err.message); await reload(); }
    };
    main.oninput = (e) => {
      if (e.target.id !== 'pt-q') return;
      clearTimeout(timer);
      timer = setTimeout(() => { setParam('q', e.target.value.trim()); $('#ptabs', main).innerHTML = tabs(); $('#pt', main).innerHTML = table(); }, 250);
    };
  };

  // P1: drag between statuses, with Undo. Delivered and Stopped stay folded until "Show delivered".
  VIEWS['projects/board'] = async (main) => {
    let D = await api('/api/projects');
    let showDone = false;
    const td = today();
    const card = (p) => `<article class="wr-card wr-hov wr-bc" draggable="true" data-id="${esc(p.id)}"><h4><a href="#/projects/project?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h4>
      <div class="wr-row">${p.client ? `<span class="wr-tag">${icon('user')}${esc(p.client)}</span>` : ''}${p.deadline ? `<span class="wr-tag${p.deadline < td && !CLOSED.includes(p.status) ? ' fa-late-tag' : ''}">${icon('calendar')}${esc(niceDate(p.deadline))}</span>` : ''}</div>
      ${p.nextStep ? `<p class="fa-small wr-muted fa-card-next">${esc(p.nextStep)}</p>` : ''}${p.progress != null ? `<div class="wr-prog"><i style="width:${p.progress}%"></i></div>` : ''}</article>`;
    function draw() {
      main.innerHTML = head('operations', 'board', 'Board', 'Drag a project to another status. Every move can be undone.', demoNote(D)) +
        `<div class="fa-tools"><label class="fa-check"><input type="checkbox" id="pb-done"${showDone ? ' checked' : ''}> Show delivered and stopped</label><button class="wr-btn wr-btn-primary" type="button" data-new>${icon('plus', 'wr-ic-sm')}New project</button></div>
        <div class="wr-board fa-board">${D.statuses.map(([id, n]) => { const ps = D.projects.filter((p) => p.status === id); const fold = CLOSED.includes(id) && !showDone; return `<section class="wr-col wr-st-${ST_PILL[id]}"><div class="wr-col-head">${pill(D, id)}<span class="wr-n">${ps.length}</span></div><div class="wr-col-body" data-drop="${id}">${fold ? (ps.length ? `<p class="wr-muted fa-small fa-fold">${ps.length} hidden. Drop here to set ${esc(n)}.</p>` : `<p class="wr-muted fa-small fa-fold">Drop here to set ${esc(n)}.</p>`) : ps.map(card).join('')}</div></section>`; }).join('')}</div>`;
    }
    async function move(id, status) {
      const p = D.projects.find((x) => x.id === id); if (!p || p.status === status) return;
      const prev = p.status; p.status = status; draw();
      try { await setStatus(D, id, status, async () => { D = await api('/api/projects'); draw(); }); } catch (err) { p.status = prev; draw(); toast('Not moved', err.message); }
    }
    draw();
    main.onclick = (e) => { if (e.target.closest('[data-new]')) newProject(D, async () => { D = await api('/api/projects'); draw(); }); };
    main.onchange = (e) => { if (e.target.id === 'pb-done') { showDone = e.target.checked; draw(); } };
    main.ondragstart = (e) => { const c = e.target.closest('[data-id]'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('fa-drag'); } };
    main.ondragend = (e) => e.target.closest?.('[data-id]')?.classList.remove('fa-drag');
    main.ondragover = (e) => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); $$('.fa-over', main).forEach((x) => x !== z && x.classList.remove('fa-over')); z.classList.add('fa-over'); } };
    main.ondragleave = (e) => { const z = e.target.closest('[data-drop]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('fa-over'); };
    main.ondrop = (e) => { const z = e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('fa-over'); move(e.dataTransfer.getData('text/plain'), z.dataset.drop); };
  };

  VIEWS['projects/project'] = async (main) => {
    const id = route().params.get('id');
    let r = await api(`/api/projects/${encodeURIComponent(id)}`);
    const reload = async () => { r = await api(`/api/projects/${encodeURIComponent(id)}`); draw(); };
    function draw() {
      const p = r.project;
      main.innerHTML = `<p class="fa-crumbs"><a href="#/projects/table">Projects</a> / ${esc(p.name)}</p>` +
        head('operations', 'projects', p.name, [p.client, p.type].filter(Boolean).join(' · '), `<span>${pill(r, p.status)}</span>${p.deadline ? `<span>${icon('calendar', 'wr-ic-sm')}Deadline ${esc(niceDate(p.deadline))}</span>` : ''}${demoNote(r)}`) +
        `<div class="fa-acts"><label class="fa-group">Status <select id="pp-status" aria-label="Status">${r.statuses.map(([v, n]) => `<option value="${v}"${v === p.status ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          ${p.status === 'delivered' ? `<span class="wr-pill wr-st-done">Delivered${p.delivered ? ` ${esc(niceDate(p.delivered))}` : ''}</span>` : `<button class="wr-btn wr-btn-primary" type="button" data-deliver>${icon('check', 'wr-ic-sm')}Mark delivered</button>`}</div>
        <div class="fa-lead">
          <form class="wr-card fa-pad fa-form fa-grid" id="pf">
            <label class="fa-fld"><span>Name</span><input name="name" value="${esc(p.name)}" required></label>
            <label class="fa-fld"><span>Client</span><input name="client" value="${esc(p.client || '')}"></label>
            <label class="fa-fld"><span>Type</span><input name="type" value="${esc(p.type || '')}"></label>
            <label class="fa-fld"><span>Next step</span>${nextSelect(r, p, 'name="nextStep"')}</label>
            <label class="fa-fld"><span>Start</span><input type="date" name="start" value="${esc(p.start || '')}"></label>
            <label class="fa-fld"><span>Deadline</span><input type="date" name="deadline" value="${esc(p.deadline || '')}"></label>
            <label class="fa-fld fa-wide"><span>Notes</span><textarea name="notes" rows="5">${esc(p.notes || '')}</textarea></label>
            <div class="fa-wide"><button class="wr-btn wr-btn-primary" type="submit">Save</button></div>
          </form>
          <section class="wr-card fa-pad">${sec('Tasks', (p.tasks || []).length, `<span class="wr-more">${meter(p.progress)}</span>`)}
            <ul class="fa-tasks">${(p.tasks || []).map((t) => `<li class="${t.done ? 'wr-done-row' : ''}"><button class="wr-check${t.done ? ' wr-on' : ''}" type="button" data-toggle-task="${esc(t.id)}" aria-pressed="${t.done}" aria-label="${t.done ? 'Mark as open' : 'Mark as done'}: ${esc(t.title)}">${icon('check')}</button><span>${esc(t.title)}</span>${t.due ? `<small>${esc(niceDate(t.due))}</small>` : '<small></small>'}<button class="wr-iconbtn" type="button" data-remove-task="${esc(t.id)}" aria-label="Remove task ${esc(t.title)}">${icon('x', 'wr-ic-sm')}</button></li>`).join('') || '<li class="wr-muted">No tasks yet. Progress shows once there are tasks.</li>'}</ul>
            <form id="pa" class="fa-inline fa-note-form"><input name="add" placeholder="Add a task" aria-label="Add a task" required><input type="date" name="due" aria-label="Due date"><button class="wr-btn wr-btn-ghost" type="submit">Add</button></form></section>
        </div>`;
    }
    draw();
    main.onclick = async (e) => {
      try {
        if (e.target.closest('[data-deliver]')) return await setStatus(r, id, 'delivered', reload);
        const tg = e.target.closest('[data-toggle-task]'); if (tg) { await api(`/api/projects/${encodeURIComponent(id)}/task`, { body: { toggle: tg.dataset.toggleTask } }); return await reload(); }
        const rm = e.target.closest('[data-remove-task]'); if (rm) { await api(`/api/projects/${encodeURIComponent(id)}/task`, { body: { remove: rm.dataset.removeTask } }); return await reload(); }
      } catch (err) { toast('Not changed', err.message); }
    };
    main.onchange = async (e) => { if (e.target.id === 'pp-status') { try { await setStatus(r, id, e.target.value, reload); } catch (err) { toast('Not changed', err.message); } } };
    main.onsubmit = async (e) => {
      e.preventDefault();
      try {
        if (e.target.id === 'pf') { await api(`/api/projects/${encodeURIComponent(id)}`, { body: Object.fromEntries(new FormData(e.target)) }); toast('Saved', r.demo ? 'Demo: kept until the app stops.' : 'projects/projects.json'); }
        if (e.target.id === 'pa') await api(`/api/projects/${encodeURIComponent(id)}/task`, { body: Object.fromEntries(new FormData(e.target)) });
        await reload();
      } catch (err) { toast('Not saved', err.message); }
    };
  };
}
