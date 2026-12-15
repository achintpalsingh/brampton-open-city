import fs from 'node:fs';
import { tileURL, TILE } from '../city-stream.mjs';
const origin={lat:43.6855,lon:-79.7605};
const places=[[43.7294,-79.7227],[43.7238,-79.7755],[43.7525,-79.7928],[43.7552,-79.7316],[43.655,-79.735],[43.70,-79.82]];
fs.mkdirSync('data/buildings',{recursive:true});
for(const [lat,lon] of places){const x=Math.floor((lon-origin.lon)*111320*Math.cos(origin.lat*Math.PI/180)/TILE),z=Math.floor(-(lat-origin.lat)*111320/TILE);for(const dx of [0,-1]){
const response=await fetch(tileURL(x+dx,z,origin));if(!response.ok)throw Error(response.status);const data=await response.json();if(data.error||data.exceededTransferLimit)throw Error(JSON.stringify(data.error||'Tile exceeds limit'));fs.writeFileSync(`data/buildings/${x+dx}_${z}.json`,JSON.stringify(data));console.log(`${x+dx}_${z}: ${data.features.length} buildings`);
}}
