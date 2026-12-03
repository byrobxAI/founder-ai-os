// Workspace (werkruimte) icons and illustrations for the OS line. Vanilla ES module, no dependencies.
// Icons: own line icons on a 24 grid, 1.6 stroke, round caps. Colour follows currentColor. They also work without werkruimte.css.
// Illustrations: small line drawings with one soft fill, for empty states, onboarding and notifications.
// Colours come from werkruimte.css (--wr-ill-line, --wr-ill-fill, --wr-ill-fill-2, --wr-card), so they follow light and dark.
//
//   import { icon, illustration, iconNames } from './werkruimte/icons.js';
//   el.innerHTML = icon('board') + 'Board';
//   empty.innerHTML = illustration('tea');

const PATHS = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>',
  brain: '<path d="M12 5.5a3 3 0 0 0-5.4 1.3A3 3 0 0 0 5 12a3 3 0 0 0 1.6 5.1A3 3 0 0 0 12 18.5z"/><path d="M12 5.5a3 3 0 0 1 5.4 1.3A3 3 0 0 1 19 12a3 3 0 0 1-1.6 5.1A3 3 0 0 1 12 18.5z"/><path d="M9 10.5c1 .2 1.7.8 2 1.6M15 13.5c-1-.2-1.7-.8-2-1.6"/>',
  marketing: '<path d="M4.5 10v4a1 1 0 0 0 1 1H7l5 4V5L7 9H5.5a1 1 0 0 0-1 1z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>',
  operations: '<path d="M4 8 12 4.5 20 8l-8 3.5z"/><path d="M4 12.2l8 3.5 8-3.5M4 16.3l8 3.5 8-3.5"/>',
  today: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  approvals: '<path d="M7 4.5h10A1.5 1.5 0 0 1 18.5 6v13l-3-2-3.5 2-3.5-2-3 2V6A1.5 1.5 0 0 1 7 4.5z"/><path d="m9 11 2.2 2.2L15.5 9"/>',
  agents: '<path d="M12 3.5c.6 4 2.5 5.9 6.5 6.5-4 .6-5.9 2.5-6.5 6.5-.6-4-2.5-5.9-6.5-6.5 4-.6 5.9-2.5 6.5-6.5z"/><path d="M18.5 16v4M16.5 18h4"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><circle cx="12" cy="15" r="1.2"/>',
  knowledge: '<path d="M12 6.5c-2-1.5-4.5-2-7.5-1.5v13c3-.5 5.5 0 7.5 1.5 2-1.5 4.5-2 7.5-1.5V5c-3-.5-5.5 0-7.5 1.5z"/><path d="M12 6.5v13"/>',
  decisions: '<path d="M6 20.5V4"/><path d="M6 4.5h11l-2.2 3.8L17 12H6"/>',
  notes: '<path d="M6.5 3.5h7.5l4 4v12a1 1 0 0 1-1 1h-10.5a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5v4.5H18M9 12.5h6M9 16h4"/>',
  content: '<path d="M5 19.5 6 15 15.5 5.5a2.1 2.1 0 0 1 3 3L9 18z"/><path d="M14 7l3 3M5 19.5h14"/>',
  board: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.2 4.5v15M14.8 4.5v15"/><path d="M5.8 8h1.2M11.4 8h1.2M17 8h1.2"/>',
  ideas: '<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3.5a5.8 5.8 0 0 0-3.4 10.5c.6.5.9 1.1.9 1.9v1.6h5v-1.6c0-.8.3-1.4.9-1.9A5.8 5.8 0 0 0 12 3.5z"/>',
  ads: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>',
  library: '<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>',
  seo: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/><path d="M10.5 7.5c.3 1.6 1 2.3 2.6 2.6-1.6.3-2.3 1-2.6 2.6-.3-1.6-1-2.3-2.6-2.6 1.6-.3 2.3-1 2.6-2.6z"/>',
  visibility: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  projects: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H9.5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 10.5h17"/>',
  tasks: '<path d="m4.5 6.5 1.5 1.5 3-3M4.5 13.5l1.5 1.5 3-3"/><path d="M12 7h7.5M12 14h7.5M5 19.5h14.5"/>',
  sales: '<path d="m4 17 5-5 3.5 3 7.5-7.5"/><path d="M15 7.5h5v5"/>',
  pipeline: '<path d="M4 5h16l-6 7v5.5l-4 2V12z"/>',
  proposals: '<path d="M7 3.5h10a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M9.5 8h5M9.5 11.5h5M9.5 15h3"/>',
  finance: '<ellipse cx="12" cy="7" rx="6.5" ry="2.8"/><path d="M5.5 7v5c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8V7"/><path d="M5.5 12v5c0 1.5 2.9 2.8 6.5 2.8s6.5-1.3 6.5-2.8v-5"/>',
  invoices: '<path d="M6.5 3.5h11v17l-2.7-1.7-2.8 1.7-2.8-1.7-2.7 1.7z"/><path d="M9.5 8.5h5M9.5 12h5"/>',
  numbers: '<path d="M4.5 20h15"/><rect x="6" y="11" width="3" height="6.5" rx="1"/><rect x="10.5" y="6.5" width="3" height="11" rx="1"/><rect x="15" y="9" width="3" height="8.5" rx="1"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  chat: '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20.5v-3H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  updown: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>',
  filter: '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>',
  sort: '<path d="M7 5v14M4 16l3 3 3-3M14 7h6M14 12h4.5M14 17h3"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9"/><circle cx="4.8" cy="12" r=".9"/><circle cx="4.8" cy="17.5" r=".9"/>',
  timeline: '<path d="M4 6.5h9M8 12h11M6 17.5h7"/><path d="M4 3.5v17" opacity=".5"/>',
  dashboard: '<rect x="4" y="4" width="7" height="9" rx="1.8"/><rect x="13" y="4" width="7" height="5" rx="1.8"/><rect x="4" y="15" width="7" height="5" rx="1.8"/><rect x="13" y="11" width="7" height="9" rx="1.8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  more: '<circle cx="6" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="18" cy="12" r=".9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z"/>',
  linkedin: '<rect x="4" y="7.5" width="16" height="12" rx="2"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M4 12.5h16"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".7"/>',
  newsletter: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/>',
  flag: '<path d="M6 20.5V4"/><path d="M6 4.5c3-1.5 5 1.5 8 0s4 0 4 0v8s-1-1.5-4 0-5-1.5-8 0"/>',
  bolt: '<path d="M13 3.5 5.5 13.5h6L11 20.5l7.5-10h-6z"/>',
  share: '<path d="M12 15V4M8 7.5 12 3.5l4 4"/><path d="M6 11.5v7a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-7"/>',
  sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>'
};

