#!/usr/bin/env python3
"""Add-on test. Copies this folder to a temporary folder, puts every studio from addons.json in apps/<id>/ and a skill
pack in packs/, and checks that the shell sees them and can start each studio, normally and in demo mode.

  1. Without add-ons: every studio is listed as not installed and is not a part of the menu.
  2. With a studio in apps/<id>/: /api/state marks it installed and adds it as a part with its port.
  3. POST /api/apps/<id>/start starts it on its port; with --demo on its demo port, with its demo env.
  4. A skill pack in packs/ is registered by install.py without changing the agent of any part.

By default each studio is a small stand-in app (package.json plus server.mjs) that reports its port and env.
Give a real studio folder with  id=path  to test that one instead, for example:
  python3 apps/mission-control/tests/test_addons.py design-studio=../design-studio
A real skill pack the same way:  reel-edit=path/to/packs/reel-edit

Needs Python 3 and Node.js. Changes nothing in this folder. Exit code 0 = PASS.
"""
import json, shutil, socket, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SKIP = shutil.ignore_patterns(".git", "node_modules", "__pycache__", ".DS_Store")
fails = []

STAND_IN = """import http from 'node:http';
const port = Number(process.env.PORT || 0);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => /DEMO/.test(k)));
http.createServer((req, res) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ standIn: true, port, env, args: process.argv.slice(2) })); }).listen(port, '127.0.0.1');
"""


def check(ok, msg):
    print(("  PASS  " if ok else "  FAIL  ") + msg)
    if not ok:
        fails.append(msg)


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def port_open(port):
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", port)) == 0


def req(port, path, method="GET", tries=40):
    for _ in range(tries):
        try:
            r = urllib.request.Request(f"http://127.0.0.1:{port}{path}", method=method, data=b"{}" if method == "POST" else None,
                                       headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(r, timeout=20) as res:
                body = res.read().decode()
                try:
                    return json.loads(body)
                except json.JSONDecodeError:
                    return {"raw": body[:200]}
        except Exception:
            time.sleep(0.5)
    return None


def shell(tmp, demo=False):
    port = free_port()
    args = ["node", "apps/mission-control/server.mjs"] + (["--demo"] if demo else [])
    import os
    p = subprocess.Popen(args, cwd=tmp, env={**os.environ, "PORT": str(port)}, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    return p, port


def stop(p):
    p.terminate()
    try:
        p.wait(timeout=10)
    except subprocess.TimeoutExpired:
        p.kill()


def main():
    real = dict(a.split("=", 1) for a in sys.argv[1:] if "=" in a)
    addons = json.loads((ROOT / "addons.json").read_text(encoding="utf-8"))
    studios = addons.get("studios", [])
    busy = [p for s in studios if s.get("app") for p in (s["app"]["port"], s["app"].get("demoPort")) if p and port_open(p)]
    if busy:
        sys.exit(f"Ports already in use: {busy}. Stop those apps first, the test starts studios on their own ports.")
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t) / "os"
        shutil.copytree(ROOT, tmp, ignore=SKIP)
        subprocess.run([sys.executable, "install.py"], cwd=tmp, capture_output=True, text=True)

        print("\nwithout add-ons")
        p, port = shell(tmp)
        try:
            st = req(port, "/api/state") or {}
            listed = {s["id"]: s for s in (st.get("addons") or {}).get("studios", [])}
            check(set(listed) == {s["id"] for s in studios}, f"all {len(studios)} studios listed")
            check(not any(s["installed"] for s in listed.values()), "none installed")
            check(not any(m.get("addon") for m in st.get("modules", [])), "no studio in the menu")
        finally:
            stop(p)

        print("\nstudios in apps/<id>/")
        for s in studios:
            dst = tmp / "apps" / s["id"]
            if s["id"] in real:
                shutil.copytree(Path(real[s["id"]]).resolve(), dst, ignore=SKIP)
            else:
                dst.mkdir(parents=True)
                (dst / "package.json").write_text(json.dumps({"name": s["id"], "private": True, "type": "module", "scripts": {"start": "node server.mjs"}}))
                (dst / "server.mjs").write_text(STAND_IN)
        pack = tmp / "packs" / "reel-edit"
        if "reel-edit" in real:
            shutil.copytree(Path(real["reel-edit"]).resolve(), pack, ignore=SKIP)
        if not (pack / "pack.json").exists():
            (pack / "skills" / "reel-cut").mkdir(parents=True)
            (pack / "pack.json").write_text(json.dumps({"schema": 1, "id": "reel-edit", "type": "skills", "name": "Reel edit pack", "version": "0.0.1", "modules": ["content"]}))
            (pack / "skills" / "reel-cut" / "SKILL.md").write_text("---\nname: reel-cut\ndescription: test\n---\n\ntest\n")
        before = {m["id"]: m.get("agent") for m in json.loads((tmp / "modules.json").read_text())["modules"]}
        r = subprocess.run([sys.executable, "install.py"], cwd=tmp, capture_output=True, text=True)
        check(r.returncode == 0 and "reel-edit" in r.stdout and "reel-edit: NOT installed" not in r.stdout, "install.py accepts the skill pack")
        after = {m["id"]: m.get("agent") for m in json.loads((tmp / "modules.json").read_text())["modules"]}
        check(before == after, "the skill pack changes no agent")

        for demo in (False, True):
            print(f"\nshell{' --demo' if demo else ''}")
            p, port = shell(tmp, demo)
            try:
                st = req(port, "/api/state") or {}
                listed = {x["id"]: x for x in (st.get("addons") or {}).get("studios", [])}
                mods = {m["id"]: m for m in st.get("modules", [])}
                teams = {x["id"]: x for x in (st.get("addons") or {}).get("teams", [])}
                check(teams.get("reel-edit", {}).get("installed") is True, "reel-edit pack detected")
                for s in studios:
                    sid = s["id"]
                    check(listed.get(sid, {}).get("installed") is True, f"{sid}: detected as installed")
                    m = mods.get(sid)
                    check(bool(m) and m.get("group") == s["menu"]["group"] and m.get("name") == s["menu"]["name"], f"{sid}: in the menu as {s['menu']['name']}")
                    if not s.get("app"):
                        continue
                    want = s["app"].get("demoPort", s["app"]["port"]) if demo else s["app"]["port"]
                    check(bool(m) and (m.get("status") or {}).get("port") == want, f"{sid}: port {want}")
                    res = req(port, f"/api/apps/{sid}/start", method="POST", tries=1) or {}
                    check(res.get("ok") is True and res.get("port") == want, f"{sid}: starts on {want} ({res.get('error', 'ok')})")
                    hit = req(want, "/", tries=20)
                    check(hit is not None, f"{sid}: answers on {want}")
                    if hit and hit.get("standIn") and demo:
                        env = (s["app"].get("demo") or {}).get("env", {})
                        check(all(hit["env"].get(k) == v for k, v in env.items()), f"{sid}: demo env {env}")
            finally:
                stop(p)
            for _ in range(20):
                if not any(port_open(x) for s in studios if s.get("app") for x in (s["app"]["port"], s["app"].get("demoPort")) if x):
                    break
                time.sleep(0.5)
    print(f"\nadd-on test: {'FAIL, ' + str(len(fails)) + ' problem(s)' if fails else 'PASS'}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
