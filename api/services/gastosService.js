import pool from '../config/database.js';

export const gastosService = {
  async getAll(filtros = {}) {
    try {
      let query = `
        SELECT g.*,
               m.codigo as maquina_codigo,
               o.nombre as operario_nombre,
               c.nombre as categoria_nombre
        FROM gastos g
        LEFT JOIN maquinas m ON g.maquina_id = m.id
        LEFT JOIN operarios o ON g.operario_id = o.id
        LEFT JOIN categorias_gasto c ON g.categoria_id = c.id
        WHERE 1=1
      `;
      const params = [];

      if (filtros.estado) {
        query += ` AND g.estado = $${params.length + 1}`;
        params.push(filtros.estado);
      }
      if (filtros.categoria_id) {
        query += ` AND g.categoria_id = $${params.length + 1}`;
        params.push(filtros.categoria_id);
      }

      query += ' ORDER BY g.fecha DESC';

      const result = await pool.query(query, params);
      console.log('📥 getAll gastos:', { count: result.rows.length, filtros });
      return result.rows;
    } catch (error) {
      throw new Error(`Error: ${error.message}`);
    }
  },

  async getById(id) {
    try {
      const result = await pool.query(
        `SELECT g.*, c.nombre as categoria_nombre
         FROM gastos g
         LEFT JOIN categorias_gasto c ON g.categoria_id = c.id
         WHERE g.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        throw new Error('Gasto no encontrado');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error: ${error.message}`);
    }
  },

  async create(maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado, creado_por) {
    try {
      if (!categoria_id || !monto_usd) {
        throw new Error('Categoría y monto requeridos');
      }

      console.log('💾 CREATE gasto con:', {
        maquina_id,
        operario_id,
        categoria_id,
        monto_usd,
        fecha,
        estado,
        creado_por,
        descripcion: descripcion?.substring(0, 50) + '...'
      });

      const result = await pool.query(
        `INSERT INTO gastos (maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado, creado_por)
         VALUES ($1, $2, $3, $4, $5::DATE, $6, $7, $8)
         RETURNING *`,
        [maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado || 'aprobado', creado_por]
      );

      const gasto = result.rows[0];
      console.log('✅ Gasto creado:', {
        id: gasto.id,
        fecha: gasto.fecha,
        categoria_id: gasto.categoria_id,
        estado: gasto.estado,
        monto_usd: gasto.monto_usd
      });

      return gasto;
    } catch (error) {
      console.error('❌ Error CREATE gasto:', error.message);
      throw new Error(`Error: ${error.message}`);
    }
  },

  async update(id, maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado) {
    try {
      const result = await pool.query(
        `UPDATE gastos
         SET maquina_id = COALESCE($1, maquina_id),
             operario_id = COALESCE($2, operario_id),
             categoria_id = COALESCE($3, categoria_id),
             monto_usd = COALESCE($4, monto_usd),
             fecha = COALESCE($5, fecha),
             descripcion = COALESCE($6, descripcion),
             estado = COALESCE($7, estado),
             actualizado_en = NOW()
         WHERE id = $8
         RETURNING *`,
        [maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado, id]
      );

      if (result.rows.length === 0) {
        throw new Error('Gasto no encontrado');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error: ${error.message}`);
    }
  },

  async delete(id) {
    try {
      const result = await pool.query(
        'DELETE FROM gastos WHERE id = $1 RETURNING *',
        [id]
      );

      if (result.rows.length === 0) {
        throw new Error('Gasto no encontrado');
      }

      console.log('✅ Gasto eliminado completamente:', id);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error: ${error.message}`);
    }
  },

  async aprobar(id) {
    try {
      const result = await pool.query(
        'UPDATE gastos SET estado = $1, actualizado_en = NOW() WHERE id = $2 RETURNING *',
        ['aprobado', id]
      );

      if (result.rows.length === 0) {
        throw new Error('Gasto no encontrado');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error: ${error.message}`);
    }
  },

  async rechazar(id) {
    try {
      const result = await pool.query(
        'UPDATE gastos SET estado = $1, actualizado_en = NOW() WHERE id = $2 RETURNING *',
        ['rechazado', id]
      );

      if (result.rows.length === 0) {
        throw new Error('Gasto no encontrado');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error: ${error.message}`);
    }
  },
};
