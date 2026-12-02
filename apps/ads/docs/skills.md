# Skills

> In Founder AI OS only `static-html-overlay` and `make-ad-basic` come with the base install. The other skills on this page come with an agent pack; without it the app shows those tasks as off, with one line that says why.

The skills are the rules Claude follows, in plain language. Ads OS reads them on every request, so an edit applies
right away. In Claude Code you can use them directly: ask Claude Code to follow a skill.

| Skill | Used by | What it does |
|---|---|---|
| `brand-research` | Brand, Read site | turns the text of your site into voice, offer, products, audience and proof |
| `concept-matrix` | Briefs, Write briefs | avatars by angles into briefs, each with a hypothesis |
| `hook-craft` | briefs and hooks | how a hook stops a scroll, and the checks every hook passes |
| `ad-copy` | Hook options | headline, subtext and CTA options for one brief |
| `cleanup` | Clean up copy | removes AI-sounding phrases and em-dashes, keeps every claim |
| `image-prompt-builder` | Write image prompt | one prompt per image model, always without text in the image |
| `static-html-overlay` | Let Claude choose the layout, Claude Code | the layout rules and how to write `ad.json` |
| `vision-qc` | Ask Claude to look | the visual check of a finished ad |
| `make-ad` | Claude Code | the whole route from idea to an editable ad in `ads/` |

## Working from Claude Code

Open the `ads-os` folder in Claude Code. Ask for ads in your own words. Claude Code follows `skills/make-ad`:

1. reads your brand in `intelligence/`;
2. writes the brief and copy;
3. writes the image prompt, and makes the photo with your key (after asking) or asks you to drop it in `inbox/`;
4. writes `ad.json` with the layers;
5. runs `node tools/check-ad.mjs` on the ad.

The ad appears on the Board within a few seconds. The format: [ad-format.md](ad-format.md).
