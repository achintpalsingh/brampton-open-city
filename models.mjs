import * as T from './vendor/three.module.js'
export async function installModels(root,sites,leafMaterials,put){
 const loader=new T.TextureLoader()
 async function load(id){
  const path='assets/'+id+'/'
  const response=await fetch(path+id+'.mesh')
  if(!response.ok)throw Error(id)
  const data=await response.arrayBuffer()
  let offset=0
  function mesh(){
   const [n,l]=new Uint32Array(data,offset,2);offset+=8
   const b=new T.InterleavedBuffer(new Float32Array(data,offset,n*8),8);offset+=n*32
   const g=new T.BufferGeometry()
   for(const [name,size,start] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(name,new T.InterleavedBufferAttribute(b,size,start))
   g.setIndex(new T.BufferAttribute(new Uint32Array(data,offset,l),1));offset+=l*4
   return g
  }
  function surface(part=''){
   function tex(channel){
    const map=loader.load(path+'textures/'+id+part+'_'+channel+'_1k.jpg')
    map.flipY=false;map.wrapS=map.wrapT=T.RepeatWrapping
    return map
   }
   const map=tex('diff');map.colorSpace=T.SRGBColorSpace
   return new T.MeshStandardMaterial({map,normalMap:tex('nor_gl'),roughness:.82,side:T.DoubleSide})
  }
  const parts=[[mesh(),surface(id==='tree_small_02'?'_branch':'')]]
  if(id==='tree_small_02'){
   const pts=new Float32Array(data,offset,11400);offset+=pts.byteLength
   parts.push([mesh(),surface()])
   for(let j=0;j<3;j++){
    const leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),leafMaterials[j],1267)
    const obj=new T.Object3D()
    let count=0
    for(let k=j;k<3800;k+=3){
     obj.position.fromArray(pts,k*3);obj.rotation.set(k*1.3,k*2.4,k*.47)
     obj.scale.setScalar(.125+.048*Math.cos(k));obj.updateMatrix()
     leaves.setMatrixAt(count++,obj.matrix)
    }
    leaves.count=count;leaves.castShadow=leaves.receiveShadow=true;parts.push(leaves)
   }
  }else parts.push([mesh(),new T.MeshStandardMaterial({color:0xeedfc8,transparent:true,opacity:.55})],[mesh(),new T.MeshBasicMaterial({color:0xfff0c8})])
  return parts
 }
 const [trees,lamps]=await Promise.all([load('tree_small_02'),load('street_lamp_01')])
 for(const [i,{x,t}] of sites.entries()){
  for(const parts of [trees,lamps]){
   const tree=parts===trees,group=new T.Group()
   for(const p of parts){
    const m=p.isInstancedMesh?p.clone():new T.Mesh(...p)
    m.castShadow=m.receiveShadow=true;group.add(m)
   }
   group.position.set(x,.082,-t-(tree?0:5))
   group.rotation.y=tree?(x<0?1:-1)*1.54+Math.sin(i*7)*.82:0
   group.scale.setScalar(tree?1.38+.28*Math.cos(i*3.5):1.37)
   root.add(group)
  }
 }
 put()
}
