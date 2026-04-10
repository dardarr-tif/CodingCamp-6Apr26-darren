# Design Document: Personal Dashboard

## Overview

The Personal Dashboard is a self-contained, single-page web application built with HTML, CSS, and Vanilla JavaScript. It runs entirely in the browser with no backend, no build tools, and no external dependencies. All state is persisted to `localStorage`. The app is designed to fit within a 1280×720 viewport without scrolling and must work as both a standalone web page and a browser extension.

The four core widgets are:
- **Greeting Widget** — live clock, date, time-based greeting, optional user name
- **Focus Timer** — 25-minute Pomodoro-style countdown
- **To-Do List** — task management with sorting
- **Quick Links** — saved URL shortcuts

A light/dark theme toggle is available globally and persisted across sessions.

---

## Architecture

The application follows a simple **Model-View-Controller (MVC)** pattern implemented in plain JavaScript, without any framework. All logic lives in a single `app.js` file (or a small set of module-style files), with `index.html` providing the DOM skeleton and `styles.css` providing all visual styling.

```mermaid
graph TD
    A[index.html - DOM Shell] --> B[app.js - Controller]
    B --> C[State / Model]
    C --> D[localStorage]
    B --> E[Render Functions - View]
    E --> A
    B --> F[Event Listeners]
    F --> B
```

### Key Design Decisions

- **No frameworks**: Keeps the app portable and extension-friendly. DOM manipulation is straightforward given the limited widget count.
- **Single source of truth**: All mutable state lives in a `state` object in memory. Every mutation goes through a `setState()` helper that also persists to `localStorage` and triggers a re-render of the affected widget.
- **Interval management**: The focus timer uses a single `setInterval` handle stored in state. Start/stop/reset all operate on this handle to prevent duplicate intervals.
- **Sort is a view concern**: Sorting does not mutate the underlying task array. The render function applies the sort order at render time.

---

## Components and Interfaces

### Greeting Widget

Responsibilities:
- Display current time (HH:MM), updated every second via `setInterval`
- Display current date in human-readable format
- Derive and display a time-based greeting string
- Allow user to set/clear an optional display name, persisted to `localStorage`

Key functions:
```
getGreeting(hour: number): string
  // Returns "Good Morning" | "Good Afternoon" | "Good Evening" | "Good Night"

formatTime(date: Date): string
  // Returns "HH:MM"

formatDate(date: Date): string
  // Returns e.g. "Monday, July 14 2025"

renderGreeting(state: State): void
  // Updates greeting DOM nodes

handleNameSubmit(event: Event): void
  // Reads name input, updates state, persists
```

### Focus Timer

Responsibilities:
- Maintain countdown from 25:00 in seconds
- Start, stop, reset controls
- Disable start button while running
- Signal completion visually (and optionally audibly) at 00:00

Key functions:
```
startTimer(): void
stopTimer(): void
resetTimer(): void
renderTimer(state: State): void
  // Updates displayed MM:SS and button disabled states
onTimerTick(): void
  // Decrements seconds, checks for 00:00, calls renderTimer
```

### To-Do List

Responsibilities:
- Add tasks (non-empty label required)
- Edit tasks inline (non-empty label required)
- Toggle completion state
- Delete tasks
- Sort tasks at render time by: creation date (default), alphabetical, completion state
- Persist full task array to `localStorage` on every mutation

Key functions:
```
addTask(label: string): void
editTask(id: string, newLabel: string): void
toggleTask(id: string): void
deleteTask(id: string): void
getSortedTasks(tasks: Task[], order: SortOrder): Task[]
renderTodoList(state: State): void
```

### Quick Links

Responsibilities:
- Add links (label + valid URL required; URL must start with `http://` or `https://`)
- Delete links
- Open links in new tab
- Persist link array to `localStorage` on every mutation

Key functions:
```
addLink(label: string, url: string): void
deleteLink(id: string): void
validateUrl(url: string): boolean
  // Returns true if url starts with "http://" or "https://"
renderQuickLinks(state: State): void
```

