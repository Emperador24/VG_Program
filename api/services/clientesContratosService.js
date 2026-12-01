import pool from '../config/database.js'

export const clientesContratosService = {
  async crearContratoGeneral(cliente_id, ubicacion_id, fecha_inicio, fecha_fin, monto_hora_dia = 0, monto_hora_noche = 0) {
    try {
      // Manejar NULL en backend para evitar problemas de tipo en PostgreSQL
      const params = [cliente_id, ubicacion_id]
      let sql = `INSERT INTO clientes_contratos (cliente_id, ubicacion_id, fecha_inicio, fecha_fin, monto_hora_dia, monto_hora_noche) VALUES ($1, $2, `

      // fecha_inicio
      if (fecha_inicio) {
        sql += `TO_DATE($${params.length + 1}, 'YYYY-MM-DD'), `
        params.push(fecha_inicio)
      } else {
        sql += `NULL, `
      }

      // fecha_fin
      if (fecha_fin) {
        sql += `TO_DATE($${params.length + 1}, 'YYYY-MM-DD'), `
        params.push(fecha_fin)
      } else {
        sql += `NULL, `
      }

      // montos
      sql += `$${params.length + 1}, $${params.length + 2}) RETURNING *`
      params.push(monto_hora_dia, monto_hora_noche)

      const result = await pool.query(sql, params)
      console.log(`✅ Contrato creado: inicio=${fecha_inicio}, fin=${fecha_fin}`)
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error creando contrato general: ${error.message}`)
    }
  },

  async crearContrato(cliente_id, maquina_id, monto_hora_dia, monto_hora_noche, fecha_inicio, fecha_fin) {
    try {
      const result = await pool.query(
        `INSERT INTO clientes_contratos (cliente_id, maquina_id, monto_hora_dia, monto_hora_noche, fecha_inicio, fecha_fin)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [cliente_id, maquina_id, monto_hora_dia, monto_hora_noche, fecha_inicio, fecha_fin]
      )
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error creando contrato: ${error.message}`)
    }
  },

  async getContratosPorCliente(cliente_id) {
    try {
      const result = await pool.query(
        `SELECT cc.*,
                m.tipo,
                u.nombre as ubicacion_nombre
         FROM clientes_contratos cc
         LEFT JOIN maquinas m ON cc.maquina_id = m.id
         LEFT JOIN ubicaciones u ON cc.ubicacion_id = u.id
         WHERE cc.cliente_id = $1
         ORDER BY cc.fecha_inicio DESC`,
        [cliente_id]
      )
      return result.rows
    } catch (error) {
      throw new Error(`Error obteniendo contratos: ${error.message}`)
    }
  },

  async registrarHoras(cliente_contrato_id, fecha, horas, es_noche, creado_por) {
    try {
      const contrato = await pool.query('SELECT * FROM clientes_contratos WHERE id = $1', [cliente_contrato_id])
      if (contrato.rows.length === 0) throw new Error('Contrato no encontrado')
      
      const tasa = es_noche ? contrato.rows[0].monto_hora_noche : contrato.rows[0].monto_hora_dia
      const monto = parseFloat(horas) * tasa
      
      const result = await pool.query(
        `INSERT INTO horas_trabajadas (cliente_contrato_id, fecha, horas_trabajadas, es_noche, monto_calculado, creado_por)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [cliente_contrato_id, fecha, horas, es_noche, monto, creado_por]
      )
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error registrando horas: ${error.message}`)
    }
  },

  async horasPorPeriodo(cliente_id, fecha_inicio, fecha_fin) {
    try {
      const result = await pool.query(
        `SELECT ht.*, cc.cliente_id, m.tipo
         FROM horas_trabajadas ht
         JOIN clientes_contratos cc ON ht.cliente_contrato_id = cc.id
         LEFT JOIN maquinas m ON cc.maquina_id = m.id
         WHERE cc.cliente_id = $1 AND ht.fecha BETWEEN $2 AND $3
         ORDER BY ht.fecha DESC`,
        [cliente_id, fecha_inicio, fecha_fin]
      )
      return result.rows
    } catch (error) {
      throw new Error(`Error obteniendo horas: ${error.message}`)
    }
  },

  async actualizarContrato(contrato_id, ubicacion_id, fecha_inicio, fecha_fin, tipo) {
    try {
      let query = `UPDATE clientes_contratos SET ubicacion_id = $1, fecha_inicio = $2, fecha_fin = $3`
      let params = [ubicacion_id, fecha_inicio, fecha_fin || null]

      if (tipo) {
        query += `, maquina_id = $5`
        params.push(tipo)
      }

      query += `, actualizado_en = NOW() WHERE id = $${params.length + 1} RETURNING *`
      params.push(contrato_id)

      const result = await pool.query(query, params)
      if (result.rows.length === 0) {
        throw new Error('Contrato no encontrado')
      }
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error actualizando contrato: ${error.message}`)
    }
  },

  async eliminarContrato(contrato_id) {
    try {
      const result = await pool.query(
        `DELETE FROM clientes_contratos WHERE id = $1 RETURNING *`,
        [contrato_id]
      )
      if (result.rows.length === 0) {
        throw new Error('Contrato no encontrado')
      }
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error eliminando contrato: ${error.message}`)
    }
  }
}
