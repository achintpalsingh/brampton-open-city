import {pbr} from './light.mjs'
import {installModels} from '../models.mjs'
import * as T from '../vendor/three.module.js'
const yaw=.774407
export function street(x,t){return {x:45+Math.cos(yaw)*x-Math.sin(yaw)*t,z:-44-Math.sin(yaw)*x-Math.cos(yaw)*t}}
export function district(scene,road){
 const root=new T.Group();root.position.set(45,0,-44);root.rotation.y=yaw;scene.add(root)
 let seed=300
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const mat=(color,extra)=>new T.MeshStandardMaterial({color,...extra})
 const metal=mat(0x232126,{metalness:.55}),stone=mat(0x958776),red=mat(0x932c24)
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),stick=new T.CylinderGeometry(.75,1,1,9)
 const sites=[],temporary=[],fallback=new T.Group();root.add(fallback)
 const batches=new Map()
 function put(geo,m,x,y,t,w,h,d,rx=0,ry=0,rz=0){
  const o=new T.Object3D();o.position.set(x,y,-t);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix()
  if(!batches.has(m))batches.set(m,new Map())
  const batch=batches.get(m);if(!batch.has(geo))batch.set(geo,[])
  batch.get(geo).push(o.matrix)
 }
 function texture(draw){
  const c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map
 }
 let pavement=mat('white',{map:texture(c=>{
  c.fillStyle='#b5a693';c.fillRect(0,0,512,512)
  for(let j=0;j<60000;j++){c.fillStyle=j%2?'#35261b27':'#fffde438';c.fillRect(rand()*512,rand()*512,rand()*4,2)}
  c.strokeStyle='#706658';c.lineWidth=4;c.strokeRect(0,0,512,512)
 })})
 pavement=pbr('concrete_pavement_02','#d7cfc1')
 const banner=mat('white',{map:texture(c=>{
  c.fillStyle='#a91c20';c.fillRect(0,0,512,512)
  c.fillStyle='#fff6e9';c.fillRect(0,132,512,248);c.fillStyle='#c01c21';c.font='200px Segoe UI Symbol';c.textAlign='center';c.fillText('🍁',256,324)
  c.fillStyle='white';c.font='bold 56px Arial';c.fillText('BRAMPTON',256,86)
 }),side:T.DoubleSide})
 const shop=mat('white')
 if(typeof Image!=='undefined'){shop.map=new T.TextureLoader().load('assets/shops.png');shop.map.colorSpace=T.SRGBColorSpace;shop.map.anisotropy=16}
 const shadow=new T.MeshBasicMaterial({map:texture(c=>{
   if(!c.createRadialGradient)return
   const g=c.createRadialGradient(256,256,0,256,256,255)
   if(!g)return
   g.addColorStop(0,'#160f0ac0');g.addColorStop(.54,'#1a151050');g.addColorStop(1,'#18130900')
   c.fillStyle=g;c.fillRect(0,0,512,512)
 }),transparent:true,depthWrite:false})
 const contact=(x,t,w,d,y=.087)=>put(leafPlane,shadow,x,y,t,w,d,1,-Math.PI/2)
 const leafPlane=new T.PlaneGeometry(1,1)
 const bark=mat('white',{map:texture(c=>{
  c.fillStyle='#594238';c.fillRect(0,0,512,512)
  for(let i=0;i<4500;i++){c.fillStyle=i%2?'#30211965':'#967b5540';c.fillRect(rand()*512,rand()*512,rand()*6,rand()*80)}
 })}),greens=['#75812a','#a39d31','#536a27','#bb661d'].map(c=>mat(c,{side:T.DoubleSide}))
 const leaf=new T.PlaneGeometry(1,1)
 const sprig=texture(c=>{
  for(let j=0;j<27;j++){
   c.fillStyle=['#fff9cf','#c9be80','#a09556'][j%3]
   c.beginPath();c.ellipse(54+rand()*404,54+rand()*404,54,23,j,0,7);c.fill()
  }
 })
 greens.forEach(m=>{m.map=sprig;m.alphaTest=.38})
 const foliageCard=mat('white',{map:sprig,transparent:false,alphaTest:.4,side:T.DoubleSide});foliageCard.color.set('#416223')
 const granite=mat('#635c57',{roughness:.92})
 const grate=mat('#37383a',{metalness:.62,roughness:.43})
 const ironRing=new T.TorusGeometry(1,.024,5,36)
 const petals=['#ae1337','#ff5872','#efaa22','#425022'].map(c=>mat(c))
 function planter(x,t){
  contact(x,t,1.55,1.55);put(stick,metal,x,.31,t,.46,.6,.46)
  for(let i=0;i<170;i++){
   const a=i*2.4,r=.42*Math.sqrt(rand())
   put(leaf,foliageCard,x+r*Math.sin(a),.95-r*.72+rand()*.15,t+r*Math.cos(a),.24,.22,1,a,a*3,a*5)
   if(i%3===0)put(ball,petals[i%4],x+r*Math.sin(a),1.04-r*.72+rand()*.17,t+r*Math.cos(a),.032,.035,.029)
  }
 }
 const shade=texture(c=>{
  for(let j=0;j<4500;j++){
   const a=rand()*6.28,r=rand()**.6*238
   c.fillStyle='#1b17226a';c.beginPath();c.ellipse(256+r*Math.sin(a),256+r*Math.cos(a),rand()*11,rand()*5,a,0,7);c.fill()
  }
 })
 const dapples=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.54,depthWrite:false})
 for(const side of [-1,1]){
  for(let k=-2;k<42;k++){
   const t=11+k*1.41
   for(let j=0;j<3;j++)put(cube,pavement,side*(7.02+j*1.41),.034,t,1.407,.093,1.407)
   put(cube,stone,side*6.23,.03,t,.17,.13,1.405)
  }
  for(let j=0;j<5;j++){
   const t=(side>0?[15,26,39,49,63]:[20,34,46,60,71])[j],x=side*6.93
   sites.push({x,t});put(leafPlane,dapples,x-4,.091,t-1,6,5,1,-Math.PI/2,0,j);contact(x,t,1.7,1.9);const radius=.09+rand()*.065;put(stick,bark,x,1.96,t,radius,3.94,radius,rand()*.035-.017)
   for(let i=0;i<7;i++){
    const a=i*2.4+j
    put(stick,bark,x+Math.sin(a)*.54,4.06,t+Math.cos(a)*.54,.059,2.84,.059,0,Math.PI/2-a,-.41)
   }
   put(cube,grate,x,.091,t,1.12,.012,1.12)
   for(let k=0;k<16;k++){
    const a=k*Math.PI/8
    put(cube,granite,x+.316*Math.sin(a),.104,t+.316*Math.cos(a),.019,.012,.45,0,-a)
   }
   for(const r of [.17,.23,.29,.35,.41,.47,.53])put(ironRing,grate,x,.113,t,r,r,.35,Math.PI/2)
   const span=1.9+rand()*1.58,height=4.79+rand()*.96;for(let i=0;i<2400;i++){
    const a=i*2.4,r=span*Math.sqrt(rand())*(.92+.08*Math.sin(5*a+j)),v=(rand()-.5)*Math.sqrt(1.3*span*span-r*r)
    put(leaf,greens[Math.floor(rand()*2.15+(j%3)*.35)],x+r*Math.cos(a),height+v+.39*Math.cos(a*3+j)+.32*Math.sin(5*a+j),t+r*Math.sin(a),.34+rand()*.26,.32+rand()*.25,1,rand()*3,rand()*3,a)
   }
   const pole=metal.clone();temporary.push(pole);put(stick,pole,x,2.8,t+5,.082,5.6,.082)
   put(stick,pole,x,.38,t+5,.178,.76,.178)
   if(j%2===0)put(cube,banner,x-side*.46,3.75,t+5,.82,1.68,.032)
   if(j%2===0)put(cube,metal,x-side*.46,4.62,t+5,1.06,.055,.06)
   put(ball,pole,x,5.54,t+5,.23,.32,.23)
   put(stick,pole,x,5.88,t+5,.32,.19,.32)
   if(j%2===0&&!(j===0&&side>0))planter(x,t+4)
   if(j%2===0){
    put(stick,metal,x-side*.33,2.59,t+5,.23,.18,.23)
    for(let k=0;k<56;k++){
     const a=k*2.4,r=.31*Math.sqrt(rand())
     const y=2.84-r*.79+.095*Math.sin(a)
     put(leaf,foliageCard,x-side*.33+r*Math.sin(a),y,t+5+r*Math.cos(a),.26,.39,1,a,4*a,3*a)
     if(k%2===0)put(ball,petals[k%3],x-side*.33+r*1.06*Math.sin(a),y+.02,t+5+r*1.06*Math.cos(a),.048,.046,.048)
    }
   }
  }
 }

 // Four Corners. Local t follows Main north from the Queen centreline.
 const cream=mat('#cfc3ab'),dark=mat('#1a2022'),gold=mat('#c89234'),glass=mat('#35404a',{metalness:.68,roughness:.16})
 const white=mat('#ddd9c9'),yellow=mat('#cf9c44'),blue=mat('#133979')
 function label(text,bg,fg='white'){
  return mat('white',{map:texture(c=>{
   c.fillStyle=bg;c.fillRect(0,0,512,512);c.fillStyle=fg;c.textAlign='center'
   c.save();c.scale(1,4.8);c.font='bold 55px Georgia';c.fillText(text,256,73,455);c.restore()
  })})
 }
 contact(-5.07,20.9,3.4,7.6,.066)
 put(cube,stone,-10.05,.21,21.35,.58,.41,29.57)
 for(const side of [-1,1]){
  put(cube,stone,side*6.14,.068,38,.16,.075,60)
  for(let i=0;i<9;i++){
   const t=12.2+i*6.35
   put(cube,metal,side*5.96,.065,t,.29,.012,.61)
   for(let n=0;n<7;n++)put(cube,stone,side*5.96,.075,t-.24+.08*n,.26,.01,.024)
  }
 }
 glass.userData.streetGlass=true;glass.roughness=.12;glass.envMapIntensity=1.24
 const bank=label('RBC   Royal Bank','#123a78','#fff1bb')
 const fins=mat('white',{map:texture(c=>{
  c.fillStyle='#c1a57f';c.fillRect(0,0,512,512)
  for(let i=0;i<3200;i++){c.fillStyle=i%2?'#57442e19':'#fff5dd26';c.fillRect(rand()*512,rand()*512,1,3+rand()*90)}
 })})
 // The bank occupies the long west lot, OSM way 665333483.
 put(cube,fins,-22.8,5.13,21.35,25.6,10.26,29.6)
 for(let i=0;i<103;i++){
  const t=6.7+i*.284
  if(t>14&&t<31)continue
  put(cube,fins,-9.92,5.1,t,.19,10.2,.114)
 }
 for(let i=0;i<70;i++)put(cube,fins,-10.18-i*.33,5.1,6.51,.128,10.2,.18)
 for(let i=0;i<7;i++){
  const t=15.4+i*2.31
  put(cube,glass,-9.945,3.7,t,.14,7.35,1.92)
  put(cube,cream,-9.7,4.02,t-1.09,.66,8,.34)
  for(const y of [1.1,3,5.7])put(cube,metal,-9.84,y,t,.18,.065,1.98)
  put(cube,metal,-9.84,3.7,t,.12,7.32,.06)
 }
 put(cube,bank,-9.57,3.7,11,.26,.79,6.8)
 put(cube,bank,-14,3.7,6.28,6.8,.79,.26)
 const crest=mat('white',{map:texture(c=>{
  c.fillStyle='#123577';c.fillRect(0,0,512,512);c.fillStyle='#ffd466';c.font='bold 174px Georgia';c.textAlign='center';c.fillText('RBC',256,325)
 })})
 put(cube,crest,-9.62,7.5,9,.25,2.46,2.38)
 put(cube,crest,-12.37,7.5,6.26,2.38,2.46,.25)
 put(cube,stone,-22.8,10.3,21.35,26,.24,30)
 // Distinct lots with shared boundaries. Preserve the lane at 53–57 m.
 const atlas=new T.TextureLoader().load('phase0/fronts.png');atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=12
 const cladJamb=pbr('brick_wall_001','#fee4cc')
 for(const k of ['map','normalMap','roughnessMap'])cladJamb[k].repeat.set(.12,1.9)
 const lots=[[36,43,10,'31   MAIN','#243334'],[43,53,11.8,'RESTAURANT','#77392f'],[57,68,10.9,'Hooper’s Pharmacy','#364335'],[68,75,9.2,'PILATES','#373a42'],[75,84,11.6,'SPA','#754338'],[84,93,9.5,'MAIN STREET','#272826'],[93,101,11,'CAFE','#284c49'],[101,108,9.8,'KITCHEN','#392820'],[108,123,12,'MARKET','#28463e']]
 for(const [index,[a,b,h,name,bg]] of lots.entries()){
  const t=(a+b)/2,w=b-a
  const face=shop.clone()
  if(shop.map){face.map=shop.map.clone();face.map.repeat.set(.5,1);face.map.offset.x=index%2*.5;face.map.needsUpdate=true}
  face.color.set(['#ffe8d8','#edd6bb','#d2c4bc','#eee6df'][index%4])
  put(cube,stone,-18,h/2,t,15.8,h,w)
  put(cube,face,-10,h/2,t,.28,h,w+.012)
  const facade=atlas.clone(),tile=[1,3,0,2,4,5,3,2,1][index]
  facade.repeat.set(.33,.495);facade.offset.set(tile%3/3+.001, tile<3?.502:.002);facade.needsUpdate=true
  put(cube,mat('white',{map:facade,roughness:.48}),-9.784,h*.283,t,.11,h*.566,w-.10)
  const door=[[.433,.65],[.38,.602],[.393,.603],[.48,.687],[.434,.655],[.404,.613]][tile]
  for(const edge of door)put(cube,dark,-9.705,h*.212,t+(edge-.5)*w,.054,h*.423,.048)
  const hardware=t+(door[1]-.53)*w
  put(cube,gold,-9.665,h*.218,hardware,.052,.36,.037)
  for(const p of [a+.1,b-.1])put(cube,dark,-9.8,h*.22,p,.23,h*.44,.19)
  for(const y of [.565,.925,.995])put(cube,cream,-9.85,h*y,t,.44,.16,w)
  if(index%3!==0)put(cube,index%2?red:metal,-9.4,h*.572,t,1.12,.12,w-.32,0,0,-.23)
  for(const p of [-.33,0,.33])put(cube,cream,-9.73,h*.593,t+p*w,.48,.12,w*.236)
  // Stone jambs, metal kick plates and thin glazing in front of the display bays.
  const windowSkin=mat('#5b6976',{transparent:true,metalness:.81,roughness:.08,opacity:.31,depthWrite:false,envMapIntensity:1.9})
  windowSkin.userData.streetGlass=true
  for(const [left,right] of [[.04,door[0]-.01],[door[1]+.01,.962]]){
   const span=(right-left)*w,mid=a+(left+right)*w*.5
   put(cube,windowSkin,-9.714,h*.285,mid,.012,h*.304,span)
   put(cube,dark,-9.665,h*.126,mid,.167,.073,span+.14)
   put(cube,metal,-9.682,h*.36,mid,.084,.044,span)
   put(cube,dark,-9.686,h*.28,mid,.07,h*.296,.042)
  }
  put(cube,metal,-9.66,h*.452,t,.28,.105,w)
  for(const end of [a+.22,b-.22])put(cube,cream,-9.58,h*.46,end,.27,.17,.37)
  contact(-9.47,a+.46,1.46,1.6)
  for(const end of [a+.13,b-.13])put(cube,cladJamb,-9.706,h*.277,end,.31,h*.552,.26)
  if(index%2===0)planter(-9.21,a+.86)
 }
 // Café tables and bent steel chairs, kept inside the storefront furnishing strip.
 const top=new T.CylinderGeometry(.37,.37,.045,32)
 const tube=new T.CylinderGeometry(.013,.013,1,8)
 const back=new T.TorusGeometry(.197,.012,7,24,Math.PI)
 for(const t of [41.55,49.68,64.76]){
  const x=-9.18
  put(top,bark,x,.832,t,1,1,1)
  put(stick,metal,x,.46,t,.043,.72,.043)
  put(stick,metal,x,.115,t,.21,.054,.21);contact(x,t,1.4,1.48)
  for(const sign of [-1,1]){
   const z=t+.664*sign
   contact(x,z,.68,.74)
   put(top,metal,x,.519,z,.585,.62,.585)
   put(back,metal,x,.776,z+sign*.186,1,1,1)
   for(const a of [-1,1]){
    put(tube,metal,x+a*.197,.644,z+sign*.186,1,.27,1)
    for(const b of [-1,1])put(tube,metal,x+a*.126,.29,z+b*.12,1,.43,1,.09*b,0,a*.11)
   }
  }
 }
 // East side opens into Garden Square. The paving runs up to the theatre.
 const plaza=pavement.clone();plaza.map=pavement.map.clone();plaza.map.wrapS=plaza.map.wrapT=T.RepeatWrapping;plaza.map.repeat.set(25,47);plaza.map.needsUpdate=true
 const plazaGeo=new T.PlaneGeometry(1,1)
 const vertices=plazaGeo.attributes.position
 const coords=plazaGeo.attributes.uv
 for(let i=0;i<4;i++){
  const x=vertices.getX(i)>0?44.88:10.52
  const t=vertices.getY(i)>0?75.2:6.17+.13*x
  vertices.setXYZ(i,x,.076,-t);coords.setXY(i,x/34.35,t/67)
 }
 plazaGeo.computeVertexNormals()
 const plazaMesh=new T.Mesh(plazaGeo,plaza);plazaMesh.receiveShadow=true;root.add(plazaMesh)
 for(let j=0;j<24;j++){
  const x=11.24+j*1.43
  put(cube,stone,x,.04,6.16+.13*x,1.44,.112,.16,0,.129)
 }
 for(const t of [13,22,31,40,49])for(const x of [11.4,17.6])contact(x,t,2.1,5.55)
 contact(29,47,3.3,19)
 
 for(let j=0;j<5;j++){
  const t=13+9*j
  for(const x of [11.4,17.6]){
   put(cube,stone,x,.25,t,1,.45,3.6)
   for(let k=0;k<6;k++)put(cube,bark,x-.4+.16*k,.51,t,.135,.09,3.52)
  }
  planter(14.2,t+1)
 }
 const square=label('GARDEN SQUARE','#293332')
 put(cube,dark,29,4.45,47,.65,8.9,15)
 put(cube,square,28.58,4.52,47,.2,3.45,14.7)
 put(cube,glass,22.6,5.4,67.5,24.8,10.8,15)
 const cladding=pbr('brick_wall_001','#f4d1af')
 for(const key of ['map','normalMap','roughnessMap'])cladding[key].repeat.set(.44,2.22)
 const bayGlass=['#33414d','#47505a','#3b4754','#4c5255'].map(color=>{const m=mat(color,{metalness:.55,roughness:.12,envMapIntensity:1.1});m.userData.streetGlass=true;return m})
 const warm=mat('#ffdbc2',{emissive:'#ffb279',emissiveIntensity:1.85})
 for(const side of [0,1]){
  const bay=side?2.98:3.10,n=side?5:8
  function bayPart(m,u,y,d,w,h,z){
   if(side)put(cube,m,10.2-d,y,60+u,z,h,w)
   else put(cube,m,10.2+u,y,60-d,w,h,z)
  }
  for(let i=0;i<n;i++){
   const u=i*bay
   bayPart(cladding,u,5.4,.24,.45,10.8,.59)
   for(let j=0;j<2;j++){
    const x=u+.25+(bay-.5)*(.25+.5*j)
    for(const h of [2.02,7.99]){
     bayPart(bayGlass[(i*3+j+(h>3?1:0))%4],x,h,.035,(bay-.51)/2,h>3?3.5:3.95,.08)
     bayPart(metal,x,h+.82,.11,bay*.5,.056,.08)
    }
    if(i%3===1)bayPart(warm,x,3.64,.13,.78,.029,.043)
   }
   bayPart(metal,u+bay/2,5.3,.12,.08,10.35,.16)
   if(i%2===0)bayPart(cream,u+bay*.5,6.2,.22,bay-.17,.135,.52)
   if(i===2){
    bayPart(dark,u+bay/2,1.48,.16,bay-.56,2.91,.08)
    for(const s of [-1,1]){
     bayPart(glass,u+bay/2+s*.585,1.5,.21,1.06,2.66,.06)
     bayPart(cream,u+bay/2+s*.134,1.31,.3,.027,.46,.065)
    }
   }
  }
  for(const y of [.17,4.05,6.03,9.92,10.55])bayPart(y>9?cream:metal,n*bay/2,y,.26,n*bay,.18,.7)
 }
 put(cube,cladding,22.6,5,59.68,24.8,1.83,.23)
 put(cube,label("Algoma University","#832933"),22.6,5.19,59.48,10.7,1.42,.18)
 put(cube,metal,22.6,4.3,58.7,25,.22,3.4)
 for(const y of [4.5,10.7])put(cube,stone,22.45,y,67.5,25.6,.45,15.5)
 put(cube,label('Algoma University','#552334'),9.52,5.13,67,.25,1.2,8.55)
 // Extend the asphalt across the old segment seams and paint all four crossings.
 const surf=road.clone()
 const patch=new T.Mesh(new T.PlaneGeometry(12.35,78),surf)
 patch.rotation.x=-Math.PI/2;patch.position.set(0,.059,-29);patch.receiveShadow=true;root.add(patch)
 let mapped=false
 for(const side of [-1,1]){
  for(let i=-5;i<=5;i++){
   put(cube,white,i*1.07,.064,side*7.5,.54,.005,2.8)
   put(cube,white,side*7.6,.065,i*1.07,2.8,.005,.54)
  }
  put(cube,white,side*3,.065,-side*9.75,5.9,.005,.31)
  put(cube,yellow,side*.078,.064,39,.07,.005,58)
  put(cube,white,side*3.67,.064,39,.095,.005,58)
  for(const s of [-1,1]){
   const x=side*6.55,t=s*9.68
   put(stick,metal,x,3.42,t,.112,6.84,.112)
   put(cube,metal,x-side*2.65,6.3,t,5.45,.086,.096)
   put(cube,gold,x-side*5.18,5.88,t,.46,1.16,.24)
   for(let k=0;k<3;k++)put(ball,k===2?mat('#39835a',{emissive:0x129a68}):dark,x-side*5.18,6.24-k*.355,t,.151,.151,.235)
  }
 }
 put(cube,label('Queen St E  →','#16405a'),3.86,6,9.69,3.37,.62,.08)
 put(cube,label('Main St N','#16405a'),-3.9,6,9.69,3.24,.62,.08)

 for(const [m,geos] of batches)for(const [g,list] of geos){
  const inst=new T.InstancedMesh(g,m,list.length);list.forEach((a,i)=>inst.setMatrixAt(i,a));inst.castShadow=inst.receiveShadow=true;const proxy=temporary.includes(m)||greens.includes(m)||(m===bark&&g===stick);(proxy?fallback:root).add(inst)
 }
 scene.userData.models=installModels(root,sites,greens,()=>{fallback.visible=false}).catch(console.warn)
 return ()=>{
  if(!mapped&&road.map){
   for(const key of ['map','normalMap','roughnessMap'])if(road[key]){
    surf[key]=road[key].clone();surf[key].repeat.set(2.5,15.6);surf[key].needsUpdate=true
   }
   surf.color.copy(road.color);surf.needsUpdate=true;mapped=true
  }
  root.visible=Math.hypot(scene.userData.eye?.x??0,scene.userData.eye?.z??0)<300
 }
}

