import pool from '../config/database.js';

export const dashboardService = {
  async getKPIs() {
    try {
      const hoy = new Date().toISOString().split('T')[0];
      const inicioSemana = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

      console.log('📅 NEW KPIs calculation:', { hoy, inicioSemana, inicioMes });

      console.log('📊 KPI Queries - SIN FILTROS DE ESTADO');
      const [gHoy, gSem, gMes, iMes, mTot, mAsig, oAct] = await Promise.all([
        // Gastos HOY - SUM TODO sin filtros
        pool.query(`SELECT COALESCE(SUM(monto_usd), 0) as total FROM gastos WHERE fecha = $1::DATE`, [hoy]),
        // Gastos SEMANA - SUM TODO sin filtros
        pool.query(`SELECT COALESCE(SUM(monto_usd), 0) as total FROM gastos WHERE fecha >= $1::DATE`, [inicioSemana]),
        // Gastos MES - SUM TODO sin filtros
        pool.query(`SELECT COALESCE(SUM(monto_usd), 0) as total FROM gastos WHERE fecha >= $1::DATE`, [inicioMes]),
        // Ingresos MES - SUM TODO sin filtros
        pool.query(`SELECT COALESCE(SUM(monto_usd), 0) as total FROM ingresos WHERE fecha >= $1::DATE`, [inicioMes]),
        // Máquinas totales
        pool.query(`SELECT COUNT(*) as total FROM maquinas`),
        // Máquinas asignadas
        pool.query(`SELECT COUNT(DISTINCT maquina_id) as total FROM asignaciones WHERE fecha_fin IS NULL`),
        // Operarios activos
        pool.query(`SELECT COUNT(*) as total FROM operarios WHERE activo = true`),
      ]);

      const gastoMes = parseFloat(gMes.rows[0].total) || 0;
      const ingresoMes = parseFloat(iMes.rows[0].total) || 0;

      console.log('💰 DEBUG KPIs:', {
        gastoMes,
        ingresoMes,
        ganancia: ingresoMes - gastoMes,
        iMesQuery: iMes.rows[0]
      });

      const result = {
        gastoHoy: parseFloat(gHoy.rows[0].total) || 0,
        gastoSemana: parseFloat(gSem.rows[0].total) || 0,
        gastoMes: gastoMes,
        ingresosMes: ingresoMes,
        ganancia: ingresoMes - gastoMes,
        maquinasTotal: parseInt(mTot.rows[0].total) || 0,
        maquinasAsignadas: parseInt(mAsig.rows[0].total) || 0,
        operariosActivos: parseInt(oAct.rows[0].total) || 0,
      };

      console.log('✅ NEW KPIs (sin filtro de estado):', result);
      return result;
    } catch (error) {
      console.error('❌ Error calculating KPIs:', error);
      throw new Error(`Error en KPIs: ${error.message}`);
    }
  },

  async getGastosPorCategoria(dias = 30) {
    try {
      const fecha_inicio = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      console.log('📊 getGastosPorCategoria - fecha_inicio:', fecha_inicio);
      const result = await pool.query(
        `SELECT c.id, c.nombre, COUNT(g.id) as cantidad, COALESCE(SUM(g.monto_usd), 0) as total
         FROM categorias_gasto c
         LEFT JOIN gastos g ON g.categoria_id = c.id AND g.fecha >= $1
         GROUP BY c.id, c.nombre
         HAVING COALESCE(SUM(g.monto_usd), 0) > 0
         ORDER BY total DESC`,
        [fecha_inicio]
      );
      console.log('✅ Gastos por categoría:', result.rows);
      return result.rows;
    } catch (error) {
      console.error('❌ Error getGastosPorCategoria:', error);
      return [];
    }
  },

  async getIngresosPorCliente(dias = 30) {
    try {
      const fecha_inicio = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const result = await pool.query(
        `SELECT c.nombre, COUNT(i.id) as cantidad, SUM(i.monto_usd) as total FROM ingresos i JOIN clientes c ON i.cliente_id = c.id WHERE i.fecha >= $1 AND i.estado = 'registrado' GROUP BY c.id, c.nombre ORDER BY total DESC`,
        [fecha_inicio]
      );
      return result.rows;
    } catch (error) {
      console.error('❌ Error getIngresosPorCliente:', error);
      return [];
    }
  },

  async getUltimosGastos(limite = 5) {
    try {
      console.log('📥 getUltimosGastos - límite:', limite);
      const result = await pool.query(
        `SELECT g.id, g.fecha, g.categoria_id, g.monto_usd, g.descripcion, g.estado,
                c.nombre as categoria_nombre, m.codigo as maquina_codigo
         FROM gastos g
         LEFT JOIN categorias_gasto c ON g.categoria_id = c.id
         LEFT JOIN maquinas m ON g.maquina_id = m.id
         WHERE g.estado = 'aprobado'
         ORDER BY g.fecha DESC
         LIMIT $1`,
        [limite]
      );
      console.log('✅ Últimos gastos:', result.rows.length, result.rows);
      return result.rows;
    } catch (error) {
      console.error('❌ Error getUltimosGastos:', error);
      return [];
    }
  },

  async getUltimosIngresos(limite = 5) {
    try {
      console.log('📥 getUltimosIngresos - límite:', limite);
      const result = await pool.query(
        `SELECT i.id, i.fecha, i.cliente_id, i.monto_usd, i.monto_bs as monto_bolivares, i.concepto,
                COALESCE(i.estado, i.estado_cobro, 'registrado') as estado,
                c.nombre as cliente_nombre
         FROM ingresos i
         LEFT JOIN clientes c ON i.cliente_id = c.id
         ORDER BY i.fecha DESC
         LIMIT $1`,
        [limite]
      );
      console.log('✅ Últimos ingresos:', result.rows.length, result.rows);
      return result.rows;
    } catch (error) {
      console.error('❌ Error getUltimosIngresos:', error);
      return [];
    }
  },

  async getAlertas() {
    try {
      const alertas = [];
      const maq = await pool.query(`SELECT COUNT(*) as total FROM maquinas m LEFT JOIN asignaciones a ON m.id = a.maquina_id AND a.fecha_fin IS NULL WHERE m.estado = 'activo' AND a.id IS NULL`);
      if (maq.rows[0].total > 0) alertas.push({ tipo: 'warning', mensaje: `${maq.rows[0].total} máquinas sin asignar` });

      const gast = await pool.query(`SELECT COUNT(*) as total FROM gastos WHERE estado = 'pendiente'`);
      if (gast.rows[0].total > 0) alertas.push({ tipo: 'info', mensaje: `${gast.rows[0].total} gastos pendientes de aprobación` });

      return alertas;
    } catch (error) {
      console.error('❌ Error getAlertas:', error);
      return [];
    }
  },
};
