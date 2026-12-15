import fs from 'node:fs'
const e=JSON.parse(fs.readFileSync('data/brampton.json','utf8').trim()).elements
const range=p=>Math.max(Math.abs(p.x-45),Math.abs(p.z+44))
const records=e.map(f=>({id:String(f.id),tags:f.tags,points:f.geometry.map(p=>({x:+((p.lon+79.7605)*80501).toFixed(3),z:+(-(p.lat-43.6855)*111320).toFixed(3)}))})).filter(f=>f.points.some(p=>range(p)<290))
const buildings=records.filter(f=>f.tags.building&&f.points.length>3)
const roads=records.filter(f=>f.tags.highway&&f.points.length>1)
console.log(buildings.length,roads.length)
console.log(buildings.filter(f=>/detached|house/.test(f.tags.building)).sort((a,b)=>range(a.points[0])-range(b.points[0])).slice(0,5).map(f=>[f.id,f.points[0]]))
console.log(roads.filter(f=>/^Main Street|^Queen Street/.test(f.tags.name)).map(f=>[f.tags.name,f.tags.lanes,f.points[0],f.points.at(-1)]).slice(0,14))
fs.writeFileSync('phase0/core.json',JSON.stringify({roads,buildings,parks:records.filter(f=>f.tags.leisure==='park')}))

