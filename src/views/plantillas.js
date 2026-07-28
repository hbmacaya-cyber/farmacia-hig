// Pantalla: Plantillas — plantillas de medicamentos por paciente.
import { sb } from '../supabase.js'
import { esc, msgErrPlantilla, mismoNombre } from '../util.js'

let allPlantillas = []
let currentPlt = { id: null, nombre: '' }
let npt = {}
let nptSearch2 = []

export async function renderPlantillas() {
  const el = document.getElementById('v-plantillas')
  el.innerHTML = '<p class="loading">Cargando…</p>'
  try {
    allPlantillas = await sb('GET', 'plantillas', null, '?select=*,pacientes(nombres,apellidos,dni)&order=id.desc&limit=500')
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <input id="plt-q" placeholder="Buscar plantilla o paciente…" style="width:280px" oninput="filterPlantillas()"/>
        <button class="btn-p" onclick="showNuevaPlantilla()">+ Nueva plantilla</button>
      </div>
      <div id="plt-form"></div>
      <div id="plt-table"></div>`
    renderPltTable(allPlantillas)
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}
function filterPlantillas() {
  const q = (document.getElementById('plt-q')?.value || '').toLowerCase()
  renderPltTable(allPlantillas.filter(p =>
    p.nombre.toLowerCase().includes(q) ||
    `${p.pacientes?.apellidos || ''} ${p.pacientes?.nombres || ''} ${p.pacientes?.dni || ''}`.toLowerCase().includes(q)
  ))
}
function renderPltTable(data) {
  const el = document.getElementById('plt-table'); if (!el) return
  if (!data.length) { el.innerHTML = '<p class="empty">Sin plantillas.</p>'; return }
  el.innerHTML = `<div class="card" style="padding:0;overflow:hidden"><table>
    <thead><tr><th>Nombre plantilla</th><th>Paciente</th><th>DNI</th><th></th></tr></thead>
    <tbody>${data.map(p => `<tr>
      <td style="font-weight:500">${p.nombre}</td>
      <td>${p.pacientes ? `${p.pacientes.apellidos}, ${p.pacientes.nombres}` : '—'}</td>
      <td class="mono" style="font-size:12px">${p.pacientes?.dni || '—'}</td>
      <td><button class="btn-s btn-sm" onclick="verPltProds(${p.id},'${esc(p.nombre)}')">Ver productos</button></td>
    </tr>`).join('')}</tbody></table></div>`
}

// ── Nueva Plantilla ────────────────────────────────────────────────────────
function showNuevaPlantilla() {
  npt = { paciente: null, productos: [] }
  const el = document.getElementById('plt-form')
  el.innerHTML = `<div class="card" style="margin-bottom:16px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <p style="font-weight:600;font-size:15px">Nueva plantilla</p>
      <button class="btn-s btn-sm" onclick="document.getElementById('plt-form').innerHTML=''">Cancelar</button>
    </div>
    <div class="g2" style="margin-bottom:16px">
      <div>
        <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.4px;color:var(--text2);margin-bottom:8px">1. Paciente</p>
        <div class="row" style="margin-bottom:8px"><label>Buscar por DNI o apellido</label>
          <input id="npt-q" placeholder="Ej: 12345678 o García" oninput="nptBuscar()" style="width:100%"/></div>
        <div id="npt-res" style="margin-bottom:8px"></div>
        <div id="npt-pac-info" style="display:none;padding:9px 12px;background:var(--surface2);border-radius:8px;font-size:13px">
          <span id="npt-pac-lbl"></span>
          <button class="btn-s btn-sm" style="margin-left:8px;font-size:11px" onclick="nptLimpiarPac()">Cambiar</button>
        </div>
      </div>
      <div>
        <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.4px;color:var(--text2);margin-bottom:8px">2. Nombre</p>
        <div class="row"><label>Nombre de la plantilla *</label>
          <input id="npt-nombre" placeholder="Ej: Tratamiento mensual, PAMI…"/></div>
      </div>
    </div>
    <hr class="divider"/>
    <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.4px;color:var(--text2);margin-bottom:12px">3. Medicamentos</p>
    <div id="npt-prods-tags" style="margin-bottom:10px"></div>
    <div style="background:var(--surface2);border:1px solid var(--border);border-radius:9px;padding:12px 14px">
      <p style="font-size:12px;font-weight:500;margin-bottom:10px">Agregar medicamento</p>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">
        <div class="row"><label>Catálogo</label>
          <select id="npt-sel" onchange="nptAutoFill()"><option value="">— Seleccionar —</option></select></div>
        <div class="row"><label>Categoría</label><input id="npt-cat" placeholder="Ej: Insulinas"/></div>
        <div class="row"><label>Producto *</label><input id="npt-nom" placeholder="Nombre del medicamento"/></div>
        <div class="row"><label>Cantidad</label><input id="npt-cant" placeholder="Ej: 2 cajas"/></div>
        <div class="row"><label>Origen</label>
          <select id="npt-orig"><option value="GEMPRO">GEMPRO</option><option value="Farmacia HIG">Farmacia HIG</option></select></div>
        <div style="display:flex;align-items:flex-end">
          <button class="btn-p" style="width:100%" onclick="nptAgregar()">+ Agregar</button>
        </div>
      </div>
      <p id="npt-add-err" class="err" style="min-height:14px"></p>
    </div>
    <div style="display:flex;gap:8px;margin-top:16px">
      <button class="btn-p" onclick="nptGuardar()">Guardar plantilla</button>
      <button class="btn-s" onclick="document.getElementById('plt-form').innerHTML=''">Cancelar</button>
    </div>
    <p id="npt-save-err" style="min-height:14px;margin-top:6px"></p>
  </div>`
  // Cargar catálogo de productos
  sb('GET', 'listado_productos', null, '?select=*&order=categoria.asc,producto.asc&limit=500')
    .then(lp => { const s = document.getElementById('npt-sel'); if (!s) return
      lp.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.dataset.cat = p.categoria || ''; o.dataset.nom = p.producto || ''
        o.textContent = (p.categoria ? `[${p.categoria}] ` : '') + p.producto; s.appendChild(o) })
    }).catch(() => {})
}
async function nptBuscar() {
  const q = document.getElementById('npt-q')?.value.trim(); const el = document.getElementById('npt-res'); if (!el || !q) return
  el.innerHTML = '<p class="loading" style="font-size:12px">Buscando…</p>'
  try {
    nptSearch2 = await sb('GET', 'pacientes', null, `?or=(dni.ilike.*${q}*,apellidos.ilike.*${q}*)&limit=5`)
    el.innerHTML = nptSearch2.length ?
      `<div style="display:flex;flex-direction:column;gap:5px">${nptSearch2.map((p, i) => `
        <div class="card card-hover" onclick="nptSelPac(${i})" style="padding:7px 12px;font-size:13px">
          <span style="font-weight:500">${p.apellidos}, ${p.nombres}</span>
          <span style="font-size:12px;color:var(--text3);margin-left:8px">DNI ${p.dni}</span>
        </div>`).join('')}</div>` :
      '<p style="font-size:12px;color:var(--text3)">Sin resultados.</p>'
  } catch (e) {}
}
function nptSelPac(i) {
  npt.paciente = nptSearch2[i]
  document.getElementById('npt-res').innerHTML = ''
  const info = document.getElementById('npt-pac-info'); info.style.display = 'block'
  document.getElementById('npt-pac-lbl').textContent = `${npt.paciente.apellidos}, ${npt.paciente.nombres} — DNI ${npt.paciente.dni}`
}
function nptLimpiarPac() { npt.paciente = null; document.getElementById('npt-pac-info').style.display = 'none'; document.getElementById('npt-q').value = ''; document.getElementById('npt-res').innerHTML = '' }
function nptAutoFill() {
  const s = document.getElementById('npt-sel'); const o = s.options[s.selectedIndex]
  if (o.value) { document.getElementById('npt-cat').value = o.dataset.cat || ''; document.getElementById('npt-nom').value = o.dataset.nom || '' }
}
function nptAgregar() {
  const nom = document.getElementById('npt-nom')?.value.trim()
  if (!nom) { document.getElementById('npt-add-err').textContent = 'El nombre del producto es requerido.'; return }
  document.getElementById('npt-add-err').textContent = ''
  const s = document.getElementById('npt-sel')
  npt.productos.push({ producto_id: s?.value ? +s.value : null, categoria: document.getElementById('npt-cat').value.trim() || null,
    producto: nom, cantidad: document.getElementById('npt-cant').value.trim() || null, origen_producto: document.getElementById('npt-orig').value })
  s && (s.value = '')
  ;['npt-cat', 'npt-nom', 'npt-cant'].forEach(id => { const e = document.getElementById(id); if (e) e.value = '' })
  nptRenderTags()
}
function nptRenderTags() {
  const el = document.getElementById('npt-prods-tags'); if (!el) return
  el.innerHTML = npt.productos.length ? `<div style="margin-bottom:6px">${npt.productos.map((p, i) => `<span class="ptag">
    <span>${p.producto}${p.cantidad ? ` · ${p.cantidad}` : ''}${p.categoria ? ` [${p.categoria}]` : ''} — ${p.origen_producto}</span>
    <button onclick="nptQuitarProd(${i})">×</button>
  </span>`).join('')}</div><p style="font-size:12px;color:var(--text2)">${npt.productos.length} medicamento${npt.productos.length !== 1 ? 's' : ''}</p>` : ''
}
function nptQuitarProd(i) { npt.productos.splice(i, 1); nptRenderTags() }
async function nptGuardar() {
  const nombre = document.getElementById('npt-nombre')?.value.trim()
  if (!npt.paciente) { document.getElementById('npt-save-err').textContent = 'Seleccioná un paciente primero.'; document.getElementById('npt-save-err').className = 'err'; return }
  if (!nombre) { document.getElementById('npt-save-err').textContent = 'Ingresá un nombre para la plantilla.'; document.getElementById('npt-save-err').className = 'err'; return }
  const errEl = document.getElementById('npt-save-err'); errEl.textContent = 'Guardando…'; errEl.className = ''
  try {
    // No permitir dos plantillas con el mismo nombre para el mismo paciente.
    const previas = await sb('GET', 'plantillas', null, `?paciente_id=eq.${npt.paciente.id}&select=nombre`)
    if (previas.some(p => mismoNombre(p.nombre, nombre))) {
      errEl.className = 'err'
      errEl.textContent = `El paciente ya tiene una plantilla llamada "${nombre}". Elegí otro nombre.`
      return
    }
    const [plt] = await sb('POST', 'plantillas', { nombre, paciente_id: npt.paciente.id })
    for (const p of npt.productos) await sb('POST', 'plantillas_productos', { plantilla_id: plt.id, ...p })
    errEl.className = 'ok'; errEl.textContent = `✓ Plantilla "${nombre}" creada con ${npt.productos.length} medicamento${npt.productos.length !== 1 ? 's' : ''}.`
    setTimeout(() => { document.getElementById('plt-form').innerHTML = ''; renderPlantillas() }, 900)
  } catch (e) { errEl.className = 'err'; errEl.textContent = msgErrPlantilla(e) }
}

// ── Ver/editar productos de una plantilla (modal) ──────────────────────────
async function verPltProds(id, nombre) {
  currentPlt = { id, nombre }
  document.getElementById('plt-modal-bg')?.remove()
  const bg = document.createElement('div'); bg.id = 'plt-modal-bg'
  bg.innerHTML = `<div id="plt-modal-box"><p class="loading">Cargando productos…</p></div>`
  bg.addEventListener('click', e => { if (e.target === bg) bg.remove() })
  document.body.appendChild(bg)
  const box = document.getElementById('plt-modal-box')
  try {
    const [prods, lp] = await Promise.all([
      sb('GET', 'plantillas_productos', null, `?plantilla_id=eq.${id}&select=*`),
      sb('GET', 'listado_productos', null, '?select=*&order=categoria.asc,producto.asc&limit=500'),
    ])
    box._lp = lp
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <p style="font-weight:600;font-size:15px">Productos — ${nombre}</p>
        <div style="display:flex;gap:8px">
          <button class="btn-p btn-sm" onclick="pltShowAdd()">+ Agregar</button>
          <button class="btn-s btn-sm" onclick="document.getElementById('plt-modal-bg').remove()">Cerrar</button>
        </div>
      </div>
      <div id="plt-prods-body">
        ${prods.length ? `<table><thead><tr><th>Categoría</th><th>Producto</th><th>Cantidad</th><th>Origen</th><th></th></tr></thead>
          <tbody>${prods.map(p => `<tr>
            <td style="color:var(--text3)">${p.categoria || '—'}</td>
            <td style="font-weight:500">${p.producto || '—'}</td>
            <td>${p.cantidad || '—'}</td>
            <td style="font-size:12px">${p.origen_producto || '—'}</td>
            <td><button class="btn-danger" onclick="pltDelProd(${p.id})">×</button></td>
          </tr>`).join('')}</tbody></table>`
          : '<p style="font-size:13px;color:var(--text3);padding:6px 0">Sin productos.</p>'}
      </div>
      <div id="plt-add-form"></div>`
  } catch (e) { box.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}
function pltShowAdd() {
  const box = document.getElementById('plt-modal-box')
  const lp = box?._lp || []
  const el = document.getElementById('plt-add-form'); if (!el) return
  el.innerHTML = `
    <hr class="divider"/>
    <p style="font-weight:500;font-size:13px;margin-bottom:10px">Agregar producto</p>
    <div class="g2" style="margin-bottom:10px">
      <div class="row" style="grid-column:span 2"><label>Del catálogo (opcional)</label>
        <select id="pa-sel" onchange="pltAutoFill()">
          <option value="">— Seleccionar del catálogo —</option>
          ${lp.map(p => `<option value="${p.id}" data-cat="${p.categoria || ''}" data-nom="${p.producto || ''}">${p.categoria ? `[${p.categoria}] ` : ''}${p.producto || ''}</option>`).join('')}
        </select></div>
      <div class="row"><label>Categoría</label><input id="pa-cat"/></div>
      <div class="row"><label>Producto *</label><input id="pa-nom"/></div>
      <div class="row"><label>Cantidad</label><input id="pa-cant" placeholder="Ej: 1 caja"/></div>
      <div class="row"><label>Origen</label>
        <select id="pa-orig"><option value="GEMPRO">GEMPRO</option><option value="Farmacia HIG">Farmacia HIG</option></select></div>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn-p btn-sm" onclick="pltSaveProd()">Agregar</button>
      <button class="btn-s btn-sm" onclick="document.getElementById('plt-add-form').innerHTML=''">Cancelar</button>
    </div>
    <p id="pa-err" class="err" style="min-height:14px"></p>`
}
function pltAutoFill() { const s = document.getElementById('pa-sel'), o = s.options[s.selectedIndex]; if (o.value) { document.getElementById('pa-cat').value = o.dataset.cat || ''; document.getElementById('pa-nom').value = o.dataset.nom || '' } }
async function pltSaveProd() {
  const nom = document.getElementById('pa-nom')?.value.trim()
  if (!nom) { document.getElementById('pa-err').textContent = 'El nombre es requerido.'; return }
  const sid = document.getElementById('pa-sel')?.value
  try {
    await sb('POST', 'plantillas_productos', { plantilla_id: currentPlt.id, producto_id: sid ? +sid : null,
      categoria: document.getElementById('pa-cat').value.trim() || null, producto: nom,
      cantidad: document.getElementById('pa-cant').value.trim() || null, origen_producto: document.getElementById('pa-orig').value })
    await verPltProds(currentPlt.id, currentPlt.nombre)
  } catch (e) { document.getElementById('pa-err').textContent = 'Error: ' + e.message }
}
async function pltDelProd(prodId) {
  try { await sb('DELETE', 'plantillas_productos', null, `?id=eq.${prodId}`); await verPltProds(currentPlt.id, currentPlt.nombre) }
  catch (e) { alert('Error: ' + e.message) }
}

Object.assign(window, {
  renderPlantillas, filterPlantillas, showNuevaPlantilla, verPltProds,
  nptBuscar, nptSelPac, nptLimpiarPac, nptAutoFill, nptAgregar, nptQuitarProd, nptGuardar,
  pltShowAdd, pltAutoFill, pltSaveProd, pltDelProd,
})
