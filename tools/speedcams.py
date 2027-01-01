#!/usr/bin/env python3
"""Fixed speed cameras of the countries where telling drivers is allowed, from OpenStreetMap (ODbL), into shared/data/speedcams.json.
The public repository runs it every Monday by itself (.github/workflows/data.yml there) and the phones take the new list; before a release run it here too: python3 tools/speedcams.py. Keep the countries equal to SpeedCams.allowed in both apps.
A country that doesn't answer keeps what the file already has. Rows: [lat*1e5, lon*1e5, limit or 0, 1 if miles]."""
import json, os, pathlib, re, subprocess, sys, time
OUT = pathlib.Path(os.environ.get("DATA") or pathlib.Path(__file__).resolve().parents[1] / "shared/data") / "speedcams.json"
LANDS = ["IT", "AT", "BE", "CZ", "ES", "FI", "GB", "LU", "NL", "PT", "RS"]
SERVERS = ["https://overpass.private.coffee/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
old = json.loads(OUT.read_text())["cams"] if OUT.exists() else {}
BOXES = {"IT": [(35.4, 6.6, 42, 18.6), (42, 6.6, 44.5, 14), (44.5, 6.6, 47.1, 14)], "AT": [(46.3, 9.5, 49.1, 17.2)], "BE": [(49.4, 2.5, 51.6, 6.4)], "CZ": [(48.5, 12, 51.1, 18.9)], "ES": [(35.9, -9.4, 40, 4.4), (40, -9.4, 43.9, 3.4), (27.5, -18.3, 29.5, -13.3)],
  "FI": [(59.7, 19.2, 63, 31.6), (63, 19.2, 70.1, 31.6)], "GB": [(49.8, -8.2, 52, 1.8), (52, -8.2, 54, 1.8), (54, -8.7, 60.9, 0)], "LU": [(49.4, 5.7, 50.2, 6.6)], "NL": [(50.7, 3.3, 53.6, 7.3)], "PT": [(36.9, -9.6, 42.2, -6.1)], "RS": [(42.2, 18.8, 46.2, 23.1)]}
def rings():
    for cc, rs in json.loads((OUT.parent / "countries.json").read_text()).items():
        for r in rs if cc != "_" and isinstance(rs, list) else []:
            x = y = 0; pts = []
            for i in range(0, len(r) - 1, 2): x += r[i]; y += r[i + 1]; pts.append((x, y))
            yield cc, pts
SHAPES = {}
for cc, pts in rings(): SHAPES.setdefault(cc, []).append(pts)
def inside(cc, lat, lon):
    x, y, odd = lon * 100, lat * 100, False
    for pts in SHAPES[cc]:
        for (ax, ay), (bx, by) in zip(pts, pts[-1:] + pts[:-1]):
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: odd = not odd
    return odd
BUSY = set() # servers that said "too many requests": not asked again in this run
def ask(cc):
    """Boxes, then our own borders: asking a server for a whole country by its border takes it minutes.
    These servers are free and shared: one question at a time, a pause after each, never a second try on a busy one (they block who insists)."""
    out = {}
    for b in BOXES[cc]:
        q = f"[out:json][timeout:40];node[highway=speed_camera]({','.join(map(str, b))});out;"
        for s in SERVERS:
            if s in BUSY: continue
            r = subprocess.run(["curl", "-4", "-s", "-m", "50", "-w", "\n%{http_code}", "-A", "RiderWave/2.0", "--data-urlencode", "data=" + q, s], capture_output=True, text=True).stdout
            body, _, code = r.rpartition("\n"); time.sleep(15)
            if code in ("429", "504", "403"): BUSY.add(s); print(s.split("/")[2], "busy:", code, file=sys.stderr)
            if code != "200": continue
            try: r = json.loads(body)
            except ValueError: continue
            if "remark" not in r: break
        else: return None
        out.update({e["id"]: e for e in r["elements"] if inside(cc, e["lat"], e["lon"])})
    return list(out.values())
def row(e):
    m = e.get("tags", {}).get("maxspeed", ""); n = re.match(r"\d+", m)
    return [round(e["lat"] * 1e5), round(e["lon"] * 1e5), int(n[0]) if n else 0, int("mph" in m)]
for cc in sys.argv[1:] or LANDS:
    got = ask(cc)
    if got and len(got) >= 0.7 * len(old.get(cc, [])): old[cc] = sorted(row(e) for e in got)
    print(cc, len(old.get(cc, [])), "" if got else "KEPT")
    OUT.write_text(json.dumps({"_": "© OpenStreetMap contributors, ODbL. Made by tools/speedcams.py", "date": time.strftime("%Y-%m-%d"), "cams": old}, separators=(",", ":")) + "\n")
