import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Assault,breeds,waveSizes} from './assault.mjs'
import {newKinds,oceanSizes,order,flagCount,approach,horizonTiles} from './horizon.mjs'
import {region} from './voyage.mjs'

for(const size of oceanSizes){
 assert(waveSizes.includes(size))
 const group=new Assault(size)
 assert.equal(group.poll(0,0,null,0).add,size)
 const orders=Array.from({length:size},(_,i)=>order(i,size))
 const flags=orders.filter(o=>o.kind==='Dreadnought')
 assert.equal(flags.length,flagCount(size))
 for(const kind of newKinds)assert(orders.some(o=>o.kind===kind))
 const lengths=orders.map(({side,forward})=>Math.hypot(side,forward))
 assert(Math.min(...lengths)>140)
 assert(Math.max(...lengths)>1750)
 assert(!group.poll(size-400,1,null,1))
 assert(group.poll(size-flags.length,2,null,0).boss)
 assert(!group.poll(900,5,{h:1},0))
 const foes=orders.map(({kind,forward,side,height,advance},i)=>({
  host:true,id:i,wing:i>>5,advance,station:330,velocity:new Vector3(),
  ...breeds[kind],h:13,height,o:{position:new Vector3(side,height,-forward),rotation:{}}
 }))
 const p=new Vector3(),e=foes.at(-1)
 const pos=e.o.position.clone()
 const near=approach(foes,p,1,.1,false)
 assert(near.length>0&&near.length<300)
 assert(pos.distanceTo(e.o.position)>0)
 assert(approach(foes,e.o.position.clone(),2,.02,false).includes(e))
 assert.equal(e.h,13)
 assert(foes.every(f=>Number.isFinite(f.o.position.length())))
 console.log(size,'live enemies,',flags.length,'command ships,',near.length,'in close range, farthest',Math.round(Math.max(...lengths)),'m')
}
for(const a of [-200,0,30]){
 const tiles=horizonTiles(a,5),ids=new Set(region(a,5).map(t=>t.id))
 assert(tiles.length>300&&tiles.length<=529)
 assert(tiles.every(t=>!ids.has(t.id)))
}
