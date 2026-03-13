# Task Management System

A full-stack task management web application built with **Flask**, **SQLAlchemy**, and **Bootstrap 5**. Users can register, log in, and manage personal tasks through a glassmorphic, animated UI with real-time feedback.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Getting Started](#4-getting-started)
5. [Configuration](#5-configuration)
6. [Database Models](#6-database-models)
7. [API Reference](#7-api-reference)
8. [Frontend Architecture](#8-frontend-architecture)
9. [Authentication Flow](#9-authentication-flow)
10. [UI Components](#10-ui-components)

---

## 1. Project Overview

| Feature | Details |
|---|---|
| Authentication | JWT stored in HTTP-only cookie; 1-hour expiry |
| Task operations | Create, Read, Update, Delete (full CRUD) |
| Filtering | All / Pending / Done with animated toggle |
| Search | Live client-side keyword search across title and description |
| Notifications | Glassmorphic toast messages for every action |
| Validation | Real-time inline feedback in all forms |
| Design | Inter font, indigo palette, `backdrop-filter` glassmorphism |

---

## 2. Tech Stack

### Backend

| Package | Version | Role |
|---|---|---|
| Flask | 3.0.3 | Web framework, routing, templating |
| Flask-SQLAlchemy | 3.1.1 | ORM / database abstraction |
| PyJWT | 2.9.0 | JWT creation and verification |
| Werkzeug | 3.0.3 | Password hashing (`pbkdf2:sha256`) |

### Frontend

| Library | Version | Source |
|---|---|---|
| Bootstrap | 5.3.3 | CDN |
| Bootstrap Icons | 1.11.3 | CDN |
| Inter (Google Font) | — | Google Fonts CDN |

### Database

SQLite (`tasks.db`) — created automatically on first run in the project root.

---

## 3. Project Structure

```
task_management/
│
├── app.py                  # Application factory & entry point
├── config.py               # All configuration (DB, JWT, security)
├── requirements.txt        # Python dependencies
├── tasks.db                # SQLite database (auto-created)
│
├── models/
│   ├── __init__.py         # SQLAlchemy db instance
│   ├── user.py             # User model
│   └── task.py             # Task model + TaskStatus constants
│
├── routes/
│   ├── __init__.py         # Blueprint exports
│   ├── auth_utils.py       # JWT decode helper + @login_required decorator
│   ├── auth.py             # /login, /signup, /api/auth/* routes
│   └── tasks.py            # /dashboard, /api/tasks/* routes
│
├── static/
│   ├── css/
│   │   └── style.css       # All custom styles (glassmorphism design system)
│   └── js/
│       ├── dashboard.js    # Full CRUD logic, rendering, modals
│       └── toast.js        # Global toast notification helper
│
└── templates/
    ├── base.html           # Master layout (font, navbar, block slots)
    ├── dashboard.html      # Authenticated task manager page
    ├── login.html          # Login page with real-time validation
    └── signup.html         # Registration page with password strength meter
```

---

## 4. Getting Started

### Prerequisites

- Python 3.10 or newer
- A virtual environment (strongly recommended)

### Installation

```powershell
# 1. Navigate to the project folder
cd "c:\Users\ASUS\Desktop\claude\task_management"

# 2. Create and activate a virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# 3. Install dependencies
pip install -r requirements.txt

# 4. Start the development server
.\venv\Scripts\python app.py
```

> **Important:** Always run using `.\venv\Scripts\python`, not the system `python` command, to ensure the correct packages are used.

### Access the application

Open your browser and visit: **http://127.0.0.1:5000**

You will be automatically redirected to the login page. Create an account via `/signup` to get started.

---

## 5. Configuration

All settings live in `config.py` as a single `Config` class loaded by the application factory.

| Setting | Default | Description |
|---|---|---|
| `SECRET_KEY` | `"change-me-in-production-..."` | HMAC key for JWT signing. **Override via `SECRET_KEY` env variable in production.** |
| `SQLALCHEMY_DATABASE_URI` | `sqlite:///tasks.db` | Database URL. Override via `DATABASE_URL` env variable. |
| `JWT_ALGORITHM` | `"HS256"` | JWT signing algorithm. |
| `JWT_ACCESS_TOKEN_EXPIRES` | `timedelta(hours=1)` | Token lifetime. |
| `JWT_COOKIE_NAME` | `"access_token"` | Name of the HTTP-only cookie. |
| `JWT_COOKIE_SECURE` | `False` | Set `True` in production (requires HTTPS). |
| `JWT_COOKIE_HTTPONLY` | `True` | Prevents JavaScript access to the cookie. |
| `JWT_COOKIE_SAMESITE` | `"Lax"` | CSRF protection level. |

### Production checklist

- Set `SECRET_KEY` to a long random string via an environment variable.
- Set `JWT_COOKIE_SECURE = True` and serve over HTTPS.
- Replace SQLite with PostgreSQL by setting `DATABASE_URL`.

---

## 6. Database Models

### User (`users` table)

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | PK | Auto-increment primary key |
| `username` | String(80) | UNIQUE, NOT NULL | Display name and login identifier |
| `email` | String(120) | UNIQUE, NOT NULL | Email address |
| `password_hash` | String(255) | NOT NULL | `pbkdf2:sha256` hash via Werkzeug |
| `created_at` | DateTime | NOT NULL | UTC timestamp at registration |

**Relationships:** One `User` → many `Task` records (`cascade="all, delete-orphan"`).

**Methods:**

```python
user.set_password("plaintext")   # hashes and stores the password
user.check_password("plaintext") # returns True if password matches
user.to_dict()                   # returns JSON-serializable dict
```

---

### Task (`tasks` table)

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | PK | Auto-increment primary key |
| `title` | String(200) | NOT NULL | Task title (max 200 chars) |
| `description` | Text | nullable | Optional extended description |
| `status` | String(20) | NOT NULL | `"Pending"` or `"Done"` |
| `created_at` | DateTime | NOT NULL | UTC timestamp at creation |
| `updated_at` | DateTime | NOT NULL | Auto-updated on every change |
| `user_id` | Integer | FK → `users.id`, NOT NULL | Owning user |

**Status constants** (from `TaskStatus`):

```python
TaskStatus.PENDING  # "Pending"
TaskStatus.DONE     # "Done"
TaskStatus.ALL      # ["Pending", "Done"]
```

**Methods:**

```python
task.to_dict()  # returns JSON-serializable dict
```

---

## 7. API Reference

All API routes return JSON. Protected routes require a valid JWT in the `access_token` cookie.

### Authentication

#### `POST /api/auth/signup`

Register a new user account.

**Request body (JSON):**

```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "secretpass1"
}
```

**Validation rules:**
- `username`: minimum 3 characters, must be unique
- `email`: valid format, must be unique
- `password`: minimum 8 characters

**Responses:**

| Status | Meaning |
|---|---|
| `201 Created` | Account created; JWT cookie set; returns `{ "message": "...", "user": {...} }` |
| `409 Conflict` | Username or email already in use; returns `{ "errors": { "field": "message" } }` |
| `422 Unprocessable` | Validation failed; returns `{ "errors": { "field": "message" } }` |

---

#### `POST /api/auth/login`

Authenticate with an existing account.

**Request body (JSON):**

```json
{
  "identifier": "alice",
  "password": "secretpass1"
}
```

The `identifier` field accepts either a **username** or an **email address**.

**Responses:**

| Status | Meaning |
|---|---|
| `200 OK` | Login successful; JWT cookie set; returns `{ "message": "...", "user": {...} }` |
| `401 Unauthorized` | Wrong credentials |
| `422 Unprocessable` | Missing fields |

---

#### `POST /api/auth/logout`

Clear the JWT cookie and end the session.

**Responses:**

| Status | Meaning |
|---|---|
| `200 OK` | Cookie cleared; returns `{ "message": "Logged out." }` |

---

### Tasks

All task endpoints require authentication. Unauthenticated requests receive `401 Unauthorized`.

#### `GET /api/tasks`

Retrieve all tasks belonging to the current user, ordered by creation date (newest first).

**Query parameters:**

| Parameter | Values | Description |
|---|---|---|
| `status` | `Pending` \| `Done` | Optional filter by status |

**Response `200 OK`:**
```json
{
  "tasks": [
    {
      "id": 1,
      "title": "Buy groceries",
      "description": "Milk, eggs, bread",
      "status": "Pending",
      "created_at": "2026-02-19T10:23:00+00:00",
      "updated_at": "2026-02-19T10:23:00+00:00",
      "user_id": 3
    }
  ]
}
```

---

#### `POST /api/tasks`

Create a new task.

**Request body (JSON):**

```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "status": "Pending"
}
```

| Field | Required | Constraint |
|---|---|---|
| `title` | Yes | 1–200 characters |
| `description` | No | Any text |
| `status` | No | `"Pending"` (default) or `"Done"` |

**Responses:**

| Status | Meaning |
|---|---|
| `201 Created` | Returns `{ "message": "Task created.", "task": {...} }` |
| `422 Unprocessable` | Returns `{ "errors": { "field": "message" } }` |

---

#### `GET /api/tasks/<id>`

Retrieve a single task by ID. Only returns the task if it belongs to the current user.

**Responses:**

| Status | Meaning |
|---|---|
| `200 OK` | Returns `{ "task": {...} }` |
| `404 Not Found` | Task does not exist or belongs to another user |

---

#### `PUT /api/tasks/<id>`

Update an existing task. Only the provided fields are modified.

**Request body (JSON):** Any subset of `title`, `description`, `status`.

```json
{
  "status": "Done"
}
```

**Responses:**

| Status | Meaning |
|---|---|
| `200 OK` | Returns `{ "message": "Task updated.", "task": {...} }` |
| `404 Not Found` | Task not found |
| `422 Unprocessable` | Validation error |

---

#### `DELETE /api/tasks/<id>`

Permanently delete a task.

**Responses:**

| Status | Meaning |
|---|---|
| `200 OK` | Returns `{ "message": "Task deleted." }` |
| `404 Not Found` | Task not found |

---

## 8. Frontend Architecture

### `dashboard.js`

An IIFE (Immediately Invoked Function Expression) that owns all client-side task logic. It communicates exclusively with the REST API and never reloads the page.

**State variables:**

| Variable | Type | Purpose |
|---|---|---|
| `allTasks` | `Array` | Master copy of tasks fetched from the server |
| `activeFilter` | `string` | Current status filter (`""` \| `"Pending"` \| `"Done"`) |
| `editingId` | `number\|null` | `null` in create mode; task ID in edit mode |

**Key functions:**

| Function | Description |
|---|---|
| `fetchTasks()` | `GET /api/tasks` → populates `allTasks`, calls `renderTasks()` |
| `renderTasks()` | Filters and searches `allTasks`, builds DOM cards with staggered animation |
| `buildCard(task)` | Returns a Bootstrap column element containing the task card HTML |
| `openCreateModal()` | Resets form fields and opens `#taskModal` in create mode |
| `apiFetch(url, opts)` | Fetch wrapper; catches network errors and always returns `{ ok, status, data }` |
| `updateStats()` | Counts totals and animates the stat counters with `animateCount()` |
| `animateCount(el, target)` | Animates a number from 0 to `target` over ~400 ms |
| `logout()` | Calls `POST /api/auth/logout`, then redirects to `/login` |
| `escHtml(str)` | Escapes `< > & " '` to prevent XSS when injecting user content into HTML |

**Global callbacks** (attached to `window` for use in inline `onclick` attributes):

| Callback | Description |
|---|---|
| `window.__editTask(id)` | Fetches task data from server and opens modal in edit mode |
| `window.__deleteTask(id, title)` | Stores the target task ID and opens the confirmation modal |

---

### `toast.js`

A standalone helper exposing a single function: `showToast(message, type)`.

| Type | Accent color | Icon |
|---|---|---|
| `"success"` | `#22c55e` | `bi-check-circle-fill` |
| `"danger"` | `#ef4444` | `bi-x-circle-fill` |
| `"warning"` | `#f59e0b` | `bi-exclamation-triangle-fill` |
| `"info"` | `#6366f1` | `bi-info-circle-fill` |

Toasts use `backdrop-filter: blur(14px)`, a colored left-border accent, and auto-dismiss after 3.8 seconds.

---

## 9. Authentication Flow

```
Browser                          Server
  │                                │
  │── POST /api/auth/login ────────▶│  Verify credentials
  │                                │  Build JWT { sub: user_id, exp: +1h }
  │◀── 200 OK + Set-Cookie ────────│  Set HTTP-only cookie "access_token"
  │                                │
  │── GET /api/tasks ─────────────▶│  read cookie → jwt.decode()
  │     (cookie sent automatically)│  → User.query.get(user_id)
  │◀── 200 OK + tasks JSON ────────│
  │                                │
  │── POST /api/auth/logout ───────▶│  delete_cookie("access_token")
  │◀── 200 OK ─────────────────────│
```

**Security properties:**
- `HttpOnly` prevents JavaScript from reading the token (XSS mitigation).
- `SameSite: Lax` prevents the cookie from being sent on cross-site POST requests (CSRF mitigation).
- Token expiry is enforced server-side on every request via `jwt.decode()`.
- Passwords are never stored in plaintext — Werkzeug uses `pbkdf2:sha256` with a random salt.

---

## 10. UI Components

### Design system (CSS custom properties)

| Variable | Value | Usage |
|---|---|---|
| `--tm-indigo` | `#4f46e5` | Primary brand color |
| `--tm-indigo-light` | `#818cf8` | Accents, icons |
| `--tm-bg` | `#0f0f23` | Deep navy page background |
| `--tm-surface` | `rgba(255,255,255,0.05)` | Glass card background |
| `--tm-border` | `rgba(255,255,255,0.08)` | Glass card border |
| `--tm-radius-xl` | `1rem` | Card border radius |
| `--tm-transition` | `0.2s ease` | Default transition duration |

### Glass cards

All cards (`.glass-card`, `.task-card`, `.auth-card`) share:
```css
background: rgba(255, 255, 255, 0.05);
backdrop-filter: blur(12px);
border: 1px solid rgba(255, 255, 255, 0.08);
```

### Animations

| Keyframe | Element | Effect |
|---|---|---|
| `tmFadeIn` | `<main>` | Opacity fade-in on page load (opacity only — no transform) |
| `tmCardIn` | `.task-card` | Cards slide up from 14 px below on first render |
| Staggered delay | Each `.task-card` | 60 ms offset per card via inline `animation-delay` |

> **Important:** The `<main>` element's animation must remain opacity-only. Adding `transform` to `<main>` creates a new CSS stacking context which causes Bootstrap modal backdrops to block all modal input events.

### Template blocks

`base.html` exposes three Jinja2 blocks for child templates:

| Block | Location | Purpose |
|---|---|---|
| `{% block content %}` | Inside `<main>` | Main page content |
| `{% block modals %}` | After `</main>`, before `<footer>` | Modal dialogs (must be outside `<main>`) |
| `{% block scripts %}` | Before `</body>` | Page-specific JavaScript |
