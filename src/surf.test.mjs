import assert from 'node:assert/strict'
import {Surfer,sea,wake} from './surf.mjs'
const flat={h:0,dx:0,dz:0,crest:0}
function jump(fps,crest,charged,boosted){
 const s=new Surfer(),p={y:0},w={...flat,crest}
 s.press()
 if(charged){
  for(let i=0;i<fps;i++)s.step(1/fps,p,w,33,0,false,true,100,false)
  assert(s.grounded && !s.flight && s.charge===1)
 }
 let peak=0
 s.release()
 for(let frame=0;frame<4*fps;frame++){
  let left=1/fps
  while(left>1e-9){
   const dt=Math.min(.012,left)
   s.step(dt,p,w,boosted?60:33,0,false,false,100,boosted)
   peak=Math.max(peak,p.y)
   left-=dt
  }
 }
 assert(s.grounded && p.y===0)
 return peak
}
for(const fps of [20,30,60,90,120,144]){
 const heights=[jump(fps,0,false,false),jump(fps,0,true,false),jump(fps,1,false,false),jump(fps,1,true,true)]
 console.log(fps,'fps, jump rise (m)',heights.map(x=>x.toFixed(2)))
 assert(heights[0]>5.5&&heights[0]<5.8)
 assert(heights[1]>15&&heights[1]<15.5)
 assert(heights[2]>11.4&&heights[2]<11.8)
 assert(heights[3]>29&&heights[3]<30)
 const rider=new Surfer(),p={y:0}
 for(let j=0;j<fps;j++)rider.step(1/fps,p,{...flat,dx:-.24},33,0,false,false,90,false)
 assert(rider.carry>30&&rider.carry<=33)
}
const s=new Surfer(),p={y:0}
const step=(w,key=false)=>s.step(.01,p,w,40,0,false,key,70,false)
assert(step({...flat,dz:.2}).refund>0)
s.press();s.release();assert.equal(step({...flat,crest:1}).event,'Perfect crest')
s.press();s.release();step(flat);assert(s.vy<33&&s.chain===1)
assert(!s.queued)
while(!s.grounded)step({...flat,dx:-.2})
assert(s.carry>=15)
s.press();s.release();step({...flat,crest:1});assert.equal(s.best,2)
while(!s.grounded)step({...flat,dx:.2})
assert.equal(s.chain,0)
// A stationary charge works, pause cancels it, and C alone never charges.
const rider=new Surfer(),point={y:0}
const tick=(space,dive=false,en=100)=>rider.step(.01,point,flat,0,0,dive,space,en,false)
for(let i=0;i<80;i++)tick(false,true)
assert.equal(rider.charge,0)
rider.press()
for(let i=0;i<80;i++)tick(true)
assert(rider.grounded && rider.charge===1)
rider.cancel();rider.release();tick(false)
assert(rider.grounded && rider.charge===0)
rider.press();rider.release();tick(false)
rider.press()
for(let i=0;i<350;i++)tick(true)
assert(rider.flight && point.y>65)
tick(true,false,0)
assert(!rider.flight)
rider.release()
for(let i=0;i<350;i++)tick(false,true)
assert(rider.grounded && point.y===0)
wake(0,5,8,1)
for(let i=0;i<400;i++){
 const x=i*.1,z=3-i*.05,t=i*.013,w=sea(x,z,t),e=.00001
 assert(Math.abs((sea(x+e,z,t).h-sea(x-e,z,t).h)/(2*e)-w.dx)<1e-6)
 assert(Math.abs((sea(x,z+e,t).h-sea(x,z-e,t).h)/(2*e)-w.dz)<1e-6)
}
console.log('Surf checks passed')

// A glide should be sustainable even with an empty boost gauge. A long
// dive should build more speed than a short one, independent of frame rate.
function descent(height,mode,fps,release=false){
 const s=new Surfer(),p={y:height}
 s.grounded=false
 let elapsed=0,held=mode==='dive',event='',before=0
 while(!s.grounded&&elapsed<12){
  if(release&&s.canSkim(p.y)){held=false;before=s.momentum}
  let left=1/fps
  while(left>1e-9&&!s.grounded){
   const dt=Math.min(.012,left)
   const result=s.step(dt,p,flat,38,0,held,false,0,false,mode==='glide'?{updraft:.01}:null)
   if(result.event)event=result.event
   assert(!s.flight)
   elapsed+=dt;left-=dt
  }
 }
 assert(s.grounded && p.y===0)
 return {elapsed,event,before,extra:s.momentum,skim:s.skim}
}
for(const fps of [20,60,144]){
 const coast=descent(30,'coast',fps),glide=descent(30,'glide',fps)
 const dive=descent(30,'dive',fps),short=descent(10,'dive',fps)
 const skim=descent(30,'dive',fps,true)
 assert(glide.elapsed>coast.elapsed*3)
 assert(dive.elapsed<coast.elapsed && dive.extra>short.extra)
 assert.equal(dive.event,'Land')
 assert.equal(skim.event,'Perfect skim')
 assert(skim.skim>1&&skim.extra>skim.before)
 console.log(fps,'fps, 30 m descent (seconds)',[glide,coast,dive].map(r=>r.elapsed.toFixed(2)))
}
