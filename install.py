#!/usr/bin/env python3
"""Installer of Founder AIOS.

Run it once in the folder you cloned:  python3 install.py

What it does:
  1. Checks your machine: Python 3.8 or newer, Node.js 20 or newer (for the apps), Claude Code (the engine).
  2. Creates the working folders that git ignores (your own output and data).
  3. Writes founder-ai-os.json with the version, the date and the modules that are on.
  4. Installs the agent packs in packs/: reads each packs/<id>/pack.json, checks it, copies the pack's skills to
     .claude/skills/, its checker agents to .claude/agents/ and its team rules to .claude/rules/pack-<id>.md, so the
     operator works with them directly. Sets the `agent` field of the modules the pack serves to the pack id (the menu
     shows it as a label). The copies are listed in .claude/packs.json.
     --remove-pack <id> removes those copies again (never your own files) and sets the modules back to "basic".
  5. With --with-api: runs `npm install` in each app, for the optional Claude API key route. Without it, the apps
     use Claude Code and need no packages.
  6. Tells you the next three steps.

What it never does: overwrite your files, delete anything it did not copy itself, send anything anywhere. Only --with-api uses the network
(npm).
"""
import argparse, datetime as dt, json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VERSION = (ROOT / "VERSION").read_text().strip() if (ROOT / "VERSION").exists() else "0.0.0"


def check(name, cmd, minimum=None):
    exe = shutil.which(cmd[0])
    if not exe:
        return False, f"{name}: not found"
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=20).stdout.strip()
    except Exception as e:  # noqa: BLE001
        return False, f"{name}: could not run ({e})"
    if minimum:
        m = re.search(r"(\d+)\.(\d+)", out)
        if not m or (int(m.group(1)), int(m.group(2))) < minimum:
            return False, f"{name}: {out or 'unknown version'} (need {minimum[0]}.{minimum[1]} or newer)"
    return True, f"{name}: {out.splitlines()[0] if out else 'ok'}"


PACK_REQUIRED = ["schema", "id", "name", "version", "modules"]
# a skill pack ("type": "skills") only adds skills in skills/: no team folder, no routes, no menu label
SKILL_PACK_REQUIRED = ["schema", "id", "name", "version"]


