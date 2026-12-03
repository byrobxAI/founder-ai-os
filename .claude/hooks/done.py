#!/usr/bin/env python3
"""Stop hook: do not stop while the running task has open done checks.

After 3 blocks in a row it lets Claude stop and sets the task to 'stuck' with a question, so the founder gets one
concrete question instead of an endless loop. No running task: no verdict.
"""
import json, os, subprocess, sys, time

# the root of the OS is where this hook lives (.claude/hooks/ in the root), also when a session runs in a department folder
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))
WORK = os.path.join(ROOT, "work")
ACTIVE = os.path.join(WORK, ".active")
STOPS = os.path.join(WORK, ".stop-count")
MAX = 3

try:
    json.load(sys.stdin)
except Exception:
    pass

if not os.path.exists(ACTIVE):
    sys.exit(0)
tid = open(ACTIVE).read().strip()
try:
    tasks = json.load(open(os.path.join(WORK, "tasks.json"), encoding="utf-8"))["tasks"]
except Exception:
    sys.exit(0)
task = next((t for t in tasks if t["id"] == tid), None)
if not task or task["status"] != "doing":
    sys.exit(0)

left = [c for c, v in task["checks"].items() if not v]
# the counter belongs to one task: "<id> <n>"; a count left by another task starts again at 1
prev = open(STOPS).read().split() if os.path.exists(STOPS) else []
same = len(prev) == 2 and prev[0] == tid and prev[1].isdigit()
# the same stop seen twice within two seconds (hooks set in two settings files) counts once
dup = same and time.time() - os.path.getmtime(STOPS) < 2
n = (int(prev[1]) + (0 if dup else 1)) if same else 1


def reset():
    if os.path.exists(STOPS):
        os.remove(STOPS)


if not left:
    if n >= MAX:
        reset()
        sys.exit(0)
    open(STOPS, "w").write(f"{tid} {n}")
    print(json.dumps({"decision": "block", "reason":
        f"All checks of {tid} are green. Finish with: python3 work/task.py done {tid} "
        f"(add --external \"...\" when something has to go out, so it waits in /approve)."}))
    sys.exit(0)

if n >= MAX:
    reset()
    question = "Still open after 3 tries: " + "; ".join(left) + ". See the work log for what was tried."
    subprocess.run([sys.executable, os.path.join(WORK, "task.py"), "stuck", tid, "--question", question], capture_output=True)
    sys.exit(0)
open(STOPS, "w").write(f"{tid} {n}")
items = "\n".join(f"- {c}" for c in left)
print(json.dumps({"decision": "block", "reason":
    f"Task {tid} is not done yet (try {n} of {MAX}). Open done checks:\n{items}\n"
    f"Finish them and mark each with: python3 work/task.py check {tid} <number> --proof \"...\". "
    f"If it really cannot be done, stop with one concrete question: python3 work/task.py stuck {tid} --question \"...\"."}))
sys.exit(0)
