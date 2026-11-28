// data.js — the Alvarez family's books, kept as plain exported data.
//
// Two earners, two kids, one home. October and November 2026 are both
// written out in full so the month switcher always has real books to
// show. Nothing anywhere on the site is a hard-coded total: each page
// adds these rows up for itself, which is why editing a budget limit,
// adding a transaction or paying a bill moves every figure at once.
//
// All amounts are US dollars. Category `kind` ("need" / "want") feeds
// the 50/30/20 comparison on the Budget page. `today` is fixed on
// purpose so the bill countdowns read identically on every visit.

export const FAMILY = {
  name: 'The Alvarez Household',
  members: 'Maya, Daniel, Sofia (9) and Leo (6)',
  today: '2026-11-26',
  currency: 'All figures in US dollars',
};

export const CATEGORIES = [
  { id: 'housing',   label: 'Housing & rent',    kind: 'need', color: '#4e79a7' },
  { id: 'groceries', label: 'Groceries',         kind: 'need', color: '#59a14f' },
  { id: 'utilities', label: 'Utilities & phone', kind: 'need', color: '#e15759' },
  { id: 'transport', label: 'Transport & fuel',  kind: 'need', color: '#f28e2b' },
  { id: 'health',    label: 'Health & pharmacy', kind: 'need', color: '#76b7b2' },
  { id: 'kids',      label: 'Kids & school',     kind: 'need', color: '#edc948' },
  { id: 'dining',    label: 'Dining out',        kind: 'want', color: '#ff9da7' },
  { id: 'fun',       label: 'Fun & streaming',   kind: 'want', color: '#b07aa1' },
  { id: 'home',      label: 'Home & personal',   kind: 'want', color: '#9c755f' },
];

export function findCategory(id) {
  return CATEGORIES.find((entry) => entry.id === id);
}

