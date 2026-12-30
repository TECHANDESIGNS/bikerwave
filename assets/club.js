// The public page of a club: what its founder turned on, never the names of the members.
ready.then(async () => {
  frame(); const c = (Q.get("c") || "").toUpperCase(), M = $("m"); let x; const sorry = (t, p) => { M.innerHTML = `<h1>${t}</h1><p class="lead">${p}</p>`; };
  try { x = await rpc("club_page", { p_code: c }); } catch { return sorry(tr("Non riesco a caricare la pagina."), tr("Controlla la connessione e ricarica.")); }
  if (!x) return sorry(tr("Questo club non ha una pagina."), tr("Chi l’ha fondato può averla spenta. Se hai un codice d’invito, usalo nell’app."));
  document.title = x.name + ", Rider Wave"; const when = d => new Date(d).toLocaleString(loc, { weekday: "long", day: "numeric", month: "long", ...HM });
  M.innerHTML = `<p class="k">${tr("Motoclub")}${x.city ? ", " + esc(x.city) : ""}</p><h1>${esc(x.name)}</h1>${x.note ? `<p class="lead">${esc(x.note)}</p>` : ""}<dl class="four"><div><dd class="n">${+x.members}</dd><dt class="k">${x.members == 1 ? tr("iscritto") : tr("iscritti")}</dt></div></dl><p class="pick"><a class="btn on" href="./?c=${encodeURIComponent(c)}">${tr("Entra nel club")}</a></p>
    <section class="bit"><h2><span>${tr("Prossime uscite, aperte a tutti")}</span></h2>${x.outings.length ? `<ul>${x.outings.map(o => `<li><a class="row" href="./?u=${encodeURIComponent(o.code)}"><span>${esc(o.title)}<br><span class="k">${esc(when(o.starts_at))}, ${esc(o.meet_name)}</span></span></a></li>`).join("")}</ul>` : `<p class="muted">${tr("Per ora niente in programma.")}</p>`}</section>`;
});
