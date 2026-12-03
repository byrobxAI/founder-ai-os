#!/usr/bin/env python3
"""Mission Control of Founder AI OS. Reads files only, no network.

Collects from this folder: the approval queue (tasks in the work graph that wait for approval or are stuck,
proposals in the brain, posts ready in Content, outreach drafts in Sales), what was finished in the last 7 days, follow-ups in Sales and deadlines in Projects, the state of
the brain and which modules are on. Prints markdown, or with --out
writes brain/output/mission-control/today.md, today.html and queue.json.

Usage (from the root folder):
  python3 apps/mission-control/mission_control.py              # print to the terminal
  python3 apps/mission-control/mission_control.py --out        # write the page and the queue
  python3 apps/mission-control/mission_control.py --queue      # rebuild queue.json and print it (/approve)
  python3 apps/mission-control/mission_control.py --json       # everything as JSON (used by the app, server.mjs)
  python3 apps/mission-control/mission_control.py --done task:<id> --note "..."     # = work/task.py approve
  python3 apps/mission-control/mission_control.py --back task:<id> --note "..."     # = work/task.py back
  python3 apps/mission-control/mission_control.py --done outreach:<name>   # approve an outreach draft (you send it)

Writes only in brain/output/. --done/--back change one task through work/task.py, or the status line of one
outreach draft in sales/drafts/. Nothing is ever sent.
"""
import argparse, datetime as dt, html, json, os, re, sys
from pathlib import Path

CODE_ROOT = Path(__file__).resolve().parents[2]
# FOUNDER_AI_OS_ROOT points at another data folder (the app uses it for the demo company in examples/demo/)
ROOT = Path(os.environ.get("FOUNDER_AI_OS_ROOT") or CODE_ROOT).resolve()
BRAIN = ROOT / "brain"
OUT = BRAIN / "output" / "mission-control"
QUEUE = OUT / "queue.json"
TASKS = ROOT / "work" / "tasks.json"
DRAFTS = ROOT / "sales" / "drafts"
TODAY = dt.date.today()
OPEN_STATUS = {"waiting-approval", "stuck"}


def frontmatter(path):
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return {}, ""
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", text, re.S)
    if not m:
        return {}, text
    fm = {}
    for line in m.group(1).splitlines():
        if ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            fm[k.strip()] = v.strip().strip('"')
    return fm, m.group(2)


def short(text, n=140):
    text = re.sub(r"\s+", " ", text or "").strip()
    return text if len(text) <= n else text[: n - 1].rstrip() + "..."


def first_line(body, heading):
    m = re.search(rf"^## {re.escape(heading)}\s*\n(.*?)(?=^## |\Z)", body, re.S | re.M)
    return short(m.group(1)) if m else ""


def modules():
    try:
        return json.loads((CODE_ROOT / "modules.json").read_text(encoding="utf-8")).get("modules", [])
    except (OSError, json.JSONDecodeError):
        return []


