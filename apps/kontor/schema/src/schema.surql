-- Spike: one table without auth, to see a write sync between clients.
DEFINE TABLE project SCHEMAFULL
PERMISSIONS FOR select, create, update, delete FULL;

DEFINE FIELD title ON TABLE project TYPE string;
DEFINE FIELD created_at ON TABLE project TYPE datetime VALUE time::now();
