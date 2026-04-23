import sqlite3
import os

def seed():
    db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "employees.db")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS employees (
            eid TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            position TEXT NOT NULL CHECK(position IN ('supervisor', 'worker'))
        )
    """)

    cursor.execute("DELETE FROM employees")

    employees = [
        ("EMP001", "Margaret O'Sullivan", "supervisor"),
        ("EMP002", "Hiroshi Tanaka",      "supervisor"),
        ("EMP003", "Amara Osei",          "supervisor"),
        ("EMP004", "Carlos Reyes",        "supervisor"),
        ("EMP005", "Priya Nair",          "worker"),
        ("EMP006", "James Whitfield",     "worker"),
        ("EMP007", "Fatima Al-Rashid",    "worker"),
        ("EMP008", "Dmitri Volkov",       "worker"),
        ("EMP009", "Yuki Nakamura",       "worker"),
        ("EMP010", "Leilani Kahale",      "worker"),
        ("EMP011", "Marcus Johnson",      "worker"),
        ("EMP012", "Sofia Esposito",      "worker"),
        ("EMP013", "Chen Wei",            "worker"),
        ("EMP014", "Aisha Mensah",        "worker"),
        ("EMP015", "Tomás Herrera",       "worker"),
    ]

    cursor.executemany(
        "INSERT INTO employees (eid, name, position) VALUES (?, ?, ?)",
        employees
    )

    conn.commit()
    conn.close()

    print(f"Seeded {len(employees)} employees successfully.")

if __name__ == "__main__":
    seed()
