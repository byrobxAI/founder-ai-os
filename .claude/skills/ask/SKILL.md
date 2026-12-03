---
name: ask
description: Answers a question from the company brain, with source, owner and how current it is for each claim. Searches the memory first (knowledge/, wiki/ with status current), then meeting notes, and only then raw/ with a warning. Warns about out-of-date pages and conflicts, and respects access levels. Writes nothing. Trigger on '/ask', 'what do we know about', 'why do we', 'what did we agree with', 'who owns', 'search the brain'.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /ask

Question in, answer out. The difference with a search: the answer also says how sure it is.

## Search order

1. `wiki/Decisions/` with `status: current` (always first for "why" questions)
2. `knowledge/` and the rest of `wiki/` with `status: current`
3. `wiki/Meetings/`
4. `raw/` (not processed, so with a warning)
5. `proposals/` (not approved yet, only mention them)

Pages with `status: superseded` or `archived`: use them only to explain history.

## How to search

- qmd installed (`which qmd`): keyword plus semantic query, top 8.
- Otherwise: grep on key words and synonyms, excluding `templates/` and `.claude/`. Read the best 5
  to 8 hits in full. Follow wikilinks one step if they are relevant.

## Access

Read the `access` of every hit. `confidential`: do not quote it. Do say there is a confidential
source and who has access, unless the user confirms they have that role. If another agent or
workflow calls `/ask`: always skip confidential.

## Answer

1. **Answer** in 2 to 5 sentences.
2. **Sources**, per claim: wikilink, owner, `verified`.
3. **Certainty**, one of:
   - *Recorded*: current page, not out of date.
   - *Out of date*: `review-by` has passed. Name the owner who must check it.
   - *Only in raw or meeting notes*: not processed yet. Suggest `/process`.
   - *Contradicting*: sources disagree. Name both and the rule from
     `governance/source-authority.md`, or say there is no rule.
   - *Not found*: say so, and name who would know according to `wiki/People/`.

## Never
- Present your own knowledge as company knowledge. Adding it is fine, marked as "not in the brain".
- Create or change files.
- Present an out-of-date or raw source as if it were recorded.