def packs():
    """Installed agent packs: packs/<id>/pack.json with a matching id. Folders starting with _ are skipped."""
    out = []
    base = CODE_ROOT / "packs"
    for d in sorted(p for p in base.iterdir() if p.is_dir() and not p.name.startswith(("_", "."))) if base.exists() else []:
        try:
            j = json.loads((d / "pack.json").read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if j.get("id") == d.name:
            out.append({"id": j["id"], "name": j.get("name", j["id"]), "version": j.get("version", ""),
                        "modules": j.get("modules", []), "lead": j.get("lead", "")})
    return out


def tasks():
    try:
        return rel_dates(json.loads(TASKS.read_text(encoding="utf-8"))).get("tasks", [])
    except (OSError, json.JSONDecodeError):
        return []


def build_queue():
    items = []
    for t in tasks():
        if t.get("status") in OPEN_STATUS:
            stuck = t["status"] == "stuck"
            items.append({"id": f"task:{t['id']}", "source": "task", "date": (t.get("updated") or "")[:10],
                          "title": t.get("goal", t["id"]), "status": t["status"], "area": t.get("area", ""),
                          "owner": t.get("owner", ""), "path": t.get("log") or "work/tasks.json",
                          "waits_on": t.get("question") if stuck else t.get("external", ""),
                          "action": ("Answer the question, then /approve back " if stuck else "Read the result, then /approve yes or /approve back ")
                                    + f"task:{t['id']}."})
    props = BRAIN / "proposals"
    for f in sorted(props.glob("*.md")) if props.exists() else []:
        if f.name.lower() == "readme.md":
            continue
        fm, body = frontmatter(f)
        items.append({"id": f"proposal:{f.stem}", "source": "proposal", "date": fm.get("date", "")[:10],
                      "title": fm.get("title") or short(body.strip().splitlines()[0] if body.strip() else f.stem),
                      "conflict": fm.get("conflict", "") == "true", "path": str(f.relative_to(ROOT)),
                      "action": "Approve or reject with /approve."})
    state = ROOT / data_dir("content") / "state.json"
    if state.exists():
        try:
            posts = json.loads(state.read_text(encoding="utf-8")).get("posts", [])
        except (OSError, json.JSONDecodeError):
            posts = []
        for x in posts:
            if x.get("status") == "ready":
                items.append({"id": f"post:{x.get('id')}", "source": "post", "date": x.get("date", ""),
                              "title": short(x.get("caption") or x.get("name") or "post"),
                              "action": "Approve in the Content app (Marketing > Content)."})
    for f in sorted(DRAFTS.glob("*.md")) if DRAFTS.exists() else []:
        if f.name.lower() == "readme.md":
            continue
        fm, body = frontmatter(f)
        if fm.get("status") == "draft":
            items.append({"id": f"outreach:{f.stem}", "source": "outreach", "date": fm.get("date", "")[:10],
                          "title": f"Outreach draft: {fm.get('company') or f.stem}", "path": str(f.relative_to(ROOT)),
                          "action": "Read the draft. Approve, then send it yourself; nothing is sent from here."})
    data = {"made": dt.datetime.now().isoformat(timespec="seconds"), "count": len(items),
            "per_source": {s: sum(1 for i in items if i["source"] == s) for s in ("task", "proposal", "post", "outreach")},
            "items": items}
    if os.environ.get("FOUNDER_AI_OS_READONLY") != "1":  # the demo in the app only reads
        OUT.mkdir(parents=True, exist_ok=True)
        QUEUE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return data


def delivered(days=7):
    since = TODAY - dt.timedelta(days=days)
    rows = []
    for t in sorted(tasks(), key=lambda x: x.get("updated", ""), reverse=True):
        if t.get("status") not in ("done", "live"):
            continue
        try:
            d = dt.date.fromisoformat((t.get("updated") or "")[:10])
        except ValueError:
            continue
        if d >= since:
            rows.append({"date": str(d), "worker": t.get("owner") or t.get("area", ""), "status": t["status"],
                         "task": t.get("goal", t["id"])})
    return rows


def work_state():
    ts = tasks()
    count = lambda s: sum(1 for t in ts if t.get("status") == s)
    return {"todo": count("todo"), "doing": count("doing"), "waiting": count("waiting-approval"), "stuck": count("stuck"),
            "auto_todo": sum(1 for t in ts if t.get("status") == "todo" and t.get("auto"))}


def brain_state():
    k = BRAIN / "knowledge"
    pages = [p for p in k.rglob("*.md")] if k.exists() else []
    def empty(p):  # a placeholder, or a skeleton page that is still a draft without an owner
        fm, _ = frontmatter(p)
        return "{{" in p.read_text(encoding="utf-8", errors="replace") or (fm.get("status") == "draft" and not fm.get("owner"))
    placeholders = sum(1 for p in pages if empty(p))
    reviews = sorted((BRAIN / "output" / "weekly-reviews").glob("*.md")) if (BRAIN / "output" / "weekly-reviews").exists() else []
    return {"pages": len(pages), "with_placeholders": placeholders,
            "last_weekly_review": reviews[-1].stem if reviews else None}


def data_dir(mid):
    """Work folder of an app part: 'data' in modules.json, else a root folder with the part's id."""
    try:
        for m in json.loads((ROOT / "modules.json").read_text(encoding="utf-8")).get("modules", []):
            if m.get("id") == mid and m.get("data"):
                return m["data"].rstrip("/")
    except (OSError, json.JSONDecodeError):
        pass
    return mid


def rel_dates(v):
    # demo files use "@d+3" style dates, relative to today
    if isinstance(v, str) and re.fullmatch(r"@d[+-]\d+", v):
        return str(TODAY + dt.timedelta(days=int(v[2:])))
    if isinstance(v, list):
        return [rel_dates(x) for x in v]
    if isinstance(v, dict):
        return {k: rel_dates(x) for k, x in v.items()}
    return v


def operations():
    """Follow-ups in Sales and deadlines in Projects, read from sales/leads.json and projects/projects.json."""
    week = str(TODAY + dt.timedelta(days=6))
    today = str(TODAY)
    def load(rel, key):
        try:
            return rel_dates(json.loads((ROOT / rel).read_text(encoding="utf-8"))).get(key, [])
        except (OSError, json.JSONDecodeError):
            return []
    leads = [l for l in load("sales/leads.json", "leads") if l.get("stage") not in ("won", "lost", "nurture")]
    projects = [p for p in load("projects/projects.json", "projects") if p.get("status") not in ("delivered", "stopped")]
    return {
        "sales": {"open": len(leads),
                  "due_today": sum(1 for l in leads if l.get("nextDate") and l["nextDate"] <= today),
                  "no_next_step": sum(1 for l in leads if not l.get("nextAction") and not l.get("nextDate")),
                  "follow_up": [{"company": l.get("company", ""), "next": l.get("nextAction", ""), "date": l.get("nextDate", "")}
                                for l in sorted(leads, key=lambda x: x.get("nextDate") or "9999") if l.get("nextDate") and l["nextDate"] <= today][:8]},
        "projects": {"active": len(projects),
                     "overdue": sum(1 for p in projects if p.get("deadline") and p["deadline"] < today),
                     "due_week": sum(1 for p in projects if p.get("deadline") and today <= p["deadline"] <= week),
                     "ready": sum(1 for p in projects if p.get("status") == "ready")},
    }


def set_status(item_id, new, note):
    if item_id.startswith("outreach:"):
        f = DRAFTS / f"{item_id[9:]}.md"
        new = {"done": "approved", "sent-back": "sent-back"}.get(new, new)
    elif item_id.startswith("task:"):
        import subprocess
        cmd = [sys.executable, str(CODE_ROOT / "work" / "task.py"), "approve" if new == "done" else "back", item_id[5:]]
        r = subprocess.run(cmd + (["--note", note] if note else []), capture_output=True, text=True, cwd=CODE_ROOT)
        print((r.stdout or r.stderr).strip())
        build_queue()
        return
    else:
        sys.exit("Only tasks and outreach drafts can be set here. Proposals are approved with /approve, posts in the app.")
    if not f.exists():
        sys.exit(f"Not found: {f.relative_to(ROOT)}")
    text = f.read_text(encoding="utf-8")
    text = re.sub(r"^status: .*$", f"status: {new}", text, count=1, flags=re.M)
    line = f"- {dt.datetime.now():%Y-%m-%d %H:%M} {new}" + (f": {note}" if note else "")
    text = text.rstrip() + ("\n\n## Approval\n" if "## Approval" not in text else "\n") + line + "\n"
    f.write_text(text, encoding="utf-8")
    build_queue()
    print(f"{item_id} -> {new}")


def markdown(q, rows, brain, mods):
    out = [f"# Today, {TODAY:%A %d %B %Y}", "",
           f"Waiting for you: **{q['count']}** (tasks {q['per_source']['task']}, proposals "
           f"{q['per_source']['proposal']}, posts {q['per_source']['post']}, outreach drafts {q['per_source']['outreach']}). "
           f"Finished in 7 days: **{len(rows)}**. Work graph: {work_state()['doing']} doing, {work_state()['todo']} todo "
           f"({work_state()['auto_todo']} auto, for /workloop), {work_state()['stuck']} stuck.",
           "", "<!-- BRIEFING -->", "", "## Waiting for you", ""]
    out += [f"- `{i['id']}` {i['title']} ({i['date'] or 'no date'})" + (f": {i['waits_on']}" if i.get("waits_on") else "")
            + f". {i['action']}" for i in q["items"]] or ["- Nothing."]
    out += ["", "## Finished, last 7 days", ""]
    out += [f"- {r['date']} · {r['worker']} · {r['status']} · {r['task']}" for r in rows] or ["- Nothing logged."]
    out += ["", "## Brain", "",
            f"- Pages in knowledge/: {brain['pages']}, still with placeholders: {brain['with_placeholders']}"
            + (" (run /start)" if brain["with_placeholders"] else ""),
            f"- Last weekly review: {brain['last_weekly_review'] or 'none yet'}", ""]
    ops = operations()
    if ops["sales"]["open"] or ops["projects"]["active"]:
        out += ["## Sales and Projects", "",
                f"- Leads to follow up today or overdue: {ops['sales']['due_today']} (open leads: {ops['sales']['open']}, without a next step: {ops['sales']['no_next_step']})",
                f"- Projects overdue: {ops['projects']['overdue']}, due this week: {ops['projects']['due_week']}, ready for delivery: {ops['projects']['ready']}", ""]
    out += ["## Modules", ""]
    out += [f"- {m.get('name', m.get('id'))}: {'on' if m.get('enabled') else 'off'} · agent {m.get('agent', 'basic')}"
            for m in mods] or ["- modules.json not found."]
    out += ["", "## Agent packs", ""]
    out += [f"- {p['name']} {p['version']} · serves {', '.join(p['modules']) or 'no module'}"
            for p in packs()] or ["- None installed. The operator uses the base skills."]
    return "\n".join(out) + "\n"


def page(q, rows, brain, mods):
    e = html.escape
    def li(items, empty):
        return "".join(items) or f'<p class="mc-empty">{e(empty)}</p>'
    queue = li([f'<li><span class="mc-pill mc-{e(i["source"])}">{e(i["source"])}</span> {e(i["title"])}'
                f'<small>{e(i["date"] or "")} · {e(i["action"])}</small></li>' for i in q["items"]], "Nothing waits for you.")
    done = li([f'<li>{e(r["task"])}<small>{e(r["date"])} · {e(r["worker"])} · {e(r["status"])}</small></li>'
               for r in rows], "Nothing logged in the last 7 days.")
    mod = li([f'<li>{e(m.get("name", m.get("id", "")))}<small>{"on" if m.get("enabled") else "off"} · '
              f'{e(m.get("agent", "basic"))}</small></li>' for m in mods], "modules.json not found.")
    kit = "../../../apps/ui-kit"
    return f"""<!doctype html>
<html lang="en" data-variant="product">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Today · Mission Control</title>
<link rel="stylesheet" href="{kit}/tokens.css"><link rel="stylesheet" href="{kit}/kit.css">
<link rel="stylesheet" href="{kit}/werkruimte.css">
<style>
body{{margin:0;background:var(--wr-paper,#F4EFE6);color:var(--wr-ink,#221D17);font-family:var(--wr-sans,system-ui)}}
main{{max-width:1040px;margin:0 auto;padding:40px 16px}}
h1{{font-family:var(--wr-serif,Georgia);font-weight:400;font-size:clamp(32px,5vw,46px);margin:0 0 8px}}
.mc-lead{{color:var(--wr-ink-2,#4A4339);margin:0 0 32px}}
.mc-grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}}
section{{background:var(--wr-card,#FFFEFB);border:1px solid var(--wr-line,#E6DDCE);border-radius:16px;padding:20px}}
h2{{font-size:17px;margin:0 0 12px}} ul{{list-style:none;margin:0;padding:0}}
li{{padding:10px 0;border-top:1px solid var(--wr-line,#E6DDCE)}} li:first-child{{border-top:0}}
small{{display:block;color:var(--wr-ink-3,#6B6254);margin-top:4px}}
.mc-pill{{font-size:12px;padding:2px 8px;border-radius:99px;background:var(--wr-paper-2,#EDE6DA);margin-right:6px}}
.mc-empty{{color:var(--wr-ink-3,#6B6254);margin:0}}
@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{--wr-paper:#1C1916;--wr-card:#26221E;--wr-ink:#F2ECE2;--wr-ink-2:#D6CEC2;--wr-ink-3:#B3A99B;--wr-line:#3A342D;--wr-paper-2:#302A24}}}}
</style></head>
<body><main>
<h1>Today</h1>
<p class="mc-lead">{TODAY:%A %d %B %Y} · waiting for you: {q['count']} · finished in 7 days: {len(rows)}</p>
<div class="mc-grid">
<section><h2>Waiting for you</h2><ul>{queue}</ul></section>
<section><h2>Finished, last 7 days</h2><ul>{done}</ul></section>
<section><h2>Brain</h2><ul><li>Pages in knowledge<small>{brain['pages']} pages, {brain['with_placeholders']} with placeholders</small></li>
<li>Last weekly review<small>{e(brain['last_weekly_review'] or 'none yet')}</small></li></ul></section>
<section><h2>Modules</h2><ul>{mod}</ul></section>
</div></main></body></html>
"""


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--out", action="store_true")
    a.add_argument("--queue", action="store_true")
    a.add_argument("--json", action="store_true")
    a.add_argument("--done")
    a.add_argument("--back")
    a.add_argument("--note", default="")
    args = a.parse_args()
    if args.done:
        return set_status(args.done, "done", args.note)
    if args.back:
        return set_status(args.back, "sent-back", args.note)
    q = build_queue()
    if args.queue:
        print(json.dumps(q, ensure_ascii=False, indent=2))
        return
    rows, brain, mods = delivered(), brain_state(), modules()
    if args.json:
        print(json.dumps({"date": str(TODAY), "queue": q, "delivered": rows, "work": work_state(), "brain": brain, "operations": operations(),
                          "modules": [{"id": m.get("id"), "name": m.get("name"), "enabled": m.get("enabled"), "agent": m.get("agent", "basic")} for m in mods],
                          "packs": packs()},
                         ensure_ascii=False))
        return
    md = markdown(q, rows, brain, mods)
    if args.out:
        (OUT / "today.md").write_text(md, encoding="utf-8")
        (OUT / "today.html").write_text(page(q, rows, brain, mods), encoding="utf-8")
        print(f"Written: {(OUT / 'today.md').relative_to(ROOT)}, today.html, queue.json")
    else:
        print(md)


if __name__ == "__main__":
    main()
