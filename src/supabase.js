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
