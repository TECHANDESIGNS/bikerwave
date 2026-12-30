// The bend atlas. What a road says is written when it is opened, from its own small file; 3D and navigator only when asked.
document.querySelectorAll(".oval[data-cc]").forEach(o => o.textContent = OVAL[o.dataset.cc] || o.dataset.cc);
const ROADS = [...document.querySelectorAll("details.road")], nth = n => ({ it: n + "ª", de: n + ".", fr: n == 1 ? "1re" : n + "e", es: n + ".ª", nl: n + "e" })[lang] ?? n + { one: "st", two: "nd", few: "rd", other: "th" }[new Intl.PluralRules("en", { type: "ordinal" }).select(n)];
const file = {}, get = r => file[r.id] ??= fetch(A + "strade/" + r.id + ".json").then(x => x.json()).catch(e => { delete file[r.id]; throw e; });
const tell = async r => {
  await ready; let x; try { x = await get(r); } catch { return; } if (r.children[1]) return; const name = r.querySelector("strong").textContent.replace(/\u00ad/g, ""), row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const say = tr("{0}: {1} curve nei suoi dieci chilometri più fitti, {2} fra le {3} strade misurate nel mondo (L’atlante delle curve, Rider Wave).", name, x.b10, lang == "de" ? x.rank : nth(x.rank), ROADS.length);
  r.insertAdjacentHTML("beforeend", `<div>${x.from ? `<p class="k">${tr("Da {0} a {1}", esc(x.from), esc(x.to))}</p>` : ""}<dl>${row(tr("nel mondo"), nth(x.rank))}${row(tr("tornanti"), x.hairpins)}${row(tr("lunga"), km(x.km))}${row(tr("punto più alto"), metres(x.top))}</dl><blockquote>${esc(say)}</blockquote><p class="pick"><button class="chip" data-copy>${tr("Copia la frase e il link")}</button><button class="chip" data-deep>${tr("Guardala in 3D")}</button><button class="chip" data-go>${tr("Portami")}</button></p></div>`);
};
document.addEventListener("toggle", e => { if (e.target.open && e.target.matches("details.road")) tell(e.target); }, true);
// One country at a time: the one asked for, else the reader's own.
const LANDS = [...document.querySelectorAll(".bit.land")], there = id => LANDS.some(s => s.id == id); let land = [region.toLowerCase(), { en: "gb" }[lang] || lang, LANDS[0]?.id].find(there);
const only = id => { land = id; LANDS.forEach(s => s.hidden = s.id != id); document.querySelectorAll(".lands a").forEach(a => a.hash == "#" + id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); $("none").hidden = true; };
const open_ = async () => { const r = document.getElementById(decodeURIComponent(location.hash.slice(1))), s = r?.closest(".land"); if (!s) return; $("q").value = ""; ROADS.forEach(x => x.hidden = false); only(s.id); if (r != s) { r.open = true; await tell(r); } r.scrollIntoView({ block: "start" }); };
const find = () => { const w = plain($("q").value).split(" ").filter(Boolean); ROADS.forEach(r => { r.text ??= plain(r.querySelector("summary").textContent + " " + r.id + " " + r.closest("section").querySelector("h2").textContent); r.hidden = !w.every(x => r.text.includes(x)); }); if (!w.length) return only(land); LANDS.forEach(s => s.hidden = !s.querySelector("details:not([hidden])")); $("none").hidden = LANDS.some(s => !s.hidden); };
if (land) only(land);
$("q")?.addEventListener("input", find); addEventListener("hashchange", open_); open_(); hit("web_curve");
ready.then(() => document.addEventListener("click", async e => {
  const b = e.target.closest("button"), r = b?.closest("details.road"); if (!r) return; const w = b.textContent;
  if ("copy" in b.dataset) return copy(r.querySelector("blockquote").textContent + " https://riderwave.vercel.app/" + (lang == "it" ? "" : lang + "/") + "curve.html#" + r.id, b, tr("Copiato"));
  b.disabled = true;
  try {
    const [road] = await Promise.all([get(r), need("mappa.js")]), p = line(road.line);
    if ("go" in b.dataset) location.href = portami(p, false);
    else { b.textContent = tr("Carico le montagne…"); await need("rilievo.js"); r.querySelector(".pick").insertAdjacentHTML("afterend", `<div class="deep"><canvas role="img" aria-label="${tr("La strada in 3D tra le sue montagne")}"></canvas><div><button class="chip">${tr("Parti")}</button><input type="range" min="0" max="1000" value="0" aria-label="${tr("Punto della strada")}"></div></div>`); try { await rilievo(r.querySelector(".deep"), p); b.hidden = true; } catch (x) { r.querySelector(".deep").remove(); throw x; } }
  } catch { b.textContent = tr("Il rilievo non risponde. Riprova"); setTimeout(() => b.textContent = w, 3000); }
  b.disabled = false;
}));
