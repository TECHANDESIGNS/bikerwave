// The panel, part one: who comes in. Password, then the code of the second factor; in the apps the session is lent (Admin.swift, AdminScreen.kt).
const BASE = "https://wdqnzinieupecggoapep.supabase.co", KEY = "sb_publishable_zT_NBQNflV5BSJbB7kZF7w_C-N-F41W", $ = id => document.getElementById(id);   // public key: the server decides who sees what
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Inside the apps the session is theirs: they lend a fresh key when asked, take back the stronger one after the code, and the page keeps nothing.
const host = window.webkit?.messageHandlers?.bw ? m => webkit.messageHandlers.bw.postMessage(m) : window.BW ? m => BW.post(m) : null;
let lent = null, asked = 0; if (host) document.documentElement.classList.add("in-app");
const box = { get: () => host ? lent : JSON.parse(sessionStorage.getItem("numeri") || "null"), set: s => { const v = s && { a: s.access_token ?? s.a, r: s.refresh_token ?? s.r }; if (host) { lent = v; if (v?.r) host("session:" + JSON.stringify(v)); } else v ? sessionStorage.setItem("numeri", JSON.stringify(v)) : sessionStorage.removeItem("numeri"); } };   // until the tab closes
window.enter = a => { lent = { a }; start(); };
class Stop extends Error {}
const OFF = "Non riesco a raggiungere il server. Controlla la connessione e riprova.";
async function call(path, { method = "POST", body, retry = true } = {}) {
  const s = box.get(); let r;
  try { r = await fetch(BASE + path, { method, headers: { apikey: KEY, "Content-Type": "application/json", ...(s && { Authorization: "Bearer " + s.a }) }, ...(body && { body: JSON.stringify(body) }) }); } catch { throw new Error(OFF); }
  const x = await r.json().catch(() => null);
  if (r.ok) return x;
  if (r.status == 401 && retry && s && !/mfa|aal/i.test(JSON.stringify(x) ?? "")) {   // the key lasts an hour
    if (host) { if (asked++ < 3) { host("token"); throw new Stop(); } }
    else { const t = await fetch(BASE + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.r }) }).catch(() => null); if (t?.ok) { box.set(await t.json()); return call(path, { method, body, retry: false }); } box.set(null); login("La sessione è scaduta: entra di nuovo."); throw new Stop(); }
  }
  throw Object.assign(new Error(x?.message || x?.msg || "Errore " + r.status), { status: r.status, code: x?.error_code });
}
const rpc = (fn, body = {}) => call("/rest/v1/rpc/" + fn, { body });
const claims = () => { try { return JSON.parse(atob(box.get().a.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; } };

// ── Doors: password, then the code ──
const logo = `<img class="logo" src="assets/icon.png?3" alt="Rider Wave">`;
function door(html) { $("app").hidden = true; $("view").innerHTML = ""; $("door").hidden = false; $("door").innerHTML = logo + html; if (!host) $("door").querySelector("input")?.focus({ preventScroll: true }); }   // in the apps a field already focused would not open the keyboard
function onForm(run) { const f = $("door").querySelector("form"); f.addEventListener("submit", async e => { e.preventDefault(); const b = f.querySelector("button"), er = $("door").querySelector(".err"); b.disabled = true; er.textContent = ""; try { await run(f); } catch (x) { if (!(x instanceof Stop)) er.textContent = x.message; } b.disabled = false; }); }
function login(msg = "") {
  X = {}; R = []; P.one = P.data = null;   // nothing of the riders stays after going out
  if (host) return host("signout");
  door(`<div><h1>Pannello</h1><p>Area riservata.</p></div><form><label>Email<input name="em" type="email" autocomplete="username" required></label><label>Password<input name="pw" type="password" autocomplete="current-password" required></label><p class="err" role="alert">${esc(msg)}</p><button class="btn p">Continua</button></form>`);
  onForm(async f => {
    box.set(null);
    try { box.set(await call("/auth/v1/token?grant_type=password", { body: { email: f.em.value.trim(), password: f.pw.value } })); } catch (x) { throw x.status == 429 ? new Error("Troppi tentativi: aspetta qualche minuto.") : x.status ? new Error("Email o password non corrette.") : x; }
    f.pw.value = ""; await start();
  });
}
const out = `<button type="button" class="s" id="other" style="min-height:44px;text-align:left">Usa un altro account</button>`;
const other = () => $("other")?.addEventListener("click", leave);
async function leave() { if (host) return host("signout"); try { await call("/auth/v1/logout?scope=local", { retry: false }); } catch {} box.set(null); D = null; login(); }
async function verify(id, code) {
  const c = await call(`/auth/v1/factors/${id}/challenge`, { body: {} });
  try { box.set(await call(`/auth/v1/factors/${id}/verify`, { body: { challenge_id: c.id, code: code.replace(/\D/g, "") } })); } catch (x) { if (x instanceof Stop) throw x; throw x.status == 429 ? new Error("Troppi tentativi: aspetta un minuto.") : x.status ? new Error("Codice sbagliato o scaduto. Usa quello che vedi adesso.") : x; }
}
const codeField = `<label>Codice di 6 cifre<input class="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required></label>`;
const factors = async () => ((await call("/auth/v1/user", { method: "GET" })).factors || []).filter(f => f.factor_type == "totp");
async function second() {
  const all = await factors(), good = all.filter(f => f.status == "verified");
  if (!good.length) return enroll(all);
  door(`<div><h1>Verifica in due passaggi</h1><p>Apri l’app dei codici e scrivi quello di Rider Wave.</p></div><form>${good.length > 1 ? `<label>Dispositivo<select name="dev">${good.map(f => `<option value="${esc(f.id)}">${esc(f.friendly_name || "App dei codici")}</option>`).join("")}</select></label>` : ""}${codeField}<p class="err" role="alert"></p><button class="btn p">Entra</button></form>${out}`);
  other(); const f = $("door").querySelector("form"); f.code.addEventListener("input", () => { if (f.code.value.replace(/\D/g, "").length == 6) f.requestSubmit(); });
  onForm(async f => { await verify(f.dev?.value || good[0].id, f.code.value); await open_(); });
}
// Which app keeps the codes is the owner's choice. The Android app tells which ones are installed; iPhone has Apple's own and the one chosen in Settings.
function chooser({ uri, secret }) {
  const box = $("apps"), ios = /iPhone|iPad|iPod/.test(navigator.userAgent), store = id => "https://play.google.com/store/apps/details?id=" + id;
  let list;
  if (window.BW?.apps) {
    const here = JSON.parse(BW.apps()); list = here.map(a => ({ t: a.id == "com.azure.authenticator" ? "Microsoft Authenticator" : a.name, s: "Installata", run: () => host("otp:" + JSON.stringify({ app: a.id, uri })) }));
    for (const [t, id] of [["Google Authenticator", "com.google.android.apps.authenticator2"], ["Microsoft Authenticator", "com.azure.authenticator"], ["2FAS", "com.twofasapp"]]) if (!here.some(a => a.id == id)) list.push({ t, s: "Da installare", href: store(id) });
  } else if (ios) list = [{ t: "Password di Apple", s: "Già sul tuo iPhone", href: uri.replace(/^otpauth:/, "apple-otpauth:") }, { t: "Un’altra app", s: "Quella scelta in Impostazioni, per esempio Google Authenticator", href: uri }];
  else list = [{ t: "App dei codici", s: "Se ne hai più di una, scegli tu quale", href: uri }];
  list.push({ t: "Copia la chiave", s: "Per incollarla in qualsiasi app", copy: true });
  box.innerHTML = list.map((a, i) => `<${a.href ? `a href="${esc(a.href)}"${a.href.startsWith("https") ? ` target="_blank" rel="noopener"` : ""}` : `button type="button"`} data-i="${i}"><b>${esc(a.t)}</b><span class="s">${esc(a.s)}</span></${a.href ? "a" : "button"}>`).join("");
  box.hidden = !box.hidden; $("pickapp").setAttribute("aria-expanded", !box.hidden);
  box.onclick = async e => {
    const el = e.target.closest("[data-i]"), a = el && list[el.dataset.i]; if (!a) return; if (a.run) return a.run(); if (!a.copy) return;
    let done = true; if (host) host("copy:" + secret); else try { await navigator.clipboard.writeText(secret); } catch { done = false; }
    el.querySelector(".s").textContent = done ? "Copiata: incollala nell’app dei codici" : "Tieni premuto sulla chiave qui sotto e copiala";
  };
}
async function enroll(all, extra = false) {
  for (const f of all.filter(f => f.status != "verified")) await call("/auth/v1/factors/" + f.id, { method: "DELETE" });   // left half way
  const name = (extra ? "Dispositivo " : "Principale ") + new Date().toLocaleDateString("it-IT") + " " + new Date().toLocaleTimeString("it-IT");
  const n = await call("/auth/v1/factors", { body: { factor_type: "totp", friendly_name: name, issuer: "Rider Wave" } }), svg = n.totp.qr_code.slice(n.totp.qr_code.indexOf("<svg"));
  door(`<div><h1>${extra ? "Aggiungi un dispositivo" : "Proteggi il pannello"}</h1><p>${extra ? "Così hai una riserva se perdi il primo." : "D’ora in poi, oltre alla password, serve un codice dal tuo telefono."}</p></div>
  <ol class="steps"><li><b>1. Collega un’app dei codici</b><span class="s">Va bene Password di Apple, Google Authenticator o simili. Inquadra il codice da un altro schermo, oppure tocca il pulsante e scegli l’app.</span><img class="qr" alt="Codice QR per l’app dei codici" src="data:image/svg+xml,${encodeURIComponent(svg)}"><button type="button" class="btn" id="pickapp" aria-expanded="false">Apri su questo telefono</button><div id="apps" class="apps" hidden></div><span class="s">Oppure copia la chiave a mano:</span><span class="key">${esc(n.totp.secret)}</span></li>
  <li><b>2. Scrivi il codice che vedi</b><form>${codeField}<p class="err" role="alert"></p><button class="btn p">Attiva</button></form></li></ol>${extra ? `<button type="button" class="s" id="back" style="min-height:44px;text-align:left">Annulla</button>` : out}`);
  other(); $("pickapp").addEventListener("click", () => chooser(n.totp)); $("back")?.addEventListener("click", () => open_());
  onForm(async f => { await verify(n.id, f.code.value); await open_(); });
}
async function start() {
  if (!box.get()) return host ? host("token") : login();
  try {
    if (!await rpc("am_i_admin")) { if (!host) box.set(null); return login("Questo account non può aprire il pannello."); }
    asked = 0;
    if (claims().aal != "aal2") return await second();
    await open_();
  } catch (x) { if (x instanceof Stop) return; if (host) return host("offline"); door(`<h1>Pannello</h1><p class="err">${esc(x.message)}</p><button class="btn p" id="retry">Riprova</button>`); $("retry").addEventListener("click", start); }
}
