// Pantalla: Dashboard — KPIs y gráficos de la demanda.
import Chart from 'chart.js/auto'
import { sb } from '../supabase.js'
import { getMeses, fmtM, ddiff } from '../util.js'

let allRecetas = [], rawProductos = []
const CHARTS = {}
// Paleta de los gráficos: arranca en los azules/celestes de la app y sigue con
// colores bien diferenciables entre sí (los gráficos necesitan distinguirse).
const PAL = ['#1565c0', '#2f9bd4', '#0d3b66', '#7fb9e0', '#5a7c96', '#1a7a72',
             '#2d7a4f', '#9a5b00', '#b3271e', '#5c3d9a', '#c44d8b', '#8b5e3c']
// Colores de la hoja de estilos que Chart.js necesita como valor literal.
const C_LINEA = '#dbe9f4', C_TEXTO = '#4a6a86', C_AZUL = '#1565c0', C_CELESTE = '#2f9bd4'
Chart.defaults.color = C_TEXTO
Chart.defaults.borderColor = C_LINEA
Chart.defaults.font.family = "'IBM Plex Sans',system-ui,sans-serif"

function pqty(s) { if (!s) return 1; const m = String(s).match(/^(\d+(?:\.\d+)?)/); return m ? +m[1] : 1 }
function avgA(a) { return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null }
function mkCh(id, cfg) { if (CHARTS[id]) { try { CHARTS[id].destroy() } catch (e) {} } const c = document.getElementById(id); if (c) CHARTS[id] = new Chart(c, cfg) }

