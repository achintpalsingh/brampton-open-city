import * as T from '../vendor/three.module.js'
import {HDRLoader} from '../vendor/HDRLoader.js'
export function pbr(name,color){
 const tex=kind=>{const t=new T.TextureLoader().load('phase0/pbr/'+name+'-'+kind+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
 const map=tex('Diffuse'),arm=tex('arm');map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({color,map,aoMap:arm,roughnessMap:arm,metalnessMap:arm,metalness:1,normalMap:tex('nor_gl'),normalScale:new T.Vector2(.55,.55),side:T.DoubleSide})
}
export async function lighting(scene,renderer,camera){
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const sun=new T.DirectionalLight('#ffe4c2',3.55)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=.023
 Object.assign(sun.shadow.camera,{near:.1,far:450,left:-43,right:43,top:43,bottom:-43});sun.shadow.camera.updateProjectionMatrix()
 scene.add(sun,sun.target,new T.HemisphereLight('#e1eeff','#b09476',.71))
 scene.background=new T.Color('#bcd9f2');scene.fog=new T.FogExp2('#d3e0eb',.0021)
 const hdr=await new HDRLoader().loadAsync('phase0/pbr/daylight.hdr')
 hdr.mapping=T.EquirectangularReflectionMapping;scene.background=hdr;scene.backgroundIntensity=.82
 const gen=new T.PMREMGenerator(renderer);scene.environment=gen.fromEquirectangular(hdr).texture;scene.environmentIntensity=.82;gen.dispose()
 return ()=>{
  const p=camera.position
  sun.position.set(p.x+89,99,p.z-68);sun.target.position.set(p.x,0,p.z);sun.target.updateMatrixWorld()
 }
}
