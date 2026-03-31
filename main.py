from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import get_db_connection, init_db, init_roster_db, init_workdates_db

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()
init_roster_db()
init_workdates_db()


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok"}


# ── Employees ─────────────────────────────────────────────────────────────────

class EmployeeCreate(BaseModel):
    eid: str
    name: str

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None

class Employee(BaseModel):
    eid: str
    name: str


@app.get("/api/employees", response_model=list[Employee])
def get_employees():
    conn = get_db_connection()
    try:
        rows = conn.execute("SELECT eid, name FROM employees").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.get("/api/employees/{eid}", response_model=Employee)
def get_employee(eid: str):
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT eid, name FROM employees WHERE eid = ?", (eid,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Employee not found")
        return dict(row)
    finally:
        conn.close()


@app.post("/api/employees", response_model=Employee, status_code=201)
def create_employee(employee: EmployeeCreate):
    conn = get_db_connection()
    try:
        if conn.execute("SELECT eid FROM employees WHERE eid = ?", (employee.eid,)).fetchone():
            raise HTTPException(status_code=409, detail="EID already exists")
        conn.execute("INSERT INTO employees (eid, name) VALUES (?, ?)", (employee.eid, employee.name))
        conn.execute("INSERT INTO names (eid, name, name_type) VALUES (?, ?, 'primary')", (employee.eid, employee.name))
        conn.commit()
        return {"eid": employee.eid, "name": employee.name}
    finally:
        conn.close()


@app.put("/api/employees/{eid}", response_model=Employee)
def update_employee(eid: str, updates: EmployeeUpdate):
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT * FROM employees WHERE eid = ?", (eid,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Employee not found")
        new_name = updates.name if updates.name is not None else dict(row)["name"]
        conn.execute("UPDATE employees SET name = ? WHERE eid = ?", (new_name, eid))
        conn.commit()
        return {"eid": eid, "name": new_name}
    finally:
        conn.close()


@app.delete("/api/employees/{eid}", status_code=204)
def delete_employee(eid: str):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT eid FROM employees WHERE eid = ?", (eid,)).fetchone():
            raise HTTPException(status_code=404, detail="Employee not found")
        conn.execute("DELETE FROM employees WHERE eid = ?", (eid,))
        conn.commit()
    finally:
        conn.close()


# ── Positions ─────────────────────────────────────────────────────────────────

class PositionModel(BaseModel):
    pid: int
    position: str

class PositionCreate(BaseModel):
    position: str


@app.get("/api/positions", response_model=list[PositionModel])
def get_positions():
    conn = get_db_connection()
    try:
        rows = conn.execute("SELECT pid, position FROM positions").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.post("/api/positions", response_model=PositionModel, status_code=201)
def create_position(body: PositionCreate):
    conn = get_db_connection()
    try:
        if conn.execute("SELECT pid FROM positions WHERE position = ?", (body.position,)).fetchone():
            raise HTTPException(status_code=409, detail="Position already exists")
        cur = conn.execute("INSERT INTO positions (position) VALUES (?)", (body.position,))
        conn.commit()
        return {"pid": cur.lastrowid, "position": body.position}
    finally:
        conn.close()


@app.delete("/api/positions/{pid}", status_code=204)
def delete_position(pid: int):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT pid FROM positions WHERE pid = ?", (pid,)).fetchone():
            raise HTTPException(status_code=404, detail="Position not found")
        conn.execute("DELETE FROM positions WHERE pid = ?", (pid,))
        conn.commit()
    finally:
        conn.close()


# ── Names ─────────────────────────────────────────────────────────────────────

class NameModel(BaseModel):
    name_id: int
    eid: str
    name: str
    name_type: str

class NameCreate(BaseModel):
    name: str
    name_type: str

class NameUpdate(BaseModel):
    name: Optional[str] = None
    name_type: Optional[str] = None


@app.get("/api/employees/{eid}/names", response_model=list[NameModel])
def get_names(eid: str):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT eid FROM employees WHERE eid = ?", (eid,)).fetchone():
            raise HTTPException(status_code=404, detail="Employee not found")
        rows = conn.execute("SELECT name_id, eid, name, name_type FROM names WHERE eid = ?", (eid,)).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.post("/api/employees/{eid}/names", response_model=NameModel, status_code=201)
def add_name(eid: str, body: NameCreate):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT eid FROM employees WHERE eid = ?", (eid,)).fetchone():
            raise HTTPException(status_code=404, detail="Employee not found")
        cur = conn.execute(
            "INSERT INTO names (eid, name, name_type) VALUES (?, ?, ?)",
            (eid, body.name, body.name_type),
        )
        conn.commit()
        return {"name_id": cur.lastrowid, "eid": eid, "name": body.name, "name_type": body.name_type}
    finally:
        conn.close()


@app.put("/api/names/{name_id}", response_model=NameModel)
def update_name(name_id: int, body: NameUpdate):
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT * FROM names WHERE name_id = ?", (name_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Name not found")
        current = dict(row)
        new_name = body.name if body.name is not None else current["name"]
        new_type = body.name_type if body.name_type is not None else current["name_type"]
        conn.execute("UPDATE names SET name = ?, name_type = ? WHERE name_id = ?", (new_name, new_type, name_id))
        conn.commit()
        return {"name_id": name_id, "eid": current["eid"], "name": new_name, "name_type": new_type}
    finally:
        conn.close()


@app.delete("/api/names/{name_id}", status_code=204)
def delete_name(name_id: int):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT name_id FROM names WHERE name_id = ?", (name_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Name not found")
        conn.execute("DELETE FROM names WHERE name_id = ?", (name_id,))
        conn.commit()
    finally:
        conn.close()


