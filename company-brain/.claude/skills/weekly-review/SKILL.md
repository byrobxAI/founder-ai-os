---
name: weekly-review
description: The weekly review by the chief of staff across the whole company. Stacks the weekly reports of every project that reads from this brain (marketing, sales, website, finance, operations and so on), puts them next to the goals and priorities, goes through open proposals and picks at most three priorities for next week. Trigger on '/weekly-review', 'weekly review', 'close the week', 'how did the week go', 'what do we do next week', 'Friday review'.
---

# /weekly-review (chief of staff)

Once a week, about 30 minutes. Each project reports on its own week. The chief of staff puts the
reports side by side and picks what counts.

A weekly report is a markdown file with these sections: Summary · Numbers · What worked · What
didn't · Actions · Data source. Any project can write one; projects you build later can follow the
same format.

## Invocation
```
/weekly-review [--week YYYY-Www]
```

## Steps

1. **Pick the week.** Default: the week that just ended.
2. **Collect reports.** Look in every project folder next to `company-brain/` for
   `output/reports/<YYYY-Www>-*.md`. Show which projects reported and which did not. Missing report:
   name it, do not fill it in.
3. **Stack the key numbers.** One table: project · KPI · this week · last week · change · goal ·
   status. Only KPIs with status `watch` or `action`, plus the most important one per project (at
   most 12 rows).
4. **Next to the strategy.** Read the goals and priorities (domain `strategy/`, or
   `knowledge/COMPANY.md` if that domain does not exist). Per goal: on track / watch / behind, with
   the number that says so.
5. **Proposals.** Count the open proposals in `proposals/` per project. Ask if the owner wants to go
   through them now with `/approve` (do not approve them yourself).
6. **Learned.** Ask the founder for one or two things (what worked, what didn't). Do not make them up.
7. **Three priorities** for next week, each with project, owner (a person or a skill) and how you
   will see it worked. More than three is not a choice.
8. **Write** `output/weekly-reviews/<YYYY-Www>.md`:
   ```
   # Weekly review <YYYY-Www>
   ## In short (max 3 lines)
   ## Numbers                    table from step 3
   ## Goals                      from step 4
   ## Missing reports            list
   ## Open proposals             number per project
   ## Learned
   ## Priorities next week       1. 2. 3.
   ```
9. **Lasting lessons** (for example a channel that brought in the most for four weeks in a row):
   a proposal in `proposals/` from `templates/proposal.md`, `trigger: check`.

## Rules
Only real data from the reports. No conclusions below the thresholds the projects use themselves.
Change nothing in the projects or in `knowledge/`; priorities are advice until the founder says yes.
