"""
Tests for the Employee Management FastAPI backend (backend/).

Each test gets a clean in-memory SQLite database via FastAPI's dependency
override system — no shared state, no prod DB touched.
"""

import sys
import os

# Make backend/ importable without installing it as a package
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app


# ---------------------------------------------------------------------------
# In-memory test DB — StaticPool keeps all sessions on the same connection,
# so tables created by create_all() are visible to every subsequent session.
# Without StaticPool, each new connection to sqlite:///:memory: gets a fresh,
# empty database and sees "no such table".
# ---------------------------------------------------------------------------

SQLALCHEMY_TEST_URL = "sqlite:///:memory:"

test_engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture()
def client():
    """
    Yields a TestClient whose database is a fresh in-memory SQLite instance.

    FastAPI's dependency_overrides swaps get_db for override_get_db so every
    route handler hits the test DB instead of the real employees.db.
    Tables are created before the test and dropped after.
    """
    Base.metadata.create_all(bind=test_engine)
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


# ---------------------------------------------------------------------------
# Shared payloads
# ---------------------------------------------------------------------------

_EMP_1 = {
    "name": "Alice Smith",
    "email": "alice@example.com",
    "phone": "555-0100",
    "department": "Engineering",
    "job_title": "Software Engineer",
    "hire_date": "2023-01-15",
    "salary": 90000.0,
    "status": "active",
}

_EMP_2 = {
    "name": "Bob Jones",
    "email": "bob@example.com",
    "phone": None,
    "department": "Marketing",
    "job_title": "Marketing Manager",
    "hire_date": "2022-06-01",
    "salary": 85000.0,
    "status": "active",
}


def _post(client, payload=None):
    """POST /employees and return the response."""
    return client.post("/employees", json=payload or _EMP_1)


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

def test_create_employee(client):
    response = _post(client)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Alice Smith"
    assert data["email"] == "alice@example.com"
    assert data["department"] == "Engineering"
    assert data["job_title"] == "Software Engineer"
    assert data["salary"] == 90000.0
    assert data["status"] == "active"
    assert "id" in data
    assert "created_at" in data


def test_create_duplicate_email_returns_409(client):
    _post(client)                    # first insert — succeeds
    response = _post(client)         # same email → conflict
    assert response.status_code == 409


def test_create_missing_required_field_returns_422(client):
    payload = {**_EMP_1}
    del payload["email"]
    response = client.post("/employees", json=payload)
    assert response.status_code == 422


def test_create_missing_hire_date_returns_422(client):
    payload = {**_EMP_1}
    del payload["hire_date"]
    response = client.post("/employees", json=payload)
    assert response.status_code == 422


# ---------------------------------------------------------------------------
# Read — list (paginated)
# ---------------------------------------------------------------------------

def test_list_employees_returns_paginated_shape(client):
    _post(client, _EMP_1)
    _post(client, _EMP_2)

    response = client.get("/employees")
    assert response.status_code == 200
    body = response.json()
    assert "total" in body
    assert "page" in body
    assert "page_size" in body
    assert "data" in body
    assert body["total"] == 2


def test_list_employees_contains_created_records(client):
    _post(client, _EMP_1)
    _post(client, _EMP_2)

    emails = [e["email"] for e in client.get("/employees").json()["data"]]
    assert "alice@example.com" in emails
    assert "bob@example.com" in emails


def test_filter_by_department(client):
    _post(client, _EMP_1)   # Engineering
    _post(client, _EMP_2)   # Marketing

    body = client.get("/employees?department=Engineering").json()
    assert body["total"] == 1
    assert all(e["department"] == "Engineering" for e in body["data"])
    assert "bob@example.com" not in [e["email"] for e in body["data"]]


def test_filter_by_status(client):
    _post(client, _EMP_1)                                    # active
    _post(client, {**_EMP_2, "status": "inactive"})          # inactive

    body = client.get("/employees?status=active").json()
    assert all(e["status"] == "active" for e in body["data"])
    assert "bob@example.com" not in [e["email"] for e in body["data"]]


