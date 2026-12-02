import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

export default function Clientes() {
  const [clientes, setClientes] = useState([])
  const [maquinas, setMaquinas] = useState([])
  const [ubicaciones, setUbicaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [showFormCliente, setShowFormCliente] = useState(false)
  const [showFormContrato, setShowFormContrato] = useState(false)
  const [selectedCliente, setSelectedCliente] = useState(null)
  const [contratos, setContratos] = useState([])
  const [horas, setHoras] = useState([])

  const token = localStorage.getItem('token')

  const [formCliente, setFormCliente] = useState({ nombre: '', rif: '', contacto: '' })
  const [formContrato, setFormContrato] = useState({ ubicacion_id: '', fecha_inicio: new Date().toISOString().split('T')[0], fecha_fin: '', maquinas: [] })
  const [formMaquinaContrato, setFormMaquinaContrato] = useState({ tipo: '', tipo_pago: 'diario', tarifa: '', tarifa_dia: '', tarifa_noche: '' })
  const [formHoras, setFormHoras] = useState({ fecha: new Date().toISOString().split('T')[0], horas: '', es_noche: false })
  const [tiposAgregados, setTiposAgregados] = useState([])
  const [accionEmpresa, setAccionEmpresa] = useState(null) // 'editar' | 'crear-contrato' | null
  const [mostrarFormMaquinas, setMostrarFormMaquinas] = useState(false)
  const [contratoActualId, setContratoActualId] = useState(null)
  const [contratoSeleccionado, setContratoSeleccionado] = useState(null)
  const [maquinasContrato, setMaquinasContrato] = useState([])
  const [editandoContrato, setEditandoContrato] = useState(null)
  const [agregarMaquinaForm, setAgregarMaquinaForm] = useState({ tipo: '', tarifa: '' })
  const [editandoMaquina, setEditandoMaquina] = useState(null)
  const [maquinasDisponibles, setMaquinasDisponibles] = useState([])
  const [formEditarContrato, setFormEditarContrato] = useState({ ubicacion_id: '', fecha_inicio: '', fecha_fin: '' })
  const [maquinasEditando, setMaquinasEditando] = useState([])
  const [formNuevaMaquinaEdicion, setFormNuevaMaquinaEdicion] = useState({ tipo_maquina: '', subtipo: '', tipo_pago: 'hora', monto_hora_dia: '', monto_hora_noche: '', monto_dia: '' })

  useEffect(() => {
    fetchClientes()
    fetchMaquinas()
    fetchUbicaciones()
  }, [])

  const fetchClientes = async () => {
    try {
      const res = await fetch(`${API_URL}/clientes`, { headers: { Authorization: `Bearer ${token}` } })
      setClientes(await res.json())
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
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

  const fetchUbicaciones = async () => {
    try {
      const res = await fetch(`${API_URL}/ubicaciones`, { headers: { Authorization: `Bearer ${token}` } })
      setUbicaciones(await res.json())
    } catch (err) {
      console.error(err)
    }
  }

  const handleClienteSubmit = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch(`${API_URL}/clientes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(formCliente)
      })
      if (res.ok) {
        setFormCliente({ nombre: '', rif: '', contacto: '' })
        setShowFormCliente(false)
        fetchClientes()
        alert('Cliente creado')
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleEliminarCliente = async (id, nombre) => {
    if (window.confirm(`¿Eliminar empresa "${nombre}"?`)) {
      try {
        const res = await fetch(`${API_URL}/clientes/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          fetchClientes()
          if (selectedCliente === id) {
            setSelectedCliente(null)
            setContratos([])
          }
          alert('Empresa eliminada')
        } else {
          alert('Error al eliminar empresa')
        }
      } catch (err) {
        alert('Error: ' + err.message)
      }
    }
  }

  const agregarMaquinaAlFormulario = () => {
    if (!formMaquinaContrato.tipo) {
      alert('Selecciona tipo de máquina')
      return
    }

    console.log('🔍 DEBUG formMaquinaContrato:', formMaquinaContrato)

    if (formMaquinaContrato.tipo_pago === 'diario' && !formMaquinaContrato.tarifa) {
      alert('Completa tarifa diaria')
      return
    }
    if (formMaquinaContrato.tipo_pago === 'horario' && (!formMaquinaContrato.tarifa_dia || !formMaquinaContrato.tarifa_noche)) {
      alert('Completa tarifas de día y noche')
      return
    }
    setFormContrato({
      ...formContrato,
      maquinas: [...(formContrato.maquinas || []), { ...formMaquinaContrato }]
    })
    setFormMaquinaContrato({ tipo: '', tipo_pago: 'diario', tarifa: '', tarifa_dia: '', tarifa_noche: '' })
  }

  const eliminarMaquinaDelFormulario = (idx) => {
    setFormContrato({
      ...formContrato,
      maquinas: formContrato.maquinas.filter((_, i) => i !== idx)
    })
  }

  const handleContratoSubmit = async (e) => {
    e.preventDefault()
    console.log('Validando formulario de contrato...')

    if (!formContrato.ubicacion_id) {
      alert('Selecciona ubicación')
      return
    }

    if (!formContrato.maquinas || formContrato.maquinas.length === 0) {
      alert('Agrega al menos una máquina con tarifa')
      return
    }

    try {
      // 1. Crear contrato
      const payloadContrato = {
        cliente_id: parseInt(selectedCliente),
        ubicacion_id: parseInt(formContrato.ubicacion_id),
        fecha_inicio: formContrato.fecha_inicio,
        fecha_fin: formContrato.fecha_fin || null
      }
      const resContrato = await fetch(`${API_URL}/clientes-contratos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payloadContrato)
      })

      if (resContrato.ok) {
        const contratoCreado = await resContrato.json()
        console.log('✅ Contrato creado:', contratoCreado)

        // Guardar máquinas del contrato
        console.log('📦 Guardando máquinas:', formContrato.maquinas)
        for (const maq of formContrato.maquinas) {
          console.log(`📤 Enviando máquina: ${maq.tipo} - Tipo: ${maq.tipo_pago}`)
          const payload = {
            tipo: maq.tipo,
            tipo_pago: maq.tipo_pago || 'diario'
          }

          if (maq.tipo_pago === 'diario') {
            payload.tarifa_diaria = parseFloat(maq.tarifa)
          } else {
            payload.tarifa_hora_dia = parseFloat(maq.tarifa_dia)
            payload.tarifa_hora_noche = parseFloat(maq.tarifa_noche)
          }

          const resMaq = await fetch(`${API_URL}/clientes-contratos/${contratoCreado.id}/maquinas-tarifas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload)
          })

          if (resMaq.ok) {
            const dataMaq = await resMaq.json()
            console.log(`✅ Máquina guardada:`, dataMaq)
          } else {
            const errorData = await resMaq.json()
            console.error(`❌ Error guardando máquina ${maq.tipo}:`, errorData)
            alert(`Error guardando ${maq.tipo}: ${errorData.error}`)
          }
        }

        setContratoActualId(contratoCreado.id)
        setFormContrato({ ubicacion_id: '', fecha_inicio: new Date().toISOString().split('T')[0], fecha_fin: '', maquinas: [] })
        setFormMaquinaContrato({ tipo: '', tipo_pago: 'diario', tarifa: '', tarifa_dia: '', tarifa_noche: '' })
        setTiposAgregados([])
        setAccionEmpresa(null)
        setMostrarFormMaquinas(false)
        setContratoSeleccionado(contratoCreado)

        setTimeout(() => {
          fetchContratos(selectedCliente)
        }, 500)

        alert('✅ Contrato y máquinas guardadas')
      } else {
        const data = await resContrato.json()
        console.error('❌ Error:', data)
        alert('Error: ' + (data.error || 'Error desconocido'))
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleEditarContrato = async (e) => {
    e.preventDefault()
    if (!formEditarContrato.ubicacion_id) {
      alert('Selecciona ubicación')
      return
    }
    try {
      // Combinar máquinas actuales con nuevas
      const todasLasMaquinas = editandoContrato.tipo
        ? editandoContrato.tipo.split(',').map(m => m.trim()).concat(maquinasEditando)
        : maquinasEditando

      const payload = {
        ubicacion_id: parseInt(formEditarContrato.ubicacion_id),
        fecha_inicio: formEditarContrato.fecha_inicio,
        fecha_fin: formEditarContrato.fecha_fin || null,
        tipo: todasLasMaquinas.join(', ')
      }
      const res = await fetch(`${API_URL}/clientes-contratos/${editandoContrato.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        alert('Contrato actualizado')
        setEditandoContrato(null)
        setMaquinasEditando([])
        fetchContratos(selectedCliente)
      } else {
        const data = await res.json()
        alert('Error: ' + (data.error || 'Error desconocido'))
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleAgregarMaquinaSubmit = async (e) => {
    e.preventDefault()

    // Validación según tipo de pago
    if (!formMaquinaContrato.tipo_maquina || !formMaquinaContrato.tipo_pago) {
      alert('Selecciona tipo de máquina y tipo de pago')
      return
    }

    // Validar subtipo si es chuto o camión
    if ((formMaquinaContrato.tipo_maquina === 'chuto' || formMaquinaContrato.tipo_maquina === 'camion') && !formMaquinaContrato.subtipo) {
      alert('Selecciona la opción específica')
      return
    }

    if (formMaquinaContrato.tipo_pago === 'hora') {
      if (!formMaquinaContrato.monto_hora_dia || !formMaquinaContrato.monto_hora_noche) {
        alert('Completa precio hora día y hora noche')
        return
      }
    } else {
      if (!formMaquinaContrato.monto_dia) {
        alert('Completa precio por día')
        return
      }
    }

    const nuevoTipo = {
      tipo_maquina: formMaquinaContrato.tipo_maquina,
      ...(formMaquinaContrato.subtipo && { subtipo: formMaquinaContrato.subtipo }),
      tipo_pago: formMaquinaContrato.tipo_pago,
      ...(formMaquinaContrato.tipo_pago === 'hora'
        ? { monto_hora_dia: parseFloat(formMaquinaContrato.monto_hora_dia), monto_hora_noche: parseFloat(formMaquinaContrato.monto_hora_noche) }
        : { monto_dia: parseFloat(formMaquinaContrato.monto_dia) }
      )
    }

    setTiposAgregados([...tiposAgregados, nuevoTipo])
    setFormMaquinaContrato({ tipo_maquina: '', subtipo: '', tipo_pago: 'hora', monto_hora_dia: '', monto_hora_noche: '', monto_dia: '' })
  }

  const handleGuardarContratoConTipos = async () => {
    if (tiposAgregados.length === 0) {
      alert('Agrega al menos un tipo de máquina')
      return
    }

    if (!contratoActualId) {
      alert('No hay contrato activo')
      return
    }

    try {
      for (const tipo of tiposAgregados) {
        const payload = {
          cliente_contrato_id: contratoActualId,
          tipo_maquina: tipo.tipo_maquina,
          tipo_pago: tipo.tipo_pago
        }

        // Agregar precios según tipo de pago
        if (tipo.tipo_pago === 'hora') {
          payload.monto_hora_dia = tipo.monto_hora_dia
          payload.monto_hora_noche = tipo.monto_hora_noche
        } else {
          payload.monto_dia = tipo.monto_dia
        }

        await fetch(`${API_URL}/clientes-contratos/maquina`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload)
        })
      }
      fetchContratos(selectedCliente)
      setTiposAgregados([])
      setMostrarFormMaquinas(false)
      alert('Tipos de máquinas guardados')
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleHorasSubmit = async (e) => {
    e.preventDefault()
    if (!selectedCliente || contratos.length === 0) {
      alert('Selecciona cliente y máquina')
      return
    }
    try {
      const res = await fetch(`${API_URL}/clientes-contratos/horas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          cliente_contrato_id: contratos[0].id,
          fecha: formHoras.fecha,
          horas: parseFloat(formHoras.horas),
          es_noche: formHoras.es_noche
        })
      })
      if (res.ok) {
        fetchHoras(selectedCliente)
        setFormHoras({ fecha: new Date().toISOString().split('T')[0], horas: '', es_noche: false })
        alert('Horas registradas')
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  // Cargar máquinas del contrato cuando se selecciona
  useEffect(() => {
    if (contratoSeleccionado?.id) {
      fetch(`${API_URL}/clientes-contratos/${contratoSeleccionado.id}/maquinas-tarifas`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(data => {
          setMaquinasContrato(Array.isArray(data) ? data : [])
          // Obtener tipos disponibles (no agregados)
          const tiposAgregados = data.map(m => m.tipo)
          setMaquinasDisponibles(['Vacuum', 'Chuto', 'Lowboy', 'Batea', 'Solador', 'Camión'].filter(t => !tiposAgregados.includes(t)))
        })
        .catch(() => setMaquinasContrato([]))
    }
  }, [contratoSeleccionado, token])

  const agregarMaquinaAlContrato = async (e) => {
    e.preventDefault()
    if (!agregarMaquinaForm.tipo || !agregarMaquinaForm.tarifa || !contratoSeleccionado) return

    try {
      const res = await fetch(`${API_URL}/clientes-contratos/${contratoSeleccionado.id}/maquinas-tarifas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          maquina_id: null, // Se busca por tipo
          tipo: agregarMaquinaForm.tipo,
          tarifa_diaria: parseFloat(agregarMaquinaForm.tarifa)
        })
      })
      if (res.ok) {
        setAgregarMaquinaForm({ tipo: '', tarifa: '' })
        setContratoSeleccionado(null)
        setTimeout(() => setContratoSeleccionado(contratoSeleccionado), 100)
        alert('Máquina agregada')
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const eliminarMaquinaDelContrato = async (maquina_id) => {
    if (!window.confirm('¿Eliminar esta máquina?')) return
    try {
      await fetch(`${API_URL}/clientes-contratos/${contratoSeleccionado.id}/maquinas-tarifas/${maquina_id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      setContratoSeleccionado(null)
      setTimeout(() => setContratoSeleccionado(contratoSeleccionado), 100)
      alert('Máquina eliminada')
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const fetchContratos = async (cliente_id) => {
    try {
      console.log('Fetching contratos for cliente:', cliente_id)
      const res = await fetch(`${API_URL}/clientes-contratos/cliente/${cliente_id}`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      console.log('Contratos response:', data)

      if (data.error) {
        console.error('Error en respuesta:', data.error)
        setContratos([])
        alert('Error al cargar contratos: ' + data.error)
      } else {
        setContratos(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error('Error fetching contratos:', err)
      setContratos([])
      alert('Error de conexión: ' + err.message)
    }
  }

  const fetchHoras = async (cliente_id) => {
    const hoy = new Date()
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().split('T')[0]
    const fin = new Date().toISOString().split('T')[0]
    try {
      const res = await fetch(`${API_URL}/clientes-contratos/horas/${cliente_id}/${inicio}/${fin}`, { headers: { Authorization: `Bearer ${token}` } })
      setHoras(await res.json())
    } catch (err) {
      console.error(err)
    }
  }

  const selectCliente = (id) => {
    console.log('Seleccionando cliente:', id)
    if (selectedCliente !== id) {
      try {
        setSelectedCliente(id)
        setAccionEmpresa(null)
        setShowFormContrato(false)
        setFormContrato({ ubicacion_id: '', fecha_inicio: new Date().toISOString().split('T')[0], fecha_fin: '' })
        setTiposAgregados([])
        setMostrarFormMaquinas(false)
        setContratoSeleccionado(null)
        console.log('Estados reseteados, llamando fetchContratos...')
        fetchContratos(id)
        fetchHoras(id)
      } catch (err) {
        console.error('Error en selectCliente:', err)
        alert('Error: ' + err.message)
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold" style={{ color: '#d4a03a' }}>📜 Contratos</h1>
        <button onClick={() => setShowFormCliente(!showFormCliente)} className="flex items-center gap-2 px-4 py-2 rounded text-sm font-bold text-white" style={{ background: '#d4a03a', color: '#0e0f11' }}>
          <Plus size={16} /> Nuevo Cliente
        </button>
      </div>

      {showFormCliente && (
        <form onSubmit={handleClienteSubmit} className="p-4 rounded space-y-3" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <div className="grid grid-cols-3 gap-3">
            <input type="text" placeholder="Nombre *" value={formCliente.nombre} onChange={(e) => setFormCliente({ ...formCliente, nombre: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
            <input type="text" placeholder="RIF" value={formCliente.rif} onChange={(e) => setFormCliente({ ...formCliente, rif: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
            <input type="text" placeholder="Contacto" value={formCliente.contacto} onChange={(e) => setFormCliente({ ...formCliente, contacto: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
            <button type="submit" className="col-span-3 px-4 py-2 rounded font-bold text-white" style={{ background: '#4cb07a' }}>Guardar</button>
          </div>
        </form>
      )}

      {/* GRID EMPRESAS */}
      <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
        <h2 className="text-lg font-bold mb-3" style={{ color: '#d4a03a' }}>Empresas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto">
          {clientes.map(c => (
            <div
              key={c.id}
              className="p-3 rounded transition-all space-y-2"
              style={{
                background: selectedCliente === c.id ? '#d4a03a40' : '#0e0f1140',
                border: `1px solid ${selectedCliente === c.id ? '#d4a03a' : '#2e3238'}`
              }}
            >
              <button
                onClick={() => selectCliente(c.id)}
                className="w-full text-left"
                style={{
                  color: selectedCliente === c.id ? '#d4a03a' : '#a3aab3'
                }}
              >
                <p className="font-bold">{c.nombre}</p>
                <p className="text-xs">{c.rif}</p>
              </button>
              <button
                onClick={() => handleEliminarCliente(c.id, c.nombre)}
                className="w-full text-xs px-2 py-1 rounded text-red-400 hover:text-red-200 border border-red-400"
              >
                🗑️ Eliminar
              </button>
            </div>
          ))}
        </div>
      </div>

      {selectedCliente && (
        <>
          {/* PANEL DE ACCIONES */}
          <div className="p-4 rounded space-y-3" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
            {clientes.find(c => c.id === selectedCliente) && (
              <div className="mb-3 p-3 rounded" style={{ background: '#0e0f1140' }}>
                <p style={{ color: '#d4a03a', fontWeight: 'bold' }}>
                  Empresa: {clientes.find(c => c.id === selectedCliente)?.nombre}
                </p>
                <p style={{ color: '#a3aab3', fontSize: '0.85rem' }}>
                  RIF: {clientes.find(c => c.id === selectedCliente)?.rif}
                </p>
              </div>
            )}
            {!accionEmpresa && (
              <div className="flex gap-2">
                <button onClick={() => setAccionEmpresa('editar')} className="flex-1 px-4 py-2 rounded font-bold text-sm text-white" style={{ background: '#5fa3b5' }}>
                  ✏️ Editar Empresa
                </button>
                <button onClick={() => setAccionEmpresa('crear-contrato')} className="flex-1 px-4 py-2 rounded font-bold text-sm text-white" style={{ background: '#4cb07a' }}>
                  ➕ Crear Nuevo Contrato
                </button>
              </div>
            )}
          </div>

          {/* CONTRATOS */}
          <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
            {/* CREAR CONTRATO CUANDO ACCION ES CREAR-CONTRATO */}
            {accionEmpresa === 'crear-contrato' && (
              <>
                <div className="flex justify-between items-center mb-3">
                  <h2 className="text-lg font-bold" style={{ color: '#d4a03a' }}>Crear Nuevo Contrato</h2>
                  <button onClick={() => setAccionEmpresa(null)} className="text-sm px-3 py-1 rounded text-gray-400 hover:text-white border border-gray-600">
                    ✕ Cancelar
                  </button>
                </div>
                <form onSubmit={handleContratoSubmit} className="mb-4 p-4 rounded space-y-3" style={{ background: '#0e0f1140' }}>
                  <div className="space-y-2">
                    <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Ubicación del Contrato *</label>
                    <select value={formContrato.ubicacion_id} onChange={(e) => setFormContrato({ ...formContrato, ubicacion_id: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                      <option value="">Selecciona una ubicación</option>
                      {ubicaciones.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Fecha de Inicio *</label>
                      <input type="date" value={formContrato.fecha_inicio} onChange={(e) => setFormContrato({ ...formContrato, fecha_inicio: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
                    </div>
                    <div className="space-y-2">
                      <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Fecha de Fin</label>
                      <input type="date" value={formContrato.fecha_fin} onChange={(e) => setFormContrato({ ...formContrato, fecha_fin: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
                    </div>
                  </div>
                  {/* AGREGAR MÁQUINAS AL CONTRATO */}
                  <div className="p-3 rounded space-y-2 border-t-2 border-gray-600 mt-4" style={{ background: '#0e0f1140' }}>
                    <p style={{ color: '#d4a03a', fontWeight: 'bold', fontSize: '0.9rem' }}>➕ Tipos de Máquinas</p>

                    <div className="grid grid-cols-2 gap-2">
                      <select value={formMaquinaContrato.tipo} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tipo: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                        <option value="">Tipo</option>
                        {['Vacuum', 'Chuto', 'Lowboy', 'Batea', 'Soldador', 'Camión'].map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <select value={formMaquinaContrato.tipo_pago} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tipo_pago: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                        <option value="diario">Por Día</option>
                        <option value="horario">Por Horas</option>
                      </select>
                    </div>

                    {formMaquinaContrato.tipo === 'Camión' && (
                      <select value={formMaquinaContrato.camion_tipo || ''} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, camion_tipo: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                        <option value="">Tipo de Camión</option>
                        <option value="Soldador">Soldador</option>
                        <option value="Transporte">Transporte</option>
                      </select>
                    )}

                    {formMaquinaContrato.tipo_pago === 'diario' ? (
                      <input type="number" placeholder="Tarifa diaria" value={formMaquinaContrato.tarifa} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tarifa: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} step="0.01" />
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <input type="number" placeholder="Tarifa día" value={formMaquinaContrato.tarifa_dia} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tarifa_dia: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} step="0.01" />
                        <input type="number" placeholder="Tarifa noche" value={formMaquinaContrato.tarifa_noche} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tarifa_noche: e.target.value })} className="p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} step="0.01" />
                      </div>
                    )}

                    <button type="button" onClick={agregarMaquinaAlFormulario} className="w-full px-3 py-2 rounded text-sm font-bold" style={{ background: '#5cb85c', color: 'white' }}>Agregar Máquina</button>

                    {/* LISTA DE MÁQUINAS AGREGADAS */}
                    {formContrato.maquinas && formContrato.maquinas.length > 0 && (
                      <div className="p-2 rounded space-y-1" style={{ background: '#0e0f11', border: '1px solid #2e3238' }}>
                        {formContrato.maquinas.map((m, idx) => (
                          <div key={idx} className="flex justify-between items-center p-2 rounded" style={{ background: '#1a1d21' }}>
                            <span style={{ color: '#f4f1ea', fontSize: '0.9rem' }}>{m.tipo} - ${m.tarifa}/día</span>
                            <button type="button" onClick={() => eliminarMaquinaDelFormulario(idx)} className="text-xs px-2 py-1 rounded" style={{ background: '#d9534f', color: 'white' }}>🗑️</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button type="submit" className="w-full px-4 py-2 rounded font-bold text-sm text-white mt-3" style={{ background: '#4cb07a' }}>✓ Crear Contrato con Máquinas</button>
                </form>
              </>
            )}

            {/* AGREGAR MÁQUINAS AL CONTRATO - Se muestra si hay contratos O si se acaba de crear O si hay máquinas agregadas */}
            {(contratos.length > 0 || mostrarFormMaquinas || tiposAgregados.length > 0) && (
              <>
                <div className="flex justify-between items-center mb-3">
                  <h2 className="text-lg font-bold" style={{ color: '#d4a03a' }}>Tipos de Máquinas</h2>
                  <button onClick={() => setMostrarFormMaquinas(!mostrarFormMaquinas)} className="text-sm px-3 py-1 rounded" style={{ background: '#d4a03a', color: '#0e0f11' }}>
                    {mostrarFormMaquinas ? '✕ Cerrar' : '+ Agregar Tipo'}
                  </button>
                </div>

                {mostrarFormMaquinas && (
                  <form onSubmit={handleAgregarMaquinaSubmit} className="mb-4 p-4 rounded space-y-3" style={{ background: '#0e0f1140' }}>
                    <div className="space-y-2">
                      <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Tipo de Máquina *</label>
                      <select value={formMaquinaContrato.tipo_maquina} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tipo_maquina: e.target.value, subtipo: '' })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                        <option value="">Selecciona tipo</option>
                        {[...new Set(maquinas.map(m => m.tipo))].map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
                      </select>
                    </div>

                    {formMaquinaContrato.tipo_maquina === 'chuto' && (
                      <div className="space-y-2">
                        <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>¿Con cuál maquinaria? *</label>
                        <select value={formMaquinaContrato.subtipo} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, subtipo: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                          <option value="">Selecciona</option>
                          <option value="vacuum">Con Vacuum</option>
                          <option value="lowboy">Con Lowboy</option>
                          <option value="batea">Con Batea</option>
                          <option value="solo">Solo Chuto</option>
                        </select>
                      </div>
                    )}

                    {formMaquinaContrato.tipo_maquina === 'camion' && (
                      <div className="space-y-2">
                        <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Tipo de trabajo *</label>
                        <select value={formMaquinaContrato.subtipo} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, subtipo: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                          <option value="">Selecciona</option>
                          <option value="soldador">Soldador</option>
                          <option value="diario">Diario</option>
                        </select>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Tipo de Pago *</label>
                      <select value={formMaquinaContrato.tipo_pago} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, tipo_pago: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}>
                        <option value="hora">⏰ Por Hora</option>
                        <option value="dia">📅 Por Día Trabajado</option>
                      </select>
                    </div>

                    {formMaquinaContrato.tipo_pago === 'hora' ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                          <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>$ Hora Día *</label>
                          <input type="number" placeholder="Ej: 50" step="0.01" value={formMaquinaContrato.monto_hora_dia} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, monto_hora_dia: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
                        </div>
                        <div className="space-y-2">
                          <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>$ Hora Noche *</label>
                          <input type="number" placeholder="Ej: 75" step="0.01" value={formMaquinaContrato.monto_hora_noche} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, monto_hora_noche: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <label style={{ color: '#a3aab3', fontSize: '0.85rem' }}>$ Por Día Trabajado *</label>
                        <input type="number" placeholder="Ej: 500" step="0.01" value={formMaquinaContrato.monto_dia} onChange={(e) => setFormMaquinaContrato({ ...formMaquinaContrato, monto_dia: e.target.value })} className="w-full p-2 rounded text-sm" style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }} />
                      </div>
                    )}

                    <button type="submit" className="w-full px-3 py-2 rounded font-bold text-sm text-white" style={{ background: '#4cb07a' }}>✓ Agregar Tipo</button>

                    {tiposAgregados.length > 0 && (
                      <button type="button" onClick={handleGuardarContratoConTipos} className="w-full px-3 py-2 rounded font-bold text-sm text-white" style={{ background: '#5fa3b5' }}>
                        💾 Guardar Contrato con Tipos ({tiposAgregados.length})
                      </button>
                    )}
                  </form>
                )}

                {/* LISTA DE TIPOS AGREGADOS */}
                {tiposAgregados.length > 0 && (
                  <div className="mb-3 p-3 rounded space-y-3" style={{ background: '#0e0f1140' }}>
                    <p style={{ color: '#d4a03a', fontWeight: 'bold', fontSize: '0.85rem' }}>Tipos agregados: {tiposAgregados.length}</p>
                    {tiposAgregados.map((tipo, idx) => (
                      <div key={idx} className="text-sm" style={{ color: '#a3aab3' }}>
                        • {tipo.tipo_maquina}{tipo.subtipo ? ` (${tipo.subtipo})` : ''} - {tipo.tipo_pago === 'hora' ? `$${tipo.monto_hora_dia}/hora día, $${tipo.monto_hora_noche}/hora noche` : `$${tipo.monto_dia}/día`}
                      </div>
                    ))}
                    <div className="flex gap-2 pt-2">
                      <button onClick={() => { setMostrarFormMaquinas(false); setTiposAgregados([]); setContratoActualId(null) }} className="flex-1 px-3 py-2 rounded font-bold text-sm text-white" style={{ background: '#4cb07a' }}>
                        ➕ Crear Otro Contrato
                      </button>
                      <button onClick={() => { setMostrarFormMaquinas(false); setAccionEmpresa(null); setContratoActualId(null) }} className="flex-1 px-3 py-2 rounded font-bold text-sm text-white border border-gray-600" style={{ background: 'transparent', color: '#a3aab3' }}>
                        ✓ Listo
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* LISTADO DE CONTRATOS CREADOS - CLICKEABLE */}
            <div className="mb-4 p-4 rounded" style={{ background: '#0e0f1140', border: '1px solid #2e3238' }}>
              <h3 style={{ color: '#d4a03a', fontWeight: 'bold', marginBottom: '0.75rem' }}>📋 Contratos Creados: {contratos.length}</h3>
              {contratos.length > 0 ? (
                <div className="space-y-2">
                  {contratos.map(contrato => {
                    const fecha = new Date(contrato.fecha_inicio);
                    const fechaFormato = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    const isSelected = contratoSeleccionado?.id === contrato.id;

                    return (
                      <div key={contrato.id}>
                        <button
                          onClick={() => setContratoSeleccionado(isSelected ? null : contrato)}
                          className="w-full p-3 rounded text-left"
                          style={{
                            background: isSelected ? '#1a4d2e' : '#08090a',
                            border: isSelected ? '2px solid #4cb07a' : '1px solid #2e3238',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          <p style={{ color: '#f4f1ea', fontWeight: 'bold' }}>
                            📅 {fechaFormato}
                          </p>
                        </button>

                        {isSelected && (
                          <div className="p-4 rounded mt-2 space-y-3" style={{ background: '#08090a', border: '1px solid #4cb07a' }}>
                            <div>
                              <p style={{ color: '#d4a03a', fontWeight: 'bold', marginBottom: '0.5rem' }}>📍 Ubicación</p>
                              <p style={{ color: '#f4f1ea' }}>{contrato.ubicacion_nombre || 'Sin nombre'}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <p style={{ color: '#d4a03a', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '0.3rem' }}>📅 Inicio</p>
                                <p style={{ color: '#a3aab3', fontSize: '0.85rem' }}>
                                  {new Date(contrato.fecha_inicio).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                </p>
                              </div>
                              {contrato.fecha_fin ? (
                                <div>
                                  <p style={{ color: '#d4a03a', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '0.3rem' }}>📅 Fin</p>
                                  <p style={{ color: '#a3aab3', fontSize: '0.85rem' }}>
                                    {new Date(contrato.fecha_fin).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                  </p>
                                </div>
                              ) : (
                                <div>
                                  <p style={{ color: '#d4a03a', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '0.3rem' }}>🟢 Estado</p>
                                  <p style={{ color: '#4cb07a', fontSize: '0.85rem' }}>Vigente</p>
                                </div>
                              )}
                            </div>

                            <div>
                              <p style={{ color: '#d4a03a', fontWeight: 'bold', marginBottom: '0.5rem' }}>🚜 Máquinas y Tarifas</p>
                              {maquinasContrato.length > 0 ? (
                                <div className="space-y-2 pl-3 border-l-2 border-gray-600">
                                  {maquinasContrato.map((m) => (
                                    <div key={m.id} className="flex justify-between items-center p-2 rounded" style={{ background: '#0e0f1140' }}>
                                      <div>
                                        <p style={{ color: '#f4f1ea', fontSize: '0.9rem' }}>{m.tipo}</p>
                                        <p style={{ color: '#4cb07a', fontSize: '0.8rem' }}>${m.tarifa_diaria}/día</p>
                                      </div>
                                      <div className="flex gap-2">
                                        <button
                                          onClick={() => {
                                            setEditandoMaquina(m)
                                            setAgregarMaquinaForm({ tipo: m.tipo, tarifa: m.tarifa_diaria })
                                          }}
                                          className="text-xs px-2 py-1 rounded"
                                          style={{ background: '#5cb85c', color: 'white' }}
                                        >
                                          ✏️
                                        </button>
                                        <button
                                          onClick={() => eliminarMaquinaDelContrato(m.maquina_id)}
                                          className="text-xs px-2 py-1 rounded"
                                          style={{ background: '#d9534f', color: 'white' }}
                                        >
                                          🗑️
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Sin máquinas registradas</p>
                              )}
                            </div>

                            {/* AGREGAR MÁQUINA AL CONTRATO */}
                            <form onSubmit={agregarMaquinaAlContrato} className="p-3 rounded space-y-2" style={{ background: '#0e0f1140', border: '1px solid #2e3238' }}>
                              <p style={{ color: '#d4a03a', fontWeight: 'bold', fontSize: '0.9rem' }}>➕ Agregar Máquina</p>
                              <select
                                value={agregarMaquinaForm.tipo}
                                onChange={(e) => setAgregarMaquinaForm({ ...agregarMaquinaForm, tipo: e.target.value })}
                                className="w-full p-2 rounded text-sm"
                                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                              >
                                <option value="">Selecciona tipo</option>
                                {maquinasDisponibles.map(t => <option key={t} value={t}>{t}</option>)}
                              </select>
                              <input
                                type="number"
                                placeholder="Tarifa diaria"
                                value={agregarMaquinaForm.tarifa}
                                onChange={(e) => setAgregarMaquinaForm({ ...agregarMaquinaForm, tarifa: e.target.value })}
                                className="w-full p-2 rounded text-sm"
                                style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                                step="0.01"
                              />
                              <button type="submit" className="w-full p-2 rounded text-sm font-bold" style={{ background: '#4cb07a', color: 'white' }}>
                                Guardar Máquina
                              </button>
                            </form>
                            <div className="grid grid-cols-2 gap-2 mt-3">
                              <button
                                onClick={() => {
                                  setEditandoContrato(contrato)
                                  setFormEditarContrato({
                                    ubicacion_id: contrato.ubicacion_id?.toString() || '',
                                    fecha_inicio: contrato.fecha_inicio,
                                    fecha_fin: contrato.fecha_fin || ''
                                  })
                                }}
                                className="px-3 py-2 rounded font-bold text-sm text-white"
                                style={{ background: '#5cb85c' }}
                              >
                                ✏️ Editar
                              </button>
                              <button
                                onClick={async () => {
                                  if (window.confirm('¿Eliminar este contrato?')) {
                                    try {
                                      const res = await fetch(`${API_URL}/clientes-contratos/${contrato.id}`, {
                                        method: 'DELETE',
                                        headers: { Authorization: `Bearer ${token}` }
                                      })
                                      if (res.ok) {
                                        alert('Contrato eliminado')
                                        fetchContratos(selectedCliente)
                                        setContratoSeleccionado(null)
                                      } else {
                                        alert('Error al eliminar contrato')
                                      }
                                    } catch (err) {
                                      alert('Error: ' + err.message)
                                    }
                                  }
                                }}
                                className="px-3 py-2 rounded font-bold text-sm text-white"
                                style={{ background: '#d9534f' }}
                              >
                                🗑️ Eliminar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ color: '#a3aab3', fontSize: '0.85rem' }}>Sin contratos creados aún</p>
              )}
            </div>

            {/* FORMULARIO EDITAR CONTRATO */}
            {editandoContrato && (
              <div className="mb-4 p-4 rounded" style={{ background: '#181a1e', border: '2px solid #5cb85c' }}>
                <h3 style={{ color: '#d4a03a', fontWeight: 'bold', marginBottom: '0.75rem' }}>✏️ Editar Contrato</h3>
                <form onSubmit={handleEditarContrato} className="space-y-3">
                  <select
                    value={formEditarContrato.ubicacion_id}
                    onChange={(e) => setFormEditarContrato({ ...formEditarContrato, ubicacion_id: e.target.value })}
                    className="w-full p-2 rounded text-sm"
                    style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                  >
                    <option value="">Ubicación *</option>
                    {ubicaciones.map(u => (
                      <option key={u.id} value={u.id}>{u.nombre}</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={formEditarContrato.fecha_inicio}
                      onChange={(e) => setFormEditarContrato({ ...formEditarContrato, fecha_inicio: e.target.value })}
                      className="p-2 rounded text-sm"
                      style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                    />
                    <input
                      type="date"
                      value={formEditarContrato.fecha_fin}
                      onChange={(e) => setFormEditarContrato({ ...formEditarContrato, fecha_fin: e.target.value })}
                      className="p-2 rounded text-sm"
                      style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                    />
                  </div>

                  {/* MÁQUINAS EN EDICIÓN */}
                  <div style={{ borderTop: '1px solid #2e3238', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
                    <p style={{ color: '#d4a03a', fontWeight: 'bold', marginBottom: '0.5rem' }}>🚜 Máquinas del Contrato</p>

                    {/* MÁQUINAS ACTUALES */}
                    {editandoContrato?.tipo && (
                      <div className="mb-3 space-y-2">
                        {editandoContrato.tipo.split(',').map((maquina, idx) => (
                          <div key={idx} className="p-2 rounded" style={{ background: '#08090a', border: '1px solid #2e3238' }}>
                            <p style={{ color: '#a3aab3', fontSize: '0.85rem' }}>• {maquina.trim()}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* AGREGAR NUEVA MÁQUINA */}
                    <div className="space-y-2">
                      <select
                        value={formNuevaMaquinaEdicion.tipo_maquina}
                        onChange={(e) => setFormNuevaMaquinaEdicion({ ...formNuevaMaquinaEdicion, tipo_maquina: e.target.value, subtipo: '' })}
                        className="w-full p-2 rounded text-sm"
                        style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                      >
                        <option value="">Tipo de máquina</option>
                        <option value="vacuum">Vacuum</option>
                        <option value="soldador">Soldador</option>
                        <option value="camion">Camión</option>
                        <option value="chuto">Chuto</option>
                        <option value="batea">Batea</option>
                        <option value="lowboy">Lowboy</option>
                      </select>

                      {(formNuevaMaquinaEdicion.tipo_maquina === 'chuto' || formNuevaMaquinaEdicion.tipo_maquina === 'camion') && (
                        <select
                          value={formNuevaMaquinaEdicion.subtipo}
                          onChange={(e) => setFormNuevaMaquinaEdicion({ ...formNuevaMaquinaEdicion, subtipo: e.target.value })}
                          className="w-full p-2 rounded text-sm"
                          style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                        >
                          <option value="">Selecciona opción</option>
                          {formNuevaMaquinaEdicion.tipo_maquina === 'chuto' && (
                            <>
                              <option value="Con Vacuum">Con Vacuum</option>
                              <option value="Con Lowboy">Con Lowboy</option>
                              <option value="Con Batea">Con Batea</option>
                              <option value="Solo Chuto">Solo Chuto</option>
                            </>
                          )}
                          {formNuevaMaquinaEdicion.tipo_maquina === 'camion' && (
                            <>
                              <option value="Soldador">Soldador</option>
                              <option value="Diario">Diario</option>
                            </>
                          )}
                        </select>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={formNuevaMaquinaEdicion.tipo_pago}
                          onChange={(e) => setFormNuevaMaquinaEdicion({ ...formNuevaMaquinaEdicion, tipo_pago: e.target.value })}
                          className="p-2 rounded text-sm"
                          style={{ background: '#08090a', color: '#f4f1ea', border: '1px solid #2e3238' }}
                        >
                          <option value="hora">Por Hora</option>
                          <option value="dia">Por Día</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (!formNuevaMaquinaEdicion.tipo_maquina) {
                              alert('Selecciona tipo de máquina')
                              return
                            }
                            if ((formNuevaMaquinaEdicion.tipo_maquina === 'chuto' || formNuevaMaquinaEdicion.tipo_maquina === 'camion') && !formNuevaMaquinaEdicion.subtipo) {
                              alert('Selecciona la opción específica')
                              return
                            }
                            const nuevaMaquina = formNuevaMaquinaEdicion.subtipo
                              ? `${formNuevaMaquinaEdicion.tipo_maquina} (${formNuevaMaquinaEdicion.subtipo})`
                              : formNuevaMaquinaEdicion.tipo_maquina
                            setMaquinasEditando([...maquinasEditando, nuevaMaquina])
                            setFormNuevaMaquinaEdicion({ tipo_maquina: '', subtipo: '', tipo_pago: 'hora', monto_hora_dia: '', monto_hora_noche: '', monto_dia: '' })
                          }}
                          className="px-3 py-2 rounded font-bold text-sm text-white"
                          style={{ background: '#4cb07a' }}
                        >
                          + Agregar
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded font-bold text-white"
                      style={{ background: '#5cb85c' }}
                    >
                      ✓ Guardar Cambios
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditandoContrato(null)}
                      className="px-4 py-2 rounded font-bold text-white"
                      style={{ background: '#6c757d' }}
                    >
                      ✕ Cancelar
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

        </>
      )}
    </div>
  )
}
