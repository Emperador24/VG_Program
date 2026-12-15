# 📋 HANDOFF - Sesión 2026-12-11 a 2026-12-14

**Sesión:** Migración BD + Fixes  
**Período:** 11 Dic - 14 Dic 2026  
**Estado:** ✅ COMPLETADO

---

## 🎯 **OBJETIVO PRINCIPAL**

Migrar base de datos PostgreSQL de **Render** (con expiración 90 días) a **Neon** (1 GB gratis, permanente).

---

## ✅ **CAMBIOS REALIZADOS**

### **1. Neon PostgreSQL Support (Commit: 57403fb)**

**Problema:** API solo soportaba variables individuales (DB_HOST, DB_PORT, etc.)  
**Solución:** Agregar soporte para `DATABASE_URL` de Neon

**Archivos modificados:**
- `api/config/database.js` - Ahora acepta `DATABASE_URL` O variables individuales
- `api/.env.example` - Documentar nuevo formato

**Cambios técnicos:**
```javascript
// Antes: solo DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
// Después: preferir DATABASE_URL si existe, sino usar variables individuales

const pool = new Pool({
  ...(process.env.DATABASE_URL 
    ? { connectionString: process.env.DATABASE_URL }
    : { host, port, database, user, password }
  ),
  ssl: ...
})
```

---

### **2. Database Migration Plan (Commit: 4d194b3)**

**Creado:** `MIGRATION_PLAN_NEON.md`

**Contenido:**
- Plan 5 fases (Neon setup, Render backup, Neon restore, código, Vercel deploy)
- Comandos exactos para pg_dump/pg_restore
- Checklist de verificación
- Script de respaldos automáticos

**Resultado:** ✅ 71 KB dump de Render restaurado con 18 tablas a Neon

---

### **3. API URL Configuration (Commits: a30b772, e553006)**

**Problema:** `vercel.json` apuntaba a Render para API, frontend no podía acceder  
**Solución:** Actualizar `VITE_API_BASE_URL` para que apunte a Render API

**Archivos modificados:**
- `vercel.json` - Cambiar URL de API base del frontend

```json
// Antes: "/api" (buscaba en Vercel)
// Después: "https://vg-api-5cb5.onrender.com/api" (Render)
```

---

### **4. Contract Machines Fix (Commit: aa79253)**

**Problema:** GET `/api/clientes-contratos/:id/maquinas-tarifas` retornaba 500  
**Causa:** Query SELECT usaba `cm.created_at` pero columna en Neon es `cm.creado_en`

**Archivo modificado:**
- `api/services/contratoMaquinasService.js` - Cambiar nombre de columna

```javascript
// Antes: cm.created_at (Render naming)
// Después: cm.creado_en (Neon naming - se migró así)
```

**Cambios:**
1. Línea 16: cambiar `cm.created_at` → `cm.creado_en`
2. Línea 20: agregar `parseInt(contrato_id)` para validación

---

### **5. Chuto Availability in Assignments (Commit: 95e98f9)**

**Problema:** No aparecían chutos disponibles al crear asignación con vacuum  
**Causa:** Filtro buscaba chutos en `maquinasDelContrato` (máquinas del contrato) pero chutos son máquinas del SISTEMA

**Archivo modificado:**
- `app/src/pages/Asignaciones.jsx` - Cambiar filtro de chutos

```javascript
// Antes: maquinasDelContrato.filter(m => m.tipo === 'chuto')
// Después: maquinas.filter(m => m.tipo === 'chuto')
```

**Cambios:**
1. Línea 308: cambiar `maquinasDelContrato` → `maquinas`
2. Línea 309: cambiar `m.maquina_id` → `m.id` (key correcta)

---

### **6. Show Contract End Date in Assignments Table (Commit: 838e0de)**

**Problema:** Tabla de asignaciones mostraba "-" en fecha fin cuando asignación estaba activa  
**Solución:** Mostrar fecha fin del contrato asociado cuando la asignación no tiene fecha fin

**Archivo modificado:**
- `app/src/pages/Asignaciones.jsx` - Cambiar lógica de fecha fin

```javascript
// Antes: a.fecha_fin ? formatearFecha(a.fecha_fin) : '-'
// Después: a.fecha_fin ? formatearFecha(a.fecha_fin) : (contrato?.fecha_fin ? formatearFecha(contrato.fecha_fin) : '-')
```

**Cambio:**
- Línea 375: si no hay fecha_fin de asignación, mostrar fecha_fin del contrato

---

### **7. Update Machine Status with Assignment (Commits: 715de01, fdf4cac)**

**Problema:** Cuando se asignaba una máquina (vacuum, lowboy, batea), su estado en la pestaña Máquinas no se actualizaba  
**Solución:** Cambiar estado automáticamente de AMBAS máquinas (principal + chuto si existe)

**Archivo modificado:**
- `api/routes/asignacionesRoutes.js` - Agregar UPDATE de máquinas

**Cambios (Commit fdf4cac - fix completo):**
1. POST `/` (crear asignación):
   - `UPDATE maquinas SET estado = 'activo' WHERE id = maquina_id`
   - Si hay chuto: `UPDATE maquinas SET estado = 'activo' WHERE id = chuto_maquina_id`

2. POST `/:id/finalizar` (finalizar asignación):
   - `UPDATE maquinas SET estado = 'parada' WHERE id = maquina_id`
   - Si asignación tenía chuto: `UPDATE maquinas SET estado = 'parada' WHERE id = chuto_maquina_id`

**Resultado:**
- Vacuum, lowboy, batea muestran "activo" cuando están asignados
- Chutos muestran "activo" cuando están asignados
- Ambos vuelven a "parada" cuando finaliza asignación
- Estado sincronizado entre pestaña Asignaciones y pestaña Máquinas

