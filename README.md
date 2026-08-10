# AuraChat — Real-Time Chat Application

AuraChat is a real-time, single-room messaging application featuring a dark-themed glassmorphism user interface. The project utilizes **React + Vite** for the frontend, and **Node.js + Express + Socket.io** for the backend, with message persistence powered by a local **SQLite** database.

---

## Key Features

1. **Real-time Messaging**: Instant message delivery and broadcasting using Socket.io (no polling, no page refreshes).
2. **Persistent Chat History**: Messages are saved in a local SQLite database (`chat.db`) and fetched via a REST API on reload.
3. **Dummy Authentication**: Simple username-based entrance card that persists user sessions across browser refreshes via `localStorage`.
4. **Presence Tracking**: Real-time list of members showing who is currently online (green badge) or offline (gray badge).
5. **Typing Indicators**: Active "X is typing..." notification with a dot-bounce animation when other users are typing.
6. **Read & Sent Receipts**: Standard single tick (`✓`) for sent messages, and blue double tick (`✓✓`) when other users read/receive them.
7. **Premium Aesthetics**: Customized typography (Outfit), CSS-variable-based theme control, glass blur filters, custom scrollbars, and keyframe slide-up/fade-in animations.

---

## Directory Structure

```
realtime-chat-app/
├── backend/
│   ├── database.js          # SQLite migrations and query helper wrapper
│   ├── server.js            # Express server routes & Socket.io handlers
│   ├── chat.db              # SQLite database (generated at startup)
│   ├── package.json         # Node.js backend configuration
│   └── .env                 # Port & runtime environment configs
├── frontend/
│   ├── index.html           # SPA entry point
│   ├── vite.config.js       # Vite configuration
│   ├── package.json         # React client configuration
│   └── src/
│       ├── main.jsx         # React application mounting
│       ├── App.jsx          # Root component managing socket & REST state
│       ├── index.css        # Premium custom CSS stylesheets and animation keyframes
│       └── components/
│           ├── Login.jsx    # Glassmorphic user joining card
│           ├── Sidebar.jsx  # Active members panel & logout
│           ├── ChatArea.jsx # Message bubbles, date separators, typing displays
│           └── InputBar.jsx # Message text fields & typing event triggers
└── README.md                # This manual
```

---

## Setup & Running Instructions

### Prerequisites
- **Node.js** (v16.x or later recommended)
- **npm** (comes packaged with Node.js)

### 1. Running the Backend
Open a terminal and navigate to the backend folder:
```bash
cd backend
```

Install all dependencies:
```bash
# If using CMD / standard shell
npm install

# If PowerShell script execution policy blocks NPM
cmd /c npm install
```

Create/Verify environment variables in `.env` (a default is already created):
```env
PORT=3001
NODE_ENV=development
```

Start the backend server:
```bash
# Run in development mode (with auto-restart on code change)
npm run dev

# Or run in standard production start mode
npm start
```
The server will output: `Backend server is running on port 3001` and `Connected to the SQLite database`.

### 2. Running the Frontend
Open a separate terminal window and navigate to the frontend folder:
```bash
cd frontend
```

Install all dependencies:
```bash
npm install
```

Start the development server:
```bash
npm run dev
```
The server will output a local URL (usually `http://localhost:5173`). Open this URL in multiple browser windows or tabs to simulate multiple users chatting in real time!

---

## Design Decisions & Technical Choices

### 1. Frontend Framework: React (with Vite)
We selected React combined with Vite. Vite offers near-instantaneous hot module replacement (HMR), reducing development cycle time. Vite also bundles and minifies assets efficiently.

### 2. Database: SQLite
To make the application robust and fully self-contained, we used SQLite (`sqlite3`) as the storage layer instead of MongoDB or Postgres. It requires **zero** configuration, credentials, or installation by the end-user. The database is initialized and migrated automatically inside `backend/chat.db` on server launch.

### 3. Styling: Custom CSS
In compliance with the workspace guidelines, we avoided boilerplate utility libraries like TailwindCSS and designed a completely custom styling system in `frontend/src/index.css`. This system utilizes CSS variables, CSS grid and flexbox, backdrop blurs (`backdrop-filter`), linear gradients, and keyframe animations to create a highly polished visual feel.

### 4. Real-time Communications: Socket.io
Socket.io is used for real-time bidirectionality.
- Disconnections are gracefully handled: when a socket disconnects, the server marks the user status as `'offline'` in SQLite and broadcasts a `user_status_change` event.
- Typing indicators are throttled: typing events fire when the user inserts text and expire 2 seconds after the user stops typing to avoid socket spam.

---

## Assumptions Made

- **Single Global Room**: The chat application implements a single global chatroom `#global-lounge` for simplicity and real-time member listing synchronization.
- **Port Allocation**: The backend is assumed to run on port `3001` and frontend on port `5173`. CORS rules on the Express backend have been opened to allow cross-origin requests from the client.
- **Dummy Session Authentication**: User authentication is done via a username/alias, which is cached in the browser's `localStorage` so that refreshes do not disrupt the user's session or force them to log back in.
