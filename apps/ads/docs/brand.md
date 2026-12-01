# Your brand

The Brand screen fills the `intelligence/` folder. Claude reads it for every brief, hook and layout, and the editor
uses its colours, fonts and logos.

## Read your website

Type your web address and press **Read site**. Ads OS:

1. fetches your home page and a few pages linked from it (about, shop, products);
2. collects the colours and fonts used in the stylesheets;
3. saves logo candidates in `intelligence/assets/logos/` and product images in `intelligence/assets/products/`;
4. saves the page text in `intelligence/sources/site.md`;
5. with Claude connected: writes the voice, offer, products, audience and proof into `brand.json` and the Markdown
   files. What Claude could not find on the site is listed as not found, never made up.

## Check and change

Everything on the screen is editable:

| Section | What |
|---|---|
| Identity | brand name, website, one-paragraph summary |
| Colours | brand colours. Add, change or remove. These come first in every colour picker in the editor |
| Font for ads | the default font for new ads. Add your own font files under Font files |
| Voice, offer, products, audience | the Markdown files Claude reads. Write in your own words |
| Logos, Product images | upload more, or archive the ones you do not want |

Press **Save brand** to keep your changes. Archived files go to `intelligence/_archive/`.

## Files

| File | What |
|---|---|
| `brand.json` | name, colours, fonts, voice, offer, products, proof (read by Claude) |
| `voice.md`, `offer.md`, `products.md`, `audience.md` | the same in plain text, for you and Claude |
| `assets/logos/`, `assets/products/` | images |
| `fonts/` | font files you added |
| `sources/site.md` | the text read from your site |
