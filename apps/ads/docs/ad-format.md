# The ad format (`ads/` and `ad.json`)

Every ad in Ads OS lives in one folder on disk. The app reads that folder, and anything else can write to it: a
skill, a Claude Code session, a script. If a folder follows this page, it shows up on the Board (press **Refresh**,
or wait a few seconds: the Board checks for changes on its own).

Format version: **1** (`"$schema": "ads-os/ad@1"`).

## Folders

```
<workspace>/
  ads/
    <round>/                     for example round-01
      <concept>/                 for example c001-morning-rush
        brief.md                 the brief: who, which angle, hypothesis, hook (required)
        ad.json                  the design: canvas sizes and layers per format (optional until it is designed)
        images/                  photos without text: generated, uploaded or your own
        inbox/                   drop an image here and it becomes the photo (see below)
        exports/                 finished PNGs (written by Export)
        versions/                saved versions of ad.json (ad.r<rev>.json)
        qc/                      renders used for the AI quality check
  intelligence/                  the brand: see docs/brand.md
```

- `<workspace>` is the Ads OS folder itself, unless `workspace` in `config/ads-os.config.json` points elsewhere.
- **Round** names: lowercase letters, digits and dashes, starting with a letter or digit (`round-01`, `spring-launch`).
- **Concept** folder names: same rule. The app names them `c` + three digits + a short slug (`c004-no-more-spills`),
  numbered per round. Other names work too.
- A concept with only `brief.md` shows as a brief without designs. Add `ad.json` and its formats appear.
- Ads OS never deletes a folder. Things you remove in the app move to an `_archive/` folder next to them.

## brief.md

Front matter between `---` lines (one `key: value` per line), then sections with `##` headings.

```markdown
---
concept: c001
round: round-01
title: Morning rush
avatar: Busy commuter
angle: problem-solution
formats: [4:5, 9:16]
status: draft
created: 2026-12-01
---

## Hypothesis
We believe busy commuters stop for a bottle that does not leak in a bag, because spills are the pain they
already know.

## Hook
Your bag stays dry

## Subtext
A lid that locks with one click

## CTA
Shop now

## Visual direction
Bottle standing on a café table by a window, soft morning light, empty space in the top third.

## Image prompt
(written by the image prompt builder, used to generate the photo)

## Notes
```

| Field | Values |
|---|---|
| `concept` | the concept id, usually the start of the folder name |
| `round` | the round folder name |
| `title` | short working name, for you |
| `avatar` | who the ad is for (free text) |
| `angle` | why it should work, see the list in Settings (free text is fine) |
| `formats` | which formats to design: `4:5`, `9:16`, `1:1` |
| `imageModel` | image route for this ad: `openai` (gpt-image), `google` (Nano Banana) or `import`. Empty: the default from Settings |
| `status` | `draft`, `approved`, `live`, `winner`, `stopped`. If `ad.json` exists, its `status` wins |
| sections | `Hypothesis`, `Hook`, `Subtext`, `CTA`, `Visual direction`, `Image prompt`, `Notes`. Missing sections are empty |

## ad.json

```json
{
  "$schema": "ads-os/ad@1",
  "concept": "c001",
  "round": "round-01",
  "title": "Morning rush",
  "status": "draft",
  "rev": 3,
  "updatedAt": "2026-12-01T10:12:00.000Z",
  "variants": [
    {
      "id": "4x5",
      "ratio": "4:5",
      "width": 1080,
      "height": 1350,
      "background": "#F4EFE6",
      "layers": [
        { "id": "photo", "type": "image", "name": "Photo", "x": 0, "y": 0, "w": 1080, "h": 1350, "z": 0,
          "src": "images/base-4x5.png", "fit": "cover", "focus": [0.5, 0.5] },
        { "id": "fade", "type": "shape", "name": "Fade", "x": 0, "y": 700, "w": 1080, "h": 650, "z": 5,
          "shape": "rect", "fill": { "type": "linear", "angle": 180, "stops": [["#00000000", 0], ["#000000B3", 1]] } },
        { "id": "headline", "type": "text", "role": "headline", "name": "Headline", "x": 72, "y": 930, "w": 936, "z": 10,
          "text": "Your bag stays dry", "color": "#FFFFFF", "align": "left", "maxLines": 3,
          "font": { "family": "Hanken Grotesk", "weight": 700, "style": "normal", "size": 96,
                    "lineHeight": 1.04, "letterSpacing": -1.5, "transform": "none" } },
        { "id": "cta", "type": "badge", "role": "cta", "name": "CTA", "x": 72, "y": 1190, "w": 320, "h": 88, "z": 12,
          "text": "Shop now", "fill": "#2F5A46", "color": "#FFFFFF", "radius": 44,
          "font": { "family": "Hanken Grotesk", "weight": 600, "size": 34 } },
        { "id": "logo", "type": "logo", "name": "Logo", "x": 852, "y": 72, "w": 156, "h": 60, "z": 20,
          "src": "brand:assets/logos/logo.png", "fit": "contain" }
      ],
      "qc": { "verdict": "PASS", "checkedAt": "2026-12-01T10:13:00.000Z", "items": [] }
    }
  ],
  "notes": ""
}
```

### Top level

