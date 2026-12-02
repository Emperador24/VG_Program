-- Clear all example income records
DELETE FROM ingresos;

-- Reset sequence if needed
ALTER SEQUENCE ingresos_id_seq RESTART WITH 1;
