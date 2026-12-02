-- Ensure Soldador exists as a machine type
-- If it doesn't exist, create it
INSERT INTO maquinas (codigo, tipo, estado)
SELECT 'sol-001', 'Soldador', 'parada'
WHERE NOT EXISTS (SELECT 1 FROM maquinas WHERE LOWER(tipo) = 'soldador');
