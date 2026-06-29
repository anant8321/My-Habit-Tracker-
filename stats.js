/**
 * stats.js — Completion percentage calculations.
 *
 * Depends on: S, isChk, dim, wkof  (app.js)
 *
 * All functions are pure reads — they never mutate state.
 */

// ── Per-day completion ────────────────────────────────────────
/**
 * Percentage of habits checked on a given calendar day.
 * @param {number} d  Day of month (1-based).
 * @returns {number}  0–100 integer.
 */
function dayPct(d) {
  if (!S.habits.length) return 0;
  const done = S.habits.filter((_, i) => isChk(i, d)).length;
  return Math.round((done / S.habits.length) * 100);
}

// ── Per-week-band completion ──────────────────────────────────
/**
 * Percentage of all habit×day slots completed within a week band.
 * Week 1 = days 1–7, Week 2 = days 8–14, etc.
 * @param {number} wk  Week band number (1-based).
 * @returns {number}   0–100 integer.
 */
function wkPct(wk) {
  if (!S.habits.length) return 0;

  const D  = dim(S.year, S.month);
  const ws = (wk - 1) * 7 + 1;
  const we = Math.min(wk * 7, D);

  let total = 0, done = 0;
  for (let d = ws; d <= we; d++) {
    S.habits.forEach((_, i) => {
      total++;
      if (isChk(i, d)) done++;
    });
  }
  return total ? Math.round((done / total) * 100) : 0;
}

// ── Overall month completion ──────────────────────────────────
/**
 * Percentage of all habit×day slots completed for the current month.
 * Shown in the header badge.
 * @returns {number}  0–100 integer.
 */
function overallPct() {
  if (!S.habits.length) return 0;

  const D = dim(S.year, S.month);
  let total = 0, done = 0;

  for (let d = 1; d <= D; d++) {
    S.habits.forEach((_, i) => {
      total++;
      if (isChk(i, d)) done++;
    });
  }
  return total ? Math.round((done / total) * 100) : 0;
}