### Theme Toggle

Responsibilities:
- Toggle between `"light"` and `"dark"` themes
- Apply theme by setting a `data-theme` attribute on `<html>` or `<body>`
- Persist theme to `localStorage`
- Default to `"light"` when no persisted value exists

Key functions:
```
applyTheme(theme: Theme): void
  // Sets data-theme attribute, updates toggle button label/icon
toggleTheme(): void
```

### State Manager

Central `state` object and mutation helper:

```
interface State {
  userName: string | null
  tasks: Task[]
  links: Link[]
  sortOrder: SortOrder
  theme: Theme
  timerSeconds: number
  timerRunning: boolean
  timerIntervalId: number | null
}

setState(patch: Partial<State>): void
  // Merges patch into state, persists relevant keys to localStorage,
  // triggers re-render of affected widgets
```

---

## Data Models

### Task

```js
{
  id: string,          // crypto.randomUUID() or Date.now().toString()
  label: string,       // non-empty display text
  completed: boolean,  // false by default
  createdAt: number    // Unix timestamp (ms) from Date.now()
}
```

### Link

```js
{
  id: string,    // crypto.randomUUID() or Date.now().toString()
  label: string, // non-empty display text
  url: string    // must start with "http://" or "https://"
}
```

### SortOrder

```js
type SortOrder = "date" | "alpha" | "completion"
// "date"       — ascending by createdAt (default)
// "alpha"      — ascending alphabetical by label
// "completion" — incomplete tasks first
```

### Theme

```js
type Theme = "light" | "dark"
```

### localStorage Keys

| Key                    | Value type | Description                        |
|------------------------|------------|------------------------------------|
| `pd_tasks`             | JSON array | Array of Task objects              |
| `pd_links`             | JSON array | Array of Link objects              |
| `pd_userName`          | string     | User's display name, or absent     |
| `pd_theme`             | string     | `"light"` or `"dark"`             |
| `pd_sortOrder`         | string     | `"date"`, `"alpha"`, `"completion"`|

All reads are wrapped in `try/catch`. On any failure, the app initializes with empty/default state silently.

---


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Time formatting is always HH:MM

*For any* `Date` object, `formatTime(date)` must return a string matching the pattern `HH:MM` where HH is the zero-padded 24-hour hour and MM is the zero-padded minute, and the values must equal `date.getHours()` and `date.getMinutes()` respectively.

**Validates: Requirements 1.1**

---

### Property 2: Date formatting contains all required components

*For any* `Date` object, `formatDate(date)` must return a string that contains the full weekday name, the full month name, the numeric day, and the four-digit year corresponding to that date.

**Validates: Requirements 1.2**

---

### Property 3: Greeting maps correctly to time of day

*For any* integer hour in [0, 23], `getGreeting(hour)` must return:
- `"Good Morning"` when hour ∈ [5, 11]
- `"Good Afternoon"` when hour ∈ [12, 17]
- `"Good Evening"` when hour ∈ [18, 21]
- `"Good Night"` when hour ∈ [22, 23] or hour ∈ [0, 4]

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Greeting includes name if and only if name is set

*For any* hour and any non-empty name string, the full greeting string must contain the name. *For any* hour with no name set (null or empty string), the full greeting string must not contain a comma or trailing name suffix.

**Validates: Requirements 1.7, 1.8**

---

### Property 5: User name persistence round-trip

*For any* non-empty string submitted as a user name, after the submit handler runs, `localStorage.getItem("pd_userName")` must equal that string. When an empty string is submitted, `localStorage.getItem("pd_userName")` must be null or absent. On subsequent load, the state must restore the persisted value.

**Validates: Requirements 1.9, 1.10, 1.11**

---

### Property 6: Timer tick decrements by exactly one second

