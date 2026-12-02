#!/usr/bin/env python3
"""Sends one task to a worker of Founder AI OS and logs it.

A worker is a folder with its own CLAUDE.md: `operator/` (always installed) or a team inside an agent pack
(`packs/<pack>/<team>/`). The script starts Claude Code headless in that folder, so the worker uses its own
instructions and skills, and writes a log in company-brain/output/dispatch/.

Usage (from the root folder of Founder AI OS):
  python3 .claude/skills/task/scripts/dispatch.py --worker operator --slug week-plan \
      --task "Make a week plan ..." [--budget 2] [--model sonnet]
  python3 .claude/skills/task/scripts/dispatch.py --pack content-team --slug hooks --task "..."
With --pack the script reads packs/<id>/pack.json, takes the team folder and the lead from `routes` (or `worker`
and `lead`), and starts Claude Code with `--agent <lead>`: the lead is then the main session and may start its
own subagents. A pack worker also gets the root folder as an extra directory (it reads company-brain/ and the
apps from there).
Several independent tasks: start this script several times at once (in the background).
"""
import argparse, datetime as dt, json, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]   # root folder (.claude/skills/task/scripts/)
BRAIN = ROOT / "company-brain"
BLOCKED = ["Bash(git push:*)", "Bash(git commit:*)", "Bash(curl:*)", "Bash(wget:*)", "Bash(rm:*)",
           "Bash(sudo:*)", "Bash(ssh:*)", "Bash(scp:*)", "Bash(npm publish:*)", "Bash(gh:*)",
           "Bash(claude:*)", "mcp__*"]

FRAME = """You are directed by the Chief of Staff of Founder AI OS. Work as this worker, with your own
instructions and skills (read your CLAUDE.md). Rules for this task:
- Write everything you deliver in output/ of this folder, or in ../company-brain/output/ or
  ../company-brain/proposals/ when the task says so, and name the paths in your answer.
- Do not send, publish, pay or schedule anything in external systems.
- If information is missing or a decision by the founder is needed: do what you can without that decision,
  and end with a section '## Questions' with numbered questions. Do not guess.
- End with a section '## Result' (what is ready, which skill(s) you used).

Task:
"""


def new_files(folder, start):
    if not folder.exists():
        return []
    return sorted(str(f.relative_to(ROOT)) for f in folder.rglob("*")
                  if f.is_file() and f.stat().st_mtime >= start - 1 and f.name != ".gitkeep")


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--worker", "--map", dest="worker",
                   help="worker folder, e.g. operator or packs/content-team/content-team")
    a.add_argument("--pack", help="agent pack id; worker and lead come from packs/<id>/pack.json")
    a.add_argument("--module", help="with --pack: the module of the route to use (default: the first route)")
    a.add_argument("--agent", help="agent that runs as the main session (default: the pack lead)")
    a.add_argument("--task", "--opdracht", dest="task", required=True)
    a.add_argument("--slug", required=True)
    a.add_argument("--budget", default="2", help="max dollars per task")
    a.add_argument("--model", default=None)
    a.add_argument("--mode", default="acceptEdits", choices=["acceptEdits", "bypassPermissions"])
    args = a.parse_args()

    agent = args.agent
    if args.pack:
        pj = ROOT / "packs" / args.pack / "pack.json"
        if not pj.exists():
            print(json.dumps({"error": f"pack {args.pack} is not installed (no packs/{args.pack}/pack.json)"}))
            sys.exit(2)
        pack = json.loads(pj.read_text(encoding="utf-8"))
        routes = pack.get("routes") or []
        route = next((r for r in routes if r.get("module") == args.module), routes[0] if routes else {})
        args.worker = f"packs/{args.pack}/{route.get('worker') or pack.get('worker')}"
        agent = agent or route.get("lead") or pack.get("lead")
    if not args.worker:
        a.error("give --worker or --pack")

    folder = (ROOT / args.worker).resolve()
    if not (folder / "CLAUDE.md").exists():
        print(json.dumps({"error": f"worker {args.worker} is not installed"}))
        sys.exit(2)

    # Claude Code treats a folder name that ends with a space as a suspicious path and asks for manual
    # permission, which a headless run cannot give. In that case: bypassPermissions with a strict block list
    # (no external actions, no MCP tools, nothing deleted).
    suspicious = any(part != part.rstrip() for part in folder.parts)
    mode = "bypassPermissions" if suspicious or args.mode == "bypassPermissions" else "acceptEdits"
    cmd = ["claude", "-p", FRAME + args.task, "--output-format", "json",
           "--permission-mode", mode, "--max-budget-usd", str(args.budget),
           "--add-dir", str(BRAIN), "--disallowedTools", *BLOCKED]
    if (ROOT / "packs") in folder.parents:
        cmd += ["--add-dir", str(ROOT)]
    if agent:
        cmd += ["--agent", agent]
    if args.model:
        cmd += ["--model", args.model]

    start = time.time()
    p = subprocess.run(cmd, cwd=folder, capture_output=True, text=True)
    seconds = round(time.time() - start)
    try:
        r = json.loads(p.stdout)
    except json.JSONDecodeError:
        r = {"result": p.stdout or p.stderr, "is_error": True}

    text = r.get("result") or ""
    denied = [d.get("tool_name") for d in r.get("permission_denials") or []]
    delivered = new_files(folder / "output", start) + new_files(BRAIN / "output", start) \
        + new_files(BRAIN / "proposals", start)
    questions = ""
    m = re.search(r"##\s*Questions\s*\n(.*?)(?=\n##\s|\Z)", text, re.S)
    if m:
        questions = m.group(1).strip()

    status = "error" if r.get("is_error") else ("waiting-for-founder" if questions else "ready")
    now = dt.datetime.now()
    log = BRAIN / "output" / "dispatch" / f"{now:%Y-%m-%d-%H%M}-{args.slug}.md"
    log.parent.mkdir(parents=True, exist_ok=True)
    cost = r.get("total_cost_usd")
    log.write_text(f"""---
date: {now:%Y-%m-%d %H:%M}
worker: {args.worker}
agent: {agent or ""}
status: {status}
seconds: {seconds}
cost_usd: {cost if cost is not None else ""}
mode: {mode}
session: {r.get("session_id", "")}
---

# Task: {args.slug}

## Task
{args.task}

## Delivered
{chr(10).join("- " + f for f in delivered) or "- (no new files)"}

## Denied actions
{", ".join(denied) or "none"}

## Open questions
{questions or "none"}

## Answer from the worker
{text.strip()}
""", encoding="utf-8")
    print(json.dumps({"worker": args.worker, "agent": agent, "status": status, "seconds": seconds, "cost_usd": cost,
                      "delivered": delivered, "questions": questions, "denied": denied, "mode": mode,
                      "log": str(log.relative_to(ROOT))}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
