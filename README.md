# Traveling

A small static website with day-by-day city itineraries. Each city has a three-day plan with a numbered route map, an "Open route" walking link, and three food options at every meal stop. The site is plain HTML, CSS and JavaScript: no framework, no build step, no backend.

Live site (after you enable Pages): `https://<your-github-username>.github.io/traveling/`

## What it does

- **Home page** lists every city. It loads only one small file, `data/cities.json`.
- **City page** loads only that city's file, `data/<city>.json`, when you open it. It lists the days as cards.
- **Day page.** Each day opens on its own page with its map, daylight bar and stops. A "← <city>" button goes back to the list of days, the day bar at the top jumps to any other day, and the buttons at the bottom go to the previous and next day.
- **Remembers your city.** The last city you opened is stored in the browser. Opening the site again goes straight to it, so you never download or render the other cities.
- **Back to all cities.** The "← Cities" button always shows the full list.
- **Cache cleared?** If browser data is cleared, the home page is shown again.
- **Fast on repeat visits.** A city renders instantly from the stored copy, then refreshes in the background. A service worker also keeps the app available offline once it has been opened.
- **Empty cities are fine.** A city with no days shows "Coming soon" instead of an error.

## How loading works

1. `index.html` loads `assets/style.css` and `assets/app.js`.
2. `app.js` reads the URL hash:
   - empty hash: open the remembered city if there is one, otherwise show the home page
   - `#/cities`: show the home page (used by the back button)
   - `#/<id>`: show that city's days (for example `#/prague`)
   - `#/<id>/<day>`: show one day of that city (for example `#/krakow/d2`); an unknown day shows the city's days
3. For a city, the app first shows the copy stored in `localStorage` (key `city:<id>`), then fetches `data/<id>.json` with `no-cache`. If the file changed, the stored copy and the page are updated.
4. The remembered city is stored under the key `lastCity`. It is saved only after a city has loaded successfully, and removed if that city fails to load.
5. `sw.js` caches the shell and data files for offline use (stale-while-revalidate).

## Project layout

```
index.html              app shell
assets/style.css        styles (dark theme only)
assets/app.js           routing, rendering, map drawing
assets/flags/           country flags for the home page
assets/icons/           app icon and favicon (SVG sources and PNGs)
manifest.webmanifest    makes the site installable as an app
sw.js                   offline cache
data/cities.json        list shown on the home page
data/prague.json        full itinerary for Prague
data/krakow.json        full itinerary for Kraków (six days, New Year, from Hotel Swing)
.github/workflows/      GitHub Pages deployment
CLAUDE.md               guide for Claude Code sessions in this repo
```

## City data format

`data/<id>.json` has these fields:

| Field | Meaning |
|---|---|
| `id`, `name`, `title`, `lead` | identity and page heading text |
| `en`, `local` | English and local name, used to build photo-search links |
| `lat` | city latitude, used to draw the map without distortion |
| `hours` | `[start, end]` hours shown on the daylight bar; `end` can go past 24 (for example 26) for stops after midnight, and a stop time before `start` counts as the next morning |
| `sun` | `[sunrise, sunset]` as decimal hours, for the daylight bar |
| `facts` | list of `[label, text]` shown in the "Good to know" box, which is collapsed by default |
| `currency` | `{code, rate, sample}`: ISO code, fallback rate in local units per 1 euro, and the sample amount the converter starts with. Leave it out for euro countries. The live rate comes from api.frankfurter.dev (ECB) |
| `river` | optional `[lon, lat]` points drawn as a river on the map |
| `stay` | optional `{label, name, url, urlLabel, ll, q}`: where the group sleeps. Shown under the lead with the listing link and directions, and as a button at the start of the day bar that opens directions to it. `label` (for example `Airbnb` or `Hotel`) replaces the word "Stay" on that button, the heading and the `home` stop chips. `q`, if given, is the address used for directions instead of the coordinates. `urlLabel` names the `url` link (default `Listing`; for example `Map` when the link is a Google Maps page) |
| `note` | footnote shown at the bottom |
| `days` | list of days (below) |

Each day has `id`, `n` (label), `title`, `theme` and `stops`. Each stop has `t` (time, `HH:MM`), `k` (the activity kind, see below), `name`, `d` (description), and either:

- `ll: [lat, lon]` plus `q` (search text) and optionally `id` (Google place id), or
- `opts`: three options, each with `n` (name), `s` (short description), `ll`, `q`, `id`.

Any stop can have `go`, how to get from it to the next stop when that is a ride or a long walk: `{m, by, time, d}`. `m` is the mode (`tram`, `bus`, `taxi`, `train`, `plane`, `walk`, or `ride` when the note offers several), `by` says what to take and where to get off (for example `Tram 12 from Park Wodny to Basztowa LOT`), `time` is how long it takes, and `d` is an optional longer note. It is shown as a row between the two stops. A leg with a `go` that is not `walk`, or a leg after a `transit` stop, is ridden: it is drawn dotted on the map and counted in the day's ride distance, not the walking distance. The map shows both: walking (with steps) and riding by tram or taxi. When the stay is far from the centre, give the first and last stop of each day a `go`.

An outdoor stop can have `b`, a plan B if it rains: `{name, d, ll, q}`. It is shown under the stop in a "Plan B if it rains" box.

The day `n` label is shown in the day bar. With more than four days, or with a `stay`, the bar becomes a sideways slider.

### Activity kinds

