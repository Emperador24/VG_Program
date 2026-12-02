-- Add chuto_maquina_id to asignaciones for Vacuum/Lowboy/Batea + Chuto pairs
ALTER TABLE asignaciones ADD COLUMN chuto_maquina_id INTEGER REFERENCES maquinas(id) ON DELETE SET NULL;
