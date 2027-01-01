// The panel, part two: dates, numbers, what is asked to the server, and the pieces every page is made of.
const TZ = "Europe/Rome", iso = d => d.toLocaleDateString("sv-SE", { timeZone: TZ }), add = (day, n) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, gap = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const fmt = n => n == null ? "–" : (+n).toLocaleString("it-IT", { maximumFractionDigits: 1 }), say = (day, o = { day: "numeric", month: "short" }) => new Date(day + "T12:00:00Z").toLocaleDateString("it-IT", { timeZone: "UTC", ...o }), full = { day: "numeric", month: "long", year: "numeric" };
const when = (t, o = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) => t ? new Date(t).toLocaleString("it-IT", { timeZone: TZ, ...o }) : "mai", less = n => n < 0 ? "meno di 5" : fmt(n), many = (n, one, more) => n == 1 ? one : `${fmt(n)} ${more}`;
const M = { signups: "Nuovi iscritti", active_1: "Attivi al giorno", rides: "Giri", km: "Chilometri", passes: "Passi conquistati", salutes: "Saluti", friends: "Amicizie", messages: "Messaggi", outings: "Uscite", clubs: "Motoclub", web_visit: "Visite al sito", stores: "Tocchi sugli store", web_ios: "Tocchi su App Store", web_android: "Tocchi su Google Play" };
const APP = { app_home: "Oggi", app_map: "Mappa", app_record: "Giro", app_messages: "Messaggi", app_garage: "Garage", app_passes: "Passi", app_stats: "I tuoi numeri", app_costs: "Spese", app_roads: "Le tue strade", app_challenges: "Sfide", app_outings: "Uscite", app_clubs: "Motoclub", app_assistant: "Assistente", app_loops: "Ho due ore", app_company: "Chi viene?", app_bike: "La vita della moto", app_onda: "L’Onda", app_issue: "Il numero", app_film: "Il film", app_passport: "Passaporto", app_light: "La luce", app_fifty: "Le cinquanta", app_rules: "Regole di qui", app_gift: "Una strada in regalo", app_sign: "Lascia un segno" };   // only from who said yes
const PAGES = { web_visit: "Pagina principale", web_passi: "Posso passare?", web_strada: "Che strada è?", web_curve: "L’atlante delle curve", web_onda: "L’Onda", web_luce: "La luce", web_door: "Porte degli alberghi", web_sticker: "Adesivi", web_guest: "Ospiti di un’uscita", web_pillion: "Pagina del passeggero", web_book: "Libretti" };   // times opened, never by whom
const FROM = { web_src_search: "Motori di ricerca", web_src_social: "Social", web_src_link: "Altri siti", web_src_none: "Indirizzo scritto o link in un’app" }, SCREEN = { web_on_phone: "Telefono", web_on_desk: "Computer o tablet" }, TONGUE = { it: "Italiano", en: "Inglese", de: "Tedesco", fr: "Francese", es: "Spagnolo", nl: "Olandese" };
const BORN = "2026-12-27", LATE = ["active_1", "active_7", "active_30", "web_visit", "web_ios", "web_android", "stores"];   // counted only from this day
const GROUPS = [
  ["Analisi", { home: "Panoramica", live: "Dal vivo", grow: "Crescita", stay: "Ritorno", ride: "Attività", bike: "Moto e passi", use: "Schermate", site: "Sito", world: "Mondo", goal: "Obiettivi", paper: "Rapporto" }],
  ["Operazioni", { people: "Motociclisti", reps: "Segnalazioni", talk: "Problemi e idee", news: "Avvisi", pass: "Passi", event: "Eventi", shop: "Store", door: "Porte" }],
  ["Sistema", { ver: "Versioni", bell: "Allarmi", sys: "Server", diary: "Registro", safe: "Sicurezza" }]];
const TABS = Object.assign({}, ...GROUPS.map(g => g[1])), TIMED = ["home", "grow", "ride", "bike", "use", "site", "world", "paper"];   // the pages that follow the period

