#!/usr/bin/env python3
"""The data of shared/data for the phones that already have the app: they look once a day and take what has changed (FreshData on both).
  publish_data.py FOLDER            FOLDER is a fresh clone of TECHANDESIGNS/riderwave: copies, writes the list, commits, pushes
  publish_data.py --manifest DIR    only the list, for the weekly job of that repository
The shape of a file in v1 never changes: published apps read it. A new shape is a new folder."""
import hashlib, json, pathlib, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
WORKFLOW = """name: data
on:
  schedule: [{cron: "20 4 * * 1"}]
  workflow_dispatch:
permissions: {contents: write}
jobs:
  cams:
    runs-on: ubuntu-latest
    timeout-minutes: 120
    steps:
      - uses: actions/checkout@v4
      - run: DATA=data/v1 python3 tools/speedcams.py && python3 tools/publish_data.py --manifest data/v1
      - run: |
          git config user.name "Rider Wave data"; git config user.email "actions@users.noreply.github.com"
          git add data && (git diff --cached --quiet || (git commit -m "Speed cameras of the week" && git push))
"""
def manifest(d):
    d = pathlib.Path(d); (d / "manifest.json").write_text(json.dumps({f.stem: hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(d.glob("*.json")) if f.stem != "manifest"}, indent=1) + "\n")
if __name__ == "__main__":
    if sys.argv[1:2] == ["--manifest"]: manifest(sys.argv[2]); sys.exit()
    if len(sys.argv) != 2: sys.exit(__doc__)
    out = pathlib.Path(sys.argv[1]).resolve(); git = lambda *a: subprocess.run(["git", "-C", str(out), *a], check=True, capture_output=True, text=True).stdout.strip()
    if "TECHANDESIGNS/riderwave" not in git("remote", "get-url", "origin"): sys.exit("that folder is not a clone of TECHANDESIGNS/riderwave")
    d = out / "data/v1"; d.mkdir(parents=True, exist_ok=True); date = lambda f: json.loads(f.read_text())["date"] if f.exists() else ""
    for f in (ROOT / "shared/data").glob("*.json"):
        json.loads(f.read_text())
        if f.name != "speedcams.json" or date(f) >= date(d / f.name): shutil.copy(f, d / f.name) # the weekly list may be newer than mine
    (out / "tools").mkdir(exist_ok=True); [shutil.copy(ROOT / "tools" / n, out / "tools" / n) for n in ("speedcams.py", "publish_data.py")]
    manifest(d); git("add", "-A", "data", "tools")
    if git("diff", "--cached", "--name-only"): git("commit", "-m", "Data for the apps"); git("push"); print(git("log", "--oneline", "-1"))
    w = out / ".github/workflows/data.yml"; w.parent.mkdir(parents=True, exist_ok=True); w.write_text(WORKFLOW); git("add", ".github")
    if git("diff", "--cached", "--name-only"): # the weekly job: GitHub wants a permission of its own, given once by the owner: gh auth refresh -h github.com -s workflow
        git("commit", "-m", "The weekly job of the speed cameras")
        try: git("push"); print("weekly job online")
        except subprocess.CalledProcessError: git("reset", "--soft", "HEAD~1"); git("reset", "-q"); sys.exit("data online, weekly job NOT: run gh auth refresh -h github.com -s workflow, then this again")
