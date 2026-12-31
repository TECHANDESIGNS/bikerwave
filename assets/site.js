// What every page shares: language, server, numbers. No framework, no cookie, nothing from other sites.
const LANGS = { it: "Italiano", en: "English", de: "Deutsch", fr: "Français", es: "Español", nl: "Nederlands" }, Q = new URLSearchParams(location.search), HTML = document.documentElement;
const A = new URL(".", document.currentScript.src).href, HOME = new URL("..", A).href;   // web/assets/ and web/, wherever the site stands
const $ = id => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ── Language ── Pages in a folder already know it. Those opened with a code (data-any) are one for everybody: ?l=, then the browser, then English.
const known = l => Object.hasOwn(LANGS, l), lang = HTML.dataset.any == null ? HTML.lang : known(Q.get("l")) ? Q.get("l") : (navigator.languages?.length ? navigator.languages : [navigator.language || "en"]).map(x => x.slice(0, 2).toLowerCase()).find(known) || "en";
HTML.lang = lang;
let T = {};   // Italian -> this language, only what the scripts say (made by tools/build.py)
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f\u00ad]/g, "").replace(/ß/g, "ss").replace(/ø/gi, "o").replace(/ł/gi, "l").replace(/[’'().,·-]/g, " ").toLowerCase().trim();   // to search: no accents, no signs
const quote = s => ({ de: `»${s}«`, fr: `«\u00a0${s}\u00a0»`, es: s.endsWith(".") ? `«${s.slice(0, -1)}».` : `«${s}»` })[lang] ?? `“${s}”`;
const tr = (k, ...a) => (T[k] ?? k).replace(/\{(\d)\}/g, (_, i) => a[i] ?? "");
// a file of assets/, once: the home page has already asked for some before this script was here (window.early). Not <link rel=preload>: Safari downloads those twice
const take = f => { const p = window.early?.[f]; if (p) delete early[f]; return p ?? fetch(A + f); };
const ready = lang == "it" ? Promise.resolve() : take("t/" + lang + ".json").then(r => r.json()).then(x => { T = x; }).catch(() => {});
// A sentence the server writes in Italian, sometimes with numbers inside: "Chiuso di notte, dalle 18 alle 8."
const said = s => { if (!s || T[s]) return T[s] ?? s ?? ""; for (const k in T) if (k.includes("{0}")) { const m = s.match(new RegExp("^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\d\}/g, "([\\d.,:]+)") + "$")); if (m) return tr(k, ...m.slice(1)); } return s; };
const here = p => HOME + (lang == "it" ? "" : lang + "/") + p;   // a page of the site in this language
const country = cc => { try { return new Intl.DisplayNames(lang, { type: "region" }).of(cc); } catch { return cc; } };
// The oval sticker on the back of a bike: I, D, CH. Where the two letters are the same, or nobody knows, the code of the country.
const OVAL = { IT: "I", DE: "D", FR: "F", ES: "E", AT: "A", GB: "UK", BE: "B", SE: "S", NO: "N", FI: "FIN", PT: "P", SI: "SLO", HU: "H", LU: "L", US: "USA", CA: "CDN", AU: "AUS", JP: "J", IE: "IRL", EE: "EST", LI: "FL", SM: "RSM", MC: "MC", ME: "MNE", RS: "SRB", BA: "BIH", KR: "ROK", CL: "RCH", AR: "RA", BR: "BR", TH: "T", IN: "IND", MX: "MEX", ID: "RI", PH: "RP", VN: "VN", LS: "LS", KE: "EAK", IR: "IR", GE: "GE", AM: "AM", MK: "NMK", AD: "AND", FO: "FO", CR: "CR", PE: "PE", CO: "CO", RE: "F" };
const oval = cc => cc ? `<abbr class="oval" title="${esc(country(cc))}">${esc(OVAL[cc] || cc)}</abbr>` : `<span class="oval" aria-hidden="true">·</span>`;

// ── Numbers and dates ── Miles for who lives with miles, as in the apps.
const region = (navigator.language || "").split("-").pop().toUpperCase(), miles = ["US", "GB", "LR", "MM"].includes(region) && lang == "en", num = (n, d = 0) => (+n).toLocaleString(lang, { maximumFractionDigits: d, useGrouping: Math.abs(n) >= 10000 });
const km = (n, d = 0) => miles ? num(n / 1.609344, d) + " mi" : num(n, d) + " km", metres = n => miles ? num(Math.round(n * 3.28084)) + " ft" : num(n) + " m", temp = c => region == "US" && miles ? num(Math.round(c * 1.8 + 32)) + "°F" : num(Math.round(c)) + "°", wind = k => miles ? num(Math.round(k / 1.609344)) + " mph" : num(Math.round(k)) + " km/h";
const measures = (el = document) => { if (miles) { el.querySelectorAll("[data-km]").forEach(x => x.textContent = km(x.dataset.km)); el.querySelectorAll("[data-m]").forEach(x => x.textContent = metres(x.dataset.m)); } }; measures();
const noon = lang == "en" && ["US", "CA", "AU", "NZ", "IN", "PH"].includes(region), loc = lang == "en" ? (noon ? "en-" + region : "en-GB") : lang;   // English says 16:50 in Europe and 4:50 PM where they do
const HM = { hour: noon ? "numeric" : "2-digit", minute: "2-digit" }, date = (d, o = { day: "numeric", month: "long" }) => new Date(d).toLocaleDateString(loc, o), clock = d => new Date(d).toLocaleTimeString(loc, HM);

// ── Server ── Public key: these functions answer only what anybody may know, or to whoever holds a code.
const BASE = "https://wdqnzinieupecggoapep.supabase.co", KEY = "sb_publishable_zT_NBQNflV5BSJbB7kZF7w_C-N-F41W";
const rpc = async (fn, body = {}, ms) => { const r = await fetch(BASE + "/rest/v1/rpc/" + fn, { method: "POST", signal: ms ? AbortSignal.timeout?.(ms) : undefined, headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) }), x = r.status == 204 ? null : await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(x?.message || "" + r.status), { status: r.status }); return x; };
// The state of the passes. On a weak line a question can hang while the next one gets through: a second leaves after 5 seconds, a third after 12, and the first answer wins.
const passNow = () => new Promise((yes, no) => { let out = 0, over = false, later = []; const end = f => x => { if (!over) { over = true; later.forEach(clearTimeout); f(x); } }, ask = () => { out++; rpc("pass_now", {}, 3e4).then(end(yes), e => { if (!--out) end(no)(e); }); }; ask(); if (!over) later = [setTimeout(ask, 5000), setTimeout(ask, 12000)]; });
// Totals of the day only: no cookie, no user. Not for who asks not to be tracked, nor for tests and bots.
const hit = n => { if (navigator.globalPrivacyControl || navigator.webdriver || /Headless|bot|crawl|spider/i.test(navigator.userAgent) || location.hostname != "riderwave.vercel.app") return; fetch(BASE + "/rest/v1/rpc/count_event", { method: "POST", keepalive: true, headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_name: n }) }).catch(() => {}); };

// ── Stores ── On a phone only its own: one button, no choice to make.
const APP_STORE = "https://apps.apple.com/app/id6841178946", PLAY_STORE = "https://play.google.com/store/apps/details?id=app.duedita.mobile", phone = /iPhone|iPad|iPod/.test(navigator.userAgent) ? "a" : /Android/.test(navigator.userAgent) ? "g" : "";
const stores = () => { const b = (h, i, s, n) => `<a class="store" href="${h}">${i}<span><small>${s}</small><strong>${n}</strong></span></a>`,
  a = b(APP_STORE, `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.9-.8-3.1-.8-1.6 0-3.1.9-3.9 2.3-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.8 2.5 3.1 2.4 1.2 0 1.7-.8 3.2-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.3.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.6-1-2.6-3.6zM14.1 5.7c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg>`, tr("Scarica su"), "App Store"),
  g = b(PLAY_STORE, `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#00a7d6" d="M3.6 2.2c-.3.3-.4.7-.4 1.3v17c0 .6.1 1 .4 1.3l.1.1 9.5-9.5v-.2L3.7 2.1z"/><path fill="#f2b600" d="m16.4 15.3-3.2-3.2v-.2l3.2-3.2.1.1 3.8 2.2c1.1.6 1.1 1.6 0 2.2l-3.8 2.1z"/><path fill="#ff3a44" d="m16.5 15.2-3.3-3.3-9.6 9.6c.4.4 1 .4 1.6.1l11.3-6.4"/><path fill="#00c462" d="M16.5 8.7 5.2 2.3c-.6-.3-1.2-.3-1.6.1l9.6 9.6z"/></svg>`, tr("Disponibile su"), "Google Play"); return phone == "a" ? a : phone == "g" ? g : a + g; };
addEventListener("click", e => { const h = e.target.closest?.("a")?.href; if (h == APP_STORE) hit("web_ios"); else if (h == PLAY_STORE) hit("web_android"); });
addEventListener("click", e => { const d = document.querySelector(".post[open]"); if (d && !e.target.closest(".post summary")) d.open = false; });   // the signpost closes by itself
ready.then(() => document.querySelectorAll("[data-stores]").forEach(el => el.innerHTML = stores()));

const copy = async (text, button, done) => { try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); } const old = button.textContent; button.textContent = done; setTimeout(() => button.textContent = old, 2200); };
// A road drawn here, not on somebody's map: [[lat, lon], …] in a box of w x h.
const drawn = (p, w = 640, h = 420, pad = 26) => { const k = Math.cos(p[0][0] * Math.PI / 180), x = p.map(a => a[1] * k), y = p.map(a => -a[0]), l = Math.min(...x), u = Math.min(...y), W = Math.max(...x) - l, H = Math.max(...y) - u, s = Math.min((w - 2 * pad) / Math.max(W, 1e-6), (h - 2 * pad) / Math.max(H, 1e-6)); return p.map((_, i) => [(x[i] - l) * s + (w - W * s) / 2, (y[i] - u) * s + (h - H * s) / 2]); };
const pathOf = q => "M" + q.map(a => a[0].toFixed(1) + " " + a[1].toFixed(1)).join("L");
// The footer of the pages opened with a code: the others have it in the file.
const foot = note => `<footer><nav aria-label="${tr("Informazioni")}"><a href="${here("")}">${tr("Che cos’è Rider Wave")}</a><a href="${here("privacy.html")}">${tr("Privacy")}</a><a href="${here("supporto.html")}">${tr("Supporto")}</a>${lang == "de" ? `<a href="${here("privacy.html")}#impressum">Impressum</a>` : ""}</nav><nav class="langs" aria-label="${tr("Lingua")}">${Object.entries(LANGS).map(([k, n]) => { const q = new URLSearchParams(Q); q.set("l", k); return `<a href="?${q}${location.hash}" lang="${k}" hreflang="${k}"${k == lang ? ' aria-current="true"' : ""}>${n}</a>`; }).join("")}</nav>${note ? `<p>${note}</p>` : ""}</footer>`;

