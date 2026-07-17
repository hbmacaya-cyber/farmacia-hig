# Farmacia HIG — Hospital Itaembé Guazú

Sistema web para la gestión de la farmacia hospitalaria: recetas, pacientes, productos,
plantillas de medicación, seguimiento y dashboard analítico.

**App en vivo:** https://hbmacaya-cyber.github.io/farmacia-hig/

## Puesta en marcha en una PC nueva

Requisitos: [Node.js](https://nodejs.org), [Git](https://git-scm.com).

```bash
# 1. Descargar el proyecto
git clone https://github.com/hbmacaya-cyber/farmacia-hig.git
cd farmacia-hig

# 2. Crear el archivo .env a partir de .env.example y completar las credenciales de Supabase
#    (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY)

# 3. Instalar dependencias
npm install

# 4. Correr en modo desarrollo
npm run dev
```

## Publicar cambios

Cada `git push` a la rama `main` publica automáticamente la app en GitHub Pages
(vía GitHub Actions). Tarda 1–2 minutos.

## Tecnologías

Vite + JavaScript vanilla · Chart.js · Supabase (API REST) · GitHub Pages.

Documentación completa del proyecto para desarrollo asistido: ver [`CLAUDE.md`](CLAUDE.md).
