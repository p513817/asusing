import {buildSync} from 'esbuild'

// Bundle into club.js so the browser and regression tests use the same services.
export const serviceBundle = buildSync({
  entryPoints: ['src/services/index.ts'],
  bundle: true, write: false, format: 'iife',
  globalName: 'ClubServices', target: 'es2022'
}).outputFiles[0].text
