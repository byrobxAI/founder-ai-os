# Changelog

## 1.2.2 (2026-12-02)

- Language check in CI: the repository is English only.
- One version heading per release in this changelog.

## 1.2.1 (2026-12-02)

- Agent packs: a folder in `packs/` only counts for this app when its `pack.json` names the app under
  `modules` (or has no `modules`). Two packs with a skill of the same name for different apps no longer clash.
  Folders whose name starts with `_` or `.` are skipped.

## 1.2.0 (2026-12-01)

Workspace look, same as Content OS.

- White cards with a hairline on warm paper, smaller corners, calmer shadows.
- Each screen opens with a large line icon, a serif italic title, a lead line and the date.
- New line icons in the sidebar and headers. Status pills are soft fills without an outline.
- Light stays the default, dark is the switch. Exports do not change.
- Agent packs: skills are looked up in `packs/<name>/skills/` first (`packsPath`, one folder or a list), then in
  `skills/`. A task whose skill is not installed does not run on hidden rules: it says in one line that it comes with
  an agent pack.
- A `brand.json` written by hand with colours as objects (`{ "hex": ... }`) no longer leaves the board empty.

## 1.1.0 (2026-12-01)

Dark theme on every screen. Tested on macOS (clean install). Not yet tested: Windows, the Claude API key route, and
generating photos with an OpenAI or Google key.

- Dark theme finished on every screen: setup, Board (Wall and Row), the editor, the brief panel, Briefs, Brand, Tests,
  Settings and the demo bar. Light stays the default. The board canvas goes dark too, so the ads stand out.
- Three ways to switch: the **Light / Dark** row at the bottom of the sidebar, **Appearance** in Settings, and the
  shortcut **Shift + D** (not while typing in a field). The choice is remembered in this browser and is applied before
  the page draws, so it never flashes light first. Without a choice the app is light, also when your computer is set
  to dark.
- Exports never follow the theme: a PNG or zip looks the same whether you work in light or dark.
- Contrast checked in both themes: text at least 4.5 to 1, field outlines and matrix cells at least 3 to 1. Status
  pills (Live, Winner, Fix) have their own colours per theme. Scrollbars follow the theme.
- On a phone the top bar keeps only the theme switch.

## 1.0.0 (2026-12-01)

First release. Tested on macOS (clean install, Claude Code route, import route). Not yet tested: Windows, the
Claude API key route, and generating photos with an OpenAI or Google key.

- Board: every ad as a row, brief on the left and its formats next to it, in three fixed views: Wall (every ad fits the
  window, scroll up and down only when it must), Row (one ad large, arrow keys for the previous or next, Esc back) and
  Ad (the editor). Large boards draw small pictures first and switch to the live view in the Row view. Filters for
  round, status and angle, search. Refreshes on its own when files in `ads/` change.
- Editor: edit text in place, drag, resize and snap layers, swap the photo, set the focus point, brand colours and
  fonts, layers with hide and lock, five layout presets, light or dark text, undo and redo, save versions.
- Export: PNG per format and all formats as a zip, drawn from the same layout as the editor. Copies go to the ad's
  `exports/` folder.
- Briefs: concept matrix of avatars by angles by formats, written by Claude. Every brief with a hypothesis, a hook,
  subtext, a call to action and a visual direction. Hook options and Clean up copy per brief.
- Brand: read a website for colours, fonts, logos and product images, and let Claude write the voice, offer,
  products and audience into `intelligence/`. Everything editable, uploads for logos, product images and fonts.
- Images: three routes, none is the default. OpenAI gpt-image or Google Nano Banana with your own key (Ads OS asks
  before every request), or import: **Copy image prompt**, then drop the image on the ad or in its `inbox/` folder.
  The image prompt is written per model and always asks for a photo without text.
- Checks: measured contrast under every text layer, text fit, minimum size, safe zone, missing photo, em-dashes.
  **Ask Claude to look** adds a visual check (product, text in the photo, readability, copy).
- Tests: status per ad (draft, approved, live, winner, stopped) with a count per status.
- Claude Code as the engine: `skills/make-ad`, `tools/generate-image.mjs` and `tools/check-ad.mjs`. Ads written to
  `ads/` appear on the Board.
- Nine skills in plain language. Light by default, dark as a switch. Two fonts included (Hanken Grotesk and
  Newsreader italic, SIL Open Font License).
