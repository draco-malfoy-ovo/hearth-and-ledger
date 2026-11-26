[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/draco-malfoy-ovo/hearth-and-ledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/draco-malfoy-ovo/hearth-and-ledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# Hearth & Ledger — a household budget site

A static, fully offline budget site for one household: the Alvarez
family — Maya, Daniel, Sofia (9) and Leo (6) — keeping their money in
the open. It is an entry in make.fun's
[best household budget site bounty](https://make.fun/bounty/best-household-budget-site-20261126-1457).

**The five pages** (all in the top navigation, all live):

- **Overview** — the month's income, spending, savings and what is
  left to allocate; a spending donut with its legend, the five
  tightest budget-health bars, the next bills coming out and the
  latest activity.
- **Budget** — one editable limit per category with live spent
  figures from the ledger, plus the plan held up against the
  50/30/20 rule of thumb.
- **Ledger** — the month's transactions in full, with a category
  filter, a search box and an add-a-transaction form that counts
  toward every total the moment it is submitted.
- **Goals** — four savings goals with progress rings, finish-date
  projections and one-tap top-ups.
- **Bills & reminders** — recurring bills with due-date countdowns;
  marking one paid (or unpaid) updates every figure it feeds,
  including the Overview.

Two months of books — October and November 2026 — are written out in
full, and the month switcher in the header moves every page between
them. No figure on screen is typed in twice: each is summed at render
time from the rows in `app/data.js`.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

There is no build step and the site makes no network requests; it is
the plain files in `app/` (one HTML page, one stylesheet, ES modules).
`main.ts` is the hand-in program: it copies `app/` and `screenshots/`
into the output directory and writes `dossier.json` with the vendored
make.fun library.

## Files

- `app/index.html` — page shell, brand and navigation
- `app/style.css` — the design system (paper, ink, one working green)
- `app/data.js` — the books: categories, two months, bills, goals
- `app/format.js` — money, dates, percents and clamping
- `app/charts.js` — hand-drawn SVG donut, goal rings and meters
- `app/views.js` — the five pages as functions of the shared state
- `app/main.js` — state, hash routing and delegated event wiring
- `vendor/makefun-frontend.ts` — the kit's library, unchanged
