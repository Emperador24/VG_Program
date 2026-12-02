-- Add payment type and hourly rates to contrato_maquinas
ALTER TABLE contrato_maquinas
ADD COLUMN IF NOT EXISTS tipo_pago VARCHAR(20) DEFAULT 'diario',
ADD COLUMN IF NOT EXISTS tarifa_hora_dia NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS tarifa_hora_noche NUMERIC(10,2);

-- tipo_pago can be: 'diario' or 'horario'
-- If 'diario': use tarifa_diaria
-- If 'horario': use tarifa_hora_dia and tarifa_hora_noche
