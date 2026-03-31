import os

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv()


def get_db_connection():
    conn = psycopg2.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
    )
    return conn


def _cur(conn):
    return conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)


def init_db():
    conn = get_db_connection()
    try:
        with _cur(conn) as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS employees (
                    eid TEXT PRIMARY KEY,
                    name TEXT NOT NULL
                )
            """)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS positions (
                    pid SERIAL PRIMARY KEY,
                    position TEXT NOT NULL UNIQUE
                )
            """)
            cur.execute("INSERT INTO positions (position) VALUES ('supervisor') ON CONFLICT DO NOTHING")
            cur.execute("INSERT INTO positions (position) VALUES ('worker') ON CONFLICT DO NOTHING")
            cur.execute("""
                CREATE TABLE IF NOT EXISTS names (
                    name_id SERIAL PRIMARY KEY,
                    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
                    name TEXT NOT NULL,
                    name_type TEXT NOT NULL DEFAULT 'primary'
                )
            """)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS work_dates (
                    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
                    pid INTEGER NOT NULL REFERENCES positions(pid),
                    date_worked TEXT NOT NULL,
                    PRIMARY KEY (eid, date_worked)
                )
            """)
        conn.commit()
    finally:
        conn.close()


def init_roster_db():
    conn = get_db_connection()
    try:
        with _cur(conn) as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS roster (
                    date TEXT NOT NULL,
                    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
                    status TEXT NOT NULL DEFAULT 'working'
                        CHECK(status IN ('working','off','sick','vacation')),
                    PRIMARY KEY (date, eid)
                )
            """)
        conn.commit()
    finally:
        conn.close()


def init_workdates_db():
    conn = get_db_connection()
    try:
        with _cur(conn) as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS workdates (
                    date TEXT PRIMARY KEY,
                    day_of_week TEXT NOT NULL
                )
            """)
        conn.commit()
    finally:
        conn.close()
