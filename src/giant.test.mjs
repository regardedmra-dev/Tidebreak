import assert from 'node:assert/strict'
import {Surfer,sea,giantDistance,approaching} from './surf.mjs'
for(const z of [-1620,-190,-155,-144,-110,565,1288]){
 const t=1.25,w=sea(7,z,t),e=.0001
 assert(Math.abs((sea(7+e,z,t).h-sea(7-e,z,t).h)/(2*e)-w.dx)<1e-6)
 assert(Math.abs((sea(7,z+e,t).h-sea(7,z-e,t).h)/(2*e)-w.dz)<1e-6)
 assert.equal(giantDistance(z,t),giantDistance(z+720,t))
}
function run(fps,speed,releaseAt){
 const s=new Surfer(),p={y:0}
 let z=0,t=0,peak=-Infinity,launch,notice,warning
 s.press()
 for(let i=0;i<16*fps;i++){
  const d=giantDistance(z,t)
  if(approaching(d,-speed))warning??=t
  if(d<=releaseAt&&s.charging)s.release()
  let left=1/fps
  while(left>1e-8){
   const dt=Math.min(left,.012)
   t+=dt;left-=dt;z-=speed*dt
   const w=sea(0,z,t)
   const {event}=s.step(dt,p,w,0,-speed,false,s.charging,100,speed>=56)
   if(!s.grounded&&!launch){
    launch=p.y;notice=event
    assert(t-warning>.65)
   }
   peak=Math.max(peak,p.y)
   if(launch&&s.grounded)return {notice,peak,rise:peak-launch,chain:s.best}
  }
 }
 assert.fail('did not land')
}
for(const fps of [20,30,60,144]){
 for(const speed of [33,56,103]){
  const a=run(fps,speed,8)
  assert.equal(a.notice,'Giant launch')
  assert.equal(a.chain,1)
  assert(a.rise>43&&a.rise<53)
  assert.notEqual(run(fps,speed,20).notice,'Giant launch')
  assert.notEqual(run(fps,speed,-25).notice,'Giant launch')
  console.log(fps,speed,a.rise.toFixed(2))
 }
 assert.notEqual(run(fps,0,4).notice,'Giant launch')
}
