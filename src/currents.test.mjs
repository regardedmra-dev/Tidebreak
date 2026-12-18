import assert from 'node:assert/strict'
import {sites,currentAt,top,radius,drift,streamAt,routes} from './currents.mjs'
import {Surfer} from './surf.mjs'
const sea={h:0,dx:0,dz:0,crest:0}
for(const [x,z] of sites){
 assert.equal(currentAt(x,10,z),1)
 assert.equal(currentAt(x-600,10,z+1200),1)
 assert.equal(currentAt(x+radius,20,z),0)
 assert.equal(currentAt(x+radius-5,10,z),.5)
 assert.equal(currentAt(x,top,z),0)
 assert.equal(currentAt(x,top-12.5,z),.5)
}
for(const lane of routes){
 const {x,y,z,b,h,c,ux,uz,speed,slope}=lane
 const mid=[(x+b)/2,(y+h)/2,(z+c)/2]
 const flow=streamAt(...mid)
 assert.equal(flow.lane,lane)
 assert.equal(flow.strength,1)
 assert.equal(streamAt(mid[0]+600,mid[1],mid[2]-600).lane,lane)
 assert.equal(streamAt(mid[0],mid[1]+60,mid[2]),null)
 const v={x:0,z:0}
 const rise=drift(v,flow,false)
 assert(Math.abs(rise-slope*speed)<1e-6)
 assert(Math.abs(v.x-ux*speed*.2)<1e-6&&Math.abs(v.z-uz*speed*.2)<1e-6)
}
for(const fps of [20,30,60,144]){
 const s=new Surfer(),p={x:0,y:10,z:-81}
 function run(seconds,{dive=false,space=false,energy=0}={}){
  for(let i=0;i<fps*seconds;i++){
   let left=1/fps
   while(left>1e-8){
    const dt=Math.min(.012,left)
    const wind=s.sampleWind(p,dive,false,energy,p.y)
    s.step(dt,p,sea,33,0,dive,space,energy,false,wind)
    left-=dt
   }
  }
 }
 run(.1)
 assert(s.grounded&&!s.gliding)
 p.y=10;s.grounded=false;s.vy=-5.5
 run(1)
 assert(s.lift===1&&s.gliding&&!s.flight&&p.y>25)
 console.log(fps,'fps, altitude after 1 second',p.y.toFixed(2))
 run(6)
 assert(p.y>65&&p.y<top)
 p.x=45
 run(.5)
 assert(s.gliding&&!s.lift)
 run(.75)
 assert(!s.gliding&&s.vy<-10)
 // Enter while holding powered flight. Tap Space again to take over.
 run(.1,{energy:100})
 s.press()
 run(.5,{space:true,energy:100})
 assert(s.flight&&!s.gliding)
 p.x=0
 run(.1,{space:true,energy:100})
 assert(s.gliding&&!s.flight)
 s.release();s.press()
 run(.2,{space:true,energy:100})
 assert(s.flight&&!s.lift)
 s.release()
 run(.1)
 assert(s.gliding)
 run(.6,{dive:true})
 assert(s.diving&&!s.lift&&!s.gliding&&s.vy<0)
 assert(!s.sampleWind(p,false,true,100,p.y))
}
