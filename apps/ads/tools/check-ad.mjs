#!/usr/bin/env node
// Ads OS, check that ad.json files follow the format (docs/ad-format.md). For Claude Code and scripts that write ads.
// It checks the structure only: required keys, layer types, numbers, colours, paths that exist. The visual check
// (contrast, safe zone, text fit) runs in the app: press Check in the editor or Check all on the Board.
//
//   node tools/check-ad.mjs                       every ad in ads/
//   node tools/check-ad.mjs ads/round-01/c001-x   one ad
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; } };
const config = { ...readJSON(path.join(root, 'config', 'ads-os.config.json')), ...readJSON(path.join(root, 'data', 'config.local.json')) };
const workspace = path.resolve(root, process.env.ADS_OS_WORKSPACE || config.workspace || '.');
const ADS = path.basename(workspace) === 'ads' ? workspace : path.join(workspace, 'ads');
const TYPES = ['image', 'text', 'logo', 'shape', 'badge'];
const COLOUR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

function dirs() {
  if (process.argv[2]) return [path.resolve(process.argv[2])];
  const out = [];
  for (const r of fs.existsSync(ADS) ? fs.readdirSync(ADS) : []) {
    const rd = path.join(ADS, r); if (r.startsWith('_') || !fs.statSync(rd).isDirectory()) continue;
    for (const c of fs.readdirSync(rd)) { const cd = path.join(rd, c); if (!c.startsWith('_') && fs.statSync(cd).isDirectory()) out.push(cd); }
  }
  return out;
}
let bad = 0, n = 0;
for (const dir of dirs()) {
  const errs = [], rel = path.relative(workspace, dir);
  if (!fs.existsSync(path.join(dir, 'brief.md'))) errs.push('brief.md is missing');
  const file = path.join(dir, 'ad.json');
  if (fs.existsSync(file)) {
    let ad; try { ad = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { errs.push(`ad.json is not valid JSON: ${e.message}`); }
    if (ad) {
      if (ad.$schema !== 'ads-os/ad@1') errs.push('$schema must be "ads-os/ad@1"');
      if (!Number.isInteger(ad.rev)) errs.push('rev must be a whole number');
      if (!Array.isArray(ad.variants) || !ad.variants.length) errs.push('variants must be a list with at least one format');
      for (const v of ad.variants || []) {
        const at = `variant ${v.id}`;
        if (!['4x5', '9x16', '1x1'].includes(v.id)) errs.push(`${at}: id must be 4x5, 9x16 or 1x1`);
        if (!(v.width > 0 && v.height > 0)) errs.push(`${at}: width and height are required`);
        const ids = new Set();
        for (const l of v.layers || []) {
          const la = `${at}, layer ${l.id || '(no id)'}`;
          if (!l.id) errs.push(`${la}: id is required`); else if (ids.has(l.id)) errs.push(`${la}: id is used twice`); ids.add(l.id);
          if (!TYPES.includes(l.type)) errs.push(`${la}: type must be one of ${TYPES.join(', ')}`);
          for (const k of ['x', 'y', 'w']) if (typeof l[k] !== 'number') errs.push(`${la}: ${k} must be a number`);
          if (l.type !== 'text' && typeof l.h !== 'number') errs.push(`${la}: h must be a number`);
          for (const k of ['color', 'stroke']) if (l[k] && !COLOUR.test(l[k])) errs.push(`${la}: ${k} must be #RRGGBB or #RRGGBBAA`);
          if (typeof l.fill === 'string' && !COLOUR.test(l.fill)) errs.push(`${la}: fill must be a colour or a gradient`);
          if ((l.type === 'text' || l.type === 'badge') && typeof l.text !== 'string') errs.push(`${la}: text is required`);
          if (/\u2014/.test(l.text || '')) errs.push(`${la}: text contains an em-dash`);
          if ((l.type === 'image' || l.type === 'logo') && l.src) {
            const p = l.src.startsWith('brand:') ? path.join(workspace, 'intelligence', l.src.slice(6)) : path.join(dir, l.src);
            if (!path.resolve(p).startsWith(workspace)) errs.push(`${la}: src leaves the workspace`);
            else if (!fs.existsSync(p)) errs.push(`${la}: file not found: ${l.src}`);
          }
        }
      }
    }
  }
  n++;
  if (errs.length) { bad++; console.log(`FIX  ${rel}`); for (const e of errs) console.log(`     ${e}`); } else console.log(`OK   ${rel}`);
}
console.log(`\n${n} ads checked, ${bad} to fix.`);
process.exit(bad ? 1 : 0);
