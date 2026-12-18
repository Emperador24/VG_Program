-- Migration 029: Fix categorias_gasto to match frontend expectations

-- Update existing categories to match Gastos.jsx SUBCATEGORIAS_MAP
UPDATE categorias_gasto SET nombre = 'Combustible', tipo = 'operativo' WHERE id = 1;
UPDATE categorias_gasto SET nombre = 'Aceites y Lubricantes', tipo = 'operativo' WHERE id = 2;
UPDATE categorias_gasto SET nombre = 'Repuestos y Mantenimiento', tipo = 'mantenimiento' WHERE id = 3;
UPDATE categorias_gasto SET nombre = 'Comidas', tipo = 'operativo' WHERE id = 4;
UPDATE categorias_gasto SET nombre = 'Hospedaje', tipo = 'operativo' WHERE id = 5;
UPDATE categorias_gasto SET nombre = 'P2P', tipo = 'administrativo' WHERE id = 6;
UPDATE categorias_gasto SET nombre = 'Alquiler', tipo = 'administrativo' WHERE id = 7;
UPDATE categorias_gasto SET nombre = 'Préstamo', tipo = 'administrativo' WHERE id = 8;
UPDATE categorias_gasto SET nombre = 'Gastos Diarios', tipo = 'operativo' WHERE id = 9;
UPDATE categorias_gasto SET nombre = 'Pagos Créditos', tipo = 'administrativo' WHERE id = 10;

-- Delete categories beyond 10
DELETE FROM categorias_gasto WHERE id > 10;