*For any* timer state with `timerSeconds > 0` and `timerRunning = true`, after one call to `onTimerTick()`, `timerSeconds` must decrease by exactly 1 and the rendered display must show the updated MM:SS value.

**Validates: Requirements 2.2, 2.3**

---

### Property 7: Stopping the timer freezes the countdown

*For any* running timer state, after calling `stopTimer()`, `timerRunning` must be false and subsequent calls to `onTimerTick()` must not change `timerSeconds`.

**Validates: Requirements 2.4**

---

### Property 8: Reset always returns timer to initial state

*For any* timer state (any `timerSeconds` value, running or stopped), after calling `resetTimer()`, `timerSeconds` must equal 1500 and `timerRunning` must be false.

**Validates: Requirements 2.5**

---

### Property 9: Start button is disabled while timer is running

*For any* state where `timerRunning = true`, the rendered timer DOM must have the start button in a disabled state.

**Validates: Requirements 2.7**

---

### Property 10: Valid task addition grows the list

*For any* task list and any non-empty, non-whitespace-only string label, calling `addTask(label)` must increase the task list length by exactly 1 and the new task must appear in the list with the given label and `completed = false`. *For any* string composed entirely of whitespace, `addTask` must leave the task list unchanged.

**Validates: Requirements 3.1, 3.2**

---

### Property 11: Task edit updates label or rejects empty input

*For any* task in the list and any non-empty, non-whitespace-only new label, calling `editTask(id, newLabel)` must result in that task having `label = newLabel` with all other fields unchanged. *For any* empty or whitespace-only new label, the task's label must remain unchanged.

**Validates: Requirements 3.4, 3.5**

---

### Property 12: Toggle completion is its own inverse

*For any* task, calling `toggleTask(id)` twice must return the task to its original `completed` state (round-trip idempotence).

**Validates: Requirements 3.6**

---

### Property 13: Delete removes exactly the targeted task

*For any* task list containing a task with a given id, calling `deleteTask(id)` must result in a list that does not contain any task with that id, and all other tasks must remain unchanged.

**Validates: Requirements 3.7**

---

### Property 14: Task list persistence round-trip

*For any* sequence of task mutations (add, edit, toggle, delete), after each mutation `localStorage.getItem("pd_tasks")` must deserialize to an array equal to the current in-memory task list. On subsequent load, the restored task list must equal the persisted list.

**Validates: Requirements 3.8, 3.9**

---

### Property 15: Sorting does not mutate the underlying task array

*For any* task list and any `SortOrder`, calling `getSortedTasks(tasks, order)` must return an array containing exactly the same task objects (by id) as the input, in the correct order for that sort mode, and the original `tasks` array must be unchanged.

**Validates: Requirements 3.10, 3.11, 3.12**

---

### Property 16: Valid link addition grows the list; invalid inputs are rejected

*For any* non-empty label and URL starting with `"http://"` or `"https://"`, calling `addLink(label, url)` must increase the link list length by exactly 1. *For any* empty label, empty URL, or URL not starting with `"http://"` or `"https://"`, `addLink` must leave the link list unchanged.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 17: Delete removes exactly the targeted link

*For any* link list containing a link with a given id, calling `deleteLink(id)` must result in a list that does not contain any link with that id, and all other links must remain unchanged.

**Validates: Requirements 4.5**

---

### Property 18: Link list persistence round-trip

*For any* sequence of link mutations (add, delete), after each mutation `localStorage.getItem("pd_links")` must deserialize to an array equal to the current in-memory link list. On subsequent load, the restored link list must equal the persisted list.

**Validates: Requirements 4.6, 4.7**

---

### Property 19: Theme toggle is its own inverse

*For any* current theme, calling `toggleTheme()` twice must return the theme to its original value. After a single `toggleTheme()`, `localStorage.getItem("pd_theme")` must equal the new theme value, and the `data-theme` attribute on the document root must reflect the new theme.

**Validates: Requirements 7.1, 7.2, 7.3, 7.5**

