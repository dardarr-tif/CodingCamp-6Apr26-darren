/* ============================================================
   Type Constants
   ============================================================ */

/** @type {{ DATE: 'date', ALPHA: 'alpha', COMPLETION: 'completion' }} */
const SortOrder = Object.freeze({
  DATE: 'date',
  ALPHA: 'alpha',
  COMPLETION: 'completion',
});

/** @type {{ LIGHT: 'light', DARK: 'dark' }} */
const Theme = Object.freeze({
  LIGHT: 'light',
  DARK: 'dark',
});

/* ============================================================
   Factory Functions
   ============================================================ */

/**
 * Create a new Task object.
 * @param {string} label
 * @returns {{ id: string, label: string, completed: boolean, createdAt: number }}
 */
function createTask(label) {
  return {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(),
    label,
    completed: false,
    createdAt: Date.now(),
  };
}

/**
 * Create a new Link object.
 * @param {string} label
 * @param {string} url
 * @returns {{ id: string, label: string, url: string }}
 */
function createLink(label, url) {
  return {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(),
    label,
    url,
  };
}

/* ============================================================
   localStorage Keys
   ============================================================ */
const LS_KEYS = {
  tasks: 'pd_tasks',
  links: 'pd_links',
  userName: 'pd_userName',
  theme: 'pd_theme',
  sortOrder: 'pd_sortOrder',
};

/* ============================================================
   State
   ============================================================ */

/**
 * @typedef {{
 *   userName: string | null,
 *   tasks: Array<{id:string, label:string, completed:boolean, createdAt:number}>,
 *   links: Array<{id:string, label:string, url:string}>,
 *   sortOrder: 'date'|'alpha'|'completion',
 *   theme: 'light'|'dark',
 *   timerSeconds: number,
 *   timerRunning: boolean,
 *   timerIntervalId: number | null
 * }} State
 */

/** @type {State} */
const state = {
  userName: null,
  tasks: [],
  links: [],
  sortOrder: SortOrder.DATE,
  theme: Theme.LIGHT,
  timerSeconds: 1500,
  timerRunning: false,
  timerIntervalId: null,
};

/* ============================================================
   Greeting Widget — Pure Helpers (Task 2.1)
   ============================================================ */

/**
 * Format a Date as zero-padded HH:MM.
 * @param {Date} date
 * @returns {string}
 */
function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Format a Date as a human-readable string, e.g. "Monday, July 14 2025".
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Return a time-of-day greeting based on the given hour (0–23).
 * @param {number} hour
 * @returns {string}
 */
function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 21) return 'Good Evening';
  return 'Good Night'; // 22–23 and 0–4
}

/* ============================================================
   Greeting Widget — Render & Event Handler (Task 2.5)
   ============================================================ */

/**
 * Update the greeting widget DOM nodes with the current time, date, and greeting.
 * @param {State} state
 */
function renderGreeting(state) {
  const now = new Date();

  const timeEl = document.getElementById('greeting-time');
  const dateEl = document.getElementById('greeting-date');
  const msgEl  = document.getElementById('greeting-message');

  if (timeEl) timeEl.textContent = formatTime(now);
  if (dateEl) dateEl.textContent = formatDate(now);

  if (msgEl) {
    const base = getGreeting(now.getHours());
    msgEl.textContent = state.userName ? `${base}, ${state.userName}` : base;
  }
}

/**
 * Handle submission of the name form.
 * @param {Event} event
 */
function handleNameSubmit(event) {
  event.preventDefault();
  const input = document.getElementById('name-input');
  if (!input) return;

  const trimmed = input.value.trim();
  if (trimmed) {
    input.value = trimmed;
    setState({ userName: trimmed });
  } else {
    input.value = '';
    setState({ userName: null });
  }
}

/* ============================================================
   Render Stubs (implemented in later tasks)
   ============================================================ */

/**
 * Render the timer widget: update display, toggle start button disabled state,
 * and hide the completion signal when time remains.
 * @param {State} state
 */
function renderTimer(state) {
  const totalSeconds = state.timerSeconds;
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');

  const display = document.getElementById('timer-display');
  if (display) display.textContent = `${mm}:${ss}`;

  const startBtn = document.getElementById('timer-start');
  if (startBtn) startBtn.disabled = state.timerRunning;

  const signal = document.getElementById('timer-signal');
  if (signal && totalSeconds > 0) signal.hidden = true;
}

/**
 * Called every second while the timer is running.
 * Decrements timerSeconds; stops and signals when reaching 0.
 */