const S = 'fill="none" stroke="var(--wr-ill-line)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const ILLUSTRATIONS = {
  tea: `<svg class="wr-ill" viewBox="0 0 120 90" aria-hidden="true">
    <ellipse cx="58" cy="76" rx="38" ry="5" fill="var(--wr-ill-fill)"/>
    <path ${S} d="M30 44h50v10c0 12-10 20-25 20s-25-8-25-20z"/>
    <path ${S} d="M80 48c8 0 11 4 11 8s-4 8-11 8"/>
    <path ${S} d="M22 74h66"/>
    <path ${S} d="M46 36c-4-5 4-8 0-14M57 34c-4-5 4-8 0-14M68 36c-4-5 4-8 0-14" opacity=".7"/>
    <path ${S} d="M96 30c6-2 10 2 10 2s-4 5-10 3c-2-1-2-4 0-5z" fill="var(--wr-ill-fill-2)"/>
  </svg>`,
  plane: `<svg class="wr-ill" viewBox="0 0 120 90" aria-hidden="true">
    <circle cx="88" cy="28" r="16" fill="var(--wr-ill-fill-2)"/>
    <path ${S} d="M20 60c14 10 30 12 40 2s-2-20-10-12 8 18 26 10" stroke-dasharray="2 5" opacity=".75"/>
    <path ${S} d="M72 46 104 30 92 62 84 52z" fill="var(--wr-card)"/>
    <path ${S} d="M84 52 104 30M84 52l-2 12 8-6"/>
  </svg>`,
  flag: `<svg class="wr-ill" viewBox="0 0 120 90" aria-hidden="true">
    <path d="M8 78c18-16 38-24 56-24s34 10 48 24z" fill="var(--wr-ill-fill-2)"/>
    <path ${S} d="M8 78c18-16 38-24 56-24s34 10 48 24"/>
    <path ${S} d="M64 54V18"/>
    <path ${S} d="M64 19c8-4 14 3 22-1v14c-8 4-14-3-22 1" fill="var(--wr-ill-fill)"/>
    <circle ${S} cx="26" cy="26" r="7"/>
    <path ${S} d="M96 44l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" opacity=".8"/>
  </svg>`,
  sprout: `<svg class="wr-ill" viewBox="0 0 120 90" aria-hidden="true">
    <path ${S} d="M42 56h36l-5 24H47z" fill="var(--wr-ill-fill)"/>
    <path ${S} d="M38 56h44"/>
    <path ${S} d="M60 56V34"/>
    <path ${S} d="M60 42c-2-10-12-14-20-12 1 9 10 14 20 12z" fill="var(--wr-ill-fill-2)"/>
    <path ${S} d="M60 36c2-10 12-14 20-12-1 9-10 14-20 12z" fill="var(--wr-ill-fill-2)"/>
    <path ${S} d="M22 30h.01M96 52h.01M92 18h.01" stroke-width="3"/>
  </svg>`,
  box: `<svg class="wr-ill" viewBox="0 0 120 90" aria-hidden="true">
    <ellipse cx="60" cy="78" rx="34" ry="4" fill="var(--wr-ill-fill)"/>
    <path ${S} d="M34 44 60 36l26 8v26l-26 8-26-8z" fill="var(--wr-card)"/>
    <path ${S} d="M34 44l26 8 26-8M60 52v26"/>
    <path ${S} d="M34 44 24 34l26-8 10 10M86 44l10-10-26-8-10 10"/>
    <path ${S} d="M60 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--wr-ill-fill-2)"/>
  </svg>`
};

/** SVG markup for one icon. Unknown names give an empty icon. */
export function icon(name, cls = '') {
  return `<svg class="wr-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;
}
/** SVG markup for one illustration: tea, plane, flag, sprout or box. */
export function illustration(name) { return ILLUSTRATIONS[name] || ''; }
export const iconNames = Object.keys(PATHS);
export const illustrationNames = Object.keys(ILLUSTRATIONS);
/** Where each illustration fits. */
export const illustrationUse = { tea: 'empty inbox', plane: 'sent, notification', flag: 'all clear', sprout: 'onboarding', box: 'empty column' };
