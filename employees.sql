CREATE TABLE IF NOT EXISTS employees (
    eid TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    position TEXT NOT NULL CHECK (position IN ('supervisor', 'worker'))
);

INSERT INTO employees (eid, name, position) VALUES ('EMP001', 'Margaret O''Sullivan', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('EMP002', 'Hiroshi Tanaka', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('EMP003', 'Amara Osei', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('EMP004', 'Carlos Reyes', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('EMP005', 'Priya Nair', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP006', 'James Whitfield', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP007', 'Fatima Al-Rashid', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP008', 'Dmitri Volkov', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP009', 'Yuki Nakamura', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP010', 'Leilani Kahale', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP011', 'Marcus Johnson', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP012', 'Sofia Esposito', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP013', 'Chen Wei', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP014', 'Aisha Mensah', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('EMP015', 'Tomás Herrera', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('E001', 'Alice Smith', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('E002', 'Bob Jones', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('E010', 'Dave', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('E011', 'Eve', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('E020', 'Frank', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('E021', 'Grace', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('E022', 'Hank', 'supervisor');
INSERT INTO employees (eid, name, position) VALUES ('E030', 'Iris', 'worker');
INSERT INTO employees (eid, name, position) VALUES ('E040', 'Jack Updated', 'supervisor');