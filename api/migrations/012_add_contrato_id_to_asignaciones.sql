-- Add contrato_id to asignaciones table to link assignments to specific contracts
ALTER TABLE IF EXISTS asignaciones
ADD COLUMN IF NOT EXISTS contrato_id INTEGER REFERENCES clientes_contratos(id);

-- Create index for performance when filtering by contract
CREATE INDEX IF NOT EXISTS idx_asignaciones_contrato ON asignaciones(contrato_id);