function onTimerTick() {
  setState({ timerSeconds: state.timerSeconds - 1 });

  if (state.timerSeconds <= 0) {
    clearInterval(state.timerIntervalId);
    state.timerIntervalId = null;
    setState({ timerRunning: false });

    const signal = document.getElementById('timer-signal');
    if (signal) signal.hidden = false;
  }
}

/**
 * Start the countdown timer. No-op if already running.
 */
function startTimer() {
  if (state.timerRunning) return;
  setState({ timerRunning: true });
  state.timerIntervalId = setInterval(onTimerTick, 1000);
}

/**
 * Stop (pause) the countdown timer.
 */
function stopTimer() {
  clearInterval(state.timerIntervalId);
  state.timerIntervalId = null;
  setState({ timerRunning: false });
}

/**
 * Reset the timer back to 25:00 and stop any active countdown.
 */
function resetTimer() {
  clearInterval(state.timerIntervalId);
  state.timerIntervalId = null;
  setState({ timerSeconds: 1500, timerRunning: false });

  const signal = document.getElementById('timer-signal');
  if (signal) signal.hidden = true;
}
/* ============================================================
   To-Do List — Logic (Task 5.1)
   ============================================================ */

/**
 * Show or hide the todo validation message.
 * @param {string} msg  Empty string hides the element.
 */
function setTodoValidation(msg) {
  const el = document.getElementById('todo-validation');
  if (!el) return;
  if (msg) {
    el.textContent = msg;
    el.hidden = false;
  } else {
    el.textContent = '';
    el.hidden = true;
  }
}

/**
 * Add a new task. Rejects empty/whitespace labels.
 * @param {string} label
 */
function addTask(label) {
  if (!label || !label.trim()) {
    setTodoValidation('Task label cannot be empty.');
    return;
  }
  setTodoValidation('');
  const task = createTask(label.trim());
  setState({ tasks: [...state.tasks, task] });
}

/**
 * Edit an existing task's label. Rejects empty/whitespace labels.
 * @param {string} id
 * @param {string} newLabel
 */
function editTask(id, newLabel) {
  if (!newLabel || !newLabel.trim()) return; // restore handled by renderTodoList
  const updated = state.tasks.map(t =>
    t.id === id ? { ...t, label: newLabel.trim() } : t
  );
  setState({ tasks: updated });
}

/**
 * Toggle the completed state of a task.
 * @param {string} id
 */
function toggleTask(id) {
  const updated = state.tasks.map(t =>
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  setState({ tasks: updated });
}

/**
 * Delete a task by id.
 * @param {string} id
 */
function deleteTask(id) {
  setState({ tasks: state.tasks.filter(t => t.id !== id) });
}

/**
 * Return a new sorted array of tasks without mutating the input.
 * @param {Array} tasks
 * @param {'date'|'alpha'|'completion'} order
 * @returns {Array}
 */
function getSortedTasks(tasks, order) {
  const copy = [...tasks];
  if (order === SortOrder.ALPHA) {
    copy.sort((a, b) => a.label.localeCompare(b.label));
  } else if (order === SortOrder.COMPLETION) {
    copy.sort((a, b) => Number(a.completed) - Number(b.completed));
  } else {
    // SortOrder.DATE — ascending by createdAt (default)
    copy.sort((a, b) => a.createdAt - b.createdAt);
  }
  return copy;
}

/**
 * Render the to-do list widget.
 * @param {State} [s]
 */
function renderTodoList(s) {
  const currentState = s || state;
  const listEl = document.getElementById('todo-list');
  if (!listEl) return;

  const sorted = getSortedTasks(currentState.tasks, currentState.sortOrder);
  listEl.innerHTML = '';

  sorted.forEach(task => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (task.completed ? ' todo-item--done' : '');
    li.dataset.id = task.id;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Mark complete');
    checkbox.addEventListener('change', () => toggleTask(task.id));

    // Label / inline edit
    const labelEl = document.createElement('span');
    labelEl.className = 'todo-label';
    labelEl.textContent = task.label;

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn--small btn--icon';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.textContent = '✏️';
    editBtn.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'todo-edit-input';
      input.value = task.label;
      input.setAttribute('aria-label', 'Edit task label');

      const saveBtn = document.createElement('button');
      saveBtn.className = 'btn btn--small';
      saveBtn.textContent = 'Save';
      saveBtn.addEventListener('click', () => {
        const val = input.value.trim();
        if (!val) {
          // Reject empty — re-render restores previous label
          renderTodoList();
          return;
        }
        editTask(task.id, val);
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveBtn.click();
        if (e.key === 'Escape') renderTodoList();
      });

      li.replaceChild(input, labelEl);
      li.replaceChild(saveBtn, editBtn);
      input.focus();
    });

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn--small btn--icon';
    delBtn.setAttribute('aria-label', 'Delete task');
    delBtn.textContent = '🗑️';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(labelEl);
    li.appendChild(editBtn);
    li.appendChild(delBtn);
    listEl.appendChild(li);
  });

  // Sync sort-order selector
  const sortEl = document.getElementById('sort-order');
  if (sortEl) sortEl.value = currentState.sortOrder;
}
/* ============================================================
   Quick Links — Logic (Task 6.1)
   ============================================================ */