// A month: money in, the limit and the actual spend per category (the
// spend lives in `transactions`; the limits live in `budgets`), and how
// much was moved into the savings goals before anything else happened.
export const MONTHS = {
  '2026-11': {
    income: [
      { source: 'Daniel — teaching salary', amount: 3720, day: '2026-11-01' },
      { source: 'Maya — nursing salary', amount: 2980, day: '2026-11-15' },
      { source: 'Daniel — evening tutoring', amount: 240, day: '2026-11-20' },
    ],
    budgets: {
      housing: 1850, groceries: 780, utilities: 310, transport: 420,
      health: 240, kids: 380, dining: 260, fun: 180, home: 300,
    },
    savedToGoals: 1250,
    transactions: [
      { date: '2026-11-01', payee: 'Maple Court Properties', category: 'housing', amount: -1850, note: 'November rent' },
      { date: '2026-11-02', payee: 'FreshMart Groceries', category: 'groceries', amount: -132.4, note: 'Weekly shop' },
      { date: '2026-11-03', payee: 'City Power & Light', category: 'utilities', amount: -96.2, note: 'Electric bill' },
      { date: '2026-11-04', payee: 'Shell — Route 9', category: 'transport', amount: -48.6, note: 'Fuel' },
      { date: '2026-11-05', payee: 'Riverside Pharmacy', category: 'health', amount: -36.75, note: 'Prescriptions' },
      { date: '2026-11-06', payee: 'Noodle House', category: 'dining', amount: -54.2, note: 'Family dinner' },
      { date: '2026-11-07', payee: 'FreshMart Groceries', category: 'groceries', amount: -118.9, note: 'Weekly shop' },
      { date: '2026-11-08', payee: 'Streamly + MusicBox', category: 'fun', amount: -27.98, note: 'Subscriptions' },
      { date: '2026-11-09', payee: 'Metro Transit', category: 'transport', amount: -60, note: 'Two monthly passes' },
      { date: '2026-11-10', payee: 'BrightStart School', category: 'kids', amount: -145, note: 'After-school clubs' },
      { date: '2026-11-11', payee: 'AquaPure Water', category: 'utilities', amount: -47.3, note: 'Water bill' },
      { date: '2026-11-12', payee: 'FreshMart Groceries', category: 'groceries', amount: -141.25, note: 'Weekly shop' },
      { date: '2026-11-13', payee: 'Cinema Paradiso', category: 'fun', amount: -42, note: 'Movie night, four tickets' },
      { date: '2026-11-14', payee: 'Tire & Lube Center', category: 'transport', amount: -189.5, note: 'Winter tires fitted' },
      { date: '2026-11-15', payee: 'Burger Barn', category: 'dining', amount: -38.6, note: 'Lunch after the game' },
      { date: '2026-11-16', payee: 'Northgate Dental', category: 'health', amount: -95, note: 'Check-ups for the kids' },
      { date: '2026-11-17', payee: 'FreshMart Groceries', category: 'groceries', amount: -126.8, note: 'Weekly shop' },
      { date: '2026-11-18', payee: 'BookNest', category: 'kids', amount: -64.5, note: 'School books & supplies' },
      { date: '2026-11-19', payee: 'Hearth & Home Store', category: 'home', amount: -88.35, note: 'Blankets and kitchen things' },
      { date: '2026-11-20', payee: 'Sushi Go', category: 'dining', amount: -72.4, note: 'Date night' },
      { date: '2026-11-21', payee: 'FreshMart Groceries', category: 'groceries', amount: -122.65, note: 'Weekly shop' },
      { date: '2026-11-22', payee: 'City Power & Light', category: 'utilities', amount: -82.55, note: 'Gas heating' },
      { date: '2026-11-23', payee: 'PlayWorld Toys', category: 'fun', amount: -126.3, note: "Leo's birthday present" },
      { date: '2026-11-24', payee: 'Shell — Route 9', category: 'transport', amount: -57.9, note: 'Fuel' },
      { date: '2026-11-25', payee: 'Cut & Co. Salon', category: 'home', amount: -45, note: 'Haircuts' },
    ],
  },
  '2026-10': {
    income: [
      { source: 'Daniel — teaching salary', amount: 3720, day: '2026-10-01' },
      { source: 'Maya — nursing salary', amount: 2980, day: '2026-10-15' },
      { source: 'Daniel — evening tutoring', amount: 180, day: '2026-10-21' },
    ],
    budgets: {
      housing: 1850, groceries: 760, utilities: 300, transport: 400,
      health: 240, kids: 360, dining: 240, fun: 180, home: 280,
    },
    savedToGoals: 1100,
    transactions: [
      { date: '2026-10-01', payee: 'Maple Court Properties', category: 'housing', amount: -1850, note: 'October rent' },
      { date: '2026-10-03', payee: 'FreshMart Groceries', category: 'groceries', amount: -128.2, note: 'Weekly shop' },
      { date: '2026-10-05', payee: 'City Power & Light', category: 'utilities', amount: -88.4, note: 'Electric bill' },
      { date: '2026-10-07', payee: 'Shell — Route 9', category: 'transport', amount: -52.3, note: 'Fuel' },
      { date: '2026-10-09', payee: 'FreshMart Groceries', category: 'groceries', amount: -139.6, note: 'Weekly shop' },
      { date: '2026-10-11', payee: 'Pasta Pronto', category: 'dining', amount: -61.8, note: 'Family dinner' },
      { date: '2026-10-13', payee: 'Metro Transit', category: 'transport', amount: -60, note: 'Two monthly passes' },
      { date: '2026-10-15', payee: 'BrightStart School', category: 'kids', amount: -160, note: 'Term fees' },
      { date: '2026-10-17', payee: 'FreshMart Groceries', category: 'groceries', amount: -121.45, note: 'Weekly shop' },
      { date: '2026-10-19', payee: 'AquaPure Water', category: 'utilities', amount: -44.9, note: 'Water bill' },
      { date: '2026-10-21', payee: 'Riverside Pharmacy', category: 'health', amount: -28.4, note: 'Prescriptions' },
      { date: '2026-10-23', payee: 'FreshMart Groceries', category: 'groceries', amount: -133.75, note: 'Weekly shop' },
      { date: '2026-10-24', payee: 'Harvest Fair', category: 'fun', amount: -58, note: 'Pumpkin patch day out' },
      { date: '2026-10-26', payee: 'Hearth & Home Store', category: 'home', amount: -112.2, note: 'Coats for the kids' },
      { date: '2026-10-28', payee: 'City Power & Light', category: 'utilities', amount: -79.65, note: 'Gas heating' },
      { date: '2026-10-30', payee: 'Taco Truck Luna', category: 'dining', amount: -44.25, note: 'Halloween night tacos' },
      { date: '2026-10-31', payee: 'Party City', category: 'fun', amount: -63.5, note: 'Costumes' },
    ],
  },
};

