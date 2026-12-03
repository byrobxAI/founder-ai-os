---
name: make-ad-basic
description: Basic route of Founder AI OS for one ad in Claude Code. One concept from brief to an editable ad.json on the Ads board, with one hook and the check. Use it when the user asks Claude Code to make an ad and no ads pack is installed.
---

# make-ad-basic

The Ads app is the board and editor; Claude Code is the engine. This basic route makes **one** ad per run. Read
`apps/ads/docs/ad-format.md` once before you start. Paths below are from the root folder: the
app's code is in `apps/ads/`, your ads and brand data are in `ads/`.

## Steps

1. **Brand.** Read `ads/intelligence/brand.json` and the files next to it. Empty: ask the user for the website and the
   offer in one line. Do not guess.
2. **Brief.** Write three lines: who it is for, the one thing the ad says, the action you want.
3. **Hook.** Write one headline under 8 words and one supporting line under 14 words. No made-up figures; use
   `[X]` where a fact is missing.
4. **Image.** Ask the user which route: their own key (OpenAI or Google, see `apps/ads/docs/image-models.md`) or import (they
   drop a photo in the `inbox/` folder of the ad, `ads/<round>/<ad-id>/inbox/`). There is no default. Ask for a photo without text in it.
5. **Layout.** Follow `apps/ads/skills/static-html-overlay` to pick a layout and write `ads/<round>/<ad-id>/ad.json`.
6. **Check.** Run `node apps/ads/tools/check-ad.mjs ads/<round>/<ad-id>` and fix what it reports (safe zone, contrast, text
   in the image).
7. **Report.** The path of the ad, what the check said, and what the user still has to decide.

## Never

Upload, publish or buy anything. Spend on image generation without the user's yes. Invent claims.
