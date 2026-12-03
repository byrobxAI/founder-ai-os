#!/usr/bin/env python3
"""PreToolUse hook: the approval gate.

Hard to undo or visible to others  -> "ask"   (the founder decides, in the session)
Never allowed                      -> "deny"
Everything else                    -> no verdict, the normal permissions apply.

With a team.json in the root folder (Company AI OS and other team setups) the gate also checks roles:
protected folders (for example sales/ and finance/) only for the roles listed there, and approving a task only for
roles with "approve". Who you are: the AIOS_USER environment variable, else `git config user.email`.
Note: a hook is a working agreement, not security. Whoever has the folder can read the files. For a hard wall,
put sales/ or finance/ in a separate repository (see docs/team.md).
"""
import json, os, re, subprocess, sys

# the root of the OS is where this hook lives (.claude/hooks/ in the root), also when a session runs in a department folder
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))

try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(0)

tool = data.get("tool_name", "")
inp = data.get("tool_input", {}) or {}


def verdict(kind, reason):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse",
                                             "permissionDecision": kind, "permissionDecisionReason": reason}}))
    sys.exit(0)


def rel(p):
    try:
        if not os.path.isabs(p):  # relative to where the session runs (a department folder in a team)
            p = os.path.join(data.get("cwd") or os.getcwd(), p)
        return os.path.relpath(os.path.realpath(p), os.path.realpath(ROOT)).replace(os.sep, "/")
    except ValueError:
        return p


# ---------- team roles (only with team.json) ----------
def team():
    try:
        return json.load(open(os.path.join(ROOT, "team.json"), encoding="utf-8"))
    except Exception:
        return None


def me(t):
    who = os.environ.get("AIOS_USER", "").strip().lower()
    if not who:
        try:
            who = subprocess.run(["git", "config", "user.email"], capture_output=True, text=True, cwd=ROOT,
                                 timeout=5).stdout.strip().lower()
        except Exception:
            who = ""
    for m in t.get("members", []):
        if who and who in (str(m.get("email", "")).lower(), str(m.get("name", "")).lower()):
            return m
    return None


def role_check(paths):
    t = team()
    if not t:
        return
    m = me(t)
    roles = set(m.get("roles", [])) if m else set()
    for p in paths:
        r = rel(p)
        for folder, allowed in (t.get("protected") or {}).items():
            if r == folder.rstrip("/") or r.startswith(folder.rstrip("/") + "/"):
                if not roles & set(allowed):
                    who = m.get("name") if m else "an unknown user (set AIOS_USER or git user.email, see team.json)"
                    verdict("deny", f"Gate: {folder} is only for the roles {', '.join(allowed)}; {who} does not have one.")


if tool in ("Read", "Write", "Edit", "MultiEdit", "NotebookEdit"):
    role_check([inp.get("file_path", "") or inp.get("notebook_path", "")])
elif tool in ("Glob", "Grep"):
    role_check([inp.get("path") or data.get("cwd") or ROOT])

# ---------- shell ----------
if tool == "Bash":
    cmd = inp.get("command", "")
    if re.search(r"\brm\s+-[a-zA-Z]*r[a-zA-Z]*f|\brm\s+-[a-zA-Z]*f[a-zA-Z]*r|\bsudo\b", cmd):
        verdict("deny", "Gate: rm -rf and sudo are never allowed. Move files to an _archive folder instead.")
    if re.search(r"\bgit\s+push\b.*(--force|-f\b)", cmd):
        verdict("deny", "Gate: force-push is never allowed.")
    t = team()
    if t and re.search(r"\bwork/task\.py\s+approve\b", cmd):
        m = me(t)
        if not m or "approve" not in m.get("can", []):
            verdict("deny", "Gate: approving work is only for team members with \"approve\" in team.json.")
    for folder in (t.get("protected") or {}) if t else {}:
        if re.search(rf"(^|[\s'\"/]){re.escape(folder.rstrip('/'))}(/|\s|$)", cmd):
            role_check([os.path.join(ROOT, folder)])
    ask = [
        (r"\bgit\s+push\b", "git push"),
        (r"\bgh\s+(pr\s+(create|merge)|repo\s+(create|edit|rename|archive|delete)|release\s+create)\b", "a GitHub action"),
        (r"\b(vercel|netlify|wrangler|fly\s+deploy|firebase\s+deploy)\b", "a deploy"),
        (r"\bnpm\s+publish\b", "publishing a package"),
        (r"\bcurl\b.*\s-X\s*(POST|PUT|PATCH|DELETE)\b|\bcurl\b.*\s(-d|--data)\b", "a write call to an API"),
        (r"\bstripe\b", "Stripe"),
        (r"\b(launchctl|crontab)\b", "a scheduled job"),
    ]
    for pattern, what in ask:
        if re.search(pattern, cmd):
            verdict("ask", f"Gate: {what} goes outside this folder or is hard to undo. The founder decides.")

# ---------- files ----------
elif tool in ("Write", "Edit", "MultiEdit", "NotebookEdit"):
    r = rel(inp.get("file_path", "") or inp.get("notebook_path", ""))
    if re.match(r"brain/(knowledge|wiki)/", r) and not r.startswith("brain/wiki/Meetings/"):
        verdict("deny", "Gate: brain/knowledge and brain/wiki change only through a proposal in brain/proposals/ (/approve).")
    if r == "work/tasks.json":
        verdict("deny", "Gate: change tasks only with python3 work/task.py, so every state change is logged.")
    if re.search(r"(^|/)\.env(\.|$)|(^|/)\.mcp\.json$|\.local\.json$", r):
        verdict("ask", "Gate: secrets or local settings. The founder decides.")

# ---------- connectors (MCP) ----------
elif tool.startswith("mcp__"):
    name = tool.lower().split("__")[-1]
    if re.search(r"(send|create|update|delete|remove|publish|post|share|schedule|pay|charge|invite|trash|move|merge|deploy|execute|apply)", name) \
            and not re.search(r"^(get|list|search|read|fetch|find|query|describe)", name):
        verdict("ask", "Gate: this connector action changes something outside this folder. The founder decides.")

sys.exit(0)
