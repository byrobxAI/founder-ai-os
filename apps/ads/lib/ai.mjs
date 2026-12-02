// AI connection of Ads OS. Two routes, both with the user's own access:
//   1. "claude-code": the local Claude Code CLI (`claude -p`), if it is installed. This is the main route.
//   2. "api": the Claude API with the user's own key (ANTHROPIC_API_KEY or the key in Settings), via @anthropic-ai/sdk.
// Neither available: provider "none". The app then shows an empty state, never made-up text.
//
// Every task reads its rules from a skill (packs/<id>/skills/<name>/SKILL.md first, then config.skillsPath), again on every request,
// so an edited skill applies on the next request. The same skills work on their own in Claude Code.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
// A pack only counts for this app when its pack.json names the app under modules (or has no modules).
const servesApp = (dir) => { try { const j = JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8')); return !Array.isArray(j.modules) || j.modules.includes('ads'); } catch { return true; } };

const TASKS = {
  brand:   { skill: 'brand-research',       role: 'brand researcher' },
  matrix:  { skill: 'concept-matrix',       role: 'ad concept strategist', extra: 'hook-craft' },
  hooks:   { skill: 'ad-copy',              role: 'ad copywriter', extra: 'hook-craft' },
  cleanup: { skill: 'cleanup',              role: 'editor who removes AI-sounding language' },
  prompt:  { skill: 'image-prompt-builder', role: 'image prompt writer' },
  layout:  { skill: 'static-html-overlay',  role: 'ad layout designer', image: true },
  qc:      { skill: 'vision-qc',            role: 'ad quality checker', image: true },
};
export const SKILLS = [...new Set(Object.values(TASKS).flatMap((t) => [t.skill, t.extra].filter(Boolean)))];

const s = { type: 'string' };
const arr = (items) => ({ type: 'array', items });
const obj = (props, req = Object.keys(props)) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
const SCHEMAS = {
  brand: obj({ name: s, summary: s, voice: obj({ summary: s, traits: arr(s), doSay: arr(s), dontSay: arr(s) }), offer: s, audience: s,
    products: arr(obj({ name: s, description: s })), proof: arr(s), unknown: arr(s) }),
  matrix: obj({ concepts: arr(obj({ avatar: s, angle: s, title: s, hypothesis: s, hook: s, subtext: s, cta: s, visual: s })) }),
  hooks: obj({ hooks: arr(obj({ type: s, text: s, subtext: s })), pick: { type: 'integer' } }),
  cleanup: obj({ text: s, changes: arr(s) }),
  prompt: obj({ openai: s, google: s, note: s }),
  layout: obj({ preset: { type: 'string', enum: ['bottom-stack', 'top-stack', 'center-card', 'split-top', 'side-left'] }, theme: { type: 'string', enum: ['light-text', 'dark-text'] }, reason: s }),
  qc: obj({ verdict: { type: 'string', enum: ['PASS', 'FIX'] }, items: arr(obj({ check: s, result: { type: 'string', enum: ['PASS', 'FIX'] }, note: s })) }),
};

export const PACK_TEXT = 'This task comes with an agent pack. Add a pack to the packs folder and it works here.';

const RULES = 'Hard rules: no em-dashes. Never invent numbers, reviews, awards, clients, results, prices, discounts or quotes: use only what the brand files or the brief give you, and say "unknown" otherwise. No text is ever part of a generated photo: words on an ad are separate layers.';

export function createAI({ root, config, settings, intelligence }) {
  const abs = (p) => path.resolve(root, p);
  const readIf = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
  // skill lookup: packs/<id>/skills/<name>/SKILL.md first (packsPath is one folder or a list, searched in order;
  // inside Founder AI OS the app's own packs/, then the root packs/), then the base skills in config.skillsPath
  const packDirs = () => [].concat(config().packsPath || 'packs').flatMap((pp) => {
    try { return fs.readdirSync(abs(pp), { withFileTypes: true }).filter((e) => e.isDirectory() && !/^[_.]/.test(e.name) && servesApp(path.join(abs(pp), e.name))).map((e) => e.name).sort().map((n) => path.join(abs(pp), n, 'skills')); } catch { return []; }
  });
  const skill = (name) => {
    for (const d of packDirs()) { const t = readIf(path.join(d, name, 'SKILL.md')); if (t) return t; }
    return readIf(path.join(abs(config().skillsPath || 'skills'), name, 'SKILL.md'));
  };

  function brandFiles() {
    const out = [];
    const j = readIf(path.join(intelligence(), 'brand.json'));
    if (j) { try { const b = JSON.parse(j); const keep = { name: b.name, url: b.url, summary: b.summary, offer: b.offer, audience: b.audience, voice: b.voice, products: b.products, proof: b.proof, colours: b.colours, fonts: b.fonts }; out.push(`## brand.json\n${JSON.stringify(keep, null, 1)}`); } catch {} }
    for (const f of ['voice.md', 'offer.md', 'products.md', 'audience.md']) {
      const t = readIf(path.join(intelligence(), f));
      if (t && t.trim() && !/_status:\s*skeleton/.test(t)) out.push(`## ${f}\n${t}`);
    }
    return out.join('\n\n').slice(0, 30000);
  }

  function claudeBin() {
    if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
    try {
      if (process.platform === 'win32') return execFileSync('where', ['claude'], { encoding: 'utf8' }).trim().split(/\r?\n/).find((l) => /\.exe$/i.test(l)) || null;
      return execFileSync('/bin/sh', ['-lc', 'command -v claude'], { encoding: 'utf8' }).trim().split('\n').pop() || null;
    } catch { return null; }
  }
  const bin = claudeBin();
  const apiKey = () => process.env.ANTHROPIC_API_KEY || settings().apiKey || null;

  function status() {
    const pref = settings().provider || 'auto';
    const hasKey = !!apiKey(), hasCC = !!bin && !/^(alias|claude: aliased)/.test(bin);
    let provider = 'none';
    if (pref === 'api' && hasKey) provider = 'api';
    else if (pref === 'claude-code' && hasCC) provider = 'claude-code';
    else if (pref === 'auto') provider = hasCC ? 'claude-code' : hasKey ? 'api' : 'none';
    return { provider, preference: pref, apiKeySet: hasKey, apiKeyFromEnv: !!process.env.ANTHROPIC_API_KEY, claudeCode: hasCC,
      skills: Object.fromEntries(SKILLS.map((n) => [n, !!skill(n)])), brandFilled: !!brandFiles() };
  }

  function system(kind) {
    const t = TASKS[kind];
    const main = skill(t.skill), extra = t.extra ? skill(t.extra) : null;
    const b = kind === 'brand' ? '' : brandFiles();
    return [
      `You are the ${t.role} inside Ads OS, a local app where a user plans, designs and tests static ads.`,
      'You receive everything you need in this message. Do not ask for files and do not open any, except an image path you are given.',
      RULES,
      main ? `# Skill: ${t.skill}\n${main}` : `# Skill: ${t.skill}\n(The skill file is missing. Apply the hard rules above.)`,
      extra ? `# Also apply: ${t.extra}\n${extra}` : '',
      kind === 'brand' ? '' : (b ? `# Brand files\n${b}` : '# Brand files\nNo brand files yet. Keep claims out and the voice plain.'),
    ].filter(Boolean).join('\n\n');
  }

  function userText(kind, x) {
    const brief = (c) => [`Concept: ${c.id || ''}`, `Avatar: ${c.brief?.meta?.avatar || '(none)'}`, `Angle: ${c.brief?.meta?.angle || '(none)'}`,
      `Hypothesis: ${c.brief?.hypothesis || '(empty)'}`, `Hook: ${c.brief?.hook || '(empty)'}`, `Subtext: ${c.brief?.subtext || '(empty)'}`,
      `CTA: ${c.brief?.cta || '(empty)'}`, `Visual direction: ${c.brief?.visual || '(empty)'}`].join('\n');
    switch (kind) {
      case 'brand': return [`Website: ${x.url}`, `Name found: ${x.name || '(none)'}`, `Title: ${x.title || ''}`, `Description: ${x.description || ''}`,
        `Colours found (most used first): ${x.colours?.brand?.map((c) => c.hex).join(', ') || 'none'}`, `Fonts found: ${x.fonts?.map((f) => f.family).join(', ') || 'none'}`,
        '# Site text', x.text || '(no text found)', 'Describe this brand only from the text above. Put everything you could not find in "unknown".'].join('\n');
      case 'matrix': return [`Round: ${x.round}`, `Formats: ${x.formats.join(', ')}`, `Write exactly one concept per cell, in this order:`,
        ...x.cells.map((c, i) => `${i + 1}. avatar: ${c.avatar} | angle: ${c.angle}`),
        x.existing?.length ? `Hooks already used in this round (do not repeat): ${x.existing.join(' | ')}` : '', x.note ? `Note from the user: ${x.note}` : ''].filter(Boolean).join('\n');
      case 'hooks': return [brief(x.concept), 'Write five hook options for the text on the image, each with a fitting subtext, each a different type. Set "pick" to the index of the one you would test first.'].join('\n');
      case 'cleanup': return [`Text to clean up:\n${x.text}`, 'Return the cleaned text in "text" and the names of the patterns you changed in "changes". Keep the meaning and the length roughly the same.'].join('\n');
      case 'prompt': return [brief(x.concept), `Format: ${x.ratio} (${x.width} x ${x.height})`, `Text will sit in: ${x.textZone || 'the bottom third'}`,
        x.products?.length ? `Product images available as reference: ${x.products.join(', ')}` : '', 'Write one prompt for OpenAI gpt-image and one for Google Nano Banana.'].filter(Boolean).join('\n');
      case 'layout': return [brief(x.concept), `Format: ${x.ratio} (${x.width} x ${x.height})`, `Brand colours: ${x.palette?.join(', ') || 'none'}`, 'Look at the photo and choose the layout preset where the text does not cover the product or the face, and whether the text should be light or dark.'].join('\n');
      case 'qc': return [brief(x.concept), `Format: ${x.ratio} (${x.width} x ${x.height})`, `Safe zone (px kept free): top ${x.safe.top}, right ${x.safe.right}, bottom ${x.safe.bottom}, left ${x.safe.left}`,
        `Text layers: ${x.texts.map((t) => `"${t}"`).join(' | ') || '(none)'}`, `Automatic checks already done: ${x.auto || 'none'}`, 'Check the finished ad as a whole. Do not rewrite it.'].join('\n');
      default: return '';
    }
  }

  async function viaApi(kind, input, imagePath) {
    let Anthropic;
    try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); }
    catch { throw new Error('The Anthropic SDK is not installed. Run "npm install" in the Ads OS folder.'); }
    const client = new Anthropic({ apiKey: apiKey() });
    const content = [];
    if (TASKS[kind].image && imagePath) { try { content.push({ type: 'image', source: { type: 'base64', media_type: /\.jpe?g$/i.test(imagePath) ? 'image/jpeg' : 'image/png', data: fs.readFileSync(imagePath).toString('base64') } }); } catch {} }
    content.push({ type: 'text', text: userText(kind, input) });
    const res = await client.beta.messages.create({
      model: config().model || 'claude-opus-5-5', max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMAS[kind] } },
      system: system(kind), messages: [{ role: 'user', content }],
    });
    if (res.stop_reason === 'refusal') throw new Error('Claude declined this request.');
    return JSON.parse(res.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
  }

  function cc(prompt, { tools = false, timeout = 300000 } = {}) {
    return new Promise((resolve, reject) => {
      const args = ['-p', prompt, '--output-format', 'text'];
      if (tools) args.push('--allowedTools', 'Read');
      const p = spawn(bin, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = '', err = '';
      const timer = setTimeout(() => { p.kill(); reject(new Error(`Claude Code took longer than ${Math.round(timeout / 60000)} minutes.`)); }, timeout);
      p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
      p.on('error', (e) => { clearTimeout(timer); reject(e); });
      p.on('close', (code) => { clearTimeout(timer); resolve({ out, err, code }); });
    });
  }
  async function viaClaudeCode(kind, input, imagePath) {
    const useImg = TASKS[kind].image && imagePath;
    const prompt = [system(kind), '# Task', userText(kind, input),
      useImg ? `The image is at: ${imagePath} (read it with the Read tool).` : '',
      `Reply with JSON only, matching this schema: ${JSON.stringify(SCHEMAS[kind])}`].filter(Boolean).join('\n\n');
    const { out, err, code } = await cc(prompt, { tools: !!useImg });
    const m = out.match(/\{[\s\S]*\}/);
    if (!m) throw new Error(`Claude Code returned no JSON${code ? ` (exit ${code})` : ''}. ${err.slice(0, 300)}`);
    try { return JSON.parse(m[0]); } catch { throw new Error('Claude Code returned invalid JSON.'); }
  }

  const clean = (v) => typeof v === 'string' ? v.replace(/\s*\u2014\s*/g, ', ') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;

  async function run(kind, input, { imagePath } = {}) {
    if (!TASKS[kind]) throw new Error(`Unknown task: ${kind}`);
    const st = status();
    if (st.provider === 'none') { const e = new Error('No AI connected.'); e.code = 'NO_AI'; throw e; }
    // a task whose skill is not installed does not run on hidden rules: it stays empty until a pack adds the skill
    if (!skill(TASKS[kind].skill)) { const e = new Error(PACK_TEXT); e.code = 'NO_SKILL'; e.skill = TASKS[kind].skill; throw e; }
    const out = clean(st.provider === 'api' ? await viaApi(kind, input, imagePath) : await viaClaudeCode(kind, input, imagePath));
    return { provider: st.provider, ...out };
  }

  async function check() {
    const st = status(), t0 = Date.now();
    if (st.provider === 'none') return { ok: false, provider: 'none', error: 'No AI connected. Install Claude Code and sign in, or add an API key.' };
    try {
      if (st.provider === 'api') {
        let Anthropic;
        try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); } catch { throw new Error('The Anthropic SDK is not installed. Run "npm install" in the Ads OS folder.'); }
        const res = await new Anthropic({ apiKey: apiKey() }).messages.create({ model: config().model || 'claude-opus-5-5', max_tokens: 1024, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with the single word OK.' }] });
        if (!res.content.some((b) => b.type === 'text')) throw new Error('No answer from the Claude API.');
      } else {
        const { out, err, code } = await cc('Reply with the single word OK.', { timeout: 120000 });
        if (!/ok/i.test(out)) throw new Error(`Claude Code did not answer${code ? ` (exit ${code})` : ''}. ${err.slice(0, 200) || 'Open a terminal, run "claude" once and sign in.'}`);
      }
      return { ok: true, provider: st.provider, ms: Date.now() - t0 };
    } catch (e) { return { ok: false, provider: st.provider, error: e.message }; }
  }

  return { status, run, check };
}