// ── Pages opened with a code ── One <main id="m">; this puts the name above and the languages below.
const frame = note => { document.body.className = "live " + document.body.className; document.body.innerHTML = `<header class="top"><a class="lock" href="${here("")}"><i></i>Rider Wave</a></header><main id="m"><i class="lane"></i></main>` + foot(note); };
const need = src => window[src] ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = A + src; s.onload = ok; s.onerror = no; document.head.append(s); });   // a script only some pages use, once
// The drawn helmet of a rider: "h03b" is a design and a colour (shared/data/helmets.json).
const helmet = async code => { const h = await (await fetch(A + "caschi.json")).json(), d = h.designs[(code || "").slice(0, 3)] || Object.values(h.designs)[0], c = h.colors[(code || "").slice(3)] || Object.values(h.colors)[0]; return `<svg class="casco" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="round"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#round)"><rect width="100" height="100" fill="${c.bg}"/>${d.map(l => `<path d="${l.d}" fill="${c[l.c]}"${l.o ? ` opacity="${l.o}"` : ""}/>`).join("")}</g></svg>`; };
// The number to call where they are: [injuries, police]. Within about 5 km of a border with another number it is 112 (docs/SPEC.md, A4).
const rescue = async (lat, lon) => { if (lat == null) return ["112"]; try { const [E, B] = await Promise.all(["soccorso.json", "paesi.json"].map(f => fetch(A + f).then(r => r.json()))), x = lon / .06, y = -lat / .06, k = Math.cos(lat * Math.PI / 180), g = document.createElement("canvas").getContext("2d"), at = (a, b) => Object.keys(B).filter(c => g.isPointInPath(shape[c] ??= new Path2D(B[c]), a, b, "evenodd")).sort((p, q) => B[p].length - B[q].length)[0], shape = {}, r = 5 / 111.3 / .06, near = [0, 1, 2, 3, 4, 5, 6, 7].map(i => at(x + r / k * Math.cos(i * .785), y + r * Math.sin(i * .785))), here = at(x, y) || near.find(Boolean), n = c => E[c] || ["112"]; return !here ? ["112"] : near.some(c => c && n(c)[0] != n(here)[0]) ? ["112"] : n(here); } catch { return ["112"]; } };
