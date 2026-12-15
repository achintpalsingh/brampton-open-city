import {chromium} from '@playwright/test'
import fs from 'node:fs'
const dir='artifacts/visual-qa/',run=process.argv[2]||'initial'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try{
 const p=await browser.newPage({viewport:{width:run==='initial'?800:1152,height:run==='initial'?450:648}})
 p.on('response',r=>{if(r.status()>=400)console.log(r.url())});p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 if(process.argv[3]==='walk'){
  await p.goto('http://localhost:3219/review.html')
  await p.waitForFunction(()=>document.images.length===10&&Array.from(document.images).every(i=>i.naturalWidth))
  await p.screenshot({path:dir+run+'-gallery.jpg',fullPage:true,quality:90})
 }
 await p.goto('http://localhost:3219/',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>window.downtown||document.querySelector('#load').textContent!=='BUILDING DOWNTOWN BRAMPTON',null,{timeout:120000})
 if(!await p.evaluate(()=>!!window.downtown))throw Error(await p.locator('#load').innerText())
 console.log(await p.locator('#load').innerText())
 await p.keyboard.press('h')
 await p.waitForLoadState('networkidle')
 await p.evaluate(()=>new Promise(r=>{let frames=0;const step=()=>{if(++frames===24)r();else requestAnimationFrame(step)};requestAnimationFrame(step)}))
 if(process.argv[3]==='walk'){
  const sample=async()=>p.evaluate(()=>window.downtown.camera.position.toArray())
  const start=await sample()
  await p.keyboard.down('w')
  const frames=await p.evaluate(()=>new Promise(resolve=>{
   let t0,prev,intervals=[]
   const measure=t=>{
    if(prev)intervals.push(t-prev)
    prev=t;t0??=t
    if(t-t0>=8000)resolve(intervals);else requestAnimationFrame(measure)
   }
   requestAnimationFrame(measure)
  }))
  await p.keyboard.up('w')
  const end=await sample(),distance=Math.hypot(end[0]-start[0],end[2]-start[2])
  const fps=frames.length*1000/frames.reduce((a,b)=>a+b,0)
  const p95ms=[...frames].sort((a,b)=>a-b)[Math.floor(frames.length*.95)]
  console.log({start,end,distance,fps,p95ms})
  fs.writeFileSync(dir+run+'-motion.json',JSON.stringify({start,end,distance,fps,p95ms,frames}))
  await p.screenshot({path:dir+run+'-motion.jpg',quality:93})
 }else{
 let results=[]
 await p.evaluate(()=>{window.downtown.metrics.frames=[]})
 for(const n of (process.argv.slice(3).length?process.argv.slice(3).map(Number):[2,1,4,7,5,9,3,6,8,10])){
  await p.keyboard.press(String(n%10))
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  await p.evaluate(()=>new Promise(r=>{let n=0;window.downtown.metrics.frames=[];function tick(){if(++n>=12)r();else requestAnimationFrame(tick)}requestAnimationFrame(tick)}))
  await p.screenshot({path:dir+run+'-'+n+'.jpg',quality:93,timeout:120000})
  const result=await p.evaluate(()=>window.downtown.metrics);results.push({n,...result});fs.writeFileSync(dir+run+'.json',JSON.stringify(results,null,2));console.log(n,result.draws,result.triangles)
 }
 if(results.length===10){
  const point=()=>p.evaluate(()=>window.downtown.camera.position.toArray())
  await p.keyboard.press('2')
  const a=await point()
  await p.keyboard.down('w')
  await p.evaluate(()=>new Promise(resolve=>{let n=0;function next(){if(++n>=10)resolve();else requestAnimationFrame(next)}next()}))
  await p.keyboard.up('w')
  const b=await point()
  await p.keyboard.press('f');const c=await point();await p.keyboard.press('f');const d=await point()
  if(Math.hypot(a[0]-b[0],a[2]-b[2])<.05||c[1]<10||Math.abs(d[1]-1.69)>.01)throw Error('Camera control check failed')
  console.log({a,b,c,d})
  fs.writeFileSync(dir+run+'-walk.json',JSON.stringify({a,b,c,d}))
 }
 }
}finally{await browser.close()}

