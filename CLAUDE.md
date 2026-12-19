# Home Energy — electricity consumption analyzer

Mobile-first web app (PWA) that analyzes home electricity usage from the Israel Electric
Corporation (IEC / חברת החשמל) smart-meter export. Used mainly on an iPhone, and developed
mostly from the Claude app on the phone (cloud sessions on this GitHub repo).

## Stack
- Vite + React 18 + TypeScript, Recharts for charts, idb-keyval for IndexedDB.
- No backend. All user data stays in the browser (IndexedDB: hourly kWh; localStorage: settings).
- Public repo, hosted on GitHub Pages: https://moshikohalfon.github.io/electricity-analysis/
  `.github/workflows/deploy.yml` deploys on every push to main (tests + build must pass). Never commit personal data.

## Commands
- `npm run dev` — dev server (port 5173)
- `npm test` — Vitest unit tests (parser, plans)
- `npm run build` — type-check + production build into `dist/`

Always run `npm test` and `npm run build` before committing. CI runs both on every PR.

## Layout
- `src/lib/parse.ts` — IEC CSV parser (see format below). Has tests in `parse.test.ts`.
- `src/lib/analytics.ts` — range windows, summaries, bucketing, hourly profile, heatmap.
- `src/lib/plans.ts` — supplier discount plans + cost evaluation.
- `src/lib/store.ts` — IndexedDB/localStorage persistence, default price.
- `src/lib/dates.ts` — calendar math on "day numbers" (days since epoch, UTC) — never use local Date math.
- `src/lib/demo.ts` — synthetic 1-year sample data.
- `src/components/` — one file per tab: Overview, Trends, Patterns, Plans, DataTab; `ui.tsx` shared bits.
- `src/lib/i18n.ts` — UI strings (English + Hebrew), `t()` for the current language, `ltr()` to keep time ranges in order in RTL.
- `src/styles.css` — design tokens (CSS variables, light + dark), all styling. No CSS framework.

## IEC file format (verified against real exports / open-source parsers)
- Emailed from the IEC personal area as `meter_LP_<...>.csv`. UTF-8 (sometimes with BOM); old ones may be Windows-1255.
- A few preamble rows (customer name, address, meter number), then a header row containing
  `תאריך` (date), `מועד תחילת הפעימה` (interval start time), `צריכה בקוט"ש` (consumption kWh).
- Newer files: `קוד מונה, מספר מונה, סוג מונה, תאריך, מועד תחילת הפעימה, צריכה בקוט"ש, ייצור בקוט"ש` (last = solar export).
- Late-2026 files: `קוד ומספר מונה, סוג מונה, תאריך, מועד תחילת הפעימה, צריכה/ייצור בקוט"ש, הזרמה בקוט"ש` —
  kWh column is shared (row's `סוג מונה` says צריכה/ייצור), solar export is `הזרמה`. Meter number sits in a
  label row (`סוג מונה,קוד מונה,מספר מונה`) with values on the next row. Fixture: `tests/fixtures/iec-sample-2026h2.csv`.
- Rows every 15 minutes: `01/11/2026,00:15,.212` — date is DD/MM/YYYY, numbers may start with `.`.
- Parser aggregates to hourly values keyed `YYYY-MM-DDTHH`. New imports overwrite overlapping hours.

## Domain notes
- Default price: 63.52 agorot/kWh incl. 18% VAT (IEC residential, from 1 Jul 2026). User can edit it.
- Israeli week: Sun–Thu workdays, Fri–Sat weekend. Supplier plans use "Sun–Thu" windows.
- Night plan window 23:00–07:00 belongs to the night that *started* that evening (see `inWindow`).
- Never commit real consumption files (`*.csv` is git-ignored except `tests/fixtures/`).

## UI conventions
- Designed for iPhone first: max-width 560px, safe-area insets, bottom tab bar, sticky range picker.
- Colors only via CSS variables in `:root` (dark overrides in the `prefers-color-scheme` block).
- Chart series colors are fixed hex (`#7c5cff` violet, `#06b6d4` cyan, `#f59e0b` amber, `#f43f5e` rose).
- Keep it fast: no new heavy dependencies without a good reason.
- UI is bilingual: every user-visible string goes in `src/lib/i18n.ts` (both `en` and `he`; TypeScript enforces parity).
  Language is in settings (`lang`), Hebrew by default until the user picks one (`langChosen`); Hebrew sets `<html dir="rtl">`. Use logical CSS
  (`margin-inline-start`, `text-align: start/end`); charts and the heatmap stay `dir="ltr"` (time runs left→right).

## Roadmap
- Automatic data fetch from IEC using the open-source `iec-api` (GuyKh/py-iec-api) — needs a small backend
  or GitHub Action since IEC login can't run in the browser (CORS + OTP).
- Solar export analysis (data is already parsed into `exportHours`).
- Excel (.xlsx) import.
