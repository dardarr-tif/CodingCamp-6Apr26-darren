# Requirements Document

## Introduction

A personal dashboard web app built with HTML, CSS, and Vanilla JavaScript. It runs entirely in the browser with no backend, using Local Storage for persistence. The dashboard provides four core widgets: a greeting with live time/date and optional custom user name, a focus timer, a to-do list with sorting, and a quick links panel. The dashboard also supports a light/dark mode toggle persisted across sessions.

## Glossary

- **Dashboard**: The main single-page web application containing all widgets.
- **Greeting_Widget**: The component that displays the current time, date, and a time-based greeting message.
- **Focus_Timer**: The countdown timer component set to 25 minutes by default.
- **Todo_List**: The task management component for adding, editing, completing, and deleting tasks.
- **Quick_Links**: The component that displays user-defined shortcut buttons to external URLs.
- **Local_Storage**: The browser's built-in client-side key-value storage API.
- **Task**: A single to-do item with a text label and a completion state.
- **Link**: A user-defined entry consisting of a label and a URL stored in Quick_Links.
- **User_Name**: An optional display name entered by the user, shown as part of the greeting message.
- **Sort_Order**: The ordering applied to the Task list — either by creation date (default), alphabetical by label, or completion state.
- **Theme**: The visual color scheme of the Dashboard, either "light" or "dark".

---

## Requirements

### Requirement 1: Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a personalized greeting, so that I have immediate context when I open the dashboard.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updated every second.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., Monday, July 14 2025).
3. WHEN the current time is between 05:00 and 11:59, THE Greeting_Widget SHALL display the message "Good Morning".
4. WHEN the current time is between 12:00 and 17:59, THE Greeting_Widget SHALL display the message "Good Afternoon".
5. WHEN the current time is between 18:00 and 21:59, THE Greeting_Widget SHALL display the message "Good Evening".
6. WHEN the current time is between 22:00 and 04:59, THE Greeting_Widget SHALL display the message "Good Night".
7. WHERE a User_Name has been set, THE Greeting_Widget SHALL append the User_Name to the greeting message (e.g., "Good Morning, Alex").
8. WHERE no User_Name has been set, THE Greeting_Widget SHALL display the greeting message without a name suffix.
9. WHEN the user submits a non-empty value in the name input field, THE Greeting_Widget SHALL update the User_Name and persist it to Local_Storage.
10. IF the user clears the name input field and submits, THEN THE Greeting_Widget SHALL remove the User_Name and revert to the greeting message without a name suffix.
11. WHEN the Dashboard loads, THE Greeting_Widget SHALL restore the User_Name from Local_Storage.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can manage focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialize with a countdown value of 25 minutes (25:00).
2. WHEN the user activates the start control, THE Focus_Timer SHALL begin counting down in one-second intervals.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second.
4. WHEN the user activates the stop control, THE Focus_Timer SHALL pause the countdown at the current value.
5. WHEN the user activates the reset control, THE Focus_Timer SHALL return the countdown value to 25:00 and stop any active countdown.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a visual or audible signal to the user.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the start control to prevent duplicate intervals.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to manage a list of tasks with add, edit, complete, and delete actions, so that I can track what I need to do.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task label, THE Todo_List SHALL add a new Task to the list.
2. IF the user submits an empty task label, THEN THE Todo_List SHALL reject the submission and display an inline validation message.
3. WHEN the user activates the edit control on a Task, THE Todo_List SHALL allow the user to modify the Task's text label inline.
4. WHEN the user confirms an edit with a non-empty label, THE Todo_List SHALL update the Task's text label.
5. IF the user confirms an edit with an empty label, THEN THE Todo_List SHALL reject the update and restore the previous label.
6. WHEN the user activates the complete control on a Task, THE Todo_List SHALL toggle the Task's completion state.
7. WHEN the user activates the delete control on a Task, THE Todo_List SHALL remove the Task from the list.
8. WHEN any Task is added, edited, completed, or deleted, THE Todo_List SHALL persist the updated task list to Local_Storage.
9. WHEN the Dashboard loads, THE Todo_List SHALL restore all Tasks from Local_Storage.
10. WHEN the user selects a Sort_Order, THE Todo_List SHALL re-render the task list in the selected order without modifying the underlying Task data.
11. THE Todo_List SHALL support the following Sort_Order values: creation date ascending (default), alphabetical by label ascending, and completion state (incomplete tasks first).
12. WHEN the Dashboard loads, THE Todo_List SHALL apply the Sort_Order that was last selected by the user, restored from Local_Storage.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and access shortcut buttons to my favorite websites, so that I can navigate quickly without typing URLs.

#### Acceptance Criteria

1. WHEN the user provides a label and a valid URL and activates the add control, THE Quick_Links SHALL add a new Link entry.
2. IF the user submits a Link with an empty label or an empty URL, THEN THE Quick_Links SHALL reject the submission and display an inline validation message.
3. IF the user submits a URL that does not begin with "http://" or "https://", THEN THE Quick_Links SHALL reject the submission and display an inline validation message.
4. WHEN the user activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
5. WHEN the user activates the delete control on a Link, THE Quick_Links SHALL remove the Link entry.
6. WHEN any Link is added or deleted, THE Quick_Links SHALL persist the updated link list to Local_Storage.
7. WHEN the Dashboard loads, THE Quick_Links SHALL restore all Links from Local_Storage.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my tasks and quick links to survive page refreshes, so that I don't lose my data between sessions.

#### Acceptance Criteria

1. THE Dashboard SHALL use the browser Local_Storage API as the sole data persistence mechanism.
2. THE Dashboard SHALL store Task data under a dedicated Local_Storage key.
3. THE Dashboard SHALL store Link data under a dedicated Local_Storage key.
4. THE Dashboard SHALL store User_Name data under a dedicated Local_Storage key.
5. THE Dashboard SHALL store the active Theme under a dedicated Local_Storage key.
6. THE Dashboard SHALL store the active Sort_Order under a dedicated Local_Storage key.
7. IF Local_Storage is unavailable or read fails, THEN THE Dashboard SHALL initialize with an empty state and display no error to the user.

---

### Requirement 6: Layout and Visual Design

**User Story:** As a user, I want a clean, readable layout, so that I can use the dashboard comfortably without visual clutter.

#### Acceptance Criteria

1. THE Dashboard SHALL display all four widgets (Greeting_Widget, Focus_Timer, Todo_List, Quick_Links) on a single page without requiring scrolling on a 1280×720 viewport.
2. THE Dashboard SHALL apply a consistent typographic scale with a minimum body font size of 14px.
3. THE Dashboard SHALL render correctly in Chrome, Firefox, Edge, and Safari without layout breakage.
4. THE Dashboard SHALL load and display all widgets within 2 seconds on a standard broadband connection.

---

### Requirement 7: Light/Dark Mode

**User Story:** As a user, I want to toggle between a light and dark color scheme, so that I can use the dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a toggle control that switches the active Theme between "light" and "dark".
2. WHEN the user activates the theme toggle control, THE Dashboard SHALL apply the selected Theme to all widgets and the page background without requiring a page reload.
3. WHEN the Dashboard loads and a Theme has been previously persisted, THE Dashboard SHALL apply the persisted Theme before rendering any content.
4. WHEN the Dashboard loads and no Theme has been previously persisted, THE Dashboard SHALL apply the "light" Theme as the default.
5. WHEN the active Theme changes, THE Dashboard SHALL persist the new Theme value to Local_Storage.
6. THE Dashboard SHALL ensure that all text and interactive elements meet a minimum contrast ratio of 4.5:1 against their background in both the "light" and "dark" Theme.
