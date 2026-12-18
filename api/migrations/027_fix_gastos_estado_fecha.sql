-- Migration 027: Fix gastos/ingresos estado issues for KPI calculations

-- Update all pending gastos to aprobado (they should be counted in KPIs)
UPDATE gastos
SET estado = 'aprobado'
WHERE estado = 'pendiente'
AND fecha IS NOT NULL;

-- Update all pending ingresos to registrado
UPDATE ingresos
SET estado = 'registrado'
WHERE estado IS NULL
OR estado = 'pendiente'
OR estado = 'cobrado'
OR estado = 'parcial';

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_gastos_fecha_estado ON gastos(fecha DESC, estado);
CREATE INDEX IF NOT EXISTS idx_ingresos_fecha_estado ON ingresos(fecha DESC, estado);
