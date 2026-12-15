import * as THREE from './vendor/three.module.js';
export const LANDMARKS=[
  {id:'rose',name:'The Rose & Garden Square',lat:43.68705,lon:-79.75935,kind:'rose',source:'https://www.brampton.ca/EN/Arts-Culture-Tourism/Performing-Arts/Pages/The-Rose.aspx'},
  {id:'gage',name:'Gage Park gazebo',lat:43.6832,lon:-79.7586,kind:'gazebo',source:'https://www.brampton.ca/EN/residents/parks/Pages/Garden-Showcases.aspx'},
  {id:'hall',name:'Brampton City Hall',lat:43.6845,lon:-79.7605,kind:'hall'},
  {id:'pama',name:'PAMA heritage district',lat:43.68515,lon:-79.7576,kind:'heritage'},
  {id:'alderlea',name:'Alderlea',lat:43.68265,lon:-79.7589,kind:'manor',source:'https://www.brampton.ca/EN/Arts-Culture-Tourism/Cultural-Heritage/Documents/Downtown_Heritage_Walking_Tour.pdf'},
  {id:'ching',name:'Chinguacousy Park',lat:43.7294,lon:-79.7227,kind:'park',source:'https://www.brampton.ca/EN/residents/parks/Pages/Garden-Showcases.aspx'},
  {id:'bovaird',name:'Historic Bovaird House',lat:43.7238,lon:-79.7755,kind:'manor',source:'https://www.brampton.ca/EN/Arts-Culture-Tourism/Cultural-Heritage/Pages/Bovaird-House.aspx'},
];
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...extra});
const palette={brick:mat('#a77c61'),cream:mat('#d5c5a0'),roof:mat('#405354'),glass:mat('#537e88',{metalness:.65,roughness:.23}),metal:mat('#344a4d'),red:mat('#864837')};
function box(group,w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
function cylinder(group,r,h,m,x,y,z,segments=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),m);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o;}
export function sign(text,width=4,color='#244f57',height=.8){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;const c=canvas.getContext('2d');c.fillStyle=color;c.fillRect(0,0,768,128);c.strokeStyle='#e8e9d8';c.lineWidth=4;c.strokeRect(8,8,752,112);c.fillStyle='#fff5df';c.font='500 44px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,384,68,716);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.8}));
}
export function addLandmarks(scene,geo,features){
  const list=LANDMARKS.map(l=>({...l,...geo(l)}));
  for(const place of list){
    const g=new THREE.Group();g.position.set(place.x,0,place.z);scene.add(g);
    const match=features.find(f=>place.id==='rose'?/The Rose Theatre/.test(f.tags?.name||''):place.id==='hall'?f.tags?.name==='Brampton City Hall':place.id==='alderlea'?f.tags?.name==='Alderlea'&&f.tags.building:place.id==='pama'?/Peel Art Gallery/.test(f.tags?.name||''):false);
    if(match){const pts=match.geometry.map(geo);g.position.set(pts.reduce((n,p)=>n+p.x,0)/pts.length,0,pts.reduce((n,p)=>n+p.z,0)/pts.length);place.x=g.position.x;place.z=g.position.z;}
    if(place.kind==='gazebo'){
      cylinder(g,5.8,.4,palette.cream,0,.2,0,8);for(let i=0;i<8;i++){const a=i*Math.PI/4;cylinder(g,.15,4,palette.cream,Math.sin(a)*4.8,2.3,Math.cos(a)*4.8,8);}
      const roof=new THREE.Mesh(new THREE.ConeGeometry(6.5,3,8),palette.red);roof.position.y=5.5;g.add(roof);cylinder(g,.6,1.2,palette.cream,0,7,0,8);
    }else if(place.kind==='rose'){
      box(g,44,15,36,palette.brick,0,7.5,0);box(g,46,8,1,palette.glass,0,5.5,18.1);box(g,48,.5,7,palette.roof,0,10,19);
      for(let x=-20;x<=20;x+=4)box(g,.15,9,.3,palette.cream,x,5.5,18.8);
      const roof=new THREE.Mesh(new THREE.CylinderGeometry(20,20,9,24,1,false,0,Math.PI),palette.roof);roof.rotation.z=Math.PI/2;roof.rotation.y=Math.PI/2;roof.position.y=16;g.add(roof);
      box(g,15,8,.8,palette.metal,-30,6,28);const screen=sign('GARDEN SQUARE / THE ROSE',14,'#8e354c',7);screen.position.set(-30,6.2,28.5);g.add(screen);box(g,54,.12,30,mat('#c7bba4'),0,.08,35);
    }else if(place.kind==='hall'){
      box(g,40,15,26,palette.brick,0,7.5,0);box(g,13,31,13,palette.cream,-13,15.5,0);
      const top=new THREE.Mesh(new THREE.ConeGeometry(10,8,4),palette.roof);top.position.set(-13,35,0);top.rotation.y=Math.PI/4;g.add(top);
      const clock=sign('12 · 3 · 6 · 9',4,'#e4dfcc',4);clock.position.set(-13,26,6.6);g.add(clock);box(g,24,8,.4,palette.glass,6,6,13.3);
    }else if(place.kind==='heritage'||place.kind==='manor'){
      const w=place.kind==='manor'?20:35;box(g,w,8,18,palette.cream,0,4,0);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.7,5,4),palette.roof);roof.scale.z=.65;roof.rotation.y=Math.PI/4;roof.position.y=10.5;g.add(roof);
      box(g,5,12,5,palette.brick,-w*.34,6,0);for(let x=-w/2+3;x<w/2;x+=4)for(const y of [2.5,6])box(g,1.2,2,.1,palette.glass,x,y,9.1);
      box(g,8,.4,4,palette.cream,0,5,11);for(const x of [-3,3])cylinder(g,.22,4.7,palette.cream,x,2.5,12);
    }else if(place.kind==='park'){
      const hill=new THREE.Mesh(new THREE.SphereGeometry(60,24,12),mat('#8caa65'));hill.scale.y=.23;hill.position.set(0,-2,0);g.add(hill);
      addHollywood(g,'BRAMPTON',-40,12,8);
      const greenhouse=new THREE.Mesh(new THREE.SphereGeometry(15,16,8,0,Math.PI*2,0,Math.PI/2),palette.glass);greenhouse.scale.z=1.6;greenhouse.position.set(75,0,-20);g.add(greenhouse);
    }
    const label=sign(place.name,place.kind==='park'?14:9,'#653541',1.4);label.position.set(0,place.kind==='park'?3:2.4,place.kind==='gazebo'?8:24);g.add(label);
    // Original visual approximations, not surveyed architectural models.
    place.group=g;
  }
  return list;
}
function addHollywood(g,text,x,y,z){
  const glyphs={B:['11110','10001','11110','10001','10001','11110'],R:['11110','10001','11110','10100','10010','10001'],A:['01110','10001','11111','10001','10001','10001'],M:['10001','11011','10101','10001','10001','10001'],P:['11110','10001','11110','10000','10000','10000'],T:['11111','00100','00100','00100','00100','00100'],O:['01110','10001','10001','10001','10001','01110'],N:['10001','11001','10101','10011','10001','10001']};
  const white=mat('#f4f0da');[...text].forEach((letter,i)=>glyphs[letter].forEach((row,j)=>[...row].forEach((bit,k)=>{if(bit==='1')box(g,1.4,1.4,1.2,white,x+i*10+k*1.4,y+(6-j)*1.4,z);}))); 
}
export function createRoadDetails(scene,roads,car){
  const group=new THREE.Group();scene.add(group);let count=0;
  for(const road of roads){
    if(!road.drive||!road.tags.name)continue;
    for(let j=1;j<road.points.length;j++){
      const a=road.points[j-1],b=road.points[j],len=Math.hypot(b.x-a.x,b.z-a.z);if(len<20||Math.hypot(a.x-car.x,a.z-car.z)>260||count>=26)continue;
      const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,x=a.x-dz*(road.width/2+1),z=a.z+dx*(road.width/2+1),heading=Math.atan2(-dx,-dz);
      box(group,.1,4,.1,palette.metal,x,2,z);const label=sign(road.name,4.6,'#254f62',.7);label.position.set(x,3.6,z);label.rotation.y=heading;group.add(label);
      const banner=sign(count%2?'DOWNTOWN / BRAMPTON':'FLOWER CITY / EXPLORE',1.2,count%2?'#853e58':'#3f6475',3.5);banner.position.set(x,6,z);banner.rotation.y=heading;group.add(banner);box(group,.14,8,.14,palette.metal,x-.7,4,z);
      if(count%3===0){box(group,.25,.8,.25,palette.metal,x+2,.4,z);box(group,1.6,.14,.5,palette.cream,x+3,.6,z);}
      count++;
    }
  }
  return group;
}
export function disposeGroup(scene,group){if(!group)return;scene.remove(group);group.traverse(o=>{o.geometry?.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();}});}
export function createPedestrians(scene,roads,car,count=32){
  const people=[],clothes=['#55788a','#ae6655','#c8b59b','#667551','#383f56'];
  const segments=[];for(const road of roads)if(road.drive&&road.width<18)for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i];if(Math.hypot(a.x-car.x,a.z-car.z)<450&&Math.hypot(b.x-a.x,b.z-a.z)>24)segments.push({a,b,width:road.width});}
  for(let i=0;i<Math.min(count,segments.length);i++){
    const group=new THREE.Group(),s=segments[i*7%segments.length],skin=mat(['#ac8064','#dfb78e','#735044'][i%3]),cloth=mat(clothes[i%5]),pants=mat('#33434a');
    box(group,.40,.62,.25,cloth,0,1.10,0);const head=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),skin);head.position.y=1.58;group.add(head);
    const limbs=[];for(const side of [-1,1]){limbs.push(box(group,.14,.73,.16,pants,side*.12,.45,0));limbs.push(box(group,.11,.58,.13,cloth,side*.27,1.03,0));}
    scene.add(group);people.push({group,limbs,s,t:(i*.137)%1,direction:i%2?1:-1,phase:i});
  }
  return people;
}
export function updatePedestrians(people,dt,time,car){
  for(const p of people){const {a,b,width}=p.s,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),x=a.x+dx*p.t-dz/len*(width/2+1.1),z=a.z+dz*p.t+dx/len*(width/2+1.1),walking=Math.hypot(x-car.x,z-car.z)>5;
    if(walking)p.t+=p.direction*dt*1.1/len;if(p.t>=1||p.t<=0){p.t=Math.max(0,Math.min(1,p.t));p.direction*=-1;}
    p.group.position.set(x,0,z);p.group.rotation.y=Math.atan2(-dx*p.direction,-dz*p.direction);p.limbs.forEach((limb,i)=>{limb.rotation.x=walking?Math.sin(time*5+p.phase+((i===1||i===2)?Math.PI:0))*.35:0;});
  }
}
