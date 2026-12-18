import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Ripples,bloomDamage,primaryPower,recoil,driftBack} from './impact.mjs'
import {breeds} from './assault.mjs'
const creature=(kind,x=0)=>({kind,swarm:true,o:{position:new Vector3(x,4,0)},h:breeds[kind].hp,large:kind==='Colossus'})
const small=creature('Skitter'),heavy=creature('Colossus'),boss={boss:true,h:1400}
assert.equal(primaryPower(small),12)
assert.equal(primaryPower(heavy),7)
assert.equal(primaryPower(boss),7)
const dir=new Vector3(1,0,0)
for(const e of [small,heavy,boss]){
 recoil(e,1,dir,1,true)
 for(let i=0;i<100;i++)driftBack(e,.01)
 assert(!e.kick)
}
assert.equal(small.flinch,1.072)
assert(!heavy.flinch&&!boss.flinch)
assert(small.o.position.x>1.65&&small.o.position.x<1.71)
assert(heavy.o.position.x<.51)
assert.equal(bloomDamage(20),0)
assert(bloomDamage(19)<bloomDamage(12))
const blast=new Ripples(),next=creature('Bloom',10),far=creature('Harrier',21)
const units=[next,far,boss]
const start=new Vector3(0,4,0)
blast.queue(start,0)
start.x=1000
let bursts=0
function tick(t){
 blast.update(t,units,()=>bursts++,(e,amount,d)=>{
  assert.equal(d.x,1)
  e.h-=amount
  if(e.kind==='Bloom')blast.queue(e.o.position,t)
 })
}
tick(.18);assert.equal(bursts,0)
tick(.2);assert.equal(bursts,1);assert(next.h<=0);assert.equal(far.h,33)
tick(.41);assert.equal(bursts,2);assert(far.h<=0);assert.equal(boss.h,1400)
tick(.62);assert.equal(bursts,2)
console.log('Direct damage, impulse, delayed Bloom cascades and boss immunity passed')
