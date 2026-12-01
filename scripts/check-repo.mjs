#!/usr/bin/env node
// Repository check of a byrobxAI open source project. Runs in CI on every push and locally with `npm run check`.
// Fails on: secrets, local data or key files, absolute home paths, font files other than the included OFL fonts,
// em-dashes in text, prices, and a short list of internal names (stored as SHA-256 hashes, so the list itself
// names nothing). No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(process.argv[2] || '.');
const SKIP = new Set(['.git', 'node_modules', 'data', 'demo-data']);
const TEXT = /\.(md|txt|json|js|mjs|cjs|py|css|html|yml|yaml|svg|sh|bat|command)$/i;
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.github', 'repo-check.json'), 'utf8'));
const HASHES = new Set(cfg.hashes);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
// an allowed spot is a path prefix, optionally limited to one exact line (stored as its hash)
const allowed = (rel, line) => (cfg.allow || []).some((a) => rel.startsWith(a.path) && (!a.lineHash || sha(line.trim()) === a.lineHash));

const RULES = [
  ['secret', /sk-ant-[A-Za-z0-9_-]{10,}|sk-proj-[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{32,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|xox[bpa]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY/],
  ['path', /\/Users\/[A-Za-z]|\/home\/[a-z][a-z0-9_-]*\/|[A-Z]:\\\\?Users\\/],
  ['price', /€\s?\d|\b\d+(?:[.,]\d+)?\s?(?:EUR|USD|euros?|dollars?)\b|\b(?:EUR|USD)\s?\d/i],
  ['em-dash', new RegExp(String.fromCharCode(0x2014))],
];
const problems = [];
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p) : files.push(path.relative(ROOT, p).split(path.sep).join('/'));
  }
})(ROOT);

for (const rel of files) {
  const base = path.basename(rel);
  if (/^\.env(\.|$)/.test(base) && base !== '.env.example') problems.push([rel, 0, 'key file']);
  if (/\.local\.json$|\.log$|(^|\/)state\.json$/.test(rel)) problems.push([rel, 0, 'local data file']);
  if (/\.(ttf|otf)$/i.test(rel) || (/\.woff2?$/i.test(rel) && !(cfg.fonts || []).some((f) => base === f))) problems.push([rel, 0, 'font file not in the allowed list']);
  if (!TEXT.test(rel) && !['LICENSE', 'NOTICE'].includes(base)) continue;
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (rel === '.github/repo-check.json' || rel === 'scripts/check-repo.mjs') continue;
  text.split('\n').forEach((line, i) => {
    for (const [kind, rx] of RULES) {
      if (kind === 'price' && /\.(js|mjs|cjs|py|css)$/.test(rel)) continue;
      if (rx.test(line)) problems.push([rel, i + 1, kind]);
    }
    if (!allowed(rel, line)) for (const w of line.toLowerCase().match(/[a-z0-9]+/g) || []) if (HASHES.has(sha(w))) { problems.push([rel, i + 1, 'internal name']); break; }
  });
}

if (problems.length) {
  console.error(`Repository check: FAIL, ${problems.length} problem(s)`);
  for (const [f, l, k] of problems.slice(0, 100)) console.error(`  ${f}${l ? `:${l}` : ''}  ${k}`);
  process.exit(1);
}
console.log(`Repository check: PASS (${files.length} files)`);
