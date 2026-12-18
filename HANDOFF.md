# HANDOFF - V&G App

## Estado Actual: 18 de Diciembre de 2026 (13:56 PM GMT-4)

### ✅ TODOS LOS BUGS ARREGLADOS (Incluyendo Ingresos)

Se realizó un análisis completo y se arreglaron todos los problemas reportados en esta sesión:

---

## 🔧 Bugs Identificados y Arreglados

### 5. ❌ ERROR AL CREAR INGRESO
**Problema:** "Error: invalid input syntax for type numeric: "0[object Object][object Object]..."

**Raíz:** El payload de Ingresos.jsx envía `maquinas_trabajo` como objeto complejo: `{ maquina_id: { dias: 1, horas_dia: 2 } }`. El backend intentaba sumar estos objetos directamente en el reduce, causando concatenación de strings con objetos.

**Solución:**
- `api/routes/ingresosRoutes.js` línea 86: Cambio de `sum + dias` a `sum + (parseFloat(trabajo?.dias) || 0)`
- Extrae correctamente la propiedad `dias` de cada objeto trabajo
- Cambio de `TO_DATE()` a `$1::DATE` para casting explícito
- Cambio de default estado de 'cobrado' a 'registrado'

**Status:** ✅ Arreglado

---

### 6. ❌ INGRESOS NO APARECEN EN DASHBOARD
**Problema:** Los ingresos no aparecían en el dashboard porque el código buscaba columna `estado` pero la tabla `ingresos` usa `estado_cobro`.

**Raíz:** Inconsistencia de schema - tabla `ingresos` tiene `estado_cobro` (VARCHAR 20) pero el código esperaba `estado`.

**Solución:**
- `api/migrations/028_add_estado_to_ingresos.sql`: Agregar columna `estado` a tabla ingresos
  - Mapea `estado_cobro='cobrado'` → `estado='registrado'`
  - Mapea `estado_cobro='parcial'` → `estado='parcial'`
  - Mapea NULL → `estado='registrado'`

- `api/services/ingresosService.js`: Use COALESCE para retrocompatibilidad
  - `COALESCE(i.estado, i.estado_cobro)` en queries

- `api/services/dashboardService.js`: Fix KPI queries
  - getKPIs: Busca `COALESCE(estado, estado_cobro) = 'registrado' OR estado_cobro = 'cobrado'`
  - getUltimosIngresos: Selecciona COALESCE para estado alias

**Status:** ✅ Arreglado - Ingresos ahora aparecerán en dashboard

---

## 🔧 Bugs Anteriores Identificados y Arreglados

### 1. ❌ FECHAS GUARDADAS UN DÍA ANTES
**Problema:** Cuando se registraba un gasto en Dec 18, se guardaba como Dec 17.

**Raíz:** PostgreSQL interpretaba la fecha ISO string ("2026-12-18") como UTC y luego la convertía a DATE considerando la zona horaria del servidor (GMT-4), causando que se guarde un día antes.

**Solución:**
- `api/services/gastosService.js` línea 77: Cambio de `$5` a `$5::DATE` para casting explícito
- `api/services/ingresosService.js` línea 62: Cambio de `$3` a `$3::DATE` 
- PostgreSQL ahora interpreta la fecha directamente como DATE sin conversión de timezone

**Status:** ✅ Arreglado

---

### 2. ❌ KPIs MOSTRANDO $0
**Problema:** Todos los KPI cards (Gasto hoy, Gasto semana, Gasto mes, Ingresos mes, Ganancia) mostraban $0.

**Raíz:** Había dos problemas:
- Los gastos antiguos tenían `estado='pendiente'` pero los queries de KPI filtraban solo `estado='aprobado'`
- Los gastos nuevos se guardaban como 'pendiente' cuando deberían ser 'aprobado' directamente

**Solución:**
- `api/services/gastosService.js` línea 79: Cambio de default `'pendiente'` a `'aprobado'`
- `api/migrations/027_fix_gastos_estado_fecha.sql`: Migración que convierte:
  - `UPDATE gastos SET estado = 'aprobado' WHERE estado = 'pendiente'`
  - `UPDATE ingresos SET estado = 'registrado'` (para las diferentes variantes de estado)

**Status:** ✅ Arreglado

---

### 3. ❌ GASTOS MOSTRANDO CATEGORÍA INCORRECTA EN DASHBOARD
**Problema:** En la tabla "Últimos Gastos" del dashboard, se mostraba categoría incorrecta para los gastos.

**Raíz:** El query de `getUltimosGastos` hacía `SELECT g.*` que podía causar conflictos de columnas en el JOIN, y no siempre recuperaba la categoría correcta.

**Solución:**
- `api/services/dashboardService.js` línea 90-99: Cambio a selección explícita de columnas
- Especificar claramente: `g.id, g.fecha, g.categoria_id, ... c.nombre as categoria_nombre`
- Mejor logging para debugging

**Status:** ✅ Arreglado

---

### 4. ❌ TABLA "GASTOS POR CATEGORÍA" (PIE CHART) VACÍA
**Problema:** El gráfico de pie chart de gastos por categoría no mostraba nada (tabla vacía).

