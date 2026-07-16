// Pantalla: Pacientes — alta, edición y búsqueda.
import { sb } from '../supabase.js'

let allPacientes = []

export async function renderPacientes() {
  const el = document.getElementById('v-pacientes')
  el.innerHTML = '<p class="loading">Cargando…</p>'
  try {
    allPacientes = await sb('GET', 'pacientes', null, '?order=apellidos.asc&limit=500')
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <input id="pq" placeholder="Buscar por nombre o DNI…" style="width:260px" oninput="filterPac()"/>
        <button class="btn-p" onclick="showNuevoPac()">+ Nuevo paciente</button>
      </div>
      <div id="pac-form"></div><div id="pac-table"></div>`
    renderPacTable(allPacientes)
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}
function filterPac() {
  const q = (document.getElementById('pq')?.value || '').toLowerCase()
  renderPacTable(allPacientes.filter(p => `${p.apellidos} ${p.nombres} ${p.dni}`.toLowerCase().includes(q)))
}
function renderPacTable(data) {
  const el = document.getElementById('pac-table'); if (!el) return
  if (!data.length) { el.innerHTML = '<p class="empty">Sin resultados.</p>'; return }
  el.innerHTML = `<div class="card" style="padding:0;overflow:hidden"><table>
    <thead><tr><th>Apellidos, Nombres</th><th>DNI</th><th>CUIL</th><th>Teléfono</th><th></th></tr></thead>
    <tbody>${data.map(p => `<tr>
      <td style="font-weight:500">${p.apellidos}, ${p.nombres}</td>
      <td class="mono" style="font-size:12px">${p.dni}</td>
      <td class="mono" style="font-size:12px">${p.cuil || '—'}</td>
      <td>${p.telefono || '—'}</td>
      <td><button class="btn-s btn-sm" onclick="editPac(${p.id})">Editar</button></td>
    </tr>`).join('')}</tbody></table></div>`
}
function showNuevoPac() {
  document.getElementById('pac-form').innerHTML = `<div class="card" style="max-width:480px;margin-bottom:16px">
    <p style="font-weight:500;margin-bottom:12px">Nuevo paciente</p>
    <div class="g2" style="margin-bottom:12px">
      <div class="row"><label>DNI *</label><input id="np-dni"/></div>
      <div class="row"><label>CUIL</label><input id="np-cuil"/></div>
      <div class="row"><label>Apellidos *</label><input id="np-ap"/></div>
      <div class="row"><label>Nombres *</label><input id="np-nom"/></div>
      <div class="row" style="grid-column:span 2"><label>Teléfono</label><input id="np-tel"/></div>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn-p" onclick="savePac()">Guardar</button>
      <button class="btn-s" onclick="document.getElementById('pac-form').innerHTML=''">Cancelar</button>
    </div>
    <p id="pac-err" class="err" style="min-height:14px;margin-top:6px"></p>
  </div>`
}
function editPac(id) {
  const p = allPacientes.find(x => x.id === id); if (!p) return
  document.getElementById('pac-form').innerHTML = `<div class="card" style="max-width:480px;margin-bottom:16px">
    <p style="font-weight:500;margin-bottom:12px">Editar: ${p.apellidos}, ${p.nombres}</p>
    <div class="g2" style="margin-bottom:12px">
      <div class="row"><label>DNI</label><input id="ep-dni" value="${p.dni}"/></div>
      <div class="row"><label>CUIL</label><input id="ep-cuil" value="${p.cuil || ''}"/></div>
      <div class="row"><label>Apellidos</label><input id="ep-ap" value="${p.apellidos}"/></div>
      <div class="row"><label>Nombres</label><input id="ep-nom" value="${p.nombres}"/></div>
      <div class="row" style="grid-column:span 2"><label>Teléfono</label><input id="ep-tel" value="${p.telefono || ''}"/></div>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn-p" onclick="savePac(${id})">Guardar</button>
      <button class="btn-s" onclick="document.getElementById('pac-form').innerHTML=''">Cancelar</button>
    </div>
    <p id="epac-err" class="err" style="min-height:14px;margin-top:6px"></p>
  </div>`
}
async function savePac(id) {
  const isNew = !id, px = isNew ? 'np-' : 'ep-'
  const g = s => document.getElementById(px + s)?.value.trim() || null
  const [dni, ap, nom] = [g('dni'), g('ap'), g('nom')]
  if (!dni || !ap || !nom) { document.getElementById(isNew ? 'pac-err' : 'epac-err').textContent = 'DNI, apellidos y nombres requeridos.'; return }
  try {
    const data = { dni, apellidos: ap, nombres: nom, cuil: g('cuil'), telefono: g('tel') }
    if (isNew) await sb('POST', 'pacientes', data); else await sb('PATCH', 'pacientes', data, `?id=eq.${id}`)
    await renderPacientes()
  } catch (e) { document.getElementById(isNew ? 'pac-err' : 'epac-err').textContent = 'Error: ' + e.message }
}

Object.assign(window, { renderPacientes, filterPac, showNuevoPac, editPac, savePac })
