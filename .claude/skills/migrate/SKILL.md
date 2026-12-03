---
name: migrate
description: Merges the brand files of other projects (a brand folder, a brand file next to a skill, a module's brand-knowledge/) into knowledge/brand-core/ of the company brain, through proposals. Use when you move from separate projects with their own brand copies to one brain. Trigger on '/migrate', 'merge my brand files', 'put my brand files in the brain', 'move to one brain'.
---

> Paths in this skill are relative to `brain/`: `knowledge/` means `brain/knowledge/`, `proposals/` means `brain/proposals/`.

# /migrate

Separate projects often each keep their own copy of the brand: a voice file next to the hook writer,
an audience file in the email project. In the company brain there is one brand core. This skill
brings everything together without overwriting anything: every change becomes a proposal that the
owner approves with `/approve`.

## Input

A path to one or more projects or files, for example `../sales`, `../marketing/social` or a single
`brand.md`. No path given: look next to the brain (and one level deeper) for folders such as
`brand-knowledge/`, `brand/` or files with brand, voice or audience in the name.

## Steps

1. **Inventory.** For each project: which of the seven topics are filled in? Company, offer,
   audience, voice, visual identity, market, proof. File names may differ; go by content. Skip empty
   templates.
2. **Compare** with `knowledge/brand-core/`. Per topic, three cases:
   - brand core empty, project filled → proposal `action: new` or `change` with the project content;
   - both filled and the same → nothing;
   - both filled and different → proposal with `conflict: true`, both versions, the newest date
     first. Never choose yourself.
3. **Several projects with different versions:** one proposal per file, with all versions in it.
4. **Project-specific:** is there something that only matters to that one project (keywords,
   pipeline, sitemap)? It does not go into the brand core. Say it belongs in that project's own
   `context/` folder.
5. **Write** the proposals in `proposals/` from `templates/proposal.md`, `trigger: agent`,
   `submitted-by: migrate`.
6. **After** (once approved with `/approve`): explain how the projects read from the brain now. Put
   the import lines from `/modules` at the top of each project's `CLAUDE.md`.

## Output

A short list: per file new / same / conflict, and the paths of the proposals.

## Rules

- Never write directly in `knowledge/` (rule from `.claude/rules/brain-rules.md`).
- Do not delete the projects' own brand files. They stay as a fallback until the user removes them.
