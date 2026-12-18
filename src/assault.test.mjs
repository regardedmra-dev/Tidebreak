import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Assault,formation,pickContact,waveSizes} from './assault.mjs'
import {links,rounds} from './rounds.mjs'
for(const size of waveSizes.filter(n=>n<1024)){
 const director=new Assault(size)
 assert.equal(director.poll(0,0).add,size)
 assert.equal(director.poll(size,1),undefined)
 const units=Array.from({length:size},(_,i)=>formation(i,size,1))
 assert.equal(new Set(units.map(u=>u.kind)).size,size>48?4:3)
 if(size>48){
  assert(units.some(u=>u.kind==='Bloom'))
  assert.equal(director.threshold,size/2)
  assert.equal(units.filter(u=>u.kind==='Bloom').length,size/12)
  const next=Array.from({length:size/2},(_,i)=>formation(i,size/2,2,true))
  assert(next.some(u=>u.kind==='Bloom'))
  assert(next.every(u=>Math.abs(u.side)>20&&u.forward>80))
 }
 assert.equal(director.poll(director.threshold,2).add+director.threshold,size)
 assert(director.poll(1,5).boss)
 assert(!director.poll(2,6,{h:1}))
 assert(!director.poll(1,16,{h:1,shielded:true}))
 assert(director.poll(1,20,{h:1}).escort)
 assert(!director.poll(1,32,{h:0}))
}
const foe=(x,z)=>({o:{position:new Vector3(x,0,z)},reach:2,h:10})
const [a,b,c,d,e]=[foe(0,-12),foe(0,-18),foe(9,-18),foe(0,-25),foe(0,-2)]
const units=[a,b,c,d,e]
const dir=new Vector3(0,0,-1)
assert.equal(Object.keys(rounds).length,6)
assert.deepEqual(links('pierce',a,units,dir).map(l=>l.to),[b,d])
assert.equal(links('burst',a,units,dir).length,4)
assert.deepEqual(links('arc',a,units,dir).map(l=>l.to),[b,d])
assert.equal(links('frost',a,units,dir).length,0)
assert.equal(pickContact(units,e,new Vector3(),new Set([a]),1,0),b)
b.shielded=true
assert.equal(pickContact(units,e,new Vector3(),new Set([a]),1,0),c)
assert(!links('burst',a,units,dir).some(l=>l.to===b))
console.log('Wave sizes, reinforcements, boss escorts, independent targeting and ammo checks passed')
