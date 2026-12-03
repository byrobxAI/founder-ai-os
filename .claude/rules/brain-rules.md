---
paths:
  - "brain/**"
---

# Brain rules

These apply to every skill, every agent and every edit by hand.

## The three layers

| Layer | Folder | What the content is |
|---|---|---|
| Raw | `raw/` | Not checked. May be wrong. Never quote it as the truth |
| Proposal | `proposals/` | A candidate truth. Waits for the owner |
| Memory | `knowledge/`, `wiki/` | True, as long as `status: current` and `review-by` has not passed |

You may read anywhere (respecting `access`). You write only in the layer that belongs to the skill.

## Frontmatter

### Every note

```yaml
---
type: raw | knowledge | client | person | project | process | decision | meeting | proposal | check | governance | dashboard | output
date: YYYY-MM-DD          # created
tags: []
---
```

### Every page in `knowledge/` and `wiki/` (except Meetings) adds

```yaml
owner: <name from governance/owners.md>
status: draft | current | superseded | archived
access: public | internal | confidential
sources: ["[[raw/...]]", "https://..."]   # at least one
authority: <source from governance/source-authority.md, if that fact is listed there>
verified: YYYY-MM-DD      # last time the owner said: this is correct
review-by: YYYY-MM-DD     # after this date /check marks the page as out of date
updated: YYYY-MM-DD
```

Default `review-by`: `verified` plus the review period of the domain in `governance/owners.md`
(no period listed = 90 days).

### Raw notes add

```yaml
source-type: document | url | email | meeting | crm | chat | text
source: <url, path or system ID>
author: <if known>
domain: <domain>
access: public | internal | confidential
processed: false
```

### Decisions add

```yaml
id: D-0001
decided-on: YYYY-MM-DD
decided-by: [name]
replaces: "[[D-0000-...]]"     # optional
replaced-by:                   # filled in when a newer decision replaces this one
```

## Fixed values

Use only the values above for `type`, `status` and `access`. Need a new value? Add it here first,
through a proposal. That keeps filters and `/check` reliable.

## File names

- Kebab-case, lower case, no spaces, at most 80 characters.
- `raw/`: a **statement** as the title. `client-wants-monthly-report-instead-of-weekly.md`,
  not `client-feedback.md`.
- `wiki/`: the name of the thing. `acme.md`, `jane-smith.md`, `follow-up-on-quotes.md`.
- `wiki/Decisions/`: `D-0001-<topic>.md`, numbered in order.
- `wiki/Meetings/`, `proposals/`, `governance/checks/`: `YYYY-MM-DD-<topic>.md`.

## Links

- Every page in `knowledge/` and `wiki/` links to at least one source and one other page.
- Proper names (client, person, project, process) are wikilinks, not plain text. If the page does
  not exist yet, link anyway. `/check` reports missing pages.
- Tags for themes that run through everything (`#price`, `#risk`). Links for things.

## Writing rules

- Language and tone follow `knowledge/COMPANY.md` and `knowledge/brand-core/voice.md`. Quotes stay
  in the language of the source.
- No em dashes and no en dashes as punctuation.
- Short sentences. Numbers over adjectives. A date with every number.
- Not sure? Write "unknown" or "according to [[source]]". Never a guess written as a fact.

## What a skill or agent never does

- Delete anything. Archiving (`status: archived`, or moving to `raw/Archive/`) is the most it does.
- Write in `knowledge/` or `wiki/` outside `/approve` (exception: `wiki/Meetings/`, and `/start`
  during setup).
- Add a claim without a source.
- Use content with `access: confidential` in output, another document or another agent, unless the
  user explicitly asks for it.
- Write without showing a preview first, unless the user says "write directly".
