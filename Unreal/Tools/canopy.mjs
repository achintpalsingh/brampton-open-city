import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
await opt.ready
const output='Unreal/Brampton/SourceArt/'
const file='assets/tree_small_02/tree_small_02.gltf'
for(const [name,counts] of [['Canopy',[27000,215000,14500]],['Sapling',[8800,44000,4700]]]){
 const doc=await io.read(file),mesh=doc.getRoot().listMeshes()[0]
 mesh.setName(name)
 doc.getRoot().listNodes()[0].setName(name)
 for(const [i,p] of mesh.listPrimitives().entries()){
  const pos=p.getAttribute('POSITION').getArray(),idx=Uint32Array.from(p.getIndices().getArray())
  const [indices]=opt.simplify(idx,pos,3,counts[i]*3,.035,['Prune'])
  const [remap,n]=opt.compactMesh(indices)
  p.getIndices().setArray(n<65535?Uint16Array.from(indices):indices)
  for(const accessor of p.listAttributes()){
   const src=accessor.getArray(),width=accessor.getElementSize(),dst=new src.constructor(n*width)
   for(let j=0;j<remap.length;j++)if(remap[j]<n)for(let k=0;k<width;k++)dst[remap[j]*width+k]=src[j*width+k]
   accessor.setArray(dst)
  }
  p.getMaterial().setDoubleSided(true)
  console.log(name,i,n,indices.length/3)
 }
 await io.write(output+name+'.glb',doc)
}

