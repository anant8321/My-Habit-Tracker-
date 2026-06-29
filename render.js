/**
 * render.js — HTML generation and DOM injection.
 *
 * Depends on:
 *   app.js     → S, WK, MN, NOW, helpers (dim, dname, wkof, isChk, esc,
 *                  getGoals, setGoals, $id, qall)
 *   stats.js   → dayPct, wkPct, overallPct
 *   events.js  → bind()   (called at end of render after innerHTML swap)
 *
 * render() is the single public entry point. Call it whenever state changes.
 */

// Tracks horizontal scroll position across re-renders
let _scrollLeft = 0;

// ── Public entry point ────────────────────────────────────────
function render() {
  // 1. Snapshot scroll before wiping DOM
  const prev = document.querySelector('.tscroll');
  if (prev) _scrollLeft = prev.scrollLeft;

  // 2. Rebuild entire app shell
  $id('app').innerHTML = buildApp();

  // 3. Re-attach all event listeners (events.js)
  bind();

  // 4. Restore scroll position
  const next = document.querySelector('.tscroll');
  if (next) next.scrollLeft = _scrollLeft;
}

// ══════════════════════════════════════════════
// TOP-LEVEL LAYOUT
// ══════════════════════════════════════════════
function buildApp() {
  return buildHdr() + `<div class="main">${buildTracker()}${buildGoals()}</div>`;
}

// ══════════════════════════════════════════════
// HEADER
// ══════════════════════════════════════════════
function buildHdr() {
  const p = overallPct();
  return `
<header class="hdr">
  <div class="hdr-title"><span aria-hidden="true">📅</span>Habit Tracker</div>

  <div class="month-nav">
    <button class="mnbtn" id="bprev" aria-label="Previous month">&#8249;</button>
    <span class="mlabel">${MN[S.month]} ${S.year}</span>
    <button class="mnbtn" id="bnext" aria-label="Next month">&#8250;</button>
  </div>

  <div class="badge" title="Overall completion for ${MN[S.month]}">
    <div class="badge-pct">${p}%</div>
    <div class="badge-lbl">This Month</div>
  </div>
</header>`;
}

// ══════════════════════════════════════════════
// TRACKER CARD
// ══════════════════════════════════════════════
function buildTracker() {
  const D     = dim(S.year, S.month);
  const isTM  = S.year === NOW.getFullYear() && S.month === NOW.getMonth();
  const tod   = NOW.getDate();
  const weeks = buildWeeksMap(D);
  const wkNs  = Object.keys(weeks).map(Number);

  const tbody = S.habits.length
    ? S.habits.map((h, i) => rHab(h, i, D, weeks, isTM, tod)).join('')
    : `<tr>
        <td colspan="${D + 1}"
            style="position:static;background:var(--card);border:none;min-width:unset;">
          <div class="empty">
            <div class="empty-ico">📋</div>
            <div class="empty-txt">No habits yet — add your first one below!</div>
          </div>
        </td>
       </tr>`;

  return `
<div class="tcard">
  <div class="tscroll">
    <table class="tbl">
      <thead>
        ${rWkLabels(weeks, wkNs)}
        ${rDayPct(D, isTM, tod)}
        ${rDayNums(D, isTM, tod)}
        ${rDayNames(D, isTM, tod)}
      </thead>
      <tbody>${tbody}</tbody>
      <tfoot>${rWkDone(weeks, wkNs)}</tfoot>
    </table>
  </div>
  ${buildAddHabArea()}
</div>`;
}

/** Returns { weekNum: [day, …], … } for every day in the month. */
function buildWeeksMap(D) {
  const weeks = {};
  for (let d = 1; d <= D; d++) {
    const w = wkof(d);
    (weeks[w] = weeks[w] || []).push(d);
  }
  return weeks;
}

// ── Table rows ────────────────────────────────────────────────

function rWkLabels(weeks, wkNs) {
  const cells = wkNs.map(w => {
    const c = WK[w];
    return `<th class="cd" colspan="${weeks[w].length}"
      style="background:${c.m};color:${c.t};
             font-size:9px;font-weight:900;text-transform:uppercase;
             letter-spacing:.5px;padding:6px 0;">
      Week ${w}
    </th>`;
  }).join('');

  return `
<tr class="r-wlbl">
  <th class="ch"
      style="background:var(--hdr);color:rgba(255,255,255,.5);
             font-size:9px;font-weight:700;text-transform:uppercase;
             letter-spacing:.5px;padding:6px 12px;text-align:left;">
    Habits
  </th>
  ${cells}
</tr>`;
}

