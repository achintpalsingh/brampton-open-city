import fs from 'node:fs'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
await opt.ready
for(const id of ['tree_small_02','street_lamp_01']){
 const path='assets/'+id+'/'+id,doc=JSON.parse(fs.readFileSync(path+'.gltf')),file=fs.readFileSync(path+'.bin')
 function get(i){
  const a=doc.accessors[i],b=doc.bufferViews[a.bufferView],C={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new C(file.buffer,file.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),a.count*({VEC3:3,VEC2:2,SCALAR:1}[a.type]))
 }
 const chunks=[]
 for(const [i,p] of doc.meshes[0].primitives.entries()){
  const pos=get(p.attributes.POSITION),normal=get(p.attributes.NORMAL),uv=get(p.attributes.TEXCOORD_0)
  if(i===1&&id==='tree_small_02'){
   const pts=new Float32Array(3800*3)
   for(let j=0;j<3800;j++){const offset=Math.floor(j*pos.length/11400)*3;pts.set(pos.subarray(offset,offset+3),3*j)}
   chunks.push(Buffer.from(pts.buffer));continue
  }
  const target=id==='tree_small_02'?[14500,0,6000][i]:[4500,336,224][i]
  const [idx]=opt.simplify(Uint32Array.from(get(p.indices)),pos,3,target*3,.025,['Prune'])
  const [remap,n]=opt.compactMesh(idx),v=new Float32Array(n*8)
  for(let j=0;j<remap.length;j++)if(remap[j]<n){
   const k=remap[j]*8;v.set(pos.subarray(j*3,j*3+3),k);v.set(normal.subarray(j*3,j*3+3),k+3);v.set(uv.subarray(j*2,j*2+2),k+6)
  }
  console.log(id,i,n,idx.length/3)
  chunks.push(Buffer.from(new Uint32Array([n,idx.length]).buffer),Buffer.from(v.buffer),Buffer.from(idx.buffer,idx.byteOffset,idx.byteLength))
 }
 fs.writeFileSync(path+'.mesh',Buffer.concat(chunks))
}
