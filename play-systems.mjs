import * as THREE from './vendor/three.module.js';
import {createVehicle} from './vehicles.mjs';
const material=color=>new THREE.MeshStandardMaterial({color,roughness:.9});
export function createAvatar(hero=true){
 const g=new THREE.Group(),limbs=[],skin=material('#a76441'),black=material('#15151a'),denim=material('#222329'),silver=material('#ccccce')
 const sphere=new THREE.SphereGeometry(1,16,12)
 function part(parent,m,x,y,z,w,h,d,geo=sphere){
  const obj=new THREE.Mesh(geo,m);obj.scale.set(w,h,d);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;parent.add(obj);return obj
 }
 part(g,skin,0,1.53,0,.087,.14,.095)
 part(g,skin,0,1.678,0,.124,.16,.132)
 part(g,black,0,1.731,0,.152,.167,.163)
 const curls=new THREE.InstancedMesh(hero?new THREE.TorusKnotGeometry(.021,.0065,44,5,2,3):new THREE.SphereGeometry(.034,5,4),material('#100e0f'),180)
 for(let i=0;i<180;i++){
  const a=i*2.4+Math.sin(i)*.24,v=i/123-.47,r=Math.sqrt(1-v*v)
  curls.setMatrixAt(i,new THREE.Matrix4().makeTranslation(.147*r*Math.cos(a),1.746+.143*v+.023*Math.cos(i),.152*r*Math.sin(a)).multiply(new THREE.Matrix4().makeRotationX(i)))
 }
 g.add(curls)
 function shirtGeo(){
  const g=new THREE.CylinderGeometry(1,.81,1,48,34,false,Math.PI)
  const v=g.attributes.position
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i),a=Math.atan2(x,z)
   const k=1+.028*Math.sin(13*a+6*y)+.023*Math.cos(9*a-12*y)+.06*Math.cos(36*y+3*a)*Math.max(0,-y*2)
   v.setXYZ(i,x*k,y-.13*Math.pow(Math.abs(x),2)*Math.max(0,y*2),z*k)
  }g.computeVertexNormals();return g
 }
 const top=material('#212126')
 if(hero&&typeof Image!=='undefined'){
  top.map=new THREE.TextureLoader().load('./assets/main-st.png');top.map.colorSpace=THREE.SRGBColorSpace
  top.map.repeat.set(.32,.39);top.map.offset.set(.20,.25);top.color.set('#ffffff')
 }
 part(g,top,0,1.17,0,.244,.715,.146,shirtGeo())
 part(g,denim,0,.843,0,.201,.19,.144,new THREE.CylinderGeometry(1,1,1,28))
 for(const side of [-1,1]){
  const leg=new THREE.Group(),arm=new THREE.Group()
  leg.position.set(side*.11,.9,0);arm.position.set(side*.212,1.395,0);g.add(leg,arm);limbs.push(leg,arm)
  part(leg,denim,0,-.215,0,.103,.48,.137,new THREE.CylinderGeometry(1.09,.87,1,24))
  part(leg,black,0,-.574,0,.089,.285,.101)
  part(leg,black,0,-.811,-.045,.097,.087,.175)
  const profile=[[-.54,.043],[-.49,.048],[-.42,.064],[-.36,.071],[-.31,.069],[-.27,.06],[-.22,.069],[-.15,.083],[-.10,.086],[-.055,.094],[0,.093],[.047,.075],[.074,.04],[.085,0]]
  const limb=new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),20)
  const pos=limb.attributes.position
  for(let j=0;j<pos.count;j++){
   const y=pos.getY(j)
   pos.setXYZ(j,pos.getX(j)+side*(.012-y*.15),y,pos.getZ(j)*1.14+Math.min(0,y+.27)*.21)
  }
  limb.computeVertexNormals()
  part(arm,skin,0,0,0,1,1,1,limb)
  
  part(arm,silver,side*.09,-.515,-.05,.054,.012,.057)
  part(arm,skin,side*.095,-.574,-.067,.047,.071,.062)
  part(g,skin,.131*side,1.675,0,.024,.044,.03)
  part(g,black,.055*side,1.704,-.134,.021,.009,.008)
 }
 const chain=part(g,silver,0,1.528,0,1,1,1,new THREE.TorusGeometry(.103,.0035,6,42));chain.rotation.x=1.53
 g.userData.limbs=limbs;return g
}
export class Weather{
  constructor(scene,road){this.scene=scene;this.road=road;this.mode='clear';this.particles=null;this.clock=0;}
  set(mode){
    if(this.particles){this.scene.remove(this.particles);this.particles.geometry.dispose();this.particles.material.dispose();this.particles=null;}
    this.mode=mode;this.road.roughness=mode==='rain'?.22:.7;this.road.metalness=mode==='rain'?.25:.03;
    if(mode==='clear'||mode==='fog')return;
    const count=mode==='rain'?700:500,p=new Float32Array(count*(mode==='rain'?6:3));
    for(let i=0;i<count;i++){const at=i*(mode==='rain'?6:3),x=Math.random()*80-40,y=Math.random()*25,z=Math.random()*80-40;p.set([x,y,z],at);if(mode==='rain')p.set([x+.035,y-.7,z+.04],at+3);}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(p,3));
    this.particles=mode==='rain'?new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:'#c4d9e6',transparent:true,opacity:.36})):new THREE.Points(geometry,new THREE.PointsMaterial({color:'#f4f6f7',size:.09,transparent:true,opacity:.8}));this.scene.add(this.particles);
  }
  update(dt,actor){if(!this.particles)return;this.clock+=dt;this.particles.position.set(actor.x,0,actor.z);const p=this.particles.geometry.attributes.position,stride=this.mode==='rain'?6:3;for(let i=0;i<p.array.length;i+=stride){p.array[i+1]-=dt*(this.mode==='rain'?19:1.7);if(p.array[i+1]<0)p.array[i+1]=25;if(stride===6)p.array[i+4]=p.array[i+1]-.7;}p.needsUpdate=true;}
}
export class ArcadePolice{
  constructor(scene,blocked,onArrest){this.scene=scene;this.blocked=blocked;this.onArrest=onArrest;this.wanted=0;this.units=[];this.timer=0;this.cooldown=0;this.arrestTime=0;this.enabled=true;}
  offense(actor){if(!this.enabled||this.cooldown>0)return;this.wanted=Math.min(5,this.wanted+1);this.timer=25;this.cooldown=6;if(!this.units.length)for(const side of [-1,1]){
    const mesh=createVehicle('sport','#202833'),lightbar=new THREE.Group();mesh.add(lightbar);const flashes=[];for(const s of [-1,1]){const m=new THREE.MeshStandardMaterial({color:s===-1?'#fa3240':'#327cff',emissive:s===-1?'#ff142a':'#1460ff',emissiveIntensity:2});const o=new THREE.Mesh(new THREE.BoxGeometry(.4,.11,.20),m);o.position.set(s*.24,1.58,.2);lightbar.add(o);flashes.push(m);}
    const panel=new THREE.Mesh(new THREE.BoxGeometry(1.9,.35,1.4),new THREE.MeshStandardMaterial({color:'#b6c4ca'}));panel.position.set(0,.75,.4);mesh.add(panel);mesh.position.set(actor.x+side*2,0,actor.z+35+side*9);this.scene.add(mesh);this.units.push({mesh,flashes,heading:actor.heading||0});
  }}
  update(dt,actor,time){this.cooldown=Math.max(0,this.cooldown-dt);if(this.enabled&&Math.abs(actor.speed)>28)this.offense(actor);if(!this.wanted)return;
    let closest=Infinity;for(const unit of this.units){const p=unit.mesh.position,distance=Math.hypot(p.x-actor.x,p.z-actor.z);closest=Math.min(closest,distance);const desired=Math.atan2(actor.x-p.x,-(actor.z-p.z)),delta=Math.atan2(Math.sin(desired-unit.heading),Math.cos(desired-unit.heading));unit.heading+=Math.max(-1.6*dt,Math.min(1.6*dt,delta));const speed=distance>7?19+this.wanted:0,nx=p.x+Math.sin(unit.heading)*speed*dt,nz=p.z-Math.cos(unit.heading)*speed*dt;if(!this.blocked(nx,nz))p.set(nx,0,nz);else unit.heading+=dt*2;unit.mesh.rotation.y=-unit.heading;unit.flashes.forEach((m,i)=>m.emissiveIntensity=Math.floor(time*6)%2===i?5:.1);}
    if(closest>95)this.timer-=dt;else this.timer=Math.max(this.timer,8);
    this.arrestTime=closest<3.5&&Math.abs(actor.speed)<1?this.arrestTime+dt:0;
    if(this.arrestTime>3){this.clear();this.onArrest();}else if(this.timer<=0){this.wanted=Math.max(0,this.wanted-1);this.timer=12;if(!this.wanted)this.clear();}
  }
  clear(){this.wanted=0;this.arrestTime=0;for(const u of this.units){this.scene.remove(u.mesh);u.mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}this.units=[];}
}
export function initRadio(){
  const audio=document.getElementById('radio-audio'),input=document.getElementById('music-files'),title=document.getElementById('track-title'),toggle=document.getElementById('music-toggle');let playlist=[],index=0,urls=[];
  async function play(){if(!playlist.length){title.textContent='Choose your local audio files first';return;}try{await audio.play();toggle.textContent='Pause';}catch(error){title.textContent='Cannot play this file: '+error.message;}}
  async function load(i){index=(i+playlist.length)%playlist.length;audio.src=urls[index];title.textContent=playlist[index].name.replace(/\.[^.]+$/,'');await play();}
  input.onchange=async()=>{urls.forEach(URL.revokeObjectURL);playlist=[...input.files];urls=playlist.map(file=>URL.createObjectURL(file));if(playlist.length)await load(0);};
  toggle.onclick=async()=>{if(audio.paused)await play();else{audio.pause();toggle.textContent='Play';}};
  document.getElementById('music-next').onclick=()=>{if(playlist.length)load(index+1);};document.getElementById('music-previous').onclick=()=>{if(playlist.length)load(index-1);};
  document.getElementById('music-volume').oninput=e=>{audio.volume=Number(e.target.value);};audio.volume=.35;audio.onended=()=>{if(playlist.length)load(index+1);};
  return {audio,get title(){return title.textContent;}};
}
export function instrumentTexture(){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;return new THREE.CanvasTexture(canvas);}
export function drawInstruments(texture,speed,gear,rpm){const c=texture.image.getContext('2d');c.fillStyle='#080e14';c.fillRect(0,0,512,256);c.strokeStyle='#59656d';c.lineWidth=7;for(const x of [112,400]){c.beginPath();c.arc(x,132,86,.7,Math.PI*2+.3);c.stroke();}c.strokeStyle='#ee693c';c.lineWidth=8;const angle=-2.4+Math.min(rpm/7000,1)*4.8;c.beginPath();c.moveTo(112,132);c.lineTo(112+Math.sin(angle)*66,132-Math.cos(angle)*66);c.stroke();c.fillStyle='#f0f2ee';c.textAlign='center';c.font='bold 76px sans-serif';c.fillText(String(Math.round(speed)),260,136);c.font='24px sans-serif';c.fillText('km/h',260,173);c.fillText(gear,260,219);c.font='18px sans-serif';c.fillText('RPM × 1000',112,205);c.fillText('OPEN CITY',400,135);texture.needsUpdate=true;}

