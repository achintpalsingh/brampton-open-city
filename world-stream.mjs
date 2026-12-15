export async function loadJSON(url,timeout=12000){
  const response=await fetch(url,{signal:AbortSignal.timeout(timeout)});if(!response.ok)throw Error(`City data unavailable (${response.status}): ${url}`);try{return await response.json();}catch{throw Error(`City data is not valid JSON: ${url}`);}
}
export class WorldStream{
  constructor(manifest,build,remove,onError){this.size=manifest.size;this.available=new Set(manifest.tiles);this.build=build;this.remove=remove;this.onError=onError;this.loaded=new Map();this.pending=new Map();this.generation=0;}
  async load(x,z){const key=`${x}_${z}`;if(!this.available.has(key)||this.loaded.has(key))return;if(this.pending.has(key))return this.pending.get(key);const task=loadJSON(`./data/world/${key}.json`).then(data=>{const record=this.build(data,key);this.loaded.set(key,record);}).finally(()=>this.pending.delete(key));this.pending.set(key,task);return task;}
  async neighbourhood(x,z,first=false){
    const cx=Math.floor(x/this.size),cz=Math.floor(z/this.size),generation=++this.generation;
    await this.load(cx,cz);
    for(const [key,record]of this.loaded){const [tx,tz]=key.split('_').map(Number);if(Math.abs(cx-tx)>2||Math.abs(cz-tz)>2){this.remove(record,key);this.loaded.delete(key);}}
    const neighbours=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx||dz)neighbours.push([cx+dx,cz+dz]);
    const populate=async()=>{for(const [tx,tz]of neighbours){if(generation!==this.generation)return;try{await this.load(tx,tz);}catch(error){this.onError(error);}await new Promise(r=>setTimeout(r,0));}};
    if(first)setTimeout(populate,0);else await populate();
  }
}
