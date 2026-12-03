#!/usr/bin/env python3
"""The work graph: every piece of work is a task with a fixed state, and only this script changes the state.

States:   todo -> doing -> (done | waiting-approval | stuck)
          waiting-approval -> live (on the founder's word) | doing (sent back)
          stuck -> doing (after the founder answered)
Source:   work/tasks.json (change it only through this script)
Work log: work/log/<date>-<id>-<slug>.md, one per task: done checks, steps, approval
Checks:   work/done.json, the definition of done per kind of work

  python3 work/task.py new --kind post --area content --goal "..." [--auto] [--owner <name>] [--from <source>]
  python3 work/task.py start <id>
  python3 work/task.py check <id> <number> --proof "<path or output>"
  python3 work/task.py done <id> [--external "<what has to go out, and where>"]
  python3 work/task.py stuck <id> --question "<one concrete question for the founder>"
  python3 work/task.py approve <id> --note "<what the founder said>"      (only on the founder's word)
  python3 work/task.py back <id> --note "<why>"
  python3 work/task.py list [--status doing] [--owner <name>]
  python3 work/task.py next [--owner <name>]          (first todo with auto: true, for /workloop)
  python3 work/task.py active                         (id of the running task)
"""
import argparse, datetime as dt, json, os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"
TASKS = WORK / "tasks.json"
DONE = WORK / "done.json"
LOG = WORK / "log"
ACTIVE = WORK / ".active"
STOPS = WORK / ".stop-count"
NOW = dt.datetime.now()
STAMP = f"{NOW:%Y-%m-%d %H:%M}"


def load():
    if not TASKS.exists():
        return {"tasks": []}
    return json.loads(TASKS.read_text(encoding="utf-8"))


def save(d):
    tmp = TASKS.with_suffix(".tmp")
    tmp.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, TASKS)


def find(d, tid):
    for t in d["tasks"]:
        if t["id"] == tid:
            return t
    sys.exit(f"Unknown task: {tid}")


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:50]


