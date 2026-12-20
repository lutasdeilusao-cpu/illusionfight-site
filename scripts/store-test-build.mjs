// Build de teste offline do minigame já existente. Execute na raiz do site.
import { build } from 'vite'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
const outDir=resolve(process.argv[2] || 'dist-store-test')
mkdirSync(outDir,{recursive:true})
const puzzle=resolve('src/components/Puzzles/PuzzleSlidingTiles.jsx')
const entry=resolve('store-offline.jsx')
const copy=Object.fromEntries(['pt','en','es'].map(lang=>[lang,JSON.parse(readFileSync('src/i18n/tama/'+lang+'.json')).tama.minigames.cozy]))
await build({configFile:false,publicDir:false,envFile:false,build:{outDir,emptyOutDir:false,lib:{entry,name:'Tama',formats:['iife'],fileName:()=> 'game.js',cssFileName:'game'}},
 define:{'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'offline',enforce:'pre',resolveId(id){if(id===entry)return entry;if(id.endsWith('/LanguageContext'))return 'offline-lang'},
 load(id){
 if(id==='offline-lang')return `const l=navigator.language.slice(0,2),c=${JSON.stringify(copy)}
 export const useLanguage=()=>({t:(k,v)=>v?'↔ '+v.n:(c[l]||c.en)[k.split('.').pop()]})`
 if(id===entry)return `import React from 'react'
 import {createRoot} from 'react-dom/client'
 import Puzzle from '${puzzle}'
 import './src/pages/games/Tamagoshi/Tama2Minigames.css'
 import puzzleImage from './src/pages/games/Tamagoshi/arte/puzzle-picnic.webp'
 createRoot(document.getElementById('root')).render(<Puzzle config={{theme:'tama',puzzleImage}} onSolve={()=>document.querySelector('h1').textContent='🏆 LDI Tama'}/>)`
 }}]})
writeFileSync(outDir+'/index.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LDI Tama</title>
<link rel="stylesheet" href="game.css"><style>body{background:#142744;color:white;font:16px system-ui;text-align:center}#root{max-width:340px;margin:auto}.t2-sliding-frame{margin:auto}button{font-size:24px;border-radius:16px;cursor:pointer}</style>
<h1>LDI Tama</h1><div id="root"></div><p><button onclick="location.reload()">↻</button></p><script src="game.js"></script>`)
execFileSync('zip',['-q','ldi-tama.zip','index.html','game.js','game.css'],{cwd:outDir})
