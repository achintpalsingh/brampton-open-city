import {district,street} from './district.mjs'
const cityOnly=typeof location!=='undefined'&&new URLSearchParams(location.search).has('city')
let animateBlock
import * as THREE from './vendor/three.module.js';
import { clamp, stepVehicle, nearestOnSegment, pointInPolygon } from './driving.mjs';
import { createVehicle, updateVehicle, VEHICLES } from './vehicles.mjs';
import { addLandmarks, createRoadDetails, disposeGroup, createPedestrians, updatePedestrians } from './city-details.mjs';
import { BuildingStream } from './city-stream.mjs';
import { WorldStream, loadJSON } from './world-stream.mjs';
import {loadEnvironment} from './environment.mjs';
import {createAvatar,Weather,ArcadePolice,initRadio,instrumentTexture,drawInstruments} from './play-systems.mjs';

const $ = id => document.getElementById(id);
const ORIGIN = { lat: 43.6855, lon: -79.7605 };
const geo = p => ({ x: (p.lon - ORIGIN.lon) * 111320 * Math.cos(ORIGIN.lat * Math.PI / 180), z: -(p.lat - ORIGIN.lat) * 111320 });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#afcad2');
scene.fog = new THREE.Fog('#b5bdba', 170, 660);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .12, 1500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
$('viewport').append(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); $('error').hidden = false; $('error-message').textContent = 'The graphics context was interrupted. Reload to restart driving.'; });
const hemisphere=new THREE.HemisphereLight('#d8e6e8', '#45443a', 1.04);scene.add(hemisphere);
const sun = new THREE.DirectionalLight('#ffe0b8', 3.2); sun.position.set(-140, 110, -100); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: .5, far: 440 }); sun.shadow.bias = -.00008; sun.shadow.normalBias = .012;
sun.shadow.camera.updateProjectionMatrix();scene.add(sun, sun.target);
const material = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...options });
const mats = { grass: material('#718052'), sidewalk: material('#b4b1a3'), curb: material('#85847d'), road: material('#454745'), line: material('#e9e5ce'), yellow: material('#d4b956'), metal: material('#4d5758'), glass: material('#66848b', { metalness: .55, roughness: .16 }), tire: material('#202528'), rim: material('#9fa8a5', { metalness: .7, roughness: .3 }), light: material('#fff2bf', { emissive: '#fff0ad', emissiveIntensity: .5 }), rear: material('#922d24', { emissive: '#b43722', emissiveIntensity: .2 }) };
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(70000, 70000), mats.grass); ground.rotation.x = -Math.PI / 2; ground.position.y = -.08; ground.receiveShadow = true; scene.add(ground);

