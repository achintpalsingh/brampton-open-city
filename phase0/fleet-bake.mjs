import {NodeIO,Document} from '@gltf-transform/core'
import {KHRMaterialsClearcoat} from '@gltf-transform/extensions'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import {Matrix4,Vector3} from '../vendor/three.module.js'

await opt.ready
const io=new NodeIO().registerExtensions([KHRMaterialsClearcoat])
const names=['muscle-coupe','luxury-suv','sport-sedan']
for(const name of names){
 const path='phase0/cars/'+name,source=await io.read(path+'.glb')
 for(const low of [true,false]){
  const doc=new Document(),buf=doc.createBuffer(),mesh=doc.createMesh(name)
  doc.getRoot().getAsset().copyright=source.getRoot().getAsset().copyright
  doc.createScene().addChild(doc.createNode().setMesh(mesh))
  const batches=new Map()
  for(const node of source.getRoot().listNodes()){
   const matrix=new Matrix4().fromArray(node.getWorldMatrix())
   for(const prim of node.getMesh().listPrimitives()){
    const mat=prim.getMaterial(),n=mat.getName(),paint=/^Paint/.test(n)
    if(low&&/Interior|Seat|Steer|Carpet|Screen|Speaker|Pedal|Belt|Headliner|Skin|Spring|Damper|Lamp_Wall|Chassis|Mirror_Case|Tread|Wiper/.test(n))continue
    const metal=mat.getMetallicFactor(),smooth=mat.getRoughnessFactor()<.34
    const textured=!!mat.getBaseColorTexture() && !!prim.getAttribute('TEXCOORD_0')
    const key=textured?'Tex_'+n:paint?'Paint':/^Glass/.test(n)?'Glass':/^Lens/.test(n)?'Lens':/LED_Red|Lamp_Red/.test(n)?'Red':/LED$|Projector/.test(n)?'LED':metal>.55?'Chrome':smooth&&!low?'Satin':'Trim'
    if(!batches.has(key))batches.set(key,{idx:[],positions:[],normals:[],colors:[],uv:[],src:mat})
    const b=batches.get(key),v=prim.getAttribute('POSITION').getArray(),norm=prim.getAttribute('NORMAL').getArray()
    const src=Uint32Array.from(prim.getIndices().getArray())
    const ratio=low?(paint?.19:.095):(paint||key==='Lens'||key==='Glass'||key==='LED'?1:.64)
    const idx=ratio===1?src:opt.simplify(src,v,3,Math.min(src.length,Math.max(18,3*Math.floor(src.length*ratio/3))),low?.014:.0018,low?['Prune']:[])[0]
    const color=paint||key==='Glass'?[1,1,1]:mat.getBaseColorFactor()
    const coords=textured?prim.getAttribute('TEXCOORD_0').getArray():null
    const remap=new Map(),pt=new Vector3()
    for(const i of idx){
     if(!remap.has(i)){
      remap.set(i,b.positions.length/3)
      pt.fromArray(v,3*i).applyMatrix4(matrix);b.positions.push(pt.x,pt.y,pt.z)
      pt.fromArray(norm,3*i).transformDirection(matrix);b.normals.push(pt.x,pt.y,pt.z)
      if(coords)b.uv.push(coords[2*i],coords[2*i+1])
      b.colors.push(color[0],color[1],color[2])
     }
     b.idx.push(remap.get(i))
    }
   }
  }
  const attr=(ar,type)=>doc.createAccessor().setBuffer(buf).setArray(ar).setType(type)
  let tri=0
  const textures=new Map()
  function transfer(t){
   if(!textures.has(t))textures.set(t,doc.createTexture().setImage(t.getImage()).setMimeType(t.getMimeType()))
   return textures.get(t)
  }
  for(const [key,b] of batches){
   if(!b.idx.length)continue
   tri+=b.idx.length/3
   const m=doc.createMaterial(key).setMetallicFactor(key==='Chrome'?.75:.12).setRoughnessFactor(({Chrome:.23,Trim:.51,Satin:.26,Lens:.05})[key]??.22)
   if(key==='Lens'||key==='Glass')m.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,key==='Glass'?.65:.18]).setDoubleSided(true)
   const primitive=doc.createPrimitive().setMaterial(m)
   if(b.uv.length){
    m.setBaseColorTexture(transfer(b.src.getBaseColorTexture())).setRoughnessFactor(b.src.getRoughnessFactor()).setMetallicFactor(b.src.getMetallicFactor())
    if(!low&&b.src.getNormalTexture())m.setNormalTexture(transfer(b.src.getNormalTexture()))
    primitive.setAttribute('TEXCOORD_0',attr(new Float32Array(b.uv),'VEC2'))
   }
   mesh.addPrimitive(primitive
     .setAttribute('POSITION',attr(new Float32Array(b.positions),'VEC3'))
     .setAttribute('NORMAL',attr(new Float32Array(b.normals),'VEC3'))
     .setAttribute('COLOR_0',attr(new Float32Array(b.colors),'VEC3'))
     .setIndices(attr(new Uint32Array(b.idx),'SCALAR')))
  }
  await io.write(path+(low?'-far':'-near')+'.glb',doc)
  console.log(name,low,tri)
 }
}