def checks_for(kind):
    try:
        k = json.loads(DONE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        k = {}
    return k.get(kind) or k.get("_default") or ["the end product is where the task says, path named in the log"]


def log_path(t):
    return ROOT / t["log"] if t.get("log") else None


def log_line(t, text):
    p = log_path(t)
    if p and p.exists():
        with p.open("a", encoding="utf-8") as f:
            f.write(f"\n- {STAMP} {text}")


def log_replace(t, old, new):
    p = log_path(t)
    if p and p.exists():
        p.write_text(p.read_text(encoding="utf-8").replace(old, new, 1), encoding="utf-8")


def log_status(t):
    p = log_path(t)
    if p and p.exists():
        s = re.sub(r"^status: .*$", f"status: {t['status']}", p.read_text(encoding="utf-8"), count=1, flags=re.M)
        p.write_text(s, encoding="utf-8")


def move(t, allowed, new):
    if t["status"] not in allowed:
        sys.exit(f"Not allowed: {t['id']} is '{t['status']}', expected one of {allowed}.")
    t["status"] = new
    t["updated"] = STAMP


def clear_active(tid):
    if ACTIVE.exists() and ACTIVE.read_text().strip() == tid:
        ACTIVE.unlink()
    stops = WORK / ".stop-count"
    if stops.exists():
        stops.unlink()


def main():
    a = argparse.ArgumentParser(description="Work graph of the AI OS")
    a.add_argument("cmd")
    a.add_argument("id", nargs="?")
    a.add_argument("number", nargs="?")
    a.add_argument("--kind"); a.add_argument("--area"); a.add_argument("--goal")
    a.add_argument("--owner", default=""); a.add_argument("--from", dest="source", default="")
    a.add_argument("--auto", action="store_true")
    a.add_argument("--proof"); a.add_argument("--external"); a.add_argument("--question")
    a.add_argument("--note", default=""); a.add_argument("--status")
    x = a.parse_args()
    d = load()

    if x.cmd == "new":
        if not (x.kind and x.area and x.goal):
            sys.exit("new needs --kind, --area and --goal")
        year, week, _ = NOW.isocalendar()
        prefix = f"{year}-w{week:02d}-"
        n = 1 + max([int(t["id"].split("-")[-1]) for t in d["tasks"] if t["id"].startswith(prefix)] or [0])
        t = {"id": f"{prefix}{n:03d}", "kind": x.kind, "area": x.area, "goal": x.goal, "owner": x.owner,
             "auto": x.auto, "status": "todo", "from": x.source,
             "checks": {c: None for c in checks_for(x.kind)}, "log": None, "approved": None,
             "created": STAMP, "updated": STAMP}
        d["tasks"].append(t)
        save(d)
        print(t["id"])
        return

    if x.cmd == "list":
        for t in d["tasks"]:
            if (not x.status or t["status"] == x.status) and (not x.owner or t.get("owner") == x.owner):
                left = sum(1 for v in t["checks"].values() if not v)
                who = f" @{t['owner']}" if t.get("owner") else ""
                print(f"{t['id']}  {t['status']:<16} {t['area']:<10} {t['kind']:<12} open={left}{who}  {t['goal'][:70]}")
        return

    if x.cmd == "next":
        for t in d["tasks"]:
            # without --owner: the next auto task (/workloop); with --owner: that person's next task, auto or not
            if t["status"] == "todo" and ((x.owner and t.get("owner") == x.owner) or (not x.owner and t.get("auto"))):
                print(t["id"])
                return
        return

    if x.cmd == "active":
        print(ACTIVE.read_text().strip() if ACTIVE.exists() else "")
        return

    if not x.id:
        sys.exit(f"{x.cmd} needs a task id")
    t = find(d, x.id)

    if x.cmd == "start":
        move(t, ["todo", "stuck"], "doing")
        if not t.get("log"):
            LOG.mkdir(parents=True, exist_ok=True)
            rel = f"work/log/{NOW:%Y-%m-%d}-{t['id']}-{slug(t['goal'])}.md"
            checks = "\n".join(f"- [ ] {i + 1}. {c}" for i, c in enumerate(t["checks"]))
            (ROOT / rel).write_text(
                f"---\ntype: work-log\ndate: {NOW:%Y-%m-%d}\narea: {t['area']}\nkind: {t['kind']}\nowner: {t.get('owner', '')}\n"
                f"status: doing\ntask: {t['id']}\nfrom: {t.get('from', '')}\napproved:\n---\n\n# {t['goal']}\n\n"
                f"## Done checks\n\n{checks}\n\n## Waiting for approval\n\n## Stuck on\n\n## Steps\n", encoding="utf-8")
            t["log"] = rel
        ACTIVE.write_text(t["id"])
        log_line(t, "started")

    elif x.cmd == "check":
        names = list(t["checks"])
        try:
            i = int(x.number) - 1
        except (TypeError, ValueError):
            i = -1
        if not (0 <= i < len(names)) or not x.proof:
            sys.exit("check needs a valid number and --proof")
        t["checks"][names[i]] = x.proof
        log_replace(t, f"- [ ] {i + 1}. {names[i]}", f"- [x] {i + 1}. {names[i]}: {x.proof}")
        if STOPS.exists():
            STOPS.unlink()

    elif x.cmd == "done":
        left = [c for c, v in t["checks"].items() if not v]
        if left:
            sys.exit("Not done. Open checks:\n- " + "\n- ".join(left))
        if x.external:
            move(t, ["doing"], "waiting-approval")
            t["external"] = x.external
            log_replace(t, "## Waiting for approval\n", f"## Waiting for approval\n\n{x.external}\n")
        else:
            move(t, ["doing"], "done")
        clear_active(t["id"])

    elif x.cmd == "stuck":
        if not x.question:
            sys.exit("stuck needs --question")
        move(t, ["doing"], "stuck")
        t["question"] = x.question
        log_replace(t, "## Stuck on\n", f"## Stuck on\n\n{x.question}\n")
        clear_active(t["id"])

    elif x.cmd == "approve":
        move(t, ["waiting-approval"], "live")
        t["approved"] = f"{NOW:%Y-%m-%d}"
        p = log_path(t)
        if p and p.exists():
            p.write_text(re.sub(r"^approved:.*$", f"approved: {NOW:%Y-%m-%d}", p.read_text(encoding="utf-8"),
                                count=1, flags=re.M), encoding="utf-8")

    elif x.cmd == "back":
        move(t, ["waiting-approval", "stuck", "done"], "doing")

    else:
        sys.exit(f"Unknown command: {x.cmd}")

    log_line(t, f"{x.cmd}: {x.note}" if x.note else x.cmd)
    log_status(t)
    save(d)
    print(f"{t['id']}: {t['status']}")


if __name__ == "__main__":
    main()
