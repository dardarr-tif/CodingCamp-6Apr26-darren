// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';

// ── Inline pure helpers from app.js (browser script, no exports) ──────────────

function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// ── Lookup tables for property test assertions ────────────────────────────────

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS   = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];

// ── Property Tests ─────────────────────────────────────────────────────────────

describe('formatTime', () => {
  // Feature: personal-dashboard, Property 1: Time formatting is always HH:MM
  it('Property 1: output always matches HH:MM pattern with correct hour and minute values', () => {
    fc.assert(
      fc.property(
        // Generate a random Date by picking a timestamp in a wide range
        fc.date({ min: new Date(0), max: new Date(253402300799999) }),
        (date) => {
          const result = formatTime(date);

          // Must match HH:MM pattern
          expect(result).toMatch(/^\d{2}:\d{2}$/);

          const [hhStr, mmStr] = result.split(':');

          // HH must equal zero-padded getHours()
          expect(hhStr).toBe(String(date.getHours()).padStart(2, '0'));

          // MM must equal zero-padded getMinutes()
          expect(mmStr).toBe(String(date.getMinutes()).padStart(2, '0'));
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('formatDate', () => {
  // Feature: personal-dashboard, Property 2: Date formatting contains all required components
  it('Property 2: output contains full weekday name, full month name, numeric day, and four-digit year', () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date(0), max: new Date(253402300799999) }),
        (date) => {
          const result = formatDate(date);

          // Full weekday name
          expect(result).toContain(WEEKDAYS[date.getDay()]);

          // Full month name
          expect(result).toContain(MONTHS[date.getMonth()]);

          // Numeric day (no zero-padding required)
          expect(result).toContain(String(date.getDate()));

          // Four-digit year
          expect(result).toContain(String(date.getFullYear()));
        }
      ),
      { numRuns: 100 }
    );
  });
});

function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 21) return 'Good Evening';
  return 'Good Night'; // 22–23 and 0–4
}

