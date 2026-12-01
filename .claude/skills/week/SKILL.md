---
name: week
description: Rhythm moment Week. 'plan' (Monday - goals and last review become at most eight tasks, sent out after approval) and 'review' (Friday - what was delivered next to the goals, what waits for approval, three priorities for next week). Trigger on '/week', '/week plan', '/week review', 'plan the week', 'weekly review', 'close the week', '/weekstart', '/weekly-review'.
---

# /week

Rhythm: Today · **Week** · Month · Approve · Task.

```
/week plan   [--week YYYY-Www] [draft]
/week review [--week YYYY-Www] [draft]
```

Without a mode: Monday to Wednesday `plan`, Thursday to Sunday `review`. `draft`: write the file with
`status: draft`, ask nothing, send nothing out. The founder approves it later.

## Plan

1. **Context** from `company-brain/`: goals (`knowledge/COMPANY.md` or `knowledge/strategy/`), the latest week and
   month review (`output/weekly-reviews/`, `output/monthly-reviews/`), the queue
   (`python3 tools/mission_control.py --queue`). No review yet: say so and ask for three priorities.
2. **Proposal**, at most 8 tasks:

   | # | Priority | Worker | Task | End product | Depends on |
   |---|---|---|---|---|---|

   Worker is `operator` or an installed pack. One sentence per task on why.
3. **Approval.** The founder strikes, changes or approves. Nothing goes out without approval.
4. **Send out** with `/task`: dependent tasks one after the other, independent ones at the same time.
5. **Record** in `company-brain/output/week-plans/<YYYY-Www>.md`.

## Review

Run the brain's weekly review (`company-brain/.claude/skills/weekly-review/SKILL.md`, paths relative to
`company-brain/`), plus:

- **Delivered:** from the task logs of this week in `company-brain/output/dispatch/`.
- **Figures:** only from files. Missing: "unknown", listed under **Missing**.
- **Queue:** the count from `queue.json` and items older than 7 days.
- **Priorities:** at most three for next week, each with the worker that takes it.
- **Write** to `company-brain/output/weekly-reviews/<YYYY-Www>.md` with front matter `type: output`, `date`,
  `status: draft | done`.

## Rules

Only real data. Priorities are advice until the founder says yes. No task without an end product.
