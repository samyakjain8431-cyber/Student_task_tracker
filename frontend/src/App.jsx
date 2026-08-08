/**
 * FRONTEND MAIN COMPONENT (App.jsx)
 * 
 * This file is the primary React component for our Student Task Tracker.
 * It manages the visual interface, user input, loading/error states, and communicates
 * with the Express API (running at http://localhost:5000) using the standard fetch API.
 * 
 * Comments are tailored for beginners to reverse-engineer how this React app functions.
 */

import { useState, useEffect } from 'react';
import './App.css';

// The root URL where our Express backend server is listening for requests.
// Using a relative URL '/tasks' allows the app to work seamlessly in both local development
// (proxied via Vite) and production/deployment (served on the same origin).
const API_URL = '/tasks';

function App() {
  // --- STATE VARIABLES ---
  // In React, useState creates variables that, when updated via their setter functions,
  // tell React to immediately re-render (refresh) the UI to display the new data.

  // 1. tasks: Holds our array of task objects, e.g., [{ id: "123", title: "Task 1" }]
  const [tasks, setTasks] = useState([]);

  // 2. taskInput: Keeps track of the current text value inside our form's input text field.
  const [taskInput, setTaskInput] = useState('');

  // 3. loading: Boolean to track if we are waiting for a response from the backend.
  const [loading, setLoading] = useState(true);

  // 4. error: Stores a text error message if an HTTP request fails.
  const [error, setError] = useState(null);


  // --- HTTP API ACTIONS ---

  /**
   * GET /tasks
   * Fetches the current task list from our Express backend.
   */
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);

      // Perform the GET request using the standard browser fetch API
      const response = await fetch(API_URL);

      // Check if the response was successful (HTTP status code in the 200s)
      if (!response.ok) {
        throw new Error('Could not retrieve tasks from backend server.');
      }

      // Convert the server's JSON response back into a JavaScript array
      const data = await response.json();

      // Store the tasks array in state. This triggers a re-render to display the tasks.
      setTasks(data);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError(err.message);
    } finally {
      // Turn off the loading state since the request is finished
      setLoading(false);
    }
  };

  /**
   * React Hook: useEffect
   * This hook runs its function after the component renders.
   * The empty array [] at the end means "only run this once when the page loads".
   */
  useEffect(() => {
    fetchTasks();
  }, []);

  /**
   * POST /tasks
   * Submits a new task to the Express server.
   * @param {Event} e - The HTML form submission event.
   */
  const handleAddTask = async (e) => {
    e.preventDefault(); // Stop the form from reloading the browser page

    // Input validation: Don't add a task if the field is empty or contains only spaces
    if (!taskInput.trim()) return;

    try {
      setError(null);

      // Perform a POST request sending the task's title in JSON format in the body
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: taskInput }),
      });

      if (!response.ok) {
        throw new Error('Failed to create the new task.');
      }

      // Receive the task object newly created by the server (includes its new ID)
      const newTask = await response.json();

      // Update state: append the new task to the end of our current tasks array.
      // Using a callback function ensures we are updating the absolute latest state.
      setTasks((currentTasks) => [...currentTasks, newTask]);

      // Reset the text input box so the user can type the next task
      setTaskInput('');
    } catch (err) {
      console.error('Error adding task:', err);
      setError(err.message);
    }
  };

  /**
   * DELETE /tasks/:id
   * Removes a task from the backend using its unique ID.
   * @param {string} id - The ID of the task to delete.
   */
  const handleDeleteTask = async (id) => {
    try {
      setError(null);

      // Perform a DELETE request targeting the specific task URL
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete the task.');
      }

      // Update state: remove the deleted task from our array.
      // We filter out the task whose ID matches the deleted ID, leaving the rest.
      setTasks((currentTasks) => currentTasks.filter((task) => task.id !== id));
    } catch (err) {
      console.error('Error deleting task:', err);
      setError(err.message);
    }
  };


  // --- UI RENDER LAYOUT ---
  return (
    <div className="app-container">
      {/* Header section with titles and our dynamic counter */}
      <header className="app-header">
        <h1>Student Task Tracker</h1>
        <p className="subtitle">
          Learn full-stack logic by reverse engineering this application
        </p>

        {/* Dynamic Counter: Updates instantly when tasks list length changes */}
        <div className="counter-box">
          <span className="counter-label">Tasks Pending</span>
          <span className="counter-value">{tasks.length}</span>
        </div>
      </header>

      {/* Main card panel containing inputs and task lists */}
      <main className="card">
        {/* Form for adding new tasks */}
        <form onSubmit={handleAddTask} className="add-task-form">
          <input
            type="text"
            className="task-input"
            placeholder="What do you need to study or build?"
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            maxLength={80}
            required
          />
          <button type="submit" className="add-button">
            Add Task
          </button>
        </form>

        {/* Error notification block */}
        {error && (
          <div className="error-alert">
            <span className="alert-icon">⚠️</span>
            <span className="alert-text">{error}</span>
          </div>
        )}

        {/* Loading and list rendering logic */}
        {loading ? (
          <div className="loading-spinner">Connecting to Express API...</div>
        ) : (
          <div className="list-wrapper">
            {tasks.length === 0 ? (
              <div className="empty-message">
                <span className="empty-icon">🎉</span>
                <p>No tasks left! Great job studying.</p>
              </div>
            ) : (
              <ul className="task-list">
                {tasks.map((task) => (
                  <li key={task.id} className="task-item">
                    <span className="task-text">{task.title}</span>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="delete-button"
                      title="Delete Task"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      <footer className="footer">
        <p>Frontend (React + Vite) ↔ HTTP Requests ↔ Backend (Express.js + JSON)</p>
      </footer>
    </div>
  );
}

export default App;
