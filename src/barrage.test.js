import assert from 'node:assert/strict'
import {Vector3,Scene,PerspectiveCamera} from 'three'
import {pattern,tracerField,hostileLimit,makeFalls} from './barrage'
import {sea,wakes} from './surf.mjs'
const V=(...a)=>new Vector3(...a)
const source=V(0,15,-72),pilot=V(0,2,0)
const fan=pattern(source,pilot,1)
assert.equal(fan.length,12)
assert.equal(fan.filter(b=>b.missile).length,1)
const large=pattern(source,pilot,2,true)
assert.equal(large.length,50)
for(const {v} of large){
 assert(v.y<0)
 assert(Math.abs(Math.hypot(v.x,v.z)/-v.y-72/13)<.0001)
}
const scene=new Scene(),draw=tracerField(scene)
const bullets=Array.from({length:hostileLimit},(_,i)=>({...large[i%50],enemy:true,life:1,batched:true,o:{position:source}}))
draw(bullets,new PerspectiveCamera())
assert.equal(scene.children.length,3)
assert(scene.children.every(mesh=>mesh.count===hostileLimit))
bullets.forEach(b=>b.life=0)
draw(bullets,new PerspectiveCamera())
assert(scene.children.every(mesh=>!mesh.visible))
let hits=0
const falls=makeFalls(scene,{pulse(){},streak(){}},{split(){hits++}})
const e={o:scene.clone(false),swarm:true,kind:'Ray',fly:true}
e.o.position.copy(source)
falls.down(e,0,{})
assert.equal(hits,0)
for(let i=0;i<180;i++)falls.step(i/60,1/60)
assert.equal(hits,1)
assert(wakes[35]>1)
assert.equal(scene.children.length,3)
console.log('Aimed fans, rotating rings, bounded draws, air crash and splash passed')
