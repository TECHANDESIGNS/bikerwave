// A small map: OpenStreetMap at night, our lines and dots on top. Drag, pinch, wheel, buttons and arrow keys. Asked only by the pages that need one.
// ponytail: tiles of openstreetmap.org, fine for light use; with real traffic change TILES to a paid or own server.
const TILES = "https://tile.openstreetmap.org/";
function mappa(el, { free = false } = {}) {
  const X = lon => (lon + 180) / 360, Y = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2, seen = new Map(), fingers = new Map();
  let z = 5, cx = .53, cy = .36, lines = [], dots = [], due = 0;
  el.classList.add("map"); if (free) el.classList.add("free"); el.tabIndex = 0;
  el.innerHTML = `<div class="tiles" aria-hidden="true"></div><svg aria-hidden="true"></svg><div class="zoom"><button type="button" aria-label="${tr("Avvicina")}">+</button><button type="button" aria-label="${tr("Allontana")}">–</button></div><a class="by" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`;
  const [tiles, svg] = el.children;
  const paint = () => { due = 0; const w = el.clientWidth, h = el.clientHeight, S = 256 * 2 ** z, ox = cx * S - w / 2, oy = cy * S - h / 2, t = Math.max(0, Math.min(18, Math.round(z))), n = 2 ** t, s = S / n, want = []; if (!w) return;
    for (let x = Math.floor(ox / s); x * s < ox + w; x++) for (let y = Math.max(0, Math.floor(oy / s)); y < n && y * s < oy + h; y++) { const k = t + "/" + x + "/" + y; want.push(k); if (!seen.has(k)) { const i = new Image(); i.alt = ""; i.src = TILES + t + "/" + (x % n + n) % n + "/" + y + ".png"; i.onload = i.onerror = ask; tiles.append(i); seen.set(k, i); } }
    const all = want.every(k => seen.get(k).complete);
    for (const [k, i] of seen) { const [q, x, y] = k.split("/").map(Number), side = S / 2 ** q; if (!want.includes(k) && (all || seen.size > 90)) { i.remove(); seen.delete(k); } else { i.style.zIndex = q == t ? 1 : 0; i.style.width = i.style.height = side + .6 + "px"; i.style.transform = `translate(${(x * side - ox).toFixed(1)}px,${(y * side - oy).toFixed(1)}px)`; } }   // the old zoom stays under until the new one is here
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = lines.map(l => { const d = "M" + l.q.map(p => (p[0] * S - ox).toFixed(1) + " " + (p[1] * S - oy).toFixed(1)).join("L"); return `<path d="${d}" stroke="var(--bg)" stroke-width="${l.w + 4}" stroke-opacity=".7"/><path d="${d}" stroke="${l.c}" stroke-width="${l.w}"/>`; }).join("") + dots.map(o => { const x = X(o.lon) * S - ox, y = Y(o.lat) * S - oy, half = (o.t || "").length * 4.2, dx = Math.max(6 + half - x, Math.min(0, w - (y < 125 ? 60 : 6) - half - x)); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${o.live ? `<circle class="ping" r="11"/>` : ""}<circle r="8" fill="${o.c || "var(--text)"}" stroke="var(--bg)" stroke-width="3"/>${o.t ? `<text x="${x > 0 && x < w ? dx.toFixed(1) : 0}" y="-15">${esc(o.t)}</text>` : ""}</g>`; }).join(""); };
  const ask = () => { due ||= requestAnimationFrame(paint); };
  const zoom = (d, px = el.clientWidth / 2, py = el.clientHeight / 2) => { const S = 256 * 2 ** z, u = cx + (px - el.clientWidth / 2) / S, v = cy + (py - el.clientHeight / 2) / S; z = Math.max(2, Math.min(17, z + d)); const Q = 256 * 2 ** z; cx = u - (px - el.clientWidth / 2) / Q; cy = v - (py - el.clientHeight / 2) / Q; ask(); };
  const [plus, minus] = el.querySelectorAll(".zoom button"); plus.onclick = () => zoom(1); minus.onclick = () => zoom(-1);
  el.addEventListener("keydown", e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], S = 256 * 2 ** z; if (e.target != el) return; if (m) { cx += m[0] * 70 / S; cy += m[1] * 70 / S; } else if (e.key == "+" || e.key == "=") zoom(.5); else if (e.key == "-") zoom(-.5); else return; e.preventDefault(); ask(); });
  el.addEventListener("wheel", e => { if (!free && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); const b = el.getBoundingClientRect(); zoom(-Math.max(-60, Math.min(60, e.deltaY)) / 120, e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  el.addEventListener("pointerdown", e => { if (e.target.closest("button,a")) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); el.dispatchEvent(new Event("moved")); });
  el.addEventListener("pointermove", e => { const a = fingers.get(e.pointerId); if (!a) return; const S = 256 * 2 ** z, b = [e.clientX, e.clientY];
    if (fingers.size == 2) { const o = [...fingers].find(([k]) => k != e.pointerId)[1], r = el.getBoundingClientRect(), d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); if (d0 > 8 && d1 > 8) zoom(Math.log2(d1 / d0), (b[0] + o[0]) / 2 - r.left, (b[1] + o[1]) / 2 - r.top); cx -= (b[0] - a[0]) / 2 / S; cy -= (b[1] - a[1]) / 2 / S; }
    else { cx -= (b[0] - a[0]) / S; cy -= (b[1] - a[1]) / S; } fingers.set(e.pointerId, b); ask(); });
  for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, e => fingers.delete(e.pointerId));
  new ResizeObserver(ask).observe(el);
  return {   // points are [lat, lon]
    draw(l = [], d = []) { lines = l.map(x => ({ c: "var(--hot)", w: 7, ...x, q: x.p.map(p => [X(p[1]), Y(p[0])]) })); dots = d; ask(); },
    fit(p, pad = 38, most = 15) { const x = p.map(a => X(a[1])), y = p.map(a => Y(a[0])), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y); cx = (a + b) / 2; cy = (c + d) / 2; z = Math.max(2, Math.min(most, Math.log2(Math.min((el.clientWidth - 2 * pad - 44) / Math.max(b - a, 1e-9), (el.clientHeight - 2 * pad) / Math.max(d - c, 1e-9)) / 256))); if (p.length > 1) cx += 22 / (256 * 2 ** z); ask(); },   // 44: nothing under the zoom buttons
    go(lat, lon, zz) { cx = X(lon); cy = Y(lat); if (zz) z = zz; ask(); } };
}
// Google's short way of writing a line, five decimals.
const line = s => { const t = [], v = [0, 0]; for (let i = 0; i < s.length;) { for (const k of [0, 1]) { let r = 0, b = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << b; b += 5; } while (c > 31); v[k] += r & 1 ? ~(r >> 1) : r >> 1; } t.push([v[0] / 1e5, v[1] / 1e5]); } return t; };
// Google Maps with the shape of our road: it takes nine stops in between.
const portami = (p, from = true) => { const c = a => a[0].toFixed(5) + "," + a[1].toFixed(5), via = p.length > 11 ? Array.from({ length: 9 }, (_, i) => p[Math.round((i + 1) / 10 * (p.length - 1))]) : p.slice(1, -1); return `https://www.google.com/maps/dir/?api=1${from ? "&origin=" + c(p[0]) : ""}&destination=${c(p.at(-1))}&travelmode=driving&waypoints=${via.map(c).join("%7C")}`; };
const gpx = (p, name) => URL.createObjectURL(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Rider Wave" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(name)}</name><trkseg>${p.map(a => `<trkpt lat="${a[0]}" lon="${a[1]}"/>`).join("")}</trkseg></trk></gpx>`], { type: "application/gpx+xml" }));
