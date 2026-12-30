// «Posso passare?»: the pass pages and their index. Same rule as the two apps (docs/SPEC.md C5): shared/tests/verdict.json must pass (tools/test.mjs).
const verdict = f => {
  const said = f.official && f.official_age_h != null && f.official_age_h < 24 ? f.official : null;   // older than a day = not known
  if (said == "closed" || f.ban == "now" || f.night) return "no";   // night: shut at this hour, whatever the source said in the afternoon
  if (said == "limited" || f.ban == "maybe" || f.severe) return "depends";
  return said == "open" || f.riders_48h >= 2 ? "yes" : "unknown";   // never "yes" from the calendar
};
const shut = n => { if (!n) return false; const [a, z] = n.split(",").map(Number), h = +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Rome" }).format(new Date()) % 24; return a > z ? h >= a || h < z : h >= a && h < z; };
const state = x => !x ? "" : Date.now() - new Date(x.at) < 864e5 ? x.s : "old", hoursOld = x => (Date.now() - new Date(x.at)) / 36e5;
const page = document.querySelector("main.passo"), list = document.querySelector("main.passi:not(.divieti)");

// ── One pass ──
async function pass() {
  const d = page.dataset, bans = JSON.parse($("data").textContent).bans; let x = null, off = false;
  hit("web_passi");
  sky(d); wheels(d.id);
  try { const all = await passNow(); x = all[d.id]; paint(all); } catch { off = true; }
  const say = () => {
    const ban = banned(bans), v = off ? "unknown" : verdict({ official: x?.s, official_age_h: x && hoursOld(x), riders_48h: 0, ban: ban.state, severe: false, night: shut(d.night) }), w = $("word"), p = [], link = (u, t) => u ? `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>` : esc(t);
    w.className = "word " + v; w.textContent = { yes: tr("Sì."), no: tr("No."), depends: tr("Dipende."), unknown: tr("Non lo so.") }[v]; fit(w);
    if (off) p.push(tr("Non riesco a leggere lo stato delle strade. Controlla la connessione e ricarica."));
    else if (x && hoursOld(x) < 24) {
      const who = [link(x.url, said(x.src)), clock(x.at)];
      if (x.note) p.push(esc(said(x.note)));
      p.push(x.s == "open" ? tr("Aperto. Fonte: {0}, letta alle {1}.", ...who) : x.s == "closed" ? tr("Chiuso. Fonte: {0}, letta alle {1}.", ...who) : tr("Aperto con limiti. Fonte: {0}, letta alle {1}.", ...who));
    } else if (x) p.push(tr("Non confermato. Ultima notizia: {0}, {1}.", link(x.url, said(x.src)), date(x.at, { weekday: "long", day: "numeric", month: "long" })));
    else if (d.src) p.push(tr("Nessuna notizia nelle ultime 24 ore. Prima di partire guarda la fonte: {0}.", link(d.src, said(d.by))));
    else p.push(tr("Nessuna fonte ufficiale per questo passo."));
    p.push(...ban.why);
    $("why").innerHTML = p.map((t, i) => `<p${i || !x?.note || off ? "" : ' class="first"'}>${t}</p>`).join("");
  };
  say(); addEventListener("resize", () => fit($("word")));
  if (bans.length) banList(bans, say);
}
// As big as the screen allows, two lines at most.
function fit(el) { for (let s = Math.min(300, innerWidth * .62); s > 34; s *= .95) { el.style.fontSize = s + "px"; if (el.scrollWidth <= el.clientWidth && el.offsetHeight < s * 2.05) break; } }

// ── Bans for motorcycles ── The road says the hour: always the clock of the Alps. Times that begin within three hours already count as "it depends".
const alps = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value])); return { day: p.year + "-" + p.month + "-" + p.day, md: p.month + "-" + p.day, m: +p.month, sun: p.weekday == "Sun", fri: p.weekday == "Fri", end: p.weekday == "Sat" || p.weekday == "Sun", h: +p.hour + p.minute / 60 }; };
function banState(b, n, db) {   // "none", "maybe" or "now"; n: what the clock says, db: the bike's decibels or nothing
  if (b.from ? n.md < b.from || n.md > b.to : b.months && (n.m < b.months[0] || n.m > b.months[1])) return "none";
  if (b.dbMax && db && db <= b.dbMax || b.until && n.day > b.until) return "none";
  if ({ weekend: !n.end, weekdays: n.end, sunday: !n.sun, friday: !n.fri, saturday: !n.end || n.sun }[b.days]) return "none";
  let sure = !b.dbMax || !!db; if (b.dir == "up" || b.dir == "down") sure = false;
  if (b.hours) { const [f, t] = b.hours, on = f < t ? n.h >= f && n.h < t : n.h >= f || n.h < t, soon = ((f - n.h) % 24 + 24) % 24; if (!on) { if (soon > 3) return "none"; sure = false; } }
  return sure ? "now" : "maybe";
}
const decibel = () => +new URLSearchParams(location.hash.slice(1)).get("db") || 0;   // after "#": it stays in the address and is never sent
function banned(bans) {
  const n = alps(), db = decibel(), order = { none: 0, maybe: 1, now: 2 }, all = bans.map(b => ({ b, s: banState(b, n, db) })), state = all.reduce((a, x) => order[x.s] > order[a] ? x.s : a, "none"), why = [];
  for (const { b, s } of all) { const to = b.to && date("2027-" + b.to + "T12:00");
    if (b.dbMax && s == "now") why.push(tr("Con {0} dB non puoi: il limite è {1}, fino al {2}.", db, b.dbMax, to));
    else if (b.dbMax && s == "maybe") why.push(tr("Le moto con più di {0} dB non passano, fino al {1}: scrivi qui sotto quanti ne ha la tua.", b.dbMax, to));
    else if (b.dbMax && db && db <= b.dbMax) why.push(tr("La tua è sotto il limite di {0} dB.", b.dbMax));
    else if (s != "none") why.push(b.dir == "up" && b.hours ? tr("Vietato alle moto in salita, oggi dalle {0} alle {1}.", ...b.hours) : b.hours ? tr("Vietato alle moto, oggi dalle {0} alle {1}.", ...b.hours) : b.dir == "up" ? tr("Vietato alle moto in salita, oggi.") : tr("Vietato alle moto, oggi.")); }
  return { state, why };
}
function banList(bans, say) {
  if (!bans.some(b => b.dbMax)) return; const db = decibel();
  $("db").innerHTML = `<label class="db"><span>${tr("Quanti decibel ha la tua moto da ferma? È sul libretto, voce U.1.")}</span><input type="number" inputmode="numeric" min="60" max="120" id="dbn" value="${db || ""}" placeholder="95"></label><p class="k">${tr("Resta nell’indirizzo di questa pagina, dopo il #. Non lo riceve nessuno.")}</p>`;
  $("dbn").addEventListener("input", e => { const v = +e.target.value; history.replaceState(null, "", v >= 60 && v <= 120 ? "#db=" + v : location.pathname + location.search); say(); });
}

