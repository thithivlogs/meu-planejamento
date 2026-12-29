import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { SITE } from './src/config/site.ts'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwind(),
    { name: 'nome-do-site', transformIndexHtml: (h) => h.replaceAll('%NOME%', SITE.nome).replaceAll('%DESCRICAO%', SITE.descricao) },
  ],
})
