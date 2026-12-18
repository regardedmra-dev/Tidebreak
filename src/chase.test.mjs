import assert from 'node:assert/strict'
import {Chase} from './chase.mjs'
const flight={grounded:false,vy:25,skim:0,gliding:false,diving:false}
const dive={...flight,vy:-50,diving:true}
const ground={...flight,grounded:true,vy:0}
for(const fps of [20,30,60,144]){
 const c=new Chase()
 const run=(state,h,seconds,active=true,aiming=false)=>{
  for(let i=0;i<fps*seconds;i++)c.step(1/fps,h,state,.205,43,active,aiming)
 }
 run(flight,30,1)
 assert(c.boom.value>3.6 && c.tilt.value>.17)
 run(dive,15,.5)
 assert(c.tilt.value>.55)
 const visible=.205+c.tilt.value
 assert.equal(c.takeOver(.205),visible)
 run(dive,15,.3)
 assert.equal(c.tilt.value,0)
 run(dive,15,2,true,true)
 assert(c.boom.value<.001 && c.tilt.value===0)
 run(dive,18,1)
 run(ground,0,2)
 assert(c.boom.value<.001 && c.tilt.value<.001)
 c.reset()
 run(dive,20,1,false)
 assert.equal(c.boom.value+c.tilt.value,0)
 console.log(fps,'fps passed')
}
