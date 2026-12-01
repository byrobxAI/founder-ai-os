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

1. **Weeks.** Read all week plans and weekly reviews of the month. Name missing weeks.
2. **Goals.** Put the month next to the goals in `company-brain/knowledge/`.
3. **Figures.** Only from files, each with source and date. No source: "unknown".
4. **Delivered** from the task logs of the month (`company-brain/output/dispatch/`).
5. **Stop and scale.** At most three of each, with reason and source.
6. **Queue.** Count from `queue.json`, and items older than 30 days.
7. **Write** to `company-brain/output/monthly-reviews/<YYYY-MM>.md` with a **Missing** block.

## Plan

1. Three month priorities, each with worker, end product and how you see it is done.
2. If they change the goals: write a proposal in `company-brain/proposals/` (never straight into `knowledge/`).
3. Put the priorities at the bottom of the month review, so `/week plan` reads them.

## Rules

No made-up figures. Nothing sent out without approval.
