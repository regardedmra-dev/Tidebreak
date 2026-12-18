import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera} from 'three'
import {Gunnery,intercept} from './gunnery.mjs'
const p=new Vector3(),point=new Vector3(1,6,-86)
for(const v of [new Vector3(28,2,12),new Vector3(-19,0,-35),new Vector3(0,0,190)]){
 const lead=intercept(p,point,v)
 assert(lead.distanceTo(point.clone().addScaledVector(v,lead.length()/225))<1e-6)
}
assert(intercept(p,point,new Vector3(0,0,-250)).equals(point))
const guns=new Gunnery()
function sequence(seq,delay=.18){
 guns.reset()
 let t=0
 for(const key of seq){
  guns.press(key,t);guns.release(key,t+.05);t+=delay
 }
 return guns.pending.map(a=>a.type)
}
assert.deepEqual(sequence('LLR'),['pierce'])
assert.deepEqual(sequence('RLR'),['salvo','cluster'])
assert.deepEqual(sequence('LLR',.8),['salvo'])
guns.reset();guns.press('R',0);guns.press('L',.08)
guns.release('L',.1);guns.release('R',.2)
assert.deepEqual(guns.pending.map(a=>a.type),['barrage'])
guns.reset()
const c=new PerspectiveCamera(60,1,.1,300)
const foes=Array.from({length:9},(_,i)=>({h:1,o:{position:new Vector3(i,0,-60)}}))
guns.press('R',0)
for(let i=1;i<=12;i++)guns.scan(i*.15,foes,p,c,foes[7])
assert.equal(guns.locks[0],foes[7])
assert.equal(new Set(guns.locks).size,6)
foes[7].h=0
guns.scan(2,foes,p,c,null)
assert(!guns.locks.includes(foes[7]))
guns.release('R',2)
assert.equal(guns.pending[0].targets.length,6)
guns.ready.barrage=10;guns.cancel()
assert.equal(guns.pending.length,0)
assert.equal(guns.ready.barrage,10)
console.log('Lead solution, shooter inputs, multi-lock replacement and cancellation passed')
