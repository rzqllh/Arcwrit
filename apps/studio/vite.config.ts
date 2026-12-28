import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { offlinePlugin } from './vite-pwa.mjs'
export default defineConfig({
 plugins:[react(),tailwindcss(),offlinePlugin],
 build:{rolldownOptions:{output:{codeSplitting:{groups:[
  {name:'react-runtime',test:/node_modules\/(react|react-dom|scheduler)\//},
  {name:'zip-runtime',test:/node_modules\/(jszip|pako|readable-stream)\//},
  {name:'schema-runtime',test:/node_modules\/zod\//},
 ]}}}},
 test:{environment:'node',include:['src/**/*.test.{ts,tsx}','tests/**/*.test.{ts,tsx}']},
})
