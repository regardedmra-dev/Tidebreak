import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {makeOrdnance} from './ordnance'
import {turretRounds} from './rounds.mjs'
const V=(...args)=>new Vector3(...args),origin=V(0,15,0)
const foe=(x,z)=>({o:{position:V(x,15,z)},velocity:V(),h:100,reach:2})
const fx={flash(){},streak(){},pulse(){}}
const scene=new Scene(),gun=makeOrdnance(scene,fx,()=>0)
const targets=[-40,-65,-80,-96,-105].map(z=>foe(0,z))
for(const type of Object.keys(turretRounds)){
 const hits=[]
 gun.launch(type,origin,targets[0],10,15)
 assert.equal(gun.rounds.length,({pulse:2,rockets:2,scatter:5})[type]||1)
 gun.step(.012,1,targets,e=>hits.push(e))
 assert.equal(hits.length,0)
 gun.draw()
 for(let i=1;i<205;i++)gun.step(.012,1+i*.012,targets,e=>hits.push(e))
 assert.equal(gun.rounds.length,0)
 assert(hits.includes(targets[0]),type)
 if(type==='pierce')assert.deepEqual(hits,targets.slice(0,4))
 console.log(type,hits.length,'direct hits')
}
let blocks=0
const incoming={enemy:true,o:{position:V(0,15,-19)},v:V(0,0,24),life:3}
gun.launch('rockets',origin,incoming,8,0,()=>blocks++)
assert.equal(incoming.life,3)
for(let i=0;i<20;i++){
 incoming.o.position.addScaledVector(incoming.v,.01)
 gun.step(.01,i*.01,[],()=>{})
}
assert.equal(blocks,1)
assert.equal(incoming.life,0)
const moving=foe(0,-60);moving.velocity.x=22
gun.launch('rockets',origin,moving,10,0)
let tracked=0
for(let i=0;i<100;i++){
 moving.o.position.addScaledVector(moving.velocity,.012)
 gun.step(.012,i*.012,[moving],()=>tracked++)
}
assert.equal(tracked,2)
gun.launch('pierce',origin,moving,10,0)
gun.clear();gun.draw()
assert(scene.children.every(m=>!m.visible))
console.log('Defense, moving target and travel reset passed')
let seed=93
const seeded=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const shots=makeOrdnance(new Scene(),fx,seeded)
for(const z of [-24,-60,-96]){
 const mark=foe(0,z)
 mark.reach=2.45
 shots.clear()
 for(let i=0;i<500;i++){
  shots.launch('pulse',origin,mark,10,0)
  for(let j=0;j<100;j++)shots.step(.012,j*.012,[mark],()=>{})
 }
 const rate=shots.results.hits/shots.results.resolved
 console.log('Pulse',-z,'m',rate)
 assert(rate>.4&&rate<.98)
}