/**
 * Show or hide the link validation message.
 * @param {string} msg  Empty string hides the element.
 */
function setLinkValidation(msg) {
  const el = document.getElementById('link-validation');
  if (!el) return;
  if (msg) {
    el.textContent = msg;
    el.hidden = false;
  } else {
    el.textContent = '';
    el.hidden = true;
  }
}

/**
 * Return true only for URLs starting with "http://" or "https://".
 * @param {string} url
 * @returns {boolean}
 */
function validateUrl(url) {
  return typeof url === 'string' &&
    (url.startsWith('http://') || url.startsWith('https://'));
}

/**
 * Add a new link. Rejects empty label, empty URL, or invalid URL.
 * @param {string} label
 * @param {string} url
 */
function addLink(label, url) {
  if (!label || !label.trim()) {
    setLinkValidation('Link label cannot be empty.');
    return;
  }
  if (!url || !url.trim()) {
    setLinkValidation('URL cannot be empty.');
    return;
  }
  if (!validateUrl(url.trim())) {
    setLinkValidation('URL must start with http:// or https://');
    return;
  }
  setLinkValidation('');
  const link = createLink(label.trim(), url.trim());
  setState({ links: [...state.links, link] });
}

/**
 * Delete a link by id.
 * @param {string} id
 */
function deleteLink(id) {
  setState({ links: state.links.filter(l => l.id !== id) });
}

/**
 * Render the quick links widget.
 * @param {State} [s]
 */
function renderQuickLinks(s) {
  const currentState = s || state;
  const listEl = document.getElementById('links-list');
  if (!listEl) return;

  listEl.innerHTML = '';

  currentState.links.forEach(link => {
    const li = document.createElement('li');
    li.className = 'link-item';

    const anchor = document.createElement('a');
    anchor.href = link.url;
    anchor.textContent = link.label;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.className = 'btn link-btn';

    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn--small btn--icon';
    delBtn.setAttribute('aria-label', `Delete ${link.label}`);
    delBtn.textContent = '🗑️';
    delBtn.addEventListener('click', () => deleteLink(link.id));

    li.appendChild(anchor);
    li.appendChild(delBtn);
    listEl.appendChild(li);
  });
}
/* ============================================================
   Theme Toggle (Task 8.1)
   ============================================================ */

/**
 * Apply a theme by setting the data-theme attribute on <html>
 * and updating the toggle button label.
 * @param {'light'|'dark'} theme
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === Theme.DARK ? '☀️ Light' : '🌙 Dark';
    btn.setAttribute('aria-label', theme === Theme.DARK ? 'Switch to light mode' : 'Switch to dark mode');
  }
}

/**
 * Flip the current theme between light and dark,
 * persist via setState, and apply to the DOM.
 */
function toggleTheme() {
  const next = state.theme === Theme.DARK ? Theme.LIGHT : Theme.DARK;
  setState({ theme: next });
}

/* ============================================================
   setState — merge patch, persist, re-render
   ============================================================ */

/**
 * Merge a partial state patch into the global state object,
 * persist relevant keys to localStorage, and call affected render functions.
 * @param {Partial<State>} patch
 */
