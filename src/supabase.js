// Conexión con Supabase (base de datos de la Farmacia).
// Las credenciales se leen del archivo .env (no se suben a GitHub).
const SB_URL = import.meta.env.VITE_SUPABASE_URL
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!SB_URL || !SB_KEY) {
  document.body.innerHTML =
    '<p style="font-family:sans-serif;padding:2rem;color:#b91c1c">' +
    'Faltan las credenciales de Supabase. Revisá el archivo <b>.env</b>.</p>'
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env')
}

// Helper genérico para leer/escribir en la API REST de Supabase (PostgREST).
//   method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
//   table:  nombre de la tabla, p. ej. 'recetas'
//   data:   objeto a enviar (en POST/PATCH), o null
//   params: query string de PostgREST, p. ej. '?id=eq.5&select=*'
export async function sb(method, table, data, params = '') {
  const h = {
    apikey: SB_KEY,
    Authorization: `Bearer ${SB_KEY}`,
    'Content-Type': 'application/json',
  }
  if (method !== 'DELETE') h['Prefer'] = 'return=representation'
  const r = await fetch(`${SB_URL}/rest/v1/${table}${params}`, {
    method,
    headers: h,
    body: data ? JSON.stringify(data) : undefined,
  })
  if (!r.ok) {
    const e = await r.json().catch(() => ({}))
    throw new Error(e.message || 'Error ' + r.status)
  }
  const t = await r.text()
  return t ? JSON.parse(t) : []
}

// Igual que sb('GET', ...), pero trae TODAS las filas de la tabla.
//
// ¿Por qué hace falta? Supabase corta cualquier consulta en 1000 filas (opción
// "Max rows" del proyecto) e IGNORA el limit que se le pida. No da error: devuelve
// menos filas y listo. Por eso una tabla de 1262 filas se leía incompleta y las
// prescripciones más nuevas no aparecían en Datos ni en el Dashboard.
//
// Este helper pide de a `page` filas y va avanzando hasta que el servidor no
// devuelve nada más, así que funciona por más que la base siga creciendo.
export async function sbAll(table, params = '', page = 1000) {
  const q = new URLSearchParams(params.replace(/^\?/, ''))
  q.delete('limit')
  q.delete('offset')
  // Paginar exige un orden estable y único: si no, entre página y página se pueden
  // repetir o perder filas. Nos aseguramos de que el id sea siempre el desempate.
  const order = q.get('order')
  if (!order) q.set('order', 'id.asc')
  else if (!/\bid\./.test(order)) q.set('order', `${order},id.asc`)

  const out = []
  for (let offset = 0; ;) {
    q.set('limit', String(page))
    q.set('offset', String(offset))
    const chunk = await sb('GET', table, null, '?' + q)
    out.push(...chunk)
    // Cortamos solo con una respuesta vacía: nunca asumimos que el servidor nos dio
    // las `page` filas que pedimos (justamente el tope que causó el problema).
    if (!chunk.length) return out
    offset += chunk.length
  }
}
