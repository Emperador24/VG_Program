-- Ensure all required machines exist - idempotent
-- Only adds if not already present
INSERT INTO maquinas (codigo, tipo, estado)
VALUES
  ('vac-001', 'vacuum', 'parada'),
  ('bat-001', 'batea', 'parada'),
  ('low-001', 'lowboy', 'parada'),
  ('cam-001', 'camión', 'parada'),
  ('tra-001', 'transporte', 'parada'),
  ('chu-001', 'chuto', 'parada'),
  ('sol-001', 'soldador', 'parada')
ON CONFLICT (codigo) DO NOTHING;
