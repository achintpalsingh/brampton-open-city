import fs from 'node:fs'
const run=process.argv[2]||'queen-day'
const path='artifacts/visual-qa/',metrics=JSON.parse(fs.readFileSync(path+run+'.json')),walk=JSON.parse(fs.readFileSync(path+run+'-walk.json'))
const names=['Four Corners','Main Street North','Queen Street East','Commercial storefronts','Residential frontage','Traffic infrastructure','Downtown from above','Shop materials','Parked vehicles','Garden Square and the Dominion clock']
const sorted=metrics.sort((a,b)=>a.n-b.n)
const rows=sorted.map(m=>{
 const frames=m.frames.slice(0,11),fps=1000*frames.length/frames.reduce((s,t)=>s+t)
 return '| '+[m.n,names[m.n-1],fps.toFixed(1),m.draws,m.triangles,(m.heap/1048576).toFixed(1)].join(' | ')+' |'
})
const m=metrics.find(m=>m.n===2)
fs.writeFileSync('PERFORMANCE_REPORT.md',`# Phase 0 performance
Chrome headless at 1152 × 648 with MSAA on Windows. The graphics adapter reported by ANGLE was ${m.gpu}. Browser WebGPU exposure was ${m.webgpu}. The scene used WebGL2.

The first renderer submission occurred ${(m.loaded/1000).toFixed(2)} s after viewer initialization began. This includes geometry, HDR and model setup and excludes module fetches and any late texture uploads. The browser reported ${m.memory.geometries} active geometries and ${m.memory.textures} textures for the first capture. Heap is JavaScript memory only. No claim is made about total GPU memory or process RSS.

| View | Scene | FPS | Draws | Triangles | JS heap MiB |
|---|---|---:|---:|---:|---:|
${rows.join('\n')}

Each FPS estimate uses the first eleven consecutive requestAnimationFrame intervals after changing presets and resetting the sample. These short intervals include possible shader compilation, GPU contention and browser scheduling. They do not establish sustained performance. Raw samples are in [${run}.json](artifacts/visual-qa/${run}.json).

A separate [eight-second walk](artifacts/visual-qa/queen-motion-motion.json) on the queen-day build covered 21.30 m on Main Street North at 52.6 FPS on average. The 95th-percentile frame time was 33.5 ms. This run used the same resolution with the review overlay hidden. It represents a warmed, short route on this system. [Last frame](artifacts/visual-qa/queen-motion-motion.jpg).

The walk check moved the camera ${Math.hypot(walk.b[0]-walk.a[0],walk.b[2]-walk.a[2]).toFixed(2)} m. Flight and landing recorded heights of ${walk.c[1]} and ${walk.d[1]} m. See [${run}-walk.json](artifacts/visual-qa/${run}-walk.json). Run node phase0/qa.mjs with a fresh label while the local server is on port 3219. Use node phase0/report.mjs followed by that label to regenerate the gallery and performance report.
`)
console.log(rows,m.loaded,walk)
fs.writeFileSync('review.html',`<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>Downtown Brampton · Location review</title>
<style>body{background:#101211;color:#ecebe3;margin:5vw;font:16px/1.5 Arial}h1{font:normal clamp(48px,7vw,108px)/1 Georgia;letter-spacing:-.06em;margin:28px 0}small{color:#d8bd89;letter-spacing:2px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(460px,100%),1fr));gap:32px 20px;margin:3em 0}a{color:inherit;text-decoration:none}img{display:block;width:100%;margin-bottom:12px}span{float:right;color:#d8bd89}p{color:#c1c1bb;max-width:690px}</style>
<small>ANDYY’S ON MISSION　 /　 PHASE 0</small><h1>Downtown Brampton</h1><p>Ten daylight views from the working 3D district. Select a still to open the full capture. Use the arrow link beside each caption to explore the location.</p>
<main>${[2,10,9,3,1,4,7,6,5,8].map(n=>'<article><a href="artifacts/visual-qa/'+run+'-'+n+'.jpg"><img alt="'+names[n-1]+'" src="artifacts/visual-qa/'+run+'-'+n+'.jpg"></a><a href="http://localhost:3219/?view='+n+'"><span>Explore ↗</span>'+String(n).padStart(2,'0')+'　'+names[n-1]+'</a></article>').join('')}</main><small>© OPENSTREETMAP CONTRIBUTORS　 /　 GEOMETRY AND SHOP FRONTS ARE APPROXIMATE　 ·　 <a href="ASSET_LICENSES.md">ASSET CREDITS</a></small>`)