// Recurring bills with their next due date. `paid` is the state for the
// current cycle; the Bills page flips it and the totals everywhere
// (including the Overview's "coming out next" list) follow along.
export const BILLS = [
  { id: 'rent',      name: 'Rent — Maple Court',            amount: 1850, due: '2026-12-01', autopay: false, paid: false, category: 'housing' },
  { id: 'electric',  name: 'Electric — City Power & Light', amount: 96,   due: '2026-11-28', autopay: true,  paid: false, category: 'utilities' },
  { id: 'phone',     name: 'Phones — BrightMobile (2 lines)', amount: 58, due: '2026-11-27', autopay: true,  paid: false, category: 'utilities' },
  { id: 'internet',  name: 'Internet — FiberNest 300',      amount: 65,   due: '2026-12-01', autopay: true,  paid: false, category: 'utilities' },
  { id: 'water',     name: 'Water — AquaPure',              amount: 48,   due: '2026-12-03', autopay: false, paid: false, category: 'utilities' },
  { id: 'insurance', name: 'Car insurance — SafeRoad',      amount: 142,  due: '2026-12-06', autopay: true,  paid: false, category: 'transport' },
  { id: 'streaming', name: 'Streaming bundle',              amount: 28,   due: '2026-12-08', autopay: true,  paid: false, category: 'fun' },
  { id: 'gym',       name: 'Gym — FitCorner (Maya)',        amount: 39,   due: '2026-11-24', autopay: true,  paid: true,  category: 'health' },
];

// Savings goals: what each is for, where it stands, and the planned
// monthly contribution the Goals page projects finish dates from.
export const GOALS = [
  {
    id: 'emergency', name: 'Emergency fund', target: 10000, saved: 6420, monthly: 500,
    note: 'Six months of essentials, held in a separate savings account.',
  },
  {
    id: 'lisbon', name: 'Family trip to Lisbon', target: 3200, saved: 1940, monthly: 300,
    note: 'Flights and a week near the sea, planned for July 2027.',
  },
  {
    id: 'car', name: 'Next car fund', target: 8500, saved: 2275, monthly: 250,
    note: 'The current car is at 118,000 miles; replacing it in 2028.',
  },
  {
    id: 'education', name: "Kids' education", target: 15000, saved: 4810, monthly: 200,
    note: 'A head start for Sofia and Leo, whatever they choose later.',
  },
];

// Bills that arrive once a year, paid monthly instead: each has an
// annual amount, the month it falls due and what the family has put
// by so far. The monthly set-aside is never stored — the Goals page
// divides the annual amount by twelve — and every fund here is sized
// so the set-asides that remain before the due month land exactly on
// the annual amount. These are standing balances, like the goals'
// saved figures, not rows in either month's ledger.
export const SINKING_FUNDS = [
  {
    id: 'school-year', name: 'School year costs', annual: 900, due: '2027-09', saved: 225,
    note: 'Fees, books and uniforms for BrightStart — the year starts in September and the bill lands all at once.',
  },
  {
    id: 'holidays', name: 'Christmas & family birthdays', annual: 720, due: '2027-12', saved: 0,
    note: 'A new fund, started this December, so next December is already paid for when it arrives.',
  },
  {
    id: 'contents', name: 'Home contents insurance', annual: 360, due: '2027-08', saved: 120,
    note: 'One annual premium in August instead of monthly instalments with fees on top.',
  },
  {
    id: 'car-reg', name: 'Car registration & inspection', annual: 240, due: '2027-03', saved: 180,
    note: 'Due every March; the winter tires were the last car surprise this family intends to have.',
  },
];

// The rule of thumb the Budget page holds the plan up against.
export const RULE_OF_THUMB = { needs: 50, wants: 30, savings: 20 };