// ── The weather up there ── Open-Meteo, at the height of the pass. The score is the one of the apps (WaveCore, WindowPlanner).
const wmo = c => c == 0 ? tr("Sereno") : c < 3 ? tr("Poco nuvoloso") : c == 3 ? tr("Coperto") : c < 50 ? tr("Nebbia") : c < 58 ? tr("Pioviggine") : c < 68 ? tr("Pioggia") : c < 78 ? tr("Neve") : c < 83 ? tr("Rovesci") : c < 87 ? tr("Rovesci di neve") : tr("Temporale");
const rate = h => { let s = 10 - h.rain / 11; if (h.t < 8) s -= (8 - h.t) * .6; if (h.t <= 2) s -= 2; if (h.t > 32) s -= (h.t - 32) * .4; if (h.wind > 30) s -= (h.wind - 30) / 7; if (h.code >= 95 || (h.code >= 71 && h.code <= 77) || h.code == 85 || h.code == 86) s -= 6; if (h.code == 45 || h.code == 48) s -= 2; return Math.max(0, Math.min(10, s)); };
function windows(hours, length = 4) {   // the best stretch of daylight, one a day
  const days = {}; hours.filter(h => h.day).forEach(h => (days[h.at.slice(0, 10)] ??= []).push(h));
  return Object.values(days).filter(h => h.length >= length).map(h => { let best = null; for (let i = 0; i + length <= h.length; i++) { const w = h.slice(i, i + length), s = w.map(rate), low = Math.min(...s), avg = s.reduce((a, b) => a + b) / length; if (!best || low + avg / 10 > best.v) best = { v: low + avg / 10, w, score: Math.round(low * .6 + avg * .4) }; } return best; });
}
// The service hangs now and then, and answers at once when asked again: six seconds, three times.
const insist = (url, n = 3) => fetch(url, { signal: AbortSignal.timeout?.(6000) }).catch(e => { if (n > 1) return insist(url, n - 1); throw e; });
async function sky(d) {
  try {
    const r = await insist(`https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&elevation=${d.alt}&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code,is_day&forecast_days=8&timezone=auto`), x = await r.json(), H = x.hourly, now = x.current, from = H.time.findIndex(t => t.slice(0, 13) >= now.time.slice(0, 13));
    const h = H.time.map((at, i) => ({ at, t: H.temperature_2m[i] ?? 0, rain: H.precipitation_probability[i] ?? 0, wind: H.wind_speed_10m[i] ?? 0, code: H.weather_code[i] ?? 3, day: H.is_day[i] })).slice(from), next = h.slice(0, 24), best = windows(h).sort((a, b) => b.score - a.score)[0], hour = a => +a.slice(11, 13), lo = Math.min(...best.w.map(q => q.t)), hi = Math.max(...best.w.map(q => q.t));
    const wet = Math.max(...next.map(q => q.rain)), at = i => `<span class="k">${i ? hour(next[i].at) : tr("ora")}</span>`;
    $("sky").innerHTML = `<div class="sky"><b class="n">${temp(now.temperature_2m)}</b><p><strong>${wmo(now.weather_code)}</strong><span class="k">${tr("vento {0}", wind(now.wind_speed_10m))}</span></p></div>
      ${wet < 10 ? `<p class="best">${tr("Niente pioggia né neve nelle prossime 24 ore.")}</p>` : `<div class="hours" role="img" aria-label="${tr("Probabilità di pioggia o neve nelle prossime 24 ore: al massimo {0}%", wet)}">${next.map(q => `<i class="${q.rain >= 20 ? "wet" : ""}${q.day ? "" : " dark"}" style="height:${Math.max(3, q.rain)}%"></i>`).join("")}</div><div class="scale">${[0, 6, 12, 18, 23].map(at).join("")}</div><p class="k">${tr("Pioggia o neve, prossime 24 ore")}</p>`}
      <p class="best">${best.score >= 5 ? tr("La finestra migliore: {0}, dalle {1} alle {2}. {3}, pioggia {4}%.", date(best.w[0].at, { weekday: "long", day: "numeric", month: "long" }), hour(best.w[0].at), hour(best.w[3].at) + 1, Math.round(lo) == Math.round(hi) ? temp(lo) : tr("Da {0} a {1}", temp(lo), temp(hi)), Math.max(...best.w.map(q => q.rain))) : tr("Per i prossimi sette giorni nessuna finestra buona per salire.")}</p>`;
  } catch { $("sky").innerHTML = `<p class="muted">${tr("Il meteo non risponde. Riprova più tardi.")}</p>`; }
}

