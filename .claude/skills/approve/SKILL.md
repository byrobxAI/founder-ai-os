---
name: approve
description: Rhythm moment Approve. One queue for everything that waits for the founder - tasks waiting for approval or stuck on a question, proposals for the brain, posts ready in Content, outreach drafts. Shows the queue and, only on the founder's word, approves an item or sends it back. Trigger on '/approve', 'approve', 'what waits for me', 'queue', 'what do I need to approve'.
---

# /approve

Rhythm: Today · Week · Month · **Approve** · Task.

```
/approve                       show the queue
/approve yes <id> [note]       approve (only when the founder says so)
/approve back <id> [note]      send back
```

One source: `python3 apps/mission-control/mission_control.py --queue` (also writes
`brain/output/mission-control/queue.json`, which the app reads).

## Show

Group in blocks, one line per item with the id and what the founder must do:
- **Waiting for approval:** tasks finished with `--external` (what goes out, where). After a yes the founder does
  the external step, or tells you to prepare the exact next step.
- **Stuck:** tasks with one question. The answer goes into the task with `back`, then you continue.
- **Brain:** proposals in `brain/proposals/`.
- **Posts:** Content items with status ready (approved in the Content app).
- **Outreach:** drafts in `sales/drafts/` (approved here, sent by the founder).

## Yes or back

Only on an explicit word of the founder, per item:

| Item | Yes | Back |
|---|---|---|
| `task:<id>` | `python3 work/task.py approve <id> --note "<what the founder said>"` | `python3 work/task.py back <id> --note "<why, or the answer>"` |
| `proposal:<name>` | follow the `approve-proposals` skill: apply it to `brain/knowledge/` or `brain/wiki/` and log it | the same skill, reject with the reason |
| `outreach:<name>` | `python3 apps/mission-control/mission_control.py --done outreach:<name> --note "..."` | `--back outreach:<name> --note "..."` |
| `post:<id>` | in the Content app | in the Content app |

## Rules

Never approve without the founder's word. Approving a proposal is the only way into `brain/knowledge/`.
