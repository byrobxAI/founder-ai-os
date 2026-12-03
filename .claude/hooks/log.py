#!/usr/bin/env python3
"""PostToolUse hook: every file write and every shell command becomes a step in the work log of the running task.
Transparency without Claude having to remember it."""
import datetime as dt, json, os, sys

# the root of the OS is where this hook lives (.claude/hooks/ in the root), also when a session runs in a department folder
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))
WORK = os.path.join(ROOT, "work")
ACTIVE = os.path.join(WORK, ".active")

try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(0)
if not os.path.exists(ACTIVE):
    sys.exit(0)
tid = open(ACTIVE).read().strip()
try:
    task = next(t for t in json.load(open(os.path.join(WORK, "tasks.json"), encoding="utf-8"))["tasks"] if t["id"] == tid)
except Exception:
    sys.exit(0)
log = os.path.join(ROOT, task.get("log") or "")
if not task.get("log") or not os.path.exists(log):
    sys.exit(0)

tool = data.get("tool_name", "")
inp = data.get("tool_input", {}) or {}
if tool in ("Write", "Edit", "MultiEdit", "NotebookEdit"):
    p = inp.get("file_path", "") or inp.get("notebook_path", "")
    if os.path.abspath(p) == os.path.abspath(log):
        sys.exit(0)
    what = f"{tool.lower()}: `{os.path.relpath(p, ROOT) if p.startswith(ROOT) else p}`"
elif tool == "Bash":
    cmd = " ".join(inp.get("command", "").split())
    if "work/task.py" in cmd:
        sys.exit(0)
    what = f"bash: `{cmd[:140]}{'...' if len(cmd) > 140 else ''}`"
else:
    sys.exit(0)

with open(log, "a", encoding="utf-8") as f:
    f.write(f"\n- {dt.datetime.now():%H:%M} {what}")
sys.exit(0)
