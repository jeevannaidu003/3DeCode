// Copies the Pyodide runtime into dist/pyodide so the Android app can run real Python offline.
import { cpSync, mkdirSync } from 'node:fs'
const from = 'node_modules/pyodide'
const to = 'dist/pyodide'
mkdirSync(to, { recursive: true })
for (const f of ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) cpSync(`${from}/${f}`, `${to}/${f}`)
console.log('Pyodide copied to', to)
