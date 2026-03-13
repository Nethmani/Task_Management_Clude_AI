# Technical Documentation: Full-Stack Task Management System

**System Version:** 1.0  
**Technology Stack:** Python Flask, SQLite, Bootstrap 5, Vanilla JavaScript  
**Last Updated:** February 2025

---

## Table of Contents

1. [Module Overview](#module-overview)
2. [System Architecture](#system-architecture)
3. [Database Schema](#database-schema)
4. [Models and Data Structures](#models-and-data-structures)
5. [Authentication Workflow](#authentication-workflow)
6. [API Endpoints Reference](#api-endpoints-reference)
7. [Security Mechanisms](#security-mechanisms)
8. [Validation and Error Handling](#validation-and-error-handling)
9. [Frontend Implementation](#frontend-implementation)
10. [Identified Limitations](#identified-limitations)
11. [Recommended Future Improvements](#recommended-future-improvements)

---

## 1. Module Overview

The Task Management System is a full-stack web application designed to enable users to create, organize, and manage personal tasks. The system implements a client-server architecture with a RESTful API backend and an interactive single-page-like frontend.

### Core Objectives

- **User Management:** Secure user registration and authentication
- **Task CRUD Operations:** Create, retrieve, update, and delete tasks
- **Task Status Tracking:** Categorize tasks as "Pending" or "Done"
- **Real-time Filtering:** Search and filter tasks based on status and keywords
- **Session Management:** Secure HTTP-only JWT cookie-based sessions

### Technology Rationale

| Component          | Technology               | Justification                                      |
| ------------------ | ------------------------ | -------------------------------------------------- |
| Backend Framework  | Flask 3.0.3              | Lightweight, modular, excellent for RESTful APIs   |
| ORM                | SQLAlchemy 3.1.1         | Type-safe query building, automatic migrations     |
| Database           | SQLite                   | Development-friendly, requires no external service |
| Authentication     | PyJWT 2.9.0              | Industry-standard JWT implementation               |
| Password Hashing   | Werkzeug 3.0.3           | Integrated security utilities with bcrypt support  |
| Frontend Framework | Bootstrap 5.3.3          | Responsive grid system, pre-built components       |
| Client Logic       | Vanilla JavaScript (ES6) | No build step required, direct DOM manipulation    |

---

## 2. System Architecture

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Web Browser (Client)                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  HTML Templates (Jinja2)                            │   │
│  │  • login.html, signup.html, base.html, dashboard.html   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Static Assets                                      │   │
│  │  • CSS (Bootstrap + Custom Glassmorphism)           │   │
│  │  • JavaScript (CRUD, filtering, toast notifications)    │
│  └─────────────────────────────────────────────────────┘   │
└────────────┬────────────────────────────────────────────────┘
             │ HTTP(S) + JSON
             │ JWT Cookie
             ▼
┌─────────────────────────────────────────────────────────────┐
│              Flask Application Server (Backend)              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Routes (Blueprints)                                │   │
│  │  • auth.py (signup, login, logout)                  │   │
│  │  • tasks.py (CRUD endpoints)                        │   │
│  │  • auth_utils.py (JWT verification, decorators)    │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Models (SQLAlchemy ORM)                            │   │
│  │  • User (id, username, email, password_hash, tasks) │   │
│  │  • Task (id, title, description, status, owner)    │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Configuration & Extensions                         │   │
│  │  • config.py (environment, JWT, database settings)  │   │
│  │  • db (SQLAlchemy instance, app context)            │   │
│  └─────────────────────────────────────────────────────┘   │
└────────────┬────────────────────────────────────────────────┘
             │ SQL Queries
             │ Transactional Commits
             ▼
┌─────────────────────────────────────────────────────────────┐
│                   SQLite Database                            │
│  • tasks.db (persisted in project root)                     │
│  • users table, tasks table                                 │
│  • Cascade deletes on user removal                          │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Directory Structure

```
task_management/
├── app.py                      # Application factory & entry point
├── config.py                   # Configuration class (JWT, DB, SECRET_KEY)
├── requirements.txt            # Python dependencies
├── tasks.db                    # SQLite database (auto-created)
│
├── models/                     # SQLAlchemy ORM models
│   ├── __init__.py            # Exports: db (SQLAlchemy)
│   ├── user.py                # User model (username, email, password_hash)
│   └── task.py                # Task model (title, description, status)
│
├── routes/                     # Flask Blueprints (API & page routes)
│   ├── __init__.py            # Blueprint registration
│   ├── auth.py                # Authentication routes (login, signup, logout)
│   ├── auth_utils.py          # JWT verification & login_required decorator
│   └── tasks.py               # Task CRUD routes + page routes
│
├── templates/                 # Jinja2 HTML templates
│   ├── base.html             # Base layout (navbar, footer, modals)
│   ├── login.html            # Login form page
│   ├── signup.html           # Registration form page
│   └── dashboard.html        # Main task management interface
│
└── static/                    # Static assets
    ├── css/
    │   └── style.css         # Bootstrap overrides, glassmorphism, animations
    └── js/
        ├── toast.js          # Toast notification helper
        └── dashboard.js      # Task CRUD logic, filtering, state management
```

### 2.3 Request-Response Flow (Example: Create Task)

```
┌──────────────────────────────────────────────────────────────┐
│ 1. User clicks "New Task" button in browser                  │
│    dashboard.js: openCreateModal() → show modal dialog       │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│ 2. User fills form and clicks "Save Task"                    │
│    dashboard.js: saveTaskBtn click handler                   │
│    • Validates title (client-side)                           │
│    • Disables button + shows spinner                         │
│    • Sends POST /api/tasks with JSON payload                 │
└──────────────────────────┬───────────────────────────────────┘
                           │
        ┌──────────────────┴──────────────────┐
        │  HTTP Request (with JWT cookie)     │
        │  POST /api/tasks                    │
        │  { title, description, status }     │
        │  Cookie: access_token=<JWT>         │
        ▼
┌──────────────────────────────────────────────────────────────┐
│ 3. Flask receives request                                    │
│    routes/tasks.py: create_task() handler                    │
│    • @login_required decorator extracted JWT from cookie     │
│    • get_current_user() validated token & returned User      │
│    • Handler executed with current_user parameter            │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│ 4. Server-side validation                                    │
│    • Verify title not empty & ≤ 200 chars                   │
│    • Validate status ∈ ["Pending", "Done"]                  │
│    • Build errors dict if validation fails                  │
└──────────────────────────┬───────────────────────────────────┘
                           │
         ┌─────────────────┴─────────────────┐
         │ Validation passed?                │
         ▼                                   ▼
    ✓ Create Task               ✗ Return errors
    in database                 422 Unprocessable Entity
         │                       │
         ▼                       │
    db.session.add(task)        │
    db.session.commit()         │
         │                       │
         └──────────┬────────────┘
                    │
        ┌───────────▼───────────┐
        │  HTTP Response        │
        │  201 Created / 422    │
        │  { message, task }    │
        │  or { errors }        │
        ▼
┌──────────────────────────────────────────────────────────────┐
│ 5. JavaScript processes response                             │
│    dashboard.js: saveTaskBtn handler (continued)             │
│    • If ok: close modal, show toast, refetch tasks           │
│    • If error: show error toast, display field errors        │
└──────────────────────────┬───────────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────────┐
│ 6. Frontend re-renders                                       │
│    dashboard.js: fetchTasks() → renderTasks()                │
│    • Fetch /api/tasks (GET)                                  │
│    • Update allTasks array                                   │
│    • Update stats counters                                   │
│    • Re-render filtered task cards with stagger animation    │
│    • Apply active filter & search query                      │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Database Schema

### 3.1 SQLite Schema Overview

The application uses SQLite with two main tables managed by SQLAlchemy ORM. Foreign key constraints and cascade deletes are enforced at the application level.

### 3.2 Users Table

**Table Name:** `users`

| Column          | Type         | Constraints                 | Purpose                          |
| --------------- | ------------ | --------------------------- | -------------------------------- |
| `id`            | INTEGER      | PRIMARY KEY, AUTOINCREMENT  | Unique user identifier           |
| `username`      | VARCHAR(80)  | UNIQUE, NOT NULL            | User's login identifier          |
| `email`         | VARCHAR(120) | UNIQUE, NOT NULL            | User's email address (for login) |
| `password_hash` | VARCHAR(255) | NOT NULL                    | Bcrypt hash (never plaintext)    |
| `created_at`    | DATETIME     | NOT NULL, DEFAULT (UTC now) | Account creation timestamp       |

**Indexes:** `username` and `email` are indexed implicitly via UNIQUE constraints.

**Relationships:** One-to-many with `tasks` table (cascade delete on user removal).

### 3.3 Tasks Table

**Table Name:** `tasks`

| Column        | Type         | Constraints                             | Purpose                        |
| ------------- | ------------ | --------------------------------------- | ------------------------------ |
| `id`          | INTEGER      | PRIMARY KEY, AUTOINCREMENT              | Unique task identifier         |
| `title`       | VARCHAR(200) | NOT NULL                                | Task name/heading              |
| `description` | TEXT         | NULLABLE                                | Detailed task notes            |
| `status`      | VARCHAR(20)  | NOT NULL, DEFAULT 'Pending'             | Task state (Pending, Done)     |
| `created_at`  | DATETIME     | NOT NULL, DEFAULT (UTC now)             | Task creation timestamp        |
| `updated_at`  | DATETIME     | NOT NULL, DEFAULT & ON-UPDATE (UTC now) | Last modification timestamp    |
| `user_id`     | INTEGER      | NOT NULL, FOREIGN KEY → users.id        | Owner of task (cascade delete) |

**Indexes:** Implicit on `user_id` (via FOREIGN KEY).

**Cascade Behavior:** When a user is deleted from the database, all of their tasks are automatically removed via the `cascade="all, delete-orphan"` relationship.

### 3.4 Data Type Mappings

```python
Python Type          SQLAlchemy Type     SQLite Type
─────────────────────────────────────────────────────
int                  db.Integer          INTEGER
str                  db.String(n)        VARCHAR(n)
str                  db.Text             TEXT
datetime             db.DateTime         DATETIME (stored as ISO string)
```

---

## 4. Models and Data Structures

### 4.1 User Model

**Location:** [models/user.py](models/user.py)

```python
class User(db.Model):
    id: int
    username: str          # Unique, 3+ chars
    email: str             # Unique, valid email
    password_hash: str     # Bcrypt hash (never expose)
    created_at: datetime   # UTC timestamp
    tasks: List[Task]      # Relationship (backref)
```

**Methods:**

- `set_password(password: str) → None`  
  Hashes the plaintext password using Werkzeug's `generate_password_hash()` and stores in `password_hash`.

- `check_password(password: str) → bool`  
  Compares plaintext password with stored hash using Werkzeug's `check_password_hash()`. Returns `True` only if hashes match.

- `to_dict() → dict`  
  Returns serializable dictionary:
  ```python
  {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "created_at": "2025-02-20T10:30:45.123456+00:00"
  }
  ```

**Implementation Notes:**

- Passwords are **never stored in plaintext**; only bcrypt hashes stored in `password_hash`.
- `created_at` defaults to current UTC time via `lambda: datetime.now(timezone.utc)`.
- The `tasks` relationship uses a backref (`backref="owner"`) enabling `task.owner` to reference the User.
- Cascade delete ensures all tasks are removed if user is deleted.

---

### 4.2 Task Model

**Location:** [models/task.py](models/task.py)

```python
class Task(db.Model):
    id: int
    title: str             # Max 200 chars, required
    description: str       # Optional (nullable)
    status: str            # "Pending" or "Done"
    created_at: datetime   # UTC timestamp
    updated_at: datetime   # Auto-updated on save
    user_id: int           # Foreign key to users.id
```

**Task Status Enumeration:**

```python
class TaskStatus:
    PENDING = "Pending"
    DONE = "Done"
    ALL = [PENDING, DONE]
```

**Methods:**

- `to_dict() → dict`  
  Returns serializable dictionary:
  ```python
  {
    "id": 1,
    "title": "Complete project documentation",
    "description": "Write comprehensive API docs",
    "status": "Pending",
    "created_at": "2025-02-20T10:30:45.123456+00:00",
    "updated_at": "2025-02-20T14:22:10.654321+00:00",
    "user_id": 1
  }
  ```

**Implementation Notes:**

- `title` has maximum length of 200 characters enforced at both schema and application logic.
- `status` is restricted to predefined values via `TaskStatus` class.
- `created_at` is immutable (never updated after creation).
- `updated_at` automatically updates on every `db.session.commit()` via `onupdate` parameter.
- All timestamps use UTC timezone to avoid ambiguity in distributed deployments.
- String representation: `<Task 1 – 'Complete project...' [Pending]>`

---

## 5. Authentication Workflow

### 5.1 Authentication Architecture

The system uses **JWT (JSON Web Token) stored in HTTP-only cookies** for session management. This hybrid approach combines the statelessness of JWT with the security of HTTP-only cookies.

### 5.2 Registration Flow (Signup)

**Endpoint:** `POST /api/auth/signup`

**Request Payload:**

```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Validation Rules:**

| Field      | Constraint                     | Error Code   |
| ---------- | ------------------------------ | ------------ |
| `username` | 3–80 chars, alphanumeric       | 422          |
| `email`    | Must match RFC-compliant regex | 422          |
| `password` | Minimum 8 characters           | 422          |
| `username` | Must be globally unique        | 409 Conflict |
| `email`    | Must be globally unique        | 409 Conflict |

**Server-Side Validation Logic:**

1. Extract username, email, password from JSON body
2. Normalize: trim whitespace, lowercase email
3. Validate format and length constraints
4. Check for uniqueness against existing users
5. If any validation fails, return error response with 422 or 409 status
6. Create new User instance and hash password via `user.set_password()`
7. Commit to database
8. Generate JWT token with user ID
9. Set HTTP-only cookie with token
10. Return 201 Created with user object (without password_hash)

**Success Response (201):**

```json
{
  "message": "Account created successfully.",
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "created_at": "2025-02-20T10:30:45.123456+00:00"
  }
}
```

**Error Responses:**

- **422 Unprocessable Entity** (validation error):

  ```json
  {
    "errors": {
      "username": "Username must be at least 3 characters.",
      "email": "Invalid e-mail address.",
      "password": "Password must be at least 8 characters."
    }
  }
  ```

- **409 Conflict** (uniqueness violation):
  ```json
  {
    "errors": {
      "username": "Username already taken."
    }
  }
  ```

---

### 5.3 Login Flow

**Endpoint:** `POST /api/auth/login`

**Request Payload:**

```json
{
  "identifier": "johndoe",
  "password": "SecurePassword123!"
}
```

**Authentication Logic:**

1. Extract identifier (username or email) and password
2. Normalize identifier: trim whitespace, lowercase
3. Query database for user matching identifier:
   - First attempt email match (case-sensitive)
   - Second attempt username match (case-insensitive using `db.func.lower()`)
4. If user not found or password hash mismatch → Return 401 Unauthorized
5. If credentials valid:
   - Generate JWT token
   - Set HTTP-only cookie
   - Return 200 OK with user object

**Success Response (200):**

```json
{
  "message": "Logged in successfully.",
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "created_at": "2025-02-20T10:30:45.123456+00:00"
  }
}
```

**Error Response (401):**

```json
{
  "message": "Invalid credentials."
}
```

---

### 5.4 Logout Flow

**Endpoint:** `POST /api/auth/logout`

**Action:**

- Clear the HTTP-only cookie by setting its max-age to 0
- Return 200 OK with confirmation message

**Response:**

```json
{
  "message": "Logged out."
}
```

---

### 5.5 JWT Token Structure

**Algorithm:** HS256 (HMAC with SHA-256)

**Token Payload:**

```python
{
    "sub": 1,                                      # User ID (subject)
    "iat": 1708417845,                            # Issued at (Unix timestamp)
    "exp": 1708421445                             # Expiration (1 hour from now)
}
```

**Token Lifetime:** 1 hour (configurable in [config.py](config.py) via `JWT_ACCESS_TOKEN_EXPIRES`)

**Signing Secret:** Must be a strong random string set in `SECRET_KEY` (environment variable or default in config).

**Token Flow Diagram:**

```
┌─────────────────┐
│  Valid Logout   │
│  (or invalid)   │
└────────┬────────┘
         │
    ┌────▼─────────────┐
    │ Token in Cookie  │ (HTTP-ONLY)
    │ (3rd party JS    │ (cannot be read
    │  cannot access)  │  by JavaScript)
    │ (HTTPONLY=True)  │ (only sent with
    │                  │  same-origin requests)
    └────┬─────────────┘
         │
    ┌────▼──────────────────────┐
    │ Request /api/* endpoint    │
    │ (browser auto-includes     │
    │  cookie with every request)│
    └────┬──────────────────────┘
         │
    ┌────▼───────────────────────────────┐
    │ Server: auth_utils.get_current_user() │
    │ 1. Extract token from cookie          │
    │ 2. Validate signature & expiry        │
    │ 3. Decode & extract user_id           │
    │ 4. Query User by ID                   │
    │ 5. Return User (or None if invalid)   │
    └────┬───────────────────────────────┘
         │
    ┌────▼──────────────────┐
    │ @login_required       │
    │ Decorator checks:     │
    │ if user is None:      │
    │   Return 401          │
    │ else:                 │
    │   Call handler(user)  │
    └──────────────────────┘
```

### 5.6 Security Features

| Feature                    | Implementation                                | Benefit                                     |
| -------------------------- | --------------------------------------------- | ------------------------------------------- |
| **HTTP-Only Cookies**      | `JWT_COOKIE_HTTPONLY=True`                    | Prevents XSS attacks from reading token     |
| **Secure Flag**            | `JWT_COOKIE_SECURE=False` (dev), True in prod | HTTPS-only transmission in production       |
| **SameSite Attribute**     | `JWT_COOKIE_SAMESITE=Lax`                     | Mitigates CSRF attacks                      |
| **Bcrypt Hashing**         | Werkzeug integration, 12-round default        | Resistant to brute force and rainbow tables |
| **Token Expiry**           | 1 hour default                                | Limits exposure window if token leaked      |
| **Case-Insensitive Login** | Email exact-case, username case-insensitive   | UX improvement without security cost        |

---

## 6. API Endpoints Reference

### 6.1 Complete Endpoint Table

| Method     | Route              | Handler               | Authentication | Purpose                           |
| ---------- | ------------------ | --------------------- | -------------- | --------------------------------- |
| **GET**    | `/login`           | `auth.login_page()`   | ❌ None        | Render HTML login form            |
| **GET**    | `/signup`          | `auth.signup_page()`  | ❌ None        | Render HTML signup form           |
| **POST**   | `/api/auth/signup` | `auth.signup()`       | ❌ None        | Register new user account         |
| **POST**   | `/api/auth/login`  | `auth.login()`        | ❌ None        | Authenticate user, set JWT cookie |
| **POST**   | `/api/auth/logout` | `auth.logout()`       | ❌ None        | Clear JWT cookie                  |
| **GET**    | `/`                | `tasks.index()`       | ❌ Conditional | Landing page (redirect)           |
| **GET**    | `/dashboard`       | `tasks.dashboard()`   | ✅ Required    | Render task dashboard (protected) |
| **GET**    | `/api/tasks`       | `tasks.list_tasks()`  | ✅ Required    | List current user's tasks (JSON)  |
| **POST**   | `/api/tasks`       | `tasks.create_task()` | ✅ Required    | Create new task                   |
| **GET**    | `/api/tasks/<id>`  | `tasks.get_task()`    | ✅ Required    | Retrieve single task by ID        |
| **PUT**    | `/api/tasks/<id>`  | `tasks.update_task()` | ✅ Required    | Update task by ID                 |
| **DELETE** | `/api/tasks/<id>`  | `tasks.delete_task()` | ✅ Required    | Delete task by ID                 |

### 6.2 Detailed Endpoint Specifications

---

#### **GET /login** – Render Login Form

**Scope:** Public (unauthenticated)

**Response:**

- **Status:** 200 OK
- **Content-Type:** text/html
- **Body:** Rendered HTML template with login form

**Implementation:**

```python
@auth_bp.get("/login")
def login_page():
    return render_template("login.html")
```

---

#### **GET /signup** – Render Signup Form

**Scope:** Public (unauthenticated)

**Response:**

- **Status:** 200 OK
- **Content-Type:** text/html
- **Body:** Rendered HTML template with signup form

---

#### **POST /api/auth/signup** – User Registration

**Scope:** Public

**Request Headers:**

```
Content-Type: application/json
```

**Request Body:**

```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Validation:**

| Field      | Rules                   | Status Code |
| ---------- | ----------------------- | ----------- |
| `username` | 3–80 chars, not taken   | 422 / 409   |
| `email`    | Valid format, not taken | 422 / 409   |
| `password` | ≥ 8 characters          | 422         |

**Success Response: 201 Created**

```json
{
  "message": "Account created successfully.",
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "created_at": "2025-02-20T10:30:45.123456+00:00"
  }
}
```

**Set-Cookie Header:**

```
Set-Cookie: access_token=<JWT>; HttpOnly; Max-Age=3600; SameSite=Lax; Path=/
```

**Error Responses:**

- **422 Unprocessable Entity** (validation failure)
- **409 Conflict** (username or email already exists)

---

#### **POST /api/auth/login** – User Authentication

**Scope:** Public

**Request Body:**

```json
{
  "identifier": "johndoe",
  "password": "SecurePassword123!"
}
```

**Note:** `identifier` accepts either username or email.

**Success Response: 200 OK**

```json
{
  "message": "Logged in successfully.",
  "user": { ... }
}
```

**Error Response: 401 Unauthorized**

```json
{
  "message": "Invalid credentials."
}
```

---

#### **POST /api/auth/logout** – Clear Session

**Scope:** All users (JWT cookie cleared regardless)

**Response: 200 OK**

```json
{
  "message": "Logged out."
}
```

**Set-Cookie Header:**

```
Set-Cookie: access_token=; HttpOnly; Max-Age=0; SameSite=Lax; Path=/
```

---

#### **GET /** – Landing Page / Home Redirect

**Scope:** All users (conditional redirect)

**Logic:**

- If authenticated (JWT valid): Redirect to `/dashboard`
- If not authenticated: Redirect to `/login`

---

#### **GET /dashboard** – Task Dashboard (Protected)

**Scope:** Authenticated users only

**Logic:**

- Verify JWT token in cookie
- If invalid or absent: Redirect to `/login`
- If valid: Render dashboard.html with user context

**Response: 200 OK**

```html
<!DOCTYPE html> ... (rendered HTML with user.username in context)
```

---

#### **GET /api/tasks** – List User's Tasks

**Scope:** Authenticated users only

**Authentication:** ✅ Required (JWT in cookie)

**Query Parameters:**

| Parameter | Type   | Values            | Default    | Effect                 |
| --------- | ------ | ----------------- | ---------- | ---------------------- |
| `status`  | string | "Pending", "Done" | None (all) | Filter tasks by status |

**Example Requests:**

```
GET /api/tasks                     # All tasks, descending by created_at
GET /api/tasks?status=Pending      # Only pending tasks
GET /api/tasks?status=Done         # Only completed tasks
```

**Success Response: 200 OK**

```json
{
  "tasks": [
    {
      "id": 1,
      "title": "Complete documentation",
      "description": "Write comprehensive API docs",
      "status": "Pending",
      "created_at": "2025-02-20T10:30:45.123456+00:00",
      "updated_at": "2025-02-20T10:30:45.123456+00:00",
      "user_id": 1
    },
    ...
  ]
}
```

**Ordering:** `Task.created_at DESC` (newest first)

**Error Response: 401 Unauthorized**

```json
{
  "message": "Authentication required."
}
```

---

#### **POST /api/tasks** – Create Task

**Scope:** Authenticated users only

**Authentication:** ✅ Required

**Request Body:**

```json
{
  "title": "Complete documentation",
  "description": "Write comprehensive API docs",
  "status": "Pending"
}
```

**Validation:**

| Field         | Rules                 | Code |
| ------------- | --------------------- | ---- |
| `title`       | 1–200 chars, required | 422  |
| `description` | Optional, any length  | 422  |
| `status`      | "Pending" or "Done"   | 422  |

**Success Response: 201 Created**

```json
{
  "message": "Task created.",
  "task": {
    "id": 1,
    "title": "Complete documentation",
    "description": "Write comprehensive API docs",
    "status": "Pending",
    "created_at": "2025-02-20T10:30:45.123456+00:00",
    "updated_at": "2025-02-20T10:30:45.123456+00:00",
    "user_id": 1
  }
}
```

**Error Response: 422 Unprocessable Entity**

```json
{
  "errors": {
    "title": "Title must not exceed 200 characters.",
    "status": "Status must be one of: Pending, Done."
  }
}
```

---

#### **GET /api/tasks/<id>** – Get Single Task

**Scope:** Authenticated users only

**Authentication:** ✅ Required

**URL Parameters:**

- `id` (integer): Task ID

**Authorization:** User can only retrieve tasks they own.

**Success Response: 200 OK**

```json
{
  "task": { ... }
}
```

**Error Responses:**

- **401 Unauthorized:** Invalid/missing JWT
- **404 Not Found:** Task does not exist or belongs to another user

```json
{
  "message": "Task not found."
}
```

---

#### **PUT /api/tasks/<id>** – Update Task

**Scope:** Authenticated users only

**Authentication:** ✅ Required

**Request Body (partial updates allowed):**

```json
{
  "title": "Updated title",
  "description": "Updated description",
  "status": "Done"
}
```

**Rules:**

- Only the fields included in the request body are updated
- `title`, `description`, and `status` are independently optional
- All validation rules apply to provided fields
- `updated_at` is auto-updated to current UTC time

**Success Response: 200 OK**

```json
{
  "message": "Task updated.",
  "task": { ... }
}
```

**Error Responses:**

- **401 Unauthorized:** Invalid/missing JWT
- **404 Not Found:** Task does not exist or belongs to another user
- **422 Unprocessable Entity:** Validation failure

---

#### **DELETE /api/tasks/<id>** – Delete Task

**Scope:** Authenticated users only

**Authentication:** ✅ Required

**Success Response: 200 OK**

```json
{
  "message": "Task deleted."
}
```

**Error Responses:**

- **401 Unauthorized:** Invalid/missing JWT
- **404 Not Found:** Task not found/not owned

---

### 6.3 HTTP Status Codes Summary

| Code                         | Meaning                 | Common Endpoints                        |
| ---------------------------- | ----------------------- | --------------------------------------- |
| **200 OK**                   | Success                 | GET, PUT, DELETE, POST (login/logout)   |
| **201 Created**              | Resource created        | POST /api/tasks, /api/auth/signup       |
| **400 Bad Request**          | Missing required fields | POST /api/auth/login (no body)          |
| **401 Unauthorized**         | Invalid/missing JWT     | Any @login_required endpoint            |
| **404 Not Found**            | Resource not found      | GET/PUT/DELETE /api/tasks/<id>          |
| **409 Conflict**             | Uniqueness violation    | POST /api/auth/signup (duplicate email) |
| **422 Unprocessable Entity** | Validation failure      | POST/PUT with invalid data              |

---

## 7. Security Mechanisms

### 7.1 Password Security

**Hashing Algorithm:** Bcrypt via Werkzeug

**Implementation:**

```python
from werkzeug.security import generate_password_hash, check_password_hash

user.set_password("MyPassword123!")
# Internally: generate_password_hash(password, method='pbkdf2:sha256', salt_length=16)
# Passwords hashed with ~12 rounds of bcrypt by default (Werkzeug default)

user.check_password("MyPassword123!")  # Returns True
user.check_password("WrongPassword")   # Returns False
```

**Security Properties:**

- Bcrypt uses adaptive salting and rounds to resist brute force
- Each hash is unique even for identical plaintext (salt is included)
- **Never stored or transmitted:** plaintext passwords
- **Verified on-demand:** only during login via `check_password()`

---

### 7.2 JWT Authentication

**Token Structure:**

| Component     | Value                            |
| ------------- | -------------------------------- |
| Algorithm     | HS256 (HMAC-SHA256)              |
| Secret        | `app.config["SECRET_KEY"]`       |
| User ID Claim | `"sub"` (subject)                |
| Issued At     | `"iat"` (Unix timestamp)         |
| Expiration    | `"exp"` (Unix timestamp, 1 hour) |

**Key Security Points:**

1. **Stateless:** No server-side session storage required
2. **Tamper-Proof:** Cryptographic signature verified on every request
3. **Signed Not Encrypted:** Token payload is Base64-encoded (readable but not modifiable)
4. **Time-Limited:** Expires after 1 hour by default
5. **Secret Key Protection:** Must be a strong random string in production

**Verification Process:**

```python
import jwt
from flask import current_app

token = request.cookies.get("access_token")
try:
    payload = jwt.decode(
        token,
        current_app.config["SECRET_KEY"],
        algorithms=["HS256"]
    )
    user_id = payload["sub"]
    user = User.query.get(user_id)
except jwt.PyJWTError:
    # Token invalid, expired, or tampered
    user = None
```

---

### 7.3 HTTP-Only Cookies

**Cookie Configuration:**

```python
response.set_cookie(
    "access_token",
    token,
    httponly=True,           # ✅ JavaScript cannot access
    secure=False,            # ⚠️ Set True in production (HTTPS only)
    samesite="Lax",         # ✅ CSRF protection
    max_age=3600            # 1 hour
)
```

**Benefits:**

- **XSS Mitigation:** JavaScript (including injected malicious scripts) cannot access the token
- **CSRF Mitigation:** Browser only sends cookie with same-origin requests
- **Automatic Submission:** Browser automatically includes cookie in every request to origin

**Limitations:**

- Does not prevent all CSRF attacks (use CSRF tokens for state-changing requests)
- Cookies still vulnerable to man-in-the-middle attacks without HTTPS in production

---

### 7.4 Authorization: Task Ownership

**Pattern:** Every task must belong to exactly one user.

**Implementation:**

```python
def _get_owned_task(task_id: int, user_id: int) -> Task | None:
    """Return the task only if it belongs to *user_id*, else None."""
    return Task.query.filter_by(id=task_id, user_id=user_id).first()

@tasks_bp.put("/api/tasks/<int:task_id>")
@login_required
def update_task(current_user, task_id: int):
    task = _get_owned_task(task_id, current_user.id)
    if task is None:
        return jsonify({"message": "Task not found."}), 404
    # ... proceed with update
```

**Security Property:**

- Users **cannot modify/delete tasks belonging to other users**
- Prevents unauthorized access to other users' data
- Enforced at **application level** (not database constraints, which would require per-user schemas)

---

### 7.5 SQL Injection Prevention

**Method:** SQLAlchemy ORM with parameterized queries

**Safe:**

```python
# ✅ Safe: Parameterized query
User.query.filter_by(username=username).first()
# ✅ Safe: Function escaping
User.query.filter(db.func.lower(User.username) == identifier).first()
```

**Unsafe (not used in codebase):**

```python
# ❌ Never: String interpolation
db.session.execute(f"SELECT * FROM users WHERE username = '{username}'")
```

**Rationale:** SQLAlchemy ORM provides automatic parameter escaping and prevents SQL injection by design.

---

### 7.6 Input Validation

**Client-Side (UX enhancement, not security):**

- HTML5 `required`, `minlength`, `maxlength` attributes in forms
- Real-time validation feedback

**Server-Side (security-critical):**

```python
errors = {}
if not username or len(username) < 3:
    errors["username"] = "Username must be at least 3 characters."
if not EMAIL_RE.match(email):
    errors["email"] = "Invalid e-mail address."
if len(password) < 8:
    errors["password"] = "Password must be at least 8 characters."
if errors:
    return jsonify({"errors": errors}), 422
```

**Rule:** Never trust client-side validation; always re-validate on server.

---

## 8. Validation and Error Handling

### 8.1 Validation Framework

The system implements **multi-layer validation** at both client and server levels:

| Layer          | Mechanism                                            | Security     |
| -------------- | ---------------------------------------------------- | ------------ |
| **HTML5**      | `required`, `minlength`, `maxlength`, `type="email"` | UX only      |
| **JavaScript** | Pre-submission validation, real-time feedback        | UX only      |
| **Server**     | Python logic with explicit error objects             | **Critical** |
| **Database**   | Column constraints (NOT NULL, VARCHAR length)        | Secondary    |

---

### 8.2 Signup Validation

**Field Rules:**

```python
# Username
if not username or len(username) < 3:
    errors["username"] = "Username must be at least 3 characters."

# Email (RFC-simplified regex)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
if not EMAIL_RE.match(email):
    errors["email"] = "Invalid e-mail address."

# Password
if len(password) < 8:
    errors["password"] = "Password must be at least 8 characters."

# Uniqueness (database query)
if User.query.filter_by(username=username).first():
    return jsonify({"errors": {"username": "Username already taken."}}), 409
if User.query.filter_by(email=email).first():
    return jsonify({"errors": {"email": "E-mail already registered."}}), 409
```

**Error Response Format:**

```json
{
  "errors": {
    "username": "Username must be at least 3 characters.",
    "email": "Invalid e-mail address."
  }
}
```

---

### 8.3 Task Creation Validation

```python
errors = {}

# Title validation
if not title:
    errors["title"] = "Title is required."
elif len(title) > 200:
    errors["title"] = "Title must not exceed 200 characters."

# Status validation
if status not in TaskStatus.ALL:  # ["Pending", "Done"]
    errors["status"] = "Status must be one of: Pending, Done."

if errors:
    return jsonify({"errors": errors}), 422
```

---

### 8.4 Task Update Validation

**Partial Update Logic:**

```python
# Title (optional in update)
if "title" in data:
    title = (data["title"] or "").strip()
    if not title:
        errors["title"] = "Title cannot be empty."
    elif len(title) > 200:
        errors["title"] = "Title must not exceed 200 characters."
    else:
        task.title = title

# Description (optional)
if "description" in data:
    task.description = (data["description"] or "").strip()

# Status (optional)
if "status" in data:
    status = (data["status"] or "").strip()
    if status not in TaskStatus.ALL:
        errors["status"] = "Status must be one of: Pending, Done."
    else:
        task.status = status

if errors:
    return jsonify({"errors": errors}), 422
```

**Key Point:** Only fields present in the request body are updated (true PATCH semantics).

---

### 8.5 Error Response Patterns

### Pattern 1: Validation Errors (422)

```json
{
  "errors": {
    "field1": "Error message 1",
    "field2": "Error message 2"
  }
}
```

### Pattern 2: Single Error Message (4xx/5xx)

```json
{
  "message": "Error description"
}
```

### Pattern 3: Success with Data

```json
{
  "message": "Operation successful",
  "user": { ... },
  "task": { ... }
}
```

---

### 8.6 Frontend Error Handling

**Dashboard.js Error Handling:**

```javascript
const { ok, status, data } = await apiFetch(url, options);

if (status === 0) {
  // Network-level error
  showToast("Network error – please try again.", "danger");
} else if (ok) {
  // Success (200–299)
  taskModal.hide();
  showToast("Task created!", "success");
  await fetchTasks();
} else if (data.errors) {
  // Validation errors (422)
  Object.entries(data.errors).forEach(([field, message]) => {
    // Display field-level errors
    document.getElementById(`${field}Error`).textContent = message;
  });
  showToast("Please fix the errors.", "warning");
} else {
  // Other errors (401, 404, 409, etc.)
  showToast(data.message || "Something went wrong.", "danger");
}
```

---

## 9. Frontend Implementation

### 9.1 Technology Stack

| Component      | Technology                   | Purpose                                    |
| -------------- | ---------------------------- | ------------------------------------------ |
| **Templating** | Jinja2 (Flask native)        | Server-side HTML rendering with context    |
| **Styling**    | Bootstrap 5.3.3 + Custom CSS | Responsive grid, components, glassmorphism |
| **Icons**      | Bootstrap Icons 1.11.3       | SVG-based icon set                         |
| **Typography** | Google Font: Inter           | Modern sans-serif typeface                 |
| **JavaScript** | Vanilla ES6 (no framework)   | CRUD operations, filtering, UI state       |

### 9.2 Template Inheritance Structure

```
base.html (master layout)
├── login.html (extends base)
├── signup.html (extends base)
└── dashboard.html (extends base)
```

**base.html Components:**

- Navbar with branding and navigation links
- Main content area (flexbox for sticky footer)
- Toast container (absolute positioning)
- Footer with copyright
- Bootstrap JS bundle + utility scripts
- Block injection points: `{% block nav_links %}`, `{% block content %}`, `{% block modals %}`, `{% block scripts %}`

### 9.3 Page-Level Architecture

#### **Login Page (login.html)**

**Features:**

- Email/username input field with icon
- Password field with visibility toggle
- Form validation feedback
- Link to signup page
- Submit button with loading spinner

**Form Handling:**

```javascript
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Extract form data
  const identifier = document.getElementById("identifier").value;
  const password = document.getElementById("password").value;

  // Send POST /api/auth/login
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });

  // Handle response and redirect on success
  if (response.ok) {
    window.location.href = "/dashboard";
  } else {
    showToast("Invalid credentials.", "danger");
  }
});
```

#### **Signup Page (signup.html)**

**Features:**

- Username, email, password fields
- Password strength indicator (4-bar visual display)
- Real-time validation feedback
- Password visibility toggle
- Submit button with loading state

**Password Strength Display:**

```javascript
const password = document.getElementById("password").value;
const strength = evaluatePasswordStrength(password);
// Length: 0–3 bars filled depending on strength level
// Color-coded visual feedback
```

#### **Dashboard Page (dashboard.html)**

**Major Sections:**

1. **Hero Header**
   - Welcome message with user's username
   - "New Task" button (opens create modal)

2. **Stats Row**
   - Total tasks count
   - Pending tasks count
   - Done tasks count
   - Real-time counter animation

3. **Filter + Search Bar**
   - "All", "Pending", "Done" filter buttons
   - Search input (real-time filtering)

4. **Task Grid**
   - Responsive: 1 column (mobile), 2 (tablet), 3 (desktop)
   - Card-based layout for each task
   - Staggered entrance animation (60ms delay per card)

5. **Modals**
   - Task creation/edit modal with form
   - Delete confirmation modal

6. **Empty State**
   - Shown when no tasks match filters
   - Call-to-action: "Click New Task to get started!"

### 9.4 CSS Architecture

**Design System (Design Tokens):**

```css
:root {
  /* Colors */
  --tm-indigo: #4f46e5; /* Primary */
  --tm-indigo-dark: #3730a3; /* Darker variant */
  --tm-indigo-light: #818cf8; /* Lighter variant */
  --tm-indigo-subtle: #eef2ff; /* Very light background */

  /* Shadows */
  --tm-shadow-sm: 0 2px 8px rgba(79, 70, 229, 0.08);
  --tm-shadow-md: 0 8px 28px rgba(79, 70, 229, 0.15);
  --tm-shadow-lg: 0 20px 50px rgba(79, 70, 229, 0.2);

  /* Border radius */
  --tm-radius: 0.9rem;
  --tm-radius-xl: 1.25rem;
  --tm-radius-pill: 2rem;

  /* Transitions */
  --tm-transition: 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}
```

**Key Style Classes:**

| Class                           | Purpose                                      |
| ------------------------------- | -------------------------------------------- |
| `.glass-card`                   | Glassmorphic card base (blur + transparency) |
| `.task-card`                    | Individual task card with hover effects      |
| `.badge-pending`, `.badge-done` | Status badges with colors                    |
| `.filter-btn`                   | Filter button styling                        |
| `.auth-card`                    | Login/signup form container                  |

**Animation Keyframes:**

```css
@keyframes tmFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes tmCardIn {
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
```

---

### 9.5 JavaScript Architecture

**Key Files:**

#### **dashboard.js** (Main Application Logic)

**Initialization:**

```javascript
(function () {
  "use strict";

  // State management
  let allTasks = []; // Master copy from server
  let activeFilter = ""; // Filter status
  let editingId = null; // Create vs Edit mode

  // DOM references cached
  const taskList = document.getElementById("taskList");
  const statTotal = document.getElementById("statTotal");
  // ... etc

  // Event listeners
  document.getElementById("logoutBtn").addEventListener("click", logout);
  document
    .getElementById("addTaskBtn")
    .addEventListener("click", openCreateModal);
  filterBtns.forEach((btn) =>
    btn.addEventListener("click", handleFilterChange),
  );
  searchInput.addEventListener("input", renderTasks);

  // Initial fetch
  fetchTasks();
})();
```

**API Wrapper:**

```javascript
async function apiFetch(url, opts = {}) {
  try {
    const res = await fetch(url, {
      ...opts,
      headers: { "Content-Type": "application/json", ...opts.headers },
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    // Network error
    return { ok: false, status: 0, data: { message: "Network error" } };
  }
}
```

**Task Fetching & Rendering:**

```javascript
async function fetchTasks() {
  const { ok, data } = await apiFetch("/api/tasks");
  if (!ok) {
    showToast("Failed to load tasks", "danger");
    return;
  }

  allTasks = data.tasks || [];
  updateStats();
  renderTasks();
}

function renderTasks() {
  // Apply filter + search
  const visible = allTasks.filter((t) => {
    const matchFilter = !activeFilter || t.status === activeFilter;
    const matchSearch = !query || t.title.includes(query);
    return matchFilter && matchSearch;
  });

  // Render cards with stagger animation
  visible.forEach((task, idx) => {
    const card = buildCard(task);
    card.style.animationDelay = `${idx * 60}ms`;
    taskList.appendChild(card);
  });
}
```

**CRUD Operations:**

```javascript
// Create
async function saveTask() {
  const { ok, data } = await apiFetch("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ title, description, status }),
  });
  if (ok) {
    taskModal.hide();
    fetchTasks();
  }
}

// Update
async function updateTask(id, updates) {
  const { ok } = await apiFetch(`/api/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(updates),
  });
  if (ok) {
    fetchTasks();
  }
}

// Delete
async function deleteTask(id) {
  const { ok } = await apiFetch(`/api/tasks/${id}`, {
    method: "DELETE",
  });
  if (ok) {
    fetchTasks();
  }
}
```

#### **toast.js** (Notification Helper)

```javascript
function showToast(message, type = "info") {
  const config = {
    success: { bg: "#22c55e", icon: "bi-check-circle-fill" },
    danger: { bg: "#ef4444", icon: "bi-exclamation-circle-fill" },
    warning: { bg: "#f59e0b", icon: "bi-exclamation-triangle-fill" },
    info: { bg: "#6366f1", icon: "bi-info-circle-fill" },
  };

  // Create toast DOM element
  // Append to #toastContainer
  // Bootstrap.Toast auto-hide after 3.8 seconds
}
```

---

### 9.6 Responsive Design

**Breakpoints (Bootstrap 5):**

| Breakpoint | Width    | Description                |
| ---------- | -------- | -------------------------- |
| `xs`       | < 576px  | Mobile phones              |
| `sm`       | ≥ 576px  | Large phones/small tablets |
| `md`       | ≥ 768px  | Tablets                    |
| `lg`       | ≥ 992px  | Small laptops              |
| `xl`       | ≥ 1200px | Large laptops/desktops     |

**Grid Layout Examples:**

```html
<!-- Task cards: 1 col on mobile, 2 on tablet, 3 on desktop -->
<div class="col-12 col-sm-6 col-lg-4">
  <div class="task-card">...</div>
</div>

<!-- Stats: 3 equal columns -->
<div class="col-4">
  <div class="card">...</div>
</div>
```

**Responsive Typography:**

```css
@media (max-width: 576px) {
  .task-card .card-title {
    font-size: 0.93rem;
  }
  #statsRow .fs-3 {
    font-size: 1.4rem !important;
  }
}
```

---

## 10. Identified Limitations

### 10.1 Functional Limitations

| Limitation                  | Impact                                   | Workaround                                         |
| --------------------------- | ---------------------------------------- | -------------------------------------------------- |
| **No Password Reset**       | Users cannot recover forgotten passwords | Implement email-based reset flow                   |
| **No User Profiles**        | Cannot view/edit account settings        | Add profile page with email/username updates       |
| **No Task Priorities**      | All tasks treated equally                | Add priority field (Low/Medium/High) to Task model |
| **No Due Dates**            | No deadline tracking                     | Add `due_at` datetime column to Task               |
| **No Task Categories/Tags** | Tasks cannot be organized by type        | Create Tag table with many-to-many relationship    |
| **No Task Comments**        | No discussion/collaboration              | Add Comment model linked to Task                   |
| **No Recurring Tasks**      | Must manually recreate periodic tasks    | Add recurrence pattern field (daily, weekly, etc.) |
| **No Task Attachments**     | Cannot attach files to tasks             | Implement file upload + S3/blob storage            |

### 10.2 Technical Limitations

| Limitation                    | Severity    | Reason                                                                        |
| ----------------------------- | ----------- | ----------------------------------------------------------------------------- |
| **SQLite Database**           | ⚠️ High     | Not suitable for concurrent write-heavy workloads; single-file limits scaling |
| **No Pagination**             | ⚠️ High     | Large task lists (1000+) loaded entirely in memory                            |
| **No Rate Limiting**          | ⚠️ High     | Vulnerable to brute-force attacks and DoS                                     |
| **No API Versioning**         | ⚠️ Medium   | Breaking changes affect all clients                                           |
| **No Logging/Auditing**       | ⚠️ Medium   | Cannot track user actions or debug issues                                     |
| **No CORS Configuration**     | ⚠️ Medium   | Cross-origin requests not explicitly handled                                  |
| **No Caching**                | ⚠️ Low      | Repeated requests always hit database                                         |
| **No Offline Support**        | ⚠️ Low      | Application requires internet connectivity                                    |
| **Development Mode Defaults** | 🔴 Critical | JWT_COOKIE_SECURE=False, DEBUG=True in production                             |
| **Single SECRET_KEY**         | 🔴 Critical | Default SECRET_KEY in config.py must change in production                     |

### 10.3 Security Limitations

| Issue                              | Risk                                | Mitigation                                           |
| ---------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| **No HTTPS Enforcement**           | XSS, MITM attacks                   | Enable JWT_COOKIE_SECURE=True + use HTTPS            |
| **No CSRF Token**                  | CSRF attacks on POST/PUT/DELETE     | Add CSRF token validation                            |
| **No Input Sanitization**          | HTML injection in task descriptions | Escape HTML on render OR use DOMPurify               |
| **No Rate Limiting**               | Brute-force password attacks        | Implement throttling (e.g., fail2ban, Flask-Limiter) |
| **Weak Email Validation**          | Invalid emails accepted             | Use email-validator library for SMTP checks          |
| **No Account Lockout**             | Unlimited login attempts            | Lock account after N failed attempts                 |
| **No 2FA/MFA**                     | Single factor authentication only   | Implement TOTP or email verification                 |
| **No Password Policy Enforcement** | Weak passwords allowed              | Require uppercase, digits, symbols                   |
| **No Session Timeout UI**          | UX poor when token expires          | Refresh token before expiry or notify user           |

### 10.4 UI/UX Limitations

| Issue                       | Impact                                         |
| --------------------------- | ---------------------------------------------- |
| No dark mode                | Eye strain in low-light environments           |
| No keyboard shortcuts       | Slower power-user workflow                     |
| No bulk operations          | Cannot mark all as done, delete multiple, etc. |
| No drag-and-drop reordering | Limited task organization                      |
| No undo/redo                | Irreversible deletions without confirmation    |
| No export/import            | Cannot backup or migrate tasks                 |
| No notifications            | No reminders for pending tasks                 |

---

## 11. Recommended Future Improvements

### 11.1 High Priority (Impact ≥ Security/Stability)

#### 1. Database Migration to PostgreSQL

**Rationale:** SQLite is development-only; production deployments require ACID guarantees and concurrent write support.

**Implementation Steps:**

1. Install Flask-Migrate for schema versioning
2. Switch DATABASE_URL to PostgreSQL connection string
3. Update environment configuration
4. Run alembic migrations to initialize schema

**Benefits:**

- ✅ Horizontal scalability
- ✅ Multi-process concurrency
- ✅ Data durability guarantees
- ✅ Full-text search capabilities

---

#### 2. Implement Rate Limiting

**Rationale:** Prevent brute-force attacks and DoS exploits.

**Technology:** Flask-Limiter

```python
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

limiter = Limiter(app, key_func=get_remote_address)

@auth_bp.post("/api/auth/login")
@limiter.limit("5 per minute")  # 5 login attempts per minute
def login():
    # ...
```

**Rules Recommendation:**

- Login: 5 attempts/minute
- Signup: 3 registrations/minute per IP
- API: 100 requests/minute per user

---

#### 3. Add CSRF Protection

**Rationale:** Prevent cross-site request forgery attacks on state-changing operations.

**Technology:** Flask-WTF

```python
from flask_wtf.csrf import CSRFProtect

csrf = CSRFProtect(app)

# In templates:
<form method="POST">
    {{ csrf_token() }}
    ...
</form>

# In AJAX:
headers: {
    "X-CSRFToken": document.querySelector("meta[name='csrf-token']").content
}
```

---

#### 4. Enable HTTPS in Production

**Rationale:** Encrypt data in transit; required for secure cookies.

**Changes in config.py:**

```python
class Config:
    JWT_COOKIE_SECURE = os.environ.get("JWT_COOKIE_SECURE", "False") == "True"
    PREFERRED_URL_SCHEME = "https"
```

**Deployment:**

- Use SSL certificate (Let's Encrypt free option)
- Configure web server (Gunicorn + Nginx reverse proxy)
- Redirect HTTP → HTTPS

---

#### 5. Implement Logging & Monitoring

**Rationale:** Track user activity, debug errors, detect anomalies.

**Technology:** Python logging + Sentry

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.FileHandler("app.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

@auth_bp.post("/api/auth/login")
def login():
    logger.info(f"Login attempt for identifier: {identifier}")
    # ...
    logger.warning(f"Failed login attempt: {identifier}")
```

---

### 11.2 Medium Priority (Enhances UX/Features)

#### 6. Add Task Priorities & Due Dates

**Schema Changes:**

```python
class Task(db.Model):
    priority: str = db.Column(db.String(20), default="Medium")  # Low, Medium, High
    due_at: datetime = db.Column(db.DateTime, nullable=True)
    completed_at: datetime = db.Column(db.DateTime, nullable=True)
```

**Frontend:**

- Add priority dropdown in create/edit modal
- Add datepicker for due date
- Display priority color indicator on card
- Show overdue badge if past due_at

---

#### 7. Implement Search Pagination

**Rationale:** Load tasks incrementally to improve performance with large datasets.

**API Modification:**

```python
@tasks_bp.get("/api/tasks")
@login_required
def list_tasks(current_user):
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    query = Task.query.filter_by(user_id=current_user.id)
    paginated = query.paginate(page=page, per_page=per_page)

    return jsonify({
        "tasks": [t.to_dict() for t in paginated.items],
        "total": paginated.total,
        "pages": paginated.pages,
        "current_page": page
    })
```

**Frontend:**

- Add "Load More" button at bottom
- Or infinite scroll with intersection observer

---

#### 8. Add Dark Mode Support

**CSS Variables:**

```css
/* Light mode (default) */
html {
  --text-primary: #1e1b4b;
  --bg-primary: #ffffff;
}

/* Dark mode */
html[data-theme="dark"] {
  --text-primary: #f3f4f6;
  --bg-primary: #1f2937;
}
```

**Toggle Button in Navbar:**

```html
<button id="darkModeBtn" class="btn btn-outline-light">
  <i class="bi bi-moon-fill"></i>
</button>
```

---

#### 9. Implement Two-Factor Authentication (2FA)

**Technology:** PyOTP for TOTP

```python
import pyotp

@auth_bp.post("/api/auth/setup-2fa")
@login_required
def setup_2fa(current_user):
    secret = pyotp.random_base32()
    qr_code = pyotp.totp.TOTP(secret).provisioning_uri(
        name=current_user.email,
        issuer_name="Task Manager"
    )
    return jsonify({"qr_code_url": qr_code, "secret": secret})

@auth_bp.post("/api/auth/verify-2fa")
def verify_2fa():
    totp = pyotp.TOTP(user.totp_secret)
    if totp.verify(request.json["code"]):
        # Issue JWT token
        pass
```

---

#### 10. Add Email Notifications

**Technology:** Flask-Mail + APScheduler

```python
from flask_mail import Mail, Message

mail = Mail(app)

def send_task_reminder(user_id, task_id):
    user = User.query.get(user_id)
    task = Task.query.get(task_id)

    msg = Message(
        subject=f"Reminder: {task.title}",
        recipients=[user.email],
        body=f"Your task '{task.title}' is due soon!"
    )
    mail.send(msg)
```

---

### 11.3 Low Priority (Nice-to-Have)

#### 11. Add Task Templates

Allow users to create re-usable task templates with pre-filled descriptions.

#### 12. Implement Task Comments

Add discussion thread to each task for team collaboration (if multi-user added).

#### 13. Add Data Export (CSV/JSON)

```python
@tasks_bp.get("/api/tasks/export/<format>")
@login_required
def export_tasks(current_user, format):
    tasks = Task.query.filter_by(user_id=current_user.id).all()

    if format == "csv":
        import csv
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=["id", "title", "status", ...])
        writer.writerows([t.to_dict() for t in tasks])
        return output.getvalue(), 200, {"Content-Type": "text/csv"}
    elif format == "json":
        return jsonify({"tasks": [t.to_dict() for t in tasks]})
```

#### 14. Add Offline Support (Service Workers)

Implement service worker for offline task creation with sync when online.

#### 15. Add Analytics Dashboard

Track task completion rates, average time to completion, productivity metrics.

---

## Appendix: Deployment Checklist

### Pre-Deployment Security Steps

- [ ] Change `SECRET_KEY` to a strong random string
- [ ] Set `JWT_COOKIE_SECURE=True` (HTTPS only)
- [ ] Set `DEBUG=False` in Flask
- [ ] Enable CSRF protection with Flask-WTF
- [ ] Implement rate limiting on auth endpoints
- [ ] Configure HTTPS/SSL certificate
- [ ] Set up logging and error monitoring (Sentry)
- [ ] Use PostgreSQL instead of SQLite
- [ ] Configure environment variables (use `.env` file or secrets manager)
- [ ] Run security audit with `bandit` and `safety check`

### Production Environment Variables

```bash
FLASK_ENV=production
SECRET_KEY=<generate-strong-random-string>
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_COOKIE_SECURE=True
JWT_COOKIE_HTTPONLY=True
SENTRY_DSN=<sentry-project-url>
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=<email>
MAIL_PASSWORD=<password>
```

---

## Conclusion

This Task Management System demonstrates a **complete full-stack implementation** using Flask and modern frontend technologies. The architecture emphasizes **security through JWT authentication, data integrity via SQLAlchemy ORM, and user experience through an interactive AJAX-based interface**.

While the current implementation serves well for personal task management, scaling to production requires attention to the identified limitations, particularly database choice, rate limiting, and security hardening. The recommended improvements prioritize security and stability, ensuring the system can safely support concurrent users in production environments.

---

**Document Version:** 1.0  
**Last Reviewed:** February 20, 2025  
**Author:** Technical Documentation Team  
**Status:** Final