---

## Error Handling

### localStorage Failures

All reads from `localStorage` are wrapped in `try/catch`. If `getItem` throws or returns unparseable JSON, the affected state key initializes to its default value:

| Key           | Default on failure |
|---------------|--------------------|
| `pd_tasks`    | `[]`               |
| `pd_links`    | `[]`               |
| `pd_userName` | `null`             |
| `pd_theme`    | `"light"`          |
| `pd_sortOrder`| `"date"`           |

No error is surfaced to the user (Requirement 5.7).

### Input Validation

- Task label empty/whitespace → inline validation message shown, task not added/updated
- Link label empty → inline validation message shown, link not added
- Link URL empty or missing `http://`/`https://` prefix → inline validation message shown, link not added
- Timer cannot be started if already running (start button disabled)

### Timer Boundary

When `onTimerTick` decrements `timerSeconds` to 0, the interval is cleared, `timerRunning` is set to false, and a visual signal (e.g., flashing display or alert banner) is shown. No negative values are possible.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and edge cases
- **Property tests** verify universal correctness across randomized inputs

### Property-Based Testing Library

For a Vanilla JS project with no build tools, use **[fast-check](https://github.com/dubzzz/fast-check)** loaded via CDN in the test HTML file, or via npm in a minimal test runner setup (e.g., `vitest` with `fast-check`). Each property test must run a minimum of **100 iterations**.

Each property test must be tagged with a comment in this format:
```
// Feature: personal-dashboard, Property N: <property_text>
```

### Property Tests (one test per property)

| Property | Test description |
|----------|-----------------|
| P1 | Generate random Date objects; assert formatTime output matches HH:MM and correct values |
| P2 | Generate random Date objects; assert formatDate output contains weekday, month, day, year |
| P3 | Generate random integers 0–23; assert getGreeting returns the correct string per range |
| P4 | Generate random hours and name strings; assert greeting contains name iff name is non-empty |
| P5 | Generate random non-empty strings; submit as name; assert localStorage round-trip |
| P6 | Generate random timerSeconds > 0; call onTimerTick; assert decrement by 1 and display match |
| P7 | Generate random running timer states; call stopTimer; assert frozen on subsequent ticks |
| P8 | Generate random timer states; call resetTimer; assert timerSeconds=1500, timerRunning=false |
| P9 | Generate running timer states; assert start button disabled in rendered DOM |
| P10 | Generate random task lists and labels; assert addTask behavior for valid and whitespace inputs |
| P11 | Generate random tasks and labels; assert editTask updates or rejects correctly |
| P12 | Generate random tasks; call toggleTask twice; assert original completion state restored |
| P13 | Generate random task lists; call deleteTask; assert targeted task removed, others intact |
| P14 | Generate random mutation sequences; assert localStorage reflects current task list after each |
| P15 | Generate random task lists and sort orders; assert getSortedTasks correctness and non-mutation |
| P16 | Generate random labels and URLs; assert addLink behavior for valid and invalid inputs |
| P17 | Generate random link lists; call deleteLink; assert targeted link removed, others intact |
| P18 | Generate random mutation sequences; assert localStorage reflects current link list after each |
| P19 | Generate random themes; call toggleTheme twice; assert round-trip and localStorage/DOM sync |

### Unit Tests

- Timer initializes to 25:00 (Requirement 2.1)
- Timer stops at 00:00 and shows completion signal (Requirement 2.6 edge case)
- Empty task label shows validation message (Requirement 3.2 edge case)
- Empty edit label restores previous label (Requirement 3.5 edge case)
- Empty link label or URL shows validation message (Requirement 4.2 edge case)
- Invalid URL (no http/https) shows validation message (Requirement 4.3)
- localStorage failure initializes to defaults silently (Requirement 5.7 edge case)
- Default theme is "light" when no persisted value (Requirement 7.4 edge case)
- Sort order persists across simulated reload (Requirement 3.12)
