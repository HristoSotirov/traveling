// Draws the 1200x630 preview pictures in assets/share/ (home.png and one per city) with Playwright.
// Run it after adding a city:   node tools/make-share-images.js     (needs Playwright with Chromium)
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const root = path.join(__dirname, ".."), out = path.join(root, "assets/share");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const uri = (f, type) => `data:${type};base64,` + fs.readFileSync(path.join(root, f)).toString("base64");
const css = `*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:radial-gradient(900px 500px at 85% 0%,#1d3347 0%,#0e1620 70%);color:#e6edf3;font-family:"Onest","Segoe UI","Helvetica Neue",Arial,sans-serif;padding:64px 72px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.brand{display:flex;align-items:center;gap:16px;font:500 26px "JetBrains Mono",ui-monospace,Menlo,monospace;color:#93a4b3;letter-spacing:.12em;text-transform:uppercase}
.brand img{width:48px;height:48px;border-radius:12px}
.main{margin-top:auto}
.flag{width:120px;height:80px;border-radius:12px;border:2px solid #25354a;display:block;margin-bottom:28px}
h1{font:600 128px/1.05 "Unbounded","Segoe UI",Arial,sans-serif;letter-spacing:-.02em}
h1.small{font-size:96px}
.sub{margin-top:22px;font-size:40px;line-height:1.3;color:#a8bccd;max-width:980px}
.tags{display:flex;gap:12px;margin-top:34px}
.tags span{font:500 24px "JetBrains Mono",ui-monospace,Menlo,monospace;color:#6cc0dc;background:#13303c;border-radius:999px;padding:8px 20px}
.line{position:absolute;right:-60px;bottom:-60px;width:520px;height:520px;border:3px dashed #25354a;border-radius:50%}`;
const card = b => `<style>${css}</style><body><div class="line"></div><div class="brand"><img src="${uri("assets/icons/icon-192.png", "image/png")}">Traveling</div><div class="main">${b}</div></body>`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const cities = JSON.parse(fs.readFileSync(path.join(root, "data/cities.json"), "utf8")).filter(c => c.ready);
  const items = [{ file: "home", html: card(`<h1 class="small">Day-by-day city trips</h1><p class="sub">${esc(cities.map(c => c.name).join(" · "))}. Maps, times and food options for every day.</p>`) }];
  cities.forEach(c => {
    const C = JSON.parse(fs.readFileSync(path.join(root, "data", c.id + ".json"), "utf8"));
    items.push({ file: c.id, html: card(`<img class="flag" src="${uri("assets/flags/" + c.flag + ".svg", "image/svg+xml")}"><h1>${esc(c.name)}</h1><p class="sub">${esc(C.lead || C.title || "")}</p><div class="tags">${(c.tags || []).map(t => `<span>${esc(t)}</span>`).join("")}</div>`) });
  });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const it of items) { await p.setContent(it.html, { waitUntil: "load" }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, it.file + ".png") }); console.log("wrote assets/share/" + it.file + ".png"); }
  await b.close();
})();
