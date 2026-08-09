/**
 * BACKEND SERVER (server.js)
 * 
 * This file is the entry point for our backend server. It uses Node.js and Express
 * to create a REST API. This server handles incoming HTTP requests from our React
 * frontend, performs actions like reading or writing to a JSON file (our database),
 * and returns responses back to the browser.
 */

// Import express: A popular, minimal framework for building web servers in Node.js.
const express = require('express');

// Import cors (Cross-Origin Resource Sharing): Middleware that allows our frontend
// (running on one port, like 5173) to securely communicate with this backend (on port 5000).
const cors = require('cors');

// Import fs (File System): Node's built-in module for reading and writing files.
const fs = require('fs');

// Import path: Node's built-in module for working with file and directory paths.
const path = require('path');

// Create an instance of an Express application.
const app = express();

// Define the port our backend server will run on (default 5000, or environment variable for deployment).
const PORT = process.env.PORT || 5000;

// Path to our tasks.json file, which acts as our persistent database.
const TASKS_FILE = path.join(__dirname, 'tasks.json');

// --- MIDDLEWARE ---
// Middleware functions run on every request before it reaches our specific endpoints.

// 1. Enable CORS: Allows our React app to fetch data from this server.
app.use(cors());

// 2. Parse JSON bodies: Translates incoming JSON request bodies into JavaScript objects (req.body).
app.use(express.json());

// 3. Serve static files from the compiled React frontend build directory
app.use(express.static(path.join(__dirname, 'public')));


// --- HELPER FUNCTIONS ---

/**
 * Reads tasks from the tasks.json file.
 * If the file doesn't exist, it creates it with an empty array.
 * @returns {Array} An array of task objects.
 */
function readTasksFromFile() {
  try {
    // If the file doesn't exist yet, initialize it with an empty array []
    if (!fs.existsSync(TASKS_FILE)) {
      fs.writeFileSync(TASKS_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    // Read the file content as a string
    const data = fs.readFileSync(TASKS_FILE, 'utf8');
    // Parse the JSON string back into a JavaScript array
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading tasks file:", error);
    return []; // Return empty array if reading fails to prevent server crash
  }
}

/**
 * Writes the tasks array back to the tasks.json file.
 * @param {Array} tasks - The updated array of task objects to save.
 */
function writeTasksToFile(tasks) {
  try {
    // Convert the JavaScript array into a readable JSON string and save it
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf8');
  } catch (error) {
    console.error("Error writing to tasks file:", error);
  }
}


// --- API ENDPOINTS (ROUTES) ---

/**
 * GET /tasks
 * Retrieves all tasks stored in the JSON file.
 * The React frontend calls this when the page loads to display the initial list.
 */
app.get('/tasks', (req, res) => {
  const tasks = readTasksFromFile();
  res.json(tasks); // Send the list of tasks back to the client as JSON
});

/**
 * POST /tasks
 * Adds a new task to our JSON file.
 * The React frontend calls this when the user submits the "Add Task" form.
 */
app.post('/tasks', (req, res) => {
  // Extract the title of the task from the request body
  const { title } = req.body;

  // Simple validation: make sure the title is not empty or just spaces
  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Task title is required' });
  }

  // Get the current list of tasks
  const tasks = readTasksFromFile();

  // Create a new task object.
  // We use Date.now().toString() to generate a simple unique ID for this task.
  // "completed" tracks whether the task has been checked off (defaults to false).
  const newTask = {
    id: Date.now().toString(),
    title: title.trim(),
    completed: false
  };

  // Add the new task to our list
  tasks.push(newTask);

  // Save the updated list back to tasks.json
  writeTasksToFile(tasks);

  // Return the newly created task (and HTTP status 201 Created) to the client
  res.status(201).json(newTask);
});

/**
 * PATCH /tasks/:id
 * Updates an existing task. Used by the frontend to toggle a task's "completed" state
 * when the user clicks the checkbox.
 */
app.patch('/tasks/:id', (req, res) => {
  // Get the ID of the task to update from the URL parameters
  const taskId = req.params.id;

  // Extract the fields we want to update from the request body
  const { completed } = req.body;

  // Get the current list of tasks
  const tasks = readTasksFromFile();

  // Find the task by its ID
  const task = tasks.find((t) => t.id === taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Only update the completed flag if it was actually sent (and is a boolean)
  if (typeof completed === 'boolean') {
    task.completed = completed;
  }

  // Save the modified list back to tasks.json
  writeTasksToFile(tasks);

  // Return the updated task to the client
  res.json(task);
});

/**
 * DELETE /tasks/:id
 * Removes a task by its unique ID.
 * The React frontend calls this when the user clicks the "Delete" button next to a task.
 */
app.delete('/tasks/:id', (req, res) => {
  // Get the ID of the task to delete from the URL parameters
  const taskId = req.params.id;

  // Get the current list of tasks
  let tasks = readTasksFromFile();

  // Check if the task actually exists
  const taskExists = tasks.some(task => task.id === taskId);
  if (!taskExists) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Filter out the task with the matching ID, keeping all others
  tasks = tasks.filter(task => task.id !== taskId);

  // Save the modified list back to tasks.json
  writeTasksToFile(tasks);

  // Return a success message and status 200 OK
  res.json({ message: 'Task deleted successfully', id: taskId });
});

// Wildcard route to serve the React frontend app's index.html for all other requests
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// --- START THE SERVER ---
// Tells Express to start listening for HTTP requests on port 5000.
app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
  console.log(`Press Ctrl+C to stop the server.`);
});
