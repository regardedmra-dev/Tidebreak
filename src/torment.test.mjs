import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {arrival,hazardHit,nextPattern,crownHit,breakHeight,perfectDodge,canDispel,waves} from './torment.mjs'
assert.deepEqual(waves.map(w=>w.some(([n])=>n==='Vesper')),[false,false,true])
for(const x of [-315,0,315])for(const z of [-315,0,315])for(const yaw of [0,1.5,3.1,-1.5]){
 const v=arrival({x,z},yaw,0,73,[])
 assert(Math.abs(v.x)<315&&Math.abs(v.z)<315)
 assert(Math.abs(Math.hypot(v.x-x,v.z-z)-73)<.01)
}
const boss={boss:true,enraged:false,turn:0,shielded:true}
assert.equal(nextPattern(boss),'Strike')
assert.equal(nextPattern(boss),'Surge')
boss.enraged=true
assert.equal(nextPattern(boss),'Surge')
assert.equal(crownHit(boss,breakHeight-.01),'blocked')
assert(boss.shielded)
assert.equal(crownHit(boss,breakHeight),'break')
assert.equal(crownHit(boss,0),'normal')
assert(hazardHit('Strike',12.9,80))
assert(!hazardHit('Strike',13,0))
assert(hazardHit('Surge',30,5,29.4,30))
assert(!hazardHit('Surge',30,6,29.4,30))
assert(!hazardHit('Surge',10,0,29.4,30))
assert(perfectDodge(.17,false))
assert(!perfectDodge(.17,true))
assert(!perfectDodge(.19,false))
const p=new Vector3(),b={enemy:true,o:{position:new Vector3(0,0,17)}}
assert(canDispel(b,p))
assert(!canDispel({...b,enemy:false},p))
b.o.position.z+=.01
assert(!canDispel(b,p))
console.log('Torment waves, arrivals, phase changes, crown shield, evasions and Shockwave passed')
