// views.js — the five pages, one function each.
//
// Every view takes the shared state (see main.js) plus the month on
// show, and returns an HTML string. No figure is stored anywhere: each
// number below is summed from data.js at render time, so a change made
// on any page — a new limit, a new transaction, a paid bill, a goal
// top-up — shows up on all the others the moment it happens.

import { BILLS, CATEGORIES, FAMILY, GOALS, MONTHS, RULE_OF_THUMB, SINKING_FUNDS, findCategory } from './data.js';
import { curveChart, donut, meter, ring } from './charts.js';
import { dueText, money, monthHeading, prettyDate, share } from './format.js';

// ---------- sums every page shares ----------

export function incomeOf(month) {
  return month.income.reduce((sum, entry) => sum + entry.amount, 0);
}

// What a month spent in each category: its written transactions plus
// anything the family added by hand for that month during this visit.
export function spentForMonth(state, monthKey, month) {
  const totals = {};
  for (const category of CATEGORIES) totals[category.id] = 0;
  for (const row of month.transactions) totals[row.category] += -row.amount;
  for (const row of state.extraRows) {
    if (row.month === monthKey) totals[row.category] += -row.amount;
  }
  return totals;
}

// The month on show, summed the same way.
export function spentPerCategory(state, month) {
  return spentForMonth(state, state.monthKey, month);
}

// The other month in the books — the one the header switcher would
// move to — with its own per-category spend, for month-on-month
// comparisons. Returns null if the books ever hold a single month.
export function otherMonthSpend(state) {
  const otherKey = Object.keys(MONTHS).find((key) => key !== state.monthKey);
  if (!otherKey) return null;
  const totals = spentForMonth(state, otherKey, MONTHS[otherKey]);
  return {
    key: otherKey,
    name: monthHeading(otherKey).split(' ')[0],
    totals,
    total: CATEGORIES.reduce((sum, category) => sum + totals[category.id], 0),
  };
}

// Bills still open in the current cycle, and what they add up to.
// Marking one paid on the Bills page moves both at once.
export function openBills(state) {
  const open = BILLS.filter((bill) => !state.paidBills[bill.id]);
  return { list: open, total: open.reduce((sum, bill) => sum + bill.amount, 0) };
}

export function spentTotal(state, month) {
  const totals = spentPerCategory(state, month);
  return CATEGORIES.reduce((sum, category) => sum + totals[category.id], 0);
}

// The month's ledger rows, newest first, hand-added ones included.
export function ledgerRows(state, month) {
  const added = state.extraRows
    .filter((row) => row.month === state.monthKey)
    .map((row) => ({ ...row, fresh: true }));
  return [...month.transactions, ...added].sort((a, b) => (a.date < b.date ? 1 : -1));
}

