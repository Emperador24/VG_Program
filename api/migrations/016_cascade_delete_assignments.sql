-- Drop old constraint and recreate with CASCADE for clean deletions
-- This allows deleting a contract and automatically removing related assignments
ALTER TABLE asignaciones
DROP CONSTRAINT asignaciones_contrato_id_fkey,
ADD CONSTRAINT asignaciones_contrato_id_fkey
  FOREIGN KEY (contrato_id) REFERENCES clientes_contratos(id) ON DELETE CASCADE;

-- Same for contrato_maquinas
ALTER TABLE contrato_maquinas
DROP CONSTRAINT IF EXISTS contrato_maquinas_contrato_id_fkey,
ADD CONSTRAINT contrato_maquinas_contrato_id_fkey
  FOREIGN KEY (contrato_id) REFERENCES clientes_contratos(id) ON DELETE CASCADE;

-- Same for ingresos
ALTER TABLE ingresos
DROP CONSTRAINT IF EXISTS ingresos_contrato_id_fkey,
ADD CONSTRAINT ingresos_contrato_id_fkey
  FOREIGN KEY (contrato_id) REFERENCES clientes_contratos(id) ON DELETE CASCADE;
