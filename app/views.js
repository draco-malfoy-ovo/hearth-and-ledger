// views.js — the five pages, one function each.
//
// Every view takes the shared state (see main.js) plus the month on
// show, and returns an HTML string. No figure is stored anywhere: each
// number below is summed from data.js at render time, so a change made
// on any page — a new limit, a new transaction, a paid bill, a goal
// top-up — shows up on all the others the moment it happens.

import { BILLS, CATEGORIES, FAMILY, GOALS, MONTHS, RULE_OF_THUMB, findCategory } from './data.js';
import { donut, meter, ring } from './charts.js';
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

function healthRow(category, spent, limit) {
  const over = spent > limit;
  return `
    <li class="health-row ${over ? 'over' : ''}">
      <span class="health-head">
        <span class="dot" style="background:${category.color}"></span>
        <span class="health-name">${category.label}</span>
        <span class="health-figures">${money(spent)} <span class="muted">of ${money(limit)}</span></span>
      </span>
      ${meter(limit > 0 ? spent / limit : 0, over ? '#c0392b' : category.color)}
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

  return `
  <section class="kpis">
    <article class="kpi"><span class="kpi-label">Income</span><strong>${money(income)}</strong><span class="kpi-note">${month.income.length} payments in</span></article>
    <article class="kpi"><span class="kpi-label">Spent</span><strong>${money(spent)}</strong><span class="kpi-note">${share(spent, income)} of income</span></article>
    <article class="kpi"><span class="kpi-label">Moved to goals</span><strong>${money(saved)}</strong><span class="kpi-note">${share(saved, income)} of income saved</span></article>
    <article class="kpi accent"><span class="kpi-label">Left to allocate</span><strong>${money(income - spent - saved)}</strong><span class="kpi-note">Buffer after spending &amp; saving</span></article>
  </section>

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
  </section>`;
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
  </section>`;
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

export function goalsPage(state) {
  const savedOf = (goal) => goal.saved + (state.goalBoost[goal.id] ?? 0);
  const totalSaved = GOALS.reduce((sum, goal) => sum + savedOf(goal), 0);
  const totalTarget = GOALS.reduce((sum, goal) => sum + goal.target, 0);
  const monthlyTotal = GOALS.reduce((sum, goal) => sum + goal.monthly, 0);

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

  const row = (bill) => `
    <li class="bill-row ${bill.settled ? 'settled' : ''}">
      <span class="bill-info">
        <strong>${bill.name}</strong>
        <span class="muted">${prettyDate(bill.due)} · ${bill.settled ? 'Paid this cycle' : dueText(FAMILY.today, bill.due)}${bill.autopay ? ' · autopay on' : ' · manual payment'}</span>
      </span>
      <strong class="bill-amount">${money(bill.amount)}</strong>
      <button type="button" class="btn small ${bill.settled ? 'ghost' : ''}" data-bill-flip="${bill.id}">${bill.settled ? 'Mark unpaid' : 'Mark paid'}</button>
    </li>`;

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
