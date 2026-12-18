-- Migration 029: Fix categorias_gasto to match frontend expectations

-- Delete old categories
DELETE FROM categorias_gasto;

-- Insert correct categories that match Gastos.jsx SUBCATEGORIAS_MAP
INSERT INTO categorias_gasto (id, nombre, tipo) VALUES
(1, 'Combustible', 'operativo'),
(2, 'Aceites y Lubricantes', 'operativo'),
(3, 'Repuestos y Mantenimiento', 'mantenimiento'),
(4, 'Comidas', 'operativo'),
(5, 'Hospedaje', 'operativo'),
(6, 'P2P', 'administrativo'),
(7, 'Alquiler', 'administrativo'),
(8, 'Préstamo', 'administrativo'),
(9, 'Gastos Diarios', 'operativo'),
(10, 'Pagos Créditos', 'administrativo');

-- Reset sequence
SELECT setval('categorias_gasto_id_seq', 10);
