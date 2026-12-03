---
name: week
description: Rhythm moment Week. 'plan' (Monday - goals and the last review become at most eight tasks in the work graph, after approval) and 'review' (Friday - what was finished next to the goals, what waits, three priorities for next week). Trigger on '/week', '/week plan', '/week review', 'plan the week', 'weekly review', 'close the week', '/weekstart', '/weekly-review'.
---

# /week

Rhythm: Today · **Week** · Month · Approve · Task.

```
/week plan   [--week YYYY-Www] [draft]
/week review [--week YYYY-Www] [draft]
```

Without a mode: Monday to Wednesday `plan`, Thursday to Sunday `review`. `draft`: write the file with
`status: draft`, ask nothing, make no tasks. The founder approves it later.

## Plan

1. **Context** from `brain/`: goals (`brain/knowledge/COMPANY.md` or `brain/knowledge/strategy/`), the latest
   week and month review (`brain/output/weekly-reviews/`, `brain/output/monthly-reviews/`), the queue
   (`python3 apps/mission-control/mission_control.py --queue`), open tasks (`python3 work/task.py list`).
   No review yet: say so and ask for three priorities.
2. **Proposal**, at most 8 tasks:

   | # | Priority | Kind | Area | Goal (what exists at the end) | Auto? |
   |---|---|---|---|---|---|

   "Auto" means `/workloop` may finish it without the founder in the session (internal work only). One sentence
   per task on why.
3. **Approval.** The founder strikes, changes or approves.
4. **Make the tasks:** `python3 work/task.py new --kind ... --area ... --goal "..." [--auto] --from "week <YYYY-Www>"`.
5. **Record** in `brain/output/week-plans/<YYYY-Www>.md` with the task ids.

## Review

1. **Finished:** `python3 work/task.py list --status done` and `--status live`, tasks of this week.
2. **Waiting and stuck:** the queue, items older than 7 days.
3. **Figures:** only from files. Missing: "unknown", listed under **Missing**.
4. **Brain:** run the `check` skill (stale pages, contradictions, proposals without an owner).
5. **Priorities:** at most three for next week.
6. **Write** to `brain/output/weekly-reviews/<YYYY-Www>.md` with front matter `type: output`, `date`,
   `status: draft | done`.

## Rules

Only real data. Priorities are advice until the founder says yes. No task without an end product.
