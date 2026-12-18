import { useState, useEffect } from 'react'
import { Check, X, Plus, Trash2 } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

const SUBCATEGORIAS_MAP = {
  1: { nombre: 'Combustible', categoria: 'Maquinaria' },
  2: { nombre: 'Aceites y Lubricantes', categoria: 'Maquinaria' },
  3: { nombre: 'Repuestos y Mantenimiento', categoria: 'Maquinaria' },
  4: { nombre: 'Comidas', categoria: 'Operario' },
  5: { nombre: 'Hospedaje', categoria: 'Operario' },
  6: { nombre: 'P2P', categoria: 'Personal' },
  7: { nombre: 'Alquiler', categoria: 'Personal' },
  8: { nombre: 'Préstamo', categoria: 'Personal' },
  9: { nombre: 'Gastos Diarios', categoria: 'Personal' },
  10: { nombre: 'Pagos Créditos', categoria: 'Personal' }
}

const CATEGORIAS_CONFIG = {
  maquinaria: {
    label: 'Maquinaria',
    subcategorias: [
      { id: 1, label: 'Combustible', categoria_id: 1 },
      { id: 2, label: 'Aceites y Lubricantes', categoria_id: 2 },
      { id: 3, label: 'Repuestos y Mantenimiento', categoria_id: 3 }
    ]
  },
  operario: {
    label: 'Operario',
    subcategorias: [
      { id: 4, label: 'Comidas', categoria_id: 4 },
      { id: 5, label: 'Hospedaje', categoria_id: 5 }
    ]
  },
  personal: {
    label: 'Personal',
    subcategorias: [
      { id: 6, label: 'P2P', categoria_id: 6 },
      { id: 7, label: 'Alquiler', categoria_id: 7 },
      { id: 8, label: 'Préstamo', categoria_id: 8 },
      { id: 9, label: 'Gastos Diarios', categoria_id: 9 },
      { id: 10, label: 'Pagos Créditos', categoria_id: 10 }
    ]
  }
}

const formatFecha = (fechaIso) => {
  if (!fechaIso) return '-'
  try {
    const fechaStr = typeof fechaIso === 'string' ? fechaIso.split('T')[0] : fechaIso
    const fecha = new Date(fechaStr)
    if (isNaN(fecha.getTime())) return '-'
    const opciones = { day: 'numeric', month: 'long', year: 'numeric' }
    return fecha.toLocaleDateString('es-ES', opciones)
  } catch (err) {
    return '-'
  }
}

const getSubcategoriaLabel = (categoriaId) => {
  return SUBCATEGORIAS_MAP[categoriaId]?.nombre || '-'
}

const getCategoriaTipo = (categoriaId) => {
  return SUBCATEGORIAS_MAP[categoriaId]?.categoria || '-'
}

const extractTasaBCV = (descripcion) => {
  const match = descripcion?.match(/\[Tasa BCV: ([\d.]+)\]/)
  return match ? match[1] : '-'
}

