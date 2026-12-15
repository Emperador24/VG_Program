import { useState, useEffect } from 'react'
import { Plus, X } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

export default function Asignaciones() {
  const [asignaciones, setAsignaciones] = useState([])
  const [maquinas, setMaquinas] = useState([])
  const [operarios, setOperarios] = useState([])
  const [ubicaciones, setUbicaciones] = useState([])
  const [clientes, setClientes] = useState([])
  const [contratosPorEmpresa, setContratosPorEmpresa] = useState([])
  const [maquinasDelContrato, setMaquinasDelContrato] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ maquina_id: '', chuto_maquina_id: '', operario_id: '', ayudante_id: '', empresa_id: '', contrato_id: '', ubicacion_id: '', fecha_inicio: '', fecha_fin: '' })
  const [guardando, setGuardando] = useState(false)
  const token = localStorage.getItem('token')

  useEffect(() => {
    fetchAll()
  }, [])

  const fetchAll = async () => {
    try {
      await Promise.all([
        fetchAsignaciones(),
        fetchMaquinas(),
        fetchOperarios(),
        fetchUbicaciones(),
        fetchClientes()
      ])
    } finally {
      setLoading(false)
    }
  }

  const fetchAsignaciones = async () => {
    try {
      const res = await fetch(`${API_URL}/asignaciones`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setAsignaciones(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchMaquinas = async () => {
    try {
      const res = await fetch(`${API_URL}/maquinas`, { headers: { Authorization: `Bearer ${token}` } })
      setMaquinas(await res.json())
    } catch (err) {
      console.error(err)
    }
  }

  const fetchOperarios = async () => {
    try {
      const res = await fetch(`${API_URL}/operarios`, { headers: { Authorization: `Bearer ${token}` } })
      setOperarios(await res.json())
    } catch (err) {
      console.error(err)
    }
  }

  const fetchUbicaciones = async () => {
    try {
      const res = await fetch(`${API_URL}/ubicaciones`, { headers: { Authorization: `Bearer ${token}` } })
      setUbicaciones(await res.json())
    } catch (err) {
      console.error(err)
    }
  }

  const fetchClientes = async () => {
    try {
      const res = await fetch(`${API_URL}/clientes`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setClientes(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchContratosPorEmpresa = async (empresaId) => {
    try {
      const res = await fetch(`${API_URL}/clientes-contratos/cliente/${empresaId}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setContratosPorEmpresa(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchMaquinasDelContrato = async (contratoId) => {
    try {
      const res = await fetch(`${API_URL}/clientes-contratos/${contratoId}/maquinas`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setMaquinasDelContrato(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching máquinas:', err)
      setMaquinasDelContrato([])
    }
  }

  // Verificar si máquina ya está asignada
  const formatearFecha = (fecha) => {
    if (!fecha) return '-'
    // Si es DATE, ya viene en formato YYYY-MM-DD
    return fecha.toString().split('T')[0]
  }

  const isMaquinaAsignada = (maquinaId) => {
    return asignaciones.some(a => a.maquina_id === parseInt(maquinaId) && !a.fecha_fin)
  }


  const handleGuardar = async (e) => {
    e.preventDefault()
    if (!form.maquina_id || !form.operario_id || !form.empresa_id || !form.contrato_id) {
      alert('Completa todos los campos: empresa, contrato, máquina, operario')
      return
    }

    // Validar que chuto sea seleccionado si es vacuum/lowboy/batea
    const maqSeleccionada = maquinasDelContrato.find(m => m.maquina_id == form.maquina_id)
    if (maqSeleccionada && ['vacuum', 'lowboy', 'batea'].includes(maqSeleccionada.tipo) && !form.chuto_maquina_id) {
      alert(`Chuto es obligatorio para ${maqSeleccionada.tipo}`)
      return
    }

    if (isMaquinaAsignada(form.maquina_id)) {
      alert('Esta máquina ya está asignada')
      return
    }

    setGuardando(true)
    try {
      const res = await fetch(`${API_URL}/asignaciones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          maquina_id: parseInt(form.maquina_id),
          chuto_maquina_id: form.chuto_maquina_id ? parseInt(form.chuto_maquina_id) : null,
          operario_id: parseInt(form.operario_id),
          ayudante_id: form.ayudante_id ? parseInt(form.ayudante_id) : null,
          ubicacion_id: parseInt(form.ubicacion_id),
          contrato_id: parseInt(form.contrato_id),
          fecha_inicio: form.fecha_inicio,
          fecha_fin: form.fecha_fin || null
        })
      })

      const data = await res.json()

      if (res.ok) {
        setForm({ maquina_id: '', chuto_maquina_id: '', operario_id: '', ayudante_id: '', empresa_id: '', contrato_id: '', ubicacion_id: '', fecha_inicio: '', fecha_fin: '' })
        setShowForm(false)
        await Promise.all([fetchAsignaciones(), fetchMaquinas()])
        alert('Asignación creada correctamente')
      } else {
        alert('Error al crear asignación: ' + (data.error || 'Error desconocido'))
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message)
      console.error(err)
    } finally {
      setGuardando(false)
    }
  }

  const handleFinalizarAsignacion = async (id) => {
    if (!window.confirm('¿Finalizar esta asignación?')) return

    try {
      const res = await fetch(`${API_URL}/asignaciones/${id}/finalizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fecha_fin: new Date().toISOString().split('T')[0] })
      })

      if (res.ok) {
        await Promise.all([fetchAsignaciones(), fetchMaquinas()])
        alert('Asignación finalizada')
      } else {
        alert('Error al finalizar')
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleCancelarAsignacion = async (id) => {
    if (!window.confirm('¿Cancelar esta asignación?')) return

    try {
      const res = await fetch(`${API_URL}/asignaciones/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (res.ok) {
        fetchAsignaciones()
        alert('Asignación cancelada')
      } else {
        alert('Error al cancelar: ' + (data.error || 'Error desconocido'))
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message)
    }
  }

  const handleEliminarAsignacion = async (id) => {
    if (!window.confirm('¿Eliminar esta asignación? No se guardará en ningún lado.')) return

    try {
      const res = await fetch(`${API_URL}/asignaciones/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (res.ok) {
        await Promise.all([fetchAsignaciones(), fetchMaquinas()])
        alert('Asignación eliminada')
      } else {
        alert('Error al eliminar: ' + (data.error || 'Error desconocido'))
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message)
    }
  }

  if (loading) return <p className="text-gray-400">Cargando...</p>

  const asignacionesActivas = asignaciones.filter(a => !a.fecha_fin)
  const asignacionesFinalizadas = asignaciones.filter(a => a.fecha_fin)
  const maquinasDisponibles = maquinas.filter(m => !isMaquinaAsignada(m.id))
  const operariosDisponibles = operarios
  const ayudantesDisponibles = operarios.filter(o => o.rol === 'ayudante' && o.id !== parseInt(form.operario_id))

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold" style={{ color: '#d4a03a' }}>Asignaciones</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 rounded text-sm font-bold text-white" style={{ background: '#d4a03a', color: '#0e0f11' }}>
          <Plus size={16} /> Nueva Asignación
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleGuardar} className="p-4 rounded space-y-4" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* EMPRESA */}
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>EMPRESA *</label>
              <select value={form.empresa_id} onChange={(e) => {
                const empresaId = e.target.value
                setForm({ ...form, empresa_id: empresaId, contrato_id: '', maquina_id: '', chuto_maquina_id: '' })
                if (empresaId) {
                  fetchContratosPorEmpresa(parseInt(empresaId))
                } else {
                  setContratosPorEmpresa([])
                  setMaquinasDelContrato([])
                }
              }} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                <option value="">Selecciona empresa...</option>
                {clientes.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>

            {/* CONTRATO */}
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>CONTRATO *</label>
              <select value={form.contrato_id} onChange={(e) => {
                const contratoId = e.target.value
                const contratoSeleccionado = contratosPorEmpresa.find(c => c.id === parseInt(contratoId))
                setForm({ ...form, contrato_id: contratoId, maquina_id: '', chuto_maquina_id: '', ubicacion_id: contratoSeleccionado?.ubicacion_id?.toString() || '', fecha_inicio: contratoSeleccionado?.fecha_inicio || '', fecha_fin: '' })
                if (contratoId) {
                  fetchMaquinasDelContrato(parseInt(contratoId))
                } else {
                  setMaquinasDelContrato([])
                }
              }} disabled={!form.empresa_id} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                <option value="">Selecciona contrato...</option>
                {contratosPorEmpresa.map(c => {
                  const fechaInicio = new Date(c.fecha_inicio).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
                  const fechaFin = c.fecha_fin ? new Date(c.fecha_fin).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Vigente';
                  return <option key={c.id} value={c.id}>{fechaInicio} - {fechaFin}</option>;
                })}
              </select>
            </div>

            {/* MAQUINARIA */}
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>MAQUINARIA *</label>
              <select value={form.maquina_id} onChange={(e) => setForm({ ...form, maquina_id: e.target.value, chuto_maquina_id: '' })} disabled={!form.contrato_id} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                <option value="">Selecciona máquina...</option>
                {maquinasDelContrato.map(m => (
                  <option key={m.maquina_id} value={m.maquina_id}>{m.codigo?.toUpperCase()} ({m.tipo})</option>
                ))}
              </select>
            </div>

            {/* CHUTO */}
            {form.maquina_id && ['vacuum', 'lowboy', 'batea'].includes(maquinasDelContrato.find(m => m.maquina_id == form.maquina_id)?.tipo) && (
              <div>
                <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>CHUTO *</label>
                <select value={form.chuto_maquina_id} onChange={(e) => setForm({ ...form, chuto_maquina_id: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} required>
                  <option value="">Selecciona chuto...</option>
                  {maquinas.filter(m => m.tipo === 'chuto').map(m => (
                    <option key={m.id} value={m.id}>{m.codigo?.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            )}

            {/* OPERARIO */}
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>OPERARIO *</label>
              <select value={form.operario_id} onChange={(e) => setForm({ ...form, operario_id: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                <option value="">Selecciona operario...</option>
                {operariosDisponibles.map(o => (
                  <option key={o.id} value={o.id}>{o.nombre}</option>
                ))}
              </select>
            </div>

            {/* AYUDANTE */}
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>AYUDANTE</label>
              <select value={form.ayudante_id} onChange={(e) => setForm({ ...form, ayudante_id: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                <option value="">Selecciona ayudante...</option>
                {ayudantesDisponibles.map(a => (
                  <option key={a.id} value={a.id}>{a.nombre}</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" disabled={guardando} className="w-full px-4 py-2 rounded font-bold text-white" style={{ background: '#4cb07a' }}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </button>
        </form>
      )}

      {/* TABLA ASIGNACIONES ACTIVAS */}
      <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
        <h2 className="text-lg font-bold mb-3" style={{ color: '#d4a03a' }}>Asignaciones Activas ({asignacionesActivas.length})</h2>
        {asignacionesActivas.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid #2e3238' }}>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Máquina</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Operario</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Ayudante</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Ubicación</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Empresa</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Desde</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Hasta</th>
                  <th className="text-center p-2" style={{ color: '#d4a03a' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {asignacionesActivas.map(a => {
                  const maq = maquinas.find(m => m.id === a.maquina_id)
                  const oper = operarios.find(o => o.id === a.operario_id)
                  const ayud = operarios.find(o => o.id === a.ayudante_id)
                  const ubic = ubicaciones.find(u => u.id === a.ubicacion_id)
                  const contrato = contratosPorEmpresa.find(c => c.id === a.contrato_id)
                  const cliente = clientes.find(cl => cl.id === contrato?.cliente_id) || { nombre: '-' }
                  const maqAsociada = a.chuto_maquina_id ? maquinas.find(m => m.id === a.chuto_maquina_id) : null
                  return (
                    <tr key={a.id} style={{ borderBottom: '1px solid #2e3238' }}>
                      <td className="p-2 font-bold" style={{ color: '#d4a03a' }}>
                        {maq?.codigo.toUpperCase()} ({maq?.tipo})
                        {maqAsociada && <div style={{ color: '#4cb07a', fontSize: '0.8rem' }}>+ {maqAsociada?.codigo.toUpperCase()}</div>}
                      </td>
                      <td className="p-2 text-gray-300">{oper?.nombre}</td>
                      <td className="p-2 text-gray-300">{ayud?.nombre || '-'}</td>
                      <td className="p-2 text-gray-300">{ubic?.nombre}</td>
                      <td className="p-2 text-gray-300">{cliente?.nombre}</td>
                      <td className="p-2 text-gray-300">{formatearFecha(a.fecha_inicio)}</td>
                      <td className="p-2 text-gray-300">{a.fecha_fin ? formatearFecha(a.fecha_fin) : (contrato?.fecha_fin ? formatearFecha(contrato.fecha_fin) : '-')}</td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => handleFinalizarAsignacion(a.id)}
                          className="inline px-3 py-1 rounded text-xs text-white font-bold"
                          style={{ background: '#4cb07a' }}
                          title="Finalizar asignación"
                        >
                          ✓ Finalizar
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">Sin asignaciones activas</p>
        )}
      </div>

      {/* TABLA ASIGNACIONES FINALIZADAS */}
      <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
        <h2 className="text-lg font-bold mb-3" style={{ color: '#d4a03a' }}>Asignaciones Finalizadas ({asignacionesFinalizadas.length})</h2>
        {asignacionesFinalizadas.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid #2e3238' }}>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Máquina</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Operario</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Ayudante</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Ubicación</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Empresa</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Desde</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Hasta</th>
                  <th className="text-center p-2" style={{ color: '#d4a03a' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {asignacionesFinalizadas.map(a => {
                  const maq = maquinas.find(m => m.id === a.maquina_id)
                  const oper = operarios.find(o => o.id === a.operario_id)
                  const ayud = operarios.find(o => o.id === a.ayudante_id)
                  const ubic = ubicaciones.find(u => u.id === a.ubicacion_id)
                  const contrato = contratosPorEmpresa.find(c => c.id === a.contrato_id)
                  const cliente = clientes.find(cl => cl.id === contrato?.cliente_id) || { nombre: '-' }
                  const maqAsociada = a.chuto_maquina_id ? maquinas.find(m => m.id === a.chuto_maquina_id) : null
                  return (
                    <tr key={a.id} style={{ borderBottom: '1px solid #2e3238' }}>
                      <td className="p-2 font-bold" style={{ color: '#a3aab3' }}>
                        {maq?.codigo.toUpperCase()} ({maq?.tipo})
                        {maqAsociada && <div style={{ color: '#6c757d', fontSize: '0.8rem' }}>+ {maqAsociada?.codigo.toUpperCase()}</div>}
                      </td>
                      <td className="p-2 text-gray-300">{oper?.nombre}</td>
                      <td className="p-2 text-gray-300">{ayud?.nombre || '-'}</td>
                      <td className="p-2 text-gray-300">{ubic?.nombre}</td>
                      <td className="p-2 text-gray-300">{cliente?.nombre}</td>
                      <td className="p-2 text-gray-300">{formatearFecha(a.fecha_inicio)}</td>
                      <td className="p-2 text-gray-300">{a.fecha_fin ? formatearFecha(a.fecha_fin) : '-'}</td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => handleEliminarAsignacion(a.id)}
                          className="inline px-3 py-1 rounded text-xs text-red-400 hover:text-red-200 border border-red-400"
                          title="Eliminar asignación (no se guarda)"
                        >
                          🗑️ Eliminar
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">Sin asignaciones finalizadas</p>
        )}
      </div>
    </div>
  )
}
