-- Populate contrato_id in existing asignaciones by matching ubicacion_id and date range with contracts
-- This fills NULL contrato_id values for historical data
UPDATE asignaciones a
SET contrato_id = cc.id
FROM clientes_contratos cc
WHERE a.contrato_id IS NULL
  AND a.ubicacion_id = cc.ubicacion_id
  AND a.fecha_inicio >= cc.fecha_inicio
  AND (a.fecha_inicio <= cc.fecha_fin OR cc.fecha_fin IS NULL);
