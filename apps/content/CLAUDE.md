# Content OS: notes for Claude Code

This folder is Content OS (by byrobxAI): a local app that plans one month of social content. Read `README.md` for
what it does and `SETUP.md` for setup.

## Start

```bash
npm install   # once; only the API key route needs it
npm start     # http://localhost:4790 (another port: PORT=4795 npm start)
```

Node 20 or newer.

## Helping the user

- **Setup problems:** follow the Troubleshooting table in `SETUP.md`.
- **Context files (Playbook):** when asked to fill in the playbook, interview the user and write the files in
  `context/` (`pillars.md`, `tone-of-voice.md`, `audience.md`, `hooks.md`, `cta.md`, `dos-and-donts.md`,
  `channels.md`). `playbook.json` lists the sections per file and which skill reads which file. Replace every
  `[FILL IN ...]`, remove the `_status: skeleton` line. Never invent facts, clients or numbers: ask. A model for the
  demo company is in `examples/demo-company/context/`; never copy its content into the user's files. See `docs/playbook.md`.
- **Account, pillars, channels, posting days:** in the app under Settings (or the setup), saved in
  `data/config.local.json`. Defaults in `config/content-os.config.json`.
- **Writing rules:** the base skills in `skills/`: `hook-writer` and `caption-writer`. Skills of an agent pack in `packs/` come
  first. A task without its skill stays off and says so, until a pack adds the skill. Content OS reads them on every request; edits apply right away.
  You can also use them directly: read the `SKILL.md` and follow it for the user's post.
- **Carousel briefs:** exported slide text is in `data/briefs/` (`.md` to read, `.json` for a design tool).

## Rules

- The user's files stay local. The server listens on 127.0.0.1 only. Do not change that.
- Content OS never publishes, never renders images and never shows made-up text or numbers. Keep it that way.
- The hook gate stays: a caption is written below a hook the user picked.
- User data lives in `data/` (uploads, plan, briefs, settings, API key). Never delete it without asking.
