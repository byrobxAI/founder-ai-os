# Checks

Ads OS checks every format in two ways.

## Measured checks (Check, Check all)

These run in your browser, without Claude, in a second:

| Check | FIX when |
|---|---|
| Contrast | the text is too hard to read on the photo below it. Ads OS measures the pixels under every letter and needs at least 3 to 1 (the darkest tenth counts, not the average) |
| Text fit | a text does not fit its box or its maximum lines |
| Size | a text is smaller than 34 pixels on the canvas, too small on a phone |
| Safe zone | a text, button or logo sits where the platform covers the ad |
| Photo | the format has no photo |
| Headline | there is no headline |
| Copy | a text contains an em-dash |

The minimum contrast and size are set under `qc` in `config/ads-os.config.json`. The result is saved with the ad
and shown on the Board.

## Ask Claude to look

In the editor, **Ask Claude to look** sends the rendered ad, the brief and the measured results to Claude, which
checks what a measurement cannot see: is the product right and whole, is there text drawn in the photo, does the ad
read at a glance on a phone, does a word cover the product, does the copy match the brief. One line per check, PASS
or FIX. Claude does not rewrite the ad. The rules are in `skills/vision-qc`.
