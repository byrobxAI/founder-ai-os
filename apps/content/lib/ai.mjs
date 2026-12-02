// AI connection of Content OS. Two routes, both with the user's own access:
//   1. "api": the Claude API with the user's own key (ANTHROPIC_API_KEY or data/settings.local.json), via @anthropic-ai/sdk.
//   2. "claude-code": the local Claude Code CLI (`claude -p`), if it is installed on this machine.
// Neither available: provider "none". The app then shows an empty state, never made-up text.
//
// Every task reads its rules from a skill (packs/<id>/skills/<name>/SKILL.md first, then config.skillsPath), again on
// every request, so a user who edits a skill sees the change on the next request. The same skills work on their own in
// Claude Code. Each skill also gets the filled-in context files it reads, as listed in playbook.json (see lib/playbook.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

// task -> skill, what the model is, whether the post image is sent along
const TASKS = {
  hooks:   { skill: 'hook-writer',     role: 'hook writer',            image: true },
  caption: { skill: 'caption-writer',  role: 'caption writer',         image: true },
  cleanup: { skill: 'cleanup',         role: 'editor who removes AI-sounding language' },
  review:  { skill: 'post-reviewer',   role: 'post reviewer' },
  slides:  { skill: 'carousel-writer', role: 'carousel writer', image: true },
  ideas:   { skill: 'month-ideas',     role: 'content planner' },
  context: { skill: null,              role: 'editor who drafts one context file of the playbook', context: '*' },
};
export const SKILLS = [...new Set(Object.values(TASKS).flatMap((t) => [t.skill, t.extra].filter(Boolean)))];
const CONTEXT_TASK = 'Draft the file from the answers below and from the other context files only. Use the section headings given, in Markdown, without front matter. Where the answers do not cover a section, write a line "[FILL IN: what is missing]" instead of inventing it. Never invent clients, numbers, results or quotes.';

const s = { type: 'string' };
const obj = (props, req = Object.keys(props)) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
const SCHEMAS = {
  hooks: obj({ hooks: { type: 'array', items: obj({ type: s, text: s }) }, pick: { type: 'integer' } }),
  caption: obj({ caption: s, note: s }),
  cleanup: obj({ text: s, changes: { type: 'array', items: s }, note: s }),
  review: obj({ verdict: { type: 'string', enum: ['PASS', 'FIX'] }, items: { type: 'array', items: obj({ check: s, result: { type: 'string', enum: ['PASS', 'FIX'] }, quote: s, proposal: s }) }, notChecked: { type: 'array', items: s } }),
  slides: obj({ slides: { type: 'array', items: obj({ role: s, title: s, body: s }) }, note: s }),
  context: obj({ markdown: s, note: s }),
  ideas: obj({ ideas: { type: 'array', items: obj({ subject: s, pillar: s, format: { type: 'string', enum: ['single', 'carousel', 'reel', 'text'] }, question: s, finalImage: s, sourceNeeded: s }) } }),
};

export const PACK_TEXT = 'This task comes with an agent pack. Add a pack to the packs folder and it works here.';

const RULES = 'Hard rules: write in the first person of the account owner. No em-dashes. Never invent events, numbers, clients, results or quotes. If the brief is empty, work only from what is visible in the image and keep claims out. No hashtag walls. No prices. Write every field, the note included, in the language of the brief and the context files.';

