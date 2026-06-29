/**
 * events.js — Event binding, custom modal system, and user actions.
 *
 * Depends on:
 *   app.js     → S, helpers (ckkey, isChk, getGoals, setGoals, pushGoal,
 *                  isDuplicate, esc, $id, qall)
 *   storage.js → save()
 *   render.js  → render()
 *
 * Public API consumed by render.js:
 *   bind() — called after every render() to wire up fresh DOM.
 */

// ══════════════════════════════════════════════
// MODAL SYSTEM
// ══════════════════════════════════════════════

/** Hides the modal overlay and resets all dynamic content. */
function closeModal() {
  $id('modal-overlay').classList.add('hidden');
  // Remove the Escape key listener added by _openModal
  document.removeEventListener('keydown', _modalEscHandler);
}

/** Named handler so we can reliably remove it on close. */
function _modalEscHandler(e) {
  if (e.key === 'Escape') closeModal();
}

/**
 * Core modal builder — populates the static modal shell in index.html.
 *
 * @param {object} opts
 * @param {string}   opts.icon           Emoji shown at top
 * @param {string}   opts.title          Bold heading
 * @param {string}   opts.msg            Muted body text
 * @param {boolean}  [opts.showInput]    Show the text input field
 * @param {string}   [opts.inputValue]   Pre-filled value for the input
 * @param {string}   [opts.inputPlaceholder]
 * @param {Array}    opts.buttons        [{label, cls, action}]
 */
function _openModal({ icon = '', title = '', msg = '',
                      showInput = false, inputValue = '',
                      inputPlaceholder = '', buttons = [] }) {
  // Populate text nodes
  $id('modal-icon').textContent  = icon;
  $id('modal-title').textContent = title;
  $id('modal-msg').textContent   = msg;

  // Input field (edit dialogs only)
  const inp = $id('modal-inp');
  if (showInput) {
    inp.value       = inputValue;
    inp.placeholder = inputPlaceholder;
    inp.classList.remove('hidden');
    // Delay focus so the CSS animation finishes first
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
  } else {
    inp.value = '';
    inp.classList.add('hidden');
  }

  // Always clear inline error on open
  const errEl = $id('modal-err');
  errEl.textContent = '';
  errEl.classList.add('hidden');

  // Inject buttons
  const btnBox = $id('modal-btns');
  btnBox.innerHTML = buttons
    .map((b, i) => `<button class="${b.cls}" data-btn="${i}">${b.label}</button>`)
    .join('');

  btnBox.querySelectorAll('button').forEach((el, i) => {
    el.addEventListener('click', () => buttons[i].action());
  });

  // Close button (×)
  $id('modal-x').onclick = closeModal;

  // Click-outside-to-close
  $id('modal-overlay').onclick = e => {
    if (e.target === $id('modal-overlay')) closeModal();
  };

  // Escape key
  document.addEventListener('keydown', _modalEscHandler);

  // Show
  $id('modal-overlay').classList.remove('hidden');
}

// ── Typed modal helpers ───────────────────────────────────────

/**
 * Confirm dialog (e.g. delete).
 * @param {object} opts
 * @param {string}   opts.icon
 * @param {string}   opts.title
 * @param {string}   opts.msg
 * @param {string}   [opts.confirmLabel='Confirm']
 * @param {string}   [opts.confirmCls='btn-sol']
 * @param {Function} opts.onConfirm   Called after user clicks Confirm
 */
function modalConfirm({ icon, title, msg,
                        confirmLabel = 'Confirm',
                        confirmCls   = 'btn-sol',
                        onConfirm }) {
  _openModal({
    icon, title, msg,
    buttons: [
      { label: confirmLabel, cls: confirmCls,  action: () => { closeModal(); onConfirm(); } },
      { label: 'Cancel',     cls: 'btn-out',   action: closeModal }
    ]
  });
}

/**
 * Simple alert / info dialog (one OK button).
 * @param {object} opts
 * @param {string} [opts.icon='ℹ️']
 * @param {string} [opts.title='Notice']
 * @param {string}  opts.msg
 */
function modalAlert({ icon = 'ℹ️', title = 'Notice', msg }) {
  _openModal({
    icon, title, msg,
    buttons: [{ label: 'OK', cls: 'btn-sol', action: closeModal }]
  });
}

