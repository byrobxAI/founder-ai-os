---
name: approve
description: Rhythm moment Approve. One queue for everything that waits for the founder - task results, open proposals in the brain and posts ready in Content. Shows the queue and, only on the founder's word, marks a task done or sends it back. Trigger on '/approve', 'approve', 'what waits for me', 'queue', 'what do I need to approve'.
---

# /approve

Rhythm: Today · Week · Month · **Approve** · Task.

```
/approve                       show the queue
/approve done <id> [note]      mark a task done (only when the founder says so)
/approve back <id> [note]      send a task back
```

One source: `company-brain/output/mission-control/queue.json`.

## Show

1. `python3 tools/mission_control.py --queue` from the root folder.
2. Group in three blocks, one line per item with what the founder must do:
   - **Decide:** proposals in the brain (approve with `/approve` inside `company-brain/`);
   - **Posts:** Content items with status ready (approve in the Content app);
   - **Tasks:** task results from the last 7 days first, then the count of older ones.
3. Show the id of every item.

## Done or back

Only on an explicit word of the founder, per item:
`python3 tools/mission_control.py --done task:<name> --note "<what the founder said>"`
`python3 tools/mission_control.py --back task:<name> --note "<why>"`

The script sets the status in the task log, adds a line under `## Approval` and rebuilds the queue. After
`back`, send the follow-up with `/task` if the founder wants that.

## Rules

Never set anything to done without the founder's word. Proposals are approved inside the brain, posts inside the app.
