# Trump Tracker Chart

Interactive D3 line chart comparing Trade-sensitive stocks vs S&P 500 since Inauguration Day 2025.

## Contents

- `index.html` – Page skeleton and script/style includes
- `index.js` – D3 chart logic (fetches `data.json` and renders responsive chart)
- `data.json` – Time series data with event annotations
- `styles.css` – Layout, typography, tooltip, and axis styles
- `fonts/` – (Optional) Proprietary Retina font files (not included). See below.
- `server.js` – Minimal static HTTP server for local development

## Quick Start

1. Install Node.js (v16+).
2. From the project folder:

```powershell
node server.js
```

3. Open http://localhost:3000 in your browser.

(You can also just use any static server; this script is convenience only.)

## Fonts

`Retina` and `Retina Narrow` are proprietary. If you have licensed files place them as:

```
fonts/Retina-Regular.woff2
fonts/Retina-Medium.woff2
fonts/RetinaNarrow-Regular.woff2
```

They will be picked up automatically by the existing `@font-face` rules in `styles.css`.
If you do not have them the system fallback stack is used.

## Data Updates

Replace / extend rows in `data.json`. Keep the same property names (`Date`, `TSI`, `S&P`, `Post`).
Dates must be in `M/D/YYYY` (no leading zero) format to match the parser `%m/%d/%Y`.

## Customization

- Change chart title / source in `state.options` inside `index.js`.
- Adjust margins in `state.margin`.
- Add more highlighted dates by pushing parsed Date objects into `state.chosenDates`.

## Deployment

Everything is static assets (HTML/CSS/JS/JSON + fonts). You can host on any static hosting (S3, Netlify, GitHub Pages). Ensure relative paths are preserved.

## License

Data and code here are provided as-is. Proprietary fonts are not included—do not redistribute them without proper licensing.
