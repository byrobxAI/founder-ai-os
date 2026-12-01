// Theme switch: light is the default, dark is a choice. Three places switch it: the row in the sidebar foot
// (themeSwitch), the Appearance group in Settings (themeChoice) and the keyboard (Shift + D, see themeKeys).
// The choice is stored per browser in localStorage ('osk-theme'). The inline script in index.html applies a stored
// dark choice before the first paint, so the page never flashes light first. Without a stored choice the app stays
// light, also when the system is set to dark.
import { el, setTheme, resolvedTheme } from '/kit/kit.js';

export const THEME_SHORTCUT = 'Shift + D';
const ICON = {
  light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
  dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
};
const current = () => (resolvedTheme() === 'dark' ? 'dark' : 'light');
export const toggleTheme = () => setTheme(current() === 'light' ? 'dark' : 'light');

/** Sidebar-foot row: icon, the current theme as a word, and a small switch. A real switch for screen readers. */
export function themeSwitch() {
  const btn = el('button', { type: 'button', class: 'a1-theme', role: 'switch' });
  const paint = () => {
    const t = current();
    btn.setAttribute('aria-checked', String(t === 'dark'));
    btn.setAttribute('aria-label', 'Dark theme');
    btn.title = `${t === 'dark' ? 'Switch to light' : 'Switch to dark'} (${THEME_SHORTCUT})`;
    btn.innerHTML = `${ICON[t]}<span class="a1-theme__txt">${t === 'dark' ? 'Dark' : 'Light'}</span><span class="a1-theme__switch" aria-hidden="true"><i></i></span>`;
  };
  btn.addEventListener('click', toggleTheme);
  addEventListener('osk-theme', paint);
  paint();
  return btn;
}

/** Light / Dark radio pair for Settings. Stays in step with the sidebar and the shortcut. */
export function themeChoice() {
  const wrap = el('div', { class: 'seg a1-theme-seg', role: 'radiogroup', 'aria-label': 'Theme' });
  const btns = ['light', 'dark'].map((t) => el('button', { type: 'button', role: 'radio', 'data-theme-value': t, onclick: () => setTheme(t) }, t === 'light' ? 'Light' : 'Dark'));
  const paint = () => btns.forEach((b) => { const on = b.dataset.themeValue === current(); b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  wrap.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault(); toggleTheme(); wrap.querySelector('.is-on')?.focus();
  });
  wrap.append(...btns);
  addEventListener('osk-theme', paint);
  paint();
  return wrap;
}

/** Shift + D switches the theme anywhere, except while typing in a field. */
export function themeKeys() {
  addEventListener('keydown', (e) => {
    if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== 'd' || e.repeat) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    e.preventDefault(); toggleTheme();
  });
}