function rDayPct(D, isTM, tod) {
  let cells = '';
  for (let d = 1; d <= D; d++) {
    const w  = wkof(d), c = WK[w];
    const p  = dayPct(d);
    const bh = Math.round((p / 100) * 36);
    const tc = isTM && d === tod ? ' today' : '';

    cells += `
<th class="cd${tc}" style="background:${c.l};vertical-align:bottom;padding:2px 1px 0;">
  <div class="barcell" style="color:${c.t};">
    ${p > 0 ? `<span class="barpct">${p}%</span>` : ''}
    <div class="barfill"
         style="height:${bh}px;background:${c.b};min-height:${p > 0 ? 1 : 0}px;">
    </div>
  </div>
</th>`;
  }

  return `
<tr class="r-dpct">
  <th class="ch"
      style="background:var(--hdr);color:rgba(255,255,255,.3);
             font-size:8px;font-weight:700;text-transform:uppercase;
             letter-spacing:.4px;padding:3px 12px;text-align:left;">
    Daily %
  </th>
  ${cells}
</tr>`;
}

function rDayNums(D, isTM, tod) {
  let cells = '';
  for (let d = 1; d <= D; d++) {
    const w  = wkof(d), c = WK[w];
    const tc = isTM && d === tod ? ' today' : '';
    cells += `<th class="cd${tc}"
      style="background:${c.l};font-size:13px;font-weight:800;padding:5px 0 2px;">
      ${d}
    </th>`;
  }
  return `
<tr class="r-dnum">
  <th class="ch" style="background:var(--card);"></th>
  ${cells}
</tr>`;
}

function rDayNames(D, isTM, tod) {
  let cells = '';
  for (let d = 1; d <= D; d++) {
    const w  = wkof(d), c = WK[w];
    const tc = isTM && d === tod ? ' today' : '';
    cells += `<th class="cd${tc}"
      style="background:${c.l};font-size:9px;padding:0 0 5px;opacity:.65;">
      ${dname(S.year, S.month, d)}
    </th>`;
  }
  return `
<tr class="r-dname">
  <th class="ch" style="background:var(--card);border-bottom:2px solid var(--border);"></th>
  ${cells}
</tr>`;
}

function rHab(name, hi, D, weeks, isTM, tod) {
  let cells = '';
  for (let d = 1; d <= D; d++) {
    const w  = wkof(d), c = WK[w];
    const tc = isTM && d === tod ? ' today' : '';
    cells += `
<td class="cd${tc}" style="background:${c.l};">
  <input type="checkbox" class="hchk"
         data-hi="${hi}" data-d="${d}"
         ${isChk(hi, d) ? 'checked' : ''}
         aria-label="${esc(name)} — day ${d}">
</td>`;
  }

  return `
<tr class="r-hab">
  <td class="ch">
    <div class="hlabel">
      <span class="hname" title="${esc(name)}">${esc(name)}</span>
      <div class="hab-actions">
        <button class="editbtn" data-hi="${hi}" title="Edit habit name"
                aria-label="Edit ${esc(name)}">✎</button>
        <button class="delbtn"  data-hi="${hi}" title="Delete habit"
                aria-label="Delete ${esc(name)}">×</button>
      </div>
    </div>
  </td>
  ${cells}
</tr>`;
}

function rWkDone(weeks, wkNs) {
  const cells = wkNs.map(w => {
    const c = WK[w], p = wkPct(w);
    return `<td class="cd" colspan="${weeks[w].length}"
      style="background:${c.m};color:${c.t};
             font-size:12px;font-weight:900;text-align:center;padding:7px 0;">
      ${p}%
    </td>`;
  }).join('');

  return `
<tr class="r-wdone">
  <td class="ch"
      style="font-size:9px;color:var(--muted);font-weight:700;
             text-transform:uppercase;letter-spacing:.4px;
             padding:7px 12px;border-top:2px solid var(--border);">
    Weekly %
  </td>
  ${cells}
</tr>`;
}