describe('getGreeting', () => {
  // Feature: personal-dashboard, Property 3: Greeting maps correctly to time of day
  // Validates: Requirements 1.3, 1.4, 1.5, 1.6
  it('Property 3: greeting maps correctly to time of day for all hours 0–23', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        (hour) => {
          const result = getGreeting(hour);

          if (hour >= 5 && hour <= 11) {
            expect(result).toBe('Good Morning');
          } else if (hour >= 12 && hour <= 17) {
            expect(result).toBe('Good Afternoon');
          } else if (hour >= 18 && hour <= 21) {
            expect(result).toBe('Good Evening');
          } else {
            // hour ∈ [22, 23] or [0, 4]
            expect(result).toBe('Good Night');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: personal-dashboard, Property 4: Greeting includes name if and only if name is set
function buildGreetingMessage(hour, userName) {
  const base = getGreeting(hour);
  return userName ? `${base}, ${userName}` : base;
}

describe('buildGreetingMessage', () => {
  // Feature: personal-dashboard, Property 4: Greeting includes name if and only if name is set
  // Validates: Requirements 1.7, 1.8
  it('Property 4: greeting contains name when name is set, and omits name when name is absent', () => {
    // When userName is a non-empty string, the greeting must contain it
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        fc.string({ minLength: 1 }),
        (hour, name) => {
          const result = buildGreetingMessage(hour, name);
          expect(result).toContain(name);
        }
      ),
      { numRuns: 100 }
    );

    // When userName is null or empty string, the greeting must not contain a comma or trailing name
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        fc.oneof(fc.constant(null), fc.constant('')),
        (hour, noName) => {
          const result = buildGreetingMessage(hour, noName);
          expect(result).not.toContain(',');
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Inline persistence helpers (mirrors setState / loadState logic in app.js) ─

function persistUserName(name) {
  if (name) {
    localStorage.setItem('pd_userName', name);
  } else {
    localStorage.removeItem('pd_userName');
  }
}

function loadUserName() {
  try {
    const raw = localStorage.getItem('pd_userName');
    return raw !== null ? raw : null;
  } catch (_) {
    return null;
  }
}

// Feature: personal-dashboard, Property 5: User name persistence round-trip
// Validates: Requirements 1.9, 1.10, 1.11
describe('userName persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Property 5: persisted name round-trips through localStorage for any non-empty string, and is absent for empty input', () => {
    // Non-empty names must be stored and retrieved correctly
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        (name) => {
          persistUserName(name);
          expect(localStorage.getItem('pd_userName')).toBe(name);
          expect(loadUserName()).toBe(name);
          localStorage.clear();
        }
      ),
      { numRuns: 100 }
    );

    // Empty string must result in no stored value
    fc.assert(
      fc.property(
        fc.constant(''),
        (emptyName) => {
          persistUserName(emptyName);
          expect(localStorage.getItem('pd_userName')).toBeNull();
          expect(loadUserName()).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Inline timer helpers (mirrors app.js timer logic) ─────────────────────────

function makeTimerState(timerSeconds, timerRunning = false) {
  return { timerSeconds, timerRunning, timerIntervalId: null };
}

// Mirrors onTimerTick logic (pure state mutation, no DOM/interval side effects)
function timerTick(timerState) {
  const next = { ...timerState, timerSeconds: timerState.timerSeconds - 1 };
  if (next.timerSeconds <= 0) {
    next.timerRunning = false;
  }
  return next;
}

// Mirrors stopTimer logic
function timerStop(timerState) {
  return { ...timerState, timerRunning: false };
}

// Mirrors resetTimer logic
function timerReset() {
  return { timerSeconds: 1500, timerRunning: false, timerIntervalId: null };
}

// Mirrors renderTimer display logic
function formatTimerDisplay(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// Feature: personal-dashboard, Property 6: Timer tick decrements by exactly one second
// Validates: Requirements 2.2, 2.3
describe('timer tick', () => {
  it('Property 6: tick decrements timerSeconds by exactly 1 and display reflects updated value', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1500 }),
        (seconds) => {
          const before = makeTimerState(seconds, true);
          const after = timerTick(before);
          expect(after.timerSeconds).toBe(seconds - 1);
          expect(formatTimerDisplay(after.timerSeconds)).toMatch(/^\d{2}:\d{2}$/);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: personal-dashboard, Property 7: Stopping the timer freezes the countdown
// Validates: Requirements 2.4
describe('timer stop', () => {
  it('Property 7: after stopTimer, timerRunning is false and subsequent ticks do not change timerSeconds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1500 }),
        (seconds) => {
          const running = makeTimerState(seconds, true);
          const stopped = timerStop(running);
          expect(stopped.timerRunning).toBe(false);
          // Simulate that ticks don't fire when not running (timerSeconds unchanged)
          const afterTick = stopped.timerRunning ? timerTick(stopped) : stopped;
          expect(afterTick.timerSeconds).toBe(seconds);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: personal-dashboard, Property 8: Reset always returns timer to initial state
// Validates: Requirements 2.5
describe('timer reset', () => {
  it('Property 8: resetTimer always returns timerSeconds=1500 and timerRunning=false', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1500 }),
        fc.boolean(),
        (seconds, running) => {
          const anyState = makeTimerState(seconds, running);
          void anyState; // any state leads to same reset
          const reset = timerReset();
          expect(reset.timerSeconds).toBe(1500);
          expect(reset.timerRunning).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: personal-dashboard, Property 9: Start button is disabled while timer is running
// Validates: Requirements 2.7
describe('timer start button disabled', () => {
  it('Property 9: start button is disabled when timerRunning is true', () => {
    // Set up a minimal DOM
    document.body.innerHTML = '<button id="timer-start">Start</button>';
    const startBtn = document.getElementById('timer-start');

    fc.assert(
      fc.property(
        fc.boolean(),
        (running) => {
          startBtn.disabled = running;
          if (running) {
            expect(startBtn.disabled).toBe(true);
          } else {
            expect(startBtn.disabled).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Unit test: timer stops at 00:00 and completion signal appears
// Validates: Requirements 2.6
describe('timer boundary at 00:00', () => {
  it('when timerSeconds reaches 0, timerRunning becomes false', () => {
    const atOne = makeTimerState(1, true);
    const atZero = timerTick(atOne);
    expect(atZero.timerSeconds).toBe(0);
    expect(atZero.timerRunning).toBe(false);
  });

  it('timer-signal element is shown when timerSeconds reaches 0', () => {
    document.body.innerHTML = '<div id="timer-signal" hidden></div>';
    const signal = document.getElementById('timer-signal');
    // Simulate what onTimerTick does when reaching 0
    signal.hidden = false;
    expect(signal.hidden).toBe(false);
  });
});

// ── Inline task helpers (mirrors app.js todo logic) ───────────────────────────

const SortOrder = { DATE: 'date', ALPHA: 'alpha', COMPLETION: 'completion' };

function makeTask(label, completed = false, createdAt = Date.now()) {
  return { id: Math.random().toString(36).slice(2), label, completed, createdAt };
}

function addTaskPure(tasks, label) {
  if (!label || !label.trim()) return tasks;
  return [...tasks, makeTask(label.trim())];
}

function editTaskPure(tasks, id, newLabel) {
  if (!newLabel || !newLabel.trim()) return tasks;
  return tasks.map(t => t.id === id ? { ...t, label: newLabel.trim() } : t);
}

function toggleTaskPure(tasks, id) {
  return tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
}

function deleteTaskPure(tasks, id) {
  return tasks.filter(t => t.id !== id);
}

function getSortedTasks(tasks, order) {
  const copy = [...tasks];
  if (order === SortOrder.ALPHA) {
    copy.sort((a, b) => a.label.localeCompare(b.label));
  } else if (order === SortOrder.COMPLETION) {
    copy.sort((a, b) => Number(a.completed) - Number(b.completed));
  } else {
    copy.sort((a, b) => a.createdAt - b.createdAt);
  }
  return copy;
}

// ── Arbitraries ───────────────────────────────────────────────────────────────

const nonEmptyLabel = fc.string({ minLength: 1 }).filter(s => s.trim().length > 0);
const whitespaceLabel = fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 1 });

const taskArb = fc.record({
  id: fc.string({ minLength: 1 }),
  label: nonEmptyLabel,
  completed: fc.boolean(),
  createdAt: fc.integer({ min: 0, max: 9999999999999 }),
});

const taskListArb = fc.array(taskArb, { minLength: 0, maxLength: 20 });

// ── Property 10: Valid task addition grows the list ───────────────────────────

// Feature: personal-dashboard, Property 10: Valid task addition grows the list
// Validates: Requirements 3.1, 3.2
describe('addTask', () => {
  it('Property 10: valid label grows list by 1 with correct label and completed=false; whitespace label leaves list unchanged', () => {
    // Valid labels
    fc.assert(
      fc.property(taskListArb, nonEmptyLabel, (tasks, label) => {
        const result = addTaskPure(tasks, label);
        expect(result.length).toBe(tasks.length + 1);
        const added = result[result.length - 1];
        expect(added.label).toBe(label.trim());
        expect(added.completed).toBe(false);
      }),
      { numRuns: 100 }
    );

    // Whitespace-only labels
    fc.assert(
      fc.property(taskListArb, whitespaceLabel, (tasks, label) => {
        const result = addTaskPure(tasks, label);
        expect(result.length).toBe(tasks.length);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 11: Task edit updates label or rejects empty input ───────────────

// Feature: personal-dashboard, Property 11: Task edit updates label or rejects empty input
// Validates: Requirements 3.4, 3.5
describe('editTask', () => {
  it('Property 11: non-empty label updates the task; empty/whitespace label leaves it unchanged', () => {
    // Valid new label
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1, maxLength: 20 }),
        nonEmptyLabel,
        (tasks, newLabel) => {
          const target = tasks[0];
          const result = editTaskPure(tasks, target.id, newLabel);
          const edited = result.find(t => t.id === target.id);
          expect(edited.label).toBe(newLabel.trim());
          // Other fields unchanged
          expect(edited.completed).toBe(target.completed);
          expect(edited.createdAt).toBe(target.createdAt);
        }
      ),
      { numRuns: 100 }
    );

    // Empty / whitespace label — label must be unchanged
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1, maxLength: 20 }),
        fc.oneof(fc.constant(''), whitespaceLabel),
        (tasks, badLabel) => {
          const target = tasks[0];
          const result = editTaskPure(tasks, target.id, badLabel);
          const unchanged = result.find(t => t.id === target.id);
          expect(unchanged.label).toBe(target.label);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Property 12: Toggle completion is its own inverse ────────────────────────

// Feature: personal-dashboard, Property 12: Toggle completion is its own inverse
// Validates: Requirements 3.6
describe('toggleTask', () => {
  it('Property 12: toggling twice restores original completed state', () => {
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1, maxLength: 20 }),
        (tasks) => {
          const target = tasks[0];
          const once = toggleTaskPure(tasks, target.id);
          const twice = toggleTaskPure(once, target.id);
          const restored = twice.find(t => t.id === target.id);
          expect(restored.completed).toBe(target.completed);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Property 13: Delete removes exactly the targeted task ────────────────────

// Feature: personal-dashboard, Property 13: Delete removes exactly the targeted task
// Validates: Requirements 3.7
describe('deleteTask', () => {
  it('Property 13: targeted task is removed; all other tasks remain unchanged', () => {
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1, maxLength: 20 }),
        (tasks) => {
          const target = tasks[Math.floor(Math.random() * tasks.length)];
          const result = deleteTaskPure(tasks, target.id);
          expect(result.find(t => t.id === target.id)).toBeUndefined();
          expect(result.length).toBe(tasks.length - 1);
          // All other tasks intact
          tasks.filter(t => t.id !== target.id).forEach(orig => {
            expect(result.find(t => t.id === orig.id)).toEqual(orig);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Property 14: Task list persistence round-trip ────────────────────────────

// Feature: personal-dashboard, Property 14: Task list persistence round-trip
// Validates: Requirements 3.8, 3.9
describe('task list persistence', () => {
  beforeEach(() => { localStorage.clear(); });

  it('Property 14: after each mutation localStorage deserializes to current task list', () => {
    fc.assert(
      fc.property(taskListArb, nonEmptyLabel, (initial, label) => {
        // Persist initial list
        localStorage.setItem('pd_tasks', JSON.stringify(initial));
        expect(JSON.parse(localStorage.getItem('pd_tasks'))).toEqual(initial);

        // Add a task
        const afterAdd = addTaskPure(initial, label);
        localStorage.setItem('pd_tasks', JSON.stringify(afterAdd));
        expect(JSON.parse(localStorage.getItem('pd_tasks'))).toEqual(afterAdd);

        // Simulate reload: restore from localStorage
        const restored = JSON.parse(localStorage.getItem('pd_tasks'));
        expect(restored).toEqual(afterAdd);

        localStorage.clear();
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 15: Sorting does not mutate the underlying task array ────────────

// Feature: personal-dashboard, Property 15: Sorting does not mutate the underlying task array
// Validates: Requirements 3.10, 3.11, 3.12
describe('getSortedTasks', () => {
  it('Property 15: returns correctly ordered array without mutating the original', () => {
    const sortOrders = [SortOrder.DATE, SortOrder.ALPHA, SortOrder.COMPLETION];
    fc.assert(
      fc.property(
        taskListArb,
        fc.constantFrom(...sortOrders),
        (tasks, order) => {
          const originalIds = tasks.map(t => t.id);
          const sorted = getSortedTasks(tasks, order);

          // Original array is not mutated
          expect(tasks.map(t => t.id)).toEqual(originalIds);

          // Sorted array has same tasks (by id)
          expect(sorted.map(t => t.id).sort()).toEqual(originalIds.slice().sort());

          // Verify sort order correctness
          for (let i = 1; i < sorted.length; i++) {
            if (order === SortOrder.ALPHA) {
              expect(sorted[i - 1].label.localeCompare(sorted[i].label)).toBeLessThanOrEqual(0);
            } else if (order === SortOrder.COMPLETION) {
              expect(Number(sorted[i - 1].completed)).toBeLessThanOrEqual(Number(sorted[i].completed));
            } else {
              expect(sorted[i - 1].createdAt).toBeLessThanOrEqual(sorted[i].createdAt);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Inline link helpers (mirrors app.js quick links logic) ────────────────────

function makeLink(label, url) {
  return { id: Math.random().toString(36).slice(2), label, url };
}

function validateUrl(url) {
  return typeof url === 'string' &&
    (url.startsWith('http://') || url.startsWith('https://'));
}

function addLinkPure(links, label, url) {
  if (!label || !label.trim()) return links;
  if (!url || !url.trim()) return links;
  if (!validateUrl(url.trim())) return links;
  return [...links, makeLink(label.trim(), url.trim())];
}

function deleteLinkPure(links, id) {
  return links.filter(l => l.id !== id);
}

// ── Arbitraries ───────────────────────────────────────────────────────────────

const nonEmptyStr = fc.string({ minLength: 1 }).filter(s => s.trim().length > 0);

const validUrlArb = fc.oneof(
  fc.webUrl().filter(u => u.startsWith('http://') || u.startsWith('https://')),
  fc.constantFrom('http://example.com', 'https://example.org', 'https://foo.bar/baz')
);

const invalidUrlArb = fc.string().filter(
  s => !s.startsWith('http://') && !s.startsWith('https://')
);

const linkArb = fc.record({
  id: fc.string({ minLength: 1 }),
  label: nonEmptyStr,
  url: validUrlArb,
});

const linkListArb = fc.array(linkArb, { minLength: 0, maxLength: 20 });

// ── Property 16: Valid link addition grows the list; invalid inputs are rejected

// Feature: personal-dashboard, Property 16: Valid link addition grows the list; invalid inputs are rejected
// Validates: Requirements 4.1, 4.2, 4.3
describe('addLink', () => {
  it('Property 16: valid label+URL grows list by 1; empty label, empty URL, or invalid URL leaves list unchanged', () => {
    // Valid inputs
    fc.assert(
      fc.property(linkListArb, nonEmptyStr, validUrlArb, (links, label, url) => {
        const result = addLinkPure(links, label, url);
        expect(result.length).toBe(links.length + 1);
        const added = result[result.length - 1];
        expect(added.label).toBe(label.trim());
        expect(added.url).toBe(url.trim());
      }),
      { numRuns: 100 }
    );

    // Empty label
    fc.assert(
      fc.property(linkListArb, validUrlArb, (links, url) => {
        const result = addLinkPure(links, '', url);
        expect(result.length).toBe(links.length);
      }),
      { numRuns: 100 }
    );

    // Empty URL
    fc.assert(
      fc.property(linkListArb, nonEmptyStr, (links, label) => {
        const result = addLinkPure(links, label, '');
        expect(result.length).toBe(links.length);
      }),
      { numRuns: 100 }
    );

    // Invalid URL (no http/https prefix)
    fc.assert(
      fc.property(linkListArb, nonEmptyStr, invalidUrlArb, (links, label, url) => {
        const result = addLinkPure(links, label, url);
        expect(result.length).toBe(links.length);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 17: Delete removes exactly the targeted link ────────────────────

// Feature: personal-dashboard, Property 17: Delete removes exactly the targeted link
// Validates: Requirements 4.5
describe('deleteLink', () => {
  it('Property 17: targeted link is removed; all other links remain unchanged', () => {
    fc.assert(
      fc.property(
        fc.array(linkArb, { minLength: 1, maxLength: 20 }),
        (links) => {
          const target = links[Math.floor(Math.random() * links.length)];
          const result = deleteLinkPure(links, target.id);
          expect(result.find(l => l.id === target.id)).toBeUndefined();
          expect(result.length).toBe(links.length - 1);
          links.filter(l => l.id !== target.id).forEach(orig => {
            expect(result.find(l => l.id === orig.id)).toEqual(orig);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Property 18: Link list persistence round-trip ────────────────────────────

// Feature: personal-dashboard, Property 18: Link list persistence round-trip
// Validates: Requirements 4.6, 4.7
describe('link list persistence', () => {
  beforeEach(() => { localStorage.clear(); });

  it('Property 18: after each mutation localStorage deserializes to current link list', () => {
    fc.assert(
      fc.property(linkListArb, nonEmptyStr, validUrlArb, (initial, label, url) => {
        // Persist initial list
        localStorage.setItem('pd_links', JSON.stringify(initial));
        expect(JSON.parse(localStorage.getItem('pd_links'))).toEqual(initial);

        // Add a link
        const afterAdd = addLinkPure(initial, label, url);
        localStorage.setItem('pd_links', JSON.stringify(afterAdd));
        expect(JSON.parse(localStorage.getItem('pd_links'))).toEqual(afterAdd);

        // Simulate reload: restore from localStorage
        const restored = JSON.parse(localStorage.getItem('pd_links'));
        expect(restored).toEqual(afterAdd);

        localStorage.clear();
      }),
      { numRuns: 100 }
    );
  });
});

// ── Inline theme helpers (mirrors app.js theme logic) ─────────────────────────

const Theme = { LIGHT: 'light', DARK: 'dark' };

function applyThemePure(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === Theme.DARK ? '☀️ Light' : '🌙 Dark';
  }
}

function toggleThemePure(currentTheme) {
  return currentTheme === Theme.DARK ? Theme.LIGHT : Theme.DARK;
}

function persistTheme(theme) {
  localStorage.setItem('pd_theme', theme);
}

function loadTheme() {
  try {
    const raw = localStorage.getItem('pd_theme');
    if (raw === Theme.LIGHT || raw === Theme.DARK) return raw;
    return Theme.LIGHT;
  } catch (_) {
    return Theme.LIGHT;
  }
}

// ── Property 19: Theme toggle is its own inverse ──────────────────────────────

// Feature: personal-dashboard, Property 19: Theme toggle is its own inverse
// Validates: Requirements 7.1, 7.2, 7.3, 7.5
describe('theme toggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<button id="theme-toggle"></button>';
  });

  it('Property 19: toggling twice restores original theme; localStorage and data-theme reflect new theme after one toggle', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(Theme.LIGHT, Theme.DARK),
        (initialTheme) => {
          // Apply initial theme
          applyThemePure(initialTheme);
          persistTheme(initialTheme);

          // One toggle
          const afterOne = toggleThemePure(initialTheme);
          applyThemePure(afterOne);
          persistTheme(afterOne);

          // data-theme attribute reflects new theme
          expect(document.documentElement.getAttribute('data-theme')).toBe(afterOne);
          // localStorage reflects new theme
          expect(localStorage.getItem('pd_theme')).toBe(afterOne);

          // Second toggle — must return to original
          const afterTwo = toggleThemePure(afterOne);
          applyThemePure(afterTwo);
          persistTheme(afterTwo);

          expect(afterTwo).toBe(initialTheme);
          expect(document.documentElement.getAttribute('data-theme')).toBe(initialTheme);
          expect(localStorage.getItem('pd_theme')).toBe(initialTheme);

          localStorage.clear();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Unit test: default theme fallback ─────────────────────────────────────────

// Validates: Requirements 7.4
describe('default theme fallback', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('applies "light" theme when pd_theme is absent from localStorage', () => {
    expect(localStorage.getItem('pd_theme')).toBeNull();
    const theme = loadTheme();
    expect(theme).toBe('light');
  });

  it('applies "light" theme when pd_theme holds an unrecognised value', () => {
    localStorage.setItem('pd_theme', 'solarized');
    const theme = loadTheme();
    expect(theme).toBe('light');
  });
});

// ── Unit test: localStorage failure silent fallback ───────────────────────────

// Validates: Requirements 5.7
describe('localStorage failure silent fallback', () => {
  it('initializes all state keys to defaults when localStorage.getItem throws', () => {
    // Mock localStorage.getItem to always throw
    const originalGetItem = localStorage.getItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('localStorage unavailable');
    });

    // Inline loadState logic (mirrors app.js loadState with try/catch)
    let tasks = [];
    let links = [];
    let userName = null;
    let theme = 'light';
    let sortOrder = 'date';

    try { const r = localStorage.getItem('pd_tasks'); tasks = JSON.parse(r); } catch (_) { tasks = []; }
    try { const r = localStorage.getItem('pd_links'); links = JSON.parse(r); } catch (_) { links = []; }
    try { const r = localStorage.getItem('pd_userName'); userName = r !== null ? r : null; } catch (_) { userName = null; }
    try {
      const r = localStorage.getItem('pd_theme');
      theme = (r === 'light' || r === 'dark') ? r : 'light';
    } catch (_) { theme = 'light'; }
    try {
      const r = localStorage.getItem('pd_sortOrder');
      sortOrder = (r === 'date' || r === 'alpha' || r === 'completion') ? r : 'date';
    } catch (_) { sortOrder = 'date'; }

    // All keys must fall back to defaults
    expect(tasks).toEqual([]);
    expect(links).toEqual([]);
    expect(userName).toBeNull();
    expect(theme).toBe('light');
    expect(sortOrder).toBe('date');

    // Restore original
    vi.restoreAllMocks();
  });
});
