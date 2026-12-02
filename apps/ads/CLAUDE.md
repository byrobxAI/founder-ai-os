# Ads OS: notes for Claude Code

This folder is Ads OS (by byrobxAI): a local board and editor for static ads. Read `README.md` for what it does and
`SETUP.md` for setup. Claude Code is the engine: you write ads into `ads/`, the app shows them and lets the user
edit, check and export them.

## Start

```bash
npm install   # once; only the Claude API key route needs it
npm start     # http://localhost:4800 (another port: PORT=4801 npm start)
```

Node 20 or newer.

## Making ads

- Follow `skills/make-ad-basic` (one ad per run), or the route of an installed ads pack.
- The format is in `docs/ad-format.md`. Every ad is `ads/<round>/<concept>/` with `brief.md`, `ad.json` and
  `images/`. Raise `rev` in `ad.json` every time you write it.
- Photo with the user's own key: `node tools/generate-image.mjs --round <round> --concept <folder> --ratio 4:5
  --provider openai|google --prompt-file <file>`. The provider bills the user per image: ask first, run one format
  first. Without a key: give the user the prompt and ask them to save the image in the ad's `inbox/` folder.
- Check every ad you write: `node tools/check-ad.mjs ads/<round>/<concept>`.
- The brand is in `intelligence/` (`brand.json`, `voice.md`, `offer.md`, `products.md`, `audience.md`, `assets/`).
  If it is empty, ask the user to use **Read site** on the Brand screen.

## Helping the user

- **Setup problems:** follow the Troubleshooting table in `SETUP.md`.
- **Skills:** the base skills in `skills/` (`static-html-overlay`, `make-ad-basic`); a task without its skill stays off and says so, until a pack adds the skill. Ads OS reads them on every request; edits apply right away.
- **Settings:** in the app under Settings, saved in `data/config.local.json`. Defaults in
  `config/ads-os.config.json`. Keys in `data/settings.local.json`.

## Rules

- No text in the photo. Every word is a text or badge layer.
- Never invent numbers, reviews, prices, discounts, awards or quotes. Ask.
- No em-dashes in ad copy.
- Ads OS never publishes. Keep it that way.
- The server listens on 127.0.0.1 only. Do not change that.
- Never delete in `ads/` or `intelligence/`. Archive: move to the `_archive/` folder next to it.
