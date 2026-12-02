#!/usr/bin/env python3
"""Installer of Founder AI OS.

Run it once in the folder you cloned:  python3 install.py

What it does:
  1. Checks your machine: Python 3.8 or newer, Node.js 20 or newer (for the apps), Claude Code (the engine).
  2. Creates the working folders that git ignores (your own output and data).
  3. Writes founder-ai-os.json with the version, the date and the modules that are on.
  4. With --with-api: runs `npm install` in each app, for the optional Claude API key route. Without it, the apps
     use Claude Code and need no packages.
  5. Tells you the next three steps.

What it never does: overwrite your files, delete anything, send anything anywhere. Only --with-api uses the network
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


def main():
    a = argparse.ArgumentParser(description="Install Founder AI OS in this folder.")
    a.add_argument("--with-api", action="store_true", help="also run npm install in the apps (Claude API key route)")
    a.add_argument("--dry", action="store_true", help="show what would happen, change nothing")
    args = a.parse_args()

    print(f"Founder AI OS {VERSION}\n")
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
        print("\n  Claude Code is the engine of the Chief of Staff and the operator: https://claude.com/claude-code")

    folders = ["company-brain/output/dispatch", "company-brain/output/mission-control",
               "company-brain/output/weekly-reviews", "operator/output", "packs", "sales/drafts"]
    modules = json.loads((ROOT / "modules.json").read_text(encoding="utf-8")).get("modules", [])
    print("\nFolders:")
    for f in folders:
        p = ROOT / f
        print(f"  {'exists ' if p.exists() else 'create '} {f}")
        if not args.dry:
            p.mkdir(parents=True, exist_ok=True)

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
  2. Open this folder in Claude Code (`claude` in a terminal here). Go into company-brain/ and run /start.
  3. Back in the root folder, run /today. The app shows the same queue under Home.
""")


if __name__ == "__main__":
    main()
