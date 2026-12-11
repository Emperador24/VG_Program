# 📋 Plan de Migración: Render PostgreSQL → Neon

**Fecha:** 2026-12-11  
**Objetivo:** Migrar BD a Neon para almacenamiento gratuito permanente (1 GB gratis, sin límite de tiempo)  
**Estado:** Listo para ejecutar

---

## 🔍 **ANÁLISIS DE CONFIGURACIÓN ACTUAL**

### Base de Datos Actual (Render)
```
Cliente: node-postgres (pg v8.11.3)
Conexión: Variables individuales (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)
Pool: Estándar pg con timeout
SSL: rejectUnauthorized: false (producción)
```

### Esquema de BD
- **Tablas:** 15 tablas principales
- **Índices:** 6 índices de performance
- **Migraciones:** 25 archivos SQL ejecutados en orden
- **Datos Críticos:** Nómina, ingresos diarios, gastos, asignaciones de máquinas
- **Usuarios:** Admin + operarios + trabajadores

### Status de Seguridad ✅
- **Migraciones:** SEGURAS - Todas usan `IF NOT EXISTS`, no borran datos
- **Seeds:** IDEMPOTENTES - Admin user se crea solo si no existe
- **Init Script:** TOLERANTE A ERRORES - Continúa si tabla/columna ya existen
- **Producción:** NO HAY DROP/TRUNCATE de datos en ninguna migración

---

## 📊 **DIAGNÓSTICO DE RENDER**

### Configuración Actual
```bash
# .env en api/
DB_HOST=dpg-xxxxxx.postgres.render.com
DB_PORT=5432
DB_NAME=vg_db
DB_USER=vg_db_user
DB_PASSWORD=xxxxxxxxxxxx
```

### Problema Render
- Base de datos se borra cada 90 días en plan gratuito
- Pérdida de datos críticos (nómina, ingresos)
- **Solución:** Neon (1 GB gratis, permanente)

---

## 🚀 **PLAN MIGRACIÓN PASO A PASO**

### **FASE 1: Preparación (Neon)**

#### Paso 1.1 - Crear Cuenta Neon
```
1. Ir a https://neon.tech
2. Sign up con email o GitHub
3. Verificar email
```

#### Paso 1.2 - Crear Proyecto en Neon
```
1. Dashboard → "Create a new project"
2. Nombre: vg-prod
3. Region: us-east (o más cercana)
4. Click "Create project"
5. Esperar 1-2 minutos
```

#### Paso 1.3 - Obtener Connection String
```
En Neon dashboard:
1. Haz click en el proyecto
2. Pestaña "Connection"
3. Selecciona "Node.js" en el dropdown
4. Copia la connection string completa:
   
   postgresql://user:password@host:5432/dbname?sslmode=require
```

**IMPORTANTE:** Guarda esta string de forma segura (no la compartas)

---

### **FASE 2: Backup de Render**

#### Paso 2.1 - Instalar PostgreSQL Tools (si no los tienes)
```bash
# macOS
brew install postgresql

# Windows: Descargar PostgreSQL desde postgresql.org
# Linux: sudo apt-get install postgresql-client
```

#### Paso 2.2 - Hacer Dump de BD en Render
```bash
# REEMPLAZA los valores con tu info de Render:
export RENDER_HOST="dpg-xxxxxx.postgres.render.com"
export RENDER_USER="vg_db_user"
export RENDER_DB="vg_db"
export RENDER_PORT="5432"

# Hacer backup (pedirá contraseña Render)
pg_dump \
  -h $RENDER_HOST \
  -U $RENDER_USER \
  -d $RENDER_DB \
  -p $RENDER_PORT \
  -F c \
  -f vg_backup.dump

# Cuando pida password: Pega tu contraseña de Render y presiona Enter
```

**Resultado:** Archivo `vg_backup.dump` (~5-50 MB)

#### Paso 2.3 - Verificar Backup
```bash
# El archivo debe existir y tener tamaño > 0
ls -lh vg_backup.dump
```

---

### **FASE 3: Restaurar en Neon**

#### Paso 3.1 - Restaurar Dump en Neon
```bash
# REEMPLAZA con tu connection string de Neon:
export NEON_DATABASE_URL="postgresql://neondb_owner:xxx@ep-xxx.us-east-2.neon.tech/neondb?sslmode=require"

# Restaurar backup
pg_restore \
  -d "$NEON_DATABASE_URL" \
  -F c \
  vg_backup.dump
```

**Este proceso:**
- Crea todas las tablas
- Restaura todos los datos (nómina, ingresos, máquinas, etc.)
- Restaura índices y secuencias
- **Tarda:** 2-5 minutos según tamaño

#### Paso 3.2 - Verificar Datos en Neon
```bash
# Conectar a Neon y verificar
psql "$NEON_DATABASE_URL"

# En la consola psql:
\dt              -- Lista todas las tablas
SELECT COUNT(*) FROM usuarios;
SELECT COUNT(*) FROM maquinas;
SELECT COUNT(*) FROM ingresos;
SELECT COUNT(*) FROM pagos_nomina;
\q              -- Salir
```

---

### **FASE 4: Actualizar Aplicación**

#### Paso 4.1 - Actualizar `api/config/database.js`

Este archivo necesita soportar `DATABASE_URL` para Neon.

---

### **FASE 5: Desplegar a Producción (Vercel)**

