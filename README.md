# Student Task Tracker (Full-Stack Educational App)

Welcome to the **Student Task Tracker**! This project is specifically designed to help beginners learn how a modern web application works by **reverse engineering** its codebase. 

Instead of hiding logic behind complex frameworks, databases, or libraries, this project uses a minimalist approach:
* **Frontend:** React + Vite + standard CSS (Vanilla)
* **Backend:** Node.js + Express
* **Database:** A simple JSON file (`tasks.json`)
* **Total Code:** ~250 lines (excluding this guide)

---

## 📖 Educational Guide: How It Works

### 1. What does Node.js do?
**Node.js** is a runtime environment that allows developers to run JavaScript code outside of a web browser (specifically on a computer or server). 
* **In this project:** Node.js runs our backend server (`server.js`). It reads the `tasks.json` file from your disk, processes HTTP requests, and saves files. Normally, browsers cannot touch a computer's file system for security reasons, so Node.js acts as our bridge to the local hard drive.

### 2. What does Vite do?
**Vite** (pronounced "veet", which means "fast" in French) is a modern build tool and development server for frontend code.
* **In this project:** Vite runs a local web server (on port `5173`) that serves our React pages. It provides **Hot Module Replacement (HMR)**, meaning that when you edit `App.jsx` or `App.css`, Vite pushes updates to the browser instantly without requiring a full page refresh. When building for production, Vite compiles and optimizes our JavaScript, HTML, and CSS files into a small bundle.

### 3. What does React do?
**React** is a JavaScript library for building user interfaces. Instead of writing code that manually updates the browser's DOM (Document Object Model) when things change, you describe *what* the interface should look like using components and state.
* **In this project:** React manages the task input box, the task counter, and the list of tasks. When tasks are added or deleted, React's **state** updates, and React automatically updates the browser UI to reflect the new state.

### 4. What does Express.js do?
**Express.js** is a minimal and flexible web application framework for Node.js. It simplifies writing code to listen for and respond to network requests.
* **In this project:** Express handles the HTTP network endpoints:
  * `GET /tasks` (read all tasks)
  * `POST /tasks` (add a task)
  * `DELETE /tasks/:id` (delete a task)
  Express parses incoming request payloads and sends back structured JSON responses.

### 5. How does the Frontend communicate with the Backend?
Communication happens over the local network using **HTTP Requests** via the browser's built-in `fetch()` API.
1. The frontend (port `5173`) sends an HTTP Request (such as a `POST` request) to the backend server (port `5000`).
2. The backend processes the request and sends back an HTTP Response containing JSON data.
3. The frontend receives this response and updates its React state, which updates the UI.

To prevent the browser from blocking requests because they come from different ports, the backend uses the **CORS (Cross-Origin Resource Sharing)** middleware to authorize requests from the frontend port.

---

## 🔄 The Complete Request Flow

Here is exactly what happens step-by-step when a user types a task and clicks the **"Add Task"** button:

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant React as React State (Port 5173)
    participant Express as Express Router (Port 5000)
    participant JSON as JSON Database (tasks.json)

    User->>React: 1. Types text & clicks "Add Task"
    Note over React: Event handler e.preventDefault() is triggered.<br/>Fetch POST is sent with JSON payload.
    React->>Express: 2. Sends POST request to http://localhost:5000/tasks
    Note over Express: Express receives request, validates input,<br/>reads existing tasks, creates task object.
    Express->>JSON: 3. Writes updated task array to tasks.json
    JSON-->>Express: 4. Acknowledges write success
    Express-->>React: 5. Sends back HTTP Status 201 + new task object
    Note over React: React receives task, updates the tasks array state:<br/>setTasks(prev => [...prev, newTask])
    React-->>User: 6. React re-renders UI: new task appears,<br/>counter automatically increments!
```

1. **User interaction:** The user types `"Study React"` and clicks **Add Task**.
2. **React intercept:** The form's `onSubmit` event triggers `handleAddTask(e)`. The default page reload is blocked using `e.preventDefault()`.
3. **HTTP Fetch Request:** React executes a `fetch()` command to `POST http://localhost:5000/tasks` with `{ "title": "Study React" }` in the request body.
4. **Express Routing:** The Express server matches the request to `app.post('/tasks')`. It extracts the body, validates the text, and reads the existing array from `tasks.json`.
5. **Persistence:** Express generates a new task object with a unique timestamp ID: `{ "id": "1720000000000", "title": "Study React" }`. It appends it to the array and writes the whole list back to `tasks.json` using Node's `fs` module.
6. **HTTP Response:** Express sends the new task object back to React as JSON with a successful status of `201 (Created)`.
7. **React UI Render:** React receives the JSON data inside `fetch`. It adds this new object to its `tasks` array state: `setTasks([...tasks, newTask])`.
8. **Automated Counter Update:** Because the size of the `tasks` state array changed, React automatically re-calculates `{tasks.length}` and updates both the task list UI and task counter instantly in the browser.

---

## 🚀 How to Run the Project (Step-by-Step)

Follow these steps to run both the frontend and backend servers on your machine.

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### Step 1: Clone or Open the Workspace
Ensure you are in the project's root directory:
```bash
cd student-task-tracker
```

### Step 2: Start the Backend Server
1. Navigate into the `backend` folder:
   ```bash
   cd backend
   ```
2. Install dependencies (Express, CORS):
   ```bash
   npm install
   ```
3. Run the development server (runs with Node's `--watch` flag for hot reloading):
   ```bash
   npm run dev
   ```
   *You should see:* `Backend server is running on http://localhost:5000`

### Step 3: Start the Frontend Application
1. Open a **new, separate terminal window** and navigate to the project's root directory.
2. Navigate into the `frontend` folder:
   ```bash
   cd frontend
   ```
3. Install dependencies (React, Vite):
   ```bash
   npm install
   ```
4. Run the frontend development server:
   ```bash
   npm run dev
   ```
   *You should see a message with a link like:* `  ➜  Local:   http://localhost:5173/`

### Step 4: Open in Your Browser
Copy and open `http://localhost:5173/` in your web browser to interact with the application!
