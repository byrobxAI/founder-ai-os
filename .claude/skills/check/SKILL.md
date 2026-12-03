---
name: check
description: Weekly check (update and verify) of the company brain. Finds out-of-date pages, pages without an owner or source, conflicts between pages, orphans, missing pages, unprocessed sources and open proposals, writes a report per owner to governance/checks/ and makes proposals for what can be fixed. Can run as a routine. Trigger on '/check', 'weekly check', 'how healthy is the brain', 'what is out of date', 'what should I check'.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /check

A brain that nobody maintains starts lying after three months. This skill finds what is no longer
right and puts it in front of the right owner. It changes nothing in the memory itself.

## Checks

| Check | How | Result |
|---|---|---|
| Out of date | `status: current` and `review-by` before today | Per owner a list: "is this still right?" |
| No owner | page in `knowledge/` or `wiki/` (not Meetings) without `owner` | Proposal with the owner from `governance/owners.md` |
| No source | empty `sources` | Note to the owner |
| Conflicts | pages that say different things about the same topic (same client, process, number); decisions older than a page that contradicts them | Proposal with `conflict: true` |
| Superseded but still linked | links to pages with `status: superseded` | Proposal to point the link to the newer page |
| Orphans | pages without incoming or outgoing wikilinks | List |
| Missing pages | wikilinks to pages that do not exist, mentioned 3 times or more | Suggest `/process` |
| Unprocessed sources | `raw/` with `processed: false`, older than 14 days | Per domain, with a `/process` suggestion |
| Open proposals | `proposals/` with `outcome: open`, older than 7 days | Per owner |
| Action items from meetings | `- [ ]` in `wiki/Meetings/` older than 14 days | List per person |
| Frontmatter | fixed values from `.claude/rules/brain-rules.md` not used | List |

## Output

1. Report `governance/checks/YYYY-MM-DD-check.md` from `templates/check.md`: the health table (with
   the previous check next to it), then **per owner** a checklist.
2. Proposals in `proposals/` for everything with a concrete fix (fill in an owner, point a link to
   the newer page, put a conflict to the owner). Trigger: `check`.
3. In the chat: the table and, per owner, the number of items.

Out-of-date pages do not become a proposal. The owner checks and says "still right" (then
`/approve` only resets `verified` and `review-by`) or makes a change.

## As a routine

Run it weekly, for example Monday 08:00:
- **Cloud**: a routine on claude.ai (Code → Routines) with the prompt `/check` on the repo of the
  vault. This needs the vault in git.
- **Local**: `/loop 7d /check` in Claude Code, or launchd/cron running `claude -p "/check"` from the
  vault folder.

## Never
- Change pages in `knowledge/` or `wiki/` yourself.
- Delete or move anything.
- Settle a conflict.
