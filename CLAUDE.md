# Employee Management Web App

## Project Overview
A full-stack employee management CRUD application. Supports creating, reading,
updating, deleting, searching, filtering, and paginating employee records.

---

## Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Backend  | FastAPI · SQLAlchemy 2 ORM · SQLite (default)  |
| Frontend | React 18 · Vite 6 · Tailwind v4 · Lucide icons |
| Testing  | pytest · FastAPI TestClient · in-memory SQLite  |

---

## Directory Structure

```
Project02/
├── CLAUDE.md                  ← this file
├── backend/                   ← canonical backend (use this, not root main.py)
│   ├── main.py                ← FastAPI app & route definitions
│   ├── database.py            ← SQLAlchemy engine, SessionLocal, Base, get_db
│   ├── models.py              ← Employee ORM model
│   ├── schemas.py             ← Pydantic schemas (Create / Update / Out / Paginated)
│   ├── crud.py                ← All DB operations (no business logic in routes)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx            ← root component, all state lives here
│   │   ├── api.js             ← every fetch call in one place (base: localhost:8000)
│   │   └── components/
│   │       ├── SearchBar.jsx
│   │       ├── EmployeeTable.jsx
│   │       ├── EmployeeModal.jsx
│   │       └── Pagination.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── tests/
│   └── test_api.py            ← pytest suite targeting backend/
├── employees.db               ← SQLite data file (git-ignored in prod)
└── .claude/
    └── settings.local.json    ← Claude Code permissions & hooks
```

> **Note:** `main.py` and `database.py` at the project root are a legacy
> PostgreSQL backend. Do **not** modify them — use `backend/` exclusively.

---

## Running the App

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload        # http://localhost:8000
```

Optional env vars:
```bash
DATABASE_URL=sqlite:///./employees.db   # default (SQLite)
DATABASE_URL=postgresql://user:pw@host/db  # switch to Postgres
```

### Frontend
```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

### Tests
```bash
# From the project root
pip install pytest httpx
pytest tests/ -v
```

---

## API Endpoints

All routes are on `http://localhost:8000` (no `/api/` prefix).

| Method | Path                    | Description                        |
|--------|-------------------------|------------------------------------|
| GET    | `/employees`            | List employees (paginated)         |
| POST   | `/employees`            | Create employee → 201              |
| GET    | `/employees/{id}`       | Get single employee                |
| PUT    | `/employees/{id}`       | Full replace                       |
| PATCH  | `/employees/{id}`       | Partial update                     |
| DELETE | `/employees/{id}`       | Delete → 204                       |
| GET    | `/departments`          | Distinct department list           |

### Query params for `GET /employees`
| Param       | Type   | Description                          |
|-------------|--------|--------------------------------------|
| `search`    | string | Partial match on name or email       |
| `department`| string | Exact department filter              |
| `status`    | string | `active` \| `inactive` \| `on_leave`|
| `page`      | int    | 1-based page number (default 1)      |
| `page_size` | int    | Records per page (default 10)        |

### Employee schema
```json
{
  "id":         1,
  "name":       "Alice Smith",
  "email":      "alice@example.com",
  "phone":      "555-0100",
  "department": "Engineering",
  "job_title":  "Software Engineer",
  "hire_date":  "2023-01-15",
  "salary":     90000.0,
  "status":     "active",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-02T00:00:00Z"
}
```

### Paginated list response
```json
{
  "total":     42,
  "page":      1,
  "page_size": 10,
  "data":      [ /* EmployeeOut objects */ ]
}
```

---

## Conventions & Patterns

- **CRUD in `crud.py`, routing in `main.py`** — no DB calls inside route handlers.
- **`updated_at` is set explicitly in Python** (`datetime.now(timezone.utc)`) before
  each `db.commit()` because SQLite ignores SQL-level `onupdate` triggers.
- **Page is clamped** to `max_page` in `crud.get_employees` so the frontend never
  receives an empty page after records are deleted mid-session.
- **Duplicate email → 409** — the `POST /employees` route catches
  `sqlalchemy.exc.IntegrityError` and re-raises as HTTP 409.
- **Department dropdown** merges 10 hardcoded defaults with values from the API
  so the field is always usable even on an empty database.
- **Dependency injection via `get_db`** — tests override this with an in-memory
  SQLite session using `app.dependency_overrides[get_db]`.

---

## Key Files to Edit for Common Tasks

| Goal                             | File(s) to change                        |
|----------------------------------|------------------------------------------|
| Add a new employee field         | `backend/models.py`, `backend/schemas.py`, `frontend/src/components/EmployeeModal.jsx` |
| Add a new filter / sort param    | `backend/crud.py`, `backend/main.py`, `frontend/src/api.js`, `frontend/src/components/SearchBar.jsx` |
| Change pagination defaults       | `backend/main.py` (Query defaults), `frontend/src/api.js` |
| Add a new API endpoint           | `backend/main.py` (route) + `backend/crud.py` (query) |
| Add a new UI component           | `frontend/src/components/` + wire into `App.jsx` |
| Change the database              | Set `DATABASE_URL` env var; run a migration if schema changed |

---

## Reusing This Structure in a New Project

1. Copy `backend/` — swap `models.py` and `schemas.py` for your entity.
2. Copy `frontend/src/api.js` — update base URL and endpoint paths.
3. Copy `tests/test_api.py` — update payloads and assertions for your schema.
4. Update this `CLAUDE.md` with the new project name, stack, and endpoints.
