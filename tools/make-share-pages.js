// Writes the small "share pages" that give links a preview (title, text, picture) in chats such as
// Instagram, WhatsApp and Messenger. Those apps never see the part of a link after "#", so each city
// and each day gets its own tiny page that carries the preview tags and then sends the visitor on to
// the real app route. Run it after adding a city or changing a title or lead:   node tools/make-share-pages.js
// Pictures come from tools/make-share-images.js.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, ".."), BASE = (process.env.SITE_URL || "https://hristosotirov.github.io/traveling").replace(/\/$/, "");
// The picture address carries a short hash of the file, so chats (Instagram keeps pictures by address) fetch it again whenever it changes.
function img(name) { const f = path.join(root, "assets/share", name + ".png"); const h = fs.existsSync(f) ? crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex").slice(0, 8) : "0"; return `${BASE}/assets/share/${name}.png?v=${h}`; }
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function clip(s, n) { s = String(s).replace(/\s+/g, " ").trim(); if (s.length <= n) return s; const c = s.slice(0, n - 1), i = c.lastIndexOf(" "); return c.slice(0, i > 60 ? i : c.length).replace(/[ ,;:.–-]+$/, "") + "…"; }
function page(o) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0e1620">
<meta name="color-scheme" content="dark">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Traveling">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(o.url)}">
<meta property="og:image" content="${esc(o.image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${o.up}assets/icons/favicon.svg" type="image/svg+xml">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e1620;color:#93a4b3;font:16px/1.5 system-ui,sans-serif}a{color:#6cc0dc}</style>
</head>
<body>
<p>Opening <a href="${o.up}#/${o.route}">${esc(o.title)}</a>…</p>
<script>location.replace(${JSON.stringify(o.up + "#/" + o.route)});</script>
</body>
</html>
`;
}
// The home page's own picture address in index.html
const idx = path.join(root, "index.html"), ih = fs.readFileSync(idx, "utf8").replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${img("home")}$2`); fs.writeFileSync(idx, ih);
const cities = JSON.parse(fs.readFileSync(path.join(root, "data/cities.json"), "utf8"));
let n = 0;
function write(rel, o) { const f = path.join(root, rel, "index.html"); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, page(o)); n++; }
cities.filter(c => c.ready).forEach(c => {
  const file = path.join(root, "data", c.id + ".json");
  if (!fs.existsSync(file)) return;
  const C = JSON.parse(fs.readFileSync(file, "utf8")), image = img(c.id);
  write(c.id, { title: C.title || C.name, desc: clip(C.lead || "", 200), url: `${BASE}/${c.id}/`, image, up: "../", route: c.id });
  (C.days || []).forEach(D => write(`${c.id}/${D.id}`, {
    title: `${D.n} · ${D.title}`, desc: clip(`${C.name}. ${D.theme || ""}`, 200),
    url: `${BASE}/${c.id}/${D.id}/`, image, up: "../../", route: `${c.id}/${D.id}`
  }));
});
console.log("wrote " + n + " share pages");
