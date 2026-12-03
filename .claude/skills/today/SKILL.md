---
name: today
description: Rhythm moment Today. Morning briefing for the founder from Mission Control - what waits for approval, tasks that are stuck, what was finished, proposals in the brain, posts ready in Content, with five points on top. Writes the Mission Control page. Read only. Trigger on '/today', 'today', 'briefing', 'morning', 'what is on today', 'mission control', '/status'.
---

# /today

Rhythm: **Today** · Week · Month · Approve · Task.

```
/today          full briefing plus Mission Control page
/today short    briefing in the chat only (the page is still written)
```

## Steps

1. **Collect:** `python3 apps/mission-control/mission_control.py --out`. It writes
   `brain/output/mission-control/today.md`, `today.html` and `queue.json`.
2. **Read** `today.md`.
3. **Briefing.** Replace `<!-- BRIEFING -->` in `today.md` with at most five points, most important first:
   1. what waits for the founder and blocks other work (stuck tasks first, with their question);
   2. results waiting for approval;
   3. proposals for the brain that contradict what is known;
   4. missing steering information (no goals, no weekly review this week);
   5. the first task of the day, or an `--auto` task for `/workloop`.
   Per point: what, why now, the next step.
   On Monday mention the week plan, on Friday the week review, on the first working day the month review.
4. **Report** in the chat: the briefing, the counters, the path of the page.

## Rules

- Numbers only from files, otherwise "unknown". Never show secrets or API keys.
- Nothing is approved here. What the founder decides is in `/approve`.
