import './style.css'
import { renderRecetas } from './views/recetas.js'
import { renderPacientes } from './views/pacientes.js'
import { renderPlantillas } from './views/plantillas.js'
import { renderProductos } from './views/productos.js'
import { renderDashboard } from './views/dashboard.js'
import { renderSeguimiento } from './views/seguimiento.js'
import { renderDatos } from './views/datos.js'

const TABS = ['recetas', 'pacientes', 'plantillas', 'productos', 'dashboard', 'seguimiento', 'datos']
const NOMBRES = {
  recetas: 'Recetas', pacientes: 'Pacientes', plantillas: 'Plantillas',
  productos: 'Productos', dashboard: 'Dashboard', seguimiento: 'Seguimiento', datos: 'Datos',
}

document.querySelector('#app').innerHTML = `
  <header>
    <span class="logo">⚕ Farmacia HIG</span>
    <nav class="tab-nav">
      ${TABS.map((t, i) => `<button class="tn${i === 0 ? ' active' : ''}" id="tn-${t}" data-tab="${t}">${NOMBRES[t]}</button>`).join('')}
    </nav>
    <div class="hdr-right">
      <span style="font-size:12px;color:var(--text3)">Farmacia HIG</span>
    </div>
  </header>
  <div class="container">
    ${TABS.map((t, i) => `<div id="v-${t}"${i === 0 ? '' : ' style="display:none"'}></div>`).join('')}
  </div>
`

const RENDERS = {
  recetas: renderRecetas, pacientes: renderPacientes, plantillas: renderPlantillas,
  productos: renderProductos, dashboard: renderDashboard, seguimiento: renderSeguimiento, datos: renderDatos,
}

async function nav(view) {
  TABS.forEach(v => {
    document.getElementById('v-' + v).style.display = v === view ? 'block' : 'none'
    document.getElementById('tn-' + v).classList.toggle('active', v === view)
  })
  await RENDERS[view]()
  location.hash = view
}

// Otras pantallas re-renderizan usando nav() desde dentro de sus botones.
window.nav = nav

document.querySelectorAll('nav.tab-nav button').forEach(b => {
  b.addEventListener('click', () => nav(b.dataset.tab))
})

// Abrir la pestaña indicada en la URL (#pacientes, #dashboard, …) o Recetas por defecto.
nav(TABS.includes(location.hash.replace('#', '')) ? location.hash.replace('#', '') : 'recetas')
