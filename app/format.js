// format.js — display helpers shared by all five views.
//
// Money is stored as plain dollar floats in data.js and only rounded
// here, at the moment it is printed. Dates travel as "YYYY-MM-DD"
// strings; every helper below works in UTC so a date never shifts a
// day because of the reader's timezone.

export function money(amount, showCents = false) {
  const value = showCents ? amount : Math.round(amount);
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(showCents ? 2 : 0);
  const [whole, fraction] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const body = showCents ? `$${grouped}.${fraction}` : `$${grouped}`;
  return negative ? `-${body}` : body;
}

export function share(part, whole, digits = 0) {
  if (!whole) return '0%';
  return `${((part / whole) * 100).toFixed(digits)}%`;
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = MONTHS_LONG.map((name) => name.slice(0, 3));
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseIso(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

// "2026-11-04" -> "Wed, Nov 4"
export function prettyDate(iso) {
  const { year, month, day } = parseIso(iso);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${MONTHS_SHORT[month - 1]} ${day}`;
}

// "2026-11" -> "November 2026"
export function monthHeading(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return `${MONTHS_LONG[month - 1]} ${year}`;
}

function dayNumber(iso) {
  const { year, month, day } = parseIso(iso);
  return Date.UTC(year, month - 1, day) / 86400000;
}

// Human countdown for a due date, relative to the family's "today".
export function dueText(todayIso, dueIso) {
  const gap = Math.round(dayNumber(dueIso) - dayNumber(todayIso));
  if (gap < 0) return `${-gap} day${gap === -1 ? '' : 's'} overdue`;
  if (gap === 0) return 'Due today';
  if (gap === 1) return 'Due tomorrow';
  return `Due in ${gap} days`;
}
