import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Framing} from './framing.mjs'
for(const fps of [20,60,144]){
 const f=new Framing(),p=new Vector3(),sea=()=>({h:0})
 const foe={h:10,o:{position:new Vector3(0,18,-45)}}
 let t=0
 function run(seconds,lock,hover,melee=false,enabled=true){
  for(let i=0;i<Math.round(seconds*fps);i++){
   t+=1/fps;f.step(1/fps,t,melee,enabled,lock,hover,p,sea)
  }
 }
 run(1,null,foe);assert(f.air>.99)
 run(.25,null,null);assert(f.air>.99)
 run(1,null,null);assert(f.air<.01)
 foe.o.position.y=3
 run(1,foe);assert(f.air<.01)
 foe.fly=true
 run(1,foe);assert(f.air>.99)
 run(1,foe,null,true);assert(f.melee>.99&&f.air<.01)
 run(1,foe,null,false,false);assert(f.melee<.01&&f.air<.01)
}
console.log('Air lock, free aim, brief misses, surface targets and mode transitions passed')
import {CombatView} from './framing.mjs'
for(const fps of [20,30,60,144]){
 const view=new CombatView(),dt=1/fps
 let t=0
 const run=(n,active)=>{for(let i=0;i<fps*n;i++)view.step(t+=dt,dt,active)}
 assert.equal(view.distance,9.6)
 run(2,true);assert.equal(view.distance,21.5)
 run(.5,false);assert.equal(view.distance,21.5)
 run(1,false);assert(view.distance>9.6&&view.distance<21.5)
 run(4,false);assert.equal(view.distance,9.6)
 assert(view.limit(1.23,true,false,dt)<.26)
 assert.equal(view.limit(-1.49,true,false,dt),-1.49)
 assert.equal(view.limit(-1.2,true,true,dt),-1.2)
 assert.equal(view.limit(1.23,false,false,dt),1.23)
 let angle=view.limit(1.23,true,false,dt)
 assert(angle>.26)
 for(let i=0;i<fps;i++)angle=view.limit(angle,true,false,dt)
 assert(angle<.26)
}
console.log('Travel, combat hold, sea limits, airborne aim and landing recovery passed')