export function createAI({ root, config, settings, playbook }) {
  const abs = (p) => path.resolve(root, p);
  const readIf = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
  const skill = (name) => (playbook ? playbook.skillText(name) : readIf(path.join(abs(config().skillsPath || 'skills'), name, 'SKILL.md')));

  function brandFiles() {
    // only brand files that are filled in (no skeleton)
    const dir = abs(config().brandPath || 'brand');
    const out = [];
    for (const f of ['voice.md', 'audience.md', 'company.md']) {
      const t = readIf(path.join(dir, f));
      if (t && !/_status:\s*skeleton/.test(t) && !/\[FILL IN/.test(t)) out.push(`## ${f}\n${t}`);
    }
    return out.join('\n\n');
  }
  function profile() {
    const c = config();
    const lines = [];
    if (c.brand?.name) lines.push(`Account or brand name: ${c.brand.name}`);
    if (c.pillars?.length) lines.push(`Content pillars (id: name, target share): ${c.pillars.map((p) => `${p.id}: ${p.name}, ${p.target}%`).join('; ')}`);
    if (c.channels?.length) lines.push(`Channels: ${c.channels.join(', ')}`);
    return lines.join('\n');
  }

  function claudeBin() {
    if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
    try {
      // Windows: `where claude` (native installer, claude.exe). macOS and Linux: login shell so PATH is complete.
      if (process.platform === 'win32') return execFileSync('where', ['claude'], { encoding: 'utf8' }).trim().split(/\r?\n/).find((l) => /\.exe$/i.test(l)) || null;
      return execFileSync('/bin/sh', ['-lc', 'command -v claude'], { encoding: 'utf8' }).trim().split('\n').pop() || null;
    } catch { return null; }
  }
  const bin = claudeBin();
  const apiKey = () => process.env.ANTHROPIC_API_KEY || settings().apiKey || null;

  function status() {
    const pref = settings().provider || 'auto';
    const hasKey = !!apiKey(), hasCC = !!bin;
    let provider = 'none';
    if (pref === 'api' && hasKey) provider = 'api';
    else if (pref === 'claude-code' && hasCC) provider = 'claude-code';
    else if (pref === 'auto') provider = hasKey ? 'api' : hasCC ? 'claude-code' : 'none';
    return { provider, preference: pref, apiKeySet: hasKey, apiKeyFromEnv: !!process.env.ANTHROPIC_API_KEY, claudeCode: hasCC,
      skills: Object.fromEntries(SKILLS.map((n) => [n, !!skill(n)])), brandFilled: !!brandFiles(), context: playbook ? playbook.filledCount() : null };
  }

  // context files from the playbook; older installs without them fall back to the brand folder
  function contextBlock(t) {
    const ctx = playbook ? playbook.contextFor(t.context || t.skill) : [];
    if (ctx.length) {
      const aud = ctx.some((c) => c.id === 'audience') ? '\nThe Audience file is for you only: use it to choose words and angles, never name or describe the audience in the post.' : '';
      return `# Context files (the user's playbook)${aud}\n\n${ctx.map((c) => `## ${c.title}\n${c.body}`).join('\n\n')}`;
    }
    const b = brandFiles();
    return b ? `# Brand files\n${b}` : '# Context files\nNo context files are filled in yet. Keep the voice plain and direct.';
  }

  function system(kind) {
    const t = TASKS[kind];
    const main = t.skill ? skill(t.skill) : null, extra = t.extra ? skill(t.extra) : null;
    return [
      `You are the ${t.role} inside Content OS, a local app that plans one month of social posts.`,
      'You receive everything you need in this message. Do not ask for files and do not try to open any.',
      RULES,
      !t.skill ? `# Task\n${CONTEXT_TASK}` : main ? `# Skill: ${t.skill}\n${main}` : `# Skill: ${t.skill}\n(The skill file is missing. Apply the hard rules above.)`,
      extra ? `# Layout rules (from ${t.extra}): keep the text inside these limits\n${extra}` : '',
      `# Account\n${profile() || 'No account details yet.'}`,
      contextBlock(t),
    ].filter(Boolean).join('\n\n');
  }

  const pillarName = (id) => config().pillars?.find((x) => x.id === id)?.name || 'none';
  const FORMAT = { single: 'single image post', image: 'single image post', photo: 'single image post', reel: 'reel / video', video: 'reel / video', carousel: 'carousel', text: 'text post' };
  function postLines(p) {
    return [
      `Brief: ${p.brief?.trim() || '(empty)'}`,
      `Pillar: ${pillarName(p.pillar)}`,
      `Format: ${FORMAT[p.format || p.kind] || 'single image post'}`,
      `Channel: ${p.channel || 'Instagram'}`,
    ];
  }
  function userText(kind, p) {
    if (kind === 'context') {
      return [
        `File: ${p.title} (${p.file})`, `What it is for: ${p.summary}`, `Section headings, in this order: ${(p.sections || []).join(' | ')}`,
        'Answers from the user:', ...(p.answers || []).map((a) => `Q: ${a.q}\nA: ${String(a.a || '').trim() || '(no answer)'}`),
        'Return the full file in "markdown", starting with "# " and the title. Put anything you are unsure about in "note".',
      ].join('\n\n');
    }
    if (kind === 'ideas') {
      return [
        `Month: ${p.month}`,
        `Number of ideas: ${p.count} (one per open posting day: ${p.days.join(', ') || 'none'})`,
        `Subjects already planned this month (do not repeat): ${p.existing.join(' | ') || '(none)'}`,
        'Return the ideas only. Use the pillar ids from the account section. Put "source unknown" when you do not know where the proof comes from.',
      ].join('\n');
    }
    const L = postLines(p);
    if (kind === 'hooks') L.push('Write five hooks, each a different angle. Set "pick" to the index (0 to 4) of the one you would choose.');
    if (kind === 'caption') L.push(`Chosen hook (first line, keep it unchanged): ${p.hook || '(none chosen yet)'}`, `Other hooks: ${(p.hooks || []).map((h) => h.text).join(' | ') || '(none)'}`, 'Write the full caption below the hook.');
    if (kind === 'cleanup') L.push(`Chosen hook (leave unchanged): ${p.hook || '(none)'}`, `Text to clean up:\n${p.caption || ''}`, 'Return the cleaned text in "text" and the pattern names you changed in "changes".');
    if (kind === 'review') L.push(`Chosen hook: ${p.hook || '(none)'}`, `Caption:\n${p.caption || '(empty)'}`, p.slides?.length ? `Slides:\n${p.slides.map((x, i) => `${i + 1}. ${x.title}${x.body ? ` / ${x.body}` : ''}`).join('\n')}` : '', 'Check, do not rewrite.');
    if (kind === 'slides') L.push(`Chosen hook (cover slide, unchanged): ${p.hook || '(none chosen yet)'}`, `Caption (for the proof and the ending): ${p.caption || '(empty)'}`, 'Write the text per slide, 5 to 8 slides. Text only: the user designs the slides elsewhere.');
    return L.filter(Boolean).join('\n');
  }

  async function viaApi(kind, input, thumbPath) {
    let Anthropic;
    try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); }
    catch { throw new Error('The Anthropic SDK is not installed. Run "npm install" in the Content OS folder.'); }
    const client = new Anthropic({ apiKey: apiKey() });
    const content = [];
    const img = TASKS[kind].image && thumbPath && readImage(thumbPath);
    if (img) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } });
    content.push({ type: 'text', text: userText(kind, input) });
    const res = await client.beta.messages.create({
      model: config().model || 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMAS[kind] } },
      system: system(kind),
      messages: [{ role: 'user', content }],
    });
    if (res.stop_reason === 'refusal') throw new Error('Claude declined this request.');
    return JSON.parse(res.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
  }

  function cc(prompt, { tools = false, timeout = 240000 } = {}) {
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
  async function viaClaudeCode(kind, input, mediaPath) {
    const useImg = TASKS[kind].image && mediaPath && input.kind === 'image';
    const prompt = [
      system(kind), '# Task', userText(kind, input),
      useImg ? `The image for this post is at: ${mediaPath} (read it with the Read tool).` : '',
      `Reply with JSON only, matching this schema: ${JSON.stringify(SCHEMAS[kind])}`,
    ].filter(Boolean).join('\n\n');
    const { out, err, code } = await cc(prompt, { tools: useImg });
    const m = out.match(/\{[\s\S]*\}/);
    if (!m) throw new Error(`Claude Code returned no JSON${code ? ` (exit ${code})` : ''}. ${err.slice(0, 300)}`);
    try { return JSON.parse(m[0]); } catch { throw new Error('Claude Code returned invalid JSON.'); }
  }
  const readImage = (p) => { try { return fs.readFileSync(p).toString('base64'); } catch { return null; } };

  // last safety net: no em-dashes in anything that comes back
  const clean = (v) => typeof v === 'string' ? v.replace(/\s*\u2014\s*/g, ', ') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;

  async function run(kind, input, { thumbPath, mediaPath } = {}) {
    if (!TASKS[kind]) throw new Error(`Unknown task: ${kind}`);
    const st = status();
    if (st.provider === 'none') { const e = new Error('No AI connected.'); e.code = 'NO_AI'; throw e; }
    // a task whose skill is not installed does not run on hidden rules: it stays empty until a pack adds the skill
    if (TASKS[kind].skill && !skill(TASKS[kind].skill)) { const e = new Error(PACK_TEXT); e.code = 'NO_SKILL'; e.skill = TASKS[kind].skill; throw e; }
    const out = clean(st.provider === 'api' ? await viaApi(kind, input, thumbPath) : await viaClaudeCode(kind, input, mediaPath));
    if (TASKS[kind].skill && playbook) playbook.markUsed(TASKS[kind].skill);
    if (kind === 'hooks') { const hooks = (out.hooks || []).slice(0, 8); const pick = Number.isInteger(out.pick) && out.pick >= 0 && out.pick < hooks.length ? out.pick : 0; return { provider: st.provider, hooks: hooks.map((h, i) => ({ type: h.type, text: h.text, pick: i === pick })) }; }
    return { provider: st.provider, ...out };
  }

  // connection check for the setup wizard and Settings: one tiny request, no content
  async function check() {
    const st = status(), t0 = Date.now();
    if (st.provider === 'none') return { ok: false, provider: 'none', error: 'No AI connected. Add an API key, or install Claude Code and sign in.' };
    try {
      if (st.provider === 'api') {
        let Anthropic;
        try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); } catch { throw new Error('The Anthropic SDK is not installed. Run "npm install" in the Content OS folder.'); }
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