def test_search_by_name(client):
    _post(client, _EMP_1)
    _post(client, _EMP_2)

    body = client.get("/employees?search=Alice").json()
    assert body["total"] == 1
    assert body["data"][0]["name"] == "Alice Smith"


def test_search_by_email(client):
    _post(client, _EMP_1)
    _post(client, _EMP_2)

    body = client.get("/employees?search=bob@").json()
    assert body["total"] == 1
    assert body["data"][0]["email"] == "bob@example.com"


def test_pagination_splits_records(client):
    for i in range(5):
        _post(client, {**_EMP_1, "email": f"emp{i}@example.com", "name": f"Emp {i}"})

    body = client.get("/employees?page=1&page_size=2").json()
    assert body["total"] == 5
    assert len(body["data"]) == 2
    assert body["page"] == 1
    assert body["page_size"] == 2

    body2 = client.get("/employees?page=3&page_size=2").json()
    assert len(body2["data"]) == 1   # last page has 1 record


# ---------------------------------------------------------------------------
# Read — single record
# ---------------------------------------------------------------------------

def test_get_employee_by_id(client):
    emp_id = _post(client).json()["id"]

    response = client.get(f"/employees/{emp_id}")
    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"


def test_get_nonexistent_employee_returns_404(client):
    response = client.get("/employees/99999")
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Update — full replace (PUT)
# ---------------------------------------------------------------------------

def test_put_employee(client):
    emp_id = _post(client).json()["id"]
    updated = {**_EMP_1, "name": "Alice Updated", "salary": 95000.0}

    response = client.put(f"/employees/{emp_id}", json=updated)
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Alice Updated"
    assert data["salary"] == 95000.0


def test_put_persists_change(client):
    emp_id = _post(client).json()["id"]
    client.put(f"/employees/{emp_id}", json={**_EMP_1, "name": "Alice Updated"})

    fetched = client.get(f"/employees/{emp_id}").json()
    assert fetched["name"] == "Alice Updated"


def test_put_nonexistent_employee_returns_404(client):
    response = client.put("/employees/99999", json=_EMP_1)
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Partial update (PATCH)
# ---------------------------------------------------------------------------

def test_patch_single_field(client):
    emp_id = _post(client).json()["id"]

    response = client.patch(f"/employees/{emp_id}", json={"status": "inactive"})
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "inactive"
    # All other fields must be unchanged
    assert data["name"] == "Alice Smith"
    assert data["email"] == "alice@example.com"


def test_patch_salary(client):
    emp_id = _post(client).json()["id"]

    response = client.patch(f"/employees/{emp_id}", json={"salary": 99000.0})
    assert response.status_code == 200
    assert response.json()["salary"] == 99000.0


def test_patch_nonexistent_employee_returns_404(client):
    response = client.patch("/employees/99999", json={"status": "inactive"})
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Delete
# ---------------------------------------------------------------------------

def test_delete_employee_returns_204(client):
    emp_id = _post(client).json()["id"]

    response = client.delete(f"/employees/{emp_id}")
    assert response.status_code == 204


def test_delete_removes_record(client):
    emp_id = _post(client).json()["id"]
    client.delete(f"/employees/{emp_id}")

    response = client.get(f"/employees/{emp_id}")
    assert response.status_code == 404


def test_delete_nonexistent_employee_returns_404(client):
    response = client.delete("/employees/99999")
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Departments
# ---------------------------------------------------------------------------

def test_get_departments_lists_distinct_values(client):
    _post(client, _EMP_1)   # Engineering
    _post(client, _EMP_2)   # Marketing

    response = client.get("/departments")
    assert response.status_code == 200
    depts = response.json()
    assert "Engineering" in depts
    assert "Marketing" in depts
    # No duplicates
    assert len(depts) == len(set(depts))


def test_get_departments_empty_db(client):
    response = client.get("/departments")
    assert response.status_code == 200
    assert response.json() == []
