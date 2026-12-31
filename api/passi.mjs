// Today's official state written inside the pass pages, for who reads without running scripts (search engines, chatbots). Everybody gets the same page; in a browser assets/passi.js then asks again.
// Only facts with their source and hour, never the "yes" or "no" of the page: that depends on the hour and on the bike. If anything fails, the page goes out as it is.
const SITE = process.env.RW_BASE || "https://riderwave.vercel.app", BASE = "https://wdqnzinieupecggoapep.supabase.co", KEY = "sb_publishable_zT_NBQNflV5BSJbB7kZF7w_C-N-F41W";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function written(html, facts, T, lang, now = Date.now()) {
  const fill = (s, a) => s.replace(/\{(\d)\}/g, (_, i) => a[i] ?? ""), tr = (k, ...a) => fill(T[k] ?? k, a);
  const said = s => { if (!s || T[s]) return T[s] ?? s ?? ""; for (const k in T) if (k.includes("{0}")) { const m = s.match(new RegExp("^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\d\}/g, "([\\d.,:]+)") + "$")); if (m) return tr(k, ...m.slice(1)); } return s; };   // as in assets/site.js
  const at = (d, o) => new Intl.DateTimeFormat(lang == "en" ? "en-GB" : lang, { timeZone: "Europe/Rome", ...o }).format(new Date(d)), day = d => at(d, { day: "numeric", month: "long", year: "numeric" }), hour = d => at(d, { hour: "2-digit", minute: "2-digit" }), fresh = x => x && now - new Date(x.at) < 864e5 && ["open", "closed", "limited"].includes(x.s);
  const id = html.match(/<main class="passo" data-id="([a-z0-9-]+)"/)?.[1];
  if (id) { const x = facts[id]; if (!fresh(x)) return html; const who = /^https:/.test(x.url) ? `<a href="${esc(x.url)}" rel="noopener">${esc(said(x.src))}</a>` : esc(said(x.src));
    const line = tr({ open: "Aperto. Fonte: {0}, letta alle {1}.", closed: "Chiuso. Fonte: {0}, letta alle {1}.", limited: "Aperto con limiti. Fonte: {0}, letta alle {1}." }[x.s], who, hour(x.at));
    return html.replace(/(<div class="why" id="why">)<p>.*?<\/p>/, (_, a) => `${a}${x.note ? `<p class="first">${esc(said(x.note))}</p>` : ""}<p>${day(x.at)}. ${line}</p>`); }
  const by = { open: [], closed: [], limited: [] }; let last = 0;
  const rows = [...html.matchAll(/<a class="row" href="([^"]+)" data-pass="([^"]+)".*?<\/i><span>(.*?)<\/span><span class="k">(.*?)<\/span><\/a>/g)], twin = n => rows.filter(r => r[3] == n).length > 1;   // two passes are called Col de la Madeleine: there the height too
  for (const m of rows) { const x = facts[m[2]]; if (fresh(x)) { by[x.s].push(`<a href="${m[1]}">${m[3]}</a>${twin(m[3]) ? " " + m[4] : ""}${x.s == "limited" && x.note ? ` (${esc(said(x.note)).replace(/\.$/, "")})` : ""}`); last = Math.max(last, new Date(x.at)); } }
  if (!last) return html;
  const list = (s, k) => by[s].length ? `<h3>${esc(tr(k))} (${by[s].length})</h3><p>${by[s].join(", ")}.</p>` : "";
  return html.replace("</div></main>", () => `<section class="bit" id="oggi"><h2><span>${esc(tr("Aperti e chiusi, oggi"))}</span></h2><p>${esc(tr("Stato del {0}, letto alle {1} dalle fonti ufficiali. Degli altri passi non c’è una notizia fresca.", day(last), hour(last)))}</p>${list("open", "Aperti")}${list("limited", "Con limiti")}${list("closed", "Chiusi")}</section></div></main>`);
}
export default async function handler(req, res) {
  const p = new URL(req.url, SITE).searchParams.get("p") || "", m = p.match(/^\/(?:(en|de|fr|es|nl)\/)?passi\/(?:[a-z0-9-]+\.html)?$/); if (!m) { res.statusCode = 404; return res.end("not found"); }
  const lang = m[1] || "it", get = (u, o) => fetch(u, { signal: AbortSignal.timeout(6000), ...o }), page = await get(SITE + p + "?raw=1").catch(() => null);
  if (!page?.ok) { res.statusCode = page?.status == 404 ? 404 : 502; return res.end("not found"); }
  let html = await page.text(), keep = 600;
  try { const [f, T] = await Promise.all([get(BASE + "/rest/v1/rpc/pass_now", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: "{}" }).then(r => { if (!r.ok) throw r.status; return r.json(); }), lang == "it" ? {} : get(`${SITE}/assets/t/${lang}.json`).then(r => r.json())]); html = written(html, f, T, lang); } catch { keep = 30; }
  res.setHeader("Content-Type", "text/html; charset=utf-8"); res.setHeader("Cache-Control", "public, max-age=0, must-revalidate"); res.setHeader("Vercel-CDN-Cache-Control", `max-age=${keep}, stale-while-revalidate=3000`); res.end(html);
}