// ── First wheels of the year ──
async function wheels(id) {
  try {
    const now = new Date(); let y = now.getFullYear(), w = await rpc("first_wheels", { p_pass: id, p_year: y });
    if (!w.list.length && now.getMonth() > 9) w = await rpc("first_wheels", { p_pass: id, p_year: ++y });   // the season is over: the next one
    const s = $("wheels"); s.hidden = false; s.querySelector("h2 span").textContent = tr("Prime ruote {0}", y);
    s.insertAdjacentHTML("beforeend", (w.list.length ? `<ul>${w.list.map(f => `<li class="row">${oval(f.cc)}<span>${esc(f.name || tr("Qualcuno"))}</span><span class="k">${date(f.at)}</span></li>`).join("")}</ul>` : `<p>${w.opens ? tr("Contano dal {0}.", date(w.opens + "T12:00")) : tr("Contano da sette giorni dopo l’apertura.")}</p>`) + `<p class="k">${tr("Chi ci passa per primo nell’anno, uno per ogni Paese, con un giro registrato. Non è una gara: conta esserci.")}</p>`);
  } catch {}
}

// The dots beside the names, wherever they are.
function paint(all) { document.querySelectorAll("[data-pass]").forEach(a => { const s = state(all[a.dataset.pass]), i = a.querySelector(".dot"); i.className = "dot " + s; a.dataset.s = s; const w = { open: tr("aperto"), closed: tr("chiuso"), limited: tr("con limiti") }[s] || tr("non confermato"); i.innerHTML = `<span class="hide">${w}: </span>`; }); }