function buildAddHabArea() {
  return `
<div class="add-area">
  <div id="aac">
    <button class="btn-out" id="bshow">＋ Add Habit</button>
  </div>
  <div class="add-form" id="aaf">
    <div class="add-inp-wrap">
      <input class="tinput" id="hin"
             placeholder="e.g. Drink 2L of water"
             maxlength="60" autocomplete="off"/>
      <span class="inp-err hidden" id="hin-err"></span>
    </div>
    <button class="btn-sol" id="bconf">Add</button>
    <button class="btn-out" id="bcanc">Cancel</button>
  </div>
</div>`;
}

// ══════════════════════════════════════════════
// GOALS SECTION
// ══════════════════════════════════════════════
function getGoals(type, wk) {
  const store = type === 'm'
      ? S.mGoals
      : S.wGoals;

  return store[gkey(type, wk)] || [];
}

function setGoals(type, wk, arr) {
  const store = type === 'm'
      ? S.mGoals
      : S.wGoals;

  store[gkey(type, wk)] = arr;
}
function buildGoals() {
  return `<div class="gsect">${gMonthly()}${gWeekly()}</div>`;
}

/** Renders the list of goal items for a given bucket. */
function giHtml(goals, type, wk) {
  if (!goals.length) return `<div class="no-goals">No goals yet</div>`;
  return goals.map((g, i) => `
<div class="gi">
  <input type="checkbox" class="gcb"
         data-type="${type}" data-wk="${wk}" data-i="${i}"
         ${g.done ? 'checked' : ''}
         aria-label="${esc(g.text)}">
  <span class="gtxt${g.done ? ' done' : ''}"
        data-type="${type}" data-wk="${wk}" data-i="${i}">
    ${esc(g.text)}
  </span>
  <button class="gdelbtn" data-type="${type}" data-wk="${wk}" data-i="${i}"
          aria-label="Delete goal">×</button>
</div>`).join('');
}

/** Inline "add goal" input + button for a given bucket. */
function gAddRow(type, wk) {
  return `
<div class="gadd">
  <input class="gainput" data-type="${type}" data-wk="${wk}"
         placeholder="Add goal…" maxlength="80" autocomplete="off">
  <button class="gabtn" data-type="${type}" data-wk="${wk}"
          aria-label="Add goal">+</button>
</div>`;
}

function gMonthly() {
  const g = getGoals('m', 0);
  const items = g.length
    ? g.map((gx, i) => `
<div class="gi">
  <input type="checkbox" class="gcb"
         data-type="m" data-wk="0" data-i="${i}"
         ${gx.done ? 'checked' : ''}>
  <span class="gtxt${gx.done ? ' done' : ''}"
        data-type="m" data-wk="0" data-i="${i}">
    ${esc(gx.text)}
  </span>
  <button class="gdelbtn" data-type="m" data-wk="0" data-i="${i}"
          aria-label="Delete goal">×</button>
</div>`).join('')
    : `<div class="no-goals" style="grid-column:1/-1">No monthly goals yet</div>`;

  return `
<div class="gcard">
  <div class="ghdr gh-monthly">📌 General Monthly Goals — ${MN[S.month]} ${S.year}</div>
  <div class="gbody">
    <div class="mgrid">${items}</div>
    <div class="madd">
      <input class="tinput" id="mgi"
             placeholder="Add a monthly goal…" maxlength="80"
             autocomplete="off" style="flex:1;">
      <button class="btn-sol" id="mgbtn">+ Add</button>
    </div>
  </div>
</div>`;
}

function gWeekly() {
  const D = dim(S.year, S.month), maxWk = wkof(D);
  const cols = Array.from({ length: maxWk }, (_, i) => i + 1).map(w => `
<div class="wcol">
  <div class="wctitle wct${w}">Week ${w}</div>
  ${giHtml(getGoals('w', w), 'w', w)}
  ${gAddRow('w', w)}
</div>`).join('');

  return `
<div class="gcard">
  <div class="ghdr gh-weekly">📋 General Weekly Goals</div>
  <div class="gbody">
    <div class="wgrid" style="grid-template-columns:repeat(${Math.min(maxWk, 4)},1fr);">
      ${cols}
    </div>
  </div>
</div>`;
}
//
