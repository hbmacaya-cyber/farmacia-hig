// Pantalla: Productos — catálogo de medicamentos por categoría.
import { sb } from '../supabase.js'

let allProductos = []

export async function renderProductos() {
  const el = document.getElementById('v-productos')
  el.innerHTML = '<p class="loading">Cargando…</p>'
  try {
    allProductos = await sb('GET', 'listado_productos', null, '?order=categoria.asc,producto.asc&limit=500')
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <input id="prodq" placeholder="Buscar producto…" style="width:240px" oninput="filterProds()"/>
        <button class="btn-p" onclick="showNuevoProd()">+ Nuevo producto</button>
      </div>
      <div id="prod-form"></div><div id="prod-table"></div>`
    renderProdsTable(allProductos)
  } catch (e) { el.innerHTML = `<p class="err">Error: ${e.message}</p>` }
}
function filterProds() {
  const q = (document.getElementById('prodq')?.value || '').toLowerCase()
  renderProdsTable(allProductos.filter(p => `${p.producto || ''} ${p.categoria || ''}`.toLowerCase().includes(q)))
}
function renderProdsTable(data) {
  const el = document.getElementById('prod-table'); if (!el) return
  if (!data.length) { el.innerHTML = '<p class="empty">Sin resultados.</p>'; return }
  el.innerHTML = `<div class="card" style="padding:0;overflow:hidden"><table>
    <thead><tr><th>Categoría</th><th>Producto</th><th></th></tr></thead>
    <tbody>${data.map(p => `<tr>
      <td style="color:var(--text3)">${p.categoria || '—'}</td>
      <td style="font-weight:500">${p.producto || '—'}</td>
      <td><button class="btn-s btn-sm" onclick="editProd(${p.id})">Editar</button></td>
    </tr>`).join('')}</tbody></table></div>`
}
function showNuevoProd() {
  document.getElementById('prod-form').innerHTML = `<div class="card" style="max-width:400px;margin-bottom:16px">
    <p style="font-weight:500;margin-bottom:12px">Nuevo producto</p>
    <div class="row" style="margin-bottom:8px"><label>Categoría</label><input id="npe-cat"/></div>
    <div class="row" style="margin-bottom:12px"><label>Producto *</label><input id="npe-nom"/></div>
    <div style="display:flex;gap:8px">
      <button class="btn-p" onclick="saveProd()">Guardar</button>
      <button class="btn-s" onclick="document.getElementById('prod-form').innerHTML=''">Cancelar</button>
    </div>
    <p id="nprod-err" class="err" style="min-height:14px;margin-top:6px"></p>
  </div>`
}
function editProd(id) {
  const p = allProductos.find(x => x.id === id); if (!p) return
  document.getElementById('prod-form').innerHTML = `<div class="card" style="max-width:400px;margin-bottom:16px">
    <p style="font-weight:500;margin-bottom:12px">Editar producto</p>
    <div class="row" style="margin-bottom:8px"><label>Categoría</label><input id="epe-cat" value="${p.categoria || ''}"/></div>
    <div class="row" style="margin-bottom:12px"><label>Producto</label><input id="epe-nom" value="${p.producto || ''}"/></div>
    <div style="display:flex;gap:8px">
      <button class="btn-p" onclick="saveProd(${id})">Guardar</button>
      <button class="btn-s" onclick="document.getElementById('prod-form').innerHTML=''">Cancelar</button>
    </div>
    <p id="eprod-err" class="err" style="min-height:14px;margin-top:6px"></p>
  </div>`
}
async function saveProd(id) {
  const isNew = !id, px = isNew ? 'npe-' : 'epe-'
  const nom = document.getElementById(px + 'nom')?.value.trim()
  if (!nom) { document.getElementById(isNew ? 'nprod-err' : 'eprod-err').textContent = 'El nombre es requerido.'; return }
  try {
    const data = { categoria: document.getElementById(px + 'cat').value.trim() || null, producto: nom }
    if (isNew) await sb('POST', 'listado_productos', data); else await sb('PATCH', 'listado_productos', data, `?id=eq.${id}`)
    await renderProductos()
  } catch (e) { document.getElementById(isNew ? 'nprod-err' : 'eprod-err').textContent = 'Error: ' + e.message }
}

Object.assign(window, { renderProductos, filterProds, showNuevoProd, editProd, saveProd })