/**
 * Edit-name dialog with an inline validation error (no modal-swap on duplicate).
 * @param {object} opts
 * @param {string}   [opts.icon='✏️']
 * @param {string}   [opts.title]
 * @param {string}    opts.currentValue  Pre-filled input text
 * @param {Function}  opts.onSave        Called with the trimmed new name.
 *                                       Must return false (or call nothing) to
 *                                       keep the modal open on invalid input.
 */
function modalEdit({ icon = '✏️', title = 'Edit Habit', currentValue, onSave }) {
  _openModal({
    icon, title,
    msg: 'Enter a new name for this habit.',
    showInput: true,
    inputValue: currentValue,
    inputPlaceholder: 'Habit name…',
    buttons: [
      {
        label: 'Save',
        cls:   'btn-sol',
        action: () => _attemptSave(onSave)
      },
      { label: 'Cancel', cls: 'btn-out', action: closeModal }
    ]
  });

  // Allow Enter key inside the input to trigger Save
  $id('modal-inp').addEventListener('keydown', function onEnter(e) {
    if (e.key === 'Enter') {
      // Remove self so it doesn't stack on next open
      $id('modal-inp').removeEventListener('keydown', onEnter);
      _attemptSave(onSave);
    }
  });
}

/** Shared validation step used by both the Save button and the Enter key. */
function _attemptSave(onSave) {
  const val    = $id('modal-inp').value.trim();
  const errEl  = $id('modal-err');

  if (!val) {
    _showInlineErr('Habit name cannot be empty.');
    return;
  }
  errEl.classList.add('hidden');
  onSave(val); // Caller decides whether to close or show another error
}

/** Shows an error message inside the modal without switching dialogs. */
function _showInlineErr(msg) {
  const errEl = $id('modal-err');
  errEl.textContent = msg;
  errEl.classList.remove('hidden');
  $id('modal-inp').focus();
}

// ══════════════════════════════════════════════
// BIND — called after every render()
// ══════════════════════════════════════════════
function bind() {
  // ── Month navigation ──────────────────────────
  $id('bprev')?.addEventListener('click', () => {
    S.month--;
    if (S.month < 0) { S.month = 11; S.year--; }
    save(); render();
  });

  $id('bnext')?.addEventListener('click', () => {
    S.month++;
    if (S.month > 11) { S.month = 0; S.year++; }
    save(); render();
  });

  // ── Add-habit form ────────────────────────────
  $id('bshow')?.addEventListener('click',  openAddForm);
  $id('bcanc')?.addEventListener('click',  closeAddForm);
  $id('bconf')?.addEventListener('click',  doAddHabit);
  $id('hin')  ?.addEventListener('keydown', e => {
    if (e.key === 'Enter')  doAddHabit();
    if (e.key === 'Escape') closeAddForm();
  });
  // Clear inline error whenever the user types
  $id('hin')?.addEventListener('input', () => {
    $id('hin-err')?.classList.add('hidden');
  });

  // ── Habit checkboxes ──────────────────────────
  qall('.hchk').forEach(el => el.addEventListener('change', e => {
    const hi = +e.target.dataset.hi;
    const d  = +e.target.dataset.d;
    const k  = ckkey(hi, d);
    e.target.checked ? (S.checks[k] = true) : delete S.checks[k];
    save(); render();
  }));

  // ── Edit habit ────────────────────────────────
  // ── Edit habit (inline) ───────────────────────
qall('.editbtn').forEach(el => el.addEventListener('click', e => {
  const hi       = +e.currentTarget.dataset.hi;
  const row      = e.currentTarget.closest('.r-hab');
  const nameSpan = row.querySelector('.hname');

  // Prevent double-opening if already editing this row
  if (row.querySelector('.hname-input')) return;

  const original = S.habits[hi];

  // Swap the <span> for an <input> in-place
  const inp = document.createElement('input');
  inp.type      = 'text';
  inp.value     = original;
  inp.className = 'hname-input';
  inp.maxLength = 60;
  nameSpan.replaceWith(inp);
  inp.focus();
  inp.select();

  function cancel() {
    inp.removeEventListener('blur', onBlur);
    inp.replaceWith(nameSpan);           // restore original span
  }

  function commit(showError = false) {
    const val = inp.value.trim();

    if (!val || val === original) { cancel(); return; }

    if (isDuplicate(val, hi)) {
      if (showError) {                   // Enter key → flag it visually
        inp.classList.add('inp-invalid');
        inp.title = `"${val}" is already in your list`;
        setTimeout(() => inp.select(), 0);
      } else {                           // blur → silently revert
        cancel();
      }
      return;
    }

    inp.removeEventListener('blur', onBlur); // avoid double-fire
    S.habits[hi] = val;
    save(); render();
  }

  function onBlur() { commit(false); }

  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); inp.removeEventListener('blur', onBlur); commit(true); }
    if (e.key === 'Escape') { inp.removeEventListener('blur', onBlur); cancel(); }
  });
  inp.addEventListener('blur', onBlur);
}));

  // ── Delete habit ──────────────────────────────
  qall('.delbtn').forEach(el => el.addEventListener('click', e => {
    const hi   = +e.currentTarget.dataset.hi;
    const name = S.habits[hi];

    modalConfirm({
      icon:         '🗑️',
      title:        'Delete Habit',
      msg:          `Are you sure you want to delete "${name}"?\nAll check history for this habit will be removed.`,
      confirmLabel: 'Delete',
      confirmCls:   'btn-danger',
      onConfirm:    () => doDeleteHabit(hi)
    });
  }));

  // ── Monthly goal ──────────────────────────────
  $id('mgbtn')?.addEventListener('click', () => doAddGoal('m', 0, 'mgi'));
  $id('mgi')  ?.addEventListener('keydown', e => {
    if (e.key === 'Enter') doAddGoal('m', 0, 'mgi');
  });

  // ── Goal checkboxes ───────────────────────────
  qall('.gcb').forEach(el => el.addEventListener('change', e => {
    const { type, wk, i } = e.target.dataset;
    const g = getGoals(type, +wk);
    g[+i].done = e.target.checked;
    setGoals(type, +wk, g);
    save(); render();
  }));

  // ── Goal delete ───────────────────────────────
  qall('.gdelbtn').forEach(el => el.addEventListener('click', e => {
    const { type, wk, i } = e.target.dataset;
    const g = getGoals(type, +wk);
    g.splice(+i, 1);
    setGoals(type, +wk, g);
    save(); render();
  }));

  // ── Add goal (Enter key) ──────────────────────
  qall('.gainput').forEach(inp => inp.addEventListener('keydown', e => {
    if (e.key === 'Enter' && inp.value.trim()) {
      pushGoal(inp.dataset.type, +inp.dataset.wk, inp.value.trim());
      save(); render();
    }
  }));

  // ── Add goal (+ button) ───────────────────────
  qall('.gabtn').forEach(btn => btn.addEventListener('click', () => {
    const inp = document.querySelector(
      `.gainput[data-type="${btn.dataset.type}"][data-wk="${btn.dataset.wk}"]`
    );
    if (inp?.value.trim()) {
      pushGoal(btn.dataset.type, +btn.dataset.wk, inp.value.trim());
      save(); render();
    }
  }));
}

