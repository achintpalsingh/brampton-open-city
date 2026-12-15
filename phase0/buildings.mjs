import {pbr} from './light.mjs'
import * as T from '../vendor/three.module.js'

// Each wall is measured in metres along a surveyed footprint edge.
// The estimated details are deliberately kept separate from the original polygons.
const brickTints=['#b05b40','#c29f7a','#914831','#b87754','#875548','#dfc9a7','#995b47']
const paint=['#2e383b','#57352f','#405455','#312c31','#182f38']
function materialSet(){
 let seed=123
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function grid(shingle){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  c.fillStyle=shingle?'#535157':'#b9b5a7';c.fillRect(0,0,512,512)
  const w=shingle?64:32,h=shingle?24:12.8
  for(let j=0;j<(shingle?22:40);j++)for(let x=-w*(j%2)/2;x<512;x+=w){
   const b=Math.floor(170+random()*78)
   c.fillStyle='rgb('+b+','+(b-4)+','+(b-8)+')';c.fillRect(x,j*h,w-1,h-1.2)
   c.fillStyle='#140e092a';c.fillRect(x,j*h+h-2,w,1);c.fillStyle='#ffefd330';c.fillRect(x,j*h,w,.7)
  }
  for(let i=0;i<42000;i++){c.fillStyle=i%2?'#392b2320':'#ffeec526';c.fillRect(random()*512,random()*512,random()*3,.8)}
  const tx=new T.CanvasTexture(canvas);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;tx.colorSpace=T.SRGBColorSpace
  return tx
 }
 const slate=grid(true)
 const windowMap=new T.TextureLoader().load('assets/shops.png')
 windowMap.colorSpace=T.SRGBColorSpace;windowMap.anisotropy=8
 const storefront=new T.TextureLoader().load('phase0/fronts.png')
 storefront.colorSpace=T.SRGBColorSpace;storefront.anisotropy=8
 const material=opts=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,...opts})
 const brick=pbr('brick_wall_001','#ffffff');brick.vertexColors=true;brick.color.multiplyScalar(2.75)
 const tower=material({roughness:.13,metalness:.53,envMapIntensity:1.35})
 tower.userData.streetGlass=true
 return {brick,tower, shop:material({map:storefront,roughness:.51}),sash:material({map:windowMap,roughness:.24,metalness:.15}),
  roof:material({map:slate,roughness:.84}),trim:material({roughness:.72}),
  glass:material({roughness:.17,metalness:.54,envMapIntensity:1.2}),metal:material({metalness:.42,roughness:.44})}
}
const distance=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
function roofShape(poly,house){
 let a=poly[0],b=poly[1]
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];if(distance(p,q)>distance(a,b)){a=p;b=q}}
 const ux=(b.x-a.x)/distance(a,b),uz=(b.z-a.z)/distance(a,b)
 const coords=p=>[p.x*ux+p.z*uz,p.z*ux-p.x*uz],local=poly.map(coords)
 const u=local.map(p=>p[0]),v=local.map(p=>p[1])
 const low=Math.min(...u),high=Math.max(...u),left=Math.min(...v),right=Math.max(...v)
 const d=p=>{const [s,t]=coords(p);return [s-low,high-s,t-left,right-t]}
 return {d,height:p=>house?.56*Math.min(...d(p)):0}
}
// Clip triangulated footprints to the four hip planes. Retains irregular walls and setbacks.
function hip(section,plane,dist){
 let polygon=section
 for(let j=0;j<4&&polygon.length;j++){
  if(j===plane)continue
  const cut=[],delta=p=>{const d=dist(p);return d[plane]-d[j]}
  let a=polygon.at(-1),da=delta(a)
  for(const b of polygon){
   const db=delta(b)
   if((da<=0)!==(db<=0)){const t=da/(da-db);cut.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})}
   if(db<=0)cut.push(b)
   a=b;da=db
  }
  polygon=cut
 }
 return polygon
}
export function buildBuildings(root,features){
 const mats=materialSet(),groups=new Map(),colors=new Map(),layer=new T.Group()
 layer.name='Downtown architecture';root.add(layer)
 let tile
 function face(kind,tint,points,uv){
  const key=tile+'/'+kind
  if(!groups.has(key))groups.set(key,{kind,p:[],c:[],uv:[],idx:[]})
  if(!colors.has(tint))colors.set(tint,new T.Color(tint))
  const data=groups.get(key),color=colors.get(tint),base=data.p.length/3
  for(let j=0;j<points.length;j++){
   data.p.push(...points[j]);data.c.push(color.r,color.g,color.b);data.uv.push(...(uv?.[j]||[0,0]))
   if(j>=2)data.idx.push(base,base+j-1,base+j)
  }
 }
 for(const {points,tags={},id} of features){
  const ring=points.filter((p,i)=>!i||distance(p,points[i-1])>.01)
  if(ring.length>2&&distance(ring[0],ring.at(-1))<.01)ring.pop()
  if(ring.length<3)continue
  const polygon=ring.map(p=>new T.Vector2(p.x,p.z)),area=T.ShapeUtils.area(polygon)
  if(Math.abs(area)<2)continue
  if(area<0){ring.reverse();polygon.reverse()}
  const seed=[...String(id)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,1)
  const cx=ring.reduce((s,p)=>s+p.x,0)/ring.length,cz=ring.reduce((s,p)=>s+p.z,0)/ring.length
  tile=Math.floor(cx/145)+','+Math.floor(cz/145)
  const house=/detached|house|terrace|bungalow/.test(tags.building),shed=/garage|shed|hut/.test(tags.building)||Math.abs(area)<36
  const levels=Math.min(32,Math.max(1,parseInt(tags['building:levels'])||(shed?1:house?2:tags.building==='apartments'?7:2+seed%2)))
  const height=Math.min(106,Math.max(2.5,parseFloat(tags.height)||(house?2.98*levels:3.32*levels+.84)))
  const tall=levels>=5,wall=tall?['#cac2ac','#bbc2c2','#c49172'][seed%3]:brickTints[seed%brickTints.length]
  const band=['#d8cfc1','#e3d9c8','#b1a493'][seed%3],frame=house?band:paint[seed%5]
  const roof=roofShape(ring,house),slate=['#454647','#594c46','#545255'][seed%3]
  const triangles=T.ShapeUtils.triangulateShape(polygon,[])
  for(const indices of triangles){
   const tri=indices.map(i=>ring[i])
   for(let j=0;j<(house?4:1);j++){
    const pts=house?hip(tri,j,roof.d):tri
    if(pts.length>=3)face('roof',slate,pts.map(p=>[p.x,height+roof.height(p),p.z]),pts.map(p=>[p.x/4,p.z/4]))
   }
  }
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],len=distance(a,b)
   if(len<.01)continue
   const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
   const p=(s,y,d)=>[a.x+dx*s+dz*d,y,a.z+dz*s-dx*d]
   function panel(kind,col,s,y,w,h,d){
    face(kind,col,[p(s,y,d),p(s,y+h,d),p(s+w,y+h,d),p(s+w,y,d)],[[0,0],[0,h/3.2],[w/3.2,h/3.2],[w/3.2,0]])
   }
   function ledge(col,s,y,w,h,d){
    panel('trim',col,s,y,w,h,d)
    face('trim',col,[p(s,y+h,d),p(s,y+h,0),p(s+w,y+h,0),p(s+w,y+h,d)])
    face('trim',col,[p(s,y,0),p(s,y,d),p(s+w,y,d),p(s+w,y,0)])
    for(const x of [s,s+w])face('trim',col,[p(x,y,0),p(x,y+h,0),p(x,y+h,d),p(x,y,d)])
   }
   panel('brick',wall,0,-.25,len,height+.25,0)
   if(house){
    const ts=[0,1],u=roof.d(a),v=roof.d(b)
    for(let q=0;q<4;q++)for(let r=q+1;r<4;r++){
     const t=(u[q]-u[r])/(u[q]-u[r]-v[q]+v[r]);if(t>0&&t<1)ts.push(t)
    }
    ts.sort((a,b)=>a-b)
    const rise=t=>roof.height({x:a.x+dx*t*len,z:a.z+dz*t*len})
    for(let j=1;j<ts.length;j++){
     const s=ts[j-1],t=ts[j],h=rise(s),k=rise(t)
     if(h+k>.001)face('brick',wall,[p(s*len,height,0),p(s*len,height+h,0),p(t*len,height+k,0),p(t*len,height,0)],[[0,0],[0,h/3.2],[(t-s)*len/3.2,k/3.2],[(t-s)*len/3.2,0]])
    }
   }
   if(len<.45)continue
   ledge(house?band:frame,0,height-.16,len,.18,.21)
   panel('trim','#81776c',0,0,len,.37,.024)
   if(!house){ledge(band,0,height-.45,len,.14,.1);panel('metal',frame,0,height,len,.26,.002)}
   if(shed||len<2.1)continue
   const count=Math.max(1,Math.round(len/(house?2.9:tall?3.5:3.1))),bay=len/count
   const floorHeight=(height-(house?0:.84))/levels
   if(tall){
    // Projected slabs, window-wall panels and alternating runs of balcony guards.
    const panelCount=Math.max(1,Math.round(len/1.52)),step=len/panelCount
    for(let floor=0;floor<levels;floor++){
     const y=floor===0?.04:floor*floorHeight+.84,h=floorHeight+(floor?0:.8)
     ledge(floor%2?band:'#b5b1a9',0,y,len,.195,.26)
     for(let k=0;k<panelCount;k++){
      const sx=k*step,spandrel=(k+seed)%7===3
      if(!spandrel){
       const shade=['#344959','#5b6e76','#283d4c','#6c7b80','#435963','#385262'][(seed+floor*3+k*17+(i%3))%6]
       panel('tower',shade,sx+.03,y+.22,step-.06,h-.29,.102)
       panel('metal','#282e30',sx,y+.15,.052,h-.11,.135)
       panel('metal','#484442',sx,y+h*.72,step,.043,.138)
       if((k+floor+seed)%5===0)panel('metal','#94887c',sx+.05,y+.27,step*.27,h-.42,.112)
      }
     }
     if(floor>0&&len>5){
      for(let k=0;k<panelCount-2;k+=5){
       const x=.1+k*step,w=step*2.93
       ledge('#c3c0b9',x,y,w,.175,1.38)
       panel('tower','#657881',x,y+.18,w,.89,1.34)
       panel('metal','#353533',x,y+1.07,w,.054,1.36)
       for(let j=0;j<=3;j++)panel('metal','#495152',x+j*w/3,y+.13,.045,.95,1.365)
       for(const u of [x,x+w])face('tower','#536872',[p(u,y+.17,.2),p(u,y+1.08,.2),p(u,y+1.08,1.35),p(u,y+.17,1.35)])
      }
     }
    }
    ledge('#d0ccc6',0,height-.17,len,.36,.45)
    continue
   }
   const shop=!house&&!tall&&len>4&&len<29
   const doorIndex=len>4?Math.floor(count/2):-1
   for(let level=0;level<levels;level++){
    const bottom=level*floorHeight+(!house&&level?.84:0)
    const store=level===0&&shop
    if(store){
     ledge(frame,0,3.04,len,.67,.15)
     ledge(band,0,3.72,len,.13,.22)
     if((seed+i)%3===1){
      const color=['#612a29','#334836','#253845'][seed%3]
      face('trim',color,[p(.16,3.09,.1),p(len-.16,3.09,.1),p(len-.16,2.68,1.04),p(.16,2.68,1.04)])
      panel('trim',color,.16,2.5,len-.32,.18,1.04)
     }
    }
    if(store){
     const bays=Math.max(1,Math.round(len/6.3))
     for(let j=0;j<bays;j++){
      const tile=(seed+i+j)%6,x0=j*len/bays+.042,x1=(j+1)*len/bays-.042,u=tile%3/3+.005,v=(tile<3?.5:0)+.005
      face('shop','#ffffff',[p(x0,.03,.178),p(x0,3.7,.178),p(x1,3.7,.178),p(x1,.03,.178)],[[u+.322,.01+v],[u+.322,v+.484],[u,v+.484],[u,v+.01]])
     }
     continue
    }
    for(let j=0;j<count;j++){
     const door=level===0&&j===doorIndex
     const w=door?1.12:bay*(store?.87:tall?.81:.52)
     const h=door?2.49:store?2.42:floorHeight*(tall?.69:.53)
     const x=bay*(j+.5)-w/2,y=bottom+(door?.1:store?.48:floorHeight*.27)
     panel('metal',frame,x-.068,y-.06,w+.136,h+.12,.038)
     panel('glass',['#33414a','#435461','#23313b','#35454b','#52595b'][(j+level*3+i+seed)%5],x,y,w,h,.05)
     if(!door){
      const u=[.066,.221,.37,.554,.698,.857][(j+level+i+seed)%6]
      face('sash','#eee9e4',[p(x,y,.054),p(x,y+h,.054),p(x+w,y+h,.054),p(x+w,y,.054)],[[u,.617],[u,.81],[u+.069,.81],[u+.069,.617]])
     }
     if(!tall||level<3){
      panel('metal',frame,x,y+h*.66,w,.052,.07)
      if(!door)panel('metal',frame,x+w*.49,y,.043,h,.069)
      if(door){
       panel('trim',house?paint[seed%5]:frame,x,y,w,house?1.2:.22,.075)
       ledge('#9a8564',x+.13,y+.92,.036,.35,.15)
       if(house){
        ledge(band,x-.88,0,w+1.76,.145,2.02);ledge("#b7ad9d",x-.15,-.022,w+.3,.026,6.75)
        ledge(frame,x-.66,2.72,w+1.32,.19,1.7)
        for(const u of [x-.52,x+w+.38])panel('trim',band,u,.09,.135,2.66,1.55)
        ledge(band,x-.25,.005,w+.5,.13,.65);ledge(frame,x-.29,2.78,w+.58,.17,.87)}
      }else if(!store){ledge(band,x-.12,y-.15,w+.24,.105,.135);panel('trim',band,x-.11,y+h+.07,w+.22,.19,.055)}
     }
     if(tall&&level&&j%3===1&&bay>2.5){
      ledge(band,x-.18,bottom,w+.36,.16,1.03)
      panel('glass','#6a7b80',x-.18,bottom+.16,w+.36,.89,1.015)
      panel('metal',frame,x-.18,bottom+1.05,w+.36,.055,1.02)
     }
    }
   }
  }
  if(!house&&!shed&&Math.abs(area)>220){
   const centre=new T.Vector2(cx,cz)
   if(!triangles.some(([a,b,c])=>new T.Triangle(...[a,b,c].map(i=>new T.Vector3(ring[i].x,0,ring[i].z))).containsPoint(new T.Vector3(centre.x,0,centre.y))))continue
   const corners=[[-1.5,-1],[-1.5,1],[1.5,1],[1.5,-1]]
   const at=(i,h)=>[cx+corners[i%4][0],height+h,cz+corners[i%4][1]]
   face('metal','#acaea9',corners.map((_,i)=>at(i,1.1)))
   for(let i=0;i<4;i++)face('metal',i%2?'#50595a':'#8e918c',[at(i,0),at(i,1.1),at(i+1,1.1),at(i+1,0)])
  }
 }
 for(const [key,batch] of groups){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(batch.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(batch.c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
  g.setIndex(batch.idx);g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,mats[batch.kind]);m.name=key
  m.castShadow=batch.kind!=='glass';m.receiveShadow=true;layer.add(m)
 }
 return layer
}
