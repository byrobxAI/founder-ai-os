#!/usr/bin/env python3
"""Pack install test. Copies this folder to a temporary folder, installs a pack there and checks the result.

  1. install.py registers the pack: modules.json > content > agent becomes the pack id, the pack's skills land in
     .claude/skills/, its team rules in .claude/rules/pack-<id>.md, the lead is not copied as an agent (the
     operator is the main session) and .claude/packs.json lists the copies.
  2. Mission Control (/api/playbook) shows the pack's skills with the pack id as label, not twice as basic.
  3. The Content app takes the pack's hook-writer before its own (label = pack id), and ignores a pack whose
     pack.json serves another app (filter on `modules`).
  4. install.py --remove-pack sets the part back to basic and removes the copies in .claude/.

Usage:  python3 apps/mission-control/tests/test_packs.py [path/to/pack ...]
        No path: the example pack in examples/pack-template/example-team.
Needs Python 3 and Node.js. Changes nothing in this folder. Exit code 0 = PASS.
"""
import json, shutil, socket, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SKIP = shutil.ignore_patterns(".git", "node_modules", "__pycache__", "data", ".DS_Store")
fails = []


def check(ok, msg):
    print(("  PASS  " if ok else "  FAIL  ") + msg)
    if not ok:
        fails.append(msg)


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def get(port, path, tries=40):
    for _ in range(tries):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=2) as r:
                return json.loads(r.read().decode())
        except Exception:
            time.sleep(0.5)
    return None


def serve(cmd, cwd, port):
    import os
    return subprocess.Popen(cmd, cwd=cwd, env={**os.environ, "PORT": str(port)}, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)


