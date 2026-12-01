-- Add contrato_id column to ingresos table to link income records to specific contracts
-- This allows JOIN with clientes_contratos to get fecha_inicio and fecha_fin for display
ALTER TABLE IF EXISTS ingresos
ADD COLUMN IF NOT EXISTS contrato_id INTEGER REFERENCES clientes_contratos(id);

-- Create index for performance when filtering or joining by contract
CREATE INDEX IF NOT EXISTS idx_ingresos_contrato ON ingresos(contrato_id);
