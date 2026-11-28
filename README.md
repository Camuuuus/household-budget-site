# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Camuuuus/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Camuuuus/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget site that runs entirely in the browser, on desktop and on a phone: track income and spending, set a monthly budget per category, save towards goals, and see where the money goes — with no server, no account and no network request. Records live only in the browser's local storage, with JSON backup and CSV export.

It opens on a sample household (June–November 2026, SGD) so the site is never an empty shell; the settings card says so, and one click on "清空全部数据" clears it to start your own ledger, or "恢复示例数据" brings it back.

## Run it

```sh
python3 -m http.server 8080 --directory app
```

Then open http://localhost:8080 — any static file server works, with `app/` at its root.

## Layout

- `app/index.html` — the page: summary, record form, charts, budgets, goals, ledger, settings
- `app/style.css` — the look, light and dark, desktop and phone
- `app/data.js` — categories, the sample household, and local-storage load/save
- `app/main.js` — the behaviour: months, rendering, budgets, goals, search, backup
- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to the output and writes `dossier.json` (run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `screenshots/` — renders of the site running, desktop and phone
- `vendor/makefun-frontend.ts` — the make.fun dossier library, unchanged from the competition kit

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
