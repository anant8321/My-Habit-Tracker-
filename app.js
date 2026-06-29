/**
 * app.js — Global state, constants, and pure helper functions.
 *
 * Loaded first. Every other module reads globals defined here.
 * Rule: never reassign S itself — mutate its properties in place
 * so all modules always share the same object reference.
 */

// ── Time reference ───────────────────────────────────────────
const NOW = new Date();

// ── Application state ────────────────────────────────────────
const S = {
  year:    NOW.getFullYear(),
  month:   NOW.getMonth(),   // 0-indexed
  habits:  [],               // string[]
  checks:  {},               // "y-m-habitIdx-day" → true
  mGoals:  {},               // "m|y-m"            → [{text, done}]
  wGoals:  {}               // "w|y-m-wk"         → [{text, done}]  
};

// ── Lookup tables ────────────────────────────────────────────
const MN = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const DN = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

/**
 * Week colour tokens.
 * l = light cell bg  |  m = mid band / header  |  b = bar fill  |  t = text
 */
const WK = {
  1: { l:'#dbeafe', m:'#93c5fd', b:'#3b82f6', t:'#1e40af' },
  2: { l:'#fce7f3', m:'#f9a8d4', b:'#ec4899', t:'#9d174d' },
  3: { l:'#fef9c3', m:'#fde047', b:'#eab308', t:'#854d0e' },
  4: { l:'#dcfce7', m:'#86efac', b:'#22c55e', t:'#166534' },
  5: { l:'#ede9fe', m:'#c4b5fd', b:'#8b5cf6', t:'#4c1d95' },
};

// ── Date helpers ─────────────────────────────────────────────
/** Total days in a given month (1-indexed month not needed — uses y/m). */
const dim   = (y, m) => new Date(y, m + 1, 0).getDate();

/** Short day-of-week name for a given date. */
const dname = (y, m, d) => DN[new Date(y, m, d).getDay()];

/** Which week band (1–5) a day falls into: ceil(day / 7). */
const wkof  = d => Math.ceil(d / 7);

// ── State key builders ───────────────────────────────────────
const mkey  = ()       => `${S.year}-${S.month}`;
const ckkey = (hi, d)  => `${S.year}-${S.month}-${hi}-${d}`;
const isChk = (hi, d)  => !!S.checks[ckkey(hi, d)];

function gkey(type, wk) {
  return type === 'm' ? `m|${mkey()}` : `${type}|${mkey()}-${wk}`;
}

// ── Goal CRUD helpers ────────────────────────────────────────

function pushGoal(type, wk, text) {
  const g = getGoals(type, wk);
  g.push({ text, done: false });
  setGoals(type, wk, g);
}

// ── Validation ───────────────────────────────────────────────
/**
 * Returns true if `name` already exists in S.habits (case-insensitive).
 * @param {string} name
 * @param {number} [excludeIdx=-1]  Pass the habit's own index when editing
 *                                  so it isn't compared against itself.
 */
function isDuplicate(name, excludeIdx = -1) {
  const norm = name.trim().toLowerCase();
  return S.habits.some((h, i) => i !== excludeIdx && h.trim().toLowerCase() === norm);
}

// ── XSS guard ────────────────────────────────────────────────
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── DOM shortcuts ─────────────────────────────────────────────
const $id  = id => document.getElementById(id);
const qall = s  => document.querySelectorAll(s);
