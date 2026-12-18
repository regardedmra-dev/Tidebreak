import assert from 'node:assert/strict'
import {AirTricks} from './tricks.mjs'
for(const pilot of ['kai','rin']){
 for(const fps of [20,30,60,144]){
  for(const [key,axis,sign,refund] of [['KeyA','z',1,12],['KeyD','z',-1,12],['KeyW','x',-1,16],['KeyS','x',1,16]]){
   const s=new AirTricks(),keys={[key]:true}
   assert(!s.start(keys,pilot,true,0))
   assert(!s.start(keys,pilot,false,1))
   assert(s.start(keys,pilot,false,30))
   assert.equal(s.axis,axis)
   assert.equal(s.sign,sign)
   assert(!s.start(keys,pilot,false,30))
   for(let i=0;i<fps*.3;i++)assert.equal(s.step(1/fps,false),0)
   assert(s.pose>0 && Math.sign(s.angle)===sign)
   assert.equal(s.step(1/fps,true),0)
   assert(!s.active)
   for(let i=0;i<fps;i++)assert.equal(s.step(1/fps,true),0)
   assert(s.angle===0&&s.pose===0)
   assert(s.start(keys,pilot,false,35))
   let rewards=[]
   for(let i=0;i<2*fps;i++){
    const amount=s.step(1/fps,false)
    if(amount)rewards.push(amount)
   }
   assert.deepEqual(rewards,[refund])
   assert.equal(s.angle,0)
   s.start(keys,pilot,false,20);s.step(.2,false);s.reset()
   assert(!s.active&&s.angle===0)
  }
 }
 console.log(pilot,'4 directions, interruption, reward and reset passed')
}
