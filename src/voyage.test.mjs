import {itinerary,positionAt} from './crossings.mjs'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {arrival} from './torment.mjs'
import {places,byId,progress,climate,range,cell,region,wavePlan,armorHit,skimFactor,cycle,gates,openLane} from './voyage.mjs'
assert.equal(Object.keys(byId).length,16)
for(const v of places.filter(v=>v.tide!=null)){
 assert.equal(progress({anchor:v.id,visited:[v.id],done:[v.id]}).done[0],v.id)
 assert(!openLane(v.x,v.z-176))
 assert(places.every(o=>o===v||range(v,o)>300))
}
assert.equal(progress(null).anchor,'haven')
assert.equal(progress({anchor:'vesper'}).anchor,'haven')
assert.deepEqual(progress({visited:['race','race','x'],anchor:'race',done:['race','hunt']}).done,['race'])
assert.equal(progress({visited:['race'],anchor:'race'}).anchor,'race')
assert.equal(climate(byId.escort).rain,1)
assert.equal(climate(byId.hunt).dusk,1)
assert.equal(climate(byId.haven).rain,0)
assert.equal(climate(byId.endless).rain,1)
assert.equal(climate(byId.vesper).rain,1)
for(const site of places)assert(!openLane(site.x,site.z))
const run=itinerary(false,'squall')
for(let i=0;i<=run.duration;i++){
 const q=positionAt(run,byId.escort,i)
 assert(!openLane(q.x,q.z))
}
for(const gate of gates)assert(!openLane(gate.x,gate.z))
for(const a of [-123,-1,0,1,555]){
 const group=region(a,-17)
 assert(group.length&&group.length<=49)
 const tile=cell(a,-17)
 assert.deepEqual(tile,region(a+1,-17).find(k=>k.id===tile.id))
 const far=arrival(tile,1.2,0,85,[],true)
 assert(Math.abs(range(tile,far)-85)<1e-7)
}
for(const n of [12,24,48,96,144]){
 for(let i=1;i<=105;i++){
  const wave=wavePlan(i,n)
  assert(wave.length<=n)
  assert.equal(wave.includes('Colossus'),i%5===0)
 }
 assert.notDeepEqual(wavePlan(5,n),wavePlan(10,n))
 assert.notDeepEqual(wavePlan(10,n),wavePlan(15,n))
}
const target={plates:[26,26],cd:1}
assert.equal(armorHit(target,12,-1,1).broken,false)
assert.deepEqual(target.plates,[14,26])
assert(armorHit(target,14,-1,2).broken)
assert(target.cd>=4.5&&target.flinch>2)
assert.deepEqual(target.plates,[0,26])
const cd=target.cd
assert(armorHit(target,26,-1,2.1).broken)
assert(target.cd>cd)
assert.equal(armorHit(target,10,1,2.2).n,16)
assert.equal(armorHit({},10,1,2.2).n,10)
assert.equal(skimFactor(5,2,true),2)
assert.equal(skimFactor(5,4.99,false),1)
assert.equal(skimFactor(5,5,true),1)
const pick=x=>({o:{position:new Vector3(x,0,0)},h:1})
const a=pick(-.4),b=pick(0),c=pick(.5),d=pick(3),e=pick(150),f=pick(.2)
f.h=0
const units=[e,a,c,b,f,d],p=new Vector3()
assert.equal(cycle(units,b,1,p,v=>v),c)
assert.equal(cycle(units,b,-1,p,v=>v),a)
assert.equal(cycle(units,c,1,p,v=>v),a)
assert.equal(cycle([b,d,e,f],b,1,p,v=>v),d)
assert.equal(cycle([e,f],b,1,p,v=>v),null)
console.log('Sea chart, islands, weather, formation changes, armor, skim duration and wheel lock passed')
