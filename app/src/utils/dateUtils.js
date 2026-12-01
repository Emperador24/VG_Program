// Convierte fecha local (YYYY-MM-DD) a formato seguro para BD
// Evita problemas de timezone: PostgreSQL recibe DATE y respeta exactamente
export const formatFechaParaBD = (fechaString) => {
  if (!fechaString) return null
  // La fecha viene como "2026-12-01" del input date
  // Lo pasamos tal cual, PostgreSQL lo interpreta correctamente como DATE
  return fechaString
}

// Parsea una fecha de BD que viene como ISO string
export const parseFechaDeBD = (fechaString) => {
  if (!fechaString) return ''
  // Si viene como "2026-12-01T00:00:00.000Z", extraer solo fecha
  return fechaString.split('T')[0]
}
