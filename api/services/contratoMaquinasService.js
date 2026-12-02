import pool from '../config/database.js'

export const contratoMaquinasService = {
  // Obtener máquinas y tarifas de un contrato
  async obtenerMaquinasPorContrato(contrato_id) {
    try {
      const result = await pool.query(`
        SELECT
          cm.id,
          cm.contrato_id,
          cm.maquina_id,
          cm.tarifa_diaria,
          m.codigo,
          m.tipo,
          m.modelo
        FROM contrato_maquinas cm
        JOIN maquinas m ON cm.maquina_id = m.id
        WHERE cm.contrato_id = $1
        ORDER BY m.codigo
      `, [contrato_id])
      return result.rows
    } catch (error) {
      throw new Error(`Error obteniendo máquinas del contrato: ${error.message}`)
    }
  },

  // Agregar máquina con tarifa a un contrato
  async agregarMaquinaAlContrato(contrato_id, maquina_id, tarifa_diaria, tipo_pago = 'diario', tarifa_hora_dia = null, tarifa_hora_noche = null) {
    try {
      const result = await pool.query(`
        INSERT INTO contrato_maquinas (contrato_id, maquina_id, tarifa_diaria, tipo_pago, tarifa_hora_dia, tarifa_hora_noche)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (contrato_id, maquina_id)
        DO UPDATE SET tarifa_diaria = $3, tipo_pago = $4, tarifa_hora_dia = $5, tarifa_hora_noche = $6
        RETURNING *
      `, [contrato_id, maquina_id, tarifa_diaria, tipo_pago, tarifa_hora_dia, tarifa_hora_noche])
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error agregando máquina al contrato: ${error.message}`)
    }
  },

  // Eliminar máquina de un contrato
  async eliminarMaquinaDelContrato(contrato_id, maquina_id) {
    try {
      const result = await pool.query(`
        DELETE FROM contrato_maquinas
        WHERE contrato_id = $1 AND maquina_id = $2
        RETURNING *
      `, [contrato_id, maquina_id])
      return result.rows[0]
    } catch (error) {
      throw new Error(`Error eliminando máquina del contrato: ${error.message}`)
    }
  }
}
