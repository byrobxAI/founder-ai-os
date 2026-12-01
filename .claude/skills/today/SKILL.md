---
name: today
description: Rhythm moment Today. Morning briefing for the founder from Mission Control - what waits for approval, what was delivered, proposals in the brain, posts ready in Content, with five points on top. Writes the Mission Control page. Read only. Trigger on '/today', 'today', 'briefing', 'morning', 'what is on today', 'mission control', '/status'.
---

# /today

Rhythm: **Today** · Week · Month · Approve · Task.

```
/today          full briefing plus Mission Control page
/today short    briefing in the chat only (the page is still written)
```

## Steps

1. **Collect.** From the root folder: `python3 tools/mission_control.py --out`.
   It writes `company-brain/output/mission-control/today.md`, `today.html` (open it in a browser) and
   `queue.json` (the approval queue, also read by `/approve`).
2. **Read** `today.md`.
3. **Briefing.** Replace `<!-- BRIEFING -->` in `today.md` with at most five points, most important first:
   1. things that wait for the founder and block other work;
   2. results that are ready but not yet approved;
   3. proposals for the brain that contradict what is known;
   4. missing steering information (no goals, no weekly review this week);
   5. one suggestion for the first task of the day.
   Per point: what, why now, who does the next step (the founder, or a worker via `/task`).
   On Monday mention the week plan, on Friday the week review, on the first working day the month review.
4. **Report** in the chat: the briefing, the counters, the path of the page.

## Rules

- No made-up figures. Numbers only from files in `company-brain/` or an app's own data, otherwise "unknown".
- Never show secrets or API keys.
- Nothing is set to done here. What the founder must decide is in `/approve`.
