# Implementation Plan: Personal Dashboard

## Overview

Implement a self-contained single-page dashboard in plain HTML, CSS, and Vanilla JavaScript. The build follows the MVC pattern described in the design: `index.html` as the DOM shell, `styles.css` for all visual styling, and `app.js` for all controller/model logic. A separate `app.test.js` file (run with vitest + fast-check) covers property-based and unit tests.

## Tasks

- [x] 1. Scaffold project files and core state model
  - Create `index.html` with semantic widget sections (greeting, timer, todo, quick-links) and a theme-toggle button
  - Create `styles.css` with CSS custom properties for light/dark themes, a `[data-theme="dark"]` override block, base typography (min 14px body), and a four-column grid layout targeting 1280×720
  - Create `app.js` with the `State` object, `setState()` helper (merges patch, persists relevant localStorage keys inside try/catch, calls affected render functions), and `loadState()` (reads all five `pd_*` keys with try/catch, falls back to defaults)
  - Define `SortOrder` and `Theme` type constants and the `Task` / `Link` factory functions
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2_

- [x] 2. Implement Greeting Widget
  - [x] 2.1 Implement `formatTime`, `formatDate`, and `getGreeting` pure functions
    - `formatTime(date)` → zero-padded `HH:MM`
    - `formatDate(date)` → e.g. `"Monday, July 14 2025"`
    - `getGreeting(hour)` → correct string for each of the four time ranges
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 2.2 Write property test for `formatTime` (Property 1)
    - **Property 1: Time formatting is always HH:MM**
    - **Validates: Requirements 1.1**

  - [x] 2.3 Write property test for `formatDate` (Property 2)
    - **Property 2: Date formatting contains all required components**
    - **Validates: Requirements 1.2**

  - [x] 2.4 Write property test for `getGreeting` (Property 3)
    - **Property 3: Greeting maps correctly to time of day**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**

  - [x] 2.5 Implement `renderGreeting` and `handleNameSubmit`
    - `renderGreeting(state)` updates time, date, and greeting DOM nodes; appends name when set (Property 4)
    - `handleNameSubmit(event)` reads input, calls `setState` to update `userName`, persists to `pd_userName`; clears key on empty submit
    - Wire up `setInterval` (1 s) to call `renderGreeting` on load
    - _Requirements: 1.7, 1.8, 1.9, 1.10, 1.11_

  - [x] 2.6 Write property test for greeting name inclusion (Property 4)
    - **Property 4: Greeting includes name if and only if name is set**
    - **Validates: Requirements 1.7, 1.8**

  - [x] 2.7 Write property test for user name persistence round-trip (Property 5)
    - **Property 5: User name persistence round-trip**
    - **Validates: Requirements 1.9, 1.10, 1.11**

- [x] 3. Implement Focus Timer
  - [x] 3.1 Implement `startTimer`, `stopTimer`, `resetTimer`, `onTimerTick`, and `renderTimer`
    - `renderTimer(state)` displays `MM:SS` and disables the start button when `timerRunning = true`
    - `onTimerTick()` decrements `timerSeconds` by 1; at 0 clears interval, sets `timerRunning = false`, shows completion signal
    - `startTimer` / `stopTimer` / `resetTimer` manage the `timerIntervalId` handle
    - Initialize display to `25:00` on load
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [x] 3.2 Write property test for timer tick decrement (Property 6)
    - **Property 6: Timer tick decrements by exactly one second**
    - **Validates: Requirements 2.2, 2.3**

  - [x] 3.3 Write property test for stop freezes countdown (Property 7)
    - **Property 7: Stopping the timer freezes the countdown**
    - **Validates: Requirements 2.4**

  - [x] 3.4 Write property test for reset returns to initial state (Property 8)
    - **Property 8: Reset always returns timer to initial state**
    - **Validates: Requirements 2.5**

  - [x] 3.5 Write property test for start button disabled while running (Property 9)
    - **Property 9: Start button is disabled while timer is running**
    - **Validates: Requirements 2.7**

  - [x] 3.6 Write unit test for timer boundary at 00:00
    - Assert timer stops automatically and completion signal appears
    - _Requirements: 2.6_

