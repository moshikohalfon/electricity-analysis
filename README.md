# ⚡ Home Energy

A modern, mobile-first app for analyzing your home electricity consumption from the
Israel Electric Corporation (IEC) smart-meter file.

- **Overview** — total kWh and ₪ cost, change vs. the previous period, always-on load, peak hour, night share, insights
- **Trends** — daily / weekly / monthly charts in kWh or ₪, month-by-month table
- **Patterns** — your typical day (workdays vs. weekends) and a weekly heatmap
- **Plans** — which supplier discount plan (flat / day / night) saves you the most, based on your real usage
- **Private** — everything is processed and stored on your device only

## Use it
Open https://moshikohalfon.github.io/electricity-analysis/ on your phone → Share → **Add to Home Screen** to install it like an app.

Get your data: IEC personal area → smart-meter consumption → request the detailed file.
IEC emails `meter_LP_….csv`; import it from the **Data** tab.

## Develop
```bash
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```
CI runs tests and the build on every pull request. See `CLAUDE.md` for architecture notes.