export async function renderDashboard() {
  const el = document.getElementById('v-dashboard')
  el.innerHTML = '<p class="loading">Cargando datos…</p>'
  try {
    const [recs, prods] = await Promise.all([
      sb('GET', 'recetas', null, '?select=*,pacientes(nombres,apellidos,dni)&order=id.desc&limit=10000'),
      sb('GET', 'recetas_productos', null, '?select=*&limit=50000'),
    ])
    allRecetas = recs; rawProductos = prods

    const meds = [...new Set(recs.map(r => r.medico).filter(Boolean))].sort()
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:18px">
        <div>
          <h2 style="font-size:20px;font-weight:600">Dashboard</h2>
          <p style="font-size:12px;color:var(--text2)">${recs.length} recetas · ${prods.length} prescripciones</p>
        </div>
      </div>
      <div class="fbar">
        <span>Período:</span>
        <select id="d-months" onchange="dashRecompute()">
          <option value="6">6 meses</option><option value="12" selected>12 meses</option>
          <option value="24">24 meses</option><option value="0">Todo</option>
        </select>
        <span>Profesional:</span>
        <select id="d-med" onchange="dashRecompute()">
          <option value="">Todos</option>${meds.map(m => `<option value="${m}">${m}</option>`).join('')}
        </select>
        <span>Origen:</span>
        <select id="d-orig" onchange="dashRecompute()">
          <option value="">Todos</option><option value="GEMPRO">GEMPRO</option><option value="Farmacia HIG">Farmacia HIG</option>
        </select>
      </div>
      <div id="dash-body"></div>`
    dashRecompute()
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}

function dashRecompute() {
  const nM = +document.getElementById('d-months')?.value || 12
  const medF = document.getElementById('d-med')?.value || ''
  const orF = document.getElementById('d-orig')?.value || ''

  let recs = allRecetas
  if (medF) recs = recs.filter(r => r.medico === medF)

  const meses = getMeses(nM); const mSet = new Set(meses)
  const rMap = {}; allRecetas.forEach(r => { rMap[r.id] = r })
  const recPer = recs.filter(r => r.fecha_recepcion && mSet.has(r.fecha_recepcion.slice(0, 7)))

  let prods = rawProductos.filter(p => { const r = rMap[p.receta_id]; return r && r.fecha_recepcion && mSet.has(r.fecha_recepcion.slice(0, 7)) })
  if (orF) prods = prods.filter(p => p.origen_producto === orF)

  const rByM = {}; meses.forEach(m => rByM[m] = 0); recPer.forEach(r => rByM[r.fecha_recepcion.slice(0, 7)]++)
  const pByM = {}; meses.forEach(m => pByM[m] = 0)
  prods.forEach(p => { const r = rMap[p.receta_id]; if (!r?.fecha_recepcion) return; const m = r.fecha_recepcion.slice(0, 7); if (mSet.has(m)) pByM[m] += pqty(p.cantidad) })

  const catByM = {}; meses.forEach(m => catByM[m] = {}); const catSet = new Set()
  prods.forEach(p => { const r = rMap[p.receta_id]; if (!r?.fecha_recepcion) return; const m = r.fecha_recepcion.slice(0, 7); if (!mSet.has(m)) return
    const c = p.categoria || 'Sin categoría'; catSet.add(c); catByM[m][c] = (catByM[m][c] || 0) + pqty(p.cantidad) })
  const cats = [...catSet].sort()

  const medM = {}; recPer.forEach(r => { if (r.medico) medM[r.medico] = (medM[r.medico] || 0) + 1 })
  const medList = Object.entries(medM).sort((a, b) => b[1] - a[1]).slice(0, 15)

  const bG = {}, bR = {}; meses.forEach(m => { bG[m] = []; bR[m] = [] })
  recs.forEach(r => { const m = r.fecha_recepcion?.slice(0, 7); if (!mSet.has(m)) return
    const d1 = ddiff(r.fecha_recepcion, r.fecha_disponible); if (d1 != null && d1 >= 0) bG[m].push(d1)
    const d2 = ddiff(r.fecha_disponible, r.fecha_retiro); if (d2 != null && d2 >= 0) bR[m].push(d2) })

  const trByM = {}; meses.forEach(m => trByM[m] = 0)
  recs.filter(r => r.fecha_disponible && !r.fecha_retiro).forEach(r => { const m = r.fecha_disponible.slice(0, 7); if (mSet.has(m)) trByM[m]++ })

  const tod = new Date().toISOString().slice(0, 10)
  const pend = recs.filter(r => !r.fecha_disponible && r.fecha_recepcion && ddiff(r.fecha_recepcion, tod) > 15)
    .sort((a, b) => ddiff(b.fecha_recepcion, tod) - ddiff(a.fecha_recepcion, tod))
  const trList = recs.filter(r => r.fecha_disponible && !r.fecha_retiro).sort((a, b) => new Date(a.fecha_disponible) - new Date(b.fecha_disponible))

  const allBG = Object.values(bG).flat(), allBR = Object.values(bR).flat()
  const kpis = { totalR: recPer.length, totalP: Math.round(Object.values(pByM).reduce((a, b) => a + b, 0)),
    avgBG: avgA(allBG) || 0, avgBR: avgA(allBR) || 0,
    trActivos: recs.filter(r => r.fecha_disponible && !r.fecha_retiro).length, pend15: pend.length }

  // ── Tabla de medicamentos: veces prescriptas × cantidad ──────────────────
  const medTotals = {}
  prods.forEach(p => {
    const key = p.producto || 'Sin nombre'
    if (!medTotals[key]) medTotals[key] = { producto: p.producto || 'Sin nombre', categoria: p.categoria || '—', veces: 0, unidades: 0 }
    medTotals[key].veces++
    medTotals[key].unidades += pqty(p.cantidad)
  })
  const medTabla = Object.values(medTotals).sort((a, b) => b.unidades - a.unidades)

  const lbl = meses.map(fmtM)
  const sc = { grid: { color: C_LINEA }, ticks: { font: { size: 11 }, color: C_TEXTO } }
  const base = { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { boxWidth: 10, font: { size: 11 }, padding: 10 } } } }

  document.getElementById('dash-body').innerHTML = `
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-lbl">Recetas</div><div class="kpi-val">${kpis.totalR.toLocaleString('es-AR')}</div><div class="kpi-sub">en el período</div></div>
      <div class="kpi"><div class="kpi-lbl">Prescripciones</div><div class="kpi-val">${kpis.totalP.toLocaleString('es-AR')}</div><div class="kpi-sub">unidades totales</div></div>
      <div class="kpi"><div class="kpi-lbl">Días gestión</div><div class="kpi-val" style="color:${kpis.avgBG > 10 ? 'var(--amber)' : 'var(--green)'}">${kpis.avgBG}</div><div class="kpi-sub">recepción → disponible</div></div>
      <div class="kpi"><div class="kpi-lbl">Días retiro</div><div class="kpi-val">${kpis.avgBR}</div><div class="kpi-sub">disponible → retirado</div></div>
      <div class="kpi"><div class="kpi-lbl">Truncados</div><div class="kpi-val" style="color:${kpis.trActivos > 0 ? 'var(--red)' : 'var(--green)'}">${kpis.trActivos}</div><div class="kpi-sub">disponible sin retiro</div></div>
      <div class="kpi"><div class="kpi-lbl">&gt;15 días</div><div class="kpi-val" style="color:${kpis.pend15 > 0 ? 'var(--amber)' : 'var(--green)'}">${kpis.pend15}</div><div class="kpi-sub">sin fecha disponible</div></div>
    </div>
    <div class="ch-card" style="margin-bottom:14px"><div class="ch-title">Evolución mensual de la demanda</div><canvas id="ch-evol" height="180"></canvas></div>
    <div class="ch-card" style="margin-bottom:14px"><div class="ch-title">Categorización de productos por mes (unidades)</div><canvas id="ch-cat" height="150"></canvas></div>
    <div class="ch-grid3">
      <div class="ch-card"><div class="ch-title">Brechas promedio (días)</div><canvas id="ch-br" height="210"></canvas></div>
      <div class="ch-card"><div class="ch-title">Procesos truncados por mes</div><canvas id="ch-tr" height="210"></canvas></div>
      <div class="ch-card"><div class="ch-title">Volumen KPI mensual</div><canvas id="ch-vol" height="210"></canvas></div>
    </div>
    <p class="sec-title">Medicamentos prescriptos en el período (${medTabla.length})</p>
    <div class="card" style="padding:0;overflow:hidden;overflow-x:auto;margin-bottom:20px">
      <table>
        <thead><tr><th>#</th><th>Categoría</th><th>Medicamento</th><th style="text-align:right">Veces prescripto</th><th style="text-align:right">Unidades totales</th><th style="text-align:right">Prom. por prescripción</th></tr></thead>
        <tbody>${medTabla.map((m, i) => `<tr>
          <td class="mono" style="font-size:11px;color:var(--text3);width:36px">${i + 1}</td>
          <td style="color:var(--text3);font-size:12px">${m.categoria}</td>
          <td style="font-weight:500">${m.producto}</td>
          <td style="text-align:right;font-family:'IBM Plex Mono',monospace;font-size:13px">${m.veces}</td>
          <td style="text-align:right">
            <span style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:500">${Math.round(m.unidades).toLocaleString('es-AR')}</span>
            <span style="font-size:11px;color:var(--text3);margin-left:4px">u.</span>
          </td>
          <td style="text-align:right;font-family:'IBM Plex Mono',monospace;font-size:13px;color:var(--text2)">${(m.unidades / m.veces).toFixed(1)}</td>
        </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="sec-title">Recetas con más de 15 días sin disponible (${pend.length})</p>
    <div class="card" style="padding:0;overflow:hidden;overflow-x:auto;margin-bottom:20px">
      ${pend.length ? `<table><thead><tr><th>#</th><th>Paciente</th><th>Médico</th><th>Recepción</th><th>Días</th><th>Diagnóstico</th></tr></thead>
        <tbody>${pend.slice(0, 100).map(r => { const d = ddiff(r.fecha_recepcion, tod); return `<tr>
          <td class="mono" style="font-size:11px;color:var(--text3)">${r.id}</td>
          <td>${r.pacientes ? `<span style="font-weight:500">${r.pacientes.apellidos}, ${r.pacientes.nombres}</span><br><span style="font-size:11px;color:var(--text3)">DNI ${r.pacientes.dni}</span>` : '—'}</td>
          <td>${r.medico || '—'}</td><td class="mono" style="font-size:12px">${r.fecha_recepcion}</td>
          <td><span class="badge ${d > 30 ? 'b-danger' : d > 20 ? 'b-warn' : 'b-info'}">${d}d</span></td>
          <td style="color:var(--text2);font-size:12px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.diagnostico || '—'}</td>
        </tr>` }).join('')}</tbody></table>`
      : '<div style="padding:20px;text-align:center;color:var(--green);font-size:13px">✓ Sin recetas demoradas</div>'}
    </div>
    <p class="sec-title">Procesos truncados — disponible sin retiro (${trList.length})</p>
    <div class="card" style="padding:0;overflow:hidden;overflow-x:auto">
      ${trList.length ? `<table><thead><tr><th>#</th><th>Paciente</th><th>Médico</th><th>Disponible desde</th><th>Días esperando</th><th>Estado</th></tr></thead>
        <tbody>${trList.slice(0, 100).map(r => { const d = ddiff(r.fecha_disponible, tod); return `<tr>
          <td class="mono" style="font-size:11px;color:var(--text3)">${r.id}</td>
          <td>${r.pacientes ? `<span style="font-weight:500">${r.pacientes.apellidos}, ${r.pacientes.nombres}</span><br><span style="font-size:11px;color:var(--text3)">DNI ${r.pacientes.dni}</span>` : '—'}</td>
          <td>${r.medico || '—'}</td><td class="mono" style="font-size:12px">${r.fecha_disponible}</td>
          <td><span class="badge ${d > 21 ? 'b-danger' : d > 7 ? 'b-warn' : 'b-info'}">${d}d</span></td>
          <td><span class="badge b-warn">${r.estado || 'disponible'}</span></td>
        </tr>` }).join('')}</tbody></table>`
      : '<div style="padding:20px;text-align:center;color:var(--green);font-size:13px">✓ Sin procesos truncados</div>'}
    </div>
    <p class="sec-title">Productividad por profesional</p>
    <div class="ch-card" style="margin-bottom:4px"><canvas id="ch-prof" height="160"></canvas></div>`

  Object.values(CHARTS).forEach(c => { try { c.destroy() } catch (e) {} })

  mkCh('ch-evol', { type: 'line', data: { labels: lbl, datasets: [
    { label: 'Recetas', data: meses.map(m => rByM[m] || 0), borderColor: C_AZUL, backgroundColor: 'rgba(21,101,192,.08)', tension: .35, fill: true, pointRadius: 3, yAxisID: 'y' },
    { label: 'Prescripciones', data: meses.map(m => Math.round(pByM[m] || 0)), borderColor: C_CELESTE, backgroundColor: 'rgba(47,155,212,.10)', tension: .35, fill: true, pointRadius: 3, yAxisID: 'y2' },
  ] }, options: { ...base, interaction: { mode: 'index' }, scales: { y: { ...sc, position: 'left' }, y2: { ...sc, position: 'right', grid: { drawOnChartArea: false } } } } })

  mkCh('ch-prof', { type: 'bar', data: { labels: medList.map(x => x[0]), datasets: [{ data: medList.map(x => x[1]), backgroundColor: C_AZUL, borderRadius: 4, label: 'Recetas' }] },
    options: { ...base, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ...sc }, y: { ticks: { font: { size: 11 } } } } } })

  mkCh('ch-cat', { type: 'bar', data: { labels: lbl, datasets: cats.map((c, i) => ({
    label: c, data: meses.map(m => Math.round(catByM[m][c] || 0)), backgroundColor: PAL[i % PAL.length], borderRadius: 2, stack: 's',
  })) }, options: { ...base, scales: { x: { stacked: true, ...sc }, y: { stacked: true, ...sc } } } })

  mkCh('ch-br', { type: 'bar', data: { labels: lbl, datasets: [
    { label: 'Recep.→Dispon.', data: meses.map(m => { const a = bG[m]; return a?.length ? avgA(a) : null }), backgroundColor: '#0d3b66', borderRadius: 4 },
    { label: 'Dispon.→Retiro', data: meses.map(m => { const a = bR[m]; return a?.length ? avgA(a) : null }), backgroundColor: C_CELESTE, borderRadius: 4 },
  ] }, options: { ...base, scales: { x: { ...sc }, y: { ...sc, ticks: { ...sc.ticks, callback: v => `${v}d` } } } } })

  mkCh('ch-tr', { type: 'bar', data: { labels: lbl, datasets: [{ label: 'Truncados', data: meses.map(m => trByM[m] || 0), backgroundColor: '#b3271e', borderRadius: 4 }] },
    options: { ...base, plugins: { legend: { display: false } }, scales: { x: { ...sc }, y: { ...sc } } } })

  mkCh('ch-vol', { type: 'bar', data: { labels: lbl, datasets: [
    { label: 'Recetas', data: meses.map(m => rByM[m] || 0), backgroundColor: 'rgba(21,101,192,.85)', borderRadius: 3 },
    { label: 'Prescripciones', data: meses.map(m => Math.round(pByM[m] || 0)), backgroundColor: 'rgba(47,155,212,.85)', borderRadius: 3 },
  ] }, options: { ...base, scales: { x: { ...sc }, y: { ...sc } } } })
}

Object.assign(window, { renderDashboard, dashRecompute })