#### Paso 5.1 - Actualizar Variables en Vercel
```
1. Ir a Vercel → tu proyecto V&G
2. Settings → Environment Variables
3. Agregar o editar:
   DATABASE_URL = postgresql://neondb_owner:xxx@ep-xxx.us-east-2.neon.tech/neondb?sslmode=require
4. Redeploy automático
```

#### Paso 5.2 - Verificar Vercel
```bash
# Ver logs de Vercel:
1. Vercel Dashboard → V&G → Deployments
2. Click en el deployment
3. Click en "Logs"
4. Buscar "[DB]" para confirmar que conectó a Neon

# Esperado:
# [DB] Database initialized successfully
# ✓ Migration executed: 001_initial_schema.sql
# ✓ Migration executed: 002_update_schema.sql
# ... (todas las migraciones)
```

#### Paso 5.3 - Test en Producción
```bash
# Desde tu navegador:
https://tu-deploy.vercel.app/api/db-test

# Esperado:
{"status":"OK","database":"Connected","time":"..."}
```

---

## 💾 **RESPALDOS PERIÓDICOS**

### Script de Backup Automático (opcional pero recomendado)

Crea `backup-script.sh`:
```bash
#!/bin/bash

# Configuración
DATABASE_URL="postgresql://neondb_owner:xxx@ep-xxx.us-east-2.neon.tech/neondb?sslmode=require"
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Crear directorio si no existe
mkdir -p $BACKUP_DIR

# Hacer backup
pg_dump -d "$DATABASE_URL" -F c -f "$BACKUP_DIR/vg_backup_${DATE}.dump"

echo "✅ Backup creado: $BACKUP_DIR/vg_backup_${DATE}.dump"

# Mantener solo últimos 30 backups
find $BACKUP_DIR -name "vg_backup_*.dump" -mtime +30 -delete
```

---

## ✅ **CHECKLIST DE VERIFICACIÓN**

### Antes de Migrar
- [ ] Backup de Render creado (`vg_backup.dump` existe y > 0 KB)
- [ ] Cuenta Neon creada
- [ ] Proyecto creado en Neon
- [ ] Connection string copiado

### Después de Restaurar
- [ ] `psql` se conecta a Neon
- [ ] Tablas listadas: `\dt` muestra 15 tablas
- [ ] Datos restaurados: Contar filas en usuarios, maquinas, ingresos, etc.
- [ ] Admin user existe

### Después de Desplegar
- [ ] `api/config/database.js` actualizado
- [ ] `.env` local tiene DATABASE_URL
- [ ] `npm run dev` conecta sin errores
- [ ] `/api/db-test` retorna OK
- [ ] Vercel tiene variable DATABASE_URL
- [ ] Vercel deploy exitoso

---

## 📞 **COMANDOS RÁPIDOS**

```bash
# Backup de Neon
pg_dump -d "$DATABASE_URL" -F c -f neon_backup.dump

# Restaurar backup
pg_restore -d "$DATABASE_URL" -F c neon_backup.dump

# Conectar a Neon con psql
psql "$DATABASE_URL"
```

---

---

## ✅ **ESTADO: MIGRACIÓN COMPLETADA (11 de Diciembre 2026)**

### **Lo que se ejecutó:**
1. ✅ Proyecto Neon creado: `orange-butterfly-51658976` en región `us-east-2`
2. ✅ Backup de Render completado: `vg_backup.dump` (71 KB)
3. ✅ Restauración en Neon completada: 18 tablas
4. ✅ Código actualizado: `api/config/database.js` soporta `DATABASE_URL`
5. ✅ Documentación actualizada: `.env.example` con nueva variable

### **Tablas restauradas en Neon:**
- usuarios, maquinas, operarios, ubicaciones, clientes
- clientes_contratos, contrato_maquinas, asignaciones
- ingresos, gastos, pagos_nomina, categorias_gasto
- tasa_bcv, trabajadores, whatsapp_mensajes, horas_trabajadas
- configuracion, reportes

### **Próximos pasos inmediatos:**

#### 1. Actualizar `.env` local
```bash
# Reemplazar en api/.env:
DATABASE_URL=postgresql://neondb_owner:npg_ZLmGO3Aax8Bv@ep-rough-frost-bd9qhl9n-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

#### 2. Testear localmente
```bash
cd api
npm run dev

# En otro terminal:
curl http://localhost:3000/api/db-test
# Esperado: {"status":"OK","database":"Connected","time":"..."}
```

#### 3. Actualizar Vercel
```
1. Vercel Dashboard → V&G → Settings → Environment Variables
2. AGREGAR/ACTUALIZAR:
   DATABASE_URL = postgresql://neondb_owner:npg_ZLmGO3Aax8Bv@ep-rough-frost-bd9qhl9n-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
3. Trigger redeploy automático
```

#### 4. Verificar en Producción
```bash
# Desde navegador:
https://tu-deploy.vercel.app/api/db-test

# Esperado: {"status":"OK","database":"Connected","time":"..."}
```

#### 5. Pausa Render (Opcional)
```
1. Ir a https://dashboard.render.com
2. Selecciona tu BD PostgreSQL
3. Click "Suspend" para parar charges
4. Mantén por 7+ días antes de eliminar (recovery option)
```

---

**Estado:** ✅ Migración completada - Esperando actualización de Vercel