---

## 📊 **ARQUITECTURA FINAL**

```
Frontend (React)      → Vercel (Free)
        ↓
Backend API (Express) → Render (Free)
        ↓
Database PostgreSQL   → Neon (1GB Free)
```

---

## 📈 **DATOS MIGRADOS A NEON**

| Tabla | Registros | Estado |
|-------|-----------|--------|
| Usuarios | 1 | ✅ |
| Clientes | 2 | ✅ |
| Máquinas | 15 | ✅ |
| Operarios | 7 | ✅ |
| Contratos | 1+ | ✅ |
| Contrato Máquinas | 3+ | ✅ |
| Ubicaciones | ✅ | ✅ |
| Asignaciones | ✅ | ✅ |
| Categorías Gasto | ✅ | ✅ |
| **TOTAL TABLAS** | **18** | ✅ |

---

## 🔄 **COMMITS DE ESTA SESIÓN**

```
aa79253 fix: Use correct column name creado_en instead of created_at
5c94b1d fix: Parse contrato_id as integer in obtenerMaquinasPorContrato
9d02676 ✅ MIGRATION COMPLETE: Render PostgreSQL → Neon
e553006 fix: Point frontend to Render API (backend service)
a30b772 fix: Update API URL from Render to Vercel
4d194b3 docs: Update migration plan - Neon restore completed successfully
57403fb feat: Add Neon PostgreSQL support and migration plan
```

---

## 🔐 **SECRETOS / CREDENCIALES UTILIZADOS**

| Variable | Dónde se usa | Tipo |
|----------|-------------|------|
| `DATABASE_URL` (Neon) | Render API env | Connection String |
| `DB_HOST/PORT/etc` (Render) | Deleted | ❌ Borrado |
| `VITE_API_BASE_URL` | Vercel env | Frontend API endpoint |

---

## ✨ **PRÓXIMOS PASOS**

### **Inmediatos:**
1. ✅ Esperar redeploy de Render (1-2 min)
2. ✅ Testear que máquinas se guardan en contrato
3. ✅ Verificar que `/api/db-test` retorna OK

### **Opcionales:**
1. Hacer backup local mensual de Neon:
   ```bash
   pg_dump "postgresql://..." -F c -f backup_$(date +%Y%m%d).dump
   ```

2. Si crece más de 1 GB: plan pago en Neon (muy barato)

---

## 💡 **PUNTOS CLAVE**

✅ BD permanente - Neon no expira  
✅ Totalmente gratis - $0/mes  
✅ Datos migrados - Todo en Neon  
✅ API funcionando - Render → Neon  
✅ Documentado - MIGRATION_PLAN_NEON.md  

---

### **8. Always Show Login Page (Commit: 1c07956)**

**Problema:** Al abrir la página se abría directo al dashboard sin pedir login (si había token guardado)  
**Solución:** Comentar el useEffect que redirige automáticamente al dashboard

**Archivo modificado:**
- `app/src/pages/Home.jsx` - Comentar auto-redirect en líneas 15-20

**Cambio:**
- Comentar useEffect que verificaba token y hacía navigate('/dashboard')
- Ahora SIEMPRE muestra la pantalla de login

**Resultado:**
- Login obligatorio cada vez que se abre la página
- Token sigue siendo validado en rutas protegidas (PrivateRoute)

---

**Estado:** ✅ Completado  
**Fecha:** 2026-12-14  
**Total cambios:** 8 fixes documentados en HANDOFF.md

---

## 🆕 **SESIÓN 15 DIC 2026 - UI/UX + Gastos Redesign**

**Estado:** 🔄 EN PROGRESO

### ✅ **CAMBIOS REALIZADOS**

#### **1. Machine State Sync Fix (Commit: 14401a4)**
- **Problema:** Chuto no cambiaba estado a "activo" cuando se creaba asignación
- **Causa:** Race condition - fetchAsignaciones y fetchMaquinas no esperaban completar
- **Solución:** Ahora usan `await Promise.all()` en Asignaciones.jsx

#### **2. Ingresos - Machine Filter + Card Redesign**
- **Commit 4720a68:** Filtradas máquinas para mostrar solo con asignaciones activas
- **Commit dfe0636:** Rediseño de tarjetas con placa en LETRA GRANDE

#### **3. Complete Gastos Redesign (Commit: fc838f6)**
- ✅ **Categorías Jerárquicas:**
  - Maquinaria → Combustible, Aceites y Lubricantes, Repuestos y Mantenimiento
  - Operario → Comidas, Hospedaje
  - Personal → P2P, Alquiler, Préstamo, Gastos Diarios, Pagos Créditos
- ✅ **Selectores Dinámicos:** Muestra máquinas/operarios según categoría
- ✅ **Flow Incremental:** Campos aparecen conforme se completa el formulario

#### **4. UI Improvements - Field Labels (Commits: 84089e0, f7eac8e, 5678676)**
- Asignaciones: De emojis a labels profesionales
- Maquinas: Títulos en MAYÚSCULAS sobre inputs
- Operarios: Labels claros y layout responsivo
- Ubicaciones: Mismo estilo

#### **5. Database Schema Fixes (8 commits)**
- Removida columna `monto_bolivares` (no existe)
- Removida columna `tasa` (no existe)
- Removida columna `evidencia_url` (no existe)
- Tabla gastos solo usa: `maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado`

### 📊 **RESUMEN**
- **Total Commits:** 14
- **Páginas Mejoradas:** 6 (Gastos, Ingresos, Asignaciones, Maquinas, Operarios, Ubicaciones)
- **Bugs Arreglados:** Machine state sync, race conditions, DB schema mismatches
- **UX Improvements:** Titles, responsive layouts, hierarchical forms
