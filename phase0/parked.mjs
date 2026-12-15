import * as T from '../vendor/three.module.js'
import {GLTFLoader} from './cars/loader.mjs'

// Static curbside fleet. The detailed meshes are used near the viewer only.
const detailed=['muscle-coupe','luxury-suv','sport-sedan']
export async function parked(scene,spots){
 const loader=new GLTFLoader(),fleet=new T.Group()
 fleet.name='Curbside vehicles';scene.add(fleet)
 const reflective=new Set()
 async function model(slug,near){
  const m=(await loader.loadAsync('phase0/cars/'+slug+(near?'-near.glb':'-far.glb'))).scene
  const box=new T.Box3().setFromObject(m),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
  if(!size.length()||!Number.isFinite(size.length()))throw Error('Invalid vehicle '+slug)
  const wrap=new T.Group();m.position.sub(new T.Vector3(c.x,box.min.y,c.z));wrap.add(m)
  wrap.name=slug+(near?":near":":far")
  wrap.traverse(o=>{
   if(!o.isMesh)return
   let mat=o.material;const n=mat.name
   o.castShadow=!mat.transparent;o.receiveShadow=true

   if(n==='Paint'){
    mat=o.material=new T.MeshPhysicalMaterial({name:'Paint',vertexColors:true})
    const color=slug==='muscle-coupe'?'#111316':slug==='luxury-suv'?'#f1efe8':'#565e67'
    mat.color.set(color);mat.metalness=.64;mat.roughness=.185
    mat.clearcoat=1;mat.clearcoatRoughness=.064;mat.envMapIntensity=1.35
    reflective.add(mat)
   }
   if(n.startsWith('Glass')){
    mat.color.set('#16202b');mat.roughness=.045;mat.metalness=.28;mat.opacity=.72;mat.depthWrite=false
    mat.envMapIntensity=2.55;reflective.add(mat)
   }
   if(n==='LED'||n==='Projector'){
    mat.emissive.set('#ffebc5');mat.emissiveIntensity=n==='LED'?3.5:1.5
   }
   if(n==='Lens'){mat.depthWrite=false;mat.envMapIntensity=1.5;reflective.add(mat)}
   if(n==='Red'){mat.emissive.set('#720f06');mat.emissiveIntensity=.45}
   if(n==='Chrome'||n==='Mirror')reflective.add(mat)
  })
  return wrap
 }
 const [high,low]=await Promise.all([Promise.all(detailed.map(s=>model(s,true))),Promise.all(detailed.map(s=>model(s,false)))])
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#090807fd');grad.addColorStop(.58,'#0e0a08dd');grad.addColorStop(1,'#09060600')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const mat=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false})
 const shared=new T.PlaneGeometry(1,1)
 function patch(parent,x,z,w,l,h){
  const p=new T.Mesh(shared,mat);p.rotation.x=-Math.PI/2;p.scale.set(w,l,1);p.position.set(x,h,z);parent.add(p)
 }
 spots.forEach(({x,z,heading},i)=>{
  const g=new T.Group(),y=i>=8?.036:i===7?.036:.060
  g.position.set(x,y,z);g.rotation.y=-heading
  const k=[0,1,2,0,2,2,1,0,1,2,1,0,2,1,0,2,1][i]
  const lod=new T.LOD()
  lod.addLevel(high[k].clone(),0)
  lod.addLevel(low[k].clone(),i===0?24:14,.11)
  patch(g,0,0,3.45,6.45,.005)
  for(const side of [-1,1])for(const axle of [-1,1])patch(g,side*.81,axle*1.41,.57,1.02,.009)
  g.add(lod);fleet.add(g)
 })
 return {fleet,reflective}
}

// Bake one street probe per load. The camera still changes the reflected direction every frame.
export function streetProbe(renderer,scene,parking,spot){
 const rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.16,145,rt)
 probe.position.set(spot.x,1.45,spot.z)
 parking.fleet.visible=false
 const shadows=renderer.shadowMap.autoUpdate
 try{
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  probe.update(renderer,scene)
  const filter=new T.PMREMGenerator(renderer)
  const env=filter.fromCubemap(rt.texture)
  filter.dispose()
  scene.traverse(o=>{if(o.isMesh&&o.material?.userData?.streetGlass)parking.reflective.add(o.material)})
  for(const m of parking.reflective){m.envMap=env.texture;m.needsUpdate=true}
  return env
 }finally{
  renderer.shadowMap.autoUpdate=shadows;parking.fleet.visible=true;rt.dispose()
 }
}
