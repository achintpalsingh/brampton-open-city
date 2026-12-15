import * as T from '../vendor/three.module.js'
import {street} from './corners.mjs'
import {pointInPolygon,nearestOnSegment} from '../driving.mjs'
const main=-.774407
const shot=(label,x,t,y,turn,pitch)=>[label,...Object.values(street(x,t)),y,turn+main,pitch]
export const shots=[
 shot('Four Corners',-3,-4,2.2,.09,.055),shot('Main Street North',-8.22,38.4,1.62,.12,.052),
 shot('Queen Street East',-15,-1.7,1.74,1.49,.07),shot('The shopfronts',-5.85,37.7,1.64,-.72,.13),
 ['Residential Brampton',215,7.7,1.69,.79,.125],shot('Queen & Main',2.9,-15,3.35,-.16,-.06),
 shot('Downtown Brampton',-33,-118,107,.27,-.81),shot('Brick & glass',-5.1,59,2.1,-1.08,.37),
 shot('Main Street',-2.02,38.75,1.21,-.38,.021),shot('Garden Square',8.89,9.64,1.67,1.05,.265)]
export function controls(camera,data,cars){
 let yaw=0,pitch=0,fly=false,index=0
 const p=camera.position,keys=new Set(),el=id=>document.getElementById(id)
 const bounds=data.buildings.map(({points})=>{const x=points.map(p=>p.x),z=points.map(p=>p.z);return {points,a:Math.min(...x)-.3,b:Math.max(...x)+.3,c:Math.min(...z)-.3,d:Math.max(...z)+.3}})
 function blocked(x,z){
  const u=(x-45)*.715-(z+44)*.699,t=-(x-45)*.699-(z+44)*.715
  if(u>6.46&&u<9.05&&t>17.78&&t<26.22)return true
  if((Math.abs(u-11.4)<.71||Math.abs(u-17.6)<.71)&&[13,22,31,40,49].some(k=>Math.abs(t-k)<2))return true
  if(Math.abs(u+9.18)<.53&&[41.55,49.68,64.76].some(k=>Math.abs(t-k)<1.06))return true
  if(u< -9.38&&u> -26&&((t>6.5&&t<53)||(t>57&&t<123)))return true
  if(cars.some(q=>Math.abs((x-q.x)*Math.cos(q.heading)+(z-q.z)*Math.sin(q.heading))<1.18&&Math.abs((x-q.x)*Math.sin(q.heading)-(z-q.z)*Math.cos(q.heading))<2.56))return true
  return bounds.some(({points,a,b,c,d})=>x>=a&&x<=b&&z>=c&&z<=d&&(pointInPolygon(x,z,points)||points.some((a,i)=>nearestOnSegment(x,z,a,points[(i+1)%points.length]).distance<.24)))
 }
 function orient(){camera.rotation.set(pitch,-yaw,0,'YXZ');el('mode').textContent=fly?'Aerial · free camera':'Street level'}
 function view(i){
  index=(i+10)%10;const [title,x,z,h,r,a]=shots[index]
  p.set(x,h,z);yaw=r;pitch=a;fly=h>2.4
  el('caption').textContent=title;el('locator').textContent=String(index+1).padStart(2,'0')+'   /   10    ·    Ontario, Canada'
  camera.fov=[1,8].includes(index)?49:61;camera.updateProjectionMatrix();orient()
 }
 el('next').onclick=()=>view(index+1);el('prev').onclick=()=>view(index-1)
 const canvas=document.querySelector('canvas')
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw+=e.movementX*.004;pitch=T.MathUtils.clamp(pitch-e.movementY*.004,-1.54,1.54);orient()}}
 addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();keys.add(k);if(e.repeat)return
  if(k==='f'){if(fly&&blocked(p.x,p.z)){el('mode').textContent='Move above a clear street to land';return}fly=!fly;p.y=fly?Math.max(p.y,12):1.69;pitch=fly?-.38:.01;orient()}
  if(k==='h')el('frame').hidden=!el('frame').hidden
  if(/^\d$/.test(k))view((Number(k)+9)%10)
  if(k==='arrowright'||k==='arrowleft')view(index+(k==='arrowright'?1:-1))
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear())
 view(+(new URLSearchParams(location.search).get('view')||2)-1)
 return {view,blocked,move(dt){
  const speed=dt*(fly?17:2.65)*(keys.has('shift')?3:1),axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const f=axis('w','s')*speed,r=axis('d','a')*speed,dx=f*Math.sin(yaw)+r*Math.cos(yaw),dz=-f*Math.cos(yaw)+r*Math.sin(yaw)
  if(fly)p.y=T.MathUtils.clamp(p.y+speed*axis('e','q'),1.68,200)
  if(dx&&Math.abs(p.x+dx-45)<250&&(fly||!blocked(p.x+dx,p.z)))p.x+=dx
  if(dz&&Math.abs(p.z+dz+44)<250&&(fly||!blocked(p.x,p.z+dz)))p.z+=dz
 }}
}
