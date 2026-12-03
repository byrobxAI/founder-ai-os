# brain/

The memory of your company. Plain markdown, readable in any editor or in Obsidian. Claude Code keeps it up to
date, you decide what is true.

```
raw/            everything that comes in, unfiltered          /capture, /notes
proposals/      a change waits for your yes                   /process, /decision
knowledge/      what is true, brand-core/ first               /approve (skill approve-proposals)
wiki/           clients, people, projects, processes, decisions, meetings
governance/     owners, which source wins, who may see what, changelog
templates/      page templates for proposals, decisions and wiki pages
output/         Mission Control, week plans, weekly and monthly reviews
```

Four rules:

1. **An owner per topic.** Someone decides what is true.
2. **Source and date on every page.** After the review date, `/check` asks if it is still right.
3. **Decisions with the why.** Not only what you do, also why, and when you look again.
4. **You between AI and truth.** Claude writes proposals; only `/approve` changes `knowledge/` and `wiki/`. The gate
   (`.claude/hooks/gate.py`) blocks direct writes there, except meeting notes in `wiki/Meetings/`.

Start with `/start` in the root folder: it reads your setup answers, asks the rest and writes the brain pages as
proposals. Then `/ask` answers from the brain with source and date, and `/check` runs in `/week review`.

The skills are in the root `.claude/skills/`; the rules for this folder in `.claude/rules/brain-rules.md`.
