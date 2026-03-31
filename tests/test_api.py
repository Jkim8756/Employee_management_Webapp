"""
QA tests for the Employee Dashboard FastAPI backend.

Each test gets a clean in-memory SQLite database via the `client` fixture,
so tests are fully isolated from each other and from the real employees.db.
"""

import sqlite3
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from main import app


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

_CREATE_TABLE_SQL = """
    CREATE TABLE IF NOT EXISTS employees (
        eid      TEXT PRIMARY KEY,
        name     TEXT NOT NULL,
        position TEXT NOT NULL CHECK(position IN ('supervisor', 'worker'))
    )
"""


def _make_in_memory_db() -> sqlite3.Connection:
    """Return a fresh in-memory SQLite connection with the employees schema."""
    conn = sqlite3.connect(":memory:", check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute(_CREATE_TABLE_SQL)
    conn.commit()
    return conn


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture()
def client():
    """
    Yields a TestClient backed by an isolated in-memory SQLite database.

    The real `database.get_db_connection` is patched so that every call
    during a test returns a connection to the same in-memory database,
    keeping all operations within the same transaction scope and away from
    the production employees.db file.
    """
    test_db = _make_in_memory_db()

    with patch("database.get_db_connection", return_value=test_db):
        with TestClient(app) as test_client:
            yield test_client

    test_db.close()


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


# ---------------------------------------------------------------------------
# Create employee
# ---------------------------------------------------------------------------

def test_create_employee(client):
    payload = {"eid": "E001", "name": "Alice Smith", "position": "supervisor"}
    response = client.post("/api/employees", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert data["eid"] == "E001"
    assert data["name"] == "Alice Smith"
    assert data["position"] == "supervisor"


def test_create_duplicate_eid(client):
    payload = {"eid": "E002", "name": "Bob Jones", "position": "worker"}
    client.post("/api/employees", json=payload)  # first insert — should succeed

    response = client.post("/api/employees", json=payload)  # duplicate
    assert response.status_code == 409


def test_invalid_position(client):
    payload = {"eid": "E003", "name": "Carol", "position": "manager"}
    response = client.post("/api/employees", json=payload)
    assert response.status_code == 422


# ---------------------------------------------------------------------------
# Read employees
# ---------------------------------------------------------------------------

def test_get_all_employees(client):
    client.post("/api/employees", json={"eid": "E010", "name": "Dave",  "position": "worker"})
    client.post("/api/employees", json={"eid": "E011", "name": "Eve",   "position": "supervisor"})

    response = client.get("/api/employees")
    assert response.status_code == 200
    eids = [emp["eid"] for emp in response.json()]
    assert "E010" in eids
    assert "E011" in eids


def test_filter_by_position(client):
    client.post("/api/employees", json={"eid": "E020", "name": "Frank", "position": "supervisor"})
    client.post("/api/employees", json={"eid": "E021", "name": "Grace", "position": "worker"})
    client.post("/api/employees", json={"eid": "E022", "name": "Hank",  "position": "supervisor"})

    response = client.get("/api/employees?position=supervisor")
    assert response.status_code == 200
    employees = response.json()
    assert len(employees) >= 1
    assert all(emp["position"] == "supervisor" for emp in employees)
    eids = [emp["eid"] for emp in employees]
    assert "E021" not in eids  # worker should be excluded


def test_get_employee_by_eid(client):
    client.post("/api/employees", json={"eid": "E030", "name": "Iris", "position": "worker"})

    response = client.get("/api/employees/E030")
    assert response.status_code == 200
    data = response.json()
    assert data["eid"] == "E030"
    assert data["name"] == "Iris"
    assert data["position"] == "worker"


def test_get_nonexistent_employee(client):
    response = client.get("/api/employees/FAKE")
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Update employee
# ---------------------------------------------------------------------------

def test_update_employee(client):
    client.post("/api/employees", json={"eid": "E040", "name": "Jack", "position": "worker"})

    response = client.put("/api/employees/E040", json={"name": "Jack Updated", "position": "supervisor"})
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Jack Updated"
    assert data["position"] == "supervisor"

    # Confirm the change persisted
    get_response = client.get("/api/employees/E040")
    assert get_response.json()["name"] == "Jack Updated"
    assert get_response.json()["position"] == "supervisor"


# ---------------------------------------------------------------------------
# Delete employee
# ---------------------------------------------------------------------------

def test_delete_employee(client):
    client.post("/api/employees", json={"eid": "E050", "name": "Karen", "position": "worker"})

    delete_response = client.delete("/api/employees/E050")
    # The endpoint uses status_code=204 (No Content)
    assert delete_response.status_code == 204

    # Subsequent GET must return 404
    get_response = client.get("/api/employees/E050")
    assert get_response.status_code == 404
