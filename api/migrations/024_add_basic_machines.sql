-- Add basic machines if they don't exist
INSERT INTO maquinas (codigo, tipo, estado)
VALUES
  ('VAC-001', 'vacuum', 'parada'),
  ('BAT-001', 'batea', 'parada'),
  ('LOW-001', 'lowboy', 'parada'),
  ('CAM-001', 'camión', 'parada'),
  ('TRA-001', 'transporte', 'parada'),
  ('CHU-001', 'chuto', 'parada'),
  ('SOL-001', 'soldador', 'parada')
ON CONFLICT (codigo) DO NOTHING;