let D = null, R = [], X = {}, tab = "home", pick = "signups", mate = "", vs = "prev", days = {}, per = { n: 30 }, from, to, first;
const today = () => iso(new Date()), val = (m, d) => m == "stores" ? val("web_ios", d) + val("web_android", d) : days[m]?.[d] || 0;
const span = (a, b) => Array.from({ length: gap(a, b) + 1 }, (_, i) => add(a, i));
const total = (m, a, b) => { const v = span(a, b).map(d => val(m, d)); return m == "active_1" ? v.reduce((x, y) => x + y, 0) / v.length : v.reduce((x, y) => x + y, 0); };
const latest = (m, a, b) => span(a, b).reverse().map(d => days[m]?.[d]).find(x => x != null) || 0;
const known = m => LATE.includes(m) ? BORN : first;
// The dashed line and the arrows: the period before, or the same days a year ago (364 days: the same weekdays).
const shift = () => vs == "year" ? 364 : gap(from, to) + 1, was = (m, a, b) => total(m, add(a, -shift()), add(b, -shift())), can = m => vs != "none" && known(m) && known(m) <= add(from, -shift());
function change(m, now, before) { if (vs == "none") return ""; if (!can(m)) return `<span class="s">${vs == "year" ? "ancora senza un anno" : "nuovo dato"}</span>`; if (now == before) return `<span class="s">stabile</span>`; const up = now > before; return `<span class="s"><span class="${up ? "up" : "dn"}">${up ? "▲" : "▼"} ${before ? fmt(Math.abs(Math.round((now - before) / before * 100))) + "%" : "+" + fmt(now)}</span></span>`; }

// ── What each page needs, besides the totals ──
const month = () => ({ p_from: add(today(), -29), p_to: today() }), these = () => ({ p_from: from, p_to: to });
const NEED = {
  home: { alerts: ["admin_alerts"], goals: ["admin_goals"] }, live: { live: ["admin_live"] }, grow: { again: ["admin_return"] }, stay: { cohorts: ["admin_cohorts"] }, world: { world: ["admin_world", these] }, goal: { goals: ["admin_goals"] },
  paper: { goals: ["admin_goals"], world: ["admin_world", these], store: ["admin_store"] }, reps: { history: ["admin_history"], terms: ["admin_terms"] }, talk: { talk: ["admin_feedback"] }, news: { notices: ["admin_notices"], vers: ["admin_world", month] }, pass: { passes: ["admin_passes"] }, event: { events: ["admin_events"] },
  shop: { store: ["admin_store"] }, door: { doors: ["admin_doors"] }, ver: { vers: ["admin_world", month] }, bell: { alerts: ["admin_alerts"] }, sys: { live: ["admin_live"] }, diary: { log: ["admin_log"] }, people: {},
};
const soft = x => { if (x instanceof Stop || /mfa/.test(x.message)) throw x; return null; };   // one piece missing doesn't stop the panel
const ask = async (t, fresh) => Promise.all(Object.entries(NEED[t] || {}).filter(([k]) => fresh || X[k] === undefined).map(async ([k, [f, b]]) => { X[k] = await rpc(f, b?.() || {}).catch(soft); }));
function period() { to = per.to || today(); from = per.from || add(to, 1 - per.n); if (gap(from, to) > 399) from = add(to, -399); }
async function load() {
  period(); const n = gap(from, to) + 1;
  const [a, b, c] = await Promise.all([rpc("admin_stats", { p_from: add(from, -Math.min(shift(), 799 - n)), p_to: to }), rpc("admin_dashboard", { p_from: from, p_to: to }), rpc("admin_reports"), ask(tab, true)]);
  days = {}; a.forEach(r => (days[r.m] ??= {})[r.d] = (days[r.m][r.d] || 0) + +r.n); first = a.find(r => r.m == "riders")?.d; D = b; R = c;
  if (tab != "world" && tab != "paper") delete X.world;   // it belongs to the period
  $("when").textContent = "Aggiornato alle " + new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
}
const root = document.documentElement, was_ = (() => { try { return localStorage.getItem("pannello-tema"); } catch { return null; } })(); if (was_ == "light") root.dataset.theme = "light";
async function open_() { const h = location.hash.slice(1); if (TABS[h]) tab = h; await load(); $("door").hidden = true; $("door").innerHTML = ""; $("app").hidden = false; draw(); scrollTo(0, 0); }
async function again(quiet) { $("again").disabled = true; try { await load(); $("warn").textContent = ""; draw(); } catch (x) { if (x instanceof Stop) {} else if (/mfa/.test(x.message)) second(); else if (!quiet) $("warn").textContent = x.message; } $("again").disabled = false; }
async function go(t) {   // a page: at once what is known, then what it needs
  tab = t; SUB.reps = SUB.reps || "open"; $("side").classList.remove("open"); $("menu").setAttribute("aria-expanded", false); history.replaceState(null, "", "#" + t); $("warn").textContent = ""; draw(); scrollTo(0, 0);
  try { if (Object.keys(NEED[t] || {}).some(k => X[k] === undefined)) { await ask(t); if (tab == t) draw(); } if (t == "people" && !P.data) findPeople(); if (t == "door") fetch("porta.html", { method: "HEAD" }).then(r => { if (!r.ok && tab == t) $("view").insertAdjacentHTML("afterbegin", `<p class="err">La pagina delle porte va online con il nuovo sito. Intanto puoi prepararle.</p>`); }).catch(() => {}); } catch (x) { if (x instanceof Stop) return; if (/mfa/.test(x.message)) return second(); $("warn").textContent = x.message; }
}

