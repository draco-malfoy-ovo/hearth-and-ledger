// main.js — Hearth & Ledger's wiring.
//
// One state object holds everything the family can change: the month
// on show, that month's edited limits, transactions added by hand,
// goal top-ups and bills flipped to paid. A change re-renders the
// current page from data.js, so the five pages can never disagree
// with one another — and the state is kept in localStorage, so the
// family's edits are still there after a refresh.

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
  // The Goals page's what-if controls: a view setting, not book data,
  // so it is deliberately outside the archived books below.
  whatIf: { category: 'dining', pct: 20, goal: 'lisbon' },
};

// The books exactly as data.js prints them: each month keeps its own
// set of limits, copied from the plan so the originals stay untouched
// while the family edits, and every bill starts at its printed flag.
// A first visit starts here, and so does the footer's reset link.
function bookState() {
  const limits = {};
  for (const key of Object.keys(MONTHS)) limits[key] = { ...MONTHS[key].budgets };
  const paidBills = {};
  for (const bill of BILLS) paidBills[bill.id] = bill.paid;
  return { monthKey: '2026-11', limits, extraRows: [], goalBoost: {}, paidBills };
}

Object.assign(state, bookState());

// The family's edits are archived in the browser itself: the state
// is written back on every render and read again on load, so paying
// a bill or raising a limit survives a refresh. The archive carries
// a version, so a future change of shape can simply ignore archives
// written by this one. Storage can also be missing or refuse —
// private windows, locked-down browsers — so every touch is wrapped
// and the site then just runs from memory, as it did before.
const STORE_KEY = 'hearth-ledger-books';
const STORE_VERSION = 1;

function saveBooks() {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({
      v: STORE_VERSION,
      monthKey: state.monthKey,
      limits: state.limits,
      extraRows: state.extraRows,
      goalBoost: state.goalBoost,
      paidBills: state.paidBills,
    }));
  } catch {
    // Nowhere to write to; this visit simply forgets on refresh.
  }
}

function loadBooks() {
  let saved;
  try {
    saved = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? 'null');
  } catch {
    return;
  }
  if (!saved || saved.v !== STORE_VERSION) return;
  // The archive is only trusted where its shape matches the books:
  // known months and categories, plain numbers and plain flags.
  if (saved.limits && typeof saved.limits === 'object') {
    for (const key of Object.keys(MONTHS)) {
      const monthLimits = saved.limits[key];
      if (!monthLimits || typeof monthLimits !== 'object') continue;
      for (const id of Object.keys(state.limits[key])) {
        const value = monthLimits[id];
        if (Number.isFinite(value) && value >= 0) state.limits[key][id] = value;
      }
    }
  }
  if (Array.isArray(saved.extraRows)) {
    state.extraRows = saved.extraRows.filter((row) => row
      && Object.hasOwn(MONTHS, row.month)
      && typeof row.date === 'string'
      && typeof row.payee === 'string'
      && typeof row.category === 'string'
      && typeof row.note === 'string'
      && Number.isFinite(row.amount));
  }
  if (saved.goalBoost && typeof saved.goalBoost === 'object') {
    for (const [id, value] of Object.entries(saved.goalBoost)) {
      if (Number.isFinite(value) && value > 0) state.goalBoost[id] = value;
    }
  }
  if (saved.paidBills && typeof saved.paidBills === 'object') {
    for (const bill of BILLS) {
      if (typeof saved.paidBills[bill.id] === 'boolean') state.paidBills[bill.id] = saved.paidBills[bill.id];
    }
  }
  if (Object.hasOwn(MONTHS, saved.monthKey)) state.monthKey = saved.monthKey;
}

loadBooks();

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
  // Every change funnels through paint(), so archiving here — after
  // the render — catches each edit, however it was made.
  saveBooks();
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
  // The what-if slider's percent label follows the drag live; the
  // verdict itself repaints on release, through the change handler.
  if (event.target.dataset?.whatif === 'pct') {
    const label = document.getElementById('whatif-pct-label');
    if (label) label.textContent = `${event.target.value}%`;
    return;
  }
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
    return;
  }
  // The what-if controls on the Goals page: selects and the trim
  // slider (which commits on release, like the limit fields).
  const whatIf = event.target.closest('[data-whatif]');
  if (whatIf) {
    const key = whatIf.dataset.whatif;
    state.whatIf[key] = key === 'pct' ? Number(whatIf.value) : whatIf.value;
    paint();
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
  if (event.target.id === 'reset-books') {
    // Back to the books as printed: drop the archive and rebuild the
    // state from data.js. (paint() then archives the fresh books,
    // which is the same thing a first visit would see.)
    try {
      window.localStorage.removeItem(STORE_KEY);
    } catch {
      // Nothing to clear where storage itself is unavailable.
    }
    Object.assign(state, bookState());
    state.addNote = ADD_HINT;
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
