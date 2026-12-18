import { useEffect, useState } from 'react'
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { useApi } from '../hooks/useApi'

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

const formatFecha = (fechaIso) => {
  if (!fechaIso) return '-'
  try {
    const fechaStr = typeof fechaIso === 'string' ? fechaIso.split('T')[0] : fechaIso
    const fecha = new Date(fechaStr)
    if (isNaN(fecha.getTime())) return '-'
    const opciones = { day: '2-digit', month: '2-digit', year: 'numeric' }
    return fecha.toLocaleDateString('es-ES', opciones)
  } catch (err) {
    return '-'
  }
}

const formatDinero = (monto) => {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(monto || 0)
}

export default function Dashboard() {
  const [kpis, setKpis] = useState({ gastoHoy: 0, gastoSemana: 0, gastoMes: 0, ingresosMes: 0, ganancia: 0 })
  const { data: flota, loading: flotaLoading } = useApi(`${API_URL}/maquinas`)
  const { data: gastosPorCategoria, loading: categLoading } = useApi(`${API_URL}/dashboard/gastos-categoria`)
  const [alertas, setAlertas] = useState([])
  const [ultGastos, setUltGastos] = useState([])
  const [ultIngresos, setUltIngresos] = useState([])
  const token = localStorage.getItem('token')

  useEffect(() => {
    // Cargar KPIs
    fetch(`${API_URL}/dashboard/kpis`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async res => {
        const data = await res.json()
        console.log('📊 KPI Response:', data)
        if (!res.ok) {
          console.error('KPI Error:', data)
          return null
        }
        return data
      })
      .then(data => {
        if (data) {
          console.log('✅ KPIs set:', data)
          setKpis({
            gastoHoy: data.gastoHoy || 0,
            gastoSemana: data.gastoSemana || 0,
            gastoMes: data.gastoMes || 0,
            ingresosMes: data.ingresoMes || 0,
            ganancia: (data.ingresoMes || 0) - (data.gastoMes || 0),
          })
        }
      })
      .catch(err => console.error('KPI Error:', err))

    // Cargar alertas
    fetch(`${API_URL}/dashboard/alertas`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setAlertas(Array.isArray(data) ? data : []))
      .catch(err => console.error('Alertas Error:', err))

    // Cargar últimos gastos
    fetch(`${API_URL}/dashboard/ultimos-gastos`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setUltGastos(Array.isArray(data) ? data : []))
      .catch(err => console.error('Últimos gastos Error:', err))

    // Cargar últimos ingresos
    fetch(`${API_URL}/dashboard/ultimos-ingresos`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setUltIngresos(Array.isArray(data) ? data : []))
      .catch(err => console.error('Últimos ingresos Error:', err))
  }, [token])

  const flotaFiltrada = Array.isArray(flota) ? flota.slice(0, 5) : []
  const estadosColor = {
    trabajando: '#4cb07a',
    taller: '#f07a35',
    parada: '#ef6b5e'
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold" style={{ color: '#d4a03a' }}>
        Dashboard
      </h1>

      {/* KPI Cards - NUEVOS (sin dependencias de estado) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'GASTO HOY', value: kpis.gastoHoy, color: '#d4a03a' },
          { label: 'GASTO SEMANA', value: kpis.gastoSemana, color: '#d4a03a' },
          { label: 'GASTO MES', value: kpis.gastoMes, color: '#d4a03a' },
          { label: 'INGRESOS MES', value: kpis.ingresosMes, color: '#5fa3b5' },
        ].map((kpi, idx) => (
          <div key={idx} className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
            <p className="text-xs text-gray-400 mb-1">{kpi.label}</p>
            <p className="text-2xl font-bold" style={{ color: kpi.color }}>
              {formatDinero(kpi.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Ganancia Card */}
      <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
        <p className="text-xs text-gray-400 mb-2">GANANCIA MES</p>
        <p className="text-3xl font-bold" style={{ color: kpis.ganancia >= 0 ? '#4cb07a' : '#ef6b5e' }}>
          {formatDinero(kpis.ganancia)}
        </p>
        <p className="text-xs text-gray-500 mt-2">
          Ingresos {formatDinero(kpis.ingresosMes)} - Gastos {formatDinero(kpis.gastoMes)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Flota */}
        <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold mb-4" style={{ color: '#d4a03a' }}>Flota Hoy</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {flotaLoading ? (
              <div className="text-gray-400">Cargando...</div>
            ) : flotaFiltrada.length > 0 ? (
              flotaFiltrada.map(maquina => (
                <div key={maquina.id} className="flex justify-between text-sm p-2 rounded" style={{ background: '#0e0f1140' }}>
                  <span className="text-gray-200">{maquina.codigo.toUpperCase()}</span>
                  <span style={{ color: estadosColor[maquina.estado] || '#a3aab3' }}>
                    {maquina.estado || 'Sin asignar'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-gray-400">Sin máquinas</p>
            )}
          </div>
        </div>

        {/* Alertas */}
        <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold mb-4" style={{ color: '#d4a03a' }}>Alertas</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {alertas.length > 0 ? (
              alertas.map((alerta, idx) => (
                <div key={idx} className="p-2 rounded text-sm" style={{ background: '#f07a3520', color: '#f07a35' }}>
                  ⚠️ {alerta.mensaje || alerta}
                </div>
              ))
            ) : (
              <p className="text-gray-400">Sin alertas</p>
            )}
          </div>
        </div>
      </div>

      {/* Gastos por Categoría */}
      {!categLoading && Array.isArray(gastosPorCategoria) && gastosPorCategoria.length > 0 && (
        <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold mb-4" style={{ color: '#d4a03a' }}>Gastos por Categoría</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={gastosPorCategoria} dataKey="total" label nameKey="nombre">
                {gastosPorCategoria.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={['#d4a03a', '#5fa3b5', '#4cb07a', '#f07a35', '#ef6b5e'][index % 5]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Últimos Gastos */}
      {ultGastos.length > 0 && (
        <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold mb-4" style={{ color: '#d4a03a' }}>Últimos Gastos</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid #2e3238' }}>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Fecha</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Categoría</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Monto USD</th>
                </tr>
              </thead>
              <tbody>
                {ultGastos.map(g => (
                  <tr key={g.id} style={{ borderBottom: '1px solid #2e3238' }}>
                    <td className="p-2">{formatFecha(g.fecha)}</td>
                    <td className="p-2">{g.categoria_nombre || '-'}</td>
                    <td className="p-2 text-yellow-500">${parseFloat(g.monto_usd).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Últimos Ingresos */}
      {ultIngresos.length > 0 && (
        <div className="p-4 rounded" style={{ background: '#181a1e', border: '1px solid #2e3238' }}>
          <h2 className="text-lg font-bold mb-4" style={{ color: '#d4a03a' }}>Últimos Ingresos</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid #2e3238' }}>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Fecha</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Cliente</th>
                  <th className="text-left p-2" style={{ color: '#d4a03a' }}>Monto USD</th>
                </tr>
              </thead>
              <tbody>
                {ultIngresos.map(i => (
                  <tr key={i.id} style={{ borderBottom: '1px solid #2e3238' }}>
                    <td className="p-2">{formatFecha(i.fecha)}</td>
                    <td className="p-2">{i.cliente_nombre || '-'}</td>
                    <td className="p-2 text-green-500">${parseFloat(i.monto_usd).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
