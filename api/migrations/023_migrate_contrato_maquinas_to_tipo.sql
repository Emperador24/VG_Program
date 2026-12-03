-- Migration 023: Migrate contrato_maquinas from maquina_id to tipo
-- This fixes the issue where only the first machine of a type appears in contracts

-- Step 1: Add tipo column to contrato_maquinas
ALTER TABLE contrato_maquinas
ADD COLUMN IF NOT EXISTS tipo VARCHAR(100);

-- Step 2: Backfill tipo from existing maquina_id values
UPDATE contrato_maquinas cm
SET tipo = m.tipo
FROM maquinas m
WHERE cm.maquina_id = m.id AND cm.tipo IS NULL;

-- Step 3: Update the UNIQUE constraint to use (contrato_id, tipo) instead of (contrato_id, maquina_id)
-- First, drop the old unique constraint
ALTER TABLE contrato_maquinas
DROP CONSTRAINT IF EXISTS contrato_maquinas_contrato_id_maquina_id_key;

-- Step 4: Add new unique constraint on (contrato_id, tipo)
ALTER TABLE contrato_maquinas
ADD CONSTRAINT contrato_maquinas_contrato_id_tipo_key UNIQUE (contrato_id, tipo);

-- Step 5: Drop the foreign key to maquinas
ALTER TABLE contrato_maquinas
DROP CONSTRAINT IF EXISTS contrato_maquinas_maquina_id_fkey;

-- Step 6: Make maquina_id nullable (instead of dropping immediately for rollback safety)
ALTER TABLE contrato_maquinas
ALTER COLUMN maquina_id DROP NOT NULL;

-- Step 7: Drop the index on maquina_id as it's no longer needed
DROP INDEX IF EXISTS idx_contrato_maquinas_maquina;

-- Step 8: Create index on tipo for better query performance
CREATE INDEX IF NOT EXISTS idx_contrato_maquinas_tipo ON contrato_maquinas(tipo);
