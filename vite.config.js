import { defineConfig } from 'vite'

// base: la app se publica en https://<usuario>.github.io/farmacia-hig/
// por eso todas las rutas de los archivos cuelgan de /farmacia-hig/.
export default defineConfig({
  base: '/farmacia-hig/',
})
