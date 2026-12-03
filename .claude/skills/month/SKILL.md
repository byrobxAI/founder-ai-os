---
name: month
description: Rhythm moment Month. 'review' (first working day - the month next to the goals, what to stop, what to scale) and 'plan' (three month priorities as a proposal). Trigger on '/month', '/month review', '/month plan', 'monthly review', 'close the month', 'plan the month'.
---

# /month

Rhythm: Today · Week · **Month** · Approve · Task.

```
/month review [--month YYYY-MM] [draft]
/month plan   [--month YYYY-MM] [draft]
```

Without a mode: `review` of last month, then `plan` for this one.

## Review

1. **Weeks.** Read the week plans and weekly reviews of the month in `brain/output/`. Name missing weeks.
2. **Goals.** Put the month next to the goals in `brain/knowledge/`.
3. **Figures.** Only from files, each with source and date. No source: "unknown".
4. **Finished** from the work graph: tasks done or live this month (`python3 work/task.py list`).
5. **Stop and scale.** At most three of each, with reason and source.
6. **Queue.** Items older than 30 days.
7. **Write** to `brain/output/monthly-reviews/<YYYY-MM>.md` with a **Missing** block.

## Plan

1. Three month priorities, each with the end product and how you see it is done.
2. If they change the goals: a proposal in `brain/proposals/` (never straight into `brain/knowledge/`).
3. Put the priorities at the bottom of the month review, so `/week plan` reads them.

## Rules

No made-up figures. Nothing goes out without approval.
