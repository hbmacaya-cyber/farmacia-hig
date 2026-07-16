// Pantalla: Seguimiento — clasificación de pacientes por actividad.
import { sb } from '../supabase.js'
import { getMeses, fmtM } from '../util.js'

let allRecetas = []

export async function renderSeguimiento() {
  const el = document.getElementById('v-seguimiento')
  el.innerHTML = '<p class="loading">Cargando…</p>'
  try {
    const recs = await sb('GET', 'recetas', null, '?select=*,pacientes(id,nombres,apellidos,dni)&order=fecha_recepcion.asc&limit=10000')
    allRecetas = recs
    const total = recs.length, uniq = new Set(recs.map(r => r.paciente_id).filter(Boolean)).size
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:18px">
        <div><h2 style="font-size:20px;font-weight:600">Seguimiento de Pacientes</h2>
          <p style="font-size:12px;color:var(--text2)">${total} recetas · ${uniq} pacientes</p></div>
      </div>
      <div class="fbar">
        <span>Período:</span>
        <select id="s-months" onchange="segRecompute()">
          <option value="6">6 meses</option><option value="12" selected>12 meses</option>
          <option value="18">18 meses</option><option value="24">24 meses</option>
        </select>
        <span>Estado:</span>
        <select id="s-estado" onchange="segRecompute()">
          <option value="">Todos</option><option value="activo">Activo</option>
          <option value="nuevo">Nuevo</option><option value="riesgo">En riesgo</option><option value="abandono">Abandono</option>
        </select>
        <span>Buscar:</span>
        <input id="s-q" placeholder="Nombre o DNI…" style="width:180px" oninput="segRecompute()"/>
      </div>
      <div id="seg-body"></div>`
    segRecompute()
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}

function mAgo(n) { return new Date(new Date().getFullYear(), new Date().getMonth() - n, 1).toISOString().slice(0, 7) }

function classifyPac(sorted) {
  const last = sorted[sorted.length - 1], first = sorted[0], h2 = mAgo(2)
  if (first >= h2) return 'nuevo'; if (last >= h2) return 'activo'; if (last >= mAgo(6)) return 'riesgo'; return 'abandono'
}

function segRecompute() {
  const nM = +document.getElementById('s-months')?.value || 12
  const estF = document.getElementById('s-estado')?.value || ''
  const q = (document.getElementById('s-q')?.value || '').toLowerCase()
  const meses = getMeses(nM); const mSet = new Set(meses)

  const pm = {}
  allRecetas.forEach(r => {
    if (!r.paciente_id || !r.fecha_recepcion) return
    const pid = r.paciente_id
    if (!pm[pid]) pm[pid] = { pac: r.pacientes, all: [] }
    pm[pid].all.push(r.fecha_recepcion.slice(0, 7))
  })

  let rows = Object.values(pm).map(d => {
    const sorted = [...new Set(d.all)].sort()
    const estado = classifyPac(sorted)
    const inPer = d.all.filter(m => mSet.has(m)).length
    return { pac: d.pac, sorted, all: d.all, estado, inPer }
  })

  const kpis = { total: rows.length, activos: rows.filter(r => r.estado === 'activo').length,
    nuevos: rows.filter(r => r.estado === 'nuevo').length, riesgo: rows.filter(r => r.estado === 'riesgo').length,
    abandono: rows.filter(r => r.estado === 'abandono').length }

  if (estF) rows = rows.filter(r => r.estado === estF)
  if (q) rows = rows.filter(r => `${r.pac?.apellidos || ''} ${r.pac?.nombres || ''} ${r.pac?.dni || ''}`.toLowerCase().includes(q))
  const ord = { abandono: 0, riesgo: 1, activo: 2, nuevo: 3 }
  rows.sort((a, b) => ord[a.estado] - ord[b.estado] || (b.inPer - a.inPer))

  const pres = {}; meses.forEach(m => pres[m] = 0)
  allRecetas.forEach(r => { if (r.fecha_recepcion) { const m = r.fecha_recepcion.slice(0, 7); if (mSet.has(m)) pres[m]++ } })
  const maxP = Math.max(...Object.values(pres), 1)

  const elb = { activo: '<span class="badge b-activo">Activo</span>', nuevo: '<span class="badge b-nuevo">Nuevo</span>',
    riesgo: '<span class="badge b-riesgo">En riesgo</span>', abandono: '<span class="badge b-abandono">Abandono</span>' }

  document.getElementById('seg-body').innerHTML = `
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-lbl">Total</div><div class="kpi-val">${kpis.total}</div><div class="kpi-sub">con al menos 1 receta</div></div>
      <div class="kpi"><div class="kpi-lbl">Activos</div><div class="kpi-val" style="color:var(--green)">${kpis.activos}</div><div class="kpi-sub">receta en últimos 2 meses</div></div>
      <div class="kpi"><div class="kpi-lbl">Nuevos</div><div class="kpi-val" style="color:var(--blue)">${kpis.nuevos}</div><div class="kpi-sub">primera receta ≤ 2 meses</div></div>
      <div class="kpi"><div class="kpi-lbl">En riesgo</div><div class="kpi-val" style="color:var(--amber)">${kpis.riesgo}</div><div class="kpi-sub">sin receta entre 2 y 6 meses</div></div>
      <div class="kpi"><div class="kpi-lbl">Abandono</div><div class="kpi-val" style="color:var(--red)">${kpis.abandono}</div><div class="kpi-sub">sin receta hace +6 meses</div></div>
      <div class="kpi"><div class="kpi-lbl">Mostrando</div><div class="kpi-val">${rows.length}</div><div class="kpi-sub">con filtros</div></div>
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="ch-title">Recetas por mes — todos los pacientes</div>
      <div style="display:flex;align-items:flex-end;gap:2px;height:48px">
        ${meses.map(m => { const v = pres[m] || 0, h = Math.max(2, Math.round((v / maxP) * 44))
          return `<div title="${fmtM(m)}: ${v} recetas" style="flex:1;height:${h}px;background:var(--blue);border-radius:2px 2px 0 0;opacity:.65"></div>`
        }).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:4px">
        <span style="font-size:10px;color:#ccc">${fmtM(meses[0])}</span>
        <span style="font-size:10px;color:#ccc">${fmtM(meses[meses.length - 1])}</span>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--text2)">
        <span style="font-weight:600">Referencias:</span>
        <span style="display:flex;align-items:center;gap:5px"><span style="width:13px;height:13px;border-radius:2px;background:#2d7a4f;display:inline-block"></span>Con receta</span>
        <span style="display:flex;align-items:center;gap:5px"><span style="width:13px;height:13px;border-radius:2px;background:#ede9cf;display:inline-block"></span>Período activo sin receta</span>
        <span style="display:flex;align-items:center;gap:5px"><span style="width:13px;height:13px;border-radius:2px;background:#f0f0ec;display:inline-block"></span>Inactivo</span>
      </div>
      <span style="font-size:12px;color:var(--text2)">${rows.length} pacientes · ${meses.length} meses</span>
    </div>
    <div class="mx-wrap">
      <table class="mx">
        <thead><tr>
          <th class="th-l" style="min-width:185px">Paciente</th>
          ${meses.map(m => `<th>${fmtM(m)}</th>`).join('')}
          <th>Rec.</th><th class="td-estado" style="text-align:left;padding-left:6px">Estado</th>
        </tr></thead>
        <tbody>${rows.map(row => {
          const pSet = new Set(row.all)
          const first = row.sorted[0], last = row.sorted[row.sorted.length - 1]
          return `<tr>
            <td class="td-pac"><b>${row.pac ? `${row.pac.apellidos}, ${row.pac.nombres}` : '—'}</b><small>${row.pac?.dni ? `DNI ${row.pac.dni}` : ''}</small></td>
            ${meses.map(m => { const has = pSet.has(m), inAct = !has && m >= first && m <= last, cls = has ? 'mc-yes' : inAct ? 'mc-gap' : 'mc-no'
              return `<td style="text-align:center"><span class="mc ${cls}" title="${fmtM(m)}: ${has ? 'Tiene receta' : inAct ? 'Período activo sin receta' : 'Sin actividad'}"></span></td>`
            }).join('')}
            <td class="td-n">${row.inPer}</td>
            <td class="td-estado">${elb[row.estado] || ''}</td>
          </tr>`
        }).join('')}</tbody>
      </table>
    </div>`
}

Object.assign(window, { renderSeguimiento, segRecompute })