export default function Gastos() {
  const [gastos, setGastos] = useState([])
  const [maquinas, setMaquinas] = useState([])
  const [operarios, setOperarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filterEstado, setFilterEstado] = useState('todos')
  const token = localStorage.getItem('token')

  const [formData, setFormData] = useState({
    fecha: new Date().toISOString().split('T')[0],
    categoria_tipo: '',
    subcategoria: '',
    maquina_id: '',
    operario_id: '',
    monto_usd: '',
    tasa_bcv: '',
    descripcion: '',
  })

  useEffect(() => {
    fetchAll()
  }, [filterEstado])

  const fetchAll = async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchGastos(),
        fetchMaquinas(),
        fetchOperarios()
      ])
    } finally {
      setLoading(false)
    }
  }

  const fetchGastos = async () => {
    try {
      const url = filterEstado === 'todos'
        ? `${API_URL}/gastos`
        : `${API_URL}/gastos?estado=${filterEstado}`
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      setGastos(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetchGastos:', err)
    }
  }

  const fetchMaquinas = async () => {
    try {
      const res = await fetch(`${API_URL}/maquinas`, { headers: { Authorization: `Bearer ${token}` } })
      setMaquinas(await res.json())
    } catch (err) {
      console.error('Error fetchMaquinas:', err)
    }
  }

  const fetchOperarios = async () => {
    try {
      const res = await fetch(`${API_URL}/operarios`, { headers: { Authorization: `Bearer ${token}` } })
      setOperarios(await res.json())
    } catch (err) {
      console.error('Error fetchOperarios:', err)
    }
  }

  const handleRegistrar = async (e) => {
    e.preventDefault()
    if (!formData.monto_usd || !formData.categoria_tipo || !formData.subcategoria || !formData.tasa_bcv) {
      alert('Llena todos los campos requeridos')
      return
    }

    if (formData.categoria_tipo !== 'personal' && !formData.maquina_id && !formData.operario_id) {
      alert(`Selecciona ${formData.categoria_tipo === 'maquinaria' ? 'una máquina' : 'un operario'}`)
      return
    }

    try {
      const subcatId = parseInt(formData.subcategoria)
      const subcatConfig = CATEGORIAS_CONFIG[formData.categoria_tipo]?.subcategorias.find(s => s.id === subcatId)
      const categoria_id = subcatConfig?.categoria_id

      if (!categoria_id) {
        alert('Error: No se encontró la subcategoría seleccionada')
        return
      }

      const res = await fetch(`${API_URL}/gastos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          maquina_id: formData.maquina_id ? parseInt(formData.maquina_id) : null,
          operario_id: formData.operario_id ? parseInt(formData.operario_id) : null,
          categoria_id: categoria_id,
          monto_usd: parseFloat(formData.monto_usd),
          fecha: formData.fecha,
          descripcion: (formData.descripcion || '') + ` [Tasa BCV: ${formData.tasa_bcv}]`,
          estado: 'aprobado'
        })
      })

      if (res.ok) {
        setFormData({
          fecha: new Date().toISOString().split('T')[0],
          categoria_tipo: '',
          subcategoria: '',
          maquina_id: '',
          operario_id: '',
          monto_usd: '',
          tasa_bcv: '',
          descripcion: '',
        })
        setShowForm(false)
        fetchGastos()
        alert('Gasto registrado')
      } else {
        const error = await res.json()
        alert(`Error: ${error.error || 'Error desconocido'}`)
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleAprobar = async (id) => {
    try {
      const res = await fetch(`${API_URL}/gastos/${id}/aprobar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })

      if (res.ok) {
        await fetchGastos()
        alert('Gasto aprobado')
      } else {
        const error = await res.json()
        alert(`Error: ${error.error || 'Error desconocido'}`)
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleRechazar = async (id) => {
    try {
      const res = await fetch(`${API_URL}/gastos/${id}/rechazar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })

      if (res.ok) {
        await fetchGastos()
        alert('Gasto rechazado')
      } else {
        const error = await res.json()
        alert(`Error: ${error.error || 'Error desconocido'}`)
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleEliminar = async (id) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este gasto?')) {
      return
    }

    try {
      const res = await fetch(`${API_URL}/gastos/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })

      if (res.ok) {
        await fetchGastos()
        alert('Gasto eliminado')
      } else {
        const error = await res.json()
        alert(`Error: ${error.error || 'Error desconocido'}`)
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  if (loading) return <p className="text-gray-400">Cargando...</p>

  const subcategorias = formData.categoria_tipo ? CATEGORIAS_CONFIG[formData.categoria_tipo]?.subcategorias || [] : []

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold" style={{ color: '#d4a03a' }}>Gastos</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 rounded text-sm font-bold text-white" style={{ background: '#d4a03a', color: '#0e0f11' }}>
          <Plus size={16} /> Nuevo Gasto
        </button>
      </div>

      {/* FORMULARIO */}
      {showForm && (
        <form onSubmit={handleRegistrar} className="p-4 rounded space-y-4" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold" style={{ color: '#d4a03a' }}>Registrar Gasto</h2>

          <div>
            <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>FECHA *</label>
            <input
              type="date"
              value={formData.fecha}
              onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
              className="w-full p-2 rounded text-sm"
              style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>TIPO DE GASTO *</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(CATEGORIAS_CONFIG).map(([key, config]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFormData({ ...formData, categoria_tipo: key, subcategoria: '', maquina_id: '', operario_id: '' })}
                  className="p-2 rounded text-sm font-bold transition"
                  style={{
                    background: formData.categoria_tipo === key ? '#d4a03a' : '#08090a',
                    color: formData.categoria_tipo === key ? '#0e0f11' : '#f4f1ea',
                    border: '1px solid #2e3238'
                  }}
                >
                  {config.label}
                </button>
              ))}
            </div>
          </div>

          {formData.categoria_tipo && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>SUBCATEGORÍA *</label>
              <select
                value={formData.subcategoria}
                onChange={(e) => setFormData({ ...formData, subcategoria: e.target.value })}
                className="w-full p-2 rounded text-sm"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
              >
                <option value="">Selecciona subcategoría...</option>
                {subcategorias.map(sub => (
                  <option key={sub.id} value={sub.id}>{sub.label}</option>
                ))}
              </select>
            </div>
          )}

          {formData.categoria_tipo === 'maquinaria' && formData.subcategoria && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>MÁQUINA *</label>
              <select
                value={formData.maquina_id}
                onChange={(e) => setFormData({ ...formData, maquina_id: e.target.value })}
                className="w-full p-2 rounded text-sm"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
              >
                <option value="">Selecciona máquina...</option>
                {maquinas.map(m => (
                  <option key={m.id} value={m.id}>{m.codigo.toUpperCase()} ({m.tipo})</option>
                ))}
              </select>
            </div>
          )}

          {formData.categoria_tipo === 'operario' && formData.subcategoria && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>OPERARIO *</label>
              <select
                value={formData.operario_id}
                onChange={(e) => setFormData({ ...formData, operario_id: e.target.value })}
                className="w-full p-2 rounded text-sm"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
              >
                <option value="">Selecciona operario...</option>
                {operarios.map(o => (
                  <option key={o.id} value={o.id}>{o.nombre}</option>
                ))}
              </select>
            </div>
          )}

          {formData.subcategoria && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>MONTO USD *</label>
              <input
                type="number"
                placeholder="0.00"
                value={formData.monto_usd}
                onChange={(e) => setFormData({ ...formData, monto_usd: e.target.value })}
                className="w-full p-2 rounded text-sm"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                min="0"
                step="0.01"
              />
            </div>
          )}

          {formData.monto_usd && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>TASA BCV *</label>
              <input
                type="number"
                placeholder="Ej: 955.56"
                value={formData.tasa_bcv}
                onChange={(e) => setFormData({ ...formData, tasa_bcv: e.target.value })}
                className="w-full p-2 rounded text-sm"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                min="0"
                step="0.01"
              />
            </div>
          )}

          {formData.tasa_bcv && (
            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: '#d4a03a' }}>DESCRIPCIÓN</label>
              <textarea
                placeholder="Detalles adicionales..."
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="w-full p-2 rounded text-sm"
                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                rows="2"
              />
            </div>
          )}

          {formData.tasa_bcv && (
            <button type="submit" className="w-full px-4 py-2 rounded font-bold text-white" style={{ background: '#4cb07a' }}>
              Guardar Gasto
            </button>
          )}
        </form>
      )}

      {/* TABLA GASTOS */}
      <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
        <h2 className="text-lg font-bold mb-3" style={{ color: '#d4a03a' }}>Gastos ({gastos.length})</h2>
        {gastos.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid #2e3238' }}>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Fecha</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Categoría</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Subcategoría</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Monto USD</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Monto BCV</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Estado</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {gastos.map(g => (
                  <tr key={g.id} style={{ borderBottom: '1px solid #2e3238' }}>
                    <td className="p-2">{formatFecha(g.fecha)}</td>
                    <td className="p-2">{getCategoriaTipo(g.categoria_id)}</td>
                    <td className="p-2">{getSubcategoriaLabel(g.categoria_id)}</td>
                    <td className="p-2">${parseFloat(g.monto_usd).toFixed(2)}</td>
                    <td className="p-2">{extractTasaBCV(g.descripcion)}</td>
                    <td className="p-2" style={{ color: g.estado === 'aprobado' ? '#4cb07a' : g.estado === 'pendiente' ? '#f07a35' : '#ef6b5e' }}>
                      {g.estado}
                    </td>
                    <td className="p-2 flex gap-2">
                      {g.estado === 'pendiente' && (
                        <>
                          <button onClick={() => handleAprobar(g.id)} className="p-1" style={{ color: '#4cb07a' }}>
                            <Check size={14} />
                          </button>
                          <button onClick={() => handleRechazar(g.id)} className="p-1" style={{ color: '#ef6b5e' }}>
                            <X size={14} />
                          </button>
                        </>
                      )}
                      <button onClick={() => handleEliminar(g.id)} className="p-1" style={{ color: '#a3aab3' }}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-400">No hay gastos</p>
        )}
      </div>
    </div>
  )
}