// ── Pieces ──
const card = (title, body, side = "", more = "") => `<section class="card"${more}><header><h2>${title}</h2><span class="s">${side}</span></header>${body}</section>`, none = t => `<p class="empty">${t}</p>`, wait = none("Leggo dal server…"), hold = k => X[k] === null ? none("Non riesco a leggerlo adesso. Riprova tra poco con Aggiorna.") : wait;
const few = none("Compare quando riguarda almeno 5 motociclisti.");
const bars = (list, of) => { const top = of ?? Math.max(1, ...list.map(x => x[1])); return list.map(([t, n, note]) => `<div class="row"><span>${esc(t)}</span><span>${less(n)}${note ? ` <span class="s">${note}</span>` : ""}</span><span class="t"><i style="width:${Math.max(0, n) / top * 100}%"></i></span></div>`).join(""); };
const some = (names, empty) => { const l = Object.entries(names).map(([m, t]) => [t, total(m, from, to)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); return l.length ? bars(l) : none(empty); };
const tile = (label, n, note = "") => `<div class="kpi"><span class="s">${label}</span><b${n < 0 ? ' class="w"' : ""}>${typeof n == "string" ? n : less(n)}</b><span class="s">${note}</span></div>`;
const opts = (list, on) => list.map(([v, t]) => `<option value="${esc(v)}"${String(v) == String(on) ? " selected" : ""}>${esc(t)}</option>`).join("");
const spark = v => { const h = Math.max(1, ...v), w = Math.max(1, v.length - 1); return `<svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d="M${v.map((n, i) => `${i / w * 100} ${24 - n / h * 21}`).join("L")}" fill="none" stroke="var(--accent)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`; };
function buckets() {   // days, weeks or months, never more than about 45 points
  const n = gap(from, to) + 1, all = span(from, to);
  if (n <= 45) return all.map(d => ({ a: d, b: d, t: say(d, { weekday: "short", day: "numeric", month: "short" }) }));
  if (n <= 200) { const o = []; for (let e = to; e >= from; e = add(e, -7)) { const s = add(e, -6) < from ? from : add(e, -6); o.unshift({ a: s, b: e, t: say(s) + " – " + say(e) }); } return o; }
  const o = []; for (const d of all) { const k = d.slice(0, 7); o.at(-1)?.k == k ? o.at(-1).b = d : o.push({ k, a: d, b: d, t: say(d, { month: "long", year: "numeric" }) }); } return o;
}
const one = n => Math.round(n * 10) / 10, step = () => { const c = buckets(); return c.length == gap(from, to) + 1 ? "per giorno" : c[0].k ? "per mese" : "per settimana"; };
const kpi = m => { const now = total(m, from, to); return `<button class="kpi" data-m="${m}" aria-pressed="${pick == m}"><span class="s">${M[m]}</span><b>${fmt(one(now))}</b>${change(m, now, can(m) ? was(m, from, to) : 0)}${spark(buckets().map(c => total(m, c.a, c.b)))}</button>`; };
const kpis = list => { if (!list.includes(pick)) pick = list[0]; return `<div class="kpis k${list.length}">${list.map(kpi).join("")}</div>` + chart(); };
// One measure for each drawing, never two units on one: the second goes under the first, and the finger reads both on the same day.
function chart() {
  chart.data = []; const both = mate && mate != pick, old = can(pick);
  return card(M[pick] + (pick == "active_1" ? ", in media" : ""), plot(pick, 0) + (both ? `<h2 style="margin:18px 0 10px">${M[mate]}</h2>` + plot(mate, 1) : "") + `<div style="display:flex;justify-content:space-between;margin-top:6px" class="s"><span>${say(from)}</span><span>${step()}</span><span>${to == today() ? "oggi" : say(to)}</span></div><div class="leg s"><span><i></i>Questo periodo</span>${old ? `<span><i class="pr"></i>${vs == "year" ? "Un anno prima" : "Periodo prima"}</span>` : ""}${chart.data[0].notes.length ? `<span><i class="nt"></i>Nota</span>` : ""}</div>`,
    `<span class="picks"><label>Confronto<select data-pick="vs">${opts([["prev", "periodo prima"], ["year", "un anno prima"], ["none", "nessuno"]], vs)}</select></label><label>Affianca<select data-pick="mate">${opts([["", "niente"], ...Object.entries(M).filter(([k]) => k != pick)], mate)}</select></label></span>`);
}
function plot(m, k) {
  const c = buckets(), v = c.map(x => total(m, x.a, x.b)), old = can(m) ? c.map(x => was(m, x.a, x.b)) : null, raw = Math.max(2, ...v, ...(old || [])), e = 10 ** Math.floor(Math.log10(raw)), top = [1, 2, 4, 6, 8, 10].map(k => k * e).find(k => k >= raw), W = 1000, H = 260, x = i => c.length > 1 ? i / (c.length - 1) * W : W / 2, y = k => H - k / top * (H - 14), line = a => "M" + a.map((k, i) => `${x(i).toFixed(1)} ${y(k).toFixed(1)}`).join("L");
  const notes = D.notes.map(o => ({ ...o, i: c.findIndex(q => o.d >= q.a && o.d <= q.b) })).filter(o => o.i >= 0), lab = k => `<span class="s scale" style="top:${(H - (H - 14) * k) / H * 100}%">${fmt(top * k)}</span>`;
  (chart.data ||= [])[k] = { c, v, old, notes, m };
  return `<div class="chart${k ? " b" : ""}" data-k="${k}" tabindex="0" role="img" aria-label="${esc(M[m])}, da ${say(from)} a ${say(to)}: ${fmt(one(total(m, from, to)))}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="M0 ${y(top)}H${W}M0 ${y(top / 2)}H${W}M0 ${H}H${W}" stroke="var(--line)" vector-effect="non-scaling-stroke"/>${notes.map(o => `<path d="M${x(o.i)} 0V${H}" stroke="var(--text)" stroke-opacity=".5" vector-effect="non-scaling-stroke"/>`).join("")}${old ? `<path d="${line(old)}" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>` : ""}<path d="${line(v)}L${x(c.length - 1)} ${H}L${x(0)} ${H}Z" fill="var(--accent)" fill-opacity=".1"/><path d="${line(v)}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path class="cross" stroke="var(--strong)" vector-effect="non-scaling-stroke"/></svg>${lab(1)}${lab(.5)}<div class="tip" hidden></div></div>`;
}
function hover(e) {
  const all = [...document.querySelectorAll(".chart")], g = e.target.closest(".chart"); if (!g || !chart.data?.length) return; const r = g.getBoundingClientRect(), n = chart.data[0].c.length;
  const i = hover.i = e.type == "keydown" ? Math.max(0, Math.min(n - 1, (hover.i ?? n - 1) + (e.key == "ArrowLeft" ? -1 : 1))) : Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left) / r.width * (n - 1)))), px = n > 1 ? i / (n - 1) : .5;
  for (const q of all) { const o = chart.data[q.dataset.k]; if (!o) continue; q.querySelector(".cross").setAttribute("d", `M${px * 1000} 0V260`); const t = q.querySelector(".tip"); t.hidden = false; t.style.left = Math.max(70, Math.min(r.width - 70, px * r.width)) + "px";
    t.innerHTML = `<span class="s">${esc(o.c[i].t)}</span><br><b>${fmt(one(o.v[i]))}</b>${o.old ? ` <span class="s">prima ${fmt(one(o.old[i]))}</span>` : ""}${o.notes.filter(z => z.i == i).map(z => `<br><span class="s">${esc(z.t)}</span>`).join("")}`; }
}
// What is worth reading first, in words.
function brief() {
  const o = [], pc = (a, b) => Math.round((a - b) / b * 100), then = vs == "year" ? "un anno prima" : "il periodo prima";
  for (const [m, t, up, down] of [["signups", "Le iscrizioni", "cresciute", "calate"], ["web_visit", "Le visite al sito", "cresciute", "calate"], ["km", "I chilometri", "cresciuti", "calati"], ["rides", "I giri", "cresciuti", "calati"]]) if (can(m)) { const a = total(m, from, to), b = was(m, from, to); if (b >= 5 && Math.abs(pc(a, b)) >= 10) o.push(`${t} sono ${a > b ? up : down} del ${Math.abs(pc(a, b))}% rispetto a ${then}.`.replace("a il", "al")); }
  const vis = total("web_visit", from, to), st = total("stores", from, to); if (vis >= 20) o.push(`Su 100 visite al sito, ${Math.round(st / vis * 100)} toccano il pulsante di uno store.`);
  const src = Object.entries(FROM).map(([m, t]) => [total(m, from, to), t]).sort((a, b) => b[0] - a[0])[0]; if (src[0] >= 20) o.push(`Al sito si arriva soprattutto da qui: ${src[1].toLowerCase()}.`);
  const best = span(from, to).map(d => [val("rides", d), d]).sort((a, b) => b[0] - a[0])[0]; if (best[0] >= 5) o.push(`Il giorno con più giri è stato ${say(best[1], { weekday: "long", day: "numeric", month: "long" })}: ${fmt(best[0])}.`);
  if (to == today() && gap(from, to) >= 6) { const d = today(), like = [7, 14, 21, 28].map(k => val("signups", add(d, -k))), mean = like.reduce((a, b) => a + b, 0) / 4, now = val("signups", d); if (mean >= 3 && now >= mean * 2) o.push(`Oggi gli iscritti sono già ${fmt(now)}: di solito in questo giorno sono ${fmt(one(mean))}.`); }
  if (!o.length) o.push("Tutto regolare. I confronti compaiono quando ci sono abbastanza dati.");
  return card("In breve", `<ul class="brief">${o.map(t => `<li>${t}</li>`).join("")}</ul>`);
}
