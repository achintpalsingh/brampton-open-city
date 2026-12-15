import * as T from '../vendor/three.module.js'
import {pbr} from './light.mjs'
export function roads(scene,data){
 const asphalt=pbr('asphalt_02','#90949a'),walk=pbr('concrete_pavement','#e4dacf'),grass=pbr('aerial_grass_rock','#afb187')
 asphalt.userData.paving=walk
 const parking=new T.MeshStandardMaterial({color:'#dedbcd',side:T.DoubleSide});const paint=new T.MeshStandardMaterial({color:'#f2ca6d',side:T.DoubleSide})
 const groups=new Map()
 function strip(a,b,w,h,m,scale=5,pad=0){
  const l=Math.hypot(b.x-a.x,b.z-a.z);if(l<.02)return
  let dx=(b.x-a.x)/l,dz=(b.z-a.z)/l
  if(!groups.has(m))groups.set(m,{p:[],uv:[]})
  const {p,uv}=groups.get(m)
  for(const [i,j] of [[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]]){
   const t=i?l+pad:-pad,x=a.x+dx*t-dz*w*j*.5,z=a.z+dz*t+dx*w*j*.5
   p.push(x,h,z);uv.push(x/scale,z/scale)
  }
 }
 for(let z=-500;z<=500;z+=40)for(let x=-500;x<500;x+=40)strip({x,z},{x:x+40,z},40,-.031,grass,22)
 strip({x:-3000,z:0},{x:3000,z:0},6100,-2,grass,22)
 for(const {points,tags:t} of data.roads){
  const foot=/path|footway|pedestrian|steps|cycleway/.test(t.highway)
  const primary=/^(Main Street|Queen Street)/.test(t.name||'')
  const w=primary?12.3:foot?1.8:t.highway==='service'?4.6:Number(t.lanes||2)*3.45
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],l=Math.hypot(a.x-b.x,a.z-b.z)
   if(t.service==='parking_aisle'&&l>14){
    strip(a,b,15.2,.024,asphalt,5)
    for(let d=1;d<l-1;d+=2.75)for(const sign of [-1,1]){
     const p=s=>({x:a.x+(d*(b.x-a.x)-s*sign*(b.z-a.z))/l,z:a.z+(d*(b.z-a.z)+s*sign*(b.x-a.x))/l})
     strip(p(2.65),p(7.5),.085,.042,parking)
    }
   }
   if(foot){if(!t.crossing)strip(a,b,w,.006,walk,3,.13);continue}
   if(w>5)strip(a,b,w+4.5,.012,walk,3,.5)
   strip(a,b,w,.035,asphalt,5,.38)
   if(primary&&l>19)strip(a,b,.111,.045,paint,1,-6)
  }
 }
 for(const [m,{p,uv}] of groups){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;scene.add(mesh)
 }
 return asphalt
}
