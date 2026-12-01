# Briefs

A brief says who an ad is for, why it should work, and what it says. Ads OS keeps one brief per ad, in
`ads/<round>/<ad>/brief.md`.

## The concept matrix

On the **Briefs** screen:

1. Choose or type the **round** (for example `round-01`).
2. Add **avatars**: the people the ads are for, in your own words. Type one and press Enter.
3. Pick **angles**: the reason an ad should work (problem and solution, social proof, offer, curiosity, comparison,
   authority, transformation, product label). Type your own in **Add an angle**.
4. Choose the **formats** and the **image route for these ads**.
5. The matrix shows every avatar by angle. Click the cells you want written (up to 24 at a time).
6. Press **Write briefs**. Claude writes one brief per chosen cell, using your brand files.

Every brief gets:

| Part | What |
|---|---|
| Hypothesis | "We believe [avatar] stops for [this], because [reason]". What the test should prove |
| Hook | the headline on the image, short enough to read in a second |
| Subtext | one supporting line |
| CTA | the button text |
| Visual direction | what the photo shows, and where the empty space for the text is |
| Image prompt | written later by **Write image prompt**, one per image model |

Claude does not invent numbers, reviews, prices or awards. If the brand files do not support a claim, it is left out.

## A single brief

Open a brief from the Board or the Briefs screen to edit it. Buttons:

- **Hook options**: more hooks to choose from.
- **Clean up copy**: removes phrases that sound like AI and em-dashes, keeps every claim.
- **Write image prompt**: one prompt for gpt-image and one for Nano Banana, without text in the image.
- **Image route**: for this ad, or use the default from Settings.
- **Archive**: moves the ad folder to the round's `_archive/` folder. Nothing is deleted.

**New brief** (or **Add brief by hand**) adds an empty brief to fill in yourself.
