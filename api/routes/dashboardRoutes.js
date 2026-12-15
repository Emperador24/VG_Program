import express from 'express';
import { dashboardService } from '../services/dashboardService.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticateToken);

router.get('/kpis', async (req, res) => {
  try {
    console.log('📊 Fetching KPIs...');
    const kpis = await dashboardService.getKPIs();
    console.log('✅ KPIs fetched:', kpis);
    res.json(kpis);
  } catch (error) {
    console.error('❌ KPIs Error:', error.message, error.stack);
    // Return empty KPIs instead of error to prevent frontend crash
    res.json({
      gastoHoy: 0,
      gastoSemana: 0,
      gastoMes: 0,
      ingresoHoy: 0,
      ingresoSemana: 0,
      ingresoMes: 0,
      maquinasTotal: 0,
      maquinasAsignadas: 0,
      operariosActivos: 0,
      operariosLicencia: 0,
    });
  }
});

router.get('/gastos-categoria', async (req, res) => {
  try {
    const datos = await dashboardService.getGastosPorCategoria(req.query.dias || 30);
    res.json(datos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/ingresos-cliente', async (req, res) => {
  try {
    const datos = await dashboardService.getIngresosPorCliente(req.query.dias || 30);
    res.json(datos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/ultimos-gastos', async (req, res) => {
  try {
    const datos = await dashboardService.getUltimosGastos(5);
    res.json(datos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/ultimos-ingresos', async (req, res) => {
  try {
    const datos = await dashboardService.getUltimosIngresos(5);
    res.json(datos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/alertas', async (req, res) => {
  try {
    const alertas = await dashboardService.getAlertas();
    res.json(alertas);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