| Key | Required | Meaning |
|---|---|---|
| `$schema` | yes | always `"ads-os/ad@1"` for this version |
| `concept`, `round` | yes | same as the folder names |
| `title` | no | copied from the brief |
| `status` | no | `draft` (default), `approved`, `live`, `winner`, `stopped` |
| `rev` | yes | revision number, starts at 1. Ads OS raises it on every save. If you write the file yourself, raise it too: the editor uses it to see that the file changed on disk |
| `updatedAt` | no | ISO time of the last save |
| `variants` | yes | one entry per format |
| `sample` | no | `true` for sample ads (the Board labels them) |
| `notes` | no | free text |

### Variant

| Key | Meaning |
|---|---|
| `id` | `4x5`, `9x16` or `1x1` (the ratio with an `x`) |
| `ratio` | `4:5`, `9:16` or `1:1` |
| `width`, `height` | canvas size in pixels. Standard: 1080 x 1350, 1080 x 1920, 1080 x 1080 |
| `background` | colour behind all layers |
| `layers` | the layers, see below |
| `imageModel` | image route for this format, overrides the brief: `openai`, `google` or `import` |
| `preset`, `theme` | the layout preset and text colour the app used (optional) |
| `qc` | result of the last quality check (written by the app) |

### Layers

All positions and sizes are in canvas pixels, from the top left corner. Layers are drawn from low `z` to high `z`
(same `z`: order in the list).

Common keys:

| Key | Meaning |
|---|---|
| `id` | unique within the variant |
| `type` | `image`, `text`, `logo`, `shape` or `badge` |
| `name` | label in the layer list (optional) |
| `x`, `y`, `w`, `h` | box. For `text`, `h` may be left out: the height follows the text |
| `z` | stacking order (integer) |
| `opacity` | 0 to 1, default 1 |
| `hidden` | `true` hides the layer (it stays in the file) |
| `locked` | `true` stops it from being dragged in the editor |
| `role` | optional meaning: `headline`, `subhead`, `cta`, `body`, `offer`, `proof`, `disclaimer`, `background` |

Per type:

| Type | Keys |
|---|---|
| `image` | `src` (see Paths), `fit`: `cover` (default) or `contain`, `focus`: `[x, y]` from 0 to 1 (which part stays in view with `cover`), `radius` |
| `logo` | `src`, `fit` (default `contain`) |
| `text` | `text` (use `\n` for a line break), `font`, `color`, `align`: `left`, `center`, `right`, `maxLines`, optional `fill` (a box colour behind the text), `padding`, `radius`, `fit`: `"shrink"` makes the font smaller until the text fits `maxLines` and `h` |
| `badge` | a pill, sticker or button with centred text: `text`, `font`, `color`, `fill`, `radius`, `stroke` (colour), `strokeWidth`. The text shrinks to fit the box. A CTA button is a badge with `role: "cta"` |
| `shape` | `shape`: `rect` or `ellipse`, `fill`, `radius`, `stroke`, `strokeWidth` |

`font`:

| Key | Default | Meaning |
|---|---|---|
| `family` | `Hanken Grotesk` | any font in the Brand screen, the two included fonts (`Hanken Grotesk`, `Newsreader`), or a system font (`Georgia`, `Helvetica`, `Arial`) |
| `weight` | 400 | 100 to 900 |
| `style` | `normal` | `normal` or `italic` |
| `size` | 48 | in canvas pixels |
| `lineHeight` | 1.15 | multiple of the size |
| `letterSpacing` | 0 | in canvas pixels |
| `transform` | `none` | `none` or `uppercase` |

Colours: `#RRGGBB` or `#RRGGBBAA`. A `fill` can also be a gradient:
`{ "type": "linear", "angle": 180, "stops": [["#00000000", 0], ["#000000B3", 1]] }` (angle in degrees, 180 = top to
bottom).

### Paths

| `src` starts with | Points to |
|---|---|
| nothing (`images/base-4x5.png`) | a file inside the concept folder |
| `brand:` (`brand:assets/logos/logo.png`) | a file inside `intelligence/` |

Paths never leave these two folders. PNG, JPG, WEBP and SVG work.

## The inbox

Made an image in the ChatGPT or Gemini app? Save it in `ads/<round>/<concept>/inbox/`. The next time the Board
looks at the folder (within a few seconds), the image moves to `images/` and becomes the photo:

- a file name containing `4x5`, `9x16` or `1x1` goes to that format;
- any other name fills every format that has no photo yet;
- without `ad.json` the image only moves to `images/`, and **Build ad** uses it.

You can also drop an image straight on the canvas in the editor.

## Rules that keep ads editable

1. **No text in the photo.** Every word on an ad is a `text` or `badge` layer. Image prompts ask for no text,
   letters, logos or watermarks.
2. **One photo per format** is normal (`images/base-4x5.png`, `images/base-9x16.png`), but one photo for both
   works: `focus` decides what stays in view.
3. **Safe zones.** Keep text and buttons inside the safe zone of the format. Standard values (in `config/ads-os.config.json`):
   4:5 and 1:1 keep 60 px free on every side; 9:16 keeps 250 px free at the top, 340 px at the bottom and 65 px at
   the sides, where the app interface of the platform covers the ad.
4. **Raise `rev`** when you write `ad.json` from outside the app.

## Writing an ad from Claude Code

1. Make the folder `ads/<round>/<concept>/` and write `brief.md`.
2. Put the photo in `images/`.
3. Write `ad.json` with one variant per format (the skill `static-html-overlay` in `skills/` describes the
   layout rules).
4. Open the Board in Ads OS: the ad is there. Edit it, check it, export it.
