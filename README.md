# FRONT ROW

Live site: https://frontrow-magazine.com — use this address in any message or link.

Sports & culture journal by [@fronntrow](https://instagram.com/fronntrow). Static site, deployed on Vercel (no build step).

## How the site is organised

- `index.html` — home page. The **Latest** grid, the **Explore** tabs and the side **menu/search** are all built by `assets/site.js` from `data/articles.json`.
- `<slug>.html` — one file per article (served at `/<slug>`).
- `data/articles.json` — the list of every article.
- `assets/site.css`, `assets/site.js` — shared styles and scripts.

## Adding an article

1. Copy an existing article of the same kind (e.g. `analysis-arsenalreal.html`, `news-joshua.html`, `sports101-boxing.html`) to `<new-slug>.html` and rewrite its content. Keep the whole `<head>` (fonts, manifest and app icon links), the header (menu button), classes and footer.
2. Add an entry at the top of `data/articles.json`:
   `{"slug","title","deck","section","tab","sport","date":"YYYY-MM-DD","latest":true}`
   - `section`: Game Analysis, News, Performance, Business & Strategy, Sport × Culture, Moments, Analysis, The Agenda, Sports 101
   - `tab`: cult, biz, mom, ana, s101 or agenda
3. Keep at most 6 entries with `"latest": true` (set the oldest to `false`; it then appears in Explore).
4. Commit and push to `main`. Vercel publishes automatically.

Rules: no photos, English, facts checked, all times in UTC.

## Motion
Every page loads `/assets/motion.js` right after `/assets/site.js`. Keep both script tags in new articles: they make headlines rise and blocks fade in on scroll.

## App icon & home screen
`manifest.webmanifest` + `assets/icons/` (made from the FRONT ROW script logo). Every page links them in its `<head>`, so "Add to Home Screen" opens the site full screen (standalone) with the logo as its icon.
