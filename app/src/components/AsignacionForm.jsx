import { useState, useEffect } from 'react';
import { asignacionesApi } from '../services/asignacionesApi';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function AsignacionForm({ asignacion, clientes, contratos, operarios, onSuccess, onCancel, token }) {
  const [form, setForm] = useState({
    cliente_id: '',
    contrato_id: '',
    maquina_id: '',
    operario_id: '',
    ayudante_id: '',
    ubicacion_id: '',
    fecha_inicio: new Date().toISOString().split('T')[0],
    fecha_fin: '',
    notas: '',
    maquina_secundaria_id: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [maquinasDelContrato, setMaquinasDelContrato] = useState([]);
  const [operariosActivos, setOperariosActivos] = useState([]);

  // Efecto para cargar máquinas del contrato
  useEffect(() => {
    if (form.contrato_id) {
      fetch(`${API_URL}/clientes-contratos/${form.contrato_id}/maquinas`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(data => setMaquinasDelContrato(data))
        .catch(() => setMaquinasDelContrato([]))
    } else {
      setMaquinasDelContrato([])
    }
  }, [form.contrato_id, token]);

  // Efecto para obtener ubicación del contrato
  useEffect(() => {
    if (form.contrato_id) {
      const contrato = contratos?.find(c => c.id === parseInt(form.contrato_id));
      if (contrato?.ubicacion_id) {
        setForm(prev => ({ ...prev, ubicacion_id: contrato.ubicacion_id }))
      }
    }
  }, [form.contrato_id, contratos]);

  // Cargar operarios disponibles
  useEffect(() => {
    setOperariosActivos(operarios || []);
  }, [operarios]);

  // Detectar máquina seleccionada para mostrar mensaje
  const machineSelected = maquinasDelContrato?.find(m => m.maquina_id === parseInt(form.maquina_id));
  const isChuto = machineSelected?.tipo === 'Chuto';
  const needsChuto = ['Vacuum', 'Lowboy', 'Batea'].includes(machineSelected?.tipo);

  const contratoSeleccionado = contratos?.find(c => c.id === parseInt(form.contrato_id));
  const clienteSeleccionado = clientes?.find(c => c.id === parseInt(form.cliente_id));
  const contratosDelCliente = contratos?.filter(c => c.cliente_id === parseInt(form.cliente_id));

  useEffect(() => { if (asignacion) setForm(asignacion); }, [asignacion]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (asignacion?.id) {
        // Editar existente
        await asignacionesApi.update(asignacion.id, form);
      } else if (isChuto && form.maquina_secundaria_id) {
        // Crear dos asignaciones: Chuto + máquina secundaria
        const payload1 = { ...form };
        delete payload1.maquina_secundaria_id;

        const payload2 = {
          ...form,
          maquina_id: form.maquina_secundaria_id,
          notas: (form.notas ? form.notas + ' | ' : '') + 'Con apoyo de Chuto'
        };
        delete payload2.maquina_secundaria_id;

        await asignacionesApi.create(payload1);
        await asignacionesApi.create(payload2);
      } else {
        // Crear una sola asignación
        const payload = { ...form };
        delete payload.maquina_secundaria_id;
        await asignacionesApi.create(payload);
      }
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-4">
      <h2 className="text-xl font-bold">{asignacion?.id ? 'Editar' : 'Nueva'} Asignación</h2>

      <div className="grid grid-cols-1 gap-4">
        {/* 1. CLIENTE */}
        <select name="cliente_id" value={form.cliente_id} onChange={handleChange} className="px-3 py-2 border rounded-lg" required>
          <option value="">1️⃣ Cliente</option>
          {clientes?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>

        {/* 2. CONTRATO */}
        <select name="contrato_id" value={form.contrato_id} onChange={handleChange} className="px-3 py-2 border rounded-lg" required disabled={!form.cliente_id}>
          <option value="">2️⃣ Contrato</option>
          {contratosDelCliente?.map((c) => <option key={c.id} value={c.id}>{c.id} - {c.ubicacion_id}</option>)}
        </select>

        {/* 3. MAQUINARIA DEL CONTRATO */}
        <select name="maquina_id" value={form.maquina_id} onChange={handleChange} className="px-3 py-2 border rounded-lg" required disabled={!form.contrato_id}>
          <option value="">3️⃣ Maquinaria</option>
          {maquinasDelContrato?.map((m) => <option key={m.maquina_id} value={m.maquina_id}>{m.codigo} ({m.tipo})</option>)}
        </select>

        {needsChuto && (
          <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-3 rounded">
            <strong>ℹ️ Chuto lo manejará</strong> - Se asignará como apoyo
          </div>
        )}

        {isChuto && (
          <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-3 rounded">
            <strong>✅ Dos máquinas activas</strong>
          </div>
        )}

        {/* 4. OPERARIO */}
        <select name="operario_id" value={form.operario_id} onChange={handleChange} className="px-3 py-2 border rounded-lg" required>
          <option value="">4️⃣ Operario</option>
          {operariosActivos?.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>

        {/* 5. AYUDANTE */}
        <select name="ayudante_id" value={form.ayudante_id} onChange={handleChange} className="px-3 py-2 border rounded-lg">
          <option value="">5️⃣ Ayudante (Opcional)</option>
          {operariosActivos?.filter(o => o.id !== parseInt(form.operario_id))?.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>

        <input name="fecha_inicio" type="date" value={form.fecha_inicio} onChange={handleChange} className="px-3 py-2 border rounded-lg" required />
        <input name="fecha_fin" type="date" value={form.fecha_fin} onChange={handleChange} className="px-3 py-2 border rounded-lg" />
        <textarea name="notas" value={form.notas} onChange={handleChange} placeholder="Notas" rows="2" className="px-3 py-2 border rounded-lg" />
      </div>

      {error && <div className="bg-red-100 text-red-700 p-3 rounded">{error}</div>}

      <div className="flex gap-2 pt-4">
        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Guardando...' : 'Guardar'}
        </button>
        <button type="button" onClick={onCancel} className="bg-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-400">
          Cancelar
        </button>
      </div>
    </form>
  );
}
