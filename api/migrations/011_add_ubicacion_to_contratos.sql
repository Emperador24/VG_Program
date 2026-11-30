-- Add ubicacion_id column to clientes_contratos table if it doesn't exist
ALTER TABLE IF EXISTS clientes_contratos
ADD COLUMN IF NOT EXISTS ubicacion_id INTEGER REFERENCES ubicaciones(id);

-- Make maquina_id nullable since general contracts don't have specific machines
ALTER TABLE IF EXISTS clientes_contratos
ALTER COLUMN maquina_id DROP NOT NULL;

-- Make pricing fields nullable for general contracts
ALTER TABLE IF EXISTS clientes_contratos
ALTER COLUMN monto_hora_dia DROP NOT NULL;

ALTER TABLE IF EXISTS clientes_contratos
ALTER COLUMN monto_hora_noche DROP NOT NULL;

-- Remove the unique constraint that requires maquina_id (if it exists)
ALTER TABLE IF EXISTS clientes_contratos
DROP CONSTRAINT IF EXISTS clientes_contratos_cliente_id_maquina_id_fecha_inicio_key;

-- Add a new constraint that allows multiple contracts per client (if it doesn't exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clientes_contratos_unique_period') THEN
    ALTER TABLE clientes_contratos
    ADD CONSTRAINT clientes_contratos_unique_period
    UNIQUE (cliente_id, fecha_inicio, ubicacion_id);
  END IF;
END $$;
