import { useState, useEffect } from 'react'
import { Plus, X, Save } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

export default function Ingresos() {
  const [clientes, setClientes] = useState([])
  const [contratosPorCliente, setContratosPorCliente] = useState([])
  const [maquinas, setMaquinas] = useState([])
  const [maquinasDelContrato, setMaquinasDelContrato] = useState([])
  const [asignaciones, setAsignaciones] = useState([])
  const [ingresos, setIngresos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const token = localStorage.getItem('token')

  const [form, setForm] = useState({
    cliente_id: '',
    contrato_id: '',
    fecha_inicio: new Date().toISOString().split('T')[0],
    fecha_fin: new Date().toISOString().split('T')[0],
    tasa_bcv: '',
    maquinas_trabajo: {} // { maquina_id: dias_trabajados }
  })

  const [contratoSeleccionado, setContratoSeleccionado] = useState(null)

  useEffect(() => {
    fetchClientes()
    fetchMaquinas()
    fetchAsignaciones()
    fetchIngresos()
  }, [])

  const fetchMaquinas = async () => {
    try {
      const res = await fetch(`${API_URL}/maquinas`, { headers: { Authorization: `Bearer ${token}` } })
      setMaquinas(await res.json())
    } catch (err) {
      console.error('Error fetching maquinas:', err)
    }
  }

  const fetchAsignaciones = async () => {
    try {
      const res = await fetch(`${API_URL}/asignaciones`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setAsignaciones(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching asignaciones:', err)
    }
  }

  const fetchClientes = async () => {
    try {
      const res = await fetch(`${API_URL}/clientes`, { headers: { Authorization: `Bearer ${token}` } })
      setClientes(await res.json())
    } catch (err) {
      console.error('Error fetching clientes:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchContratosPorCliente = async (cliente_id) => {
    try {
      const res = await fetch(`${API_URL}/clientes-contratos/cliente/${cliente_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      setContratosPorCliente(data)
    } catch (err) {
      console.error('Error fetching contratos:', err)
    }
  }

  const fetchIngresos = async () => {
    try {
      const res = await fetch(`${API_URL}/ingresos`, { headers: { Authorization: `Bearer ${token}` } })

      if (!res.ok) {
        console.error('❌ Error HTTP:', res.status, res.statusText)
        return
      }

      const data = await res.json()
      console.log('✅ Ingresos recibidos:', data)

      setIngresos(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('❌ Error fetching ingresos:', err)
      setIngresos([])
    }
  }

  const handleClienteChange = (cliente_id) => {
    setForm({ ...form, cliente_id, contrato_id: '', maquinas_trabajo: {} })
    setMaquinasDelContrato([])
    setContratoSeleccionado(null)
    if (cliente_id) {
      fetchContratosPorCliente(cliente_id)
    }
  }

  const handleContratoChange = async (contrato_id) => {
    const contrato = contratosPorCliente.find(c => c.id === parseInt(contrato_id))
    setContratoSeleccionado(contrato)
    setForm({ ...form, contrato_id, maquinas_trabajo: {} })
    setMaquinasDelContrato([])

    // Obtener SOLO máquinas asignadas a este contrato
    if (contrato_id) {
      try {
        const res = await fetch(`${API_URL}/clientes-contratos/${contrato_id}/maquinas`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await res.json()

        if (Array.isArray(data) && data.length > 0) {
          console.log(`✅ Máquinas del contrato ${contrato_id}: ${data.length}`)
          setMaquinasDelContrato(data)
        } else {
          console.log(`⚠️ No hay máquinas asignadas al contrato ${contrato_id}`)
          setMaquinasDelContrato([])
        }
      } catch (err) {
        console.error('Error al obtener máquinas:', err)
        setMaquinasDelContrato([])
      }
    }
  }

  const handleDiasChange = (maquina_id, dias) => {
    setForm({
      ...form,
      maquinas_trabajo: {
        ...form.maquinas_trabajo,
        [maquina_id]: { ...form.maquinas_trabajo[maquina_id], dias: parseFloat(dias) || 0 }
      }
    })
  }

  const handleHorasChange = (maquina_id, tipo, horas) => {
    setForm({
      ...form,
      maquinas_trabajo: {
        ...form.maquinas_trabajo,
        [maquina_id]: {
          ...form.maquinas_trabajo[maquina_id],
          [tipo === 'dia' ? 'horas_dia' : 'horas_noche']: parseFloat(horas) || 0
        }
      }
    })
  }

  const formatFecha = (fecha) => {
    if (!fecha) return ''
    const date = new Date(fecha)
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const calcularTotalUSD = () => {
    return Object.entries(form.maquinas_trabajo).reduce((total, [maquina_id, trabajo]) => {
      const maquina = maquinasDelContrato.find(m => m.maquina_id === parseInt(maquina_id))
      if (!maquina) return total

      let monto = 0
      if (maquina.tipo_pago === 'diario') {
        const dias = parseFloat(trabajo?.dias) || 0
        monto = dias * (parseFloat(maquina.tarifa_diaria) || 0)
      } else {
        const horas_dia = parseFloat(trabajo?.horas_dia) || 0
        const horas_noche = parseFloat(trabajo?.horas_noche) || 0
        monto = (horas_dia * (parseFloat(maquina.tarifa_hora_dia) || 0)) + (horas_noche * (parseFloat(maquina.tarifa_hora_noche) || 0))
      }
      return total + monto
    }, 0)
  }

  const calcularTotalBCV = () => {
    const totalUSD = calcularTotalUSD()
    const tasa = parseFloat(form.tasa_bcv) || 0
    return totalUSD * tasa
  }

  const handleGuardar = async () => {
    try {
      if (!form.cliente_id || !form.contrato_id || !form.tasa_bcv) {
        alert('Completa todos los campos requeridos')
        return
      }

      const totalDias = Object.values(form.maquinas_trabajo).reduce((sum, trabajo) => sum + (parseFloat(trabajo?.dias) || 0), 0)

      if (totalDias === 0) {
        alert('Debes registrar al menos 1 día de trabajo')
        return
      }

      setGuardando(true)

      const payload = {
        cliente_id: parseInt(form.cliente_id),
        contrato_id: parseInt(form.contrato_id),
        fecha_inicio: form.fecha_inicio,
        fecha_fin: form.fecha_fin,
        monto_usd: calcularTotalUSD(),
        tasa_bcv: parseFloat(form.tasa_bcv),
        monto_bolivares: calcularTotalBCV(),
        maquinas_trabajo: form.maquinas_trabajo,
        estado: 'registrado'
      }

      const res = await fetch(`${API_URL}/ingresos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        alert('Ingreso registrado exitosamente')
        setForm({
          cliente_id: '',
          contrato_id: '',
          fecha_inicio: new Date().toISOString().split('T')[0],
          fecha_fin: new Date().toISOString().split('T')[0],
          tasa_bcv: '',
          maquinas_trabajo: {}
        })
        setContratoSeleccionado(null)
        setShowForm(false)
        fetchIngresos()
      } else {
        const error = await res.json()
        alert(`Error: ${error.error || 'Error desconocido'}`)
      }
    } catch (err) {
      console.error('Error guardando ingreso:', err)
      alert('Error al guardar')
    } finally {
      setGuardando(false)
    }
  }

  const handleLimpiar = () => {
    setForm({
      cliente_id: '',
      contrato_id: '',
      fecha_inicio: new Date().toISOString().split('T')[0],
      fecha_fin: new Date().toISOString().split('T')[0],
      tasa_bcv: '',
      maquinas_trabajo: {}
    })
    setContratoSeleccionado(null)
    setShowForm(false)
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold" style={{ color: '#d4a03a' }}>Ingresos</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 rounded text-sm font-bold text-white" style={{ background: '#d4a03a', color: '#0e0f11' }}>
          <Plus size={16} /> Nuevo Ingreso
        </button>
      </div>

      {/* FORMULARIO */}
      {showForm && (
        <div className="p-4 rounded space-y-4" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold" style={{ color: '#d4a03a' }}>Registrar Ingreso</h2>

          {/* CLIENTE */}
          <div>
            <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>CLIENTE *</label>
            <select
              value={form.cliente_id}
              onChange={(e) => handleClienteChange(e.target.value)}
              className="w-full p-2 rounded text-xs"
              style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
            >
              <option value="">Selecciona cliente...</option>
              {clientes.map(c => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>

          {/* CONTRATO */}
          {form.cliente_id && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>CONTRATO *</label>
              <select
                value={form.contrato_id}
                onChange={(e) => handleContratoChange(e.target.value)}
                className="w-full p-2 rounded text-xs"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
              >
                <option value="">Selecciona contrato...</option>
                {contratosPorCliente.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.ubicacion_nombre} - ${c.monto_hora_dia}/día
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* PERÍODO */}
          {form.contrato_id && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>INICIO *</label>
                <input
                  type="date"
                  value={form.fecha_inicio}
                  onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                  className="w-full p-2 rounded text-xs"
                  style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>FIN *</label>
                <input
                  type="date"
                  value={form.fecha_fin}
                  onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
                  className="w-full p-2 rounded text-xs"
                  style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                />
              </div>
            </div>
          )}

          {/* MÁQUINAS Y DÍAS */}
          {contratoSeleccionado && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>DÍAS TRABAJADOS POR MÁQUINA *</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                {maquinas.length === 0 ? (
                  <div className="text-xs text-gray-400">Cargando máquinas...</div>
                ) : maquinasDelContrato.filter(maq => asignaciones.some(a => a.maquina_id === maq.maquina_id && !a.fecha_fin)).length === 0 ? (
                  <div className="text-xs text-gray-400">Sin asignaciones activas</div>
                ) : (
                  maquinasDelContrato.filter(maq => asignaciones.some(a => a.maquina_id === maq.maquina_id && !a.fecha_fin)).map(maq => {
                    const dias = parseFloat(form.maquinas_trabajo[maq.maquina_id]?.dias) || 0
                    const subtotal = dias * (parseFloat(maq.tarifa_diaria) || 0)
                    return (
                      <div key={maq.maquina_id} className="p-3 rounded flex flex-col gap-2" style={{ background: '#0e0f11', border: '1px solid #2e3238' }}>
                        <div className="text-center">
                          <div className="text-sm font-bold" style={{ color: '#d4a03a' }}>
                            {maq.codigo.toUpperCase()}
                          </div>
                          <div className="text-xs text-gray-400">
                            {maq.tipo}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            ${parseFloat(maq.tarifa_diaria || 0).toFixed(2)}/día
                          </div>
                        </div>
                        <input
                          type="number"
                          placeholder="Días"
                          value={form.maquinas_trabajo[maq.maquina_id]?.dias || ''}
                          onChange={(e) => handleDiasChange(maq.maquina_id, e.target.value)}
                          min="0"
                          step="0.5"
                          className="p-1 rounded text-xs text-center"
                          style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                        />
                        <div className="text-xs text-right font-bold" style={{ color: '#4cb07a' }}>
                          ${subtotal.toFixed(2)}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}

          {/* TASA BCV */}
          {form.contrato_id && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>TASA BCV DEL DÍA *</label>
              <input
                type="number"
                placeholder="Ej: 36.50"
                value={form.tasa_bcv}
                onChange={(e) => setForm({ ...form, tasa_bcv: e.target.value })}
                className="w-full p-2 rounded text-xs"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
              />
            </div>
          )}

          {/* RESUMEN */}
          {form.contrato_id && form.tasa_bcv && (
            <div className="p-3 rounded" style={{ background: '#0e0f11', border: '1px solid #2e3238' }}>
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Total USD:</span>
                  <span className="font-bold" style={{ color: '#d4a03a' }}>${calcularTotalUSD().toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Bolívares:</span>
                  <span className="font-bold" style={{ color: '#4cb07a' }}>Bs. {calcularTotalBCV().toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* BOTONES */}
          <div className="flex gap-2">
            <button
              onClick={handleGuardar}
              disabled={guardando}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded text-sm font-bold text-white"
              style={{ background: '#4cb07a' }}
            >
              <Save size={16} /> {guardando ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              onClick={handleLimpiar}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded text-sm font-bold text-white"
              style={{ background: '#dc3545' }}
            >
              <X size={16} /> Cancelar
            </button>
          </div>
        </div>
      )}

      {/* LISTADO DE INGRESOS */}
      <div className="p-4 rounded overflow-x-auto" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
        <h2 className="text-lg font-bold mb-4" style={{ color: '#d4a03a' }}>Historial de Ingresos</h2>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: '1px solid #2e3238' }}>
              <th className="text-left p-2" style={{ color: '#d4a03a' }}>CLIENTE</th>
              <th className="text-left p-2" style={{ color: '#d4a03a' }}>PERÍODO</th>
              <th className="text-left p-2" style={{ color: '#d4a03a' }}>USD</th>
              <th className="text-left p-2" style={{ color: '#d4a03a' }}>BOLÍVARES</th>
              <th className="text-left p-2" style={{ color: '#d4a03a' }}>ESTADO</th>
              <th className="text-left p-2" style={{ color: '#d4a03a' }}>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {ingresos.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center p-4 text-gray-400">Sin ingresos registrados</td>
              </tr>
            ) : (
              ingresos.map(ingreso => (
                <tr key={ingreso.id} style={{ borderBottom: '1px solid #2e3238' }}>
                  <td className="p-2 text-gray-300">{ingreso.cliente_nombre || 'N/A'}</td>
                  <td className="p-2 text-gray-300">
                    {formatFecha(ingreso.contrato_fecha_inicio || ingreso.fecha)} a {formatFecha(ingreso.contrato_fecha_fin)}
                  </td>
                  <td className="p-2 text-gray-300">${(parseFloat(ingreso.monto_usd) || 0).toFixed(2)}</td>
                  <td className="p-2 text-gray-300">Bs. {(parseFloat(ingreso.monto_bolivares) || 0).toFixed(2)}</td>
                  <td className="p-2">
                    <span
                      className="px-2 py-1 rounded text-xs font-bold text-white"
                      style={{ background: ingreso.estado === 'cobrado' || ingreso.estado === 'registrado' ? '#4cb07a' : '#d4a03a' }}
                    >
                      {ingreso.estado || ingreso.estado_cobro}
                    </span>
                  </td>
                  <td className="p-2 text-center">
                    <button
                      title="Ver detalles"
                      className="text-gray-400 hover:text-blue-500 transition"
                      onClick={() => alert(`Ingreso #${ingreso.id} - ${ingreso.cliente_nombre}`)}
                    >
                      👁️
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