| `k` | Label | Use for |
|---|---|---|
| `walk` | Walk | a street, square, bridge or neighbourhood on foot |
| `eat` | Eat | a meal or coffee stop, always with three `opts` |
| `view` | View | a viewpoint or sunset spot |
| `market` | Market | a market hall or Christmas market |
| `landmark` | Landmark | a famous building, monument or memorial |
| `museum` | Museum | a museum or gallery |
| `palace` | Palace | a castle or palace |
| `church` | Church | a church, cathedral or basilica |
| `park` | Park | a park, garden or ice rink |
| `spa` | Spa | a thermal bath or spa |
| `bar` | Bar | a bar, pub, jazz club or ruin bar; an after-dinner stop has three `opts` like a meal |
| `zoo` | Zoo | a zoo or aquarium |
| `home` | Stay | the apartment or hotel: start and end of a day |
| `transit` | Transit | an airport, tram ride or taxi; the leg after it is ridden and not counted in the walking distance |
| `party` | Party | a New Year's Eve or other one-night event, with three `opts` to choose from |
| `shop` | Shop | a supermarket or shopping centre, for example the big shop before a holiday |
| `play` | Play | a game or activity: an interactive game room, a shooting range, an escape room |
| `mine` | Mine | a mine, cave or other underground route |

New kinds can be added whenever a stop fits none of these. Add the kind to `KIND` in `assets/app.js`, add `--<kind>` and `--<kind>-bg` colours to the `:root` block in `assets/style.css` plus a `.k-<kind>` rule, add a row to this table, and bump the `?v=` and `CACHE` versions.

## App icon and install

The site can be installed as an app ("Add to Home Screen" on iPhone, "Install app" in Chrome and on Android). `manifest.webmanifest` describes it. The icons are in `assets/icons/`: `icon.svg` is the source, `icon-maskable.svg` keeps the drawing inside the safe zone for round Android icons, and `favicon.svg` is a simpler pin for browser tabs. The PNG files are rendered from those SVGs; re-render them if you change the drawing. The site has one theme: dark, in the browser and in the installed app.

The home page has a one-tap install button (arrow icon, top right) next to Copy link. In Chrome, Edge, Samsung Internet and Opera it opens the browser's own install dialog; on iPhone and iPad it opens the share sheet with "Add to Home Screen". Where a page cannot start an install (Firefox, Safari on Mac) the button is hidden and the browser menu is the way to install. On Android the button can work when the browser menu wrongly says the app is already installed, which happens when another app from the same domain (hristosotirov.github.io) is installed. On Xiaomi, Redmi and POCO phones Chrome needs the "Home screen shortcuts" permission.

## Adding a city

1. Add an entry to `data/cities.json`: `id`, `name`, `country`, `flag` (two-letter country code with a matching `assets/flags/<code>.svg`), `tags` (a few short words for the trip, for example `Winter`, `3 days`) and `ready`.
2. Copy `data/prague.json` to `data/<id>.json` and fill in the fields above.
3. Run `node tools/make-share-images.js` and then `node tools/make-share-pages.js` (see "Link previews" below) and commit the new files.
4. Commit and push to `main`. The site deploys automatically.

No other file needs to change.

## Map of the trip

The city page shows a schematic map of every place of the whole trip (`tripMap()` in `assets/app.js`): one dot per stop and per food or bar option, the hotel as a square marked H, and no routes. The map always shows the whole area; places more than 30 km from the middle of the trip (another city) are left off. A place used by several stops or days is one dot, split into slices, and naming it lists them all; a stop's plan B (`b` with an `ll`) is a hollow dot in its own "Plan B" category. Dots are coloured by day (`--day1` to `--day8` in `assets/style.css`) or by category (the kind colours). A day button dims the other days; the burger menu in the map's corner picks the colouring and which categories show. A tapped dot is named bottom left on the map, and below the map the selected day stays with its "Open day" link. It is built from the `ll` of the stops, so it needs no extra data; stops of kind `home` and `transit` are not drawn.

## Link previews

Chats such as Instagram, WhatsApp and Messenger build a preview (picture, title, text) from the page a link points to, and they never see the part after `#`. So every city and every day has a tiny share page that carries the preview tags and then sends the visitor to the app: `/<city>/` and `/<city>/<day>/` (for example `/krakow/d2/`). The home page has its own tags in `index.html`. The copy-link button in the app (home, city and day pages) copies the matching share link.

- `node tools/make-share-pages.js` writes the share pages from `data/`. Run it after adding a city or changing a city title, lead, day name, day title or day theme.
- `node tools/make-share-images.js` draws `assets/share/home.png` and one picture per city (needs Playwright). Run it after adding a city.
- The picture address in each page ends in `?v=<hash of the file>` (also in `index.html`), so chats that remember pictures by address, such as Instagram, fetch a changed picture again. `make-share-pages.js` sets it; run it again after `make-share-images.js`.
- The copy-link button adds `?v=<SHARE_V>` (a small number in `assets/app.js`; the home link also ends in `#/cities`, so it opens the list of cities, not the last city). Add 1 to `SHARE_V` whenever a preview changes, so the copied link is a new address and chats show the new preview instead of the remembered one.
- The pages use the site address in `BASE` at the top of `make-share-pages.js`; set `SITE_URL` to build for another address.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

The service worker only registers on HTTPS, so it stays off locally.

## Deploy to GitHub Pages

1. Create a public repository named `traveling` and push this code to `main`.
2. In the repository open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/pages.yml` publishes the site on every push to `main`.

GitHub Pages is free for public repositories. Public repositories also get free GitHub Actions minutes on standard runners.

## Limits to know about

- **Maps are schematic.** They are drawn from coordinates, not from a map service, and the river is an approximation. For real street routes use the "Open route" button, which opens Google Maps with walking directions.
- **Photos.** The "Photos →" links open an image search. Photos are not embedded.
- **Opening hours, prices and dates** come from public sources and can change. Check before you go.
- **Data comes from Google Places** for names, addresses, coordinates and place ids only.
