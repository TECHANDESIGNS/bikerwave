// The panel, part four: what happens when something is touched.
const flash = t => { const e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => e.hidden = true, 4500); };
// What can't be undone takes two taps: the first one asks, and after six seconds the question goes away.
const sure = (b, t) => { if (b.classList.contains("sure")) return true; const old = b.innerHTML; b.classList.add("sure"); b.textContent = t; setTimeout(() => { if (b.isConnected && b.classList.contains("sure")) { b.classList.remove("sure"); b.innerHTML = old; } }, 6000); return false; };
const CSV = ["grow", "stay", "ride", "bike", "use", "site", "world", "pass", "shop", "sys", "ver"];   // never a list of people
function draw() {
  $("nav").innerHTML = GROUPS.map(([g, t]) => `<h2>${g}</h2><div>${Object.entries(t).map(([k, n]) => `<button data-t="${k}"${k == tab ? ' aria-current="page"' : ""}>${n}${k == "reps" && R.length ? `<span class="pill">${R.length}</span>` : ""}</button>`).join("")}</div>`).join("");
  $("title").textContent = $("here").textContent = TABS[tab]; $("bar").hidden = !TIMED.includes(tab); $("again").hidden = tab == "safe"; $("theme").textContent = root.dataset.theme == "light" ? "Tema scuro" : "Tema chiaro";
  $("seg").innerHTML = [[7, "7 g"], [30, "30 g"], [90, "90 g"], [365, "12 mesi"], [0, "Date"]].map(([n, t]) => `<button data-n="${n}" aria-pressed="${n ? per.n == n : !!per.from}">${t}</button>`).join(""); $("dates").hidden = !per.from; $("d1").value = from; $("d2").value = to; $("d2").max = $("d1").max = today();
  hover.i = null; chart.data = []; $("view").innerHTML = VIEW[tab]();
  if (CSV.includes(tab)) document.querySelectorAll("#view .card").forEach(c => { if (!c.querySelector("form,.chart,.go") && (c.querySelector("table") || c.querySelectorAll(".row").length > 1)) c.querySelector("header").insertAdjacentHTML("beforeend", `<button class="csv" data-do="csv" aria-label="${host ? "Copia" : "Scarica"} questa tabella">${host ? "Copia" : "CSV"}</button>`); });
  if (host) document.querySelectorAll("[data-web]").forEach(x => x.hidden = true); if (tab == "safe") devices();
}