// Whole days between the family's today and a due date (negative when
// the date has passed). Drives the warning colour on bills that are
// about to leave the account.
function dueGap(bill) {
  const [ty, tm, td] = FAMILY.today.split('-').map(Number);
  const [dy, dm, dd] = bill.due.split('-').map(Number);
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

// Cumulative spending by day of month for one of the book months:
// written rows plus anything added by hand for that month, carried
// forward so quiet days hold the line flat. Returns [[day, total]].
function dailyCumulative(state, monthKey, month) {
  const [year, mon] = monthKey.split('-').map(Number);
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const perDay = new Array(days + 1).fill(0);
  const rows = [...month.transactions, ...state.extraRows.filter((row) => row.month === monthKey)];
  for (const row of rows) perDay[Number(row.date.slice(8, 10))] += -row.amount;
  const points = [[0, 0]];
  let running = 0;
  for (let day = 1; day <= days; day++) {
    running += perDay[day];
    points.push([day, running]);
  }
  return points;
}

// "2026-11" plus n months, as a heading ("April 2027") — used to name
// the month a goal lands in.
function monthPlus(monthKey, n) {
  const [year, mon] = monthKey.split('-').map(Number);
  const index = year * 12 + (mon - 1) + n;
  const key = `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
  return monthHeading(key);
}

function healthRow(category, spent, limit) {
  const over = spent > limit;
  const tight = !over && limit > 0 && spent / limit >= 0.85;
  return `
    <li class="health-row ${over ? 'over' : ''} ${tight ? 'tight' : ''}">
      <span class="health-head">
        <span class="dot" style="background:${category.color}"></span>
        <span class="health-name">${category.label}</span>
        <span class="health-figures">${money(spent)} <span class="muted">of ${money(limit)}</span></span>
      </span>
      ${meter(limit > 0 ? spent / limit : 0, over ? '#c0392b' : tight ? '#d97706' : category.color)}
      <span class="health-note">${over
        ? `<strong>${money(spent - limit)} over</strong> with days still to go`
        : `${money(limit - spent)} left · ${share(spent, limit)} used`}</span>
    </li>`;
}

// ---------- Overview ----------

export function overviewPage(state, month) {
  const income = incomeOf(month);
  const spent = spentTotal(state, month);
  const saved = month.savedToGoals;
  const totals = spentPerCategory(state, month);
  const slices = CATEGORIES
    .map((category) => ({ label: category.label, color: category.color, value: totals[category.id] }))
    .filter((slice) => slice.value > 0)
    .sort((a, b) => b.value - a.value);
  const tightest = [...CATEGORIES]
    .sort((a, b) => totals[b.id] / (state.limits[b.id] || 1) - totals[a.id] / (state.limits[a.id] || 1))
    .slice(0, 5);
  const nextBills = BILLS.filter((bill) => !state.paidBills[bill.id])
    .sort((a, b) => (a.due < b.due ? -1 : 1))
    .slice(0, 3);
  const latest = ledgerRows(state, month).slice(0, 5);

  // The month in one line: income, minus what is spent, minus what is
  // still owed on open bills, leaves what is genuinely unspoken for.
  // Every figure is summed from the same rows as the cards around it,
  // so paying a bill or adding a transaction moves this bar too.
  const open = openBills(state);
  const leftAfterBills = income - spent - open.total;
  const planTotal = CATEGORIES.reduce((sum, category) => sum + state.limits[category.id], 0);
  const planGap = planTotal - spent;
  const other = otherMonthSpend(state);
  const spentDelta = other ? spent - other.total : 0;
  const dueRange = open.list.length
    ? [...open.list].sort((a, b) => (a.due < b.due ? -1 : 1)) : [];

  // Bills leaving the account within three days get a warning strip
  // of their own, above everything else on the page.
  const dueSoon = open.list.filter((bill) => dueGap(bill) <= 3).sort((a, b) => (a.due < b.due ? -1 : 1));
  const dueSoonTotal = dueSoon.reduce((sum, bill) => sum + bill.amount, 0);

  // --- the month's story, in three computed cards ---
  const isCurrentMonth = state.monthKey === FAMILY.today.slice(0, 7);
  const [curYear, curMon] = state.monthKey.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(curYear, curMon, 0)).getUTCDate();
  const elapsed = isCurrentMonth ? Number(FAMILY.today.slice(8, 10)) : daysInMonth;
  // Pace: the rent is a single lump on day one, so the projection
  // extrapolates only the rest of the spending at its daily rate.
  const nonHousing = spent - totals.housing;
  const dailyRate = elapsed > 0 ? nonHousing / elapsed : 0;
  const projected = spent + dailyRate * (daysInMonth - elapsed);
  // One-offs: single rows of $100+ that are also at least half of
  // everything their category spent this month. Housing is left out
  // on purpose: the rent is the month's frame, not an event in it.
  const monthRows = [...month.transactions, ...state.extraRows.filter((row) => row.month === state.monthKey)];
  const oneOffs = monthRows
    .filter((row) => row.category !== 'housing' && -row.amount >= 100 && totals[row.category] > 0 && -row.amount / totals[row.category] >= 0.5)
    .sort((a, b) => a.amount - b.amount)
    .slice(0, 3);
  const oneOffTotal = oneOffs.reduce((sum, row) => sum - row.amount, 0);
  const oneOffOver = oneOffs.find((row) => totals[row.category] > state.limits[row.category]);
  // The two book months as cumulative curves, and the day the later
  // month's curve passed the earlier month's whole total.
  const monthKeys = Object.keys(MONTHS).sort();
  const curves = monthKeys.map((key, i) => ({
    label: monthHeading(key).split(' ')[0],
    color: i === monthKeys.length - 1 ? '#2e7d4f' : '#b8a888',
    points: dailyCumulative(state, key, MONTHS[key]),
  }));
  let crossingDay = null;
  if (curves.length === 2) {
    const earlierTotal = curves[0].points[curves[0].points.length - 1][1];
    const hit = curves[1].points.find(([, value]) => value >= earlierTotal);
    if (hit) crossingDay = hit[0];
  }

  return `
  <section class="kpis">
    <article class="kpi"><span class="kpi-label">Income</span><strong>${money(income)}</strong><span class="kpi-note">${month.income.length} payments in</span></article>
    <article class="kpi"><span class="kpi-label">Spent</span><strong>${money(spent)}</strong><span class="kpi-note">${share(spent, income)} of income</span></article>
    <article class="kpi"><span class="kpi-label">Moved to goals</span><strong>${money(saved)}</strong><span class="kpi-note">${share(saved, income)} of income saved</span></article>
    <article class="kpi accent"><span class="kpi-label">Left to allocate</span><strong>${money(income - spent - saved)}</strong><span class="kpi-note">Buffer after spending &amp; saving</span></article>
  </section>
  ${dueSoon.length ? `
  <section class="due-alert" role="note">
    <strong>Due in the next three days — ${money(dueSoonTotal)}:</strong>
    <span>${dueSoon.map((bill) => `${bill.name} ${money(bill.amount)} (${dueText(FAMILY.today, bill.due).toLowerCase()})`).join(' · ')}</span>
    <a href="#/bills">Open the bills →</a>
  </section>` : ''}

  <section class="card flow-card">
    <h2>The month in one line</h2>
    <p class="flow-lede">Once every open bill is paid, <strong>${money(leftAfterBills)}</strong> of the month's income is still unspoken for — and spending is running <strong>${money(Math.abs(planGap))} ${planGap >= 0 ? 'under' : 'over'} the plan</strong>.</p>
    <div class="flow-bar">
      <span class="flow-step"><span class="flow-label">Income</span><strong>${money(income)}</strong></span>
      <span class="flow-op" aria-hidden="true">−</span>
      <span class="flow-step"><span class="flow-label">Spent</span><strong>${money(spent)}</strong></span>
      <span class="flow-op" aria-hidden="true">−</span>
      <span class="flow-step"><span class="flow-label">Still to pay</span><strong>${money(open.total)}</strong></span>
      <span class="flow-op" aria-hidden="true">=</span>
      <span class="flow-step flow-result"><span class="flow-label">Left after bills</span><strong>${money(leftAfterBills)}</strong></span>
    </div>
    <p class="card-foot">Check it against the cards: the plan — the nine category limits on the Budget page added up — is ${money(planTotal)}, so ${money(Math.abs(planGap))} of it is ${planGap >= 0 ? 'still unused' : 'already overshot'}. “Still to pay” is the ${open.list.length} open bills in the current cycle${dueRange.length ? `, due between ${prettyDate(dueRange[0].due)} and ${prettyDate(dueRange[dueRange.length - 1].due)}` : ''}; it is a different question from “Left to allocate” above, which subtracts the ${money(saved)} moved to goals instead of the bills. Mark a bill paid on the Bills page and this line moves with it.${other ? ` Spending is ${money(Math.abs(spentDelta))} ${spentDelta >= 0 ? 'more' : 'less'} than ${other.name}'s ${money(other.total)}.` : ''}</p>
  </section>

  <section class="story-grid" aria-label="The month in three stories">
    <article class="story-card">
      <span class="story-kicker">${isCurrentMonth ? 'The pace' : 'How it closed'}</span>
      ${isCurrentMonth ? `
      <strong class="story-big">≈ ${money(projected)} by ${monthHeading(state.monthKey).split(' ')[0]} ${daysInMonth}</strong>
      <p>Rent aside, spending runs at ${money(dailyRate, true)} a day. At that pace the month closes about ${money(projected)}, ${money(Math.abs(planTotal - projected))} ${planTotal >= projected ? 'under' : 'over'} the ${money(planTotal)} plan — with the one-offs beside it already in.</p>`
      : `
      <strong class="story-big">${money(spent)} of ${money(planTotal)} planned</strong>
      <p>The month closed ${money(Math.abs(planTotal - spent))} ${planTotal >= spent ? 'under' : 'over'} its plan. Its own one-offs sit beside this card; the next month's were bigger.</p>`}
    </article>
    <article class="story-card">
      <span class="story-kicker">The one-offs</span>
      <strong class="story-big">${money(oneOffTotal)} in ${oneOffs.length} big rows</strong>
      <ul class="story-lines">
        ${oneOffs.map((row) => `<li>${row.payee} — ${money(-row.amount)}, ${share(-row.amount, totals[row.category])} of ${findCategory(row.category).label}</li>`).join('')}
      </ul>
      ${oneOffOver ? `<p>One of them is why ${findCategory(oneOffOver.category).label} sits ${money(totals[oneOffOver.category] - state.limits[oneOffOver.category])} over its limit.</p>` : ''}
    </article>
    <article class="story-card">
      <span class="story-kicker">The daily cost</span>
      <strong class="story-big">${money(spent / elapsed, true)} a day</strong>
      <p>${money(spent / elapsed / 4, true)} per person per day for the four of them, across ${elapsed} days. The goals took ${share(saved, income)} of income before any of it was spent.</p>
    </article>
  </section>

  <section class="pair">
    <article class="card">
      <h2>Where the money went</h2>
      <div class="donut-row">
        ${donut(slices)}
        <ul class="legend">
          ${slices.map((slice) => `<li><span class="dot" style="background:${slice.color}"></span>${slice.label}<span class="legend-value">${money(slice.value)} · ${share(slice.value, spent)}</span></li>`).join('')}
        </ul>
      </div>
    </article>

    <article class="card">
      <h2>Budget health</h2>
      <ul class="health-list">
        ${tightest.map((category) => healthRow(category, totals[category.id], state.limits[category.id])).join('')}
      </ul>
      <p class="card-foot"><a href="#/budget">Open the full budget →</a></p>
    </article>
  </section>

  <section class="pair">
    <article class="card">
      <h2>Coming out next</h2>
      <ul class="mini-list">
        ${nextBills.map((bill) => `<li><span><strong>${bill.name}</strong><br><span class="muted">${dueText(FAMILY.today, bill.due)} · ${prettyDate(bill.due)}${bill.autopay ? ' · autopay' : ''}</span></span><strong>${money(bill.amount)}</strong></li>`).join('')}
      </ul>
      <p class="card-foot"><a href="#/bills">See all bills &amp; reminders →</a></p>
    </article>

    <article class="card">
      <h2>Latest activity</h2>
      <ul class="mini-list">
        ${latest.map((row) => `<li><span><strong>${row.payee}</strong><br><span class="muted">${prettyDate(row.date)} · ${findCategory(row.category).label}</span></span><strong>−${money(-row.amount)}</strong></li>`).join('')}
      </ul>
      <p class="card-foot"><a href="#/ledger">Open the ledger →</a></p>
    </article>
  </section>
  ${curves.length === 2 ? `
  <section class="card">
    <h2>Day by day — spending as it built up</h2>
    ${curveChart(curves)}
    <p class="card-foot">Each line is a month's ledger added up day by day; a flat stretch is a day nothing was spent.${crossingDay ? ` ${curves[1].label} passed ${curves[0].label}'s whole month of spending on day ${crossingDay}, with ${curves[1].points.length - 1 - crossingDay} days still to go — the big rows in the one-offs card are where the line jumps.` : ''}</p>
  </section>` : ''}`;
}

// ---------- Budget ----------

export function budgetPage(state, month) {
  const income = incomeOf(month);
  const totals = spentPerCategory(state, month);
  const spent = spentTotal(state, month);
  const planTotal = CATEGORIES.reduce((sum, category) => sum + state.limits[category.id], 0);
  const plannedByKind = { need: 0, want: 0 };
  for (const category of CATEGORIES) plannedByKind[category.kind] += state.limits[category.id];
  const guideRows = [
    { label: 'Needs', planned: plannedByKind.need, guide: RULE_OF_THUMB.needs, color: '#4e79a7' },
    { label: 'Wants', planned: plannedByKind.want, guide: RULE_OF_THUMB.wants, color: '#b07aa1' },
    { label: 'Savings', planned: month.savedToGoals, guide: RULE_OF_THUMB.savings, color: '#2e7d4f' },
  ];

  const other = otherMonthSpend(state);
  const bodyRows = CATEGORIES.map((category) => {
    const limit = state.limits[category.id];
    const used = totals[category.id];
    const over = used > limit;
    const delta = other ? used - other.totals[category.id] : 0;
    return `<tr class="${over ? 'over' : ''}">
      <td><span class="dot" style="background:${category.color}"></span>${category.label}</td>
      <td><span class="tag">${category.kind === 'need' ? 'Need' : 'Want'}</span></td>
      <td><label class="limit-box">$<input type="number" min="0" step="10" value="${limit}" data-limit-for="${category.id}" aria-label="Monthly limit for ${category.label}"></label></td>
      <td>${money(used)}</td>
      ${other ? `<td class="delta ${delta < 0 ? 'less' : ''}">${delta === 0 ? '—' : `${delta > 0 ? '+' : '−'}${money(Math.abs(delta))}`}</td>` : ''}
      <td class="${over ? 'over-text' : ''}">${over ? `−${money(used - limit)} over` : money(limit - used)}</td>
      <td class="bar-cell">${meter(limit > 0 ? used / limit : 0, over ? '#c0392b' : category.color)}</td>
    </tr>`;
  }).join('');

  return `
  <section class="card">
    <h2>Monthly plan — set each category's limit</h2>
    <p class="lede">Set a new limit for any category and the whole plan rebalances around it. Spent figures are live from the ledger.</p>
    <div class="scroll-x">
      <table class="plan-table">
        <thead><tr><th>Category</th><th>Kind</th><th>Monthly limit</th><th>Spent</th>${other ? `<th>Vs ${other.name}</th>` : ''}<th>Remaining</th><th class="bar-cell">Progress</th></tr></thead>
        <tbody>${bodyRows}</tbody>
        <tfoot><tr><td colspan="2">Plan total</td><td>${money(planTotal)}</td><td>${money(spent)}</td>${other ? `<td>${spent - other.total === 0 ? '—' : `${spent - other.total > 0 ? '+' : '−'}${money(Math.abs(spent - other.total))}`}</td>` : ''}<td>${money(planTotal - spent)}</td><td></td></tr></tfoot>
      </table>
    </div>
    <p class="card-foot">Income is ${money(income)}; the plan leaves ${money(income - planTotal - month.savedToGoals)} unassigned after limits and the ${money(month.savedToGoals)} moved to goals.${other ? ` Against ${other.name}, spending is ${money(Math.abs(spent - other.total))} ${spent - other.total >= 0 ? 'higher' : 'lower'} overall — the “Vs ${other.name}” column shows which categories moved.` : ''}</p>
  </section>

  <section class="card">
    <h2>The 50/30/20 check</h2>
    <p class="lede">A common rule of thumb: about 50% of income on needs, 30% on wants, 20% to savings. Here is this household's plan against it.</p>
    <ul class="guide-list">
      ${guideRows.map((row) => {
        const pct = income > 0 ? (row.planned / income) * 100 : 0;
        return `<li>
          <span class="guide-head"><strong>${row.label}</strong><span>${pct.toFixed(0)}% planned · guide ${row.guide}% · ${money(row.planned)} planned of a ${money((income * row.guide) / 100)} guide</span></span>
          <span class="guide-row"><span class="guide-tag">Plan</span>${meter(pct / 100, row.color)}</span>
          <span class="guide-row"><span class="guide-tag">Guide</span>${meter(row.guide / 100, '#cbbfa9')}</span>
        </li>`;
      }).join('')}
    </ul>
    <p class="card-foot">Rent in this city keeps needs above the guide — the plan answers by holding wants to ${share(plannedByKind.want, income)} and protecting the savings transfer first.</p>
  </section>
  ${other ? `
  <section class="card">
    <h2>Two months, side by side</h2>
    <p class="lede">Every category in both sets of books — ${other.name} in tan, the month on show in its own colour. The amounts carry the scale; the bars carry the direction.</p>
    <div class="vs-list">
      ${CATEGORIES.map((category) => {
        const now = totals[category.id];
        const before = other.totals[category.id];
        const scale = Math.max(now, before, 1);
        return `<div class="vs-row">
          <span class="vs-head"><span><span class="dot" style="background:${category.color}"></span><strong>${category.label}</strong></span><span class="muted">${now >= before ? '+' : '−'}${money(Math.abs(now - before))}</span></span>
          <span class="vs-bar"><span class="vs-tag">${other.name.slice(0, 3)}</span>${meter(before / scale, '#cbbfa9')}<span class="vs-amt">${money(before)}</span></span>
          <span class="vs-bar"><span class="vs-tag">${monthHeading(state.monthKey).slice(0, 3)}</span>${meter(now / scale, category.color)}<span class="vs-amt">${money(now)}</span></span>
        </div>`;
      }).join('')}
    </div>
    <p class="card-foot">The gap between the months is mostly ${CATEGORIES.map((category) => ({ label: category.label, delta: totals[category.id] - other.totals[category.id] })).filter((row) => row.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3).map((row) => `${row.label} (+${money(row.delta)})`).join(', ')} — the story cards on the Overview name the rows behind the biggest of them.</p>
  </section>` : ''}`;
}

// ---------- Ledger ----------

export function ledgerPage(state, month) {
  const rows = ledgerRows(state, month)
    .filter((row) => state.ledgerFilter === 'all' || row.category === state.ledgerFilter)
    .filter((row) => !state.ledgerQuery
      || row.payee.toLowerCase().includes(state.ledgerQuery)
      || row.note.toLowerCase().includes(state.ledgerQuery));
  const shownTotal = rows.reduce((sum, row) => sum - row.amount, 0);
  const inMonth = state.monthKey === '2026-11';

  return `
  <section class="card">
    <h2>Ledger — every transaction this month</h2>
    <div class="ledger-bar">
      <label>Category
        <select id="ledger-filter">
          <option value="all" ${state.ledgerFilter === 'all' ? 'selected' : ''}>All categories</option>
          ${CATEGORIES.map((category) => `<option value="${category.id}" ${state.ledgerFilter === category.id ? 'selected' : ''}>${category.label}</option>`).join('')}
        </select>
      </label>
      <label>Search <input type="search" id="ledger-query" placeholder="Payee or note…" value="${state.ledgerQuery.replace(/"/g, '&quot;')}"></label>
      <span class="ledger-count">${rows.length} entries · ${money(shownTotal)} out</span>
    </div>
    <div class="scroll-x">
      <table class="ledger-table">
        <thead><tr><th>Date</th><th>Payee</th><th>Category</th><th>Note</th><th class="num">Amount</th></tr></thead>
        <tbody>
          ${rows.map((row) => `<tr>
            <td>${prettyDate(row.date)}</td>
            <td><strong>${row.payee}</strong>${row.fresh ? ' <span class="tag fresh">new</span>' : ''}</td>
            <td><span class="dot" style="background:${findCategory(row.category).color}"></span>${findCategory(row.category).label}</td>
            <td class="muted">${row.note}</td>
            <td class="num">−${money(-row.amount)}</td>
          </tr>`).join('') || '<tr><td colspan="5" class="muted">No entries match — try a different filter.</td></tr>'}
        </tbody>
      </table>
    </div>
  </section>

  <section class="card">
    <h2>Add a transaction</h2>
    <form id="add-row" class="add-grid">
      <label>Date <input type="date" name="date" required value="${inMonth ? FAMILY.today : `${state.monthKey}-15`}" min="${state.monthKey}-01" max="${state.monthKey}-28"></label>
      <label>Payee <input type="text" name="payee" required placeholder="e.g. FreshMart Groceries"></label>
      <label>Category
        <select name="category">${CATEGORIES.map((category) => `<option value="${category.id}">${category.label}</option>`).join('')}</select>
      </label>
      <label>Amount $ <input type="number" name="amount" required min="0.01" step="0.01" placeholder="0.00"></label>
      <label class="wide">Note <input type="text" name="note" placeholder="What was it for?"></label>
      <button type="submit" class="btn">Add to ledger</button>
    </form>
    <p class="card-foot" id="add-note" role="status">${state.addNote}</p>
  </section>`;
}

// ---------- Goals ----------

const GOAL_COLORS = { emergency: '#2e7d4f', lisbon: '#f28e2b', car: '#4e79a7', education: '#b07aa1' };

export function goalsPage(state, month) {
  const savedOf = (goal) => goal.saved + (state.goalBoost[goal.id] ?? 0);
  const totalSaved = GOALS.reduce((sum, goal) => sum + savedOf(goal), 0);
  const totalTarget = GOALS.reduce((sum, goal) => sum + goal.target, 0);
  const monthlyTotal = GOALS.reduce((sum, goal) => sum + goal.monthly, 0);

  // What-if: trim one category by a percentage and send the freed
  // money to one goal. Every figure is the live books — the category's
  // spend in the month on show, the goal's real distance to target.
  const wi = state.whatIf ?? { category: 'dining', pct: 20, goal: 'lisbon' };
  const wiTotals = spentPerCategory(state, month);
  const wiFreed = (wiTotals[wi.category] ?? 0) * (wi.pct / 100);
  const wiGoal = GOALS.find((goal) => goal.id === wi.goal) ?? GOALS[0];
  const wiToGo = Math.max(0, wiGoal.target - savedOf(wiGoal));
  const wiMonthsNow = wiToGo > 0 ? Math.ceil(wiToGo / wiGoal.monthly) : 0;
  const wiMonthsNew = wiToGo > 0 ? Math.ceil(wiToGo / (wiGoal.monthly + wiFreed)) : 0;

  // Sinking funds: annual bills paid monthly. The first set-aside is
  // the month after the family's today; a fund is on track when what
  // is saved plus the set-asides still to come cover the annual bill.
  const [todayYear, todayMon] = FAMILY.today.split('-').map(Number);
  const firstSetAside = todayYear * 12 + todayMon + 1;
  const funds = SINKING_FUNDS.map((fund) => {
    const [dueYear, dueMon] = fund.due.split('-').map(Number);
    const monthsLeft = dueYear * 12 + dueMon - firstSetAside;
    const monthly = fund.annual / 12;
    const covered = fund.saved + monthly * monthsLeft;
    return { ...fund, monthly, monthsLeft, onTrack: covered >= fund.annual - 0.001 };
  });
  const fundsAnnual = funds.reduce((sum, fund) => sum + fund.annual, 0);
  const fundsMonthly = funds.reduce((sum, fund) => sum + fund.monthly, 0);
  const kidsSpent = wiTotals.kids ?? 0;
  const monthSpent = spentTotal(state, month);

  return `
  <section class="kpis">
    <article class="kpi"><span class="kpi-label">Saved across goals</span><strong>${money(totalSaved)}</strong><span class="kpi-note">of ${money(totalTarget)} in total</span></article>
    <article class="kpi"><span class="kpi-label">Planned each month</span><strong>${money(monthlyTotal)}</strong><span class="kpi-note">Moved on payday, before spending</span></article>
    <article class="kpi accent"><span class="kpi-label">Overall progress</span><strong>${share(totalSaved, totalTarget)}</strong><span class="kpi-note">Four goals, one habit</span></article>
  </section>

  <section class="goal-grid">
    ${GOALS.map((goal) => {
      const saved = savedOf(goal);
      const toGo = Math.max(0, goal.target - saved);
      const months = toGo > 0 ? Math.ceil(toGo / goal.monthly) : 0;
      return `<article class="card goal-card">
        <div class="goal-head">${ring(saved / goal.target, GOAL_COLORS[goal.id])}
          <div><h2>${goal.name}</h2><p class="muted">${goal.note}</p></div>
        </div>
        <dl class="goal-stats">
          <div><dt>Saved</dt><dd>${money(saved)}</dd></div>
          <div><dt>Target</dt><dd>${money(goal.target)}</dd></div>
          <div><dt>To go</dt><dd>${toGo > 0 ? money(toGo) : 'Funded'}</dd></div>
          <div><dt>Monthly</dt><dd>${money(goal.monthly)}</dd></div>
        </dl>
        <p class="goal-eta">${toGo > 0 ? `On track to finish in about ${months} month${months === 1 ? '' : 's'} at the planned pace.` : 'Fully funded — well done.'}</p>
        <div class="goal-buttons">
          <button type="button" class="btn small" data-goal-boost="${goal.id}" data-amount="25">+ $25</button>
          <button type="button" class="btn small" data-goal-boost="${goal.id}" data-amount="50">+ $50</button>
          <button type="button" class="btn small" data-goal-boost="${goal.id}" data-amount="100">+ $100</button>
        </div>
      </article>`;
    }).join('')}
  </section>

  <section class="card">
    <h2>What if we trimmed one thing?</h2>
    <p class="lede">Pick a category and a trim, pick the goal the freed money would go to, and the finish line moves — the arithmetic is the live books, not a brochure.</p>
    <div class="whatif-controls">
      <label>Trim
        <select data-whatif="category">
          ${CATEGORIES.map((category) => `<option value="${category.id}" ${wi.category === category.id ? 'selected' : ''}>${category.label}</option>`).join('')}
        </select>
      </label>
      <label>By <span id="whatif-pct-label">${wi.pct}%</span>
        <input type="range" min="5" max="50" step="5" value="${wi.pct}" data-whatif="pct" aria-label="Trim percent">
      </label>
      <label>Send the freed money to
        <select data-whatif="goal">
          ${GOALS.map((goal) => `<option value="${goal.id}" ${wi.goal === goal.id ? 'selected' : ''}>${goal.name}</option>`).join('')}
        </select>
      </label>
    </div>
    ${wiToGo > 0 ? `<p class="whatif-verdict">Trimming <strong>${findCategory(wi.category).label}</strong> by ${wi.pct}% frees <strong>${money(wiFreed)} a month</strong> at ${monthHeading(state.monthKey).split(' ')[0]}'s pace. Sent to <strong>${wiGoal.name}</strong>, the goal lands in <strong>${monthPlus(FAMILY.today.slice(0, 7), wiMonthsNew)}</strong> instead of ${monthPlus(FAMILY.today.slice(0, 7), wiMonthsNow)}${wiMonthsNew < wiMonthsNow ? ` — <strong>${wiMonthsNow - wiMonthsNew} month${wiMonthsNow - wiMonthsNew === 1 ? '' : 's'} sooner</strong>` : ''}.</p>`
    : `<p class="whatif-verdict"><strong>${wiGoal.name}</strong> is already funded — pick another goal and watch its date move.</p>`}
  </section>

  <section class="card">
    <h2>The once-a-year bills, paid monthly</h2>
    <p class="lede">${money(fundsAnnual)} of this family's bills arrive once a year, in a lump. They are paid monthly instead: ${money(fundsMonthly)} is set aside on payday for the four funds below, so no single month ever meets a whole annual bill. The set-asides live inside the month's unallocated buffer on the Overview — spoken for before the month begins, which is the entire trick.</p>
    <ul class="fund-list">
      ${funds.map((fund) => `<li>
        <span class="fund-head"><strong>${fund.name}</strong><span>${money(fund.annual)} a year · due ${monthHeading(fund.due)}</span></span>
        <span class="muted fund-note">${fund.note}</span>
        ${meter(fund.saved / fund.annual, '#2e7d4f')}
        <span class="fund-figures"><span>${money(fund.saved)} put by</span><span>${money(fund.monthly)} a month</span><span class="${fund.onTrack ? 'fund-ok' : 'fund-short'}">${fund.onTrack ? 'On track — covered before it lands' : `${money(fund.annual - (fund.saved + fund.monthly * fund.monthsLeft))} short at this pace`}</span></span>
      </li>`).join('')}
    </ul>
    <p class="card-foot">For scale: Kids &amp; school alone took ${money(kidsSpent)} of ${monthHeading(state.monthKey).split(' ')[0]}'s ${money(monthSpent)} spending (${share(kidsSpent, monthSpent)}) — the education goal above and funds like these are how the family stays ahead of bills that size instead of meeting them in a panic.</p>
  </section>

  <section class="card">
    <h2>How the goals get paid</h2>
    <p class="lede">On the 1st, right after Daniel's salary lands, the four transfers leave the checking account together — ${money(monthlyTotal)} in all. What is left is what the month has to live on, which is why the budget on the Budget page never counts money that is already spoken for. Extra one-off additions, like the buttons on each goal above, come out of the month's “Left to allocate” buffer on the Overview.</p>
  </section>`;
}

// ---------- Bills ----------

export function billsPage(state) {
  const withState = BILLS.map((bill) => ({ ...bill, settled: state.paidBills[bill.id] }));
  const open = withState.filter((bill) => !bill.settled).sort((a, b) => (a.due < b.due ? -1 : 1));
  const settled = withState.filter((bill) => bill.settled);
  const openTotal = open.reduce((sum, bill) => sum + bill.amount, 0);
  const week = open.filter((bill) => bill.due <= '2026-12-03');
  const settledTotal = settled.reduce((sum, bill) => sum + bill.amount, 0);

  const row = (bill) => {
    const gap = dueGap(bill);
    const soon = !bill.settled && gap <= 3;
    return `
    <li class="bill-row ${bill.settled ? 'settled' : ''} ${soon ? (gap < 0 ? 'overdue' : 'due-soon') : ''}">
      <span class="bill-info">
        <strong>${bill.name}</strong>
        <span class="muted">${soon ? `<span class="tag warn">${gap < 0 ? 'Overdue' : 'Due soon'}</span> ` : ''}${prettyDate(bill.due)} · ${bill.settled ? 'Paid this cycle' : dueText(FAMILY.today, bill.due)}${bill.autopay ? ' · autopay on' : ' · manual payment'}</span>
      </span>
      <strong class="bill-amount">${money(bill.amount)}</strong>
      <button type="button" class="btn small ${bill.settled ? 'ghost' : ''}" data-bill-flip="${bill.id}">${bill.settled ? 'Mark unpaid' : 'Mark paid'}</button>
    </li>`;
  };

  return `
  <section class="kpis">
    <article class="kpi"><span class="kpi-label">Still to pay</span><strong>${money(openTotal)}</strong><span class="kpi-note">${open.length} bills open</span></article>
    <article class="kpi"><span class="kpi-label">Due in the next 7 days</span><strong>${money(week.reduce((sum, bill) => sum + bill.amount, 0))}</strong><span class="kpi-note">${week.length} bills, rent included</span></article>
    <article class="kpi accent"><span class="kpi-label">Paid this cycle</span><strong>${money(settledTotal)}</strong><span class="kpi-note">${settled.length} settled</span></article>
  </section>

  <section class="card">
    <h2>Coming up</h2>
    <ul class="bill-list">${open.map(row).join('') || '<li class="muted">Everything is settled. Nothing is due.</li>'}</ul>
  </section>

  <section class="card">
    <h2>Settled this cycle</h2>
    <ul class="bill-list">${settled.map(row).join('') || '<li class="muted">Nothing marked paid yet.</li>'}</ul>
    <p class="card-foot">Autopay bills are marked paid here once the charge lands; manual ones — rent and water — when the family sends them. The Overview's “Coming out next” list follows these buttons.</p>
  </section>`;
}
