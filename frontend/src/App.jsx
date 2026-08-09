/**
 * FRONTEND MAIN COMPONENT (App.jsx)
 *
 * This file is the primary React component for our Student Task Tracker.
 * It manages the visual interface, user input, loading/error states, and communicates
 * with the Express API (running at http://localhost:5000) using the standard fetch API.
 *
 * Comments are tailored for beginners to reverse-engineer how this React app functions.
 */

import { useState, useEffect, useRef } from 'react';
import './App.css';

// The root URL where our Express backend server is listening for requests.
// Using a relative URL '/tasks' allows the app to work seamlessly in both local development
// (proxied via Vite) and production/deployment (served on the same origin).
const API_URL = '/tasks';

// Key used to remember the user's chosen light/dark theme in localStorage.
const THEME_KEY = 'task-tracker-theme';

/**
 * A tiny custom hook that animates a number toward a target value.
 * It smoothly counts up/down instead of "jumping" so the UI feels alive.
 * @param {number} target - The number we want to display.
 * @returns {number} The currently displayed (animated) number.
 */
function useAnimatedNumber(target) {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);

  useEffect(() => {
    const from = valueRef.current;
    if (from === target) return;

    const startTime = performance.now();
    const duration = 350;

    let frame;
    const step = (now) => {
      // Ease-out curve: fast at first, slowing down near the end
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (target - from) * eased);

      valueRef.current = next;
      setValue(next);

      if (t < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

function App() {
  // --- STATE VARIABLES ---
  // In React, useState creates variables that, when updated via their setter functions,
  // tell React to immediately re-render (refresh) the UI to display the new data.

  // 1. tasks: Holds our array of task objects, e.g., [{ id: "123", title: "Task 1", completed: false }]
  const [tasks, setTasks] = useState([]);

  // 2. taskInput: Keeps track of the current text value inside our form's input text field.
  const [taskInput, setTaskInput] = useState('');

  // 3. loading: Boolean to track if we are waiting for a response from the backend.
  const [loading, setLoading] = useState(true);

  // 4. error: Stores a text error message if an HTTP request fails.
  const [error, setError] = useState(null);

  // 5. filter: Which list to show — 'all', 'active', or 'done'.
  const [filter, setFilter] = useState('all');

  // 6. theme: 'dark' or 'light'. We read the saved value from localStorage on load.
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  // 7. toast: A transient notification (e.g. "Task deleted") with an optional undo action.
  const [toast, setToast] = useState(null);

  // Refs let us keep values that don't trigger re-renders:
  // inputRef -> the text input element, toastTimer -> the auto-dismiss timeout.
  const inputRef = useRef(null);
  const toastTimer = useRef(null);

  // --- DERIVED VALUES (computed fresh on every render) ---
  const doneCount = tasks.filter((task) => task.completed).length;
  const activeCount = tasks.length - doneCount;
  const progress = tasks.length ? (doneCount / tasks.length) * 100 : 0;

  // Animated versions of the counters for a smooth "tick up" effect.
  const animatedActive = useAnimatedNumber(activeCount);
  const animatedDone = useAnimatedNumber(doneCount);

  // The task list filtered by the currently selected tab.
  const visibleTasks = tasks.filter((task) =>
    filter === 'active' ? !task.completed : filter === 'done' ? task.completed : true
  );

  // --- SIDE EFFECTS (useEffect runs code after the component renders) ---

  // Apply the active theme to the <html> element and persist the choice.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore storage errors */
    }
  }, [theme]);

  // Auto-dismiss the toast notification after a few seconds.
  useEffect(() => {
    if (!toast) return;
    toastTimer.current = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(toastTimer.current);
  }, [toast]);

  // Keyboard shortcuts: '/' or Ctrl/Cmd+K focuses the input, Escape blurs it.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        inputRef.current?.blur();
        return;
      }
      const isTyping = document.activeElement === inputRef.current;
      const isShortcut =
        event.key === '/' ||
        (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey));
      if (!isTyping && isShortcut) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch the current task list once when the page first loads.
  useEffect(() => {
    fetchTasks();
  }, []);

  // --- HTTP API ACTIONS ---

  /**
   * GET /tasks
   * Fetches the current task list from our Express backend.
   */
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error('Could not retrieve tasks from backend server.');
      }

      const data = await response.json();
      setTasks(data);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * POST /tasks
   * Submits a new task to the Express server.
   * @param {Event} e - The HTML form submission event.
   */
  const handleAddTask = async (e) => {
    e.preventDefault(); // Stop the form from reloading the browser page

    const title = taskInput.trim();
    if (!title) return; // Don't add a task if the field is empty

    try {
      setError(null);

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        throw new Error('Failed to create the new task.');
      }

      const newTask = await response.json();
      setTasks((currentTasks) => [...currentTasks, newTask]);
      setTaskInput('');
    } catch (err) {
      console.error('Error adding task:', err);
      setError(err.message);
    }
  };

  /**
   * PATCH /tasks/:id
   * Toggles a task between completed and active, updating the UI optimistically
   * (the change appears instantly, and is rolled back only if the request fails).
   * @param {Object} task - The task object being toggled.
   */
  const handleToggleTask = async (task) => {
    const nextCompleted = !task.completed;
    const optimisticTask = { ...task, completed: nextCompleted };

    // Optimistic update: change the UI immediately
    setTasks((currentTasks) =>
      currentTasks.map((t) => (t.id === task.id ? optimisticTask : t))
    );

    try {
      const response = await fetch(`${API_URL}/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: nextCompleted }),
      });

      if (!response.ok) {
        throw new Error('Failed to update the task.');
      }

      const savedTask = await response.json();
      setTasks((currentTasks) =>
        currentTasks.map((t) => (t.id === task.id ? savedTask : t))
      );
    } catch (err) {
      console.error('Error toggling task:', err);
      // Roll back the optimistic change
      setTasks((currentTasks) =>
        currentTasks.map((t) => (t.id === task.id ? task : t))
      );
      setError(err.message);
    }
  };

  /**
   * DELETE /tasks/:id
   * Removes a task from the backend and offers an "Undo" toast in case it was a mistake.
   * @param {Object} task - The task object to delete.
   */
  const handleDeleteTask = async (task) => {
    try {
      setError(null);

      const response = await fetch(`${API_URL}/${task.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete the task.');
      }

      setTasks((currentTasks) => currentTasks.filter((t) => t.id !== task.id));
      showToast(`Deleted "${task.title}"`, { title: task.title });
    } catch (err) {
      console.error('Error deleting task:', err);
      setError(err.message);
    }
  };

  /**
   * POST /tasks (restore)
   * Re-creates a task that was just deleted, powered by the Undo button in the toast.
   * Note: the restored task gets a brand-new ID from the server.
   */
  const undoDelete = async () => {
    if (!toast?.restore) return;
    const title = toast.restore.title;

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        throw new Error('Failed to restore the task.');
      }

      const restoredTask = await response.json();
      setTasks((currentTasks) => [...currentTasks, restoredTask]);
    } catch (err) {
      console.error('Error restoring task:', err);
      setError(err.message);
    }

    setToast(null);
  };

  /**
   * DELETE /tasks/:id (multiple)
   * Removes every completed task in one action ("Clear completed").
   */
  const handleClearCompleted = async () => {
    const done = tasks.filter((task) => task.completed);
    if (done.length === 0) return;

    try {
      setError(null);
      await Promise.all(
        done.map(async (task) => {
          const response = await fetch(`${API_URL}/${task.id}`, {
            method: 'DELETE',
          });
          if (!response.ok) throw new Error('Failed to clear a task.');
        })
      );

      setTasks((currentTasks) => currentTasks.filter((task) => !task.completed));
      showToast(`${done.length} completed task${done.length > 1 ? 's' : ''} cleared`);
    } catch (err) {
      console.error('Error clearing tasks:', err);
      setError(err.message);
    }
  };

  // Shows a toast notification. Optional { title } payload enables the Undo button.
  const showToast = (message, restore = null) => {
    setToast({ message, restore });
  };

  // --- UI RENDER LAYOUT ---
  return (
    <div className="app-container">
      {/* Background decorations: faint grid + colored glow blobs */}
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-glow bg-glow-1" aria-hidden="true" />
      <div className="bg-glow bg-glow-2" aria-hidden="true" />

      {/* Top bar: logo + theme switcher */}
      <header className="app-header">
        <div className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M2.5 7.5 5.5 10.5 11.5 3.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="eyebrow">student-task-tracker</span>
          </div>

          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label="Toggle theme"
          >
            <svg
              className="icon-moon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
            <svg
              className="icon-sun"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
            </svg>
          </button>
        </div>

        <h1>
          Student <span className="accent-text">Task Tracker</span>
        </h1>
        <p className="subtitle">
          A minimalist full-stack app — reverse engineer it to learn React, Express &amp; JSON
        </p>
      </header>

      {/* Main card panel containing inputs and task lists */}
      <main className="card">
        {/* Form for adding new tasks */}
        <form onSubmit={handleAddTask} className="add-task-form">
          <div className="input-wrap">
            <span className="input-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <input
              ref={inputRef}
              type="text"
              className="task-input"
              placeholder="What do you need to study or build?"
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              maxLength={80}
              aria-label="New task title"
            />
            <kbd className="input-hint">/</kbd>
            {taskInput.length > 0 && (
              <span className="char-count">{taskInput.length}/80</span>
            )}
          </div>
          <button type="submit" className="add-button" disabled={!taskInput.trim()}>
            <span>Add task</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>

        {/* Stats bar: animated progress + counters */}
        <div className="stats">
          <div className="stats-row">
            <span className="stat">
              <span className="stat-value">{animatedActive}</span>
              <span className="stat-label">active</span>
            </span>
            <span className="stat">
              <span className="stat-value">{animatedDone}</span>
              <span className="stat-label">completed</span>
            </span>
            <span className="stat stat-total">
              <span className="stat-value">{tasks.length}</span>
              <span className="stat-label">total</span>
            </span>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin="0" aria-valuemax="100">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Error notification block */}
        {error && (
          <div className="error-alert" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4m0 4h.01" />
            </svg>
            <span className="alert-text">{error}</span>
            <button className="alert-retry" onClick={fetchTasks}>
              Retry
            </button>
          </div>
        )}

        {/* Filter tabs */}
        {!loading && tasks.length > 0 && (
          <div className="filters">
            <div className="filter-tabs" role="tablist" aria-label="Filter tasks">
              {[
                { key: 'all', label: 'All' },
                { key: 'active', label: 'Active' },
                { key: 'done', label: 'Done' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  className={`filter-btn ${filter === tab.key ? 'active' : ''}`}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                  <span className="filter-count">
                    {tab.key === 'all'
                      ? tasks.length
                      : tab.key === 'active'
                        ? activeCount
                        : doneCount}
                  </span>
                </button>
              ))}
            </div>
            {doneCount > 0 && (
              <button type="button" className="clear-btn" onClick={handleClearCompleted}>
                Clear completed
              </button>
            )}
          </div>
        )}

        {/* Loading, empty, and list rendering logic */}
        {loading ? (
          <div className="skeleton-list" aria-label="Loading tasks">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton-row">
                <span className="skeleton skeleton-check" />
                <span className="skeleton skeleton-line" />
                <span className="skeleton skeleton-action" />
              </div>
            ))}
          </div>
        ) : (
          <div className="list-wrapper">
            {visibleTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {filter === 'done' ? (
                      <path d="M12 3v18m9-9H3" />
                    ) : (
                      <path d="M12 3v12m5.66-5.66L12 14.66l-5.66-5.66M20.5 20.5h-17" />
                    )}
                  </svg>
                </div>
                <p className="empty-title">
                  {filter === 'done'
                    ? 'Nothing completed yet'
                    : filter === 'active'
                      ? 'All clear — no active tasks'
                      : 'No tasks yet'}
                </p>
                <p className="empty-sub">
                  {filter === 'all'
                    ? 'Add your first task above and start tracking your study.'
                    : 'Changes will show up here automatically.'}
                </p>
              </div>
            ) : (
              <ul className="task-list">
                {visibleTasks.map((task) => (
                  <li
                    key={task.id}
                    className={`task-item ${task.completed ? 'done' : ''}`}
                  >
                    {/* Checkbox: toggles the task's completed state */}
                    <button
                      type="button"
                      className={`check-btn ${task.completed ? 'checked' : ''}`}
                      onClick={() => handleToggleTask(task)}
                      title={task.completed ? 'Mark as active' : 'Mark as completed'}
                      aria-label={task.completed ? 'Mark as active' : 'Mark as completed'}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path
                          d="M2.5 6.5 4.8 8.8 9.5 3.5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    <span className="task-text">{task.title}</span>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task)}
                      className="delete-button"
                      title="Delete Task"
                      aria-label={`Delete ${task.title}`}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      <footer className="footer">
        <span className="footer-dot" aria-hidden="true" />
        <p>
          React + Vite <span className="footer-sep">→</span> HTTP Requests{' '}
          <span className="footer-sep">→</span> Express.js + JSON
        </p>
      </footer>

      {/* Toast notification with optional Undo action */}
      {toast && (
        <div className="toast" role="status">
          <span className="toast-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <span className="toast-message">{toast.message}</span>
          {toast.restore && (
            <button type="button" className="toast-undo" onClick={undoDelete}>
              Undo
            </button>
          )}
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
