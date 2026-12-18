-- Add estado column to gastos table if it doesn't exist
ALTER TABLE gastos 
ADD COLUMN IF NOT EXISTS estado VARCHAR(50) DEFAULT 'aprobado';

-- Add estado column to ingresos table if it doesn't exist
ALTER TABLE ingresos 
ADD COLUMN IF NOT EXISTS estado VARCHAR(50) DEFAULT 'registrado';

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_gastos_estado ON gastos(estado);
CREATE INDEX IF NOT EXISTS idx_ingresos_estado ON ingresos(estado);
