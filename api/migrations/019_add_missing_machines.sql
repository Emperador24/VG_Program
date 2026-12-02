-- Add missing machine types if they don't exist
INSERT INTO maquinas (codigo, tipo, estado)
VALUES
  ('cam-001', 'camión', 'parada'),
  ('sol-001', 'soldador', 'parada'),
  ('bat-001', 'batea', 'parada'),
  ('low-001', 'lowboy', 'parada'),
  ('chu-001', 'chuto', 'parada')
ON CONFLICT (codigo) DO NOTHING;
