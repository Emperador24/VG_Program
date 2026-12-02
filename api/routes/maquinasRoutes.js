import express from 'express'
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js'
import pool from '../config/database.js'

const router = express.Router()
router.use(authenticateToken)

router.get('/', async (req, res) => {
  try {
    // Obtener máquinas y calcular estado automático
    const maquinas = await pool.query('SELECT * FROM maquinas ORDER BY codigo')

    // Para cada máquina, verificar si tiene asignación vigente
    const result = await Promise.all(maquinas.rows.map(async (m) => {
      const asignacion = await pool.query(
        'SELECT id FROM asignaciones WHERE maquina_id = $1 AND fecha_fin IS NULL LIMIT 1',
        [m.id]
      )

      const estadoAutomatico = asignacion.rows.length > 0 ? 'activo' : 'parada'

      console.log(`📊 ${m.codigo}: estado_bd=${m.estado}, asignacion=${asignacion.rows.length > 0 ? 'sí' : 'no'}, estadoAuto=${estadoAutomatico}`)

      // Si el estado cambió, actualizar en BD
      if (m.estado !== estadoAutomatico) {
        console.log(`  🔄 Actualizando ${m.codigo} de ${m.estado} a ${estadoAutomatico}`)
        await pool.query(
          'UPDATE maquinas SET estado = $1, actualizado_en = NOW() WHERE id = $2',
          [estadoAutomatico, m.id]
        )
      }

      return { ...m, estado: estadoAutomatico }
    }))

    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const maquina = await pool.query('SELECT * FROM maquinas WHERE id = $1', [req.params.id])
    if (maquina.rows.length === 0) throw new Error('Máquina no encontrada')

    const asignacion = await pool.query(
      `SELECT a.*, o.nombre as operario_nombre, u.nombre as ubicacion_nombre
       FROM asignaciones a
       LEFT JOIN operarios o ON a.operario_id = o.id
       LEFT JOIN ubicaciones u ON a.ubicacion_id = u.id
       WHERE a.maquina_id = $1 AND a.fecha_fin IS NULL LIMIT 1`, [req.params.id]
    )

    const historicoAsignaciones = await pool.query(
      `SELECT a.*, o.nombre as operario_nombre, u.nombre as ubicacion_nombre
       FROM asignaciones a
       LEFT JOIN operarios o ON a.operario_id = o.id
       LEFT JOIN ubicaciones u ON a.ubicacion_id = u.id
       WHERE a.maquina_id = $1 ORDER BY a.fecha_inicio DESC LIMIT 10`, [req.params.id]
    )

    const gastos = await pool.query(
      `SELECT SUM(monto_usd) as total, COUNT(*) as cantidad
       FROM gastos WHERE maquina_id = $1 AND estado = 'aprobado'`, [req.params.id]
    )

    const ingresos = await pool.query(
      `SELECT SUM(monto_usd) as total, COUNT(*) as cantidad
       FROM ingresos WHERE maquina_id = $1`, [req.params.id]
    )

    res.json({
      ...maquina.rows[0],
      asignacionActual: asignacion.rows[0] || null,
      historicoAsignaciones: historicoAsignaciones.rows,
      gastosAcumulados: parseFloat(gastos.rows[0]?.total || 0),
      gastosQuantidad: parseInt(gastos.rows[0]?.cantidad || 0),
      ingresosAcumulados: parseFloat(ingresos.rows[0]?.total || 0),
      ingresosQuantidad: parseInt(ingresos.rows[0]?.cantidad || 0),
      gananciaAcumulada: parseFloat(ingresos.rows[0]?.total || 0) - parseFloat(gastos.rows[0]?.total || 0)
    })
  } catch (error) {
    res.status(404).json({ error: error.message })
  }
})

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { codigo, tipo, marca, modelo, anio, camion_tipo, chuto_maquina_id } = req.body
    if (!codigo || !tipo || !marca) {
      return res.status(400).json({ error: 'Campos requeridos: codigo, tipo, marca' })
    }

    // Si es chuto, validar que la máquina seleccionada no esté ya en otro chuto
    if (tipo === 'chuto' && chuto_maquina_id) {
      const yaEnOtroChuto = await pool.query(
        'SELECT id FROM maquinas WHERE tipo = $1 AND chuto_maquina_id = $2 LIMIT 1',
        ['chuto', chuto_maquina_id]
      )
      if (yaEnOtroChuto.rows.length > 0) {
        return res.status(400).json({ error: 'Esta máquina ya está dentro de otro chuto. Una máquina solo puede estar en un chuto a la vez.' })
      }
    }

    // Estado inicial: "parada" (sin asignación)
    const result = await pool.query(
      `INSERT INTO maquinas (codigo, tipo, marca, modelo, anio, camion_tipo, chuto_maquina_id, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'parada') RETURNING *`,
      [codigo, tipo, marca, modelo || null, anio || null, camion_tipo || null, chuto_maquina_id || null]
    )
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { codigo, tipo, marca, modelo, anio, estado, camion_tipo, chuto_maquina_id } = req.body

    // Si es solo cambio de estado
    if (Object.keys(req.body).length === 1 && req.body.estado) {
      if (!estado || !['activo', 'taller', 'parada'].includes(estado)) {
        return res.status(400).json({ error: 'Estado inválido. Debe ser: activo, taller, parada' })
      }

      const result = await pool.query(
        'UPDATE maquinas SET estado = $1, actualizado_en = NOW() WHERE id = $2 RETURNING *',
        [estado, req.params.id]
      )

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Máquina no encontrada' })
      }

      return res.json(result.rows[0])
    }

    // Edición completa de máquina
    if (!codigo || !tipo || !marca) {
      return res.status(400).json({ error: 'Campos requeridos: codigo, tipo, marca' })
    }

    // Si es chuto, validar que la máquina seleccionada no esté ya en OTRO chuto
    if (tipo === 'chuto' && chuto_maquina_id) {
      const yaEnOtroChuto = await pool.query(
        'SELECT id FROM maquinas WHERE tipo = $1 AND chuto_maquina_id = $2 AND id != $3 LIMIT 1',
        ['chuto', chuto_maquina_id, req.params.id]
      )
      if (yaEnOtroChuto.rows.length > 0) {
        return res.status(400).json({ error: 'Esta máquina ya está dentro de otro chuto. Una máquina solo puede estar en un chuto a la vez.' })
      }
    }

    const result = await pool.query(
      `UPDATE maquinas SET
        codigo = $1,
        tipo = $2,
        marca = $3,
        modelo = $4,
        anio = $5,
        camion_tipo = $6,
        chuto_maquina_id = $7,
        actualizado_en = NOW()
       WHERE id = $8 RETURNING *`,
      [codigo, tipo, marca, modelo || null, anio || null, camion_tipo || null, chuto_maquina_id || null, req.params.id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Máquina no encontrada' })
    }

    res.json(result.rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

router.post('/:id/reasignar', requireAdmin, async (req, res) => {
  try {
    const { operario_id, ubicacion_id, fecha_inicio } = req.body
    await pool.query('BEGIN')

    await pool.query(
      'UPDATE asignaciones SET fecha_fin = $1 WHERE maquina_id = $2 AND fecha_fin IS NULL',
      [fecha_inicio, req.params.id]
    )

    await pool.query(
      `INSERT INTO asignaciones (maquina_id, operario_id, ubicacion_id, fecha_inicio)
       VALUES ($1, $2, $3, $4)`,
      [req.params.id, operario_id, ubicacion_id, fecha_inicio]
    )

    // Actualizar estado a "activo" (tiene asignación vigente)
    await pool.query(
      'UPDATE maquinas SET estado = $1, actualizado_en = NOW() WHERE id = $2',
      ['activo', req.params.id]
    )

    await pool.query('COMMIT')
    res.json({ mensaje: 'Máquina reasignada exitosamente' })
  } catch (error) {
    await pool.query('ROLLBACK')
    res.status(400).json({ error: error.message })
  }
})

// DELETE: Eliminar máquina
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params

    // Verificar que la máquina existe
    const maquina = await pool.query('SELECT * FROM maquinas WHERE id = $1', [id])
    if (maquina.rows.length === 0) {
      return res.status(404).json({ error: 'Máquina no encontrada' })
    }

    // Verificar si tiene asignaciones vigentes
    const asignacion = await pool.query(
      'SELECT id FROM asignaciones WHERE maquina_id = $1 AND fecha_fin IS NULL LIMIT 1',
      [id]
    )

    if (asignacion.rows.length > 0) {
      return res.status(400).json({ error: 'No se puede eliminar: máquina tiene asignación vigente' })
    }

    // Verificar si tiene ingresos registrados
    const ingresos = await pool.query(
      'SELECT id FROM ingresos WHERE contrato_id IN (SELECT id FROM clientes_contratos WHERE id IN (SELECT contrato_id FROM asignaciones WHERE maquina_id = $1)) LIMIT 1',
      [id]
    )

    if (ingresos.rows.length > 0) {
      return res.status(400).json({ error: 'No se puede eliminar: máquina tiene ingresos registrados' })
    }

    // Eliminar máquina (cascada elimina asignaciones y otros registros)
    await pool.query('DELETE FROM maquinas WHERE id = $1', [id])

    console.log(`✅ Máquina ${maquina.rows[0].codigo} eliminada`)
    res.json({ mensaje: 'Máquina eliminada exitosamente' })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

export default router