- [ ] 4. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement To-Do List
  - [x] 5.1 Implement `addTask`, `editTask`, `toggleTask`, `deleteTask`, and `getSortedTasks`
    - Each mutation calls `setState` which persists the updated array to `pd_tasks`
    - `addTask` rejects empty/whitespace labels and shows inline validation message
    - `editTask` rejects empty/whitespace labels and restores previous label
    - `getSortedTasks(tasks, order)` returns a new sorted array without mutating the input
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11_

  - [x] 5.2 Write property test for valid task addition (Property 10)
    - **Property 10: Valid task addition grows the list**
    - **Validates: Requirements 3.1, 3.2**

  - [x] 5.3 Write property test for task edit (Property 11)
    - **Property 11: Task edit updates label or rejects empty input**
    - **Validates: Requirements 3.4, 3.5**

  - [x] 5.4 Write property test for toggle completion round-trip (Property 12)
    - **Property 12: Toggle completion is its own inverse**
    - **Validates: Requirements 3.6**

  - [x] 5.5 Write property test for delete removes targeted task (Property 13)
    - **Property 13: Delete removes exactly the targeted task**
    - **Validates: Requirements 3.7**

  - [x] 5.6 Write property test for task list persistence round-trip (Property 14)
    - **Property 14: Task list persistence round-trip**
    - **Validates: Requirements 3.8, 3.9**

  - [x] 5.7 Write property test for sorting non-mutation (Property 15)
    - **Property 15: Sorting does not mutate the underlying task array**
    - **Validates: Requirements 3.10, 3.11, 3.12**

  - [x] 5.8 Implement `renderTodoList` and wire sort-order selector
    - Render tasks using `getSortedTasks` at render time; do not mutate stored array
    - Persist selected sort order to `pd_sortOrder` via `setState`; restore on load
    - _Requirements: 3.10, 3.11, 3.12_

- [x] 6. Implement Quick Links
  - [x] 6.1 Implement `validateUrl`, `addLink`, `deleteLink`, and `renderQuickLinks`
    - `validateUrl(url)` returns true only for `http://` or `https://` prefixed strings
    - `addLink` rejects empty label, empty URL, or invalid URL with inline validation message
    - Each mutation calls `setState` which persists the updated array to `pd_links`
    - Link buttons open URL in new tab (`target="_blank"`, `rel="noopener noreferrer"`)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 6.2 Write property test for valid link addition (Property 16)
    - **Property 16: Valid link addition grows the list; invalid inputs are rejected**
    - **Validates: Requirements 4.1, 4.2, 4.3**

  - [x] 6.3 Write property test for delete removes targeted link (Property 17)
    - **Property 17: Delete removes exactly the targeted link**
    - **Validates: Requirements 4.5**

  - [x] 6.4 Write property test for link list persistence round-trip (Property 18)
    - **Property 18: Link list persistence round-trip**
    - **Validates: Requirements 4.6, 4.7**

- [ ] 7. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement Theme Toggle
  - [x] 8.1 Implement `applyTheme` and `toggleTheme`
    - `applyTheme(theme)` sets `data-theme` attribute on `<html>`, updates toggle button label/icon
    - `toggleTheme()` flips current theme, calls `setState` to persist to `pd_theme`
    - On load, apply persisted theme before any content renders; default to `"light"` when absent
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 8.2 Write property test for theme toggle round-trip (Property 19)
    - **Property 19: Theme toggle is its own inverse**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.5**

  - [x] 8.3 Write unit test for default theme fallback
    - Assert `"light"` is applied when `pd_theme` is absent from localStorage
    - _Requirements: 7.4_

- [x] 9. Wire everything together and validate layout
  - [x] 9.1 Call `loadState()` on `DOMContentLoaded`, then call all render functions and start the greeting clock interval
    - Ensure theme is applied before widgets render to avoid flash of unstyled content
    - _Requirements: 1.11, 3.9, 4.7, 5.7, 7.3_

  - [x] 9.2 Verify layout fits 1280×720 without scrolling and meets 14px minimum font size
    - Adjust CSS grid/flex values as needed
    - _Requirements: 6.1, 6.2_

  - [x] 9.3 Write unit test for localStorage failure silent fallback
    - Mock `localStorage.getItem` to throw; assert all state keys initialize to defaults with no visible error
    - _Requirements: 5.7_

- [ ] 10. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check (CDN or npm) with a minimum of 100 iterations each
- Each property test must include the comment: `// Feature: personal-dashboard, Property N: <property_text>`
- Unit tests cover specific edge cases that complement the property tests
- The timer's `timerIntervalId` is never persisted to localStorage — it resets to null on every page load
