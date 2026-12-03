---
name: process
description: Bundles raw notes on one topic into a proposal for the memory (synthesize and connect). Creates or changes a knowledge page in knowledge/<domain>/ or a wiki page (client, person, project, process), with sources, wikilinks and a conflict check against governance/source-authority.md. Never writes straight into the memory, always to proposals/. Trigger on '/process', 'process the raw notes', 'turn this into knowledge', 'update the client page', 'bundle the notes about'.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /process

From raw to candidate truth. It always ends with a proposal that the owner approves with `/approve`.

## Steps

### 1. Gather
Search `raw/` (and `wiki/Meetings/`) for the topic: title, `domain:`, names mentioned and content.
qmd available: use keyword plus semantic search. Show the list and ask if it is complete.

### 2. Decide the target
What should go into the memory?

| Topic | Target | Template |
|---|---|---|
| Knowledge about a theme | `knowledge/<domain>/<topic>.md` | `knowledge.md` |
| Client | `wiki/Clients/<name>.md` | `client.md` |
| Colleague | `wiki/People/<name>.md` | `person.md` |
| Project | `wiki/Projects/<name>.md` | `project.md` |
| Way of working | `wiki/Processes/<name>.md` | `process.md` |

Does the target already exist? Then it becomes a change, not a new page.

### 3. Compare with what is there
Read the existing page and everything that links to it. For each claim, decide: new, confirms, or
contradicts.

### 4. Settle contradictions by the rules
Read `governance/source-authority.md`. If a rule settles it: follow that rule and name it in the
proposal. No rule: set `conflict: true`, name both sources under `## Conflicts` and leave the choice
to the owner. Never choose yourself.

### 5. Synthesize
Not a summary per note. One page that:
- answers the core question ("what do we know about X and what do we do with it")
- names the source of each claim as a wikilink
- writes every proper name as a wikilink (connect)
- does not repeat decisions but links to them
- takes the `access` level of the strictest source

### 6. Write the proposal
`proposals/YYYY-MM-DD-<topic>.md` from `templates/proposal.md`:
- `target`, `action` (new or change), `owner` from `governance/owners.md`
- for new: the full page with frontmatter, `status: current`, `verified` empty (`/approve` fills it)
- for change: for each part, what it was and what it becomes

Show the proposal and say who the owner is.

### 7. Mark the sources
Set `processed: true` in the raw notes you used. Move nothing.

## Never
- Write directly in `knowledge/` or `wiki/`.
- Include a claim without a source.
- Settle a conflict without a rule from `source-authority.md`.
- Put confidential content in a page with a lower access level.
