import express from 'express';
import { gastosService } from '../services/gastosService.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    console.log('📥 GET /gastos - filtros:', req.query);
    const filtros = {};
    if (req.query.estado) filtros.estado = req.query.estado;
    if (req.query.categoria_id) filtros.categoria_id = req.query.categoria_id;
    
    const gastos = await gastosService.getAll(filtros);
    console.log('✅ Gastos encontrados:', gastos.length);
    res.json(gastos);
  } catch (error) {
    console.error('❌ Error GET /gastos:', error);
    res.status(400).json({ error: error.message });
  }
});

router.get('/categorias/list', async (req, res) => {
  try {
    res.json([
      { id: 1, nombre: 'Combustible' },
      { id: 2, nombre: 'Aceites y Lubricantes' },
      { id: 3, nombre: 'Repuestos y Mantenimiento' },
      { id: 4, nombre: 'Comidas' },
      { id: 5, nombre: 'Hospedaje' },
      { id: 6, nombre: 'P2P' },
      { id: 7, nombre: 'Alquiler' },
      { id: 8, nombre: 'Préstamo' },
      { id: 9, nombre: 'Gastos Diarios' },
      { id: 10, nombre: 'Pagos Créditos' }
    ]);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const gasto = await gastosService.getById(req.params.id);
    res.json(gasto);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado } = req.body;
    const creado_por = req.usuario?.id || 1;
    
    console.log('📝 POST /gastos:', { maquina_id, operario_id, categoria_id, monto_usd, fecha, estado, creado_por });
    
    const gasto = await gastosService.create(maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado, creado_por);
    console.log('✅ Gasto creado:', gasto.id);
    
    res.json(gasto);
  } catch (error) {
    console.error('❌ Error POST /gastos:', error.message);
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado } = req.body;
    const gasto = await gastosService.update(req.params.id, maquina_id, operario_id, categoria_id, monto_usd, fecha, descripcion, estado);
    res.json(gasto);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/:id/aprobar', async (req, res) => {
  try {
    const gasto = await gastosService.aprobar(req.params.id);
    res.json({ mensaje: 'Gasto aprobado', gasto });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/:id/rechazar', async (req, res) => {
  try {
    const gasto = await gastosService.rechazar(req.params.id);
    res.json({ mensaje: 'Gasto rechazado', gasto });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    console.log('🗑️ DELETE /gastos/:id', req.params.id);
    const gasto = await gastosService.delete(req.params.id);
    console.log('✅ Gasto eliminado:', req.params.id);
    res.json({ mensaje: 'Gasto anulado', gasto });
  } catch (error) {
    console.error('❌ Error DELETE:', error.message);
    res.status(400).json({ error: error.message });
  }
});

export default router;