def read_packs():
    """Every packs/<id>/pack.json, with the problems found. A folder without pack.json is not a pack."""
    found = []
    base = ROOT / "packs"
    for d in sorted(p for p in base.iterdir() if p.is_dir()) if base.exists() else []:
        pj = d / "pack.json"
        if not pj.exists():
            continue
        problems = []
        try:
            pack = json.loads(pj.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            found.append(({"id": d.name}, [f"pack.json is not valid JSON ({e})"]))
            continue
        required = SKILL_PACK_REQUIRED if pack.get("type") == "skills" else PACK_REQUIRED
        problems += [f"pack.json misses '{k}'" for k in required if k not in pack]
        if pack.get("schema") not in (1,):
            problems.append(f"unknown schema {pack.get('schema')}")
        if pack.get("id") != d.name:
            problems.append(f"id '{pack.get('id')}' differs from the folder name '{d.name}'")
        if pack.get("worker") and not (d / pack["worker"] / "CLAUDE.md").exists():
            problems.append(f"team folder {pack['worker']}/ with CLAUDE.md is missing")
        found.append((pack, problems))
    return found


MANIFEST = ROOT / ".claude" / "packs.json"


def _manifest():
    try:
        return json.loads(MANIFEST.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def _remove_copies(pid, man, dry):
    out = []
    for rel in man.pop(pid, []):
        p = ROOT / rel
        if p.exists() and not dry:
            shutil.rmtree(p) if p.is_dir() else p.unlink()
        out.append(f"    removed {rel}")
    return out


def copy_pack(pack, man, dry):
    """Copies the skills, checker agents and team rules of one pack to .claude/. Returns lines to print."""
    pid, base = pack["id"], ROOT / "packs" / pack["id"]
    lines = _remove_copies(pid, man, dry)
    lines = [l.replace("removed", "refresh") for l in lines]
    copies = []
    team = base / pack["worker"] if pack.get("worker") else None
    sources = [("skills", base / "skills")]
    if team:
        sources += [("skills", team / ".claude" / "skills"), ("agents", team / ".claude" / "agents")]
    for kind, src in sources:
        if not src.exists():
            continue
        for item in sorted(src.iterdir()):
            if item.name.startswith((".", "_")):
                continue
            if kind == "agents" and item.stem == pack.get("lead"):
                continue  # the lead's instructions become the team rules; the operator is the main session
            dst = ROOT / ".claude" / kind / item.name
            rel = str(dst.relative_to(ROOT))
            if dst.exists():  # our own old copies were removed above: what is left is yours or another pack's
                who = next((p for p, rels in man.items() if rel in rels), None)
                lines.append(f"    skipped {rel}: already there (" + (f"from {who}" if who else "yours") + ")")
                continue
            if not dry:
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copytree(item, dst) if item.is_dir() else shutil.copy2(item, dst)
            copies.append(rel)
    rules = []
    if team and (team / "CLAUDE.md").exists():
        rules.append(team / "CLAUDE.md")
    lead = team / ".claude" / "agents" / f"{pack.get('lead')}.md" if team and pack.get("lead") else None
    if lead and lead.exists():
        rules.append(lead)
    if rules:
        mods = {m["id"]: m for m in json.loads((ROOT / "modules.json").read_text(encoding="utf-8")).get("modules", [])}
        paths = sorted({f"{mods[m]['path']}**" for m in pack.get("modules", []) if m in mods}
                       | {f"{mods[m]['data']}**" for m in pack.get("modules", []) if mods.get(m, {}).get("data")}
                       | {f"{m}/**" for m in pack.get("modules", [])} | {f"packs/{pid}/**"})
        body = "\n\n".join(re.sub(r"^---\n.*?\n---\n", "", f.read_text(encoding="utf-8"), flags=re.S).strip() for f in rules)
        dst = ROOT / ".claude" / "rules" / f"pack-{pid}.md"
        text = ("---\npaths:\n" + "".join(f"  - \"{p}\"\n" for p in paths) + "---\n\n"
                f"# {pack.get('name', pid)}\n\nRules of this pack for its part. You are still the operator: you do the work "
                "yourself with these rules and the pack's skills. Wherever the text below says to hand work to another agent, "
                "do it yourself; use the pack's agents only to check or to read a lot.\n\n" + body + "\n")
        if not dry:
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(text, encoding="utf-8")
        copies.append(str(dst.relative_to(ROOT)))
    man[pid] = copies
    lines.append(f"    {len(copies)} file(s) in .claude/ (skills, agents, rules)")
    return lines


def register_packs(modules_doc, remove=None, dry=False):
    """Sets modules.json 'agent' to the pack id for each module a valid pack serves. Returns lines to print."""
    mods = {m["id"]: m for m in modules_doc.get("modules", [])}
    lines, changed = [], False
    man = _manifest()
    if remove:
        lines += _remove_copies(remove, man, dry)
        for m in mods.values():
            if m.get("agent") == remove:
                m["agent"] = "basic"; changed = True
                lines.append(f"  {m['id']}: agent {remove} -> basic")
        if not changed:
            lines.append(f"  no part used the pack {remove}")
    packs = read_packs()
    for pack, problems in packs:
        pid = pack.get("id")
        if pid == remove:
            lines.append(f"  {pid}: still in packs/; move the folder out to remove its skills from the apps")
            continue
        if problems:
            lines.append(f"  {pid}: NOT installed: " + "; ".join(problems))
            continue
        lines.append(f"  {pid} {pack.get('version')}: {pack.get('name')}")
        lines += copy_pack(pack, man, dry)
        if pack.get("type") == "skills":
            lines.append("    skill pack: no part changes its label")
            continue
        for mid in pack.get("modules", []):
            m = mods.get(mid)
            if not m:
                lines.append(f"    {mid}: this part is not in modules.json yet; its skills are available anyway")
            elif m.get("agent") != pid:
                if m.get("agent") not in ("basic", None):
                    lines.append(f"    {mid}: was {m.get('agent')}, now {pid}")
                else:
                    lines.append(f"    {mid}: basic -> {pid}")
                m["agent"] = pid; changed = True
            else:
                lines.append(f"    {mid}: {pid} (unchanged)")
    # a module that names a pack that is no longer there falls back to basic
    present = {p.get("id") for p, pr in packs if not pr and p.get("type") != "skills"}
    for m in mods.values():
        if m.get("agent") not in ("basic", None) and m["agent"] not in present and m["agent"] != remove:
            lines.append(f"  {m['id']}: pack {m['agent']} not found in packs/ -> basic")
            m["agent"] = "basic"; changed = True
    # copies of a pack whose folder is gone
    for pid in [k for k in man if k not in {p.get("id") for p, _ in packs}]:
        lines.append(f"  {pid}: folder gone from packs/, removing its copies")
        lines += _remove_copies(pid, man, dry)
    if not dry:
        MANIFEST.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST.write_text(json.dumps(man, indent=2) + "\n", encoding="utf-8")
    if changed and not dry:
        (ROOT / "modules.json").write_text(json.dumps(modules_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if not packs and not remove:
        lines.append("  none (Founder AIOS works fully without; the operator uses the base skills)")
    return lines


def main():
    a = argparse.ArgumentParser(description="Install Founder AIOS in this folder.")
    a.add_argument("--with-api", action="store_true", help="also run npm install in the apps (Claude API key route)")
    a.add_argument("--remove-pack", metavar="ID", help="set the parts of this agent pack back to basic")
    a.add_argument("--dry", action="store_true", help="show what would happen, change nothing")
    args = a.parse_args()

    print(f"Founder AIOS {VERSION}\n")
    if sys.version_info < (3, 8):
        sys.exit("Python 3.8 or newer is needed.")
    results = [check("Python", [sys.executable, "--version"], (3, 8)),
               check("Node.js", ["node", "--version"], (20, 0)),
               check("Claude Code", ["claude", "--version"])]
    for ok, line in results:
        print(("  ok    " if ok else "  MISSING ") + line)
    node_ok, claude_ok = results[1][0], results[2][0]
    if not node_ok:
        print("\n  The apps (Content, Ads) need Node.js 20 or newer: https://nodejs.org")
    if not claude_ok:
        print("\n  Claude Code is the engine of the operator: https://claude.com/claude-code")

    folders = ["brain/output/mission-control", "brain/output/weekly-reviews", "brain/output/week-plans",
               "work/log", "finance/invoices", "media", "packs", "sales/drafts"]
    modules = json.loads((ROOT / "modules.json").read_text(encoding="utf-8")).get("modules", [])
    folders[4:4] = [m["data"].rstrip("/") for m in modules if m.get("data") and m.get("enabled", True)]
    print("\nFolders:")
    for f in folders:
        p = ROOT / f
        print(f"  {'exists ' if p.exists() else 'create '} {f}")
        if not args.dry:
            p.mkdir(parents=True, exist_ok=True)

    modules_doc = json.loads((ROOT / "modules.json").read_text(encoding="utf-8"))
    print("\nAgent packs:")
    for line in register_packs(modules_doc, remove=args.remove_pack, dry=args.dry):
        print(line)

    state = ROOT / "founder-ai-os.json"
    info = {"version": VERSION, "installed": dt.date.today().isoformat(),
            "modules": [m["id"] for m in modules if m.get("enabled")]}
    if state.exists():
        print("\nfounder-ai-os.json exists, left as it is.")
    elif not args.dry:
        state.write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
        print("\nWritten: founder-ai-os.json")

    if args.with_api:
        if not node_ok:
            print("\nSkipped npm install: Node.js is missing.")
        else:
            for m in modules:
                if m.get("app") and (ROOT / m["path"] / "package.json").exists():
                    print(f"\nnpm install in {m['path']}")
                    if not args.dry:
                        subprocess.run(["npm", "install", "--no-audit", "--no-fund"], cwd=ROOT / m["path"])

    print("""
Next:
  1. Start the app: `npm start` (http://localhost:4780), or `npm run demo` for a made-up company.
  2. Open this folder in Claude Code (`claude` in a terminal here) and run /start: it fills the brain with you.
  3. Then /today every morning, and /task for any piece of work. The app shows the same queue under Home.
""")


if __name__ == "__main__":
    main()
