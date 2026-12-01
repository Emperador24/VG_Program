-- Add ayudante_id column to asignaciones table
-- Allows tracking of helper/assistant on equipment assignments
ALTER TABLE IF EXISTS asignaciones
ADD COLUMN IF NOT EXISTS ayudante_id INTEGER REFERENCES operarios(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_asignaciones_ayudante ON asignaciones(ayudante_id);
