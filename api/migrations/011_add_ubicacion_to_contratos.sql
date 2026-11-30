-- Add ubicacion_id column to clientes_contratos table
ALTER TABLE clientes_contratos
ADD COLUMN ubicacion_id INTEGER REFERENCES ubicaciones(id);

-- Make maquina_id nullable since general contracts don't have specific machines
ALTER TABLE clientes_contratos
ALTER COLUMN maquina_id DROP NOT NULL;

-- Make pricing fields nullable for general contracts
ALTER TABLE clientes_contratos
ALTER COLUMN monto_hora_dia DROP NOT NULL;

ALTER TABLE clientes_contratos
ALTER COLUMN monto_hora_noche DROP NOT NULL;

-- Remove the unique constraint that requires maquina_id
ALTER TABLE clientes_contratos
DROP CONSTRAINT clientes_contratos_cliente_id_maquina_id_fecha_inicio_key;

-- Add a new constraint that allows multiple contracts per client
ALTER TABLE clientes_contratos
ADD CONSTRAINT clientes_contratos_unique_period
UNIQUE (cliente_id, fecha_inicio, ubicacion_id);