function setState(patch) {
  Object.assign(state, patch);

  // Persist each relevant key that was touched
  if ('tasks' in patch) {
    try {
      localStorage.setItem(LS_KEYS.tasks, JSON.stringify(state.tasks));
    } catch (_) { /* silently ignore */ }
  }

  if ('links' in patch) {
    try {
      localStorage.setItem(LS_KEYS.links, JSON.stringify(state.links));
    } catch (_) { /* silently ignore */ }
  }

  if ('userName' in patch) {
    try {
      if (state.userName) {
        localStorage.setItem(LS_KEYS.userName, state.userName);
      } else {
        localStorage.removeItem(LS_KEYS.userName);
      }
    } catch (_) { /* silently ignore */ }
  }

  if ('theme' in patch) {
    try {
      localStorage.setItem(LS_KEYS.theme, state.theme);
    } catch (_) { /* silently ignore */ }
    applyTheme(state.theme);
  }

  if ('sortOrder' in patch) {
    try {
      localStorage.setItem(LS_KEYS.sortOrder, state.sortOrder);
    } catch (_) { /* silently ignore */ }
  }

  // Call affected render functions based on what changed
  if ('userName' in patch) {
    renderGreeting(state);
  }

  if ('timerSeconds' in patch || 'timerRunning' in patch) {
    renderTimer(state);
  }

  if ('tasks' in patch || 'sortOrder' in patch) {
    renderTodoList();
  }

  if ('links' in patch) {
    renderQuickLinks();
  }
}

/* ============================================================
   loadState — read all pd_* keys from localStorage
   ============================================================ */

/**
 * Read all five pd_* keys from localStorage and populate the state object.
 * Falls back to defaults on any parse/read failure.
 */
function loadState() {
  // pd_tasks
  try {
    const raw = localStorage.getItem(LS_KEYS.tasks);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.tasks = parsed;
      }
    }
  } catch (_) {
    state.tasks = [];
  }

  // pd_links
  try {
    const raw = localStorage.getItem(LS_KEYS.links);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.links = parsed;
      }
    }
  } catch (_) {
    state.links = [];
  }

  // pd_userName
  try {
    const raw = localStorage.getItem(LS_KEYS.userName);
    state.userName = raw !== null ? raw : null;
  } catch (_) {
    state.userName = null;
  }

  // pd_theme
  try {
    const raw = localStorage.getItem(LS_KEYS.theme);
    if (raw === Theme.LIGHT || raw === Theme.DARK) {
      state.theme = raw;
    } else {
      state.theme = Theme.LIGHT;
    }
  } catch (_) {
    state.theme = Theme.LIGHT;
  }

  // pd_sortOrder
  try {
    const raw = localStorage.getItem(LS_KEYS.sortOrder);
    if (raw === SortOrder.DATE || raw === SortOrder.ALPHA || raw === SortOrder.COMPLETION) {
      state.sortOrder = raw;
    } else {
      state.sortOrder = SortOrder.DATE;
    }
  } catch (_) {
    state.sortOrder = SortOrder.DATE;
  }
}

/* ============================================================
   Bootstrap — DOMContentLoaded (Task 2.5)
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {
  loadState();
  // Apply persisted theme before any content renders (avoids flash)
  applyTheme(state.theme);

  renderGreeting(state);

  // Update greeting widget every second
  setInterval(function () {
    renderGreeting(state);
  }, 1000);

  // Wire up name form
  const nameForm = document.getElementById('name-form');
  if (nameForm) {
    nameForm.addEventListener('submit', handleNameSubmit);
  }

  // Initialize timer display
  renderTimer(state);

  // Wire up todo form
  const todoForm = document.getElementById('todo-form');
  if (todoForm) {
    todoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('todo-input');
      if (!input) return;
      addTask(input.value);
      if (input.value.trim()) input.value = '';
    });
  }

  // Wire up sort-order selector
  const sortSelect = document.getElementById('sort-order');
  if (sortSelect) {
    sortSelect.value = state.sortOrder;
    sortSelect.addEventListener('change', () => {
      setState({ sortOrder: sortSelect.value });
    });
  }

  // Initial todo render
  renderTodoList(state);

  // Wire up quick links form
  const linkForm = document.getElementById('link-form');
  if (linkForm) {
    linkForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const labelInput = document.getElementById('link-label');
      const urlInput = document.getElementById('link-url');
      if (!labelInput || !urlInput) return;
      addLink(labelInput.value, urlInput.value);
      if (labelInput.value.trim() && urlInput.value.trim() && validateUrl(urlInput.value.trim())) {
        labelInput.value = '';
        urlInput.value = '';
      }
    });
  }

  // Initial quick links render
  renderQuickLinks(state);

  // Wire up timer controls
  const timerStart = document.getElementById('timer-start');
  if (timerStart) timerStart.addEventListener('click', startTimer);

  const timerStop = document.getElementById('timer-stop');
  if (timerStop) timerStop.addEventListener('click', stopTimer);

  const timerReset = document.getElementById('timer-reset');
  if (timerReset) timerReset.addEventListener('click', resetTimer);

  // Wire up theme toggle
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
});
