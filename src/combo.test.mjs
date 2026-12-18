import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Combo,contact} from './combo.mjs'
for(const fps of [20,30,60,120,144]){
 const dt=1/fps
 const p=new Vector3(),c=new Combo()
 const foe=(x,y,z)=>({h:60,reach:2,o:{position:new Vector3(x,y,z)}})
 const front=foe(0,2,-10),behind=foe(1,2,10),above=foe(0,42,-9)
 const shot={life:1,enemy:true,o:{position:new Vector3(-1,2,-7)}}
 const foes=[front,behind,above],trace=[]
 for(let j=0;j<fps*1.46;j++){
  const t=j*dt
  c.step(t,true,0,p,null,foes)
  c.resolve(t,dt,p,foes,[shot],(e,n,i)=>trace.push([e,n,i]))
 }
 assert.deepEqual(trace.filter(k=>k[0]===front).map(k=>k[1]),[48,58,98])
 assert.deepEqual(trace.filter(k=>k[0]===behind).map(k=>k[2]),[2])
 assert(!trace.some(k=>k[0]===above));assert.equal(shot.life,0)
 c.reset()
 const q=foe(0,2,-38)
 c.queue(2);assert(c.step(2,false,0,p,q,[q]))
 for(let j=0;j<=fps*.2;j++)c.travel(2+j*dt,dt,p)
 assert(Math.abs(p.z+23)<.01)
 assert(!c.step(2.8,false,0,p,q,[q]))
 assert(c.step(3.3,true,0,p,q,[q]))
 assert.equal(c.index,0)
}
assert(contact(0,.16,.74,-7,0,0,Math.PI/2,1))
console.log('Combo arc, timing, air clearance, recovery, lunge and projectile clear passed')
for(const fps of [30,60,144]){
 const p=new Vector3(),blade=new Combo(),missile={life:2,enemy:true,missile:true,o:{position:new Vector3(-1,2,-7)}}
 const out={...missile,o:{position:new Vector3(0,30,-7)}}
 let cuts=0
 for(let j=0;j<fps*.32;j++){
  blade.step(j/fps,true,0,p,null,[])
  blade.resolve(j/fps,1/fps,p,[],[missile,out],()=>{},()=>cuts++)
 }
 assert.equal(cuts,1);assert.equal(missile.life,0);assert.equal(out.life,2)
}