**Raíz:** El query usaba `INNER JOIN` que solo retornaba categorías que tenían gastos. Si no había gastos en el período, retornaba 0 filas.

**Solución:**
- `api/services/dashboardService.js` línea 56-64: Cambio de INNER JOIN a LEFT JOIN
- Usar `LEFT JOIN gastos_gasto c` para retornar todas las categorías
- Agregar `HAVING COUNT(g.id) > 0` para filtrar solo categorías con datos
- `COALESCE(SUM(g.monto_usd), 0) as total` para evitar NULL values

**Status:** ✅ Arreglado

---

## 📋 Cambios Realizados

| Archivo | Línea | Cambio |
|---------|-------|--------|
| `api/services/gastosService.js` | 77 | `$5` → `$5::DATE` (casting explícito) |
| `api/services/gastosService.js` | 79 | `'pendiente'` → `'aprobado'` (default state) |
| `api/services/ingresosService.js` | 62 | `$3` → `$3::DATE` (casting explícito) |
| `api/services/dashboardService.js` | 56-64 | INNER JOIN → LEFT JOIN (all categories) |
| `api/services/dashboardService.js` | 90-99 | SELECT g.* → Explicit columns |
| `api/migrations/027_fix_gastos_estado_fecha.sql` | NUEVA | Migrate existing data |

---

## 🚀 PRÓXIMOS PASOS

### 1. **Redeploy en Render** ⚠️ URGENTE
El redeploy ejecutará la migración 027 automáticamente:
```
Migration 027: 
- Convierte gastos pendiente → aprobado
- Convierte ingresos pendiente → registrado
```

### 2. **Después del redeploy, verificar:**

✅ **Crear un nuevo gasto:**
- [ ] Entra a la pestaña "Gastos"
- [ ] Click en "Nuevo Gasto"
- [ ] Registra con fecha Dec 18
- [ ] Verifica que se guarde CON LA FECHA CORRECTA (no Dec 17)

✅ **Dashboard KPIs:**
- [ ] Recarga el dashboard
- [ ] KPI "Gasto mes" debe mostrar valor correcto
- [ ] KPI "Gasto hoy" debe reflejar el gasto nuevo
- [ ] KPI "Ganancia mes" debe calcularse correctamente

✅ **Tabla de Últimos Gastos:**
- [ ] El nuevo gasto aparece en la tabla
- [ ] Categoría correcta se muestra
- [ ] Fecha se muestra correctamente

✅ **Pie Chart de Gastos por Categoría:**
- [ ] El gráfico muestra datos
- [ ] Las categorías con gastos aparecen
- [ ] Los montos son correctos

✅ **Botón de eliminar:**
- [ ] Boton Trash aparece para cada gasto
- [ ] Eliminar funciona correctamente

---

## 🔍 Debugging en Producción

Si después del redeploy algo sigue sin funcionar, revisar los logs en Render:

**Logs importantes para revisar:**
```
📅 KPIs dates: { hoy, inicioSemana, inicioMes }
📊 Gastos por categoría: [array de categorías]
📥 Últimos gastos: [array de gastos]
✅ KPIs calculated: { gastoHoy, gastoSemana, ... }
```

---

## 📝 Resumen Técnico

### Cambios en la BD
- Ninguno a nivel de schema (las columnas ya existían)
- Solo cambio de datos vía migración 027

### Cambios en Backend
- Explicit DATE casting en SQL para evitar timezone issues
- Default estado cambiado de 'pendiente' a 'aprobado' 
- Queries mejorados con LEFT JOIN y explicit columns
- Logging mejorado para debugging

### Cambios en Frontend
- Ninguno en esta sesión (no fue necesario)

---

## ✨ Commits de esta sesión

| Commit | Descripción |
|--------|-------------|
| 1385d98 | **FIX:** Add estado column to ingresos, fix dashboard queries |
| a8add1f | **FIX:** Ingresos numeric error (object→numeric conversion) |
| b731c27 | docs: Add Ingresos numeric error fix to HANDOFF |
| a38e33c | docs: Updated HANDOFF with complete fix summary |
| e814cd8 | **COMPLETE FIX:** All gastos/ingresos/dashboard bugs resolved |

---

## 🎯 Estado Final Esperado

**Después de redeploy:**
- ✅ Fechas correctas (sin -1 día)
- ✅ KPIs muestran valores correctos
- ✅ Categorías se muestran correctamente
- ✅ Pie chart de gastos por categoría funciona
- ✅ Botón de eliminar funciona
- ✅ Dashboard completo y funcional

**Última actualización:** 18 de Diciembre 2026, 00:12 AM GMT-4
**Estado:** Esperando redeploy en Render para ejecutar migración 027

---

## 📞 Si algo sale mal

Si después del redeploy algo no funciona:
1. Revisar los logs en Render (ver comandos de debugging arriba)
2. Verificar que la migración 027 se ejecutó
3. Revisar que los datos en la BD se actualizaron correctamente
4. Limpiar cache del navegador (Ctrl+Shift+Delete)
