from typing import Optional

import psycopg2.extras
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


def cur(conn):
    return conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)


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
        with cur(conn) as c:
            c.execute("SELECT eid, name FROM employees")
            return c.fetchall()
    finally:
        conn.close()


@app.get("/api/employees/{eid}/work_log")
def get_employee_work_log(eid: str):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute(
                """
                SELECT wd.date_worked, p.position
                FROM work_dates wd
                JOIN positions p ON wd.pid = p.pid
                WHERE wd.eid = %s
                ORDER BY wd.date_worked DESC
                LIMIT 5
                """,
                (eid,),
            )
            return c.fetchall()
    finally:
        conn.close()


@app.get("/api/employees/{eid}", response_model=Employee)
def get_employee(eid: str):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid, name FROM employees WHERE eid = %s", (eid,))
            row = c.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Employee not found")
        return row
    finally:
        conn.close()


@app.post("/api/employees", response_model=Employee, status_code=201)
def create_employee(employee: EmployeeCreate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid FROM employees WHERE eid = %s", (employee.eid,))
            if c.fetchone():
                raise HTTPException(status_code=409, detail="EID already exists")
            c.execute("INSERT INTO employees (eid, name) VALUES (%s, %s)", (employee.eid, employee.name))
            c.execute(
                "INSERT INTO names (eid, name, name_type) VALUES (%s, %s, %s)",
                (employee.eid, employee.name, 'primary'),
            )
        conn.commit()
        return {"eid": employee.eid, "name": employee.name}
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        print(f"[create_employee] DB error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()


@app.put("/api/employees/{eid}", response_model=Employee)
def update_employee(eid: str, updates: EmployeeUpdate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT name FROM employees WHERE eid = %s", (eid,))
            row = c.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Employee not found")
            new_name = updates.name if updates.name is not None else row["name"]
            c.execute("UPDATE employees SET name = %s WHERE eid = %s", (new_name, eid))
        conn.commit()
        return {"eid": eid, "name": new_name}
    finally:
        conn.close()


@app.delete("/api/employees/{eid}", status_code=204)
def delete_employee(eid: str):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid FROM employees WHERE eid = %s", (eid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Employee not found")
            c.execute("DELETE FROM employees WHERE eid = %s", (eid,))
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
        with cur(conn) as c:
            c.execute("SELECT pid, position FROM positions")
            return c.fetchall()
    finally:
        conn.close()


@app.post("/api/positions", response_model=PositionModel, status_code=201)
def create_position(body: PositionCreate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT pid FROM positions WHERE position = %s", (body.position,))
            if c.fetchone():
                raise HTTPException(status_code=409, detail="Position already exists")
            c.execute("INSERT INTO positions (position) VALUES (%s) RETURNING pid", (body.position,))
            pid = c.fetchone()["pid"]
        conn.commit()
        return {"pid": pid, "position": body.position}
    finally:
        conn.close()


@app.delete("/api/positions/{pid}", status_code=204)
def delete_position(pid: int):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT pid FROM positions WHERE pid = %s", (pid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Position not found")
            c.execute("DELETE FROM positions WHERE pid = %s", (pid,))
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
        with cur(conn) as c:
            c.execute("SELECT eid FROM employees WHERE eid = %s", (eid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Employee not found")
            c.execute("SELECT name_id, eid, name, name_type FROM names WHERE eid = %s", (eid,))
            return c.fetchall()
    finally:
        conn.close()


@app.post("/api/employees/{eid}/names", response_model=NameModel, status_code=201)
def add_name(eid: str, body: NameCreate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid FROM employees WHERE eid = %s", (eid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Employee not found")
            c.execute(
                "INSERT INTO names (eid, name, name_type) VALUES (%s, %s, %s) RETURNING name_id",
                (eid, body.name, body.name_type),
            )
            name_id = c.fetchone()["name_id"]
        conn.commit()
        return {"name_id": name_id, "eid": eid, "name": body.name, "name_type": body.name_type}
    finally:
        conn.close()


@app.put("/api/names/{name_id}", response_model=NameModel)
def update_name(name_id: int, body: NameUpdate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT * FROM names WHERE name_id = %s", (name_id,))
            row = c.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Name not found")
            new_name = body.name if body.name is not None else row["name"]
            new_type = body.name_type if body.name_type is not None else row["name_type"]
            c.execute("UPDATE names SET name = %s, name_type = %s WHERE name_id = %s", (new_name, new_type, name_id))
        conn.commit()
        return {"name_id": name_id, "eid": row["eid"], "name": new_name, "name_type": new_type}
    finally:
        conn.close()


@app.delete("/api/names/{name_id}", status_code=204)
def delete_name(name_id: int):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT name_id FROM names WHERE name_id = %s", (name_id,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Name not found")
            c.execute("DELETE FROM names WHERE name_id = %s", (name_id,))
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
        with cur(conn) as c:
            c.execute(
                """
                SELECT e.eid, e.name, p.pid, p.position, wd.date_worked
                FROM work_dates wd
                JOIN employees e ON wd.eid = e.eid
                JOIN positions p ON wd.pid = p.pid
                WHERE wd.date_worked = %s
                """,
                (date,),
            )
            return c.fetchall()
    finally:
        conn.close()


@app.get("/api/work_dates/{date}/available", response_model=list[Employee])
def get_available_for_date(date: str):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute(
                """
                SELECT e.eid, e.name FROM employees e
                WHERE e.eid NOT IN (
                    SELECT eid FROM work_dates WHERE date_worked = %s
                )
                """,
                (date,),
            )
            return c.fetchall()
    finally:
        conn.close()


@app.post("/api/work_dates", response_model=WorkDateEntry, status_code=201)
def assign_work_date(body: WorkDateAssign):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid FROM employees WHERE eid = %s", (body.eid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Employee not found")
            c.execute("SELECT pid FROM positions WHERE pid = %s", (body.pid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Position not found")
            c.execute(
                """
                INSERT INTO work_dates (eid, pid, date_worked) VALUES (%s, %s, %s)
                ON CONFLICT (eid, date_worked) DO UPDATE SET pid = EXCLUDED.pid
                """,
                (body.eid, body.pid, body.date_worked),
            )
            c.execute(
                """
                SELECT e.eid, e.name, p.pid, p.position, wd.date_worked
                FROM work_dates wd
                JOIN employees e ON wd.eid = e.eid
                JOIN positions p ON wd.pid = p.pid
                WHERE wd.eid = %s AND wd.date_worked = %s
                """,
                (body.eid, body.date_worked),
            )
            row = c.fetchone()
        conn.commit()
        return row
    finally:
        conn.close()


@app.delete("/api/work_dates/{date}/{eid}", status_code=204)
def remove_work_date(date: str, eid: str):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid FROM work_dates WHERE eid = %s AND date_worked = %s", (eid, date))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Work date entry not found")
            c.execute("DELETE FROM work_dates WHERE eid = %s AND date_worked = %s", (eid, date))
        conn.commit()
    finally:
        conn.close()


# ── Roster ────────────────────────────────────────────────────────────────────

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
        with cur(conn) as c:
            c.execute(
                """
                SELECT e.eid, e.name, p.position, r.status
                FROM work_dates wd
                JOIN employees e ON wd.eid = e.eid
                JOIN positions p ON wd.pid = p.pid
                LEFT JOIN roster r ON r.eid = e.eid AND r.date = %s
                WHERE wd.date_worked = %s
                """,
                (date, date),
            )
            return c.fetchall()
    finally:
        conn.close()


@app.put("/api/roster/{date}/{eid}", response_model=RosterEntry)
def upsert_roster_entry(date: str, eid: str, body: RosterUpdate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT eid FROM employees WHERE eid = %s", (eid,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Employee not found")
            c.execute(
                """
                INSERT INTO roster (date, eid, status) VALUES (%s, %s, %s)
                ON CONFLICT (date, eid) DO UPDATE SET status = EXCLUDED.status
                """,
                (date, eid, body.status),
            )
            c.execute(
                """
                SELECT e.eid, e.name, p.position, r.status
                FROM work_dates wd
                JOIN employees e ON wd.eid = e.eid
                JOIN positions p ON wd.pid = p.pid
                JOIN roster r ON r.eid = e.eid AND r.date = %s
                WHERE wd.eid = %s AND wd.date_worked = %s
                """,
                (date, eid, date),
            )
            row = c.fetchone()
        conn.commit()
        return row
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
        with cur(conn) as c:
            c.execute("SELECT date, day_of_week FROM workdates ORDER BY date")
            return c.fetchall()
    finally:
        conn.close()


@app.post("/api/workdates", response_model=WorkDate, status_code=201)
def add_workdate(wd: WorkDate):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT date FROM workdates WHERE date = %s", (wd.date,))
            if c.fetchone():
                raise HTTPException(status_code=409, detail="Date already exists")
            c.execute("INSERT INTO workdates (date, day_of_week) VALUES (%s, %s)", (wd.date, wd.day_of_week))
        conn.commit()
        return {"date": wd.date, "day_of_week": wd.day_of_week}
    finally:
        conn.close()


@app.delete("/api/workdates/{date}", status_code=204)
def delete_workdate(date: str):
    conn = get_db_connection()
    try:
        with cur(conn) as c:
            c.execute("SELECT date FROM workdates WHERE date = %s", (date,))
            if not c.fetchone():
                raise HTTPException(status_code=404, detail="Date not found")
            c.execute("DELETE FROM workdates WHERE date = %s", (date,))
        conn.commit()
    finally:
        conn.close()
