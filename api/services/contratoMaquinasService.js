import pool from '../config/database.js'

export const contratoMaquinasService = {
  // Obtener máquinas y tarifas de un contrato (ahora por tipo, no por maquina_id específica)
  async obtenerMaquinasPorContrato(contrato_id) {
    try {
      const result = await pool.query(`
        SELECT
          cm.id as asignacion_id,
          cm.contrato_id,
          cm.tipo,
          cm.tarifa_diaria,
          cm.tipo_pago,
          cm.tarifa_hora_dia,
          cm.tarifa_hora_noche,
          m.id as maquina_id,
          m.codigo,
          m.tipo as maquina_tipo,
          m.modelo,
          m.estado
        FROM contrato_maquinas cm
        JOIN maquinas m ON LOWER(m.tipo) = LOWER(cm.tipo)
        WHERE cm.contrato_id = $1
        ORDER BY m.codigo
      `, [contrato_id])
      return result.rows
    } catch (error) {
      throw new Error(`Error obteniendo máquinas del contrato: ${error.message}`)
    }
  },

  // Agregar máquina (tipo) con tarifa a un contrato
  // Ahora almacenamos el tipo, no un maquina_id específico
  async agregarMaquinaAlContrato(contrato_id, tipo, tarifa_diaria, tipo_pago = 'diario', tarifa_hora_dia = null, tarifa_hora_noche = null) {
    try {
      const result = await pool.query(`
        INSERT INTO contrato_maquinas (contrato_id, tipo, tarifa_diaria, tipo_pago, tarifa_hora_dia, tarifa_hora_noche)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (contrato_id, tipo)
        DO UPDATE SET tarifa_diaria = $3, tipo_pago = $4, tarifa_hora_dia = $5, tarifa_hora_noche = $6
        RETURNING *
      `, [contrato_id, tipo, tarifa_diaria, tipo_pago, tarifa_hora_dia, tarifa_hora_noche])
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error agregando máquina al contrato: ${error.message}`)
    }
  },

  // Eliminar máquina (tipo) de un contrato
  async eliminarMaquinaDelContrato(contrato_id, tipo) {
    try {
      const result = await pool.query(`
        DELETE FROM contrato_maquinas
        WHERE contrato_id = $1 AND tipo = $2
        RETURNING *
      `, [contrato_id, tipo])
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error eliminando máquina del contrato: ${error.message}`)
    }
  }
}
