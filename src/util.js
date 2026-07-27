// Funciones auxiliares compartidas por varias pantallas.

// Escapa comillas simples para poder incrustar un texto dentro de un
// atributo onclick="fn('...')" sin romper el HTML.
export function esc(s) {
  return String(s).replace(/'/g, "\\'")
}

// Escapa un texto para usarlo dentro de un atributo HTML con comillas dobles.
export function escAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

// Convierte el error crudo de la base en un mensaje entendible.
// La base tiene un índice único (paciente_id + nombre) en `plantillas`.
export function msgErrPlantilla(e) {
  return /plantillas_paciente_nombre_uniq|duplicate key/i.test(e.message || '')
    ? 'Ya existe una plantilla con ese nombre para este paciente. Elegí otro nombre.'
    : 'Error: ' + e.message
}

// Compara dos nombres ignorando mayúsculas y espacios sobrantes.
export function mismoNombre(a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
}

// Devuelve los últimos n meses como 'YYYY-MM' (n=0 => últimos 60).
export function getMeses(n) {
  const r = [], d = new Date(), t = n > 0 ? n : 60
  for (let i = t - 1; i >= 0; i--) {
    const dd = new Date(d.getFullYear(), d.getMonth() - i, 1)
    r.push(dd.toISOString().slice(0, 7))
  }
  return r
}

// Formatea un mes 'YYYY-MM' a algo como 'Jul 25'.
export function fmtM(s) {
  const [y, m] = s.split('-')
  return ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][+m - 1] + ' ' + y.slice(2)
}

// Diferencia en días entre dos fechas ISO (o null si falta alguna).
export function ddiff(a, b) {
  if (!a || !b) return null
  return Math.round((new Date(b) - new Date(a)) / 86400000)
}
