#!/usr/bin/env node
// Ads OS, generate one photo without text from the command line (for Claude Code and scripts).
// Uses the same code as the app and your own key: OPENAI_API_KEY or GEMINI_API_KEY in the environment, or the key
// saved in Settings (data/settings.local.json). The image lands in ads/<round>/<concept>/images/ and, with --place,
// becomes the photo of that format in ad.json.
//
//   node tools/generate-image.mjs --round round-01 --concept c001-dry-bag --ratio 4:5 --provider openai \
//        --prompt-file prompt.txt [--place]
//
// The provider bills you per image. Nothing runs without --provider and a prompt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateImage, MODELS } from '../lib/images.mjs';
import { createStore } from '../lib/store.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const readJSON = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; } };
const config = { ...readJSON(path.join(root, 'config', 'ads-os.config.json')), ...readJSON(path.join(root, 'data', 'config.local.json')) };
const settings = readJSON(path.join(root, 'data', 'settings.local.json'));
const workspace = path.resolve(root, process.env.ADS_OS_WORKSPACE || config.workspace || '.');

if (!args.round || !args.concept || !args.ratio || !args.provider || !(args.prompt || args['prompt-file'])) {
  console.log(`Usage: node tools/generate-image.mjs --round <round> --concept <concept folder> --ratio 4:5|9:16|1:1 --provider ${Object.keys(MODELS).join('|')} --prompt "<text>" | --prompt-file <file> [--place]`);
  process.exit(2);
}
const prompt = args.prompt || fs.readFileSync(path.resolve(args['prompt-file']), 'utf8');
const store = createStore({ workspace });
const dir = store.conceptDir(args.round, args.concept);
const fmt = config.formats?.[args.ratio];
if (!fmt) { console.error(`Unknown ratio ${args.ratio}`); process.exit(2); }
const keys = { openai: process.env.OPENAI_API_KEY || settings.openaiKey, google: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || settings.googleKey };
try {
  const r = await generateImage({ provider: args.provider, keys, models: config.imageModels, prompt, ratio: args.ratio, variantId: fmt.id, conceptDir: dir });
  console.log(`Saved ${path.join('ads', args.round, args.concept, r.file)} (${r.provider} ${r.model})`);
  if (args.place) {
    const file = path.join(dir, 'ad.json'); const ad = readJSON(file);
    const v = ad.variants?.find((x) => x.id === fmt.id);
    if (!v) console.log('No variant for this format in ad.json yet: the photo is saved, place it in the editor.');
    else {
      const photo = v.layers.find((l) => l.type === 'image' && l.role === 'background') || v.layers.find((l) => l.type === 'image');
      if (photo) { photo.src = r.file; v.imageModel = args.provider; ad.rev = (Number(ad.rev) || 0) + 1; ad.updatedAt = new Date().toISOString(); fs.writeFileSync(file, JSON.stringify(ad, null, 2) + '\n'); console.log('Placed as the photo of', args.ratio); }
    }
  }
} catch (e) { console.error(e.message); process.exit(1); }
