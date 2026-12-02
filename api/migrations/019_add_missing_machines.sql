-- Add Soldador as separate machine type
INSERT INTO maquinas (codigo, tipo, estado)
VALUES ('sol-001', 'Soldador', 'parada')
ON CONFLICT (codigo) DO NOTHING;