// ── Out of here ── a cell that starts like a formula stays a text
const cell = c => { c = String(c).trim(); if (/^[=+@\t]|^-\D/.test(c)) c = "'" + c; return /[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }, sheet = rows => rows.map(r => r.map(cell).join(";")).join("\r\n");
function give(name, rows) { const t = sheet(rows); if (host) { host("copy:" + t); return flash("Copiato: incollalo in un foglio di calcolo"); } const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + t], { type: "text/csv" })); a.download = `rider-wave-${name}-${from}-${to}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const flat = c => c.querySelector("table") ? [...c.querySelectorAll("tr")].map(r => [...r.children].map(x => x.innerText)) : [...c.querySelectorAll(".row")].map(r => [r.children[0].innerText.replace(/\n+/g, ", "), r.children[1]?.innerText.replace(/\n+/g, ", ") || ""]);
const raw = () => give("totali", [["giorno", "misura", "totale"], ...span(add(from, -shift()), to).flatMap(d => Object.keys(M).filter(m => m != "stores" && val(m, d)).map(m => [d, M[m], val(m, d)]))]);

// ── Riders ──
async function findPeople() { const k = JSON.stringify([P.q, P.sort, P.page]), d = await rpc("admin_people", { p_q: P.q, p_sort: P.sort, p_page: P.page }); if (k != JSON.stringify([P.q, P.sort, P.page])) return; P.data = d; if ($("plist")) { $("plist").innerHTML = plist(); $("pn").textContent = many(d.n, "uno", "in tutto"); } }
async function openWho(id) { P.one = await rpc("admin_person", { p_id: id }); go("people"); }
async function onPerson(a, days = null, text = null) { P.one = await rpc("admin_person_act", { p_id: P.one.id, p_act: a, p_days: days, p_text: text }); P.data = null; draw(); }

// ── What the buttons do ──
const DO = {
  again: () => again(),
  find: () => { $("find").showModal(); $("fq").value = ""; seek(); }, theme: () => { const l = root.dataset.theme != "light"; if (l) root.dataset.theme = "light"; else delete root.dataset.theme; document.querySelector("[name=theme-color]").content = l ? "#f1f4f6" : "#06121e"; try { localStorage.setItem("pannello-tema", l ? "light" : "dark"); } catch {} draw(); },
  show, csv: b => give(tab, flat(b.closest(".card"))), raw, print: () => print(), month: b => { const [y, m] = today().split("-").map(Number), k = new Date(Date.UTC(y, m - 1 + +b.dataset.v, 1, 12)), a = k.toISOString().slice(0, 10), z = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() + 1, 0, 12)).toISOString().slice(0, 10); per = { from: a, to: z > today() ? today() : z }; return again(); },
  list: () => { P.one = null; draw(); if (!P.data) return findPeople(); }, page: b => { P.page += +b.dataset.v; return findPeople(); },
  act: async b => { await onPerson(b.dataset.v); flash("Fatto"); }, warn: async () => { await onPerson("warn", null, $("warnt").value); flash("Avviso mandato"); }, ban: async () => { await onPerson("ban", +$("banfor").value || null); flash("Sospeso: è fuori da tutti i telefoni"); },
  erase: async () => { if ($("word").value.trim().toUpperCase() != "ELIMINA") throw new Error("Per eliminare l’account scrivi ELIMINA nel campo."); const x = await call("/functions/v1/admin-delete", { body: { id: P.one.id, word: "ELIMINA" } }); P.one = P.data = null; go("people"); flash(`Account eliminato, con ${many(x.files, "un file", "file")}`); },
  restore: async b => { X.history = await rpc("admin_restore", { p_id: +b.dataset.v }); draw(); flash("Di nuovo visibile"); }, unword: async b => { X.terms = await rpc("admin_terms", { p_remove: b.dataset.v }); draw(); },
  ungoal: async b => { X.goals = await rpc("admin_goals", { p: { close: +b.dataset.v } }); draw(); },
  answer: async b => { const i = b.dataset.v, t = $("say" + i).value.trim(), st = $("st" + i).value; X.talk = await rpc("admin_feedback", { p: { id: +i, status: st, ...(t && { text: t }) } }); draw(); flash(t ? "Risposta mandata" : "Stato cambiato"); },
  pushnews: async b => { X.notices = await rpc("admin_notices", { p: { push: +b.dataset.v } }); draw(); flash("Notifica mandata"); }, endnews: async b => { X.notices = await rpc("admin_notices", { p: { end: +b.dataset.v } }); draw(); },
  edit: b => { W.edit = W.edit == b.dataset.v ? null : b.dataset.v; draw(); }, unpass: async b => { X.passes = await rpc("admin_pass", { p_id: b.dataset.v, p_status: null }); W.edit = null; draw(); flash("Torna quello che dice la fonte"); },
  unevent: async b => { X.events = await rpc("admin_events", { p: { delete: b.dataset.v } }); draw(); }, light: async b => { X.events = await rpc("admin_events", { p: { light: +b.dataset.v, hidden: b.dataset.h == "true" } }); draw(); },
  undoor: async b => { X.doors = await rpc("admin_door", { p: { delete: b.dataset.v } }); draw(); },
  alarm: async b => { X.alerts = await rpc("admin_alerts", { p: { kind: b.dataset.v, active: b.getAttribute("aria-checked") != "true" } }); draw(); }, ring: async () => { X.alerts = await rpc("admin_alerts", { p: { test: true } }); flash("Mandata: guarda il telefono"); },
  older: async () => { const l = await rpc("admin_log", { p_before: X.log.at(-1).id }); X.log = X.log.concat(l); draw(); if (!l.length) flash("Non c’è altro"); },
};
$("app").addEventListener("click", async e => {
  const row = e.target.closest("tr[data-id]"), b = e.target.closest("button") || row; if (!b) return; const d = b.dataset;
  if (d.sure && !sure(b, d.sure)) return;
  try {
    if (d.t) { if (d.t == "people") P.one = null; return go(d.t); }
    if (d.go) return go(d.go); if (d.who || row) { b.disabled = true; return await openWho(d.who || d.id); } if (d.do) { if (b.tagName == "BUTTON" && !["find", "theme", "show", "csv", "raw", "print", "edit"].includes(d.do)) b.disabled = true; await DO[d.do](b); if (b.isConnected) b.disabled = false; return; }
    if (d.m) { pick = d.m; draw(); } else if (d.sub) { SUB.reps = d.sub; draw(); } else if (d.lg) { N.lg = d.lg; draw(); }
    else if (d.del) { b.disabled = true; await rpc("admin_note", { p_day: null, p_body: null, p_delete: +d.del }); again(); }
    else if (d.a) { const c = b.closest(".rep"); c.querySelectorAll("button").forEach(x => x.disabled = true); await rpc("admin_act", { p_id: +c.dataset.id, p_action: d.a }); delete X.history; again(); }
    else if (d.other) { const i = +d.other; b.disabled = true; b.textContent = "Cerco…"; try { await loop(i, NEW.seed[i] + 1); } finally { made(); } }
    else if (b.id == "keep") { b.disabled = true; X.doors = await rpc("admin_door", { p: { name: NEW.name, lat: NEW.lat, lon: NEW.lon, loops: NEW.loops } }); NEW = null; draw(); }
    else if (d.link) { const u = "https://riderwave.vercel.app/porta.html?h=" + d.link; if (host) host("copy:" + u); else await navigator.clipboard.writeText(u); b.textContent = "Copiato"; }
    else if (d.rm) { await call("/auth/v1/factors/" + d.rm, { method: "DELETE" }); devices(); }
    else if (b.id == "more") await enroll(await factors(), true); else if (b.id == "bye") leave();
    else if (b.id == "byeall") { await call("/auth/v1/logout?scope=global"); if (host) return host("signout"); box.set(null); login("Fatto: sei uscito da tutti i dispositivi."); }
    else if (b.id == "again") again(); else if (d.n != null) { per = +d.n ? { n: +d.n } : { from, to }; +d.n ? again() : draw(); }
    else if (b.id == "menu") b.setAttribute("aria-expanded", $("side").classList.toggle("open"));
  } catch (x) { if (x instanceof Stop) return; if (/mfa/.test(x.message)) return second(); $("warn").textContent = x.message; $("warn").scrollIntoView({ block: "center" }); if (b.isConnected) b.disabled = false; b.closest?.(".rep")?.querySelectorAll("button").forEach(y => y.disabled = false); }
});

// ── Forms ──
const FORM = {
  nf: async f => { await rpc("admin_note", { p_day: f.d.value, p_body: f.t.value }); again(); }, df: f => newDoor(f),
  goalf: async f => { X.goals = await rpc("admin_goals", { p: { metric: f.metric.value, target: +f.target.value, due: f.due.value, label: f.label.value.trim() } }); draw(); },
  wordf: async f => { X.terms = await rpc("admin_terms", { p_add: f.w.value, p_lang: f.l.value || null }); draw(); }, eventf: async f => { X.events = await rpc("admin_events", { p: { title: f.title.value, starts: f.starts.value, ends: f.ends.value } }); draw(); flash("È nel calendario"); }, pf: () => {},
  newsf: async (f, b) => { if (!sure(b, "Sicuro? Lo vedono subito")) return; const clean = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.trim()]).filter(x => x[1]));
    X.notices = await rpc("admin_notices", { p: { title: clean(N.title), body: clean(N.body), platform: N.platform, tone: N.tone, link: N.link.trim(), ends: new Date(Date.now() + N.days * 864e5).toISOString(), ...(N.langs.length && { langs: N.langs }), ...(N.min && { max_build: +N.min.slice(1) - 1 }) } }); N = blank(); draw(); flash("Pubblicato"); },
  pass: async f => { X.passes = await rpc("admin_pass", { p_id: f.dataset.pass, p_status: f.s.value, p_note: f.n.value, p_hours: +f.h.value }); W.edit = null; draw(); flash("Corretto: le app e il sito lo leggono subito"); },
  min: async (f, b) => { const p = f.dataset.min, k = +f.m.value, l = builds(p), all = l.reduce((a, x) => a + x.n, 0), out = l.filter(x => x.b < k).reduce((a, x) => a + x.n, 0); if (!sure(b, k ? `Sicuro? Chiudi fuori ${all ? "circa il " + Math.round(out / all * 100) + "% di chi si conta, e" : ""} tutte le versioni prima della 1.1.5` : "Sicuro? Entrano tutte")) return; await rpc("admin_release", { p_platform: p, p_min: k }); await ask("ver", true); draw(); flash("Fatto"); },
};
$("view").addEventListener("submit", async e => { e.preventDefault(); const f = e.target, b = f.querySelector("button:not([type=button])"), er = f.querySelector(".err"), run = FORM[f.id] || FORM[Object.keys(f.dataset)[0]]; if (er) er.textContent = ""; if (b) b.disabled = true; try { await run(f, b); } catch (x) { if (x instanceof Stop) return; if (/mfa/.test(x.message)) return second(); (er || $("warn")).textContent = x.message; } if (b?.isConnected) b.disabled = false; });
let wait_; $("view").addEventListener("input", e => { const t = e.target, k = t.dataset.n;
  if (t.name == "q" && t.form?.id == "pf") { P.q = t.value.trim(); P.page = 0; clearTimeout(wait_); wait_ = setTimeout(() => findPeople().catch(() => {}), 300); }
  if (t.id == "wq") { W.q = t.value; const at = t.selectionStart; draw(); $("wq").focus(); $("wq").setSelectionRange(at, at); }
  if (k == "title" || k == "body") N[k][N.lg] = t.value; if (k == "link") N.link = t.value; if (k) $("phone").innerHTML = phone(); });
$("view").addEventListener("change", e => { const t = e.target, k = t.dataset.n; if (t.dataset.pick == "vs") { vs = t.value; again(); } else if (t.dataset.pick == "mate") { mate = t.value; draw(); } else if (t.id == "wo") { W.only = t.value; draw(); } else if (t.name == "s" && t.form?.id == "pf") { P.sort = t.value; P.page = 0; findPeople(); }
  else if (k == "ready" && t.value) { N.title = {}; N.body = {}; for (const [l, [a, b]] of Object.entries(READY[t.value])) { N.title[l] = a; N.body[l] = b; } draw(); } else if (k == "langs") { N.langs = [...document.querySelectorAll("[data-n=langs]:checked")].map(x => x.value); } else if (["tone", "days", "min"].includes(k)) { N[k] = k == "days" ? +t.value : t.value; $("phone").innerHTML = phone(); } else if (k == "platform") { N.platform = t.value; N.min = ""; draw(); } });
$("dates").addEventListener("change", () => { const a = $("d1").value, b = $("d2").value; if (a && b && a <= b) { per = { from: a, to: b }; again(); } });
for (const t of ["pointermove", "pointerdown"]) $("view").addEventListener(t, e => e.target.closest?.(".chart") && hover(e)); $("view").addEventListener("keydown", e => { if (e.target.classList?.contains("chart") && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); hover(e); } });

// ── Search ── pages, measures, things to do, and riders by name
const fold = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(), HOMEOF = m => /^web|stores/.test(m) ? "site" : ["signups", "active_1"].includes(m) ? "grow" : "ride";
const things = () => [...GROUPS.flatMap(([g, t]) => Object.entries(t).map(([k, n]) => ({ t: n, s: g, run: () => { if (k == "people") P.one = null; go(k); } }))), ...Object.entries(M).filter(([k]) => k != "stores").map(([k, n]) => ({ t: n, s: "Misura", run: () => { pick = k; go(HOMEOF(k)); } })),
  { t: "Pubblica un avviso", s: "Azione", run: () => go("news") }, { t: "Correggi un passo", s: "Azione", run: () => go("pass") }, { t: "Vieta una parola", s: "Azione", run: () => { SUB.reps = "words"; go("reps"); } }, { t: "Rapporto del mese scorso", s: "Azione", run: async () => { await go("paper"); DO.month({ dataset: { v: -1 } }); } }, { t: root.dataset.theme == "light" ? "Tema scuro" : "Tema chiaro", s: "Azione", run: DO.theme }, ...(host ? [] : [{ t: "Presentazione a schermo intero", s: "Azione", run: show }]), { t: "Esci dal pannello", s: "Azione", run: leave }];
let hits = [], on = 0, late;
const paintHits = () => { $("fl").innerHTML = hits.map((h, i) => `<li role="option" id="h${i}" data-i="${i}" aria-selected="${i == on}"><span>${esc(h.t)}</span><span class="s">${esc(h.s)}</span></li>`).join("") || `<li class="s">Niente con questo nome</li>`; $("fq").setAttribute("aria-activedescendant", hits.length ? "h" + on : ""); $("h" + on)?.scrollIntoView({ block: "nearest" }); };
function seek() { const q = fold($("fq").value.trim()); hits = things().filter(h => fold(h.t).includes(q)).sort((a, b) => fold(b.t).startsWith(q) - fold(a.t).startsWith(q)).slice(0, q ? 9 : 40); on = 0; paintHits(); clearTimeout(late); if (q.length > 1) late = setTimeout(async () => { try { const d = await rpc("admin_people", { p_q: $("fq").value.trim() }); if (fold($("fq").value.trim()) == q) { hits = [...hits, ...d.rows.slice(0, 6).map(r => ({ t: r.name || "Senza nome", s: r.bike || "Motociclista", run: () => openWho(r.id) }))]; paintHits(); } } catch {} }, 250); }
const choose = i => { const h = hits[i]; if (!h) return; $("find").close(); Promise.resolve(h.run()).catch(x => { if (!(x instanceof Stop)) $("warn").textContent = x.message; }); };
$("fq").addEventListener("input", seek); $("fq").addEventListener("keydown", e => { if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); on = (on + (e.key == "ArrowDown" ? 1 : hits.length - 1)) % Math.max(1, hits.length); paintHits(); } if (e.key == "Enter") { e.preventDefault(); choose(on); } if (e.key == "Escape") { e.preventDefault(); $("find").close(); } });
$("fl").addEventListener("click", e => { const l = e.target.closest("[data-i]"); if (l) choose(+l.dataset.i); }); $("find").addEventListener("click", e => { if (e.target == $("find")) $("find").close(); });
addEventListener("keydown", e => { if (!$("app").hidden && (e.key == "k" && (e.metaKey || e.ctrlKey) || e.key == "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))) { e.preventDefault(); $("find").open ? $("find").close() : DO.find(); } });

// ── For others to look at ── only totals, one page after the other
function show() { const on = root.classList.toggle("show"), ring = ["home", "live", "grow", "ride", "world"]; clearInterval(show.t); if (on) { root.requestFullscreen?.().catch(() => {}); if (!ring.includes(tab)) go("home"); show.t = setInterval(() => go(ring[(ring.indexOf(tab) + 1) % ring.length]), 20000); } else if (document.fullscreenElement) document.exitFullscreen(); }
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && root.classList.contains("show")) show(); }); addEventListener("keydown", e => { if (e.key == "Escape" && root.classList.contains("show") && !document.fullscreenElement) show(); });

// ── Fresh by itself, never while writing or while a button asks ──
const quiet = () => !document.hidden && !$("app").hidden && !$("find").open && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && !document.querySelector(".sure") && !NEW;
setInterval(() => { if (quiet() && !["safe", "news", "people", "door", "live"].includes(tab)) again(true); }, 120000);
setInterval(() => { if (quiet() && tab == "live") ask("live", true).then(() => tab == "live" && draw()).catch(() => {}); }, 30000);
start();
