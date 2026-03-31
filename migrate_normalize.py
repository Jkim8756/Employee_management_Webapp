import sqlite3, os

DB_PATH = os.path.join(os.path.dirname(__file__), "employees.db")
conn = sqlite3.connect(DB_PATH)
conn.execute("PRAGMA foreign_keys = OFF")

# Read existing data
employees = conn.execute("SELECT eid, name, position, date_worked FROM employees").fetchall()

# Create positions table
conn.execute("""
    CREATE TABLE IF NOT EXISTS positions (
        pid INTEGER PRIMARY KEY AUTOINCREMENT,
        position TEXT NOT NULL UNIQUE
    )
""")
conn.execute("INSERT OR IGNORE INTO positions (position) VALUES ('supervisor')")
conn.execute("INSERT OR IGNORE INTO positions (position) VALUES ('worker')")

# Create names table
conn.execute("""
    CREATE TABLE IF NOT EXISTS names (
        name_id INTEGER PRIMARY KEY AUTOINCREMENT,
        eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
        name TEXT NOT NULL,
        name_type TEXT NOT NULL DEFAULT 'primary'
    )
""")

# Create work_dates table
conn.execute("""
    CREATE TABLE IF NOT EXISTS work_dates (
        eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
        pid INTEGER NOT NULL REFERENCES positions(pid),
        date_worked TEXT NOT NULL,
        PRIMARY KEY (eid, date_worked)
    )
""")

# Recreate employees without position and date_worked
conn.execute("ALTER TABLE employees RENAME TO employees_old")
conn.execute("""
    CREATE TABLE employees (
        eid TEXT PRIMARY KEY,
        name TEXT NOT NULL
    )
""")
conn.execute("INSERT INTO employees (eid, name) SELECT eid, name FROM employees_old")

# Migrate names from existing employees
for eid, name, position, date_worked in employees:
    conn.execute("INSERT INTO names (eid, name, name_type) VALUES (?, ?, 'primary')", (eid, name))

# Migrate work_dates from existing employees
for eid, name, position, date_worked in employees:
    if date_worked:
        parts = date_worked.split('/')
        if len(parts) == 3:
            mmddyyyy = parts[0].zfill(2) + parts[1].zfill(2) + parts[2]
            pid = conn.execute("SELECT pid FROM positions WHERE position = ?", (position,)).fetchone()
            if pid:
                conn.execute(
                    "INSERT OR IGNORE INTO work_dates (eid, pid, date_worked) VALUES (?, ?, ?)",
                    (eid, pid[0], mmddyyyy)
                )

conn.execute("DROP TABLE employees_old")
conn.execute("PRAGMA foreign_keys = ON")
conn.commit()
conn.close()
print("Migration complete")
