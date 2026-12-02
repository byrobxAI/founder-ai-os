// Shared helpers of the Founder AI OS shell: requests, escaping, toasts, page heads, dialogs, money and dates.
import { icon, illustration } from '/ui-kit/werkruimte/icons.js';
export { icon, illustration };

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function api(url, opts) {
  const r = await fetch(url, opts && opts.body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, ...opts, body: JSON.stringify(opts.body) } : opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}
// a toast with an optional action button (Undo)
export function toast(title, text = '', action = null) {
  const t = document.createElement('div');
  t.className = 'wr-toast fa-toast';
  t.setAttribute('role', 'status');
  t.innerHTML = `${illustration('plane')}<div><b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}</div>${action ? `<button class="wr-btn wr-btn-ghost fa-toast-act" type="button">${esc(action.label)}</button>` : ''}`;
  document.body.append(t);
  const timer = setTimeout(() => t.remove(), action ? 7000 : 4200);
  if (action) t.querySelector('button').onclick = async () => { clearTimeout(timer); t.remove(); await action.run(); };
}

export function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'home/today';
  const [path, q] = h.split('?');
  const [part, section] = path.split('/');
  return { part, section: section || '', params: new URLSearchParams(q || '') };
}
export const go = (h) => { location.hash = `#/${h}`; };
// change the query of the current page without a reload of the view
export function setQuery(params) {
  const r = route();
  const q = params.toString();
  history.replaceState(null, '', `#/${r.part}/${r.section}${q ? `?${q}` : ''}`);
}

export function head(os, ic, title, sub, extra = '') {
  return `<div class="wr-p-icon" style="background:var(--wr-os-${os}-soft);color:var(--wr-os-${os})">${icon(ic)}</div>
    <h1 class="wr-p-title">${esc(title)}</h1>${sub ? `<p class="wr-p-sub">${esc(sub)}</p>` : ''}
    <div class="wr-p-props"><span>${icon('calendar', 'wr-ic-sm')}${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>${extra}</div>`;
}
export const empty = (ill, text) => `<div class="wr-empty fa-empty">${illustration(ill)}<p>${esc(text)}</p></div>`;
export const sec = (title, n, more = '') => `<div class="wr-sec-head"><h2>${esc(title)}</h2>${n !== undefined && n !== '' ? `<span class="wr-n">${esc(n)}</span>` : ''}${more}</div>`;
export const stat = (label, n, ic) => `<div class="wr-card fa-stat"><span class="fa-stat-ic">${icon(ic)}</span><b>${esc(n)}</b><span>${esc(label)}</span></div>`;

// a modal dialog with a form. fields: html. onSubmit(form) returns true to close, or throws to show the error.
export function dialog(title, body, submitLabel, onSubmit) {
  const d = document.createElement('dialog');
  d.className = 'wr-card fa-dialog';
  d.innerHTML = `<form method="dialog" class="fa-form"><h2>${esc(title)}</h2>${body}<p class="fa-err" role="alert"></p>
    <div class="fa-wiz-acts"><button class="wr-btn wr-btn-primary" type="submit">${esc(submitLabel)}</button><button class="wr-btn wr-btn-ghost" type="button" data-cancel>Cancel</button></div></form>`;
  document.body.append(d);
  const f = d.querySelector('form');
  d.querySelector('[data-cancel]').onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  f.onsubmit = async (e) => {
    e.preventDefault();
    try { if ((await onSubmit(f)) !== false) d.close(); } catch (err) { f.querySelector('.fa-err').textContent = err.message; }
  };
  d.showModal();
  const first = f.querySelector('input:not([type=hidden]),select,textarea');
  if (first) first.focus();
  return d;
}

// ---------- dates and money ----------
export const today = () => new Date().toISOString().slice(0, 10);
export const plusDays = (n, from = today()) => new Date(Date.parse(`${from}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export function niceDate(d) {
  if (!d) return '';
  const diff = Math.round((Date.parse(`${d}T12:00:00Z`) - Date.parse(`${today()}T12:00:00Z`)) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
export function money(v, m) {
  if (v == null || v === '') return '';
  if (m && m.currency) {
    try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: m.currency, maximumFractionDigits: 0 }).format(v); } catch {}
  }
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }).format(v);
}
export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
