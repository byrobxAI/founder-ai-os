---
name: workloop
description: Finishes tasks from the work graph that the founder marked as auto, one by one, until their done checks are green. At most three per run, never an external action. For a session that keeps working (/loop /workloop) or a scheduled run. Trigger on '/workloop', 'work through the list', 'finish the auto tasks'.
---

# /workloop

The state lives in files, each round takes one task, finishes it and leaves a clean state.

Per round, at most 3 tasks:

1. `python3 work/task.py next` gives the first task with `auto: true` and status `todo`. Empty: stop and say
   "nothing to do".
2. `python3 work/task.py start <id>`, read the work log and the last logs of the same area.
3. Do the task as in `/task` step 3. The Stop hook keeps you working until the checks are green.
4. Finish: `python3 work/task.py done <id>`, or with `--external "..."` when something has to go out (it waits in
   `/approve`). After three failed tries the hook sets it to `stuck` with a question.
5. Next task.

Limits:
- Only tasks with `auto: true` (the founder sets that in `/week plan`, or with `task.py new --auto`).
- No publishing, sending, pushing, deploying or paid APIs: the gate asks, and in an unattended run
  (`claude -p --permission-mode dontAsk`) that means no.
- End with an overview: per task the status and the path of the work log.

Scheduled (optional): run `claude -p "/workloop" --permission-mode dontAsk` from this folder with your scheduler
(launchd, cron or Task Scheduler), for example twice a day on working days.
