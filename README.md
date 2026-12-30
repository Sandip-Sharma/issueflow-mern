# IssueFlow — Engineering Issue & Sprint Triage Tracker (MERN)

**IssueFlow** is a lightweight full-stack bug and sprint task tracker built with the **MERN stack** (`MongoDB`, `Express.js`, `React.js`, `Node.js`). It helps small engineering teams capture bugs, filter issues by status/priority/keyword, track summary metrics, and log progress comments in one clean workspace.

---

## Features

- **User Authentication & Roles:** Secure registration and login using `bcryptjs` password hashing and JWT bearer tokens (`developer` and `lead` roles).
- **Issue Management (CRUD):** Create, inspect, update status/priority, filter by status or priority, search across title/description/module/assignee, and delete issues (creator or team lead only).
- **Live Summary Metrics:** MongoDB aggregation pipeline (`GET /api/issues/stats`) showing total, open, in-progress, resolved, and critical-priority counts.
- **Activity Comments:** Timestamped team comments embedded per issue (`POST /api/issues/:id/comments`).
- **Validation & Error Handling:** Mongoose schema validation, centralized Express error middleware (`400`, `401`, `403`, `404`, `409`), and clear UI error banners.

---

## Technologies Used

- **Database:** MongoDB + Mongoose ODM (`8.x`)
- **Backend:** Node.js + Express.js (`4.x`), `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- **Frontend:** React.js (`18.x`) + Vite (`6.x`), Context API, Fetch API
- **Testing:** Node.js built-in test runner (`node --test`) + `node:assert/strict`

---

## Application Architecture

```text
issueflow-mern/
├── server/
│   ├── scripts/seed.js             # Demo users & sample issues seeder
│   ├── tests/api.test.js           # Automated API + MongoDB integration tests
│   └── src/
│       ├── config/db.js            # Mongoose connection setup
│       ├── models/                 # User & Issue Mongoose schemas
│       ├── middleware/             # JWT auth guard & centralized error handler
│       ├── controllers/            # Auth & Issue request handlers
│       ├── routes/                 # Express REST endpoints (/api/auth, /api/issues)
│       ├── app.js                  # Express app factory (testable without listening)
│       └── index.js                # Server entry point
└── client/
    └── src/
        ├── api/client.js           # Fetch wrapper attaching JWT Bearer token
        ├── context/AuthContext.jsx # Auth state persistence (/api/auth/me)
        ├── components/             # Navbar, AuthForm, StatsBar, Filters, Modal, Drawer
        └── App.jsx                 # Main issue dashboard
```

---

## Setup & Installation

### Prerequisites
- Node.js `18+` (tested on `v26.8.1`)
- MongoDB Community Server running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Clone the repository
```bash
git clone <your-public-repo-url>
cd issueflow-mern
```

### 2. Configure and start the Backend
```bash
cd server
cp .env.example .env
npm install
npm run seed      # Optional: inserts demo@issueflow.dev / password123 + 4 sample issues
npm run dev       # Starts API on http://localhost:5001
```

### 3. Start the Frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev       # Starts Vite React app on http://localhost:5173
```

