# Ads OS

by byrobxAI · version 1.2.0

Ads OS is one board for every static ad you make. Each ad is a row: the brief on the left (who it is for, the angle,
the hypothesis, the hook), then the 4:5 and 9:16 versions next to it. Every ad is a photo without text, with the
headline, subtext, button and logo as separate layers on top. Click an ad and you edit it: change a word, drag the
headline, swap the photo, pick brand colours. Then check it and export PNG files.

Claude does the writing: the brand from your website, a matrix of briefs, hooks, image prompts and the layout. You
can work from the app, or from Claude Code: everything Claude Code writes into the `ads/` folder shows up on the
Board, ready to edit.

It runs locally: a small server on your computer and a page in your browser. Your files stay on your computer.
Nothing is published anywhere.

## What you get

| Part | What it does | Docs |
|---|---|---|
| Setup | Three short steps on first start: welcome, how you make photos, your brand | [docs/setup-wizard.md](docs/setup-wizard.md) |
| Board | All ads on one wall, one ad large in the Row view, filters for round, status and angle. Refreshes on its own when files change | [docs/board.md](docs/board.md) |
| Editor | Edit text in place, drag and resize layers, swap the photo, brand colours and fonts, undo, versions, export PNG per format or all as a zip | [docs/editor.md](docs/editor.md) |
| Briefs | A concept matrix: avatar by angle by format. Every brief has a hypothesis and a hook | [docs/briefs.md](docs/briefs.md) |
| Brand | Paste your web address. Ads OS reads colours, fonts, logos and product images, and Claude writes your voice, offer, products and audience. Everything stays editable | [docs/brand.md](docs/brand.md) |
| Images | Three routes for the photo: OpenAI gpt-image or Google Nano Banana with your own key, or import an image you made elsewhere. Never text in the photo | [docs/image-models.md](docs/image-models.md) |
| Checks | Measured checks (contrast under every letter, text fit, safe zone, size) and a visual check by Claude | [docs/checks.md](docs/checks.md) |
| Tests | Every ad with its status: draft, approved, live, winner, stopped | [docs/tests.md](docs/tests.md) |
| Settings | Claude connection, image route and keys, formats and safe zones. Appearance: light or dark (also the sidebar switch, or Shift + D) | [docs/settings.md](docs/settings.md) |
| Skills | Nine plain-language skills Claude follows. Edit them, or use them in Claude Code | [docs/skills.md](docs/skills.md) |
| Ad format | How an ad is stored on disk, so any tool can write one | [docs/ad-format.md](docs/ad-format.md) |

## What it does not do

- It does not publish ads or connect to an ad account. You export PNG files and upload them yourself.
- It does not show results such as spend or clicks. The Tests screen tracks status only.
- It does not put text inside a photo. Every word is a layer you can change.
- It does not invent text. Without an AI connection the fields stay empty, and you type your own.

## What you need

- A Mac or a Windows PC. Tested on macOS. Windows is supported by the start file but not yet tested.
- Node.js 20 or newer (free, one installer).
- A Claude subscription with Claude Code, **or** your own Anthropic API key. Without either, everything works
  except the writing.
- For generated photos: your own OpenAI or Google Gemini API key. Without one, you import images you made in the
  ChatGPT or Gemini app, or your own photos.

Step by step: **[SETUP.md](SETUP.md)**.

## Quick start (if you have used a terminal before)

```bash
npm install      # once, needed for the API key route
npm start        # then open http://localhost:4800
```

Or double-click `Start Ads OS.command` (Mac) or `Start Ads OS.bat` (Windows).

## Folder layout

| Path | What |
|---|---|
| `server.mjs` | The local server. Listens on `127.0.0.1` only |
| `lib/` | Ads on disk, the Claude connection, the image routes, reading a website |
| `web/` | The app in your browser, with its two fonts in `web/fonts/` |
| `kit/` | The interface components and styles |
| `tools/` | `generate-image.mjs` (a photo from the command line) and `check-ad.mjs` (validate an ad) |
| `config/` | Default settings (`ads-os.config.json`) |
| `skills/` | Base skills `static-html-overlay` and `make-ad-basic`. An agent pack adds more skills |
| `ads/` | Your ads: one folder per round, one folder per ad. Back this folder up |
| `intelligence/` | Your brand: colours, fonts, logos, product images, voice, offer. Back this folder up |
| `data/` | Created on first start. Your settings and keys |

## License

MIT, see `LICENSE` in the root folder of Founder AI OS. Third-party parts: `NOTICE.md` in the root folder. Changes per version: [CHANGELOG.md](CHANGELOG.md).
