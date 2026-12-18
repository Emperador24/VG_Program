import express from 'express'
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js'
import pool from '../config/database.js'

const router = express.Router()
router.use(authenticateToken)

router.get('/', async (req, res) => {
  try {
    console.log('📊 GET /ingresos iniciado')

    const result = await pool.query(`
      SELECT
        i.id,
        i.fecha,
        i.cliente_id,
        i.contrato_id,
        i.maquina_id,
        i.ubicacion_id,
        i.concepto,
        i.cantidad,
        i.monto_usd,
        i.monto_bs as monto_bolivares,
        i.tasa_diaria,
        i.estado_cobro,
        COALESCE(i.estado, i.estado_cobro) as estado,
        c.nombre as cliente_nombre,
        cc.fecha_inicio as contrato_fecha_inicio,
        cc.fecha_fin as contrato_fecha_fin
      FROM ingresos i
      LEFT JOIN clientes c ON i.cliente_id = c.id
      LEFT JOIN clientes_contratos cc ON i.contrato_id = cc.id
      ORDER BY i.fecha DESC
    `)

    console.log(`✅ ${result.rows.length} ingresos encontrados`)
    res.json(result.rows)
  } catch (error) {
    console.error('❌ Error GET ingresos:', error.message, error.stack)
    res.status(500).json({ error: error.message })
  }
})

router.post('/', async (req, res) => {
  try {
    const { cliente_id, contrato_id, fecha_inicio, fecha_fin, monto_usd, tasa_bcv, monto_bolivares, maquinas_trabajo, estado } = req.body

    console.log('💾 POST /ingresos RECIBIDO:', {
      fecha_inicio,
      fecha_fin,
      tipo_inicio: typeof fecha_inicio,
      tipo_fin: typeof fecha_fin,
      cliente_id,
      contrato_id,
      monto_usd,
      tasa_bcv
    })

    if (!cliente_id || !contrato_id || monto_usd === null || monto_usd === undefined || !tasa_bcv) {
      return res.status(400).json({ error: 'Campos requeridos: cliente_id, contrato_id, monto_usd, tasa_bcv' })
    }

    // Obtener ubicacion_id del contrato
    const contratoRes = await pool.query(
      'SELECT ubicacion_id FROM clientes_contratos WHERE id = $1',
      [contrato_id]
    )

    if (contratoRes.rows.length === 0) {
      return res.status(400).json({ error: 'Contrato no encontrado' })
    }

    const ubicacion_id = contratoRes.rows[0].ubicacion_id

    // Crear registro de ingreso principal
    const concepto = `Ingreso por contrato ${contrato_id} (${fecha_inicio} a ${fecha_fin})`

    const result = await pool.query(
      `INSERT INTO ingresos (fecha, cliente_id, contrato_id, maquina_id, ubicacion_id, concepto, cantidad, monto_usd, monto_bs, tasa_diaria, estado_cobro, creado_por)
       VALUES ($1::DATE, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 1) RETURNING *`,
      [
        fecha_inicio,
        cliente_id,
        contrato_id,
        parseInt(Object.keys(maquinas_trabajo)[0]) || 1,
        ubicacion_id,
        concepto,
        Object.values(maquinas_trabajo).reduce((sum, trabajo) => sum + (parseFloat(trabajo?.dias) || 0), 0),
        monto_usd,
        monto_bolivares,
        tasa_bcv,
        'cobrado'
      ]
    );

    console.log('✅ Ingreso creado:', result.rows[0]);
    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error creando ingreso:', error)
    res.status(400).json({ error: error.message })
  }
})

export default router