// ── The index ── Search and filter move the map; on the map the nearest pass answers the finger.
function index() {
  const rows = [...document.querySelectorAll("#list [data-at]")].map(a => { const [x, y] = a.dataset.at.split(",").map(Number); return { a, x: x * 100, y: -y * 100, text: plain(a.textContent + " " + a.dataset.find) }; }), map = $("map"), k = 1 / Math.cos(46 * Math.PI / 180); let want = "", box = null, me = null;
  hit("web_passi");
  rows.forEach(r => { r.c = document.createElementNS("http://www.w3.org/2000/svg", "ellipse"); r.c.setAttribute("cx", r.x); r.c.setAttribute("cy", r.y); map.append(r.c); });
  const seen = () => rows.filter(r => !r.a.closest("li").hidden);
  const look = (v, ms = 500) => {   // the map glides to what is left
    const w = map.clientWidth || 350, h = map.clientHeight || 400, x0 = Math.min(...v.map(r => r.x)), x1 = Math.max(...v.map(r => r.x)), y0 = Math.min(...v.map(r => r.y)), y1 = Math.max(...v.map(r => r.y)), s = Math.max((x1 - x0) / k / (w - 60), (y1 - y0) / (h - 90), .22), to = [(x0 + x1) / 2 - s * k * w / 2, (y0 + y1) / 2 - s * h / 2, s], from = box || to, t0 = performance.now();
    const step = now => { const t = still || !box ? 1 : Math.min(1, (now - t0) / ms), q = 1 - (1 - t) ** 3; box = from.map((a, i) => a + (to[i] - a) * q); const [x, y, z] = box; map.setAttribute("viewBox", `${x} ${y} ${z * k * w} ${z * h}`); map.setAttribute("preserveAspectRatio", "none"); rows.forEach(r => { const R = r == me ? 9 : 4.6; r.c.setAttribute("rx", R * z * k); r.c.setAttribute("ry", R * z); }); if (t < 1) requestAnimationFrame(step); }; step(t0); };
  const filter = () => { const q = plain($("q").value).split(" ").filter(Boolean); rows.forEach(r => { r.a.closest("li").hidden = !(q.every(w => r.text.includes(w)) && (!want || r.a.dataset.s == want)); r.c.classList.toggle("off", r.a.closest("li").hidden); }); document.querySelectorAll("#list .bit").forEach(s => s.hidden = !s.querySelector("li:not([hidden])")); const v = seen(); $("none").hidden = v.length > 0; pick(null); if (v.length) look(q.length || want ? v : rows.filter(r => r.y < -4330)); };
  const pick = r => { me = r; rows.forEach(q => q.c.classList.toggle("me", q == r)); const n = $("near"); n.hidden = !r; if (!r) return; const s = r.a.dataset.s; n.href = r.a.href; n.className = "sign"; n.innerHTML = `<strong>${esc(r.a.children[1].textContent)}</strong><small>${esc(r.a.querySelector(".k").textContent)} · ${{ open: tr("aperto"), closed: tr("chiuso"), limited: tr("con limiti") }[s] || tr("non confermato")}</small>`; map.append(r.c); const z = box[2]; rows.forEach(q => { const R = q == r ? 9 : 4.6; q.c.setAttribute("rx", R * z * k); q.c.setAttribute("ry", R * z); }); };
  const touch = e => { if (e.type == "pointermove" && e.pointerType == "mouse" && !e.buttons && !me) return; const b = map.getBoundingClientRect(), [x, y, z] = box, px = x + (e.clientX - b.left) * z * k, py = y + (e.clientY - b.top) * z, v = seen(); if (!v.length) return; const r = v.reduce((a, q) => Math.hypot((q.x - px) / k, q.y - py) < Math.hypot((a.x - px) / k, a.y - py) ? q : a); if (r != me) { navigator.vibrate?.(4); pick(r); } };
  map.addEventListener("pointerdown", touch); map.addEventListener("pointermove", touch);
  $("q").addEventListener("input", filter); $("only").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; want = b.dataset.s; $("only").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x == b)); filter(); }); addEventListener("resize", () => { box = null; filter(); });
  filter();
  passNow().then(all => { paint(all); rows.forEach(r => r.c.setAttribute("class", r.a.dataset.s || "")); const n = s => rows.filter(r => r.a.dataset.s == s).length, last = Math.max(...Object.values(all).map(x => +new Date(x.at)));
    if (n("open") + n("closed")) $("count").textContent = tr("Adesso {0} chiusi, {1} aperti, {2} con limiti. Letto alle {3}.", n("closed"), n("open"), n("limited"), clock(last)); filter(); }).catch(() => { $("count").textContent = tr("Non riesco a leggere lo stato delle strade. Controlla la connessione e ricarica."); });
}
// ── All the bans ── Never green here: outside its hours a road may still be closed for another reason.
function bansNow() {
  hit("web_passi"); const n = alps(), word = { now: tr("vietata adesso"), maybe: tr("adesso dipende") };
  document.querySelectorAll("details.ban").forEach(d => { const all = JSON.parse(d.dataset.ban).map(b => banState(b, n, 0)), s = ["now", "maybe"].find(x => all.includes(x)); d.querySelector(".dot").className = "dot " + ({ now: "closed", maybe: "limited" }[s] || ""); if (word[s]) d.firstElementChild.insertAdjacentHTML("beforeend", `<span class="k">${word[s]}</span>`); });
}
ready.then(() => page ? pass() : list ? index() : bansNow());