def test(pack_src, tmp):
    pack = json.loads((pack_src / "pack.json").read_text(encoding="utf-8"))
    pid, lead = pack["id"], pack["lead"]
    print(f"\n{pid} {pack.get('version', '')}")
    dst = tmp / "packs" / pid
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(pack_src, dst, ignore=SKIP)

    r = subprocess.run([sys.executable, "install.py"], cwd=tmp, capture_output=True, text=True)
    check(r.returncode == 0, f"install.py runs ({r.returncode})")
    check(f"  {pid} " in r.stdout and "NOT installed" not in r.stdout, "install.py registers the pack")
    mods = {m["id"]: m for m in json.loads((tmp / "modules.json").read_text())["modules"]}
    for mid in pack["modules"]:
        if mid in mods:
            check(mods[mid].get("agent") == pid, f"modules.json {mid}.agent = {pid}")
        else:
            check(f"{mid}: this part is not in modules.json yet" in r.stdout, f"{mid} reported as a part that does not exist yet")

    man = json.loads((tmp / ".claude" / "packs.json").read_text()) if (tmp / ".claude" / "packs.json").exists() else {}
    copies = man.get(pid, [])
    check(bool(copies) and all((tmp / c).exists() for c in copies), f".claude/packs.json lists {len(copies)} copies that exist")
    check(f".claude/rules/pack-{pid}.md" in copies, f"team rules in .claude/rules/pack-{pid}.md")
    check(not (tmp / ".claude" / "agents" / f"{lead}.md").exists(), f"lead {lead} is not copied as an agent")
    for d in sorted((dst / "skills").iterdir()) if (dst / "skills").exists() else []:
        if (d / "SKILL.md").exists():
            check((tmp / ".claude" / "skills" / d.name / "SKILL.md").exists(), f"skill {d.name} in .claude/skills/")

    port = free_port()
    shell = serve(["node", "apps/mission-control/server.mjs"], tmp, port)
    try:
        pb = get(port, "/api/playbook")
        check(pb is not None, "Mission Control /api/playbook answers")
        if pb:
            groups = {g["id"]: g for g in pb.get("groups", [])}
            check(f"pack-{pid}" in groups and groups[f"pack-{pid}"]["name"] == pack["name"], "playbook shows the pack by its name")
            basic = [x["name"] for g in pb.get("groups", []) if g["id"] == "rhythm" for x in g["skills"]]
            check(not any(c.startswith(".claude/skills/") and Path(c).name in basic for c in copies), "pack skills not listed twice as basic")
            check(any(p["id"] == pid for p in pb.get("packs", [])), "playbook lists the pack")
        st = get(port, "/api/state")
        if st and pack["modules"] and pack["modules"][0] in mods:
            m = next(x for x in st["modules"] if x["id"] == pack["modules"][0])
            check(m.get("agent") == pid, f"/api/state: menu label of {m['id']} is {pid}")
    finally:
        shell.terminate()

    mc = subprocess.run([sys.executable, "apps/mission-control/mission_control.py", "--json"], cwd=tmp, capture_output=True, text=True)
    check(mc.returncode == 0 and any(p["id"] == pid for p in json.loads(mc.stdout or "{}").get("packs", [])), "Mission Control lists the pack")

    for app in [a for a in ("content", "ads") if a in pack["modules"]]:
        app_skills = sorted(d.name for d in (dst / "skills").iterdir() if (d / "SKILL.md").exists()) if (dst / "skills").exists() else []
        if not app_skills:
            continue
        port = free_port()
        srv = serve(["node", "server.mjs"], tmp / "apps" / app, port)
        try:
            if app == "content":
                data = get(port, "/api/playbook")
                items = json.dumps(data or {})
                check(data is not None and f'"label": "{pid}"' in items, f"Content app shows skills with label {pid}")
            else:
                data = get(port, "/api/settings") or {}
                known = data.get("skills", {})
                on = [s for s in app_skills if known.get(s)]
                check(bool(on) and all(known[s] for s in app_skills if s in known),
                      f"Ads app finds the pack skills ({len(on)} of {len([s for s in app_skills if s in known])} it knows)")
        finally:
            srv.terminate()

    r = subprocess.run([sys.executable, "install.py", "--remove-pack", pid], cwd=tmp, capture_output=True, text=True)
    mods = {m["id"]: m for m in json.loads((tmp / "modules.json").read_text())["modules"]}
    check(all(mods[m].get("agent") == "basic" for m in pack["modules"] if m in mods), "--remove-pack sets the parts back to basic")
    # a copy with the same name that another installed pack owns (shared skills of a bundle) may stay
    others = {r for k, rels in (json.loads((tmp / ".claude" / "packs.json").read_text()) if (tmp / ".claude" / "packs.json").exists() else {}).items() if k != pid for r in rels}
    check(not any((tmp / c).exists() for c in copies if c not in others), "--remove-pack removes the copies in .claude/")
    shutil.move(str(dst), str(tmp / f"_removed-{pid}"))
    subprocess.run([sys.executable, "install.py"], cwd=tmp, capture_output=True, text=True)


def filter_test(tmp):
    """A pack that serves only ads must not change the Content app's labels."""
    print("\nmodules filter")
    other = tmp / "packs" / "ads-only"
    (other / "skills" / "hook-writer").mkdir(parents=True)
    (other / "pack.json").write_text(json.dumps({"schema": 1, "id": "ads-only", "name": "Ads only", "version": "0.0.1",
                                                 "modules": ["ads"], "worker": "x", "lead": "x", "routes": []}))
    (other / "skills" / "hook-writer" / "SKILL.md").write_text("---\nname: hook-writer\ndescription: test\n---\n\ntest\n")
    port = free_port()
    srv = serve(["node", "server.mjs"], tmp / "apps" / "content", port)
    try:
        data = get(port, "/api/playbook")
        check(data is not None and '"ads-only"' not in json.dumps(data), "Content app ignores a pack that serves only ads")
    finally:
        srv.terminate()
    shutil.move(str(other), str(tmp / "_removed-ads-only"))


def main():
    packs = [Path(p).resolve() for p in sys.argv[1:]] or [ROOT / "examples" / "pack-template" / "example-team"]
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t) / "os"
        shutil.copytree(ROOT, tmp, ignore=SKIP)
        for p in packs:
            test(p, tmp)
        filter_test(tmp)
    print(f"\npack test: {'FAIL, ' + str(len(fails)) + ' problem(s)' if fails else 'PASS'}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
