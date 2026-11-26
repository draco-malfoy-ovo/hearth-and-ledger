// main.js — Hearth & Ledger's wiring.
//
// One state object holds everything the family can change during a
// visit: the month on show, that month's edited limits, transactions
// added by hand, goal top-ups and bills flipped to paid. A change
// re-renders the current page from data.js, so the five pages can
// never disagree with one another.

import { BILLS, MONTHS } from './data.js';
import { monthHeading } from './format.js';
import { billsPage, budgetPage, goalsPage, ledgerPage, overviewPage } from './views.js';

const ADD_HINT = 'New entries join the ledger at once and count toward this month’s totals.';

const state = {
  monthKey: '2026-11',
  limits: {},
  extraRows: [],
  goalBoost: {},
  paidBills: {},
  ledgerFilter: 'all',
  ledgerQuery: '',
  addNote: ADD_HINT,
};

// Each month keeps its own set of limits, copied from the plan in
// data.js so the originals stay untouched while the family edits.
for (const key of Object.keys(MONTHS)) state.limits[key] = { ...MONTHS[key].budgets };
for (const bill of BILLS) state.paidBills[bill.id] = bill.paid;

const PAGES = {
  '/': { heading: 'Overview', page: overviewPage },
  '/budget': { heading: 'Budget', page: budgetPage },
  '/ledger': { heading: 'Ledger', page: ledgerPage },
  '/goals': { heading: 'Goals', page: goalsPage },
  '/bills': { heading: 'Bills & reminders', page: billsPage },
};

function routeNow() {
  const hash = window.location.hash.replace(/^#/, '');
  return PAGES[hash] ? hash : '/';
}

function paint() {
  const route = PAGES[routeNow()];
  const month = MONTHS[state.monthKey];
  const pageState = { ...state, limits: state.limits[state.monthKey] };
  document.getElementById('view').innerHTML = route.page(pageState, month);
  document.getElementById('page-title').textContent = route.heading;
  document.getElementById('month-name').textContent = monthHeading(state.monthKey);
  for (const link of document.querySelectorAll('[data-nav]')) {
    link.classList.toggle('active', link.getAttribute('href') === `#${routeNow()}`);
  }
}

function moveMonth(step) {
  const keys = Object.keys(MONTHS).sort();
  const next = keys[keys.indexOf(state.monthKey) + step];
  if (!next) return;
  state.monthKey = next;
  state.addNote = ADD_HINT;
  paint();
}

// The views rebuild their controls on every render, so all listeners
// are delegated to the document and read data-* hooks instead.
document.addEventListener('input', (event) => {
  if (event.target.id === 'ledger-query') {
    state.ledgerQuery = event.target.value.toLowerCase();
    paint();
    const box = document.getElementById('ledger-query');
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'ledger-filter') {
    state.ledgerFilter = event.target.value;
    paint();
    return;
  }
  // Budget limits commit on change — when the field loses focus or
  // Enter is pressed — and the whole plan then rebalances at once.
  // (Listening on 'input' instead would rebuild the field under the
  // family's fingers on every digit, and number fields refuse the
  // selection calls that focus-restore would need.)
  const limit = event.target.closest('[data-limit-for]');
  if (limit) {
    const value = Number(limit.value);
    if (Number.isFinite(value) && value >= 0) {
      state.limits[state.monthKey][limit.dataset.limitFor] = value;
      paint();
    }
  }
});

document.addEventListener('click', (event) => {
  const boost = event.target.closest('[data-goal-boost]');
  if (boost) {
    const id = boost.dataset.goalBoost;
    state.goalBoost[id] = (state.goalBoost[id] ?? 0) + Number(boost.dataset.amount);
    paint();
    return;
  }
  const flip = event.target.closest('[data-bill-flip]');
  if (flip) {
    const id = flip.dataset.billFlip;
    state.paidBills[id] = !state.paidBills[id];
    paint();
    return;
  }
  if (event.target.id === 'month-back') moveMonth(-1);
  if (event.target.id === 'month-fwd') moveMonth(1);
});

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'add-row') return;
  event.preventDefault();
  const form = new FormData(event.target);
  const payee = String(form.get('payee') ?? '').trim();
  const amount = Number(form.get('amount'));
  if (!payee || !Number.isFinite(amount) || amount <= 0) return;
  state.extraRows.push({
    month: state.monthKey,
    date: String(form.get('date')),
    payee,
    category: String(form.get('category')),
    amount: -amount,
    note: String(form.get('note') ?? '').trim() || 'Added by hand',
  });
  state.addNote = `Added ${payee} to the ${monthHeading(state.monthKey)} ledger. The overview and budget now include it.`;
  paint();
});

window.addEventListener('hashchange', paint);
paint();
