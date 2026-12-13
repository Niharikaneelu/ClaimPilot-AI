import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
const portal = process.env.PORTAL
if (portal && !["shell","customer","officer","admin"].includes(portal)) throw Error("Unknown portal")
export default defineConfig({
  resolve: {alias: portal ? {"./App.tsx": "./"+portal+".tsx"} : {}},
  build: portal ? {outDir:"dist/"+portal, assetsDir:"static/"+portal} : {},
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }), 
    tailwindcss()
  ],
})
