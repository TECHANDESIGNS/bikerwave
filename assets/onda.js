// «L’Onda»: the poster made of the lines the server gives, and the next days. Under twelve lines the server says nothing, and so do we.
ready.then(async () => {
  const c = $("sheet"), day = d => new Date(d + "T12:00"), iso = d => d.toLocaleDateString("sv-SE"), plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); }, name = d => ({ monthly: tr("L’Onda"), alps: tr("L’Onda delle Alpi"), world: tr("L’Onda del mondo") }[d.kind] || said(d.title));
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim(), W = 1000, H = 1414, M = 64, F = { y: 372, h: 822 };
  const hand = new Image(); hand.src = A + "hand.svg";
  hit("web_onda");
  const today = iso(new Date()), first = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(1 + (7 - d.getDay()) % 7); return iso(d); }, soon = [first(0), first(1)].find(d => d >= today);
  let days = [], shown = { kind: "monthly", starts: soon, ends: soon }, data = null;   // the next first Sunday, until the calendar arrives

  function paint(g, k) {   // k: pixels for each unit
    const text = css("--paint"), muted = css("--halo"), accent = css("--hot"), put = (s, x, y, font, color, align = "left") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = css("--road"); g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = "round";
    let size = 236; const title = name(shown); do { g.font = `${size}px Largo`; size -= 6; } while (g.measureText(title).width > W - 2 * M && size > 60);
    put(title, M - size * .03, 252, `${size + 6}px Largo`, text);
    const when = shown.starts == shown.ends ? date(day(shown.starts), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : day(shown.starts).getDate() + "–" + date(day(shown.ends), { day: "numeric", month: "long", year: "numeric" });
    put(when, M, 318, "500 29px Segnale", muted);
    if (data?.length) {
      const n = data.length, cols = Math.ceil(Math.sqrt(n * (W - 2 * M) / F.h)), side = (W - 2 * M) / cols, rows = Math.ceil(n / cols), low = Math.min(side, F.h / rows);
      g.strokeStyle = text; g.globalAlpha = .95; g.lineWidth = Math.max(2, side * .050); paint.cell = { cols, side, low };
      data.forEach(([, s], i) => { const x = M + i % cols * side + side * .13, y = F.y + (i / cols | 0) * low + low * .13, u = side * .74 / 1000, v = Math.min(u, low * .74 / 1000); g.beginPath(); if (s) for (let j = 0; j < 128; j += 2) g[j ? "lineTo" : "moveTo"](x + s[j] * v + side * .37 - 500 * v, y + s[j + 1] * v); else { const a = side * .37, b = low * .37, z = side * .09; g.moveTo(x, y + b); g.lineTo(x + a - z, y + b); g.lineTo(x + a - z, y + b - z); g.lineTo(x + a, y + b - z * 2); g.lineTo(x + a + z, y + b - z); g.lineTo(x + a + z, y + b); g.lineTo(x + 2 * a, y + b); } g.stroke(); });   // who stayed at home: a flat line and a small house
      g.globalAlpha = 1;
    } else {   // twelve centre lines, waiting
      for (let r = 0; r < 12; r++) { const y0 = F.y + 74 + r * 62; g.setLineDash([44, 34]); g.lineWidth = r == 5 ? 14 : 8; g.strokeStyle = r == 5 ? accent : muted; g.globalAlpha = r == 5 ? 1 : .28 + .06 * r; g.beginPath(); for (let x = M; x <= W - M; x += 6) { const u = (x - M) / (W - 2 * M), y = y0 + Math.sin(u * 6.2832 * 1.35 + r * .42) * 34 * Math.sin(u * Math.PI); x == M ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
    }
    g.strokeStyle = muted; g.globalAlpha = .5; g.lineWidth = 6; g.beginPath(); g.moveTo(M, 1236); g.lineTo(W - M, 1236); g.stroke(); g.globalAlpha = 1;
    if (shown.count) { let x = M; for (const [n, w] of [[num(shown.count), tr("linee")], [num(shown.countries), shown.countries == 1 ? tr("Paese") : tr("Paesi")], [miles ? num(shown.km / 1.609344) : num(shown.km), miles ? "mi" : "km"]]) { put(n, x, 1326, "104px Stretto", text); x += g.measureText(n).width + 12; put(w, x, 1326, "500 27px Segnale", muted); x += g.measureText(w).width + 38; } }
    else { g.font = "42px Largo"; const s = tr("Si vede quando siamo di più."); let z = 42; while (g.measureText(s).width > W - 2 * M - 80 && z > 24) g.font = `${--z}px Largo`; put(s, M, 1312, `${z}px Largo`, text); }
    if (hand.complete && hand.naturalWidth) g.drawImage(hand, W - M - 56, 1262, 56, 56); put("Rider Wave", W - M, 1358, "22px Largo", muted, "right");
  }
  await Promise.all([document.fonts.load("60px Largo", name(shown)), document.fonts.load("60px Stretto", "0"), new Promise(r => hand.complete ? r() : hand.onload = hand.onerror = r)]).catch(() => {});
  const draw = () => { const w = Math.min(2000, Math.round(c.clientWidth * (devicePixelRatio || 1))); c.width = w; c.height = Math.round(w * H / W); paint(c.getContext("2d"), w / W); };
  new ResizeObserver(draw).observe(c); draw();
  try { days = await rpc("onda_days", { p_from: plus(-75), p_to: plus(560) }); } catch { $("days").innerHTML = `<li class="muted">${tr("Il calendario non arriva. Controlla la connessione e ricarica.")}</li>`; }
  const next = days.filter(d => d.ends >= today), past = days.filter(d => d.starts <= today).reverse(), ask = Q.get("o");
  // The poster: the one asked for, else the last with enough lines, else an invitation to the next.
  shown = next[0] || shown;
  for (const d of ask ? days.filter(d => d.id == ask).concat({ id: ask }) : past.slice(0, 3)) { try { const x = await rpc("onda", { p_id: d.id }); if (x?.count) { shown = x; data = x.lines; break; } } catch {} }
  draw();
  c.setAttribute("aria-label", shown.count ? tr("Il manifesto dell’Onda: {0} linee, {1} Paesi, {2}.", num(shown.count), num(shown.countries), km(shown.km)) : tr("Il manifesto della prossima Onda, ancora vuoto."));
  $("tell").textContent = data?.length ? tr("Tocca una linea: vedi da che Paese viene.") : tr("Il manifesto comincia da dodici linee. Prima non mostriamo né numeri né strade.");
  if (data?.length) {
    c.addEventListener("click", e => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, { cols, side, low } = paint.cell, i = Math.floor((y - F.y) / low) * cols + Math.floor((x - M) / side), l = x > M && x < W - M && y > F.y && data[i]; if (l) $("tell").innerHTML = l[0] ? oval(l[0]) + " " + esc(country(l[0])) + (l[1] ? "" : ", " + tr("a casa")) : tr("Senza bandiera"); });
    $("acts").hidden = false; $("save").onclick = () => { const o = document.createElement("canvas"); o.width = 2480; o.height = Math.round(2480 * H / W); paint(o.getContext("2d"), 2.48); o.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "onda-" + shown.id + ".png"; a.click(); }, "image/png"); };
  }

  // The next days
  const few = [...next.filter(d => d.kind == "monthly").slice(0, 4), ...next.filter(d => d.kind != "monthly")].sort((a, b) => a.starts.localeCompare(b.starts));
  if (few.length) $("days").innerHTML = few.map(d => { const a = day(d.starts), b = day(d.ends); return `<li class="${d.kind == "monthly" ? "" : "big"}"><b class="n${d.ends == d.starts ? "" : " two"}">${a.getDate()}${d.ends != d.starts ? "–" + b.getDate() : ""}</b><span>${d.kind == "monthly" ? "" : `<strong>${esc(name(d))}</strong>`}<span${d.kind == "monthly" ? "" : ' class="k"'}>${date(a, { month: "long", year: "numeric" })}${d.from_hour ? ", " + tr("dalle {0} alle {1}, ognuno alla sua ora", d.from_hour, d.to_hour) : ""}</span></span></li>`; }).join("");
  if (next.length) { $("ics").hidden = false; $("ics").onclick = () => { const z = d => d.replace(/-/g, ""), after = d => { const x = day(d); x.setDate(x.getDate() + 1); return iso(x); }, now = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rider Wave//Onda", ...next.flatMap(d => ["BEGIN:VEVENT", "UID:onda-" + d.id + "@riderwave", "DTSTAMP:" + now, "DTSTART;VALUE=DATE:" + z(d.starts), "DTEND;VALUE=DATE:" + z(after(d.ends)), "SUMMARY:" + name(d), "URL:https://riderwave.vercel.app/onda.html", "END:VEVENT"]), "END:VCALENDAR"].join("\r\n") + "\r\n", a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = "onda.ics"; a.click(); }; }
});
