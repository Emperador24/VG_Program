import express from 'express'
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js'
import { clientesContratosService } from '../services/clientesContratosService.js'
import { contratoMaquinasService } from '../services/contratoMaquinasService.js'
import pool from '../config/database.js'

const router = express.Router()
router.use(authenticateToken)

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { cliente_id, ubicacion_id, fecha_inicio, fecha_fin, monto_hora_dia, monto_hora_noche } = req.body
    if (!cliente_id || !ubicacion_id || !fecha_inicio) {
      return res.status(400).json({ error: 'Campos requeridos: cliente_id, ubicacion_id, fecha_inicio' })
    }
    const contrato = await clientesContratosService.crearContratoGeneral(
      cliente_id,
      ubicacion_id,
      fecha_inicio,
      fecha_fin || null,
      parseFloat(monto_hora_dia) || 0,
      parseFloat(monto_hora_noche) || 0
    )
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

    // Obtener ubicacion_id del contrato
    const contratoRes = await pool.query(
      'SELECT ubicacion_id FROM clientes_contratos WHERE id = $1',
      [parseInt(contrato_id)]
    )

    if (contratoRes.rows.length === 0) {
      console.log(`⚠️ Contrato ${contrato_id}: no encontrado`)
      return res.json([])
    }

    const ubicacion_id = contratoRes.rows[0].ubicacion_id

    if (!ubicacion_id) {
      console.log(`⚠️ Contrato ${contrato_id}: sin ubicación`)
      return res.json([])
    }

    // Obtener máquinas asignadas en este contrato (de asignaciones, no todas del tipo)
    // Solo devuelve máquinas específicas que fueron asignadas a esta ubicación
    const result = await pool.query(`
      SELECT DISTINCT
        a.id as asignacion_id,
        a.maquina_id,
        m.codigo,
        m.tipo,
        m.modelo,
        m.estado,
        cm.tarifa_diaria,
        cm.tipo_pago,
        cm.tarifa_hora_dia,
        cm.tarifa_hora_noche
      FROM asignaciones a
      JOIN maquinas m ON a.maquina_id = m.id
      JOIN contrato_maquinas cm ON LOWER(m.tipo) = LOWER(cm.tipo)
      WHERE cm.contrato_id = $1
        AND a.ubicacion_id = $2
        AND (a.fecha_fin IS NULL OR a.fecha_fin >= CURRENT_DATE)
      ORDER BY m.codigo
    `, [parseInt(contrato_id), parseInt(ubicacion_id)])

    console.log(`📊 Contrato ${contrato_id}: ${result.rows.length} máquinas asignadas con tarifas`)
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
    console.log(`🗑️ Eliminando contrato ${id}`)

    if (!id) {
      return res.status(400).json({ error: 'ID de contrato requerido' })
    }

    const result = await clientesContratosService.eliminarContrato(id)
    console.log(`✅ Contrato ${id} eliminado`)
    res.json({ success: true, message: 'Contrato eliminado', data: result })
  } catch (error) {
    console.error(`❌ Error eliminando contrato:`, error.message)
    res.status(400).json({ error: error.message })
  }
})

// Endpoints para contrato_maquinas (máquinas con tarifas específicas por contrato)

// GET: Obtener máquinas y tarifas de un contrato
router.get('/:contrato_id/maquinas-tarifas', async (req, res) => {
  try {
    const { contrato_id } = req.params
    const maquinas = await contratoMaquinasService.obtenerMaquinasPorContrato(contrato_id)
    console.log(`✅ Máquinas con tarifas del contrato ${contrato_id}: ${maquinas.length}`)
    res.json(maquinas)
  } catch (error) {
    console.error('❌ Error GET maquinas-tarifas:', error.message)
    res.status(500).json({ error: error.message })
  }
})

// POST: Agregar máquina con tarifa a un contrato
// Ahora se almacena el tipo de máquina, no un maquina_id específico
// Esto permite que todas las máquinas del tipo aparezcan en el contrato
router.post('/:contrato_id/maquinas-tarifas', requireAdmin, async (req, res) => {
  try {
    const { contrato_id } = req.params
    const { tipo, tarifa_diaria, tipo_pago, tarifa_hora_dia, tarifa_hora_noche } = req.body

    if (!tipo) {
      return res.status(400).json({ error: 'tipo de máquina requerido' })
    }

    // Validar que el tipo existe en la tabla de máquinas
    const resM = await pool.query(
      'SELECT COUNT(*) as count FROM maquinas WHERE LOWER(tipo) = LOWER($1)',
      [tipo]
    )
    if (resM.rows[0].count === 0) {
      return res.status(400).json({ error: `No existen máquinas de tipo: ${tipo}` })
    }

    // Validar según tipo_pago
    if (tipo_pago === 'diario' && tarifa_diaria === undefined) {
      return res.status(400).json({ error: 'tarifa_diaria requerida para pago diario' })
    }
    if (tipo_pago === 'horario' && (tarifa_hora_dia === undefined || tarifa_hora_noche === undefined)) {
      return res.status(400).json({ error: 'tarifa_hora_dia y tarifa_hora_noche requeridas para pago horario' })
    }

    const resultado = await contratoMaquinasService.agregarMaquinaAlContrato(
      parseInt(contrato_id),
      tipo,
      tarifa_diaria ? parseFloat(tarifa_diaria) : 0,
      tipo_pago || 'diario',
      tarifa_hora_dia ? parseFloat(tarifa_hora_dia) : null,
      tarifa_hora_noche ? parseFloat(tarifa_hora_noche) : null
    )

    console.log(`✅ Tipo de máquina "${tipo}" agregado al contrato ${contrato_id} con tarifa $${tarifa_diaria}`)
    res.status(201).json(resultado)
  } catch (error) {
    console.error('❌ Error POST maquinas-tarifas:', error.message)
    res.status(400).json({ error: error.message })
  }
})

// DELETE: Eliminar máquina (tipo) de un contrato
router.delete('/:contrato_id/maquinas-tarifas/:tipo', requireAdmin, async (req, res) => {
  try {
    const { contrato_id, tipo } = req.params
    const resultado = await contratoMaquinasService.eliminarMaquinaDelContrato(
      parseInt(contrato_id),
      decodeURIComponent(tipo)
    )
    console.log(`✅ Tipo de máquina "${tipo}" eliminado del contrato ${contrato_id}`)
    res.json(resultado)
  } catch (error) {
    console.error('❌ Error DELETE maquinas-tarifas:', error.message)
    res.status(400).json({ error: error.message })
  }
})

export default router
