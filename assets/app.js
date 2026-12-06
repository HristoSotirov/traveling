(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  // Activity kinds: the `k` value of a stop -> chip label. Each kind has its own colour.
  // New kinds can be added whenever a stop fits none of these (for example a theatre, a beach, a stadium).
  // To add one: add it here, add `--<kind>` and `--<kind>-bg` colours to the :root block in
  // assets/style.css plus a `.k-<kind>` rule, list it in README.md, and bump the ?v= / CACHE versions.
  var KIND = {
    walk: "Walk", eat: "Eat", view: "View", market: "Market",
    landmark: "Landmark", museum: "Museum", palace: "Palace", church: "Church",
    park: "Park", spa: "Spa", bar: "Bar", zoo: "Zoo",
    home: "Stay", transit: "Transit", party: "Party", shop: "Shop",
    play: "Play", mine: "Mine"
  };
  function kcol(k) { return KIND[k] ? "var(--" + k + ")" : "var(--stone)"; }   // unknown kinds fall back to grey
  var app = document.getElementById("app");

  // ---------- helpers ----------
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function sv(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  // Google links (photos and maps) all open in one named tab, so tapping many of them does not pile up new tabs
  // (Safari on iPhone opens a new tab for every target="_blank"). A named tab needs window.opener to be found
  // again, so these links have no rel="noopener"; that is only for Google. Other links open a new tab.
  function tabFor(href) {
    return /^https:\/\/(www\.google\.com\/(search\?|maps)|maps\.google\.com\/)/.test(href) ? "google" : null;
  }
  function link(href, label, cls) {
    var a = el("a", cls || "map", label), t = tabFor(href); a.href = href;
    if (t) a.target = t; else { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }
  function fallback(text) {   // copy without the Clipboard API (older browsers, plain http)
    var t = el("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); return ok;
  }
  function iconSvg(d) {
    var svg = sv("svg", { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
    var path = sv("path", { d: d }); svg.appendChild(path); return svg;
  }

  // ---------- install as an app ----------
  // The install button shows only where it can install in one tap:
  // - Chrome, Edge, Samsung Internet, Opera (Android, Windows, macOS, Linux, ChromeOS) fire beforeinstallprompt,
  //   and the button opens the browser's own install dialog;
  // - on iPhone and iPad it opens the share sheet, which has "Add to Home Screen".
  // Elsewhere (Firefox, Safari on Mac) there is no way to install from the page, so the button stays hidden.
  var installEvt = null;
  function isApp() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; }
  function isIOS() { var ua = navigator.userAgent; return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); }
  function canInstall() { return !isApp() && (installEvt || (isIOS() && navigator.share)); }
  function refreshInstall() {
    var box = document.querySelector(".hbtns"); if (!box) return;
    var b = box.querySelector(".install");
    if (canInstall() && !b) box.insertBefore(installButton(), box.firstChild);
    if (!canInstall() && b) b.remove();
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; refreshInstall(); });
  window.addEventListener("appinstalled", function () { installEvt = null; refreshInstall(); });
  function installButton() {
    var b = el("button", "icon-btn install"); b.type = "button"; b.title = "Install the app"; b.setAttribute("aria-label", "Install the app");
    b.appendChild(iconSvg("M12 4v11M7 10l5 5 5-5M5 20h14"));
    b.addEventListener("click", function () {
      if (installEvt) {
        var e = installEvt; installEvt = null;
        e.prompt(); e.userChoice.then(refreshInstall, refreshInstall);
      } else if (isIOS() && navigator.share) {
        navigator.share({ title: "Traveling", url: location.origin + location.pathname }).catch(function () {});
      }
    });
    return b;
  }

  // Icon button (top right of the home page) that copies the site link, without a city, ready to send.
  var ICON_LINK = "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7";
  var ICON_OK = "M5 12.5l4.5 4.5L19 7.5";
  // Chats such as Instagram remember a link's preview by its address. Add 1 to SHARE_V whenever a preview (picture, title or text) changes,
  // so the copied link is a new address and shows the new preview instead of the remembered one.
  var SHARE_V = 6;
  function shareUrl(path) { return location.origin + location.pathname.replace(/[^\/]*$/, "") + path + "?v=" + SHARE_V; }   // the share page of a city or day (a link with a preview)
  function copyButton(shareUrl) {
    var b = el("button", "icon-btn"); b.type = "button"; b.title = "Copy link"; b.setAttribute("aria-label", "Copy link");
    var svg = iconSvg(ICON_LINK), path = svg.firstChild; b.appendChild(svg);
    b.addEventListener("click", function () {
      var url = shareUrl || location.origin + location.pathname + "?v=" + SHARE_V + "#/cities";   // a city or day gets its own share page, so chats show a preview; the home link always opens the list of cities, not the last city
      function done(ok) {
        if (!ok) { window.prompt("Copy this link:", url); return; }
        path.setAttribute("d", ICON_OK); b.setAttribute("aria-label", "Link copied"); b.classList.add("ok");
        setTimeout(function () { path.setAttribute("d", ICON_LINK); b.setAttribute("aria-label", "Copy link"); b.classList.remove("ok"); }, 2000);
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(fallback(url)); });
      else done(fallback(url));
    });
    return b;
  }
  function hh(t) { var p = t.split(":"); return +p[0] + (+p[1]) / 60; }
  function mapUrl(q, id) { var u = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q); if (id) u += "&query_place_id=" + id; return u; }
  function center(p) { if (p.opts) { var la = 0, lo = 0; p.opts.forEach(function (o) { la += o.ll[0]; lo += o.ll[1]; }); return [la / p.opts.length, lo / p.opts.length]; } return p.ll; }

  // Data is fetched only when needed: the city list is small, each city is its own file.
  // The last seen copy lives in localStorage and renders instantly, then is refreshed in the background.
  function load(path, cacheKey, cb, fail) {
    var cached = store(cacheKey), shown = false;
    if (cached) { try { cb(JSON.parse(cached), true); shown = true; } catch (e) { store(cacheKey, null); } }
    // A 404 means the file was removed (for example a deleted city): drop the stored copy and fail even if it was shown.
    var gone = false;
    fetch(path, { cache: "no-cache" }).then(function (r) { if (!r.ok) { gone = r.status === 404; throw new Error(r.status); } return r.text(); })
      .then(function (txt) { if (txt !== cached) { store(cacheKey, txt); cb(JSON.parse(txt), false); } })
      .catch(function () { if (gone) store(cacheKey, null); if (!shown || gone) fail(); });
  }

  // ---------- home page ----------
  function home(note) {
    app.replaceChildren();
    var h = el("header"), row = el("div", "hrow");
    var btns = el("div", "hbtns"); if (canInstall()) btns.appendChild(installButton()); btns.appendChild(copyButton());
    row.appendChild(el("h1", null, "Where to next")); row.appendChild(btns); h.appendChild(row);
    h.appendChild(el("p", "lead", note || "Pick a city. Next time the app opens straight into it."));
    app.appendChild(h);
    var box = el("div"); box.appendChild(el("p", "note", "Loading…")); app.appendChild(box);
    load("data/cities.json", "cities", function (list) {
      var ul = el("ul", "cities");
      list.forEach(function (c) {
        var li = el("li"), a = el("a", "city" + (c.ready ? "" : " soon"));
        a.href = "#/" + c.id;
        var hd = el("div", "head");
        if (c.flag && /^[a-z]{2}$/.test(c.flag)) { var f = el("img", "flag"); f.src = "assets/flags/" + c.flag + ".svg"; f.alt = ""; hd.appendChild(f); }
        var nm = el("div"); nm.appendChild(el("strong", null, c.name)); nm.appendChild(el("span", null, c.country)); hd.appendChild(nm);
        a.appendChild(hd);
        var tg = el("div", "tags");
        (c.ready ? c.tags || [] : ["Coming soon"]).forEach(function (t) { tg.appendChild(el("span", "tag", t)); });
        a.appendChild(tg);
        li.appendChild(a); ul.appendChild(li);
      });
      box.replaceChildren(ul);
    }, function () { box.replaceChildren(el("p", "empty", "Could not load the cities. Check your connection and try again.")); });
  }

  // ---------- map for one day ----------
  // The leg after a stop is ridden when the stop is a `transit` stop or its `go` is not on foot.
  function ridden(p) { return p.k === "transit" || !!(p.go && p.go.m !== "walk"); }
  function drawMap(C, D) {
    var pts = D.stops.map(center), all = pts.slice();
    D.stops.forEach(function (p) { (p.opts || []).forEach(function (o) { all.push(o.ll); }); });
    var la = all.map(function (a) { return a[0]; }), lo = all.map(function (a) { return a[1]; });
    var laMin = Math.min.apply(0, la), laMax = Math.max.apply(0, la), loMin = Math.min.apply(0, lo), loMax = Math.max.apply(0, lo);
    var mx = 111320 * Math.cos(C.lat * Math.PI / 180), my = 110574, W = 360, H = 250, M = 30;
    var dx = Math.max((loMax - loMin) * mx, 300), dy = Math.max((laMax - laMin) * my, 300);
    var sc = Math.min((W - 2 * M) / dx, (H - 2 * M) / dy);
    var ox = (W - (loMax - loMin) * mx * sc) / 2, oy = (H - (laMax - laMin) * my * sc) / 2;
    function X(l) { return ox + (l - loMin) * mx * sc; }
    function Y(l) { return oy + (laMax - l) * my * sc; }
    var svg = sv("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Schematic map of the day's route with numbered stops" });
    svg.appendChild(sv("rect", { width: W, height: H, fill: "var(--stone-bg)" }));
    if (C.river && C.river.length > 1) svg.appendChild(sv("polyline", { points: C.river.map(function (r) { return X(r[0]).toFixed(1) + "," + Y(r[1]).toFixed(1); }).join(" "), fill: "none", stroke: "var(--water)", "stroke-width": 16, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    // Walked legs are a dashed line; ridden legs (tram, taxi, plane) a faint dotted one.
    for (var j = 1; j < pts.length; j++) {
      var rd = ridden(D.stops[j - 1]);
      svg.appendChild(sv("line", { x1: X(pts[j - 1][1]).toFixed(1), y1: Y(pts[j - 1][0]).toFixed(1), x2: X(pts[j][1]).toFixed(1), y2: Y(pts[j][0]).toFixed(1), stroke: "var(--ink)", "stroke-opacity": rd ? ".3" : ".45", "stroke-width": 2, "stroke-dasharray": rd ? "1 6" : "5 4", "stroke-linecap": "round" }));
    }
    D.stops.forEach(function (p) { (p.opts || []).forEach(function (o) { svg.appendChild(sv("circle", { cx: X(o.ll[1]).toFixed(1), cy: Y(o.ll[0]).toFixed(1), r: 3.5, fill: "var(--lantern)", stroke: "var(--card)", "stroke-width": 1.5 })); }); });
    pts.forEach(function (p, i) {
      var g = sv("g", {});
      g.appendChild(sv("circle", { cx: X(p[1]).toFixed(1), cy: Y(p[0]).toFixed(1), r: 11, fill: kcol(D.stops[i].k), stroke: "var(--card)", "stroke-width": 2 }));
      var t = sv("text", { x: X(p[1]).toFixed(1), y: (Y(p[0]) + 4).toFixed(1), "text-anchor": "middle", "font-size": 12, "font-weight": 500, "font-family": "JetBrains Mono, monospace", fill: "var(--card)" });
      t.textContent = String(i + 1); g.appendChild(t); svg.appendChild(g);
    });
    // Distances of the day, shown bottom left instead of a scale bar: on foot (with steps) and by tram, bus or taxi.
    // The straight lines between stops are shorter than real streets, so both are multiplied by 1.3 (a typical
    // street factor); a step is 0.75 m. A ridden leg (see ridden()) counts as transport; flights are left out.
    var meters = 0, rode = 0;
    for (var k = 1; k < pts.length; k++) {
      var prev = D.stops[k - 1], ddx = (pts[k][1] - pts[k - 1][1]) * mx, ddy = (pts[k][0] - pts[k - 1][0]) * my, m = Math.sqrt(ddx * ddx + ddy * ddy);
      if (!ridden(prev)) meters += m; else if (!(prev.go && prev.go.m === "plane")) rode += m;
    }
    meters *= 1.3; rode *= 1.3;
    var steps = String(Math.round(meters / 0.75 / 100) * 100).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    var lines = ["Walk ≈ " + (meters / 1000).toFixed(1) + " km · ≈ " + steps + " steps"];
    if (rode >= 100) lines.push("Ride ≈ " + (rode / 1000).toFixed(1) + " km by tram or taxi");
    var lw = Math.max.apply(0, lines.map(function (l) { return l.length; }));
    svg.appendChild(sv("rect", { x: 6, y: H - 15 - 16 * lines.length, width: Math.round(lw * 6.9 + 12), height: 6 + 16 * lines.length, rx: 6, fill: "var(--card)", "fill-opacity": ".85" }));
    lines.forEach(function (l, i) {
      var bt = sv("text", { x: 12, y: H - 16 - 16 * (lines.length - 1 - i), "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: i ? "var(--muted)" : "var(--ink)" }); bt.textContent = l; svg.appendChild(bt);
    });
    var nt = sv("text", { x: W - 14, y: 20, "text-anchor": "end", "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: "var(--muted)" }); nt.textContent = "N ↑"; svg.appendChild(nt);
    return svg;
  }
  var ICON_HOME = "M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10";
  function stayUrl(S) { return "https://www.google.com/maps/dir/?api=1&destination=" + (S.q ? encodeURIComponent(S.q) : S.ll[0] + "," + S.ll[1]); }
  function dirUrl(D) {
    var c = D.stops.map(function (p) { var x = center(p); return x[0].toFixed(5) + "," + x[1].toFixed(5); });
    var u = "https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=" + c[0] + "&destination=" + c[c.length - 1];
    if (c.length > 2) u += "&waypoints=" + c.slice(1, -1).join("%7C");
    return u;
  }

  // ---------- currency converter ----------
  // One thin row under the facts when the city's currency is not the euro. It converts to euro by default; the swap
  // button flips it. The rate is the ECB reference rate from api.frankfurter.dev, kept in localStorage for 6 hours.
  // `currency.rate` in the city file (local units per 1 euro) is only the fallback when no rate has loaded yet.
  var SWAP = "M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4";
  function fmt(n, dec) { return new Intl.NumberFormat("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n); }
  function fxRow(C) {
    var cur = C.currency; if (!cur || !cur.code || cur.code === "EUR" || !(cur.rate > 0)) return null;
    var key = "fx:" + cur.code, rate = cur.rate, live = false, toEur = true, amt = cur.sample || 100, EURO_AMT = 10;
    try { var c = JSON.parse(store(key)); if (c && c.r > 0) { rate = c.r; live = true; } } catch (e) {}
    var row = el("div", "fx");
    var inp = el("input"); inp.type = "text"; inp.inputMode = "decimal"; inp.value = String(amt);
    var unit = el("span", "unit"), sw = el("button", "icon-btn"), out = el("output"), note = el("small");
    sw.type = "button"; sw.title = "Swap direction"; sw.setAttribute("aria-label", "Swap direction"); sw.appendChild(iconSvg(SWAP));
    out.setAttribute("aria-live", "polite");
    [inp, unit, sw, out, note].forEach(function (n) { row.appendChild(n); });
    function draw() {
      var v = parseFloat(String(inp.value).replace(",", ".")), ok = isFinite(v);
      inp.setAttribute("aria-label", "Amount in " + (toEur ? cur.code : "euro"));
      unit.textContent = toEur ? cur.code : "€";
      if (!ok) out.textContent = "–";
      else if (toEur) { var e = v / rate; out.textContent = "€ " + fmt(e, e < 100 ? 2 : 0); }
      else out.textContent = fmt(v * rate, rate < 10 ? 2 : 0) + " " + cur.code;
      note.textContent = "1 € = " + fmt(rate, rate < 10 ? 2 : rate < 100 ? 1 : 0) + " " + cur.code;
      note.title = live ? "ECB reference rate" : "Approximate rate; the live rate could not be loaded";
      if (!live) note.textContent = "≈ " + note.textContent;
    }
    inp.addEventListener("input", draw);
    inp.addEventListener("focus", function () { inp.select(); });
    sw.addEventListener("click", function () { toEur = !toEur; inp.value = String(toEur ? (cur.sample || 100) : EURO_AMT); draw(); });
    draw();
    var stale = true; try { var c2 = JSON.parse(store(key)); stale = !(c2 && Date.now() - c2.t < 6 * 3600 * 1000); } catch (e) {}
    if (stale && window.fetch) {
      fetch("https://api.frankfurter.dev/v1/latest?base=EUR&symbols=" + encodeURIComponent(cur.code))
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) { var r = j && j.rates && j.rates[cur.code]; if (r > 0) { rate = r; live = true; store(key, JSON.stringify({ r: r, t: Date.now() })); draw(); } })
        .catch(function () {});
    }
    return row;
  }

  // ---------- city page ----------
  // Two views of a city: the overview (#/<city>) lists the days, and each day has its own page (#/<city>/<day>).
  var shown = null;   // the view on screen, so a background refresh of the same view keeps the scroll position
  function city(C, dayId) {
    var D = null; (C.days || []).forEach(function (x) { if (x.id === dayId) D = x; });
    var view = C.id + "/" + (D ? D.id : ""), y = view === shown ? window.scrollY : 0;
    shown = view;
    app.replaceChildren();
    document.title = D ? D.n + " · " + (C.title || C.name) : C.title || C.name;
    var stayLabel = (C.stay && C.stay.label) || KIND.home;   // e.g. "Airbnb" or "Hotel" instead of "Stay"
    var top = el("div", "top"), bk = el("a", "back", D ? "← " + C.name : "← Cities"); bk.href = D ? "#/" + C.id : "#/cities"; top.appendChild(bk);
    top.appendChild(copyButton(shareUrl(C.id + "/" + (D ? D.id + "/" : ""))));
    app.appendChild(top);
    if (D) day(C, D, stayLabel); else overview(C, stayLabel);
    if (C.note) app.appendChild(el("p", "note", C.note));
    window.scrollTo(0, y);
  }

  function overview(C, stayLabel) {
    var h = el("header"); h.appendChild(el("h1", null, C.title || C.name));
    if (C.lead) h.appendChild(el("p", "lead", C.lead));
    if (C.stay) {
      // Where the group sleeps: the listing and directions to it. Every day's route starts there.
      var st = el("p", "stay"); st.appendChild(el("b", null, stayLabel));
      st.appendChild(el("span", null, C.stay.name));
      var sl = el("span", "links");
      if (C.stay.url) sl.appendChild(link(C.stay.url, (C.stay.urlLabel || "Listing") + " →"));
      sl.appendChild(link(stayUrl(C.stay), "Directions →"));
      st.appendChild(sl); h.appendChild(st);
    }
    app.appendChild(h);
    if (!C.days || !C.days.length) { app.appendChild(el("p", "empty", "There is no itinerary here yet. Coming soon.")); return; }
    if (C.facts && C.facts.length) {
      // Collapsed by default, so the page opens straight on the days.
      var f = el("details", "facts"); f.appendChild(el("summary", null, "Good to know"));
      var rows = el("div", "rows");
      C.facts.forEach(function (x) { var r = el("div"); r.appendChild(el("b", null, x[0])); r.appendChild(el("span", null, x[1])); rows.appendChild(r); });
      f.appendChild(rows); app.appendChild(f);
    }
    var fx = fxRow(C); if (fx) app.appendChild(fx);
    var tm = tripMap(C); if (tm) app.appendChild(tm);
    // One card per day; each opens the day's own page.
    var ul = el("ul", "daylist");
    C.days.forEach(function (D) {
      var li = el("li"), a = el("a", "daycard"); a.href = "#/" + C.id + "/" + D.id;
      var hd = el("div", "dhead"); hd.appendChild(el("span", "eyebrow", D.n)); hd.appendChild(el("span", "count", D.stops.length + " stops")); a.appendChild(hd);
      a.appendChild(el("strong", null, D.title));
      if (D.theme) a.appendChild(el("span", "theme", D.theme));
      var dots = el("span", "dots"); dots.setAttribute("aria-hidden", "true");
      D.stops.forEach(function (p) { var d = el("i"); d.style.background = kcol(p.k); dots.appendChild(d); });
      a.appendChild(dots);
      li.appendChild(a); ul.appendChild(li);
    });
    app.appendChild(ul);
  }


  // ---------- map of the whole trip ----------
  // One schematic map per city: every place of every day as a dot, no routes. The area is always the whole trip
  // (only places more than 30 km from the middle, such as another city, are left off).
  // Colour by day (--day1 to --day8) or by category (the kind colours); a day button dims the other days, and the
  // burger menu in the corner picks the colouring and which categories show. A tapped dot is named bottom left on the map.
  function tripMap(C) {
    var pts = [];
    (C.days || []).forEach(function (D, i) {
      D.stops.forEach(function (p) {
        if (p.k === "home" || p.k === "transit") return;   // the hotel is drawn once; flights and transfers are not places
        if (p.opts) p.opts.forEach(function (o) { if (o.ll) pts.push({ day: i, big: false, k: p.k, name: o.n, t: p.t, ll: o.ll }); });
        else if (p.ll) pts.push({ day: i, big: true, k: p.k, name: p.name, t: p.t, ll: p.ll });
        if (p.b && p.b.ll) pts.push({ day: i, big: false, k: "planb", name: p.b.name, t: p.t, ll: p.b.ll });   // the rain plan, drawn hollow
      });
    });
    if (!pts.length) return null;
    var places = [], byKey = {};   // one dot per spot, however many stops or days use it
    pts.forEach(function (p) {
      var key = p.ll[0].toFixed(4) + "," + p.ll[1].toFixed(4), g = byKey[key];
      if (!g) { g = byKey[key] = { ll: p.ll, big: false, items: [] }; places.push(g); }
      g.items.push(p); if (p.big) g.big = true;
    });
    function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
    var cla = med(pts.map(function (p) { return p.ll[0]; })), clo = med(pts.map(function (p) { return p.ll[1]; }));
    var mx = 111320 * Math.cos(C.lat * Math.PI / 180), my = 110574;
    function dist(ll) { return Math.sqrt(Math.pow((ll[1] - clo) * mx, 2) + Math.pow((ll[0] - cla) * my, 2)); }
    var hotel = C.stay && C.stay.ll && dist(C.stay.ll) <= 30000 ? C.stay.ll : null;
    var near = places.filter(function (p) { return dist(p.ll) <= 30000; });
    if (!near.length) near = places;
    var all = near.map(function (p) { return p.ll; }); if (hotel) all.push(hotel);
    // Web Mercator: a place is (0..1, 0..1) on the world; the view is a centre (x, y) and a zoom z (256 px tiles).
    var TS = 256, vw = 360, vh = 340, view = { x: 0.5, y: 0.5, z: 3 }, fitted = false;
    function wx(lon) { return (lon + 180) / 360; }
    function wy(lat) { var s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); }
    function scale() { return TS * Math.pow(2, view.z); }
    function P(ll) { var s = scale(); return [(wx(ll[1]) - view.x) * s + vw / 2, (wy(ll[0]) - view.y) * s + vh / 2]; }
    function fit() {   // the shown places (the chosen day, the chosen categories) and the hotel, with room for the buttons
      var q = near.filter(shown).map(function (p) { return p.ll; }); if (hotel) q.push(hotel); if (!q.length) q = all;
      var xs = q.map(function (a) { return wx(a[1]); }), ys = q.map(function (a) { return wy(a[0]); });
      var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
      var pad = 36, dx = Math.max(x1 - x0, 1e-4), dy = Math.max(y1 - y0, 1e-4);
      view.z = Math.min(16, Math.log(Math.min((vw - 2 * pad) / (TS * dx), (vh - 2 * pad) / (TS * dy))) / Math.LN2);
      view.x = (x0 + x1) / 2; view.y = (y0 + y1) / 2;
    }
    function zoomAt(px, py, dz) {   // zoom keeping the point under (px, py) where it is
      var s0 = scale(), ax = view.x + (px - vw / 2) / s0, ay = view.y + (py - vh / 2) / s0;
      view.z = Math.max(3, Math.min(19, view.z + dz));
      var s1 = scale(); view.x = ax - (px - vw / 2) / s1; view.y = Math.max(0, Math.min(1, ay - (py - vh / 2) / s1));
    }
    var cats = Object.keys(KIND).concat("planb").filter(function (k) { return pts.some(function (p) { return p.k === k; }); }), count = {};
    pts.forEach(function (p) { count[p.k] = (count[p.k] || 0) + 1; });
    var sel = -1, by = "day", off = {}, picked = null, menuOpen = false;

    var wrap = el("section", "tm"), box = el("div", "mapbox tripmap"), mw = el("div", "mapw");
    var tl = el("div", "tmtiles"), tiles = {}, raf = 0, ptrs = {}, tap = null;
    var svg = sv("svg", { viewBox: "0 0 " + vw + " " + vh, role: "img", "aria-label": "Map of all places of the trip" });
    var zoomBox = el("div", "tmzoom"), attr = el("div", "tmattr", "© OpenStreetMap contributors");
    var lab = el("div", "tmlab"), burger = el("button", "tmburger"), menu = el("div", "tmmenu");
    var chips = el("div", "dchips"), leg = el("div", "tmleg"), cap = el("div", "tmcap");
    lab.hidden = true; menu.hidden = true;
    burger.type = "button"; burger.setAttribute("aria-label", "Map options"); burger.setAttribute("aria-expanded", "false"); burger.appendChild(iconSvg("M4 7h16M4 12h16M4 17h16"));

    function kname(k) { return k === "planb" ? "Plan B" : (KIND[k] || k); }
    function kc(k) { return k === "planb" ? "var(--ink)" : kcol(k); }
    function dayCol(d) { return "var(--day" + (d % 8 + 1) + ")"; }
    function alive(g) { return g.items.filter(function (i) { return !off[i.k]; }); }       // not hidden by a category
    function active(g) { return alive(g).filter(function (i) { return sel < 0 || i.day === sel; }); }   // and in the chosen day
    function showCap() {
      cap.replaceChildren();
      if (sel < 0) { cap.appendChild(el("b", null, "All " + C.days.length + " days")); cap.appendChild(el("small", null, "Tap a day to highlight it, or a dot to see its name.")); return; }
      var D = C.days[sel]; cap.appendChild(el("b", null, D.n + " · " + D.title));
      var a = el("a", "map", "Open day →"); a.href = "#/" + C.id + "/" + D.id; cap.appendChild(a);
    }
    function showLabel() {
      lab.replaceChildren();
      if (!picked) { lab.hidden = true; return; }
      var its = alive(picked).sort(function (x, y) { return x.day - y.day || (x.t < y.t ? -1 : 1); }), first = its[0] || picked.items[0];
      var b = el("b"), d = el("i"); d.style.background = kc(first.k); b.appendChild(d); b.appendChild(document.createTextNode(first.name));
      lab.appendChild(b);
      its.slice(0, 4).forEach(function (i) { lab.appendChild(el("small", null, kname(i.k) + " · " + C.days[i.day].n + " · " + i.t + (i === first || i.name === first.name ? "" : " · " + i.name))); });
      if (its.length > 4) lab.appendChild(el("small", null, "+" + (its.length - 4) + " more"));
      lab.hidden = false;
    }
    function drawTiles() {   // OpenStreetMap tiles (darkened with a CSS filter), only the ones in view
      var tz = Math.max(0, Math.min(19, Math.round(view.z))), n = Math.pow(2, tz), ts = TS * Math.pow(2, view.z - tz);
      var cx = view.x * n, cy = view.y * n, hw = vw / 2 / ts, hh = vh / 2 / ts, keep = {};
      for (var x = Math.floor(cx - hw); x <= Math.floor(cx + hw); x++) {
        for (var y = Math.max(0, Math.floor(cy - hh)); y <= Math.min(n - 1, Math.floor(cy + hh)); y++) {
          var key = tz + "/" + x + "/" + y, im = tiles[key];
          if (!im) {
            im = el("img"); im.alt = ""; im.draggable = false;
            im.onerror = function () { this.style.visibility = "hidden"; };
            im.src = "https://tile.openstreetmap.org/" + tz + "/" + (((x % n) + n) % n) + "/" + y + ".png";
            tl.appendChild(im); tiles[key] = im;
          }
          keep[key] = 1;
          im.style.left = ((x - cx) * ts + vw / 2).toFixed(1) + "px"; im.style.top = ((y - cy) * ts + vh / 2).toFixed(1) + "px";
          im.style.width = im.style.height = (ts + 0.6).toFixed(1) + "px";
        }
      }
      for (var k in tiles) if (!keep[k]) { tl.removeChild(tiles[k]); delete tiles[k]; }
    }
    function render() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; drawTiles(); drawDots(); }); }
    function shown(g) { return active(g).length > 0; }
    function slice(cx, cy, r, a0, a1, fill) {   // one slice of a dot that several days or categories share
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      return sv("path", { d: "M" + cx + " " + cy + "L" + x0.toFixed(1) + " " + y0.toFixed(1) + "A" + r + " " + r + " 0 0 1 " + x1.toFixed(1) + " " + y1.toFixed(1) + "Z", fill: fill });
    }
    function drawDots() {
      svg.replaceChildren(); svg.setAttribute("viewBox", "0 0 " + vw + " " + vh);
      near.forEach(function (g) {
        var al = alive(g); if (!al.length) return;
        var q = P(g.ll); if (q[0] < -20 || q[1] < -20 || q[0] > vw + 20 || q[1] > vh + 20) return;
        var on = shown(g), its = on ? active(g) : al, cx = +q[0].toFixed(1), cy = +q[1].toFixed(1), r = g.big ? 6 : 3.8;
        var cols = [];
        its.forEach(function (i) { var c = by === "kind" ? kc(i.k) : dayCol(i.day); if (cols.indexOf(c) < 0) cols.push(c); });
        var hollow = its.every(function (i) { return i.k === "planb"; }), op = on ? 1 : 0.15;
        if (g === picked) svg.appendChild(sv("circle", { cx: cx, cy: cy, r: 13, fill: "none", stroke: "var(--ink)", "stroke-width": 2 }));
        svg.appendChild(sv("circle", { cx: cx, cy: cy, r: r + 1.5, fill: "var(--card)", "fill-opacity": op }));
        var grp = sv("g", { opacity: op });
        if (hollow) grp.appendChild(sv("circle", { cx: cx, cy: cy, r: r - 0.5, fill: "none", stroke: cols[0], "stroke-width": 2 }));
        else if (cols.length === 1) grp.appendChild(sv("circle", { cx: cx, cy: cy, r: r, fill: cols[0] }));
        else cols.forEach(function (c, j) { var a0 = -Math.PI / 2 + j * 2 * Math.PI / cols.length; grp.appendChild(slice(cx, cy, r, a0, a0 + 2 * Math.PI / cols.length, c)); });
        svg.appendChild(grp);
      });
      if (hotel) {
        var h = P(hotel);
        svg.appendChild(sv("rect", { x: (h[0] - 8).toFixed(1), y: (h[1] - 8).toFixed(1), width: 16, height: 16, rx: 4, fill: "var(--ink)", stroke: "var(--card)", "stroke-width": 2 }));
        var ht = sv("text", { x: h[0].toFixed(1), y: (h[1] + 4).toFixed(1), "text-anchor": "middle", "font-size": 11, "font-weight": 600, "font-family": "JetBrains Mono, monospace", fill: "var(--bg)" }); ht.textContent = "H"; svg.appendChild(ht);
      }
    }
    function pick(px, py) {   // the nearest shown dot within a finger's reach
      var best = null, bd = 22;
      near.forEach(function (g) { if (!shown(g)) return; var q = P(g.ll), d = Math.hypot(q[0] - px, q[1] - py) - (g.big ? 3 : 0); if (d < bd) { bd = d; best = g; } });
      picked = best; setMenu(false); showLabel(); drawDots();
    }
    function draw() {
      drawTiles(); drawDots();
      Array.prototype.forEach.call(chips.children, function (b, j) { b.setAttribute("aria-pressed", String(j === sel)); b.classList.toggle("on", j === sel); });
      leg.replaceChildren(); leg.hidden = by !== "kind";
      if (by === "kind") cats.filter(function (k) { return !off[k]; }).forEach(function (k) { var s = el("span"), d = el("i"); d.style.background = kc(k); s.appendChild(d); s.appendChild(document.createTextNode(kname(k))); leg.appendChild(s); });
    }
    function setMenu(open) { menuOpen = open; menu.hidden = !open; burger.setAttribute("aria-expanded", String(open)); burger.classList.toggle("on", open); }
    function drawMenu() {
      menu.replaceChildren();
      menu.appendChild(el("h4", null, "Colour by"));
      var seg = el("div", "seg");
      [["day", "Day"], ["kind", "Category"]].forEach(function (o) {
        var b = el("button", by === o[0] ? "on" : "", o[1]); b.type = "button"; b.setAttribute("aria-pressed", String(by === o[0]));
        b.addEventListener("click", function () { by = o[0]; drawMenu(); draw(); }); seg.appendChild(b);
      });
      menu.appendChild(seg);
      var head = el("div", "tmhead"); head.appendChild(el("h4", null, "Show"));
      var all2 = el("button", "lnk", "All"), none = el("button", "lnk", "None"); all2.type = none.type = "button";
      all2.addEventListener("click", function () { off = {}; drawMenu(); draw(); });
      none.addEventListener("click", function () { cats.forEach(function (k) { off[k] = 1; }); drawMenu(); draw(); });
      var lk = el("span"); lk.appendChild(all2); lk.appendChild(document.createTextNode(" · ")); lk.appendChild(none); head.appendChild(lk); menu.appendChild(head);
      var cc = el("div", "cc");
      cats.forEach(function (k) {
        var b = el("button", "kchip" + (off[k] ? " off" : "")), d = el("i"); b.type = "button"; b.setAttribute("aria-pressed", String(!off[k]));
        d.style.background = kc(k); b.appendChild(d); b.appendChild(document.createTextNode(kname(k) + " ")); b.appendChild(el("em", null, String(count[k])));
        b.addEventListener("click", function () { if (off[k]) delete off[k]; else off[k] = 1; if (picked && !alive(picked).length) { picked = null; showLabel(); } drawMenu(); draw(); });
        cc.appendChild(b);
      });
      menu.appendChild(cc);
    }
    burger.addEventListener("click", function () { setMenu(!menuOpen); });
    C.days.forEach(function (D, i) {
      var b = el("button", "dchip day"); b.type = "button"; b.setAttribute("aria-pressed", "false");
      var dot = el("i"); dot.style.background = "var(--day" + (i % 8 + 1) + ")"; b.appendChild(dot); b.appendChild(document.createTextNode(D.n));
      b.addEventListener("click", function () { sel = sel === i ? -1 : i; if (picked && sel >= 0 && !picked.items.some(function (i) { return i.day === sel; })) { picked = null; showLabel(); } fit(); draw(); showCap(); });
      chips.appendChild(b);
    });
    [["+", "Zoom in", 1], ["−", "Zoom out", -1]].forEach(function (z) {
      var b = el("button", null, z[0]); b.type = "button"; b.setAttribute("aria-label", z[1]);
      b.addEventListener("click", function () { zoomAt(vw / 2, vh / 2, z[2]); render(); }); zoomBox.appendChild(b);
    });
    var fb = el("button", "fit", "⤢"); fb.type = "button"; fb.setAttribute("aria-label", "Whole trip");
    fb.addEventListener("click", function () { fit(); render(); }); zoomBox.appendChild(fb);
    function rel(e) { var r = mw.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function onUi(e) { return e.target.closest && e.target.closest("button,.tmmenu,.tmlab"); }
    mw.addEventListener("pointerdown", function (e) {
      if (onUi(e)) return;
      mw.setPointerCapture(e.pointerId); ptrs[e.pointerId] = rel(e);
      tap = Object.keys(ptrs).length === 1 ? { p: rel(e), t: Date.now(), moved: false } : null;
    });
    mw.addEventListener("pointermove", function (e) {
      var old = ptrs[e.pointerId]; if (!old) return;
      var now = rel(e), ids = Object.keys(ptrs);
      if (tap && Math.hypot(now[0] - tap.p[0], now[1] - tap.p[1]) > 6) tap.moved = true;
      if (ids.length === 1) { var s = scale(); view.x -= (now[0] - old[0]) / s; view.y = Math.max(0, Math.min(1, view.y - (now[1] - old[1]) / s)); }
      else {   // two fingers: zoom by how the distance changed, and follow the middle
        var o = ptrs[ids[0] === String(e.pointerId) ? ids[1] : ids[0]], d0 = Math.hypot(old[0] - o[0], old[1] - o[1]), d1 = Math.hypot(now[0] - o[0], now[1] - o[1]);
        if (d0 > 0 && d1 > 0) zoomAt((now[0] + o[0]) / 2, (now[1] + o[1]) / 2, Math.log(d1 / d0) / Math.LN2);
        var s2 = scale(); view.x -= (now[0] - old[0]) / 2 / s2; view.y = Math.max(0, Math.min(1, view.y - (now[1] - old[1]) / 2 / s2));
      }
      ptrs[e.pointerId] = now; render();
    });
    function up(e) {
      if (!ptrs[e.pointerId]) return;
      if (e.type === "pointerup" && tap && !tap.moved && Date.now() - tap.t < 500) pick(tap.p[0], tap.p[1]);
      delete ptrs[e.pointerId]; tap = null;
    }
    mw.addEventListener("pointerup", up); mw.addEventListener("pointercancel", up);
    mw.addEventListener("wheel", function (e) { e.preventDefault(); var q = rel(e); zoomAt(q[0], q[1], -e.deltaY / 300); render(); }, { passive: false });
    mw.addEventListener("dblclick", function (e) { if (onUi(e)) return; var q = rel(e); zoomAt(q[0], q[1], 1); render(); });
    function size() { vw = mw.clientWidth || vw; vh = mw.clientHeight || vh; if (!fitted) { fit(); fitted = true; } render(); }
    if (window.ResizeObserver) new ResizeObserver(size).observe(mw); else requestAnimationFrame(size);
    mw.appendChild(tl); mw.appendChild(svg); mw.appendChild(attr); mw.appendChild(zoomBox); mw.appendChild(lab); mw.appendChild(menu); mw.appendChild(burger);
    box.appendChild(mw); box.appendChild(leg); box.appendChild(chips); box.appendChild(cap);
    drawMenu(); showCap(); draw();
    wrap.appendChild(el("h2", null, "Map of the trip")); wrap.appendChild(box);
    return wrap;
  }

  var MODE = { tram: "Tram", bus: "Bus", taxi: "Taxi", train: "Train", walk: "Walk", plane: "Plane", ride: "Ride" };   // ride: any of several, the note says which
  function day(C, D, stayLabel) {
    var i0 = C.days.indexOf(D);
    // Day bar: the stay, then every day; the current day is marked.
    var nav = el("nav", "days"); nav.setAttribute("aria-label", "Days");
    if (C.days.length > 4 || C.stay) nav.classList.add("scroll");   // many days: a sideways slider
    else nav.style.setProperty("--n", C.days.length);
    if (C.stay) { var hm = link(stayUrl(C.stay), stayLabel, "home"); hm.title = "Directions to " + stayLabel.toLowerCase(); hm.insertBefore(iconSvg(ICON_HOME), hm.firstChild); nav.appendChild(hm); }
    var curA = null;
    C.days.forEach(function (x) { var a = el("a", null, x.n); a.href = "#/" + C.id + "/" + x.id; if (x === D) { a.setAttribute("aria-current", "page"); curA = a; } nav.appendChild(a); });
    app.appendChild(nav);
    var T0 = C.hours[0], T1 = C.hours[1];
    function pct(x) { return Math.max(0, Math.min(100, (x - T0) / (T1 - T0) * 100)); }
    function hx(t) { var x = hh(t); return x < T0 ? x + 24 : x; }   // after midnight (02:00) goes to the end of the bar
    function photoUrl(q) { return "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(q.split(" " + C.en)[0] + " " + C.local); }
    var s = el("section", "day"); s.id = D.id;
    s.appendChild(el("div", "eyebrow", D.n)); s.appendChild(el("h1", null, D.title)); s.appendChild(el("p", "theme", D.theme));
    var mb = el("div", "mapbox"); mb.appendChild(drawMap(C, D));
    var mf = el("div", "mapfoot"); mf.appendChild(el("small", null, "Numbers are the stops below. Orange dots are places to eat or drink. Dotted lines are rides. Walk and ride distances are estimates."));
    mf.appendChild(link(dirUrl(D), "Open route", "dir")); mb.appendChild(mf); s.appendChild(mb);
    var tr = el("div", "track"); tr.setAttribute("role", "img"); tr.setAttribute("aria-label", "Stop times against daylight");
    var sb = el("div", "sunbar"); sb.style.left = pct(C.sun[0]) + "%"; sb.style.width = (pct(C.sun[1]) - pct(C.sun[0])) + "%"; tr.appendChild(sb);
    D.stops.forEach(function (p) { var t = el("div", "tick"); t.style.left = pct(hx(p.t)) + "%"; t.style.background = kcol(p.k); tr.appendChild(t); });
    s.appendChild(tr);
    var lb = el("div", "tracklabel"); for (var t = T0; t <= T1; t += 4) lb.appendChild(el("span", null, (t < 10 ? "0" : "") + t + ":00")); s.appendChild(lb);
    var list = el("div", "stops");
    D.stops.forEach(function (p, i) {
      var r = el("div", "stop"), lt = el("div", "lt"), n = el("div", "num", String(i + 1));
      n.style.background = kcol(p.k); lt.appendChild(n); lt.appendChild(el("div", "time", p.t)); r.appendChild(lt);
      var b = el("div"); b.appendChild(el("span", "chip k-" + (KIND[p.k] ? p.k : "walk"), p.k === "home" ? stayLabel : KIND[p.k] || p.k)); b.appendChild(el("h3", null, p.name)); if (p.d) b.appendChild(el("p", null, p.d));
      if (p.opts) {
        var u = el("ul", "opts");
        p.opts.forEach(function (o) {
          var li = el("li"); li.appendChild(el("b", null, o.n)); li.appendChild(el("span", null, o.s));
          var ln = el("div", "links"); ln.appendChild(link(mapUrl(o.q, o.id), "Map →")); ln.appendChild(link(photoUrl(o.q), "Photos →")); li.appendChild(ln); u.appendChild(li);
        });
        b.appendChild(u);
      } else {
        var ln2 = el("div", "links"); ln2.style.marginTop = "6px";
        ln2.appendChild(link(mapUrl(p.q, p.id), "Map →")); ln2.appendChild(link(photoUrl(p.q), "Photos →")); b.appendChild(ln2);
      }
      if (p.b) {   // indoor alternative for an outdoor stop, if it rains
        var pb = el("div", "planb"); pb.appendChild(el("small", null, "Plan B if it rains"));
        pb.appendChild(el("b", null, p.b.name)); if (p.b.d) pb.appendChild(el("span", null, p.b.d));
        if (p.b.q) { var ln3 = el("div", "links"); ln3.appendChild(link(mapUrl(p.b.q, p.b.id), "Map →")); ln3.appendChild(link(photoUrl(p.b.q), "Photos →")); pb.appendChild(ln3); }
        b.appendChild(pb);
      }
      r.appendChild(b); list.appendChild(r);
      if (p.go && i < D.stops.length - 1) {   // how to get to the next stop: line, time, where to get off
        var g = el("div", "go"), gl = el("div", "lt"); gl.appendChild(el("span", "mode", MODE[p.go.m] || p.go.m)); g.appendChild(gl);
        var gb = el("div"), gh = el("p", "how"); gh.appendChild(el("b", null, p.go.by)); if (p.go.time) gh.appendChild(el("span", null, " · " + p.go.time)); gb.appendChild(gh);
        if (p.go.d) gb.appendChild(el("p", null, p.go.d));
        g.appendChild(gb); list.appendChild(g);
      }
    });
    s.appendChild(list); app.appendChild(s);
    // Previous and next day, and back to the overview.
    var pg = el("nav", "pager"); pg.setAttribute("aria-label", "Other days");
    var pv = C.days[i0 - 1], nx = C.days[i0 + 1];
    var pa = el("a", "prev", pv ? "← " + pv.n : "← All days"); pa.href = "#/" + C.id + (pv ? "/" + pv.id : ""); pg.appendChild(pa);
    var na = el("a", "next", nx ? nx.n + " →" : "All days →"); na.href = "#/" + C.id + (nx ? "/" + nx.id : ""); pg.appendChild(na);
    app.appendChild(pg);
    if (curA) requestAnimationFrame(function () { nav.scrollLeft = Math.max(0, curA.offsetLeft - nav.offsetLeft - 8); });
  }

  // ---------- routing ----------
  // #/cities: home; #/<city>: the city's days; #/<city>/<day>: one day. No hash: the last city, otherwise home.
  var cur = null;
  function route() {
    var parts = location.hash.replace(/^#\/?/, "").split("/"), id = parts[0], dayId = parts[1] || "";
    document.title = "Traveling";
    if (id === "") {                       // opened without a choice: last city, otherwise home
      var last = store("lastCity");
      if (last) { location.replace("#/" + last); return; }
      shown = null; home(); return;
    }
    if (id === "cities" || !/^[a-z0-9-]+$/.test(id) || !/^[a-z0-9-]*$/.test(dayId)) { shown = null; home(); window.scrollTo(0, 0); return; }   // the back link always shows all cities
    var key = id + "/" + dayId; cur = key;
    if (!shown || shown.split("/")[0] !== id) app.replaceChildren(el("p", "note", "Loading…"));
    load("data/" + id + ".json", "city:" + id, function (C) {
      if (cur !== key) return;
      store("lastCity", id);
      C.id = C.id || id;
      city(C, dayId);
    }, function () {
      if (store("lastCity") === id) store("lastCity", null);
      shown = null; home("This city did not load. Pick another or try again.");
    });
  }
  window.addEventListener("hashchange", route);
  route();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
