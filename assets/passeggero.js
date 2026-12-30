// «Il passeggero»: for whoever sits behind. One link, one phone, one ride (docs/SPEC.md, D11). The token is after "#", so it reaches no log.
// What is sent to the rider: photos (function pillion-photo), {kind: "stop", data: {name, kind: fuel|cafe|view, lat, lon}}, {kind: "sign", data: {name, kind, lat, lon, phrases: [n]}}.
ready.then(async () => {
  frame(); const token = decodeURIComponent(location.hash.slice(1)), M = $("m"), get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  document.title = tr("Per chi sta dietro"); const me = get("sella") || crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join(""); set("sella", me);   // a random number: it only tells this phone from the others
  const sorry = (t, p) => { clearInterval(beat); navigator.geolocation?.clearWatch(watch); M.innerHTML = `<h1>${t}</h1><p class="lead">${p}</p>`; };
  let x = null, pos = null, track = [], beat, watch, map, passes, places, words;
  if (!token) return sorry(tr("Manca qualcosa nel link."), tr("Fatti mostrare di nuovo il codice da chi guida."));
  if (get("sella18") != token) {
    M.innerHTML = `<p class="k">${tr("Per chi sta dietro")}</p><h1>${tr("Hai almeno 18 anni?")}</h1><p class="lead">${tr("Da qui scatti le foto del giro, proponi le soste e vedi dove siete. Vale per un telefono solo e si chiude quando il giro finisce.")}</p><p class="pick"><button class="btn on" id="yes">${tr("Sì, ho almeno 18 anni")}</button><button class="btn plain" id="no">${tr("No")}</button></p><p class="k">${tr("Questa pagina è per chi sta dietro, mai per chi guida.")}</p>`;
    $("no").onclick = () => sorry(tr("Allora solo il panorama."), tr("Questa pagina è per maggiorenni. Goditi il giro.")); $("yes").onclick = () => { set("sella18", token); start(); };
  } else start();

  async function start() {
    M.innerHTML = `<i class="lane"></i>`;
    try { x = await rpc("pillion", { p_token: token, p_device: me }); } catch (e) { return e.status ? sorry(/altro telefono/.test(e.message) ? tr("Il link è già su un altro telefono.") : tr("Il giro è finito."), /altro telefono/.test(e.message) ? tr("Vale per uno solo: chi guida può farne uno nuovo.") : tr("Le foto che hai mandato sono nel suo giro, sull’app.")) : sorry(tr("Non riesco a caricare la pagina."), tr("Controlla la connessione e ricarica.")); }
    hit("web_pillion");
    M.innerHTML = `<div class="with"><div id="casco"></div><p><span class="k">${tr("In giro con")}</span><strong>${esc(x.name)}</strong></p></div><div id="map"></div><div class="ahead" id="ahead"><button class="btn" id="where">${tr("Mostrami dove siamo")}</button></div>
      <div class="acts"><label class="act on"><input type="file" id="shot" accept="image/*" capture="environment" class="hide"><b>${tr("Scatta una foto")}</b><span id="left">${tr("Ne restano {0}", 20 - x.photos)}</span></label><button class="act" id="stop"><b>${tr("Proponi una sosta")}</b><span>${tr("Benzina, caffè, una foto")}</span></button><button class="act" id="mark"><b>${tr("Lascia un segno")}</b><span>${tr("Una frase per chi passerà di qui")}</span></button></div>
      <div id="sheet" class="tray" hidden></div><p id="toast" role="status" class="k"></p><p class="k">${tr("Le foto arrivano nel giro di {0}, senza la posizione. La pagina si chiude da sola quando finite, al più tardi alle {1}.", esc(x.name), clock(x.until))}</p>`;
    helmet(x.avatar).then(s => $("casco").innerHTML = s).catch(() => {}); map = mappa($("map")); $("map").addEventListener("moved", () => map.held = true); map.go(45.9, 9.4, 5);
    $("where").onclick = locate; if (get("sellaGPS") == token) locate();
    $("shot").onchange = e => photo(e.target.files[0]).finally(() => e.target.value = ""); $("stop").onclick = stop; $("mark").onclick = mark;
    beat = setInterval(async () => { if (document.hidden) return; try { await rpc("pillion", { p_token: token, p_device: me }); } catch (e) { if (e.status) sorry(tr("Il giro è finito."), tr("Le foto che hai mandato sono nel suo giro, sull’app.")); } }, 60000);
  }
  const toast = t => { $("toast").textContent = t; };

  // ── Where we are ── The position stays on this phone.
  function locate() {
    if (!navigator.geolocation) return $("ahead").innerHTML = `<p>${tr("Questo browser non sa dire dove siamo.")}</p>`;
    $("ahead").innerHTML = `<p class="muted">${tr("Aspetto il GPS.")}</p>`;
    watch = navigator.geolocation.watchPosition(p => { set("sellaGPS", token); pos = { lat: p.coords.latitude, lon: p.coords.longitude, kmh: p.coords.speed != null ? p.coords.speed * 3.6 : null, dir: p.coords.heading, at: Date.now() }; track.push(pos); if (track.length > 600) track.shift(); map.draw(track.length > 1 ? [{ p: track.map(q => [q.lat, q.lon]) }] : [], [{ lat: pos.lat, lon: pos.lon, live: true }]); if (!map.held) map.go(pos.lat, pos.lon, track.length == 1 ? 13 : 0); ahead(); }, e => { $("ahead").innerHTML = `<p>${e.code == 1 ? tr("La posizione è spenta: foto e soste funzionano lo stesso. Per la mappa, accendila nelle impostazioni del browser.") : tr("Il GPS non risponde: riprovo.")}</p>`; }, { enableHighAccuracy: true, maximumAge: 5000 });
  }
  const far = (a, b) => { const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }, bear = (a, b) => (Math.atan2((b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI + 360) % 360, off = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  const heading = () => { if (pos.dir != null && !isNaN(pos.dir) && pos.kmh > 12) return pos.dir; const old = track.findLast?.(q => far(q, pos) > .4); return old ? bear(old, pos) : null; };
  // The next pass: the nearest in front of us, as the crow flies, with the time at the pace of the last ten minutes.
  async function ahead() {
    try { passes ??= await (await fetch(A + "passi.json")).json(); } catch { return; } const dir = heading(), old = track.find(q => pos.at - q.at < 6e5) || pos; let way = 0; for (let i = track.indexOf(old) + 1; i < track.length; i++) way += far(track[i - 1], track[i]); const pace = pos.at - old.at > 12e4 && way > 1 ? Math.max(25, Math.min(90, way / (pos.at - old.at) * 36e5)) : 45;
    const n = passes.map(([name, lat, lon, alt]) => ({ name, lat, lon, alt, km: far(pos, { lat, lon }) })).filter(p => p.km < 60 && p.km > .4 && (dir == null || off(bear(pos, p), dir) < 75)).sort((a, b) => a.km - b.km)[0], here_ = passes.find(p => far(pos, { lat: p[1], lon: p[2] }) < .4);
    $("ahead").innerHTML = here_ ? `<p class="k">${tr("Siete arrivati")}</p><strong>${esc(tr(here_[0]))}</strong><span class="k">${metres(here_[3])}</span>` : n ? `<p class="k">${tr("Prossimo passo")}</p><strong>${esc(tr(n.name))}</strong><span class="k">${tr("{0} in linea d’aria, circa {1} minuti", km(n.km), Math.max(1, Math.round(n.km * 1.45 / pace * 60)))}</span>` : `<p class="muted">${tr("Nessun passo davanti nei prossimi 60 km.")}</p>`;
  }

  // ── A photo ── Drawn again on a canvas: smaller, and without the hidden data of the camera (place, time, phone).
  async function photo(f) {
    if (!f) return; const L = $("left"); L.textContent = tr("Mando la foto…");
    try {
      const im = await (window.createImageBitmap ? createImageBitmap(f, { imageOrientation: "from-image" }) : Promise.reject()).catch(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(f); })), s = Math.min(1, 2048 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      const b = await new Promise(ok => c.toBlob(ok, "image/jpeg", .86)), r = await fetch(`${BASE}/functions/v1/pillion-photo?t=${encodeURIComponent(token)}&d=${encodeURIComponent(me)}`, { method: "POST", headers: { apikey: KEY, "Content-Type": "image/jpeg" }, body: b }), o = await r.json().catch(() => ({}));
      if (!r.ok) { L.textContent = tr("Ne restano {0}", 20 - x.photos); return toast(said(o.error) || tr("La foto non è partita. Riprova.")); }
      x.photos = 20 - o.left; L.textContent = tr("Ne restano {0}", o.left); toast(tr("Arrivata nel giro di {0}.", x.name)); if (!o.left) $("shot").disabled = true;
    } catch { L.textContent = tr("Ne restano {0}", 20 - x.photos); toast(tr("La foto non è partita. Riprova.")); }
  }

  // ── Places from the open map ── {fuel, cafe, view}; "stand" are the places where a bike can stop within 150 m.
  const KIND = { fuel: '["amenity"="fuel"]', cafe: '["amenity"~"^(cafe|bar|restaurant)$"]["name"]', view: '["tourism"="viewpoint"]' };
  const ask = async (q, r) => { const body = "[out:json][timeout:12];(" + q.map(k => `nwr${k}(around:${r},${pos.lat.toFixed(4)},${pos.lon.toFixed(4)});`).join("") + ");out center 60;"; const d = await (await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: body }) })).json(); return d.elements.map(e => ({ t: e.tags, lat: e.lat ?? e.center.lat, lon: e.lon ?? e.center.lon })).map(p => ({ ...p, km: far(pos, p) })).sort((a, b) => a.km - b.km); };
  const tray = h => { const s = $("sheet"); s.hidden = false; s.innerHTML = h + `<button class="chip" id="shut">${tr("Chiudi")}</button>`; $("shut").onclick = () => s.hidden = true; s.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); return s; };
  const send = async (kind, data, done) => { try { await rpc("pillion_send", { p_token: token, p_device: me, p_kind: kind, p_data: data }); $("sheet").hidden = true; toast(done); navigator.vibrate?.(12); } catch (e) { toast(e.status ? said(e.message) : tr("Connessione assente. Riprova.")); } };
  function stop() {
    if (!pos) return toast(tr("Prima mostrami dove siamo: cerco un posto vicino.")); const s = tray(`<h2>${tr("Che sosta?")}</h2><div class="pick"><button class="btn plain" data-k="fuel">${tr("Benzina")}</button><button class="btn plain" data-k="cafe">${tr("Caffè")}</button><button class="btn plain" data-k="view">${tr("Una foto")}</button></div><ul id="found"></ul>`);
    s.querySelector(".pick").onclick = async e => { const k = e.target.dataset.k; if (!k) return; $("found").innerHTML = `<li class="muted">${tr("Cerco qui intorno.")}</li>`; try { const dir = heading(), all = await ask([KIND[k]], 15000), front = all.filter(p => p.km > .3 && (dir == null || off(bear(pos, p), dir) < 80)); places = (front.length > 2 ? front : all).slice(0, 3).map(p => ({ name: (p.t.name || p.t.brand || { fuel: tr("Distributore"), cafe: tr("Bar"), view: tr("Punto panoramico") }[k]).slice(0, 80), kind: k, lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), km: p.km }));
      $("found").innerHTML = places.map((p, i) => `<li><button class="row" data-i="${i}"><span>${esc(p.name)}</span><span class="k">${km(p.km, 1)}</span></button></li>`).join("") || `<li class="muted">${tr("Niente entro 15 km.")}</li>`; } catch { $("found").innerHTML = `<li class="muted">${tr("La mappa aperta non risponde. Riprova.")}</li>`; } };
    s.querySelector("#found").onclick = e => { const p = places?.[e.target.closest("button")?.dataset.i]; if (p) send("stop", { name: p.name, kind: p.kind, lat: p.lat, lon: p.lon }, tr("Glielo dico io, nel casco.")); };
  }
  async function mark() {
    if (!pos) return toast(tr("Prima mostrami dove siamo: cerco un posto vicino.")); const s = tray(`<h2>${tr("Lascia un segno")}</h2><p class="muted" id="spot">${tr("Guardo se qui ci si può fermare.")}</p><ul id="found"></ul>`);
    try { words ??= await (await fetch(A + "frasi.json")).json(); const p = (await ask(['["mountain_pass"="yes"]["name"]', KIND.view, KIND.fuel, KIND.cafe, '["amenity"="parking"]'], 150))[0]; if (!p) { $("spot").textContent = tr("Qui non ci si può fermare: niente segni."); return; }
      const place = { name: (p.t.name || (p.t.amenity == "parking" ? tr("Parcheggio") : p.t.amenity == "fuel" ? tr("Distributore") : tr("Punto panoramico"))).slice(0, 80), kind: p.t.mountain_pass ? "pass" : p.t.tourism ? "view" : p.t.amenity == "parking" ? "parking" : p.t.amenity == "fuel" ? "fuel" : "cafe", lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5) }; $("spot").textContent = tr("A {0}. Chi si ferma qui la legge nella sua lingua.", place.name);
      $("found").innerHTML = Object.entries(words).filter(([, w]) => w.use.includes("r")).map(([i, w]) => `<li><button class="row" data-i="${i}"><span>${esc(w[lang])}</span></button></li>`).join(""); $("found").onclick = e => { const i = e.target.closest("button")?.dataset.i; if (i) send("sign", { ...place, phrases: [+i] }, tr("Lasciato. Lo trova chi si ferma qui.")); }; } catch { $("spot").textContent = tr("La mappa aperta non risponde. Riprova."); }
  }
});
