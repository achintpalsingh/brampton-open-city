import * as THREE from './vendor/three.module.js';
import {HDRLoader} from './vendor/HDRLoader.js';
export async function loadEnvironment(scene,renderer,road){
  const loader=new THREE.TextureLoader();
  const results=await Promise.allSettled([loader.loadAsync('./assets/asphalt.jpg'),loader.loadAsync('./assets/asphalt-normal.jpg'),loader.loadAsync('./assets/asphalt-rough.jpg'),new HDRLoader().loadAsync('./assets/sky.hdr')]);
  const textures=results.map(r=>r.status==='fulfilled'?r.value:null);
  textures.slice(0,3).forEach(t=>{if(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;}});
  if(textures[0]){textures[0].colorSpace=THREE.SRGBColorSpace;road.map=textures[0];road.color.set('#999999');}
  if(textures[1]){road.normalMap=textures[1];road.normalScale.set(.4,.4);}
  if(textures[2])road.roughnessMap=textures[2];road.roughness=.65;road.needsUpdate=true;
  if(textures[3]){const sky=textures[3];sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=sky;scene.backgroundIntensity=1.42;const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(sky).texture;scene.environmentIntensity=.65;pmrem.dispose();}
  return textures[3];
}
export function leafTexture(){
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');let seed=25;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  ctx.strokeStyle='#5e4934';ctx.lineWidth=3;for(let i=0;i<16;i++){const x=35+random()*190,y=20+random()*175;ctx.beginPath();ctx.moveTo(128,255);ctx.lineTo(x,y);ctx.stroke();}
  const colors=['#95723b','#bd7b3e','#d3a254','#a55d32','#697044'];for(let i=0;i<1800;i++){const x=random()*256,y=random()*235,dx=(x-128)/120,dy=(y-116)/110;if(dx*dx+dy*dy>1||random()<.10)continue;ctx.fillStyle=colors[i%colors.length];ctx.beginPath();ctx.ellipse(x,y,2+random()*4,1.5+random()*3,random()*6,0,Math.PI*2);ctx.fill();}
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
