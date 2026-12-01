---
name: static-html-overlay
description: Lays the words, button and logo over a photo without text and writes the result as ad.json for Ads OS. Chooses a layout preset in the app, or writes the full layer list in Claude Code. Keeps text inside the safe zone, readable, and off the product.
---

# static-html-overlay

Ads OS reads this file when it asks Claude to choose a layout for a photo. In Claude Code you use it to write
`ad.json` yourself (format: `docs/ad-format.md`). The app then shows the ad on the Board and you can edit every
layer.

## In the app: choose a preset

You receive the brief, the format and the photo. Look at the photo and return:

- `preset`: where the text goes.
  - `bottom-stack`: headline, subtext and button at the bottom, a fade behind them. For photos with the product in
    the upper half.
  - `top-stack`: text at the top, fade from the top. For photos with the product in the lower half.
  - `center-card`: text on a card at the bottom. For busy photos where a fade is not enough.
  - `split-top`: a solid panel on top with the text, the photo below. For photos with no calm area at all.
  - `side-left`: a column on the left with a fade. For photos with the product on the right.
- `theme`: `light-text` (white text on a dark fade) or `dark-text` (dark text on a light fade). Pick what contrasts
  with the calm area of the photo.
- `reason`: one sentence.

## The layout rules

1. **Scale.** The headline is about 8.5 percent of the canvas width (about 92 px on 1080). In a narrow column it is
   shorter, not smaller. The subtext is about 40 percent of the headline size, never under 34 px.
2. **Order.** Headline, then subtext, then the button, with clear space between them. A button is about 88 px high
   with rounded ends.
3. **Safe zone.** Every word, button and logo stays inside the safe zone: 60 px from every edge for 4:5 and 1:1;
   250 px from the top, 340 px from the bottom and 65 px from the sides for 9:16.
4. **Never over the product.** Text, button and badges never cover the product or a face.
5. **Readable.** Text needs at least 3:1 contrast with what is behind it, everywhere under the letters. Use a fade
   (a gradient shape) or a card when the photo is busy.
6. **Brand.** Colours and font from the brand files. The button uses the main brand colour, with white or dark text,
   whichever contrasts more.
7. **Logo.** Small, in a corner inside the safe zone. Leave it out when the product already shows the brand clearly.

## In Claude Code: write ad.json

For each format in the brief, write one variant with these layers (ids as shown, so the app's layout tools
recognise them):

| id | type | role | notes |
|---|---|---|---|
| `photo` | image | background | full canvas, `fit: "cover"`, `src: "images/<file>"` |
| `fade` | shape | | gradient behind the text, for example `{ "type": "linear", "angle": 180, "stops": [["#14110E00", 0], ["#14110ECC", 1]] }` |
| `headline` | text | headline | `maxLines: 3`, `fit: "shrink"` |
| `subhead` | text | subhead | |
| `cta` | badge | cta | `radius` half the height |
| `logo` | logo | | `src: "brand:assets/logos/<file>"`, `fit: "contain"` |

Then:

1. Set `$schema` to `"ads-os/ad@1"`, `rev` to 1 (or one higher than the file on disk), `status` to `"draft"`.
2. Run `node tools/check-ad.mjs ads/<round>/<concept>` and fix what it reports.
3. Tell the user to open the Board and press **Check** in the editor: that measures contrast, text fit and the safe
   zone on the real pixels.

No text in the photo, no em-dashes in any text layer.