# ── Work Dates ────────────────────────────────────────────────────────────────

class WorkDateEntry(BaseModel):
    eid: str
    name: str
    pid: int
    position: str
    date_worked: str

class WorkDateAssign(BaseModel):
    eid: str
    pid: int
    date_worked: str


@app.get("/api/work_dates/{date}", response_model=list[WorkDateEntry])
def get_work_dates(date: str):
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT e.eid, e.name, p.pid, p.position, wd.date_worked
            FROM work_dates wd
            JOIN employees e ON wd.eid = e.eid
            JOIN positions p ON wd.pid = p.pid
            WHERE wd.date_worked = ?
            """,
            (date,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.get("/api/work_dates/{date}/available", response_model=list[Employee])
def get_available_for_date(date: str):
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT e.eid, e.name FROM employees e
            WHERE e.eid NOT IN (
                SELECT eid FROM work_dates WHERE date_worked = ?
            )
            """,
            (date,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.post("/api/work_dates", response_model=WorkDateEntry, status_code=201)
def assign_work_date(body: WorkDateAssign):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT eid FROM employees WHERE eid = ?", (body.eid,)).fetchone():
            raise HTTPException(status_code=404, detail="Employee not found")
        if not conn.execute("SELECT pid FROM positions WHERE pid = ?", (body.pid,)).fetchone():
            raise HTTPException(status_code=404, detail="Position not found")
        conn.execute(
            "INSERT OR REPLACE INTO work_dates (eid, pid, date_worked) VALUES (?, ?, ?)",
            (body.eid, body.pid, body.date_worked),
        )
        conn.commit()
        row = conn.execute(
            """
            SELECT e.eid, e.name, p.pid, p.position, wd.date_worked
            FROM work_dates wd
            JOIN employees e ON wd.eid = e.eid
            JOIN positions p ON wd.pid = p.pid
            WHERE wd.eid = ? AND wd.date_worked = ?
            """,
            (body.eid, body.date_worked),
        ).fetchone()
        return dict(row)
    finally:
        conn.close()


@app.delete("/api/work_dates/{date}/{eid}", status_code=204)
def remove_work_date(date: str, eid: str):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT eid FROM work_dates WHERE eid = ? AND date_worked = ?", (eid, date)).fetchone():
            raise HTTPException(status_code=404, detail="Work date entry not found")
        conn.execute("DELETE FROM work_dates WHERE eid = ? AND date_worked = ?", (eid, date))
        conn.commit()
    finally:
        conn.close()


# ── Roster (status per employee per date) ─────────────────────────────────────

class RosterEntry(BaseModel):
    eid: str
    name: str
    position: str
    status: Optional[str] = None

class RosterUpdate(BaseModel):
    status: str


@app.get("/api/roster/{date}", response_model=list[RosterEntry])
def get_roster(date: str):
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT e.eid, e.name, p.position, r.status
            FROM work_dates wd
            JOIN employees e ON wd.eid = e.eid
            JOIN positions p ON wd.pid = p.pid
            LEFT JOIN roster r ON r.eid = e.eid AND r.date = ?
            WHERE wd.date_worked = ?
            """,
            (date, date),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.put("/api/roster/{date}/{eid}", response_model=RosterEntry)
def upsert_roster_entry(date: str, eid: str, body: RosterUpdate):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT eid FROM employees WHERE eid = ?", (eid,)).fetchone():
            raise HTTPException(status_code=404, detail="Employee not found")
        conn.execute(
            """
            INSERT INTO roster (date, eid, status) VALUES (?, ?, ?)
            ON CONFLICT (date, eid) DO UPDATE SET status = excluded.status
            """,
            (date, eid, body.status),
        )
        conn.commit()
        row = conn.execute(
            """
            SELECT e.eid, e.name, p.position, r.status
            FROM work_dates wd
            JOIN employees e ON wd.eid = e.eid
            JOIN positions p ON wd.pid = p.pid
            JOIN roster r ON r.eid = e.eid AND r.date = ?
            WHERE wd.eid = ? AND wd.date_worked = ?
            """,
            (date, eid, date),
        ).fetchone()
        return dict(row)
    finally:
        conn.close()


# ── Workdates sidebar ─────────────────────────────────────────────────────────

class WorkDate(BaseModel):
    date: str
    day_of_week: str


@app.get("/api/workdates", response_model=list[WorkDate])
def get_workdates():
    conn = get_db_connection()
    try:
        rows = conn.execute("SELECT date, day_of_week FROM workdates ORDER BY date").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.post("/api/workdates", response_model=WorkDate, status_code=201)
def add_workdate(wd: WorkDate):
    conn = get_db_connection()
    try:
        if conn.execute("SELECT date FROM workdates WHERE date = ?", (wd.date,)).fetchone():
            raise HTTPException(status_code=409, detail="Date already exists")
        conn.execute("INSERT INTO workdates (date, day_of_week) VALUES (?, ?)", (wd.date, wd.day_of_week))
        conn.commit()
        return {"date": wd.date, "day_of_week": wd.day_of_week}
    finally:
        conn.close()


@app.delete("/api/workdates/{date}", status_code=204)
def delete_workdate(date: str):
    conn = get_db_connection()
    try:
        if not conn.execute("SELECT date FROM workdates WHERE date = ?", (date,)).fetchone():
            raise HTTPException(status_code=404, detail="Date not found")
        conn.execute("DELETE FROM workdates WHERE date = ?", (date,))
        conn.commit()
    finally:
        conn.close()
