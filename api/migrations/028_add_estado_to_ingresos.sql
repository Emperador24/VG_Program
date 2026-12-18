-- Migration 028: Add estado column to ingresos for consistency with gastos

-- Add estado column if it doesn't exist
ALTER TABLE ingresos
ADD COLUMN IF NOT EXISTS estado VARCHAR(50) DEFAULT 'registrado';

-- Migrate data from estado_cobro to estado
UPDATE ingresos
SET estado = CASE
  WHEN estado_cobro = 'cobrado' THEN 'registrado'
  WHEN estado_cobro = 'parcial' THEN 'parcial'
  WHEN estado_cobro IS NULL THEN 'registrado'
  ELSE 'registrado'
END
WHERE estado = 'registrado' OR estado IS NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_ingresos_estado ON ingresos(estado);
