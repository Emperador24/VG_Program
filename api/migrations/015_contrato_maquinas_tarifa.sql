-- Create table to store contract-specific machinery rates
-- This allows each machine to have a different daily rate per contract
CREATE TABLE IF NOT EXISTS contrato_maquinas (
    id SERIAL PRIMARY KEY,
    contrato_id INTEGER NOT NULL,
    maquina_id INTEGER NOT NULL,
    tarifa_diaria NUMERIC(10, 2) NOT NULL DEFAULT 0,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contrato_id) REFERENCES clientes_contratos(id) ON DELETE CASCADE,
    FOREIGN KEY (maquina_id) REFERENCES maquinas(id) ON DELETE CASCADE,
    UNIQUE(contrato_id, maquina_id)
);

-- Index for quick lookups
CREATE INDEX IF NOT EXISTS idx_contrato_maquinas_contrato ON contrato_maquinas(contrato_id);
CREATE INDEX IF NOT EXISTS idx_contrato_maquinas_maquina ON contrato_maquinas(maquina_id);
