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
  left to allocate; a warning strip when bills fall due within
  three days; a one-line bar that subtracts spending and the bills
  still to pay from income so the headline figures can be checked
  against each other at a glance; three story cards that judge the
  month — its pace against the plan, its one-off rows, its cost per
  day and per person; a spending donut with its legend, the five
  tightest budget-health bars, the next bills coming out, the
  latest activity, and a day-by-day chart of both months' spending
  building up.
- **Budget** — one editable limit per category with live spent
  figures from the ledger and a month-on-month column against the
  other month's books, the plan held up against the 50/30/20 rule
  of thumb in percents and dollars, and a side-by-side bar view of
  every category in both months.
- **Ledger** — the month's transactions in full, with a category
  filter, a search box and an add-a-transaction form that counts
  toward every total the moment it is submitted.
- **Goals** — four savings goals with progress rings, finish-date
  projections and one-tap top-ups; a what-if panel that trims any
  category by a chosen percent and moves a goal's finish date with
  the freed money; and the once-a-year bills (school year, holidays,
  insurance, car registration) paid monthly into sinking funds.
- **Bills & reminders** — recurring bills with due-date countdowns
  and warning colours inside three days; marking one paid (or
  unpaid) updates every figure it feeds, including the Overview.

Two months of books — October and November 2026 — are written out in
full, and the month switcher in the header moves every page between
them. No figure on screen is typed in twice: each is summed at render
time from the rows in `app/data.js`.

## Try it in 30 seconds

Everything on the site is live, and three clicks prove it:

1. **Read the one line on the Overview.** Income $6,940 − spent
   $3,910 − still to pay $2,287 = **$743 left after bills**. Every
   number in that bar is summed from the same rows as the cards
   around it, so it can be checked against them.
2. **Pay a bill and watch the line move.** Open *Bills & reminders*
   and mark **Phones — BrightMobile (2 lines)** paid, then come back
   to the Overview: still to pay drops to $2,229 and the bar now
   reads **$801 left**. Nothing else was touched.

   Before:

   ![Overview before the phone bill is paid](docs/before-bill-paid.jpg)

   After:

   ![Overview after the phone bill is paid](docs/after-bill-paid.jpg)

3. **Add a row of your own.** On the *Ledger* page, add any
   transaction — say $10 at a bakery — and the Overview's spent
   figure, the Budget page's category bar and the month-on-month
   column all move by exactly that much, because none of them is
   stored anywhere: they are all summed from the ledger, every time.
4. **Play with the finish line.** On the *Goals* page, the what-if
   panel starts at trimming Dining out by 20%: it frees $33 a month
   at November's pace and moves the Lisbon trip's finish from April
   2027 to March 2027. Change the category, the percent or the goal
   and the verdict recomputes from the same live books.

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
- `app/charts.js` — hand-drawn SVG donut, goal rings, meters and cumulative curves
- `app/views.js` — the five pages as functions of the shared state
- `app/main.js` — state, hash routing and delegated event wiring
- `docs/` — the before/after screenshots used in “Try it in 30 seconds”
- `vendor/makefun-frontend.ts` — the kit's library, unchanged
