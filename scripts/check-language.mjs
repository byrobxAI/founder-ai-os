#!/usr/bin/env node
// Language check: everything in this repository is English, except the paths listed as "Dutch by design".
// FAIL when a text line reads as Dutch (two or more distinct Dutch function words) or when a file or folder name
// contains a Dutch word. Settings and the allow list: .github/language-check.json
//   { "allow": [ { "path": "<path prefix>", "reason": "Dutch by design: ..." } ] }
// Usage: node scripts/check-language.mjs [folder]   (default: the repository root). No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.github', 'language-check.json'), 'utf8')); } catch {}
const allow = (cfg.allow || []).map((a) => a.path);
const allowed = (rel) => allow.some((a) => rel === a || rel.startsWith(a.endsWith('/') ? a : a + '/') || rel.startsWith(a));

// Dutch function words that are not also common English words (no "die", "over", "is", "in", "met", "dan").
const WORDS = new Set(('het een niet voor maar ook naar wordt worden zijn deze dit bij nog geen alleen wel uit van wat hoe waar ' +
  'omdat zodat moet moeten eerst daarna hier daar alle elke welke nooit altijd zonder tussen tegen hebben heeft ' +
  'wij jij jouw onze mijn zich zelf staat komt gaat maakt maken andere waarin wanneer dus toch eigen telt telling ' +
  'regel regels bestand bestanden opslag sessie lees schrijf zoek klaar leeg nieuw nieuwe oude eerste laatste ' +
  'zoals welk ofwel indien echter sinds tijdens volgens \u00e9\u00e9n gemaakt proces werkinstructies onbekend ontbreekt voorbeeld').split(/\s+/).filter(Boolean));
// Words that make a file or folder name Dutch.
const NAME_WORDS = new Set(('merk figuren achtergrond terugplannen markt omvang gezondheid suppressie pijplijn ' +
  'bestand bestanden regels klanten klant offerte factuur facturen uitgaven btw notulen voorstel voorstellen ' +
  'beslissing beslissingen archief bron bronnen kopie nieuw oud overzicht verslag lijst gezicht vorm vormen ' +
  'kleur kleuren tekst teksten beeld beelden pijl pijlen lijn lijnen activiteit animatie attributie campagne ' +
  'donker doorlopende getekend groepeer handgeschreven minuten naar nevel normaliseer opvolging orde plaat ' +
  'potloodlijn ruimte stapel stijlen systeem tabel tekenfilm uitschieters uitslag vermoeidheid vijf volg ' +
  'voorbeelden voorbeeld weekcijfers weggever winnaars cijfers sjabloon sjablonen opdracht taken taak ' +
  'vandaag maand keuren akkoord wachtrij').split(/\s+/));
const TEXT = new Set(['.md', '.json', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.py', '.sh', '.html', '.css', '.yaml', '.yml', '.txt', '.csv', '.toml']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '__pycache__', '.stage']);
const SELF = new Set(['scripts/check-language.mjs', '.github/language-check.json']);

const problems = [];
const nameHit = (n) => n.toLowerCase().replace(/\.[a-z0-9]+$/, '').split(/[^a-z0-9]+|(?<=[a-z])(?=[A-Z])/).some((t) => NAME_WORDS.has(t) || (/ij/.test(t) && t.length > 3));
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const abs = path.join(dir, e.name);
    const rel = path.relative(ROOT, abs).split(path.sep).join('/');
    if (allowed(rel)) continue;
    if (nameHit(e.name)) problems.push([rel, 0, 'Dutch file or folder name']);
    if (e.isDirectory()) { walk(abs); continue; }
    if (SELF.has(rel) || !TEXT.has(path.extname(e.name).toLowerCase())) continue;
    const lines = fs.readFileSync(abs, 'utf8').split('\n');
    lines.forEach((line, i) => {
      const hits = new Set((line.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => WORDS.has(w)));
      if (hits.size >= 2) problems.push([rel, i + 1, `Dutch text (${[...hits].slice(0, 4).join(', ')})`]);
    });
  }
}
walk(ROOT);
if (problems.length) {
  console.log(`Language check: FAIL, ${problems.length} line(s) or name(s) read as Dutch`);
  for (const [f, l, m] of problems.slice(0, 300)) console.log(`  ${f}${l ? ':' + l : ''}  ${m}`);
  const files = new Set(problems.map((p) => p[0]));
  console.log(`  (${files.size} file(s))`);
  process.exit(1);
}
console.log('Language check: PASS (English, plus the paths marked Dutch by design)');
