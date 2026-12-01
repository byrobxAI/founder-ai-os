# Domain: brand-core

The shared base that every project and every AI employee reads: marketing, sales, website, support
and any skill that writes for you. Write it once here. Nobody keeps a private copy.

## Owner

[[{{NAME}}]]. Review every 90 days, or sooner when the offer or prices change.

## What belongs here

Who the company is, what it sells, to whom, how it talks, how it looks, who it competes with and
what proof there is. Nothing that matters to only one project: that goes in the `context/` folder of
that project (keywords, pipeline, sitemap, invoices).

## Files

| File | Content | Read by |
|---|---|---|
| `company.md` | profile, mission, story | every employee |
| `offer.md` | products and services, prices, what makes you different | marketing, sales, website, support, finance |
| `audience.md` | ideal customer, pain, objections, customer language | marketing, sales, website, support |
| `voice.md` | how you talk: rules, words, an example line | everyone who writes |
| `visual-identity.md` | colours, fonts, logo paths | design, social, ads, email, website |
| `market.md` | competitors and alternatives | marketing, sales, strategy |
| `proof/` | cases, reviews, results | marketing, sales, website |

## Rules for this domain

- Projects and skills never write here directly. New knowledge (a case, an objection, customer
  language) becomes a proposal in `proposals/` (template `templates/proposal.md`, `trigger: agent`).
- Prices and numbers always with a date.
- Client names in `proof/` only with the client's permission.
- Never invent proof. An empty proof folder is better than a made-up number.
