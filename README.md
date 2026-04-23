# Employee Management Web App

A full-stack employee management dashboard built with **FastAPI** and **React**. Supports creating, editing, deleting, searching, filtering, and paginating employee records with a clean, responsive UI.

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-embedded-003B57?logo=sqlite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)

---

## Demo

<!-- Replace the lines below with your screenshot(s) once uploaded -->
> Screenshots coming soon — drop images into this section after uploading to GitHub.

<!--
![Dashboard overview](docs/screenshots/dashboard.png)
![Add employee modal](docs/screenshots/add-employee.png)
![Search and filter](docs/screenshots/search-filter.png)
-->

---

## Features

- **CRUD** — Create, view, update, and delete employee records
- **Search** — Live search across name and email fields
- **Filter** — Filter by department and employment status
- **Pagination** — Configurable page size; page auto-clamps after deletes
- **Partial updates** — PATCH endpoint for in-place field edits without a full replace
- **Validation** — Pydantic v2 schemas enforce required fields and email format
- **Duplicate guard** — Duplicate email addresses return a clear 409 conflict
- **Test suite** — 24 isolated pytest tests with an in-memory SQLite DB (zero prod DB touches)

---

## Tech Stack

| Layer    | Technology |
|----------|-----------|
| Backend  | [FastAPI](https://fastapi.tiangolo.com/) · [SQLAlchemy 2](https://www.sqlalchemy.org/) ORM · SQLite (default) / PostgreSQL (via `DATABASE_URL`) |
| Frontend | [React 18](https://react.dev/) · [Vite 6](https://vitejs.dev/) · [Tailwind CSS v4](https://tailwindcss.com/) · [Lucide Icons](https://lucide.dev/) |
| Testing  | [pytest](https://docs.pytest.org/) · FastAPI `TestClient` · SQLAlchemy `StaticPool` in-memory SQLite |

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+

### 1 — Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

API is now live at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

> **Switch to PostgreSQL:** set `DATABASE_URL=postgresql://user:password@host/dbname` before starting uvicorn.

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev
```

App is now live at `http://localhost:5173`.

---

## API Reference

Base URL: `http://localhost:8000`

| Method   | Endpoint               | Description                          |
|----------|------------------------|--------------------------------------|
| `GET`    | `/employees`           | List employees (paginated)           |
| `POST`   | `/employees`           | Create an employee → 201             |
| `GET`    | `/employees/{id}`      | Get a single employee                |
| `PUT`    | `/employees/{id}`      | Full replace                         |
| `PATCH`  | `/employees/{id}`      | Partial update                       |
| `DELETE` | `/employees/{id}`      | Delete → 204                         |
| `GET`    | `/departments`         | List distinct departments            |

### Query parameters for `GET /employees`

| Param        | Type   | Description                              |
|--------------|--------|------------------------------------------|
| `search`     | string | Partial match on name or email           |
| `department` | string | Exact department filter                  |
| `status`     | string | `active` \| `inactive` \| `on_leave`    |
| `page`       | int    | Page number, 1-based (default `1`)       |
| `page_size`  | int    | Records per page (default `10`)          |

### Employee object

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
  "data":      [ ]
}
```

---

## Running Tests

```bash
# From the project root, with the backend venv active
source backend/.venv/bin/activate
pytest tests/ -v
```

All 24 tests use an in-memory SQLite database via FastAPI's dependency injection override — no production data is touched.

---

## Project Structure

```
├── backend/
│   ├── main.py          # FastAPI app and route definitions
│   ├── database.py      # SQLAlchemy engine, session, and get_db dependency
│   ├── models.py        # Employee ORM model
│   ├── schemas.py       # Pydantic request/response schemas
│   ├── crud.py          # Database query logic
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.jsx               # Root component and state management
│       ├── api.js                # All HTTP calls in one place
│       └── components/
│           ├── SearchBar.jsx
│           ├── EmployeeTable.jsx
│           ├── EmployeeModal.jsx
│           └── Pagination.jsx
├── tests/
│   └── test_api.py      # 24 pytest integration tests
├── CLAUDE.md            # Agent context: conventions, commands, architecture
└── README.md
```

---

## Adding Screenshots

1. Create a `docs/screenshots/` folder in the repo
2. Upload your images there (or drag-and-drop into this README on GitHub)
3. Uncomment the image lines in the **Demo** section above and update the file paths
