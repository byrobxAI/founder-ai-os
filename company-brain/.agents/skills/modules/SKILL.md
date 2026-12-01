---
name: modules
description: Shows which projects read from this brain (for example a marketing, sales, website or finance project, or the starter kit skills), which brand-core files they read and whether the link works. Can also link a new project to the brain. Trigger on '/modules', 'which modules do I have', 'check the link', 'link project X to the brain'.
---

# /modules

A module is any project folder with its own `CLAUDE.md` that reads from this brain.

## Steps

1. Look next to `company-brain/` for folders with a `CLAUDE.md` (one level deep, and one level
   deeper for grouped projects such as `marketing/social/`).
2. In each module's `CLAUDE.md`, read the `## Company brain` block at the top: which
   `@../company-brain/knowledge/brand-core/...` lines are there.
3. For each line, check that the file exists and whether it is `status: draft` (still empty) or
   `current`.
4. Show a table: module · reads · status per file · open proposals from that module in
   `proposals/`.
5. **Link** (when asked): put this block at the top of the module's `CLAUDE.md`, with only the files
   the module needs (table in `knowledge/brand-core/CLAUDE.md`):

```
## Company brain
@../company-brain/knowledge/brand-core/company.md
@../company-brain/knowledge/brand-core/audience.md
...

Never write new knowledge straight into the company brain. Make a proposal in
../company-brain/proposals/ (template templates/proposal.md, trigger: agent).
```

Notes on the import lines:

- The path starts from the folder where that `CLAUDE.md` sits. `../` means one folder up. A module
  two levels deep uses `../../company-brain/`.
- The imports must be in the module's own `CLAUDE.md`, not in a parent folder.
- The first time, Claude Code asks if it may load files from outside the project. The user must
  approve that once.
- A path with spaces needs a backslash before each space. Easier: no spaces in folder names.
