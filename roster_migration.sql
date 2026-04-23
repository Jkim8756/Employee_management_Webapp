CREATE TABLE IF NOT EXISTS roster (
    date TEXT NOT NULL,
    eid TEXT NOT NULL REFERENCES employees(eid) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'working' CHECK(status IN ('working', 'off', 'sick', 'vacation')),
    PRIMARY KEY (date, eid)
);
