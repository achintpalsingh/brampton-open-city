import fs from 'node:fs'
import crypto from 'node:crypto'
const cars=JSON.parse(fs.readFileSync('phase0/cars/sources.json'))
const sources=[
 ...['muscle-coupe','luxury-suv','sport-sedan'].flatMap(name=>['','-near','-far'].map(level=>['phase0/cars/'+name+level+'.glb','https://vinish.dev/free-3d-models/realistic-cars','CC BY 4.0 · vinish.dev · in-engine material edits and simplified derivatives'])),
 ...cars.map(c=>['phase0/cars/'+c.slug+'.glb',c.url,'CC0']),
 ...fs.readdirSync('phase0/pbr').map(f=>['phase0/pbr/'+f,'https://polyhaven.com/a/'+(f.endsWith('hdr')?'kloofendal_48d_partly_cloudy_puresky':f.split('-')[0]),'CC0']),
 ...['tree_small_02','street_lamp_01'].flatMap(id=>fs.readdirSync('assets/'+id,{recursive:true}).filter(f=>/mesh$|jpg$/.test(f)).map(f=>['assets/'+id+'/'+f.replaceAll('\\','/'),'https://polyhaven.com/a/'+id,'CC0'])),
 ['phase0/core.json','https://www.openstreetmap.org/copyright','ODbL-1.0'],
 ...['assets/shops.png','phase0/fronts.png'].map(f=>[f,'ImageGen generated for project','Generated artwork']),
 ['vendor/three.module.js','https://github.com/mrdoob/three.js','MIT'],['phase0/cars/loader.mjs','https://github.com/mrdoob/three.js','MIT']]
fs.writeFileSync('ASSET_MANIFEST.json',JSON.stringify(sources.map(([path,source,license])=>({path,source,license,bytes:fs.statSync(path).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex')})),null,2))