### 4. Run Backend Tests
```bash
cd server
npm test
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register developer or lead account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Bearer | Verify current user session |
| `GET` | `/api/issues` | Bearer | List/filter/search issues (`status`, `priority`, `search`) |
| `GET` | `/api/issues/stats` | Bearer | Aggregated counts by status & priority |
| `GET` | `/api/issues/:id` | Bearer | Fetch single issue details |
| `POST` | `/api/issues` | Bearer | Create a new issue |
| `PATCH` | `/api/issues/:id` | Bearer | Update status, priority, or fields |
| `POST` | `/api/issues/:id/comments` | Bearer | Append activity comment |
| `DELETE` | `/api/issues/:id` | Bearer | Delete issue (creator or lead only) |

---

## Known Limitations

- Search uses case-insensitive regex rather than MongoDB Atlas full-text indexing (best suited for small-to-medium team backlogs).
- Real-time multi-user live updates require manual refresh/action rather than WebSockets.
- Single-workspace backlog (no separate multi-project/organization switcher yet).

---

## Screenshots & Demonstration

![IssueFlow Dashboard](docs/screenshots/dashboard.png)

*Live IssueFlow dashboard running locally with MongoDB + Express (`:5001`) and React + Vite (`:5173`), showing summary stats, status/priority filters, and comments.*

---

## AI Development Experience (CodeZero / `frigga.code0`)

During development, I used the **CodeZero AI IDE (`frigga.code0` v2.3.9)** VS Code extension (powered by `OpenRouter · Auto (free)`) across four concrete review and debugging tasks, and verified every suggestion against the codebase:

1. **Mongoose Schema & Issue Controller Review (`server/src/models/Issue.js`, `server/src/controllers/issueController.js`)**
   - **How Code0 helped:** Flagged missing MongoDB indexes on `createdBy` and `module`, and noted that `listIssues` returned unbounded results without a `limit`.
   - **Independent verification:** Checked `server/src/middleware/errorHandler.js` and `deleteIssue` myself. I confirmed the missing indexes and query limit were valid improvements, while catching a false alarm where Code0 claimed `CastError` returned `404` (`errorHandler.js` already returns `400` for `CastError`).
   - **Final outcome:** Added `createdBy` and `module` indexes to `Issue.js` and capped `listIssues` with a `limit` query parameter (default `50`, max `100`).

2. **Authentication & JWT Security Audit (`server/src/middleware/auth.js`, `server/src/controllers/authController.js`)**
   - **How Code0 helped:** Caught two real security issues: `jwt.verify()` did not restrict `algorithms: ['HS256']`, and public `/api/auth/register` allowed self-assigning `role: 'lead'` (privilege escalation). It also noted `split(' ')` header parsing edge cases and missing `next` error forwarding in `getMe`.
   - **Independent verification:** Checked `server/src/models/User.js` line 25 (`select: false` was already set on `password`, so Code0's warning about exposing password hashes was a false alarm).
   - **Final outcome:** Pinned `algorithms: ['HS256']` and regex bearer parsing in `auth.js`, locked public registration to `developer` role (removing the `role` picker from `AuthForm.jsx`), and added `try/catch` + `next(err)` to `getMe`.

3. **React Frontend Performance & UX Review (`client/src/App.jsx`, `client/src/api/client.js`, `client/src/components/IssueFilters.jsx`)**
   - **How Code0 helped:** Identified that typing in the search bar triggered two API requests per keystroke with no debounce or `AbortController` cancellation, `apiRequest()` had no request timeout, and table rows lacked keyboard navigation.
   - **Independent verification:** Inspected `IssueDetailDrawer.jsx` and `IssueFormModal.jsx` directly; unlike Code0's claim about missing mutation error handling, those components already wrap mutations in `try/catch` and render `.alert-error`.
   - **Final outcome:** Added a `300 ms` search debounce and `AbortController` cleanup in `App.jsx`, added a `10 s` request timeout in `client.js`, and added `tabIndex={0}` + Enter/Space keyboard handlers on issue table rows.

4. **Backend API Test Coverage Review (`server/tests/api.test.js`)**
   - **How Code0 helped:** Highlighted missing negative and edge-case tests: malformed MongoDB ObjectIds (`400`), missing valid ObjectIds (`404`), invalid status enums (`400`), and regex special characters in search queries.
   - **Independent verification:** Checked `errorHandler.js` and `issueController.js` regex escaping (`replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) before writing assertions.
   - **Final outcome:** Expanded `server/tests/api.test.js` with edge-case tests plus a regression check confirming `/api/auth/register` ignores `role: 'lead'` (`8/8` tests passing via `npm test`).