// One merged geometry per surface keeps thousands of real footprints inexpensive.
const batches = new Map();
function addGeometry(key, geometry, mat) {
  if (!batches.has(key)) batches.set(key, { arrays: [], mat });
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  batches.get(key).arrays.push({ p: g.attributes.position.array.slice(), n: g.attributes.normal?.array.slice(), uv: g.attributes.uv?.array.slice() });
  geometry.dispose();
}
function flushBatches() {
  const group=new THREE.Group();scene.add(group);
  for (const { arrays, mat } of batches.values()) {
    const length = arrays.reduce((n, a) => n + a.p.length, 0), p = new Float32Array(length), uv = new Float32Array(length / 3 * 2);
    let pi = 0, ui = 0;
    for (const a of arrays) { p.set(a.p, pi); if (a.uv) uv.set(a.uv, ui); pi += a.p.length; ui += a.p.length / 3 * 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.castShadow = true; group.add(mesh);
  }
  batches.clear();
  return group;
}
function strip(a, b, width, y, key, mat) {
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); if (len < .05) return;
  const nx = -dz / len * width / 2, nz = dx / len * width / 2;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([
    a.x+nx,y,a.z+nz,b.x+nx,y,b.z+nz,b.x-nx,y,b.z-nz,
    a.x+nx,y,a.z+nz,b.x-nx,y,b.z-nz,a.x-nx,y,a.z-nz,
  ], 3)); const pos=g.attributes.position.array,uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]/4,pos[i+2]/4);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals(); addGeometry(key, g, mat);
}
// Canvas-generated facades, all original. No Street View images are copied.
function facade(color,index) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const cx = c.getContext('2d');
  cx.fillStyle=color; cx.fillRect(0,0,c.width,c.height);
  cx.fillStyle='#ffffff0a';cx.fillRect(0,0,256,c.height);cx.fillStyle='#0000000d';cx.fillRect(448,0,64,c.height);
  for(let y=0;y<c.height;y+=12){cx.fillStyle='#211d1815';cx.fillRect(0,y,c.width,1);for(let x=(y%24?0:24);x<c.width;x+=32){cx.fillStyle='#211d1809';cx.fillRect(x,y,1,12);}}
  for(let floor=0;floor<10;floor++)for(let column=0;column<4;column++){
    const x=22+column*122,y=38+floor*96;
    cx.fillStyle='#554f47';cx.fillRect(x-5,y-5,86,62);
    cx.fillStyle='#d2c3a9';cx.fillRect(x-3,y-3,82,57);
    cx.fillStyle='#49666d';cx.fillRect(x,y,76,51);
    cx.fillStyle='#78909655';cx.fillRect(x,y,76,17);cx.fillStyle='#283b4328';cx.fillRect(x,y+34,76,17);
    cx.fillStyle='#d7cfbb';cx.fillRect(x+37,y,3,51);cx.fillRect(x,y+34,76,3);
    cx.fillStyle='#ffffff25';cx.beginPath();cx.moveTo(x+4,y+2);cx.lineTo(x+27,y+2);cx.lineTo(x+8,y+30);cx.closePath();cx.fill();
    cx.fillStyle='#cdbb91';cx.fillRect(x-7,y+54,90,5);
    if((floor*3+column)%7===0){cx.fillStyle='#ffc97a24';cx.fillRect(x+4,y+4,30,27);}
  }
  for(let x=4;x<c.width;x+=122){cx.fillStyle='#f1e4ce45';cx.fillRect(x,0,3,c.height);}
  cx.fillStyle=['#471f1c','#183635','#172435','#752829'][index];cx.fillRect(0,889,512,135)
  cx.fillStyle='#ffdfac';cx.font='bold 30px Georgia';cx.textAlign='center'
  cx.fillText(['Punjab Sweets','ROYAL PAAN','Main St. Coffee','Chai Wala'][index],256,924)
  for(let x=8;x<510;x+=63){
    cx.fillStyle='#293238';cx.fillRect(x,936,57,82)
    cx.fillStyle='#cb854c';cx.fillRect(x+2,942,53,5)
    cx.fillStyle='#f5bd75';cx.fillRect(x+22,957,12,6)
    cx.fillStyle='#886149';cx.fillRect(x+2,989,53,19)
  }
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(.09,.04); texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: .82 });
}
const walls = ['#997969','#b99b7c','#c5b8a0','#929c94'].map(facade), roof = material('#666d68');
const roads = [], buildings = [], traffic = [], roadSegments = [], collisionGrid = new Map();
const roadGrid=new Map();let boundary=[],landmarks=[],details=null,people=[],buildingStream=null,lastDetail={x:Infinity,z:Infinity};
let vehicleType='muscle',signal='off',headlights=false,night=false,lastIndicatorClick=-1;
let worldStream=null,worldKey='',chunkOwner='';
let cameraMode='chase',orbitYaw=0,orbitPitch=.25,orbitDistance=7.5,dragging=false,onFoot=false,parked=null,jumpY=0,jumpVelocity=0,health=100,cash=0,fuel=100,missionDone=false,physicsAccumulator=0;
let ready = false, playing = false, paused = false, chase = true, muted = false, lastTime = 0, hudTimer = 0, toastTimer;
const keys = new Set(), car = { x: 0, z: 0, heading: 0, speed: 0, steer: 0, distance: 0 };
let spawn = null, nearRoad = null, nearestDistance = 0, tickNumber = 0;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3000); }
function widthFor(tags) { return ({ motorway:20,primary: 16, primary_link: 9, secondary: 13, tertiary: 11, residential: 8, unclassified: 8, living_street: 6, service: 5, pedestrian: 5, footway: 1.5, path: 1.5, cycleway: 2, steps: 1.5, track: 3 })[tags.highway] || 6; }
function addRoadSegment(segment){roadSegments.push(segment);const {a,b}=segment;for(let x=Math.floor(Math.min(a.x,b.x)/100);x<=Math.floor(Math.max(a.x,b.x)/100);x++)for(let z=Math.floor(Math.min(a.z,b.z)/100);z<=Math.floor(Math.max(a.z,b.z)/100);z++){const key=`${x},${z}`;if(!roadGrid.has(key))roadGrid.set(key,[]);roadGrid.get(key).push(segment);}}
function nearbySegments(radius=3){const found=new Set(),cx=Math.floor(car.x/100),cz=Math.floor(car.z/100);for(let x=cx-radius;x<=cx+radius;x++)for(let z=cz-radius;z<=cz+radius;z++)for(const s of roadGrid.get(`${x},${z}`)||[])found.add(s);return [...found];}
function nearbyRoads(){return [...new Set(nearbySegments(5).map(s=>s.road))];}
function drivable(tags) { return !['footway','path','cycleway','steps','pedestrian','construction','proposed'].includes(tags.highway); }
function addCollision(polygon) {
  polygon.owner=chunkOwner;
  buildings.push(polygon);
  const xs=polygon.map(p=>p.x), zs=polygon.map(p=>p.z), minX=Math.floor(Math.min(...xs)/25),maxX=Math.floor(Math.max(...xs)/25),minZ=Math.floor(Math.min(...zs)/25),maxZ=Math.floor(Math.max(...zs)/25);
  for(let x=minX;x<=maxX;x++) for(let z=minZ;z<=maxZ;z++) { const key=`${x},${z}`;if(!collisionGrid.has(key))collisionGrid.set(key,[]);collisionGrid.get(key).push(polygon); }
}
function blocked(x,z) {
  const x0=(x-45)*.715-(z+44)*.699,t=-(x-45)*.699-(z+44)*.715
  if(x0< -9.42&&x0> -26&&((t>6.55&&t<53)||(t>57&&t<123)))return true
  if(x0>10&&x0<35&&t>60&&t<75)return true
  const candidates = collisionGrid.get(`${Math.floor(x/25)},${Math.floor(z/25)}`) || [];
  return candidates.some(p => pointInPolygon(x,z,p) || pointInPolygon(x+1,z,p) || pointInPolygon(x-1,z,p) || pointInPolygon(x,z+1,p) || pointInPolygon(x,z-1,p)) || !!buildingStream?.blocked(x,z);
}
function buildChunk(data,owner) {
  chunkOwner=owner;const roadStart=roads.length,buildingStart=buildings.length;
  for (const feature of data.elements) {
    const tags=feature.tags || {}, points=(feature.geometry || []).map(geo); if(points.length<2)continue;
    if(tags.highway) {
      const width=widthFor(tags), drive=drivable(tags), road={points,width,name:tags.name || (drive?'Local street':'Park trail'),drive,tags}; roads.push(road);
      for(let i=1;i<points.length;i++) {
        const a=points[i-1],b=points[i];
        if(drive)strip(a,b,width+3.5,.005,'sidewalk',mats.sidewalk);
        strip(a,b,width,.035,drive?'road':'paths',drive?mats.road:mats.sidewalk);
        if(drive) addRoadSegment({a,b,width,road});
        const len=Math.hypot(b.x-a.x,b.z-a.z);
        if(drive && width>=8 && len>5) {
          const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
          for(const side of [-1,1]){
            const offset=width/2+.07,nx=-dz*offset*side,nz=dx*offset*side;
            strip({x:a.x+nx,z:a.z+nz},{x:b.x+nx,z:b.z+nz},.14,.046,'curbs',mats.curb);
          }
          for(let at=2;at<len-2;at+=12) { const end=Math.min(at+4,len-1); strip({x:a.x+dx*at,z:a.z+dz*at},{x:a.x+dx*end,z:a.z+dz*end},.13,.052,'yellow',mats.yellow); }
          if(width>=13)for(const offset of [-width/4,width/4])for(let at=3;at<len-2;at+=10){const nx=-dz*offset,nz=dx*offset;strip({x:a.x+dx*at+nx,z:a.z+dz*at+nz},{x:a.x+dx*Math.min(at+3,len-1)+nx,z:a.z+dz*Math.min(at+3,len-1)+nz},.1,.055,'white',mats.line);}
        }
      }
    } else if(tags.building && points.length>=4) {
      if(Math.hypot(points[0].x,points[0].z)>1600)continue;
      if(['665333483','665333484','665333485','663032457','665333486','665333487','665333488','665333489','665333490','665333491','196807035'].includes(String(feature.id))){addCollision(points);continue}
      if(/The Rose Theatre|Brampton City Hall|Peel Art Gallery|^Alderlea$/.test(tags.name||'')){addCollision(points);continue;}
      const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p.x,-p.z)));
      const levels = Number(tags['building:levels']);
      const h=clamp(parseFloat(tags.height) || (levels?levels*3.1:tags.building==='house'||tags.building==='detached'?6.3:8+(Number(feature.id)%5)*2),3,65);
      const g=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}); g.rotateX(-Math.PI/2);
      for(const group of g.groups) {
        const sub=new THREE.BufferGeometry();
        for(const name of ['position','normal','uv']) {const attribute=g.attributes[name];sub.setAttribute(name,new THREE.BufferAttribute(attribute.array.slice(group.start*attribute.itemSize,(group.start+group.count)*attribute.itemSize),attribute.itemSize));}
        if(group.materialIndex!==0){
          const p=sub.attributes.position,u=sub.attributes.uv
          for(let i=0;i<p.count;i+=6){
            const x=p.getX(i),z=p.getZ(i)
            for(let j=i;j<i+6;j++)u.setXY(j,Math.hypot(p.getX(j)-x,p.getZ(j)-z),p.getY(j))
          }
        }
        const palette=Number(feature.id)%4;addGeometry(group.materialIndex===0?'roofs':`walls${palette}`,sub,group.materialIndex===0?roof:walls[palette]);
      }
      g.dispose(); addCollision(points);
    } else if(tags.leisure==='park' && points.length>=4) {
      const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p.x,-p.z))),g=new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI/2);g.translate(0,-.03,0);addGeometry('parks',g,material('#71945b'));
    }
  }
  return {group:flushBatches(),roads:roads.slice(roadStart),buildings:buildings.slice(buildingStart)};
}
function removeChunk(record){
  scene.remove(record.group);record.group.traverse(o=>o.geometry?.dispose());
  const removedRoads=new Set(record.roads),removedBuildings=new Set(record.buildings),retained=roadSegments.filter(s=>!removedRoads.has(s.road));
  roads.splice(0,roads.length,...roads.filter(r=>!removedRoads.has(r)));buildings.splice(0,buildings.length,...buildings.filter(b=>!removedBuildings.has(b)));
  roadSegments.length=0;roadGrid.clear();for(const s of retained)addRoadSegment(s);
  for(const [key,polygons] of collisionGrid){const keep=polygons.filter(p=>!removedBuildings.has(p));if(keep.length)collisionGrid.set(key,keep);else collisionGrid.delete(key);}
}
function startCity(data){
  // Pick a real Main Street segment near downtown and start in its right lane.
  const main=roadSegments.filter(s=>s.road.name.includes('Main Street'));
  const choices=main.length?main:roadSegments;
  if(!choices.length)throw Error('The local street data contains no drivable roads.');
  let selected=choices[0],best=Infinity;
  for(const segment of choices) {const distance=nearestOnSegment(0,0,segment.a,segment.b).distance;if(distance<best){best=distance;selected=segment;}}
  let a=selected.a,b=selected.b;if(b.z>a.z)[a,b]=[b,a];
  const projection=nearestOnSegment(0,0,a,b),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
  spawn={x:projection.x-dz/len*selected.width*.23,z:projection.z+dx/len*selected.width*.23,heading:Math.atan2(dx,-dz)};
  Object.assign(car,spawn); nearRoad=selected.road;
  animateBlock=district(scene,mats.road);scene.userData.eye=camera.position;addTrees();landmarks=addLandmarks(scene,geo,data.elements);
  buildingStream=new BuildingStream(scene,ORIGIN,geo,[roof,walls[1]]);refreshLocal();buildTourMenu();
  ready=true; $('start-button').disabled=false;$('start-button').innerHTML='START CHAPTER 01 <span>↗</span>';
  $('load-status').textContent='CITYWIDE STREETS · T LANDMARK TOUR · V GARAGE';
  $('street').textContent=nearRoad.name; updateCamera(1,true); updateHud();
}
function addTrees() {
  const positions=[];
  for(let i=0;i<roads.length;i+=2) {
    const road=roads[i]; if(!road.drive)continue;
    for(let j=1;j<road.points.length;j++) {
      const a=road.points[j-1],b=road.points[j],len=Math.hypot(b.x-a.x,b.z-a.z); if(len<25)continue;
      for(let at=12;at<len;at+=22)for(const side of [-1,1]) {
        const t=at/len,offset=road.width/2+3.5,x=a.x+(b.x-a.x)*t-(b.z-a.z)/len*offset*side,z=a.z+(b.z-a.z)/len*t+(b.x-a.x)/len*offset*side;
        if(!blocked(x,z) && Math.hypot(x,z)<1400 && !roadSegments.some(s=>nearestOnSegment(x,z,s.a,s.b).distance<s.width/2+1))positions.push({x,z});
      }
    }
  }
  const count=Math.min(positions.length,400);if(!count)return;
  positions.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))
  const foliage=document.createElement('canvas');foliage.width=foliage.height=256
  const brush=foliage.getContext('2d')
  for(let i=0;i<2600;i++){
    brush.fillStyle=['#fff9cd','#d6ca97','#847251','#ede5bd'][i%4]
    brush.beginPath();brush.ellipse(Math.random()*256,Math.random()*256,6,2.9,i,0,7);brush.fill()
  }
  const leafMap=new THREE.CanvasTexture(foliage);leafMap.colorSpace=THREE.SRGBColorSpace
  const clusters=6,trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.15,.25,3.7,7),material('#514634'),count),leaves=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),material('#ffffff',{roughness:.92,map:leafMap,alphaTest:.42,side:THREE.DoubleSide}),count*clusters),matrix=new THREE.Object3D(),offsets=[[0,0,0],[-1.05,.15,0],[1.05,.12,.08],[0,.25,-1.05],[0,.2,1.05],[0,1.15,0]],shades=['#c47825','#bc982e','#91903b','#9e511c'];
  for(let i=0;i<count;i++){
    const p=positions[i],size=.82+(i%5)*.08;
    matrix.position.set(p.x,1.85,p.z);matrix.scale.set(1,1,1);matrix.updateMatrix();trunks.setMatrixAt(i,matrix.matrix);
    for(let j=0;j<clusters;j++){
      const o=offsets[j];matrix.position.set(p.x+o[0]*size,4.3+o[1]*size,p.z+o[2]*size);
      matrix.rotation.set((i+j)%3*.12,(i*7+j*3)%10,0);
      matrix.scale.set(size*(j===5?1.12:1.35),size*(j===5?1.25:1.05),size*(j===5?1.12:1.3));
      matrix.updateMatrix();const index=i*clusters+j;leaves.setMatrixAt(index,matrix.matrix);leaves.setColorAt(index,new THREE.Color(shades[(i+j*3)%shades.length]));
    }
  }
  trunks.castShadow=leaves.castShadow=true;trunks.receiveShadow=leaves.receiveShadow=true;leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;scene.add(trunks,leaves);
}
function makeCar(color, kind=0) {
  const group=new THREE.Group(),paint=material(color,{metalness:.45,roughness:.32}),length=kind===1?4.8:4.35;
  const body=box(1.83,.62,length,paint,0,.69,0,group);body.castShadow=true;
  box(1.65,.26,length*.87,paint,0,1.04,.05,group);
  const cabin=box(1.52,.65,2.08,mats.glass,0,1.37,.05,group);cabin.castShadow=true;
  box(1.57,.09,1.8,paint,0,1.73,.12,group);
  for(const side of [-1,1]){
    box(.07,.66,.13,paint,side*.77,1.4,.08,group);box(.07,.61,.14,paint,side*.77,1.4,.94,group);box(.18,.15,.35,paint,side*.98,1.2,-.73,group);
    for(const z of [-1.34,1.34]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.23,12),mats.tire);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.9,.38,z);group.add(wheel);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.245,10),mats.rim);rim.rotation.z=Math.PI/2;rim.position.copy(wheel.position);group.add(rim);
    }
    box(.48,.15,.05,mats.light,side*.59,.86,-length/2-.025,group);box(.43,.15,.05,mats.rear,side*.62,.89,length/2+.025,group);
  }
  box(1.1,.18,.06,mats.tire,0,.59,-length/2-.04,group);box(.4,.12,.04,mats.line,0,.65,length/2+.04,group);
  scene.add(group);return group;
}
let player=createVehicle('muscle');scene.add(player);
const avatar=createAvatar();avatar.visible=false;scene.add(avatar);
const clusterTexture=instrumentTexture();player.userData.instrument.material.map=clusterTexture;player.userData.instrument.material.color.set('#ffffff');
const weatherSystem=new Weather(scene,mats.road),radio=initRadio();
const police=new ArcadePolice(scene,blocked,()=>{health=100;cash=Math.max(0,cash-250);onFoot=false;reset();toast('Busted. Back at Main Street. $250 arcade penalty.');});
document.body.dataset.vehicle='muscle';document.body.classList.add('chase');
let daySky=null;loadEnvironment(scene,renderer,mats.road).then(sky=>{daySky=sky;}).catch(()=>{});
function refreshLocal(){
  if(Math.hypot(car.x-lastDetail.x,car.z-lastDetail.z)<190)return;
  disposeGroup(scene,details);for(const p of people)disposeGroup(scene,p.group);
  const local=nearbyRoads();details=createRoadDetails(scene,local,car);people=createPedestrians(scene,local,car);lastDetail={x:car.x,z:car.z};
  if(!traffic.length||traffic.every(a=>Math.hypot(a.mesh.position.x-car.x,a.mesh.position.z-car.z)>650)){for(const a of traffic)disposeGroup(scene,a.mesh);traffic.length=0;addTraffic();}
  buildingStream?.update(car);
}
function setSignal(value){signal=signal===value?'off':value;for(const id of ['left','right','hazard'])$('signal-'+id).setAttribute('aria-pressed',String(signal===id));}
function changeVehicle(type){
  if(!VEHICLES[type])return;scene.remove(player);const oldMaterials=new Set();player.traverse(o=>{o.geometry?.dispose();if(o.material)oldMaterials.add(o.material);o.dispose?.();});oldMaterials.forEach(m=>m.dispose());vehicleType=type;player=createVehicle(type,$('paint').value);scene.add(player);car.speed=0;car.steer=0;
  document.body.dataset.vehicle=type;$('vehicle-name').textContent=VEHICLES[type].name;$('dash-model').textContent=VEHICLES[type].badge;$('wheel-badge').textContent=type==='sport'?'M':'V8';
  player.userData.instrument.material.map=clusterTexture;player.userData.instrument.material.color.set('#ffffff');saveGarage();
  document.querySelectorAll('[data-vehicle]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vehicle===type)));
}
function toggleHeadlights(){headlights=!headlights;$('headlights').setAttribute('aria-pressed',String(headlights));}
function toggleNight(){night=!night;scene.background=night?new THREE.Color('#101d30'):daySky||new THREE.Color('#afcad2');scene.environmentIntensity=night?.1:.65;scene.fog.color.set(night?'#1b293a':'#b5bdba');hemisphere.intensity=night?.35:1.35;sun.intensity=night?.12:2.2;$('time-name').textContent=night?'NIGHT DRIVE':'GOLDEN HOUR';$('night').setAttribute('aria-pressed',String(night));if(night&&!headlights)toggleHeadlights();}
function openPanel(id){const panel=$(id),opening=panel.hidden;panel.hidden=!opening;if(opening){car.speed=0;keys.clear();if(playing&&!paused)pause();}}
function buildTourMenu(){
  for(const place of landmarks){const b=document.createElement('button');b.className='tour-place';b.textContent=place.name+' ↗';b.onclick=async()=>{await worldStream.neighbourhood(place.x,place.z);let best=Infinity,point=null,segment=null;for(const s of roadSegments){const p=nearestOnSegment(place.x,place.z,s.a,s.b);if(p.distance<best){best=p.distance;point=p;segment=s;}}
    const dx=segment.b.x-segment.a.x,dz=segment.b.z-segment.a.z,len=Math.hypot(dx,dz)||1;car.x=point.x-dz/len*segment.width*.23;car.z=point.z+dx/len*segment.width*.23;car.heading=Math.atan2(dx,-dz);car.speed=0;car.steer=0;keys.clear();findRoad();refreshLocal();updateCamera(1,true);$('tour-panel').hidden=true;toast(`Near ${place.name}. Model and pin locations are approximate.`);};$('tour-list').append(b);}
}
function addTraffic() {
  const candidates=nearbyRoads().filter(r=>r.drive&&r.width>=8&&r.points.reduce((n,p,i)=>i?n+Math.hypot(p.x-r.points[i-1].x,p.z-r.points[i-1].z):0,0)>45&&r.points.some(p=>Math.hypot(p.x-car.x,p.z-car.z)<650));
  candidates.sort((a,b)=>Math.min(...a.points.map(p=>Math.hypot(p.x-car.x,p.z-car.z)))-Math.min(...b.points.map(p=>Math.hypot(p.x-car.x,p.z-car.z))));
  const colors=['#e7e4d8','#434c55','#607b89','#a04435','#c5baa1','#d2d2c9','#293e43'];
  for(let i=0;i<Math.min(24,candidates.length);i++){
    const road=candidates[i],points=i%2?[...road.points].reverse():road.points;
    traffic.push({mesh:makeCar(colors[i%colors.length],i%5===0?1:0),points,width:road.width,segment:0,t:.1+(i%7)*.11,speed:6+(i%5)*1.1,stopped:0});
  }
}
function updateTraffic(dt) {
  for(const agent of traffic) {
    let a=agent.points[agent.segment],b=agent.points[agent.segment+1];
    if(!b)continue;
    const len=Math.hypot(b.x-a.x,b.z-a.z)||.001,dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
    let x=a.x+(b.x-a.x)*agent.t-dz*agent.width*.23,z=a.z+(b.z-a.z)*agent.t+dx*agent.width*.23;
    const dist=Math.hypot(x-car.x,z-car.z),ahead=(car.x-x)*dx+(car.z-z)*dz;
    const wait=dist<10&&ahead>0;
    agent.t+=(wait?0:agent.speed)*dt/len;
    if(agent.t>=1){agent.t=0;agent.segment++;if(agent.segment>=agent.points.length-1){agent.points.reverse();agent.segment=0;}}
    agent.mesh.position.set(x,0,z);agent.mesh.rotation.y=Math.atan2(-dx,-dz);
    if(playing&&!paused&&!onFoot&&dist<2.4&&Math.abs(car.speed)>1){health=Math.max(0,health-Math.abs(car.speed)*.5);police.offense(car);car.speed*=-.18;car.x-=Math.sin(car.heading)*1.2;car.z+=Math.cos(car.heading)*1.2;crashSound();toast('Collision. Vehicle health reduced.');}
  }
}
// Synthesised engine + filtered road noise; created only after a user gesture.
let audio=null;
async function startAudio() {
  try {
    if(!audio){
      const context=new (window.AudioContext||window.webkitAudioContext)(),master=context.createGain();master.gain.value=.24;master.connect(context.destination);
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=450;filter.Q.value=.6;filter.connect(master);
      const engineGain=context.createGain();engineGain.gain.value=.12;engineGain.connect(filter);
      const engine=context.createOscillator(),harmonic=context.createOscillator();engine.type='sawtooth';harmonic.type='triangle';engine.frequency.value=35;harmonic.frequency.value=70;engine.connect(engineGain);harmonic.connect(engineGain);engine.start();harmonic.start();
      const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const noise=context.createBufferSource();noise.buffer=buffer;noise.loop=true;const noiseFilter=context.createBiquadFilter();noiseFilter.type='lowpass';noiseFilter.frequency.value=900;const roadGain=context.createGain();roadGain.gain.value=0;noise.connect(noiseFilter);noiseFilter.connect(roadGain);roadGain.connect(master);noise.start();
      audio={context,master,filter,engine,harmonic,engineGain,roadGain};
    }
    await audio.context.resume();
  }catch {toast('Audio is unavailable in this browser. You can still drive.');}
}
function updateAudio() {
  if(!audio)return; const {context,master,engine,harmonic,filter,engineGain,roadGain}=audio,t=context.currentTime,active=playing&&!paused&&!muted;
  master.gain.setTargetAtTime(active?.24:0,t,.06);
  const beat=Math.floor(performance.now()/450);if(signal!=='off'&&active&&beat!==lastIndicatorClick){lastIndicatorClick=beat;const click=context.createOscillator(),gain=context.createGain();click.type='square';click.frequency.value=beat%2?750:1050;gain.gain.setValueAtTime(.12,t);gain.gain.exponentialRampToValueAtTime(.001,t+.035);click.connect(gain);gain.connect(master);click.start();click.stop(t+.04);}
  const speed=Math.abs(car.speed),rpm=(34+speed*3.8+(keys.has('w')?12:0))*VEHICLES[vehicleType].engine;
  engine.frequency.setTargetAtTime(rpm,t,.09);harmonic.frequency.setTargetAtTime(rpm*2.01,t,.09);filter.frequency.setTargetAtTime(220+speed*35,t,.1);engineGain.gain.setTargetAtTime(.10+speed*.003,t,.08);roadGain.gain.setTargetAtTime(speed*.0025+Math.abs(car.steer)*speed*.001,t,.1);
}
function horn() {
  if(!audio||muted||!playing||paused)return;const c=audio.context,g=c.createGain();g.connect(audio.master);g.gain.setValueAtTime(.35,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.45);
  for(const hz of [349,440]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=hz;o.connect(g);o.start();o.stop(c.currentTime+.46);}
}
let lastCrash=0;
function crashSound(){if(performance.now()-lastCrash<700)return;lastCrash=performance.now();if(!audio||muted)return;const c=audio.context,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(100,c.currentTime);o.frequency.exponentialRampToValueAtTime(25,c.currentTime+.15);g.gain.setValueAtTime(.7,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.2);o.connect(g);g.connect(audio.master);o.start();o.stop(c.currentTime+.21);}
function findRoad(){
  let best=Infinity,found=null;
  const nearby=nearbySegments(2);
  for(const s of nearby.length?nearby:roadSegments){const d=nearestOnSegment(car.x,car.z,s.a,s.b).distance-s.width/2;if(d<best){best=d;found=s.road;}}
  nearRoad=found;nearestDistance=best;
}
function simulate(dt){
  if(!playing||paused||!ready)return;
  if(onFoot){const forward=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),side=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),heading=car.heading+orbitYaw,speed=keys.has('shift')?5.2:2.6;const nx=car.x+(Math.sin(heading)*forward+Math.cos(heading)*side)*speed*dt,nz=car.z+(-Math.cos(heading)*forward+Math.sin(heading)*side)*speed*dt;if(!blocked(nx,nz)&&pointInPolygon(nx,nz,boundary)){car.x=nx;car.z=nz;}jumpVelocity-=9.8*dt;jumpY=Math.max(0,jumpY+jumpVelocity*dt);if(!jumpY)jumpVelocity=0;avatar.position.set(car.x,jumpY+.076,car.z);avatar.rotation.y=-heading;avatar.userData.limbs.forEach((limb,i)=>{limb.rotation.x=(forward||side)?Math.sin(performance.now()*.009+(i===1||i===2?Math.PI:0))*.4:0;});return;}
  if(++tickNumber%5===0)findRoad();
  const oldX=car.x,oldZ=car.z,oldDistance=car.distance;
  stepVehicle(car,{forward:keys.has('w')||keys.has('arrowup'),reverse:keys.has('s')||keys.has('arrowdown'),left:keys.has('a')||keys.has('arrowleft'),right:keys.has('d')||keys.has('arrowright'),brake:keys.has(' '),boost:keys.has('shift')},dt,nearestDistance<2,VEHICLES[vehicleType]);
  if(boundary.length&&!pointInPolygon(car.x,car.z,boundary)){car.x=oldX;car.z=oldZ;car.distance=oldDistance;car.speed*=-.15;toast('Brampton city boundary. Turn back to explore the city.');}
  if(blocked(car.x,car.z)){health=Math.max(0,health-Math.abs(car.speed)*.12);car.x=oldX;car.z=oldZ;car.distance=oldDistance;car.speed*=-.15;crashSound();}
  fuel=Math.max(0,fuel-Math.abs(car.speed)*dt/1800);if(!fuel)car.speed*=.97;
}
const cameraGoal=new THREE.Vector3(),lookGoal=new THREE.Vector3();
function updateCamera(dt,snap=false){
  const sin=Math.sin(car.heading),cos=Math.cos(car.heading),heading=car.heading+orbitYaw;
  const vehiclePosition=onFoot?parked:car;player.position.set(vehiclePosition.x,0,vehiclePosition.z);player.rotation.y=-vehiclePosition.heading;player.visible=!cityOnly;
  const interiorView=cameraMode==='cockpit'&&!onFoot;player.traverse(o=>{if(o.isMesh)o.visible=!interiorView||o.userData.interior||o.userData.hood;});
  $('game').classList.toggle('walking',onFoot);chase=!interiorView;
  if(cityOnly&&onFoot){
   cameraGoal.set(car.x,1.68+jumpY,car.z);lookGoal.set(car.x+Math.sin(heading)*5,1.65+jumpY+(orbitPitch-.25)*5,car.z-Math.cos(heading)*5)
  }else if(onFoot){cameraGoal.set(car.x-Math.sin(heading)*1.74+.34*Math.cos(heading),1.67+jumpY,car.z+Math.cos(heading)*1.74+.34*Math.sin(heading));lookGoal.set(car.x+Math.sin(heading)*5+.34*Math.cos(heading),1.39+jumpY,car.z-Math.cos(heading)*5+.34*Math.sin(heading));}
  else if(cameraMode==='cockpit'){cameraGoal.set(car.x+sin*.22-cos*.38,1.25,car.z-cos*.22-sin*.38);lookGoal.set(car.x+Math.sin(heading)*35,1.24,car.z-Math.cos(heading)*35);}
  else if(cameraMode==='hood'){cameraGoal.set(car.x+sin*1.7,1.14,car.z-cos*1.7);lookGoal.set(car.x+Math.sin(heading)*40,1.15,car.z-Math.cos(heading)*40);}
  else if(cameraMode==='bumper'){cameraGoal.set(car.x+sin*2.65,.52,car.z-cos*2.65);lookGoal.set(car.x+sin*35,.60,car.z-cos*35);}
  else if(cameraMode==='rear'){cameraGoal.set(car.x-sin*2.7,1.2,car.z+cos*2.7);lookGoal.set(car.x-sin*30,1.2,car.z+cos*30);}
  else{const yaw=cameraMode==='cinematic'?car.heading+1.15:heading;let distance=cameraMode==='orbit'?orbitDistance:5.8;while(distance>2.5&&blocked(car.x-Math.sin(yaw)*distance,car.z+Math.cos(yaw)*distance))distance*=.8;cameraGoal.set(car.x-Math.sin(yaw)*distance,1.45+distance*Math.sin(orbitPitch),car.z+Math.cos(yaw)*distance);lookGoal.set(car.x+sin*2.6,.95,car.z-cos*2.6);}
  camera.position.lerp(cameraGoal,snap?1:1-Math.exp(-dt*(chase?7:24)));camera.lookAt(lookGoal);
  camera.fov+=((onFoot?(cityOnly?63:46):58)+Math.abs(car.speed)*.10-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix();
  sun.position.set(car.x+40,92,car.z-100);sun.target.position.set(car.x,0,car.z);sun.target.updateMatrixWorld();
  $('wheel').style.transform=`rotate(${car.steer*130}deg)`;
}
let stage=0,target,route,run=0,hits=0,swing=0,clock=0
function actor(color){
 const a=createAvatar(false)
 a.children[4].material=new THREE.MeshStandardMaterial({color})
 a.visible=false;scene.add(a);return a
}
const witness=actor('#e09b28'),double=actor('#a11224')
const beacon=new THREE.Mesh(new THREE.OctahedronGeometry(.27),new THREE.MeshBasicMaterial({color:0xffcc42}))
beacon.visible=false;scene.add(beacon)
function beginStory(){
 Object.assign(car,spawn,{speed:0,steer:0})
 parked={...spawn};onFoot=true;avatar.visible=true;orbitYaw=0;cameraMode='chase'
 route=t=>street(-8.42,14+t);car.heading=-.774407
 parked={...street(-5.07,20.9),heading:Math.PI-.774407}
 Object.assign(car,route(0));avatar.position.set(car.x,0,car.z);avatar.rotation.y=-car.heading
 target=route(9);witness.position.set(target.x,0,target.z);witness.visible=beacon.visible=true
 double.visible=false;stage=run=hits=swing=clock=0;missionDone=false;health=100
 $('view-name').textContent='ON FOOT';updateCamera(1,true);updateCase()
}
function distanceToActor(){return Math.hypot(car.x-target.x,car.z-target.z)}
function interact(){
 if(!playing||paused||!onFoot||missionDone||!target)return
 if(!stage&&distanceToActor()<3){
  stage=1;run=16;target=route(run);double.visible=true
  toast('Simran: He used your ID. Red shirt, straight ahead!')
 }else if(stage===2&&swing<=0&&distanceToActor()<2.5){
  swing=.42;hits++
  if(hits===4){
   missionDone=true;cash+=500;beacon.visible=false;double.rotation.x=-1.48;double.position.y=.2
   $('mission-title').textContent='Identity recovered'
   $('mission-subtitle').textContent='Chapter complete · +$500 · Free roam'
   toast('You found your ID and a second set of plates.')
  }
 }
}
function storyStep(dt){
 if(!target||paused||!playing||missionDone)return
 const npc=stage?double:witness
 if(stage===1){
  run=Math.min(47,run+dt*3.25);target=route(run)
  if(distanceToActor()<2.4||run>=47)stage=2
 }
 npc.position.set(target.x,.08,target.z)
 npc.rotation.y=stage===1?-car.heading:Math.atan2(target.x-car.x,target.z-car.z)
 npc.userData.limbs.forEach((o,i)=>o.rotation.x=stage===1?Math.sin(run*3+(i===1||i===2?Math.PI:0))*.6:0)
 if(stage===2&&onFoot&&distanceToActor()<2.6){
  clock+=dt
  if(clock>1)double.userData.limbs[1].rotation.x=1.45
  if(clock>1.4){
   clock=0;health-=20;toast('Hit! Step back when he raises his arm.')
   if(health<=0){beginStory();toast('Try again · Meet Simran');return}
  }
 }
 swing=Math.max(0,swing-dt)
 if(swing>0)avatar.userData.limbs[hits%2?1:3].rotation.x=1.6*Math.sin(swing/.42*Math.PI)
 beacon.position.set(target.x,2.55+.1*Math.sin(performance.now()/250),target.z);beacon.rotation.y+=dt*2
}
function updateCase(){
 if(!target||missionDone)return
 const d=distanceToActor()
 $('mission-title').textContent=['Find Simran','Chase the impostor','Face the impostor'][stage]
 $('mission-subtitle').textContent=Math.ceil(d)+' m · '+(!onFoot?'Stop and press F':!stage?(d<3?'E · Talk':'Walk to the gold marker'):stage===1?'Shift + W · Sprint':d<2.5?'J · Strike   '+hits+'/4':'Get closer')
}
function updateHud(){
  const speed=Math.abs(car.speed);$('speed').textContent=Math.round(speed*3.6);$('gear').textContent=speed<.2?'N':car.speed<0?'R':String(Math.min(5,1+Math.floor(speed/7)));
  $('health-value').textContent=Math.round(health);$('fuel-value').textContent=Math.round(fuel)+'%';$('cash-value').textContent='$'+cash.toLocaleString();$('wanted').textContent='★'.repeat(police.wanted)+'☆'.repeat(5-police.wanted);
  drawInstruments(clusterTexture,speed*3.6,car.speed<0?'R':onFoot?'—':'D',900+(speed%8)*650);
  $('now-playing').textContent=radio.audio.paused?'R · Local music':radio.title;
  updateCase();
  $('cluster-speed').textContent=Math.round(speed*3.6);$('cluster-gear').textContent=speed<.2?'N':car.speed<0?'R':'D';$('tach-needle').style.transform=`rotate(${-115+(speed%8)*25}deg)`;
  const blink=signal!=='off'&&Math.floor(performance.now()/450)%2===0;for(const side of ['left','right'])$('dash-'+side).classList.toggle('lit',blink&&(signal===side||signal==='hazard'));
  $('dash-lights').classList.toggle('lit',headlights);$('city-loading').textContent=buildingStream?.failed?'CITY STREETS / SOME BUILDINGS OFFLINE':buildingStream?.busy?'CITY STREETS / LOADING BUILDINGS':'CITYWIDE / BRAMPTON';
  $('drive-state').textContent=paused?'PAUSED':!playing?'READY WHEN YOU ARE':keys.has(' ')?'BRAKING':nearestDistance>2?'OFF ROAD':speed<.2?'IDLE':keys.has('shift')?'ACCELERATING':'CRUISING';
  $('trip').textContent=`${(car.distance/1000).toFixed(2)} KM`;$('street').textContent=nearRoad?.name||'Downtown Brampton';
  const rpm=2+Math.round((speed%7)*1.2)+(keys.has('w')?2:0);[...$('rpm-bars').children].forEach((bar,i)=>{bar.classList.toggle('on',i<rpm);bar.classList.toggle('hot',i>=10&&i<rpm);});drawMini();
}
for(let i=0;i<13;i++)$('rpm-bars').append(document.createElement('i'));
function drawMini(){
  const canvas=$('minimap'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,scale=.30;
  c.fillStyle='#283a34';c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-car.x,-car.z);
  c.lineCap='round';c.strokeStyle='#9ba996';
  for(const road of nearbyRoads()){if(!road.drive)continue;c.lineWidth=road.width+1;c.beginPath();road.points.forEach((p,i)=>i?c.lineTo(p.x,p.z):c.moveTo(p.x,p.z));c.stroke();}
  c.fillStyle='#e7b56d';for(const place of landmarks){c.beginPath();c.arc(place.x,place.z,12,0,Math.PI*2);c.fill();}
  c.fillStyle='#cad7be';for(const a of traffic)c.fillRect(a.mesh.position.x-3,a.mesh.position.z-3,6,6);
  if(target&&!missionDone){
    const x=target.x-car.x,z=target.z-car.z,k=Math.max(1,Math.abs(x)/355,Math.abs(z)/224)
    c.fillStyle='#ffcb39';c.strokeStyle='#241d17';c.lineWidth=5;c.beginPath();c.arc(car.x+x/k,car.z+z/k,17,0,7);c.fill();c.stroke()
  }
  c.translate(car.x,car.z);c.rotate(car.heading);c.fillStyle='#d6ef94';c.shadowColor='#d6ef94';c.shadowBlur=10;c.beginPath();c.moveTo(0,-15);c.lineTo(9,11);c.lineTo(0,7);c.lineTo(-9,11);c.closePath();c.fill();c.restore();
}
function toggleCamera(){const modes=['chase','cockpit','hood','bumper','cinematic','orbit','rear'];cameraMode=modes[(modes.indexOf(cameraMode)+1)%modes.length];orbitYaw=0;$('view-name').textContent=cameraMode.toUpperCase();updateCamera(1,true);}
function enterExit(){if(!playing||paused)return;if(!onFoot){if(Math.abs(car.speed)>1){toast('Stop the car before getting out.');return;}parked={x:car.x,z:car.z,heading:car.heading};const nx=car.x-Math.cos(car.heading)*1.6,nz=car.z-Math.sin(car.heading)*1.6;if(blocked(nx,nz)){toast('The door is blocked. Park somewhere clear.');return;}car.x=nx;car.z=nz;onFoot=true;avatar.visible=true;cameraMode='chase';}else{if(Math.hypot(car.x-parked.x,car.z-parked.z)>4){toast('Get closer to your parked car.');return;}Object.assign(car,parked,{speed:0,steer:0});onFoot=false;avatar.visible=false;}$('view-name').textContent=onFoot?'ON FOOT':cameraMode.toUpperCase();}
function saveGarage(){try{localStorage.setItem('brampton-garage-v2',JSON.stringify({type:vehicleType,paint:$('paint').value}));}catch{}}
function reset(){if(!ready)return;if(playing&&!missionDone){beginStory();return}onFoot=false;avatar.visible=false;jumpY=jumpVelocity=orbitYaw=0;Object.assign(car,spawn,{speed:0,steer:0});keys.clear();findRoad();refreshLocal();updateCamera(1,true);toast('Back on Main Street.');}
function pause(){if(!playing)return;paused=!paused;keys.clear();car.speed=0;document.body.classList.toggle('paused',paused);$('pause').innerHTML=paused?'RESUME <kbd>P</kbd>':'PAUSE <kbd>P</kbd>';toast(paused?'Paused. Press P or Resume to continue.':'Back on the road.');updateAudio();}
$('start-button').onclick=async()=>{if(!ready)return;playing=true;document.body.classList.add('playing');$('start-button').blur();beginStory();await startAudio();$('toast').classList.remove('visible');};
$('camera').onclick=()=>{toggleCamera();$('camera').blur();};$('reset').onclick=()=>{reset();$('reset').blur();};$('pause').onclick=()=>{pause();$('pause').blur();};
$('sound').onclick=async()=>{muted=!muted;$('sound').blur();$('sound').setAttribute('aria-pressed',String(!muted));$('sound').querySelector('small').textContent=muted?'MUTED':'SOUND';if(!muted&&playing)await startAudio();updateAudio();};
for(const side of ['left','right','hazard'])$('signal-'+side).onclick=()=>{setSignal(side);$('signal-'+side).blur();};
$('headlights').onclick=()=>{toggleHeadlights();$('headlights').blur();};$('night').onclick=()=>{toggleNight();$('night').blur();};
$('garage').onclick=()=>{openPanel('garage-panel');$('garage').blur();};$('tour').onclick=()=>{openPanel('tour-panel');$('tour').blur();};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{$(b.dataset.close).hidden=true;});
document.querySelectorAll('[data-vehicle]').forEach(b=>b.onclick=()=>changeVehicle(b.dataset.vehicle));
$('paint').oninput=()=>{player.userData.paint.color.set($('paint').value);$('cockpit').style.setProperty('--paint',$('paint').value);};
$('paint').addEventListener('change',saveGarage);
$('radio').onclick=()=>openPanel('radio-panel');$('full-map').onclick=()=>openMap();$('exit-car').onclick=enterExit;
$('weather-select').onchange=()=>{weatherSystem.set($('weather-select').value);scene.fog.far=weatherSystem.mode==='fog'?150:weatherSystem.mode==='rain'?440:720;scene.fog.near=weatherSystem.mode==='fog'?15:100;};
$('sandbox').onchange=()=>{police.enabled=!$('sandbox').checked;if(!police.enabled)police.clear();};
$('repair').onclick=()=>{health=100;fuel=100;toast('Vehicle repaired and refuelled.');};
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button!==0||!ready)return;dragging=true;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;orbitYaw-=e.movementX*.005;orbitPitch=clamp(orbitPitch+e.movementY*.004,.05,.85);if(!onFoot&&cameraMode==='chase')cameraMode='orbit';});
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();orbitDistance=clamp(orbitDistance+e.deltaY*.01,3,15);if(cameraMode==='chase')cameraMode='orbit';},{passive:false});
let mapData=null;
async function openMap(){openPanel('map-panel');if($('map-panel').hidden)return;try{if(!mapData)mapData=await loadJSON('./data/city-roads.json');const canvas=$('full-map-canvas'),c=canvas.getContext('2d'),points=boundary,xmin=Math.min(...points.map(p=>p.x)),xmax=Math.max(...points.map(p=>p.x)),zmin=Math.min(...points.map(p=>p.z)),zmax=Math.max(...points.map(p=>p.z)),scale=Math.min((canvas.width-60)/(xmax-xmin),(canvas.height-60)/(zmax-zmin));c.fillStyle='#10191e';c.fillRect(0,0,canvas.width,canvas.height);c.save();c.translate(canvas.width/2,canvas.height/2);c.scale(scale,scale);c.translate(-(xmin+xmax)/2,-(zmin+zmax)/2);c.strokeStyle='#455c64';c.lineWidth=1/scale;for(const f of mapData.features)for(const path of f.geometry.paths){c.beginPath();path.map(p=>geo({lon:p[0],lat:p[1]})).forEach((p,i)=>i?c.lineTo(p.x,p.z):c.moveTo(p.x,p.z));c.stroke();}c.strokeStyle='#e9c17b';c.lineWidth=2/scale;c.beginPath();boundary.forEach((p,i)=>i?c.lineTo(p.x,p.z):c.moveTo(p.x,p.z));c.closePath();c.stroke();c.fillStyle='#ffffff';c.beginPath();c.arc(car.x,car.z,7/scale,0,Math.PI*2);c.fill();c.restore();}catch(e){toast(e.message);}}
const movement=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift'];
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select'))return;
  const k=e.key.toLowerCase();if(k===' '&&e.target.closest('button,a'))return;
  if(movement.includes(k)){e.preventDefault();keys.add(k);}
  if(e.repeat)return;
  if(onFoot&&(k==='e'||k==='j')){if((k==='e'&&!stage)||(k==='j'&&stage===2))interact();return;}if(cityOnly){if(k==='backspace'){e.preventDefault();Object.assign(car,street(-1.6,-3),{heading:-.774407});orbitYaw=0;orbitPitch=.25}return}if(k==='c')toggleCamera();if(k==='backspace'){e.preventDefault();reset();}if(k==='h')horn();if(k==='p')pause();if(k==='escape'){const panel=[...document.querySelectorAll('.panel')].find(p=>!p.hidden);if(panel)panel.hidden=true;else pause();}if(k==='m')openMap();if(k==='r')openPanel('radio-panel');if(k==='z')$('sound').click();if(k==='f')enterExit();if(k===' '&&onFoot&&!jumpY)jumpVelocity=4;
  if(k==='q')setSignal('left');if(k==='e')setSignal('right');if(k==='x')setSignal('hazard');if(k==='l')toggleHeadlights();if(k==='n')toggleNight();if(k==='v'||k==='g')openPanel('garage-panel');if(k==='t')openPanel('tour-panel');
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();if(!cityOnly&&playing&&!paused)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused)pause();});
document.querySelectorAll('[data-key]').forEach(button=>{button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.key);});['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,()=>keys.delete(button.dataset.key)));});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));});
async function init(){
  $('load-status').textContent='Reading the district manifest...';
  const manifest=await loadJSON('./data/world/manifest.json');boundary=manifest.boundary.map(p=>geo({lon:p[0],lat:p[1]}));
  worldStream=new WorldStream(manifest,buildChunk,removeChunk,error=>toast(error.message));
  $('load-status').textContent='Loading Main Street roads and buildings...';
  await Promise.all([worldStream.load(-1,-1),worldStream.load(0,-1)]);await worldStream.neighbourhood(47,-46,true);
  const landmarkData=await loadJSON('./data/landmark-footprints.json');
  startCity(landmarkData);worldKey=Math.floor(car.x/600)+'_'+Math.floor(car.z/600);
  try{const saved=JSON.parse(localStorage.getItem('brampton-garage-v2'));if(saved&&VEHICLES[saved.type]){$('paint').value=saved.type==='muscle'&&saved.paint==='#69818a'?VEHICLES.muscle.color:saved.paint;changeVehicle(saved.type);}}catch{}
  document.body.classList.add('world-ready')
  if(cityOnly){
   document.body.classList.add('playing','city-only');playing=true;onFoot=true;parked={...street(-5.07,location.search.includes("shops")?44.5:20.9),heading:Math.PI-.774407}
   Object.assign(car,location.search.includes("shops")?street(-8.02,37.2):street(-1.6,-3),{heading:location.search.includes("shops")?-.76:-.774407});updateCamera(1,true)
   muted=true;police.enabled=false
  }
}
function frame(time){
  const dt=lastTime?Math.min((time-lastTime)/1000,.05):0;lastTime=time;
  physicsAccumulator=Math.min(physicsAccumulator+dt,.1);while(physicsAccumulator>=1/60){simulate(1/60);physicsAccumulator-=1/60;}
  if(ready){const nextWorld=Math.floor(car.x/600)+'_'+Math.floor(car.z/600);if(nextWorld!==worldKey){worldKey=nextWorld;worldStream.neighbourhood(car.x,car.z).catch(e=>toast(e.message));}if(!paused){if(!cityOnly)animateBlock(dt,time/1000);else animateBlock(0,-1);storyStep(dt);if(cityOnly)traffic.forEach(a=>a.mesh.visible=false);else updateTraffic(dt);if(cityOnly)people.forEach(p=>p.group.visible=false);else updatePedestrians(people,dt,time/1000,car);if(playing)police.update(dt,car,time/1000);weatherSystem.update(dt,car);}refreshLocal();updateCamera(dt);updateVehicle(player,{time:time/1000,speed:onFoot?0:car.speed,steer:car.steer,braking:keys.has(' ')||keys.has('s'),headlights,signal,blink:signal!=='off'},dt);if(time-hudTimer>100){updateHud();hudTimer=time;}}
  updateAudio();renderer.render(scene,camera);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__BRAMPTON__={snapshot:()=>({ready,playing,paused,cameraMode,onFoot,speed:car.speed,position:{x:car.x,z:car.z},health,wanted:police.wanted,roads:roads.length,buildings:buildings.length,chunks:worldStream?.loaded.size||0,triangles:renderer.info?.render.triangles,drawCalls:renderer.info?.render.calls,weather:weatherSystem.mode,radioPaused:radio.audio.paused,signal,headlights})};
const bootTimer=setTimeout(()=>{if(!ready){$('error').hidden=false;$('error-message').textContent='The district did not load within 20 seconds. Check the local server and retry.';}},20000);
init().then(()=>clearTimeout(bootTimer)).catch(error=>{clearTimeout(bootTimer);
  $('error').hidden=false;$('error-message').textContent=error.message;console.error(error);
});


