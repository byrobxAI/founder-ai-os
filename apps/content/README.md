# Content OS

by byrobxAI · version 1.3.0

Content OS plans one month of social content on your own computer. You drag in a month of photos and videos,
they gather in a floating orb, and each one flies to a day in your calendar. Open days get ideas from Claude.
Then you write the month in one order: hooks first, you pick one, then the caption, and for carousels the text
per slide. You check the spread over your content pillars and approve every post yourself.

It runs locally: a small server on your computer and a page in your browser. Your files stay on your computer.
Nothing is posted anywhere.

## What you get

| Part | What it does | Docs |
|---|---|---|
| Setup | Five short steps on first start: account, pillars, channels and days, connect Claude with a check | [docs/setup-wizard.md](docs/setup-wizard.md) |
| Plan: Upload Bay | Drag in photos and videos. Each item gets a thumbnail and a posting day. Exact duplicates are set aside | [docs/upload-bay.md](docs/upload-bay.md) |
| Plan: Calendar | A month view of your posts. Drag to move. Ideas from Claude for open posting days | [docs/calendar.md](docs/calendar.md) |
| Write | The month in batches: hooks, pick a hook, captions, slide text | [docs/write.md](docs/write.md) |
| Hooks and captions | Per post: five hooks with Claude's pick starred, the caption below your chosen hook, clean up, check | [docs/hooks-and-captions.md](docs/hooks-and-captions.md) |
| Slide text | For carousels: the text per slide, to copy or export as a brief for your design tool | [docs/slide-text.md](docs/slide-text.md) |
| Approve | One queue: hooks to pick, posts ready for approval. Approve or send back | [docs/approval.md](docs/approval.md) |
| Mix | How the month is spread over your pillars, formats and channels | [docs/pillar-mix.md](docs/pillar-mix.md) |
| Settings | Appearance (light or dark), account, pillars, channels, posting days, AI | [docs/settings.md](docs/settings.md) |
| Playbook | What Claude knows (seven context files: pillars, tone of voice, audience, hooks, calls to action, do's and don'ts, channels) and what it can do (the skills). Status per file, edit in the app, or let Claude draft a missing file from your answers | [docs/playbook.md](docs/playbook.md) |
| Skills | Six plain-language writing rules Claude follows. Edit them, or use them on their own in Claude Code | [docs/hooks-and-captions.md](docs/hooks-and-captions.md) |

## What it does not do

- It does not publish or schedule posts. Approved posts stay in your calendar, marked approved.
- It does not design or render images, carousels or videos. You attach your own file to each post.
- It does not invent text. Without an AI connection the fields stay empty, and you type your own.

## What you need

- A Mac or a Windows PC. Tested on macOS. Windows is supported by the start file but not yet tested.
- Node.js 20 or newer (free, one installer).
- A Claude subscription with Claude Code, **or** your own Anthropic API key. Without either, everything works
  except the writing.

Step by step: **[SETUP.md](SETUP.md)**.

## Quick start (if you have used a terminal before)

```bash
npm install      # once, needed for the API key route
npm start        # then open http://localhost:4790
```

Or double-click `Start Content OS.command` (Mac) or `Start Content OS.bat` (Windows).

## Folder layout

| Path | What |
|---|---|
| `server.mjs` | The local server. Listens on `127.0.0.1` only |
| `lib/ai.mjs` | The Claude connection: API key or Claude Code |
| `web/` | The app in your browser, with its two fonts in `web/fonts/` |
| `kit/` | The interface components and styles |
| `config/` | Default settings (`content-os.config.json`) |
| `skills/` | Base writing rules: `hook-writer` and `caption-writer`. An agent pack adds more skills in `packs/` |
| `context/` | Your context files, plus your own docs in `context/docs/`. Fill these in, see [docs/playbook.md](docs/playbook.md) |
| `playbook.json` | Which context files exist and which skill reads which file |
| `examples/` | The same files for the demo company, as a model (a made-up company) |
| `data/` | Created on first start. Your uploads, thumbnails, plan, briefs and settings. Back this folder up |

## License

MIT, see `LICENSE` in the root folder of Founder AI OS. Third-party parts: `NOTICE.md` in the root folder. Changes per version: [CHANGELOG.md](CHANGELOG.md).
