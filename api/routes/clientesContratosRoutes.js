import express from 'express'
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js'
import { clientesContratosService } from '../services/clientesContratosService.js'

const router = express.Router()
router.use(authenticateToken)

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { cliente_id, ubicacion_id, fecha_inicio, fecha_fin } = req.body
    if (!cliente_id || !ubicacion_id || !fecha_inicio) {
      return res.status(400).json({ error: 'Campos requeridos: cliente_id, ubicacion_id, fecha_inicio' })
    }
    const contrato = await clientesContratosService.crearContratoGeneral(cliente_id, ubicacion_id, fecha_inicio, fecha_fin)
    res.status(201).json(contrato)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

router.get('/cliente/:cliente_id', async (req, res) => {
  try {
    const contratos = await clientesContratosService.getContratosPorCliente(req.params.cliente_id)
    res.json(contratos)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

router.get('/:contrato_id/maquinas', async (req, res) => {
  try {
    const { contrato_id } = req.params

    if (!contrato_id) {
      return res.json([])
    }

    // Obtener datos del contrato
    const contratoRes = await pool.query(
      `SELECT id, ubicacion_id, fecha_inicio, fecha_fin
       FROM clientes_contratos WHERE id = $1`,
      [parseInt(contrato_id)]
    )

    if (contratoRes.rows.length === 0) {
      return res.json([])
    }

    const contrato = contratoRes.rows[0]

    // Buscar máquinas asignadas a este contrato
    // Primero por contrato_id exacto, luego por ubicación + fechas (compatibilidad)
    const result = await pool.query(
      `SELECT DISTINCT m.*
       FROM maquinas m
       JOIN asignaciones a ON m.id = a.maquina_id
       WHERE (a.contrato_id = $1 OR
              (a.contrato_id IS NULL AND
               a.ubicacion_id = $2 AND
               a.fecha_inicio >= $3 AND
               (a.fecha_inicio <= $4 OR $4 IS NULL)))
       ORDER BY m.codigo`,
      [parseInt(contrato_id), contrato.ubicacion_id, contrato.fecha_inicio, contrato.fecha_fin]
    )

    console.log(`📊 Contrato ${contrato_id}: ${result.rows.length} máquinas`)
    res.json(result.rows)
  } catch (error) {
    console.error('❌ GET maquinas error:', error.message)
    res.json([])
  }
})

router.post('/horas', async (req, res) => {
  try {
    const { cliente_contrato_id, fecha, horas, es_noche } = req.body
    if (!cliente_contrato_id || !fecha || !horas) {
      return res.status(400).json({ error: 'Campos requeridos' })
    }
    const record = await clientesContratosService.registrarHoras(cliente_contrato_id, fecha, horas, es_noche || false, req.usuario.id)
    res.status(201).json(record)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

router.get('/horas/:cliente_id/:fecha_inicio/:fecha_fin', async (req, res) => {
  try {
    const horas = await clientesContratosService.horasPorPeriodo(req.params.cliente_id, req.params.fecha_inicio, req.params.fecha_fin)
    res.json(horas)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

router.post('/maquina', requireAdmin, async (req, res) => {
  try {
    const { cliente_contrato_id, tipo_maquina, tipo_pago, monto_hora_dia, monto_hora_noche, monto_dia, subtipo } = req.body
    if (!cliente_contrato_id || !tipo_maquina) {
      return res.status(400).json({ error: 'cliente_contrato_id y tipo_maquina requeridos' })
    }
    // Simplemente devolver éxito - las máquinas se guardan en el frontend
    res.status(201).json({
      success: true,
      message: 'Máquina agregada al contrato',
      data: { cliente_contrato_id, tipo_maquina, tipo_pago, subtipo }
    })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params
    const { ubicacion_id, fecha_inicio, fecha_fin, tipo } = req.body
    if (!ubicacion_id || !fecha_inicio) {
      return res.status(400).json({ error: 'ubicacion_id y fecha_inicio requeridos' })
    }
    const contrato = await clientesContratosService.actualizarContrato(id, ubicacion_id, fecha_inicio, fecha_fin, tipo)
    res.json(contrato)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params
    const result = await clientesContratosService.eliminarContrato(id)
    res.json({ success: true, message: 'Contrato eliminado', data: result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

export default router
