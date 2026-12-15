import {Document,WebIO} from '@gltf-transform/core'
import * as T from '../../vendor/three.module.js'
import {street,district} from '../../phase0/corners.mjs'
import {roads} from '../../phase0/roads.mjs'
import {clockHouse} from '../../phase0/dominion.mjs'
import {streetKit} from '../../phase0/trees.mjs'
import {buildBuildings} from '../../phase0/buildings.mjs'
import {shots} from '../../phase0/camera.mjs'
import {pointInPolygon,nearestOnSegment} from '../../driving.mjs'

const io=new WebIO(),layers=[],trees=[],cars=[]
const textures=new Map()
async function image(tex){
 const key=tex.image
 if(textures.has(key))return textures.get(key)
 let blob
 if(key instanceof HTMLCanvasElement)blob=await new Promise(r=>key.toBlob(r))
 else blob=await (await fetch(key.src)).blob()
 const result=[new Uint8Array(await blob.arrayBuffer()),key.src?.match(/\.jpg$/i)?'image/jpeg':'image/png']
 textures.set(key,result)
 return result
}
async function bake(name,objects){
 const doc=new Document(),buffer=doc.createBuffer(),mesh=doc.createMesh(name),used=new Map(),batches=new Map()
 doc.createScene().addChild(doc.createNode(name).setMesh(mesh))
 const attr=(a,type)=>doc.createAccessor().setBuffer(buffer).setArray(a).setType(type)
 async function map(tex){
  if(used.has(tex.image))return used.get(tex.image)
  const [bytes,mime]=await image(tex)
  const t=doc.createTexture(name+'_T'+used.size).setImage(bytes).setMimeType(mime)
  used.set(tex.image,t);return t
 }
 const v=new T.Vector3(),uv=new T.Vector2(),m4=new T.Matrix4(),n3=new T.Matrix3()
 for(const o of objects){
  const m=o.material,g=o.geometry
  if(!m||m.isMeshBasicMaterial)continue
  if(!batches.has(m))batches.set(m,{p:[],n:[],uv:[],c:[],idx:[]})
  const b=batches.get(m),a=g.attributes
  if(m.map)m.map.updateMatrix()
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   if(o.isInstancedMesh){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld)}else m4.copy(o.matrixWorld)
   n3.getNormalMatrix(m4)
   const offset=b.p.length/3
   for(let j=0;j<a.position.count;j++){
    v.fromBufferAttribute(a.position,j).applyMatrix4(m4)
    b.p.push(v.x-45,v.y,v.z+44)
    v.fromBufferAttribute(a.normal,j).applyNormalMatrix(n3)
    if(v.lengthSq()<.01)v.set(0,1,0)
    b.n.push(v.x,v.y,v.z)
    if(a.color){v.fromBufferAttribute(a.color,j);b.c.push(v.x,v.y,v.z)}
    if(a.uv)uv.fromBufferAttribute(a.uv,j);else uv.set(0,0)
    if(m.map)uv.applyMatrix3(m.map.matrix)
    b.uv.push(uv.x,m.map?.flipY===false?uv.y:1-uv.y)
   }
   for(let k=0;k<(g.index?.count??a.position.count);k++)b.idx.push(offset+(g.index?g.index.getX(k):k))
  }
 }
 let triangles=0
 for(const [m,b] of batches){
  if(!b.idx.length)continue
  const color=m.color.toArray().map(x=>Math.min(1,x))
  const material=doc.createMaterial(name+'_M'+mesh.listPrimitives().length)
    .setBaseColorFactor([...color,m.opacity]).setDoubleSided(m.side===T.DoubleSide)
    .setRoughnessFactor(m.roughness??.6).setMetallicFactor(m.metalness??0)
  if(m.alphaTest)material.setAlphaMode('MASK').setAlphaCutoff(m.alphaTest)
  else if(m.transparent)material.setAlphaMode('BLEND')
  if(m.map)material.setBaseColorTexture(await map(m.map))
  if(m.normalMap)material.setNormalTexture(await map(m.normalMap)).setNormalScale(m.normalScale.x)
  if(m.roughnessMap)material.setMetallicRoughnessTexture(await map(m.roughnessMap))
  if(m.aoMap)material.setOcclusionTexture(await map(m.aoMap))
  const p=doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION',attr(new Float32Array(b.p),'VEC3'))
    .setAttribute('NORMAL',attr(new Float32Array(b.n),'VEC3'))
    .setAttribute('TEXCOORD_0',attr(new Float32Array(b.uv),'VEC2'))
    .setIndices(attr(new Uint32Array(b.idx),'SCALAR'))
  if(b.c.length)p.setAttribute('COLOR_0',attr(new Float32Array(b.c),'VEC3'))
  mesh.addPrimitive(p);triangles+=b.idx.length/3
 }
 if(!triangles)return
 const bytes=await io.writeBinary(doc)
 for(let j=0;j<bytes.length;j+=393216){
  let str=''
  for(let k=j;k<Math.min(j+393216,bytes.length);k+=16384)str+=String.fromCharCode(...bytes.subarray(k,k+16384))
  await window.writeBin(name,btoa(str),j===0)
 }
 layers.push({name,triangles,bytes:bytes.length})
}
window.exportScene=async()=>{
 const data=await (await fetch('phase0/core.json')).json()
 const streets=new T.Scene(),corners=new T.Scene(),house=new T.Scene(),architecture=new T.Scene()
 const errors=[]
 T.DefaultLoadingManager.onError=url=>errors.push(url)
 const road=roads(streets,data),update=district(corners,road)
 streetKit(corners);clockHouse(house)
 const special='366983297 665333483 665333484 665333485 663032457 665333486 665333487 665333488 665333489 665333490 665333491 196807035'.split(' ')
 const layer=buildBuildings(architecture,data.buildings.filter(b=>!special.includes(b.id)))
 await corners.userData.models;update()
 for(const root of [streets,corners,house,architecture])root.updateMatrixWorld(true)
 for(const g of corners.children[0].children){
  if(!g.isGroup||!g.visible||g.children.length!==5||!g.children.at(-1).isInstancedMesh)continue
  const v=g.getWorldPosition(new T.Vector3())
  trees.push({name:'Canopy',x:v.x-45,z:v.z+44,scale:g.scale.x,angle:g.rotation.y+.774407})
  g.visible=false
 }
 const segments=[]
 for(const {tags,points} of data.roads){
  if(!/^(secondary|residential|primary|tertiary|unclassified)$/.test(tags.highway))continue
  const radius=/^(Main Street|Queen Street)/.test(tags.name||'')?6.15:3.45
  for(let i=1;i<points.length;i++)segments.push({a:points[i-1],b:points[i],radius})
 }
 for(const {a,b,radius} of segments){
  const len=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
  for(let t=9;t<len-4;t+=18.8)for(const sign of [-1,1]){
   const x=a.x+dx*t-dz*(radius+1.45)*sign,z=a.z+dz*t+dx*(radius+1.45)*sign
   if(Math.max(Math.abs(x-45),Math.abs(z+44))>245||Math.hypot(x-45,z+44)<37||segments.some(s=>nearestOnSegment(x,z,s.a,s.b).distance<s.radius+.5)||data.buildings.some(q=>pointInPolygon(x,z,q.points))||trees.some(p=>Math.hypot(p.x+45-x,p.z-44-z)<10))continue
   trees.push({x:x-45,z:z+44,name:'Sapling',scale:1.18+.7*Math.abs(Math.cos(x)),angle:z%6})
  }
 }
 const fleet=['Coupe','SUV','Sedan']
 const spots=[[-4.92,45.3],[-4.85,52.5],[-4.85,66],[4.89,29],[4.9,37],[-4.92,21],[4.9,55],[-4.8,82],[4.85,-25],[-4.9,-32],[-4.8,-41],[4.8,-50],...[21,30,48,56,77].map(x=>[x,.13*x-4.93])]
 spots.forEach(([u,t],i)=>{
  const {x,z}=street(u,t)
  cars.push({name:fleet[[0,1,2,0,2,2,1,0,1,2,1,0,2,1,0,2,1][i]],x:x-45,z:z+44,scale:1,angle:.774407+(i>=12?Math.PI/2+.129:u<0?0:-Math.PI)})
 })
 const objects=root=>{let list=[];root.traverseVisible(o=>{if(o.isMesh)list.push(o)});return list}
 const all=[streets,house,corners,architecture].flatMap(objects)
 await Promise.all(all.flatMap(o=>[o.material.map,o.material.normalMap,o.material.roughnessMap].filter(Boolean).map(async tex=>{
  for(let i=0;i<300&&!tex.image;i++)await new Promise(r=>setTimeout(r,50))
  if(!tex.image)throw Error('Missing image '+tex.uuid)
 })))
 if(errors.length)throw Error(errors.join())
 await bake('RoadNetwork',objects(streets))
 await bake('Dominion',objects(house))
 await bake('FourCorners',objects(corners))
 const groups=new Map()
 for(const o of layer.children){
  const key=o.name.split('/')[0].replaceAll('-','W').replace(',','_')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(o)
 }
 for(const [id,list] of groups)await bake('Block_'+id,list)
 return {layers,trees,cars,cameras:shots.map(([label,x,z,y,yaw,pitch])=>({label,x:x-45,z:z+44,y,yaw,pitch}))}
}
