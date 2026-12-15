import {clockHouse} from './dominion.mjs'
import {landscaping,streetKit} from './trees.mjs'
import * as T from '../vendor/three.module.js'
import {roads} from './roads.mjs'
import {district,street} from './corners.mjs'
import {lighting} from './light.mjs'
import {buildBuildings} from './buildings.mjs'
import {parked,streetProbe} from './parked.mjs'
import {controls} from './camera.mjs'
const start=performance.now(),load=document.getElementById('load')
async function init(){
 const data=await (await fetch('phase0/core.json')).json(),scene=new T.Scene()
 const camera=new T.PerspectiveCamera(61,innerWidth/innerHeight,.09,1100)
 const low=location.search.includes('low')
 const renderer=new T.WebGLRenderer({antialias:!low,powerPreference:'high-performance'})
 document.body.append(renderer.domElement)
 function resize(){renderer.setPixelRatio(low?.75:Math.min(1.35,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 resize();addEventListener('resize',resize)
 const spots=[[-4.92,45.3],[-4.85,52.5],[-4.85,66],[4.89,29],[4.9,37],[-4.92,21],[4.9,55],[-4.8,82],[4.85,-25],[-4.9,-32],[-4.8,-41],[4.8,-50]].map(([x,t])=>({...street(x,t),heading:-.774407+(x<0?0:Math.PI)}))
 // Queen Street's OSM centreline is oblique to the Main Street frame.
 for(const x of [21,30,48,56,77]){
  spots.push({...street(x,.13*x-4.93),heading:-.774407-Math.PI/2-.129})
 }
 const control=controls(camera,data,spots)
 const task=Promise.all([lighting(scene,renderer,camera),parked(scene,spots)])
 const road=roads(scene,data),corners=district(scene,road)
 const special=new Set('366983297 665333483 665333484 665333485 663032457 665333486 665333487 665333488 665333489 665333490 665333491 196807035'.split(' '))
 const layer=buildBuildings(scene,data.buildings.filter(b=>!special.has(b.id)))
 const [light,parking]=await task
 await scene.userData.models
 streetKit(scene);clockHouse(scene)
 const updateTrees=landscaping(scene,renderer,data,control.blocked)
 light();corners();updateTrees?.(camera)
 if(!low)scene.userData.streetProbe=streetProbe(renderer,scene,parking,spots[0])
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const metrics={gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',webgpu:!!navigator.gpu,frames:[],draws:0,triangles:0,loaded:0}
 // Static district: keep the sun shadow map anchored between camera moves.
 const shadowOrigin=new T.Vector3(Infinity,0,Infinity)
 renderer.shadowMap.autoUpdate=false
 let last=0
 function frame(now){
  if(last){metrics.frames.push(now-last);if(metrics.frames.length>120)metrics.frames.shift()}
  control.move(Math.min((now-last)/1000,.06));last=now;const near=Math.max(.13,camera.position.y*.055)
  if(near!==camera.near){camera.near=near;camera.updateProjectionMatrix()}
  if(shadowOrigin.distanceToSquared(camera.position)>36){
   shadowOrigin.copy(camera.position);light();renderer.shadowMap.needsUpdate=true
  }
  corners();updateTrees?.(camera)
  renderer.render(scene,camera)
  metrics.draws=renderer.info.render.calls;metrics.triangles=renderer.info.render.triangles
  metrics.memory=renderer.info.memory;metrics.heap=performance.memory?.usedJSHeapSize
  if(!metrics.loaded){metrics.loaded=performance.now()-start;load.hidden=true;window.downtown={metrics,control,camera}}
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
init().catch(e=>{console.error(e);load.textContent=e.message})
