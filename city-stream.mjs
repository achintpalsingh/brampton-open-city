import * as THREE from './vendor/three.module.js';
import { pointInPolygon } from './driving.mjs';
const SERVICE='https://services3.arcgis.com/rl7ACuZkiFsmDA2g/ArcGIS/rest/services/Building_Footprints/FeatureServer/0/query';
export const TILE=500;
export function tileURL(x,z,origin){
  const longitude=111320*Math.cos(origin.lat*Math.PI/180),xmin=origin.lon+x*TILE/longitude,xmax=origin.lon+(x+1)*TILE/longitude,ymin=origin.lat-(z+1)*TILE/111320,ymax=origin.lat-z*TILE/111320;
  return SERVICE+'?'+new URLSearchParams({f:'json',where:'1=1',geometry:`${xmin},${ymin},${xmax},${ymax}`,geometryType:'esriGeometryEnvelope',inSR:'4326',spatialRel:'esriSpatialRelIntersects',outSR:'4326',outFields:'OBJECTID',resultRecordCount:'2000',geometryPrecision:'6'});
}
export class BuildingStream {
  constructor(scene,origin,geo,materials){this.scene=scene;this.origin=origin;this.geo=geo;this.materials=materials;this.tiles=new Map();this.queue=[];this.busy=false;this.last='';this.failed=false;}
  update(car){
    const x=Math.floor(car.x/TILE),z=Math.floor(car.z/TILE),key=`${x}_${z}`;if(key===this.last)return;this.last=key;
    // Discard distant GPU resources; keep nearby chunks plus a modest cache.
    for(const [id,tile] of this.tiles)if(Math.abs(tile.x-x)>3||Math.abs(tile.z-z)>3){if(tile.group){this.scene.remove(tile.group);tile.group.traverse(o=>o.geometry?.dispose());}this.tiles.delete(id);}
    for(const pending of this.queue)this.tiles.delete(pending.id);this.queue=[];
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const tx=x+dx,tz=z+dz,id=`${tx}_${tz}`;if(!this.tiles.has(id)){this.tiles.set(id,{x:tx,z:tz});this.queue.push({x:tx,z:tz,id});}}
    this.queue.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));this.pump();
  }
  async pump(){
    if(this.busy)return;this.busy=true;
    while(this.queue.length){
      const tile=this.queue.shift();if(!this.tiles.has(tile.id))continue;
      try{
        const scale=111320*Math.cos(this.origin.lat*Math.PI/180),west=this.origin.lon+tile.x*TILE/scale,east=this.origin.lon+(tile.x+1)*TILE/scale,north=this.origin.lat-tile.z*TILE/111320,south=this.origin.lat-(tile.z+1)*TILE/111320;
        if(west>-79.773&&east<-79.747&&south>43.677&&north<43.696){this.tiles.get(tile.id).group=new THREE.Group();continue;}
        const local=new Set(['6_-10','5_-10','-3_-9','-4_-9','-6_-15','-7_-15','4_-16','3_-16','4_6','3_6','-10_-4','-11_-4']);
        const response=await fetch(local.has(tile.id)?`./data/buildings/${tile.id}.json`:tileURL(tile.x,tile.z,this.origin),{signal:AbortSignal.timeout(18000)});
        if(!response.ok)throw Error('Building service unavailable');const data=await response.json();if(data.error||data.exceededTransferLimit)throw Error('Incomplete building tile');
        if(!this.tiles.has(tile.id))continue;
        const group=this.createTile(data.features||[],tile.x,tile.z);this.scene.add(group);this.tiles.get(tile.id).group=group;this.failed=false;
      }catch{this.failed=true;const record=this.tiles.get(tile.id);if(record)record.failed=true;}
    }
    this.busy=false;
  }
  blocked(x,z){const key=`${Math.floor(x/25)},${Math.floor(z/25)}`;for(const tile of this.tiles.values())for(const p of tile.group?.userData.grid?.get(key)||[])if(pointInPolygon(x,z,p)||pointInPolygon(x+1,z,p)||pointInPolygon(x-1,z,p))return true;return false;}
  createTile(features,tx,tz){
    const group=new THREE.Group(),positions=[[],[]],uvs=[[],[]],grid=new Map();group.userData.grid=grid;
    for(const f of features){
      const ring=f.geometry?.rings?.[0];if(!ring||ring.length<4)continue;
      const points=ring.map(p=>this.geo({lon:p[0],lat:p[1]})),centroid={x:points.reduce((n,p)=>n+p.x,0)/points.length,z:points.reduce((n,p)=>n+p.z,0)/points.length};
      if(Math.floor(centroid.x/TILE)!==tx||Math.floor(centroid.z/TILE)!==tz)continue;
      // Preserve the separately modelled downtown OSM buildings.
      if(ring.every(p=>p[0]>-79.773&&p[0]<-79.747&&p[1]>43.677&&p[1]<43.696))continue;
      const area=Math.abs(points.reduce((n,p,i)=>{const q=points[(i+1)%points.length];return n+p.x*q.z-q.x*p.z;},0))/2;
      if(area<12)continue;
      const xs=points.map(p=>p.x),zs=points.map(p=>p.z);for(let x=Math.floor(Math.min(...xs)/25);x<=Math.floor(Math.max(...xs)/25);x++)for(let z=Math.floor(Math.min(...zs)/25);z<=Math.floor(Math.max(...zs)/25);z++){const key=`${x},${z}`;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(points);}
      const height=area<180?6.2:area<600?9:13;
      const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(p.x,-p.z))),g=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});g.rotateX(-Math.PI/2);
      for(const section of g.groups){const index=section.materialIndex===0?0:1;positions[index].push(g.attributes.position.array.slice(section.start*3,(section.start+section.count)*3));uvs[index].push(g.attributes.uv.array.slice(section.start*2,(section.start+section.count)*2));}
      g.dispose();
    }
    for(let i=0;i<2;i++){
      const count=positions[i].reduce((n,a)=>n+a.length,0);if(!count)continue;const p=new Float32Array(count),uv=new Float32Array(count/3*2);let at=0,u=0;
      positions[i].forEach((a,j)=>{p.set(a,at);uv.set(uvs[i][j],u);at+=a.length;u+=uvs[i][j].length;});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,this.materials[i]);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    return group;
  }
}
