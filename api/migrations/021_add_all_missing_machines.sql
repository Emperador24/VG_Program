-- Ensure all required machines exist
INSERT INTO maquinas (codigo, tipo, estado)
VALUES
  ('cam-001', 'Camión', 'parada'),
  ('vac-001', 'Vacuum', 'parada'),
  ('bat-001', 'Batea', 'parada'),
  ('low-001', 'Lowboy', 'parada'),
  ('chu-001', 'Chuto', 'parada'),
  ('tra-001', 'Transporte', 'parada')
ON CONFLICT (codigo) DO NOTHING;
