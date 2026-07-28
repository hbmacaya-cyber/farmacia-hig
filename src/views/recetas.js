// Pantalla: Recetas — listado, ver/editar y asistente de nueva receta.
import { sb } from '../supabase.js'
import { esc, escAttr, msgErrPlantilla, mismoNombre } from '../util.js'

let allRecetas = []
let searchResults = []
let wiz = {}

export async function renderRecetas() {
  const el = document.getElementById('v-recetas')
  el.innerHTML = '<p class="loading">Cargando recetas…</p>'
  try {
    allRecetas = await sb('GET', 'recetas', null, '?select=*,pacientes(nombres,apellidos,dni)&order=id.desc&limit=500')
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input id="f-est" placeholder="Filtrar estado…" style="width:148px" oninput="filterRecetas()"/>
          <input id="f-pac" placeholder="Filtrar paciente…" style="width:190px" oninput="filterRecetas()"/>
        </div>
        <button class="btn-p" onclick="showWizReceta()">+ Nueva receta</button>
      </div>
      <div id="rec-list"></div>`
    renderRecList(allRecetas)
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}

function filterRecetas() {
  const es = (document.getElementById('f-est')?.value || '').toLowerCase()
  const pa = (document.getElementById('f-pac')?.value || '').toLowerCase()
  renderRecList(allRecetas.filter(r =>
    (!es || (r.estado || '').toLowerCase().includes(es)) &&
    (!pa || `${r.pacientes?.apellidos || ''} ${r.pacientes?.nombres || ''} ${r.pacientes?.dni || ''}`.toLowerCase().includes(pa))
  ))
}

function renderRecList(data) {
  const el = document.getElementById('rec-list'); if (!el) return
  if (!data.length) { el.innerHTML = '<p class="empty">Sin recetas.</p>'; return }
  el.innerHTML = `<div class="card" style="padding:0;overflow:hidden"><table>
    <thead><tr><th>#</th><th>Paciente</th><th>Médico</th><th>Recepción</th><th>Estado</th><th>Diagnóstico</th><th></th></tr></thead>
    <tbody>${data.map(r => `<tr>
      <td class="mono" style="font-size:11px;color:var(--text3)">${r.id}</td>
      <td>${r.pacientes ? `<span style="font-weight:500">${r.pacientes.apellidos}, ${r.pacientes.nombres}</span><br><span style="font-size:11px;color:var(--text3)">DNI ${r.pacientes.dni}</span>` : '—'}</td>
      <td>${r.medico || '—'}</td>
      <td class="mono" style="font-size:12px;white-space:nowrap">${r.fecha_recepcion || '—'}</td>
      <td><span class="badge b-${r.estado || 'pendiente'}">${r.estado || 'pendiente'}</span></td>
      <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text2)">${r.diagnostico || '—'}</td>
      <td><button class="btn-s btn-sm" onclick="openReceta(${r.id})">Ver / Editar</button></td>
    </tr>`).join('')}</tbody></table></div>`
}

async function openReceta(id) {
  const r = allRecetas.find(x => x.id === id); if (!r) return
  let prods = []
  try { prods = await sb('GET', 'recetas_productos', null, `?receta_id=eq.${id}&select=*`) } catch (e) {}
  const el = document.getElementById('v-recetas')
  el.innerHTML = `
    <button class="btn-s btn-sm" style="margin-bottom:20px" onclick="renderRecetas()">← Volver</button>
    <div style="max-width:640px;display:flex;flex-direction:column;gap:16px">
      <div class="card">
        <p class="mono" style="font-size:11px;color:var(--text3);margin-bottom:12px">RECETA #${r.id}${r.pacientes ? ` · ${r.pacientes.apellidos}, ${r.pacientes.nombres}` : ''}</p>
        <div class="g2">
          <div class="row"><label>Estado (calculado)</label>
            <div style="padding:7px 10px;background:var(--surface2);border:1px solid var(--border);border-radius:7px;font-size:13px">
              <span class="badge b-${r.estado || 'pendiente'}">${r.estado || '—'}</span>
              <span style="font-size:11px;color:var(--text3);margin-left:8px">se actualiza automáticamente</span>
            </div>
          </div>
          <div class="row"><label>Médico</label><input id="e-med" value="${r.medico || ''}"/></div>
          <div class="row" style="grid-column:span 2"><label>Diagnóstico</label><input id="e-diag" value="${r.diagnostico || ''}"/></div>
          <div class="row" style="grid-column:span 2"><label>Observaciones</label><input id="e-obs" value="${r.observaciones || ''}"/></div>
          <div class="row"><label>Fecha recepción</label><input type="date" id="e-frecep" value="${r.fecha_recepcion || ''}"/></div>
          <div class="row"><label>Fecha envío</label><input type="date" id="e-fenv" value="${r.fecha_envio || ''}"/></div>
          <div class="row"><label>Fecha disponible</label><input type="date" id="e-fdisp" value="${r.fecha_disponible || ''}"/></div>
          <div class="row"><label>Fecha retiro</label><input type="date" id="e-fret" value="${r.fecha_retiro || ''}"/></div>
        </div>
        <button class="btn-p" style="width:100%;margin-top:16px" onclick="saveReceta(${id})">Guardar cambios</button>
        <p id="rec-msg" style="min-height:16px;margin-top:6px"></p>
      </div>
      ${prods.length ? `<div class="card">
        <p style="font-weight:500;margin-bottom:12px">Productos (${prods.length})</p>
        <table><thead><tr><th>Categoría</th><th>Producto</th><th>Cantidad</th><th>Origen</th></tr></thead>
        <tbody>${prods.map(p => `<tr>
          <td style="color:var(--text3)">${p.categoria || '—'}</td>
          <td style="font-weight:500">${p.producto || '—'}</td>
          <td>${p.cantidad || '—'}</td>
          <td><span class="badge ${p.origen_producto === 'GEMPRO' ? 'b-info' : 'b-ok'}" style="font-size:10px">${p.origen_producto || '—'}</span></td>
        </tr>`).join('')}</tbody></table></div>` : ''}
    </div>`
}

async function saveReceta(id) {
  const el = document.getElementById('rec-msg'); el.className = ''; el.textContent = 'Guardando…'
  try {
    await sb('PATCH', 'recetas', {
      medico: document.getElementById('e-med').value || null,
      diagnostico: document.getElementById('e-diag').value || null,
      observaciones: document.getElementById('e-obs').value || null,
      fecha_recepcion: document.getElementById('e-frecep').value || null,
      fecha_envio: document.getElementById('e-fenv').value || null,
      fecha_disponible: document.getElementById('e-fdisp').value || null,
      fecha_retiro: document.getElementById('e-fret').value || null,
    }, `?id=eq.${id}`)
    el.className = 'ok'; el.textContent = '✓ Guardado'
    setTimeout(() => renderRecetas(), 700)
  } catch (e) { el.className = 'err'; el.textContent = 'Error: ' + e.message }
}

// ── Asistente de nueva receta ──────────────────────────────────────────────
function showWizReceta() {
  wiz = { step: 1, paciente: null, plantilla: null, pltProds: [], plts: [], catalogo: null }
  renderWiz()
}
function wizGoto(n) { wiz.step = n; renderWiz() }

function renderWiz() {
  const el = document.getElementById('v-recetas')
  const steps = ['Paciente', 'Plantilla', 'Detalles']
  el.innerHTML = `
    <button class="btn-s btn-sm" style="margin-bottom:20px" onclick="renderRecetas()">← Cancelar</button>
    <div style="max-width:560px">
      <div class="step-bar">${steps.map((s, i) => { const n = i + 1, st = n === wiz.step ? 'active' : n < wiz.step ? 'done' : 'pending'
        return `${i > 0 ? '<div class="step-line"></div>' : ''}<div class="step-dot ${st}">${st === 'done' ? '✓' : n}</div><span class="step-lbl${st === 'active' ? ' active' : ''}">${s}</span>`
      }).join('')}</div>
      <div id="wiz-body"></div>
    </div>`
  renderWizBody()
}
async function renderWizBody() {
  const el = document.getElementById('wiz-body'); if (!el) return
  if (wiz.step === 1) {
    el.innerHTML = `<div class="card">
      <p style="font-weight:500;margin-bottom:12px">Buscar paciente existente</p>
      <div class="row" style="margin-bottom:8px"><label>DNI o apellido</label>
        <input id="wq" placeholder="Ej: 12345678 o García" oninput="wizBuscarPac()" style="width:100%"/></div>
      <div id="wresults" style="margin-bottom:12px"></div>
      <hr class="divider"/>
      <p style="font-weight:500;margin-bottom:12px">O crear nuevo paciente</p>
      <div class="g2" style="margin-bottom:12px">
        <div class="row"><label>DNI *</label><input id="wnp-dni"/></div>
        <div class="row"><label>CUIL</label><input id="wnp-cuil"/></div>
        <div class="row"><label>Apellidos *</label><input id="wnp-ap"/></div>
        <div class="row"><label>Nombres *</label><input id="wnp-nom"/></div>
        <div class="row" style="grid-column:span 2"><label>Teléfono</label><input id="wnp-tel"/></div>
      </div>
      <button class="btn-s" onclick="wizCrearPac()">Crear y continuar →</button>
      <p id="w-err" class="err" style="min-height:14px;margin-top:6px"></p>
    </div>`
  }
  if (wiz.step === 2) {
    let pts = []
    try { pts = await sb('GET', 'plantillas', null, `?paciente_id=eq.${wiz.paciente.id}&select=*`) } catch (e) {}
    wiz.plts = pts
    el.innerHTML = `<div class="card">
      <p style="font-size:12px;color:var(--text2);margin-bottom:3px">Paciente</p>
      <p style="font-weight:500;margin-bottom:14px">${wiz.paciente.apellidos}, ${wiz.paciente.nombres} — DNI ${wiz.paciente.dni}</p>
      <p style="font-weight:500;margin-bottom:10px">Seleccionar plantilla</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
        ${pts.length ? pts.map(p => `<div class="card card-hover${wiz.plantilla?.id === p.id ? ' selected' : ''}" id="wpt-${p.id}" onclick="wizSelPlt(${p.id},'${esc(p.nombre)}')">
          <p style="font-weight:500">${p.nombre}</p></div>`).join('')
          : '<p style="font-size:13px;color:var(--text3)">Sin plantillas para este paciente.</p>'}
      </div>
      <hr class="divider"/>
      <p style="font-weight:500;margin-bottom:8px">O crear nueva plantilla</p>
      <div style="display:flex;gap:8px">
        <input id="wnpt-nom" placeholder="Nombre de la plantilla" style="flex:1"/>
        <button class="btn-s" onclick="wizCrearPlt()">Crear</button>
      </div>
      <p id="w-err2" class="err" style="min-height:14px;margin-top:6px"></p>
      <div style="display:flex;gap:8px;margin-top:14px">
        <button class="btn-s" onclick="wizGoto(1)">← Atrás</button>
        <button class="btn-p" id="wbtn3" onclick="wizGoto(3)" ${!wiz.plantilla ? 'disabled' : ''}>Continuar →</button>
      </div>
    </div>`
  }
  if (wiz.step === 3) {
    el.innerHTML = `<div class="card">
      <p style="font-size:12px;color:var(--text2)">Paciente: <strong>${wiz.paciente.apellidos}, ${wiz.paciente.nombres}</strong> · Plantilla: <strong>${wiz.plantilla.nombre}</strong></p>
      <hr class="divider"/>
      <div class="g2" style="margin-bottom:12px">
        <div class="row" style="grid-column:span 2"><label>Médico</label><input id="wd-med" placeholder="Dr./Dra. …"/></div>
        <div class="row" style="grid-column:span 2"><label>Diagnóstico</label><input id="wd-diag"/></div>
        <div class="row"><label>Fecha de recepción</label><input type="date" id="wd-frecep" value="${new Date().toISOString().slice(0, 10)}"/></div>
        <div class="row"><label>Observaciones</label><input id="wd-obs"/></div>
      </div>
      <div id="wiz-prods"></div>
      <div style="display:flex;gap:8px">
        <button class="btn-s" onclick="wizGoto(2)">← Atrás</button>
        <button class="btn-p" onclick="wizSubmit()">Crear receta</button>
      </div>
      <p id="w-err3" class="err" style="min-height:14px;margin-top:6px"></p>
    </div>`
    renderWizProds()
    // Catálogo de productos (para el desplegable de "Agregar"); se carga una sola vez.
    if (!wiz.catalogo) {
      sb('GET', 'listado_productos', null, '?select=*&order=categoria.asc,producto.asc&limit=500')
        .then(lp => { wiz.catalogo = lp }).catch(() => { wiz.catalogo = [] })
    }
  }
}

// ── Paso 3: revisar/editar los productos de la plantilla ───────────────────
// Los cambios se guardan en la plantilla; el trigger de la base los copia
// a la receta en el momento de crearla.
function renderWizProds() {
  const el = document.getElementById('wiz-prods'); if (!el) return
  const ps = wiz.pltProds
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <p style="font-weight:500">Productos de la plantilla (${ps.length})</p>
      <button class="btn-p btn-sm" onclick="wizShowAddProd()">+ Agregar</button>
    </div>
    <p style="font-size:11px;color:var(--text2);margin-bottom:10px">Revisá la medicación antes de crear la receta. Lo que edites acá queda guardado en la plantilla.</p>
    ${ps.length ? `<div class="card" style="padding:0;overflow:hidden;margin-bottom:12px"><table>
        <thead><tr><th>Producto</th><th>Cantidad</th><th>Origen</th><th></th></tr></thead>
        <tbody>${ps.map(p => `<tr>
          <td>${p.producto || '—'} ${p.categoria ? `<span style="color:var(--text3);font-size:11px">[${p.categoria}]</span>` : ''}</td>
          <td>${p.cantidad || '—'}</td><td style="font-size:12px">${p.origen_producto || '—'}</td>
          <td><button class="btn-danger" onclick="wizDelProd(${p.id})">×</button></td>
        </tr>`).join('')}</tbody></table></div>`
      : '<p style="color:var(--text3);font-size:13px;margin-bottom:12px">La plantilla no tiene productos cargados.</p>'}
    <div id="wiz-add-prod"></div>`
}
async function wizRecargarProds() {
  try { wiz.pltProds = await sb('GET', 'plantillas_productos', null, `?plantilla_id=eq.${wiz.plantilla.id}&select=*`) } catch (e) { }
  renderWizProds()
}
async function wizShowAddProd() {
  const el = document.getElementById('wiz-add-prod'); if (!el) return
  if (!wiz.catalogo) { // por si todavía no terminó de cargar
    el.innerHTML = '<p class="loading" style="font-size:12px">Cargando catálogo…</p>'
    try { wiz.catalogo = await sb('GET', 'listado_productos', null, '?select=*&order=categoria.asc,producto.asc&limit=500') } catch (e) { wiz.catalogo = [] }
    if (!document.getElementById('wiz-add-prod')) return
  }
  const lp = wiz.catalogo
  el.innerHTML = `
    <div style="background:var(--surface2);border:1px solid var(--border);border-radius:9px;padding:12px 14px;margin-bottom:12px">
      <p style="font-size:12px;font-weight:500;margin-bottom:10px">Agregar producto</p>
      <div class="g2" style="margin-bottom:10px">
        <div class="row" style="grid-column:span 2"><label>Del catálogo (opcional)</label>
          <select id="wp-sel" onchange="wizAutoFillProd()">
            <option value="">— Seleccionar del catálogo —</option>
            ${lp.map(p => `<option value="${p.id}" data-cat="${escAttr(p.categoria || '')}" data-nom="${escAttr(p.producto || '')}">${p.categoria ? `[${p.categoria}] ` : ''}${p.producto || ''}</option>`).join('')}
          </select></div>
        <div class="row"><label>Categoría</label><input id="wp-cat" placeholder="Ej: Insulinas"/></div>
        <div class="row"><label>Producto *</label><input id="wp-nom" placeholder="Nombre del medicamento"/></div>
        <div class="row"><label>Cantidad</label><input id="wp-cant" placeholder="Ej: 2 cajas"/></div>
        <div class="row"><label>Origen</label>
          <select id="wp-orig"><option value="GEMPRO">GEMPRO</option><option value="Farmacia HIG">Farmacia HIG</option></select></div>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn-p btn-sm" onclick="wizAddProd()">Agregar</button>
        <button class="btn-s btn-sm" onclick="document.getElementById('wiz-add-prod').innerHTML=''">Cancelar</button>
      </div>
      <p id="wp-err" class="err" style="min-height:14px"></p>
    </div>`
}
function wizAutoFillProd() {
  const s = document.getElementById('wp-sel'), o = s.options[s.selectedIndex]
  if (o.value) { document.getElementById('wp-cat').value = o.dataset.cat || ''; document.getElementById('wp-nom').value = o.dataset.nom || '' }
}
async function wizAddProd() {
  const errEl = document.getElementById('wp-err')
  const nom = document.getElementById('wp-nom')?.value.trim()
  if (!nom) { errEl.textContent = 'El nombre del producto es requerido.'; return }
  errEl.textContent = ''
  const sid = document.getElementById('wp-sel')?.value
  try {
    await sb('POST', 'plantillas_productos', {
      plantilla_id: wiz.plantilla.id, producto_id: sid ? +sid : null,
      categoria: document.getElementById('wp-cat').value.trim() || null, producto: nom,
      cantidad: document.getElementById('wp-cant').value.trim() || null,
      origen_producto: document.getElementById('wp-orig').value,
    })
    await wizRecargarProds()
  } catch (e) { const el2 = document.getElementById('wp-err'); if (el2) el2.textContent = 'Error: ' + e.message }
}
async function wizDelProd(prodId) {
  if (!confirm('¿Quitar este producto de la plantilla?')) return
  try { await sb('DELETE', 'plantillas_productos', null, `?id=eq.${prodId}`); await wizRecargarProds() }
  catch (e) { alert('Error: ' + e.message) }
}
async function wizBuscarPac() {
  const q = document.getElementById('wq')?.value.trim(); const el = document.getElementById('wresults'); if (!el || !q) return
  el.innerHTML = '<p class="loading">Buscando…</p>'
  try {
    searchResults = await sb('GET', 'pacientes', null, `?or=(dni.ilike.*${q}*,apellidos.ilike.*${q}*,nombres.ilike.*${q}*)&limit=6`)
    el.innerHTML = searchResults.length ?
      `<div style="display:flex;flex-direction:column;gap:6px">${searchResults.map((p, i) => `
        <div class="card card-hover" onclick="wizSelPac(${i})" style="padding:9px 13px">
          <span style="font-weight:500">${p.apellidos}, ${p.nombres}</span>
          <span style="font-size:12px;color:var(--text3);margin-left:8px">DNI ${p.dni}</span>
        </div>`).join('')}</div>` :
      '<p style="font-size:13px;color:var(--text3)">Sin resultados.</p>'
  } catch (e) {}
}
function wizSelPac(i) { wiz.paciente = searchResults[i]; wiz.step = 2; renderWiz() }
async function wizCrearPac() {
  const d = id => document.getElementById(id)?.value.trim()
  const [dni, ap, nom] = [d('wnp-dni'), d('wnp-ap'), d('wnp-nom')]
  if (!dni || !ap || !nom) { document.getElementById('w-err').textContent = 'DNI, apellidos y nombres son requeridos.'; return }
  try {
    const [p] = await sb('POST', 'pacientes', { dni, apellidos: ap, nombres: nom, cuil: d('wnp-cuil') || null, telefono: d('wnp-tel') || null })
    wiz.paciente = p; wiz.step = 2; renderWiz()
  } catch (e) { document.getElementById('w-err').textContent = 'Error: ' + e.message }
}
async function wizSelPlt(id, nombre) {
  wiz.plantilla = { id, nombre }
  try { wiz.pltProds = await sb('GET', 'plantillas_productos', null, `?plantilla_id=eq.${id}&select=*`) } catch (e) { wiz.pltProds = [] }
  document.querySelectorAll('[id^="wpt-"]').forEach(el => el.classList.remove('selected'))
  document.getElementById('wpt-' + id)?.classList.add('selected')
  const b = document.getElementById('wbtn3'); if (b) b.disabled = false
}
async function wizCrearPlt() {
  const errEl = document.getElementById('w-err2')
  const n = document.getElementById('wnpt-nom')?.value.trim(); if (!n) return
  // No permitir dos plantillas con el mismo nombre para el mismo paciente.
  if (wiz.plts.some(p => mismoNombre(p.nombre, n))) {
    errEl.textContent = 'Ya existe una plantilla con ese nombre para este paciente. Elegí otro nombre.'
    return
  }
  errEl.textContent = ''
  try {
    const [p] = await sb('POST', 'plantillas', { nombre: n, paciente_id: wiz.paciente.id })
    wiz.plantilla = p; wiz.pltProds = []; renderWiz()
  } catch (e) { errEl.textContent = msgErrPlantilla(e) }
}
async function wizSubmit() {
  const err = document.getElementById('w-err3'); err.textContent = 'Creando…'; err.className = ''
  const d = id => document.getElementById(id)?.value || null
  try {
    await sb('POST', 'recetas', {
      paciente_id: wiz.paciente.id, plantilla_id: wiz.plantilla.id,
      medico: d('wd-med'), diagnostico: d('wd-diag'), fecha_recepcion: d('wd-frecep'), observaciones: d('wd-obs'),
    })
    await renderRecetas()
  } catch (e) { err.className = 'err'; err.textContent = 'Error: ' + e.message }
}

// Los botones del HTML usan onclick="..." y necesitan estas funciones globales.
Object.assign(window, {
  renderRecetas, filterRecetas, openReceta, saveReceta, showWizReceta, wizGoto,
  wizBuscarPac, wizSelPac, wizCrearPac, wizSelPlt, wizCrearPlt, wizSubmit,
  wizShowAddProd, wizAutoFillProd, wizAddProd, wizDelProd,
})
