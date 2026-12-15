import * as T from '../vendor/three.module.js'
import {street} from './corners.mjs'
import {nearestOnSegment} from '../driving.mjs'
export function landscaping(scene,renderer,data,blocked){
 const trees=scene.children.flatMap(o=>o.children).filter(g=>g.isGroup&&g.children.length===5&&g.children.at(-1).isInstancedMesh)
 if(!trees.length)return
 const studio=new T.Scene(),lens=new T.OrthographicCamera(-3.6,3.6,5.05,-.03,.1,40)
 const key=new T.DirectionalLight('#ffe3ae',2.3);key.position.set(6,9,1)
 studio.add(new T.HemisphereLight('#ffffff','#baa987',1.7),key)
 const specimen=trees[0].clone();specimen.scale.setScalar(1);specimen.position.set(0,0,0);specimen.rotation.y=1.42;studio.add(specimen)
 lens.position.set(.55,0,10)
 const target=new T.WebGLRenderTarget(768,544,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.render(studio,lens);renderer.setRenderTarget(null);renderer.setClearColor(0,1)
 const sites=[{x:217,z:-6.2,scale:1.6},{x:225,z:6.2,scale:1.9}],segments=[]
 for(const {tags,points} of data.roads){
  if(!/^(secondary|residential|primary|tertiary|unclassified)$/.test(tags.highway))continue
  const width=/^(Main Street|Queen Street)/.test(tags.name||'')?6.15:3.45
  for(let i=1;i<points.length;i++)segments.push({a:points[i-1],b:points[i],width})
 }
 for(const {a,b,width} of segments){
  const len=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
  for(let t=7;t<len-3;t+=15.8)for(const sign of [-1,1]){
   const x=a.x+dx*t-dz*(width+1.3)*sign,z=a.z+dz*t+dx*(width+1.3)*sign
   if(Math.hypot(x-45,z+44)<40||blocked(x,z)||segments.some(s=>nearestOnSegment(x,z,s.a,s.b).distance<s.width+.5)||sites.some(p=>Math.hypot(p.x-x,p.z-z)<8))continue
   sites.push({x,z,scale:1.16+Math.abs(Math.sin(x))*1.06})
  }
 }
 const mat=new T.MeshBasicMaterial({map:target.texture,alphaTest:.39,side:T.DoubleSide})
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(7.2,5.08),mat,sites.length*2)
 const o=new T.Object3D()
 sites.forEach(({x,z,scale},i)=>{
  o.position.set(x,2.51*scale,z);o.scale.setScalar(scale)
  for(let j=0;j<2;j++){
   o.rotation.y=i*.63+j*Math.PI/2;o.updateMatrix();mesh.setMatrixAt(2*i+j,o.matrix)
   mesh.setColorAt(2*i+j,new T.Color(['#fff0c4','#d8e49b','#f3b655','#fbefbd'][i%4]))
  }
 })
 mesh.castShadow=true;scene.add(mesh)
 const pool=trees.slice(0,3).map(tree=>{const g=tree.clone();scene.add(g);return g})
 let old=null
 return camera=>{
  if(old&&old.distanceTo(camera.position)<3)return
  old=camera.position.clone()
  const ranked=sites.map((p,i)=>({p,i,d:Math.hypot(old.x-p.x,old.z-p.z,old.y)})).sort((a,b)=>a.d-b.d)
  ranked.forEach(({p,i,d},n)=>{
   const near=n<pool.length&&d<24
   o.position.set(p.x,p.scale*2.51,p.z);o.scale.setScalar(near?0:p.scale)
   for(let j=0;j<2;j++){o.rotation.y=i*.63+j*Math.PI/2;o.updateMatrix();mesh.setMatrixAt(2*i+j,o.matrix)}
   if(n<pool.length){const g=pool[n];g.visible=near;g.position.set(p.x,.03,p.z);g.scale.setScalar(p.scale)}
  });mesh.instanceMatrix.needsUpdate=true
 }
}
export function streetKit(scene){
 const group=new T.Group(),origin=street(0,0);group.rotation.y=.774407;group.position.set(origin.x,0,origin.z);scene.add(group)
 const steel=new T.MeshStandardMaterial({color:'#323634',metalness:.68,roughness:.33}),wood=new T.MeshStandardMaterial({color:'#9b6548'}),glass=new T.MeshStandardMaterial({transparent:true,opacity:.36,color:'#75acb8',roughness:.1,metalness:.75})
 const box=(x,y,t,w,h,l,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,l),m);o.position.set(x,y,-t);o.castShadow=o.receiveShadow=true;group.add(o)}
 for(const t of [18,22,26])box(8.74,1.33,t,.084,2.62,.08,steel)
 box(8.73,1.39,22,.032,2.34,7.96,glass)
 box(7.72,2.68,22,2.25,.14,8.2,steel)
 for(const t of [18,26])box(7.76,1.38,t,1.94,2.44,.05,glass)
 for(let i=0;i<5;i++)box(7.97+.11*i,.56,22,.096,.08,4.8,wood)
 for(const t of [20,22,24])box(8.18,.3,t,.43,.52,.089,steel)
 const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d')
 g.fillStyle='#922127';g.fillRect(0,0,1024,128);g.fillStyle='white';g.font='bold 65px Arial';g.fillText('BRAMPTON    /    MAIN  +  QUEEN',17,89,990)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 box(6.57,2.56,22,.04,.46,3.7,new T.MeshStandardMaterial({map}))
}
