/**
 * storage.js — LocalStorage persistence.
 *
 * Depends on: S (app.js)
 *
 * save() — serialises the entire S object to localStorage.
 * load() — deserialises and merges saved data back into S.
 *          Uses property-by-property assignment so the const S
 *          reference is never broken.
 */

const STORAGE_KEY = 'habit_tracker_v2';

// ── Save ─────────────────────────────────────────────────────
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
  } catch (e) {
    console.warn('[HabitTracker] save() failed:', e);
  }
}

// ── Load ─────────────────────────────────────────────────────
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const parsed = JSON.parse(raw);

    // Merge each top-level key individually so:
    //   • Missing keys in stored data keep their S defaults.
    //   • S itself is never reassigned (stays the same object ref).
    if (parsed.year    !== undefined) S.year    = parsed.year;
    if (parsed.month   !== undefined) S.month   = parsed.month;
    if (parsed.habits  !== undefined) S.habits  = parsed.habits;
    if (parsed.checks  !== undefined) S.checks  = parsed.checks;
    if (parsed.mGoals  !== undefined) S.mGoals  = parsed.mGoals;
    if (parsed.wGoals  !== undefined) S.wGoals  = parsed.wGoals;
    
  } catch (e) {
    console.warn('[HabitTracker] load() failed — starting fresh:', e);
  }
}
