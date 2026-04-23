-- Drop existing tables (order matters for FK constraints)
DROP TABLE IF EXISTS roster;
DROP TABLE IF EXISTS work_dates;
DROP TABLE IF EXISTS names;
DROP TABLE IF EXISTS workdates;
DROP TABLE IF EXISTS positions;
DROP TABLE IF EXISTS employees;

-- employees
CREATE TABLE employees (eid TEXT PRIMARY KEY, name TEXT NOT NULL);

-- positions
CREATE TABLE positions (
    pid SERIAL PRIMARY KEY,
    position TEXT NOT NULL UNIQUE
);

-- names
CREATE TABLE names (
    name_id SERIAL PRIMARY KEY,
    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
    name TEXT NOT NULL,
    name_type TEXT NOT NULL DEFAULT 'primary'
);

-- work_dates
CREATE TABLE work_dates (
    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
    pid INTEGER NOT NULL REFERENCES positions(pid),
    date_worked TEXT NOT NULL,
    PRIMARY KEY (eid, date_worked)
);

-- roster
CREATE TABLE roster (
    date TEXT NOT NULL,
    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'working' CHECK(status IN ('working','off','sick','vacation')),
    PRIMARY KEY (date, eid)
);

-- workdates (sidebar)
CREATE TABLE workdates (date TEXT PRIMARY KEY, day_of_week TEXT NOT NULL);

-- Seed positions
INSERT INTO positions (pid, position) VALUES (1, 'supervisor');
INSERT INTO positions (pid, position) VALUES (2, 'worker');
SELECT setval('positions_pid_seq', 2);

-- Seed employees
INSERT INTO employees (eid, name) VALUES ('EMP001', 'Margaret O''Sullivan');
INSERT INTO employees (eid, name) VALUES ('EMP002', 'Hiroshi Tanaka');
INSERT INTO employees (eid, name) VALUES ('EMP003', 'Amara Osei');
INSERT INTO employees (eid, name) VALUES ('EMP004', 'Carlos Reyes');
INSERT INTO employees (eid, name) VALUES ('EMP005', 'Priya Nair');
INSERT INTO employees (eid, name) VALUES ('EMP006', 'James Whitfield');
INSERT INTO employees (eid, name) VALUES ('EMP007', 'Fatima Al-Rashid');
INSERT INTO employees (eid, name) VALUES ('EMP008', 'Dmitri Volkov');
INSERT INTO employees (eid, name) VALUES ('EMP009', 'Yuki Nakamura');
INSERT INTO employees (eid, name) VALUES ('EMP010', 'Leilani Kahale');
INSERT INTO employees (eid, name) VALUES ('EMP011', 'Marcus Johnson');
INSERT INTO employees (eid, name) VALUES ('EMP012', 'Sofia Esposito');
INSERT INTO employees (eid, name) VALUES ('EMP013', 'Chen Wei');
INSERT INTO employees (eid, name) VALUES ('EMP014', 'Aisha Mensah');
INSERT INTO employees (eid, name) VALUES ('EMP015', 'Tomás Herrera');
INSERT INTO employees (eid, name) VALUES ('E001', 'Alice Smith');
INSERT INTO employees (eid, name) VALUES ('E002', 'Bob Jones');
INSERT INTO employees (eid, name) VALUES ('E010', 'Dave');
INSERT INTO employees (eid, name) VALUES ('E011', 'Eve');
INSERT INTO employees (eid, name) VALUES ('E020', 'Frank');
INSERT INTO employees (eid, name) VALUES ('E021', 'Grace');
INSERT INTO employees (eid, name) VALUES ('E022', 'Hank');
INSERT INTO employees (eid, name) VALUES ('E030', 'Iris');
INSERT INTO employees (eid, name) VALUES ('E040', 'Jack Updated');

-- Seed names
INSERT INTO names (name_id, eid, name, name_type) VALUES (1, 'EMP001', 'Margaret O''Sullivan', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (2, 'EMP002', 'Hiroshi Tanaka', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (3, 'EMP003', 'Amara Osei', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (4, 'EMP004', 'Carlos Reyes', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (5, 'EMP005', 'Priya Nair', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (6, 'EMP006', 'James Whitfield', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (7, 'EMP007', 'Fatima Al-Rashid', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (8, 'EMP008', 'Dmitri Volkov', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (9, 'EMP009', 'Yuki Nakamura', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (10, 'EMP010', 'Leilani Kahale', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (11, 'EMP011', 'Marcus Johnson', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (12, 'EMP012', 'Sofia Esposito', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (13, 'EMP013', 'Chen Wei', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (14, 'EMP014', 'Aisha Mensah', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (15, 'EMP015', 'Tomás Herrera', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (16, 'E001', 'Alice Smith', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (17, 'E002', 'Bob Jones', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (18, 'E010', 'Dave', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (19, 'E011', 'Eve', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (20, 'E020', 'Frank', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (21, 'E021', 'Grace', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (22, 'E022', 'Hank', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (23, 'E030', 'Iris', 'primary');
INSERT INTO names (name_id, eid, name, name_type) VALUES (24, 'E040', 'Jack Updated', 'primary');
SELECT setval('names_name_id_seq', 24);

-- Seed work_dates
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP001', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP002', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP003', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP004', 1, '03302026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP005', 2, '03302026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP006', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP007', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP008', 2, '03302026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP009', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP010', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP011', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP012', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP013', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP014', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('EMP015', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E001', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E002', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E010', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E011', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E020', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E021', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E022', 1, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E030', 2, '03312026');
INSERT INTO work_dates (eid, pid, date_worked) VALUES ('E040', 1, '03312026');

-- Seed workdates (sidebar)
INSERT INTO workdates (date, day_of_week) VALUES ('03312026', 'Tuesday');
INSERT INTO workdates (date, day_of_week) VALUES ('03302026', 'Monday');