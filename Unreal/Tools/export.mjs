import {build} from 'esbuild'
import {chromium} from '@playwright/test'
import fs from 'node:fs'
const root='Unreal/Brampton/SourceArt/'
const script=(await build({entryPoints:['Unreal/Tools/assemble.mjs'],bundle:true,format:'iife',write:false,platform:'browser',external:['node:*']})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.on('pageerror',e=>console.log(e.message))
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,120))})
 await p.route('**/stage-ue.html',route=>route.fulfill({body:'<!doctype html><title>District export</title>',contentType:'text/html'}))
 await p.goto('http://localhost:3219/stage-ue.html')
 await p.exposeFunction('writeBin',(name,part,first)=>{
  if(!/^[A-Za-z0-9_]+$/.test(name))throw Error(name)
  fs.writeFileSync(root+name+'.glb',Buffer.from(part,'base64'),{flag:first?'w':'a'})
 })
 await p.addScriptTag({content:script})
 const layout=await p.evaluate(()=>window.exportScene())
 fs.writeFileSync(root+'layout.json',JSON.stringify(layout,null,2))
 console.log('Layers',layout.layers.length,'Trees',layout.trees.length,'Cars',layout.cars.length)
}finally{await browser.close()}

