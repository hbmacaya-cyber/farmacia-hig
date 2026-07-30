// Pantalla: Datos — tabla plana (una fila por prescripción) con filtros y export CSV.
import { sbAll } from '../supabase.js'

export async function renderDatos() {
  const el = document.getElementById('v-datos')
  el.innerHTML = '<p class="loading">Cargando…</p>'
  try {
    const [recs, prods] = await Promise.all([
      sbAll('recetas', '?select=*,pacientes(nombres,apellidos,dni)&order=id.desc'),
      sbAll('recetas_productos', '?select=*'),
    ])
    const rMap = {}; recs.forEach(r => { rMap[r.id] = r })
    const filas = prods.map(p => {
      const r = rMap[p.receta_id] || {}
      return {
        receta_id: p.receta_id,
        paciente: r.pacientes ? `${r.pacientes.apellidos}, ${r.pacientes.nombres}` : '—',
        dni: r.pacientes?.dni || '—',
        medico: r.medico || '—',
        diagnostico: r.diagnostico || '—',
        fecha_recepcion: r.fecha_recepcion || '',
        fecha_envio: r.fecha_envio || '',
        fecha_disponible: r.fecha_disponible || '',
        fecha_retiro: r.fecha_retiro || '',
        estado: r.estado || '—',
        categoria: p.categoria || '—',
        producto: p.producto || '—',
        cantidad: p.cantidad || '—',
        origen: p.origen_producto || '—',
      }
    })

    const uMedicos = [...new Set(filas.map(f => f.medico))].sort()
    const uCats = [...new Set(filas.map(f => f.categoria))].sort()
    const uEstados = [...new Set(filas.map(f => f.estado))].sort()
    const uOrigenes = [...new Set(filas.map(f => f.origen))].sort()

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:16px">
        <div>
          <h2 style="font-size:20px;font-weight:600">Datos</h2>
          <p style="font-size:12px;color:var(--text2)">${recs.length} recetas · ${filas.length} filas (una por prescripción)</p>
        </div>
        <button class="btn-s btn-sm" onclick="datosExportCSV()">↓ Exportar CSV</button>
      </div>
      <div class="fbar" style="flex-wrap:wrap;gap:10px">
        <span>Paciente:</span>
        <input id="dt-pac" placeholder="Nombre o DNI…" style="width:170px" oninput="datosFilter()"/>
        <span>Médico:</span>
        <select id="dt-med" onchange="datosFilter()">
          <option value="">Todos</option>${uMedicos.map(m => `<option value="${m}">${m}</option>`).join('')}
        </select>
        <span>Categoría:</span>
        <select id="dt-cat" onchange="datosFilter()">
          <option value="">Todas</option>${uCats.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <span>Estado:</span>
        <select id="dt-est" onchange="datosFilter()">
          <option value="">Todos</option>${uEstados.map(e => `<option value="${e}">${e}</option>`).join('')}
        </select>
        <span>Origen:</span>
        <select id="dt-orig" onchange="datosFilter()">
          <option value="">Todos</option>${uOrigenes.map(o => `<option value="${o}">${o}</option>`).join('')}
        </select>
        <span>Desde:</span><input type="date" id="dt-desde" onchange="datosFilter()"/>
        <span>Hasta:</span><input type="date" id="dt-hasta" onchange="datosFilter()"/>
        <button class="btn-s btn-sm" onclick="datosClearFilters()">Limpiar filtros</button>
      </div>
      <p id="dt-count" style="font-size:12px;color:var(--text2);margin-bottom:10px"></p>
      <div style="border:1px solid var(--border);border-radius:12px;background:var(--surface);overflow:hidden">
        <table id="dt-table" style="width:100%;table-layout:fixed">
          <colgroup>
            <col style="width:4%">
            <col style="width:14%">
            <col style="width:8%">
            <col style="width:10%">
            <col style="width:7%">
            <col style="width:7%">
            <col style="width:7%">
            <col style="width:7%">
            <col style="width:8%">
            <col style="width:11%">
            <col style="width:5%">
            <col style="width:5%">
            <col style="width:7%">
          </colgroup>
          <thead style="position:sticky;top:0;z-index:1">
            <tr>
              <th onclick="datosSort('receta_id')" style="cursor:pointer">#↕</th>
              <th onclick="datosSort('paciente')" style="cursor:pointer">Paciente ↕</th>
              <th>DNI</th>
              <th onclick="datosSort('medico')" style="cursor:pointer">Médico ↕</th>
              <th onclick="datosSort('fecha_recepcion')" style="cursor:pointer">Recepción ↕</th>
              <th onclick="datosSort('fecha_disponible')" style="cursor:pointer">Disponible ↕</th>
              <th onclick="datosSort('fecha_retiro')" style="cursor:pointer">Retiro ↕</th>
              <th>Estado</th>
              <th onclick="datosSort('categoria')" style="cursor:pointer">Categoría ↕</th>
              <th onclick="datosSort('producto')" style="cursor:pointer">Producto ↕</th>
              <th>Cant.</th>
              <th>Origen</th>
              <th>Diagnóstico</th>
            </tr>
          </thead>
          <tbody id="dt-body"></tbody>
        </table>
      </div>`

    window._dtFilas = filas
    window._dtSort = { col: 'receta_id', asc: false }
    datosRender(filas)
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}

function datosFilter() {
  const pac = (document.getElementById('dt-pac')?.value || '').toLowerCase()
  const med = document.getElementById('dt-med')?.value || ''
  const cat = document.getElementById('dt-cat')?.value || ''
  const est = document.getElementById('dt-est')?.value || ''
  const orig = document.getElementById('dt-orig')?.value || ''
  const desde = document.getElementById('dt-desde')?.value || ''
  const hasta = document.getElementById('dt-hasta')?.value || ''
  const f = window._dtFilas || []
  const filtered = f.filter(r =>
    (!pac || `${r.paciente} ${r.dni}`.toLowerCase().includes(pac)) &&
    (!med || r.medico === med) && (!cat || r.categoria === cat) &&
    (!est || r.estado === est) && (!orig || r.origen === orig) &&
    (!desde || r.fecha_recepcion >= desde) && (!hasta || r.fecha_recepcion <= hasta)
  )
  datosRender(filtered)
}

function datosClearFilters() {
  ;['dt-pac', 'dt-desde', 'dt-hasta'].forEach(id => { const e = document.getElementById(id); if (e) e.value = '' })
  ;['dt-med', 'dt-cat', 'dt-est', 'dt-orig'].forEach(id => { const e = document.getElementById(id); if (e) e.value = '' })
  datosRender(window._dtFilas || [])
}

function datosSort(col) {
  const s = window._dtSort
  s.asc = (s.col === col) ? !s.asc : true
  s.col = col
  datosFilter()
}

function datosRender(data) {
  const s = window._dtSort || { col: 'receta_id', asc: false }
  const sorted = [...data].sort((a, b) => {
    const av = a[s.col] || '', bv = b[s.col] || ''
    const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv), 'es')
    return s.asc ? cmp : -cmp
  })
  const countEl = document.getElementById('dt-count')
  if (countEl) countEl.textContent = `${sorted.length.toLocaleString('es-AR')} filas${sorted.length < (window._dtFilas || []).length ? ' (filtradas)' : ''}`
  const body = document.getElementById('dt-body'); if (!body) return
  if (!sorted.length) { body.innerHTML = '<tr><td colspan="13" style="text-align:center;padding:24px;color:var(--text3)">Sin resultados.</td></tr>'; return }
  const clip = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap'
  // Tope de filas dibujadas, para que la tabla no se vuelva lenta. Si se recorta,
  // se avisa al pie (antes se recortaba en silencio y parecía que faltaban datos).
  const MAX_VISIBLE = 2000
  const aviso = sorted.length > MAX_VISIBLE
    ? `<tr><td colspan="13" style="text-align:center;padding:14px;color:var(--amber);background:var(--surface2);font-size:12px">
         Mostrando las primeras ${MAX_VISIBLE.toLocaleString('es-AR')} de ${sorted.length.toLocaleString('es-AR')} filas.
         Usá los filtros para achicar el resultado, o "Exportar CSV" que sí incluye todo.</td></tr>`
    : ''
  body.innerHTML = sorted.slice(0, MAX_VISIBLE).map(r => `<tr>
    <td class="mono" style="font-size:11px;color:var(--text3);${clip}">${r.receta_id}</td>
    <td style="font-weight:500;${clip}" title="${r.paciente}">${r.paciente}</td>
    <td class="mono" style="font-size:11px;${clip}">${r.dni}</td>
    <td style="${clip}" title="${r.medico}">${r.medico}</td>
    <td class="mono" style="font-size:11px;${clip}">${r.fecha_recepcion || '—'}</td>
    <td class="mono" style="font-size:11px;${clip}">${r.fecha_disponible || '—'}</td>
    <td class="mono" style="font-size:11px;${clip}">${r.fecha_retiro || '—'}</td>
    <td><span class="badge b-${r.estado || 'pendiente'}" style="font-size:10px">${r.estado}</span></td>
    <td style="color:var(--text3);font-size:11px;${clip}" title="${r.categoria}">${r.categoria}</td>
    <td style="font-weight:500;${clip}" title="${r.producto}">${r.producto}</td>
    <td style="font-size:12px;${clip}">${r.cantidad}</td>
    <td><span class="badge ${r.origen === 'GEMPRO' ? 'b-info' : 'b-ok'}" style="font-size:10px">${r.origen}</span></td>
    <td style="color:var(--text2);font-size:11px;${clip}" title="${r.diagnostico}">${r.diagnostico}</td>
  </tr>`).join('') + aviso
}

function datosExportCSV() {
  const data = window._dtFilas || []
  const cols = ['receta_id', 'paciente', 'dni', 'medico', 'fecha_recepcion', 'fecha_envio', 'fecha_disponible', 'fecha_retiro', 'estado', 'categoria', 'producto', 'cantidad', 'origen', 'diagnostico']
  const header = cols.join(';')
  const rows = data.map(r => cols.map(c => { const v = String(r[c] || '').replace(/"/g, '""'); return v.includes(';') || v.includes('\n') ? `"${v}"` : v }).join(';'))
  const csv = String.fromCharCode(0xFEFF) + [header, ...rows].join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  a.download = `farmacia_datos_${new Date().toISOString().slice(0, 10)}.csv`; a.click()
}

Object.assign(window, { renderDatos, datosFilter, datosClearFilters, datosSort, datosExportCSV })