// ══════════════════════════════════════════════
// ACTIONS
// ══════════════════════════════════════════════

function openAddForm() {
  $id('aac').style.display = 'none';
  $id('aaf').style.display = 'flex';
  $id('hin').focus();
}

function closeAddForm() {
  $id('aaf').style.display = 'none';
  $id('aac').style.display = 'block';
  // Clear residual input + error
  const inp = $id('hin');
  if (inp) inp.value = '';
  $id('hin-err')?.classList.add('hidden');
}

function doAddHabit() {
  const inp  = $id('hin');
  const val  = inp?.value.trim();
  const errEl = $id('hin-err');
  if (!val) return;

  // Duplicate guard — show inline error below the input
  if (isDuplicate(val)) {
    if (errEl) {
      errEl.textContent = `"${val}" is already in your habits list.`;
      errEl.classList.remove('hidden');
    }
    inp.focus();
    return;
  }

  S.habits.push(val);
  save(); render();
}

/**
 * Removes a habit at index `hi` and re-indexes all check keys
 * so habits that came after the deleted one don't lose their history.
 */
function doDeleteHabit(hi) {
  const nc = {};
  Object.keys(S.checks).forEach(k => {
    // Key format: "year-month-habitIdx-day"  (all numeric, four segments)
    const p   = k.split('-');
    const khi = +p[2];
    if (khi === hi) return;                          // discard deleted habit
    const nhi = khi > hi ? khi - 1 : khi;           // shift indices down
    nc[`${p[0]}-${p[1]}-${nhi}-${p[3]}`] = true;
  });

  S.habits.splice(hi, 1);
  S.checks = nc;
  save(); render();
}

function doAddGoal(type, wk, inputId) {
  const inp = $id(inputId);
  const val = inp?.value.trim();
  if (!val) return;
  pushGoal(type, wk, val);
  save(); render();
}
