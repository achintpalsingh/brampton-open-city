import * as T from '../vendor/three.module.js'
import {pbr} from './light.mjs'
import {street} from './corners.mjs'

// 8 Queen Street East. Approximate dimensions from the southwest corner of way 366983297.
export function clockHouse(scene){
 const root=new T.Group(),base=street(46,29)
 root.position.set(base.x,0,base.z);root.rotation.y=.774407-.108
 root.name='Dominion Building • Queen Street East';scene.add(root)
 const mat=(color,roughness=.76,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const stone=pbr('large_sandstone_blocks','#dfcdc0'),cream=mat('#dbcaad'),trim=mat('#ad9577'),iron=mat('#323133',.4,.64),copper=mat('#526763',.56,.55),glass=mat('#2c404c',.16,.52),cloth=mat('#294436')
 stone.color.multiplyScalar(2.3)
 const paneMap=new T.TextureLoader().load('assets/shops.png')
 paneMap.repeat.set(.069,.20);paneMap.offset.set(.22,.617);paneMap.colorSpace=T.SRGBColorSpace
 const pane=new T.MeshStandardMaterial({color:'#d3c2b0',map:paneMap,roughness:.22,metalness:.21})
 pane.userData.streetGlass=true
 const entry=new T.TextureLoader().load('phase0/fronts.png')
 entry.colorSpace=T.SRGBColorSpace;entry.offset.set(.151,.018);entry.repeat.set(.085,.36)
 const wood=new T.MeshStandardMaterial({map:entry,roughness:.5})
 glass.userData.streetGlass=true
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,12),arch=new T.TorusGeometry(1,.12,7,22,Math.PI),batches=new Map()
 function put(geo,m,x,y,z,w,h,d,a=0){
  const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=a;o.updateMatrix()
  if(!batches.has(m))batches.set(m,new Map())
  const bag=batches.get(m)
  if(!bag.has(geo))bag.set(geo,[])
  bag.get(geo).push(o.matrix)
 }
 function block(x,y,z,w,h,d,scale){
  const g=new T.BoxGeometry(w,h,d)
  const uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<p.count;i++)uv.setXY(i,(n.getX(i)?p.getZ(i):p.getX(i))/scale,(n.getY(i)?p.getZ(i):p.getY(i))/scale)
  const body=new T.Mesh(g,stone);body.position.set(x,y,z);body.castShadow=body.receiveShadow=true;root.add(body)
 }
 block(0,6.45,0,11.65,12.9,21.8,3.65)
 for(const [h,d] of [[.5,.24],[4.38,.29],[8.42,.17],[12.32,.26],[12.86,.56]]){
  put(cube,trim,0,h-.17,0,11.7+d,.19,21.9+d)
  put(cube,cream,0,h,0,11.8+d,.16,22+d)
 }
 put(cube,copper,0,13.14,0,11.82,.35,22.12)
 const upperPane=new T.CircleGeometry(1,22,0,Math.PI);function facade(x,z,yaw,width,bays){
  const bay=width/bays
  function element(geo,m,u,y,d,w,h,l){
   put(geo,m,x+Math.cos(yaw)*u+Math.sin(yaw)*d,y,z-Math.sin(yaw)*u+Math.cos(yaw)*d,w,h,l,yaw)
  }
  for(let j=0;j<bays;j++){
   const u=(j+.5)*bay-width/2
   for(let floor=0;floor<3;floor++){
    const y=[.38,4.91,8.89][floor],r=bay*.28,h=floor===0?2.78:2.01
    element(cube,iron,u,y+h/2,.036,2*r+.07,h+.03,.13)
    element(cube,floor===0&&j===1?wood:pane,u,y+h/2,.113,2*r-.14,h-.12,.055)
    element(cube,trim,u,y-.17,.16,2*r+.23,.097,.28)
    if(floor>0)element(cube,cream,u,y+h*.55,.18,2*r-.1,.049,.04)
    element(upperPane,glass,u,y+h,.12,r,r,1)
    element(arch,cream,u,y+h,.143,r,r,1.65)
    for(const side of [-1,1]){
     element(pole,trim,u+side*r,y+h/2,.157,.107,h,.107)
     element(cube,cream,u+side*r,y+h-.035,.154,.355,.19,.31)
    }
    element(cube,cream,u,y-.049,.18,r*2+.54,.14,.42)
    element(cube,iron,u,y+(h+r)*.5,.17,.052,h+r,.071)
    element(cube,iron,u,y+h,.173,2*r,.089,.08)
    element(cube,cream,u,y+h+r,.17,.24,.32,.32)
    if(!floor)element(cube,cloth,u,3.12,.51,r*2+.5,.32,1.06)
   }
  }
 }
 facade(0,10.91,0,11.6,4)
 facade(-5.83,0,-Math.PI/2,21.78,8)
 const cx=-2.9,cz=7.84
 for(const side of [-1,1]){
  for(let i=0;i<20;i++){
   const corner=side*5.64,height=.51+i*.589
   put(cube,trim,corner,height,10.76,i%2?.52:.84,.51,i%2?.84:.52)
  }
 }
 for(let i=0;i<22;i++)put(cube,cream,-5.96,12.08,i-10.5,.39,.41,.24)
 for(let i=0;i<12;i++)put(cube,cream,i-5.5,12.08,11,.24,.41,.35)
 block(cx,17.32,cz,5.4,9.04,5.4,3.68)
 const dial=document.createElement('canvas');dial.width=dial.height=512
 const c=dial.getContext('2d')
 c.translate(256,256);c.fillStyle='#fff3ce';c.fillRect(-256,-256,512,512);c.fillStyle='#1b2225';c.textAlign='center';c.font='bold 52px Georgia'
 for(let k=0;k<60;k++){
  c.fillRect(-3,-250,6,k%5?12:25)
  if(k%5===0)c.fillText(String(k/5||12),0,-173)
  c.rotate(Math.PI/30)
 }
 for(const [a,h] of [[-1.05,126],[1.05,194]]){c.save();c.rotate(a);c.fillRect(-10,-h,20,h+34);c.restore()}
 const map=new T.CanvasTexture(dial);map.colorSpace=T.SRGBColorSpace
 const face=new T.MeshStandardMaterial({map,roughness:.65}),disk=new T.CircleGeometry(1.68,48),rim=new T.TorusGeometry(1.75,.115,10,48)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,s=Math.sin(a),k=Math.cos(a)
  put(disk,face,cx+s*2.77,19.39,cz+k*2.77,1,1,1,a)
  put(rim,iron,cx+s*2.81,19.39,cz+k*2.81,1,1,1,a)
  for(const u of [-1.02,0,1.02]){
   put(cube,iron,cx+s*2.72+u*k,15.14,cz+k*2.72-u*s,.65,2.06,.11,a)
   put(arch,cream,cx+s*2.79+u*k,16.17,cz+k*2.79-u*s,.39,.45,.85,a)
  }
  put(pole,cream,cx+2.59*(s+k),17.43,cz+2.59*(k-s),.225,8.76,.225)
 }
 for(const h of [13.37,16.97,17.35,21.52,21.88])put(cube,cream,cx,h,cz,5.99,.23,5.99)
 const profile=[[0,22],[3.14,22],[3.14,22.22],[2.81,22.33],[2.78,22.95],[2.61,23.52],[2.11,24.4],[1.42,25],[.51,25.35],[.48,25.76],[.21,25.87],[0,26.42]]
 put(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),32),copper,cx,0,cz,1,1,1)
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6
  const curve=new T.CatmullRomCurve3(profile.slice(3,-1).map(([r,h])=>new T.Vector3(Math.sin(a)*r,h,Math.cos(a)*r)))
  put(new T.TubeGeometry(curve,18,.045,5,false),iron,cx,0,cz,1,1,1)
 }
 for(const [m,groups] of batches)for(const [g,list] of groups){
  const inst=new T.InstancedMesh(g,m,list.length)
  list.forEach((o,i)=>inst.setMatrixAt(i,o));inst.castShadow=inst.receiveShadow=true;root.add(inst)
 }
}

