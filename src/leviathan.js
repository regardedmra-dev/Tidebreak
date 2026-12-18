import * as T from 'three'
import {volcano} from './voyage.mjs'
import {sculpture} from './fleet'
import {tideRing,sea} from './surf.mjs'

const $=id=>document.getElementById(id)
const {x:X,z:Z}=volcano
const ink=0x191634,scale=0x305075,mint=0x62fff8,white=0xfaffef,gold=0xffbb54
function caldera(){
 return sculpture((box,gem,tower)=>{
  tower(ink,0,0,0,25,14,25)
  for(let i=0;i<22;i++){
   const a=i*2.4,r=8+15*(i%7)/7,x=Math.cos(a)*r,z=Math.sin(a)*r
   const h=(28-r)*2.9+8*Math.sin(3.3*i)
   tower(i%2?0x493e61:0x242445,x,h*.47-3,z,5,h+7,5)
   gem(0x6e5c79,x,h*.86,z,5,h*.34,5)
   gem(i%3?0xff5238:0xffbe48,x+Math.cos(a)*4.5,h*.55,z+Math.sin(a)*4.5,.6,h*.51,.6)
  }
  for(let i=0;i<6;i++)gem(0xff7e3a,i*2-6,62+Math.sin(i)*7,i,1.1,2.3,1)
 })
}
function skull(){
 return sculpture((box,gem)=>{
  gem(ink,0,0,0,13,12,19)
  gem(scale,0,3,6,12,8,18)
  gem(0x623c60,0,-4,10,8,4,15)
  gem(ink,0,-6,8,9,3,17)
  gem(mint,0,-8,7,7,.8,15)
  gem(gold,0,10,1,3,3.8,10)
  gem(mint,0,11,5,1.4,3,8)
  for(const d of [-1,1]){
   gem(0x333d70,d*9,2,-7,7,8,17,d*-.63)
   gem(gold,d*9,10,-8,2.4,16,3,-d*.46,.61)
   gem(white,d*11.4,15,-12,1.55,9,2,-d*.46,.61)
   gem(mint,d*12,2,-10,3,8,14,d*-.82,.4)
   gem(ink,d*8.4,3,8,3,4,10,d*.43)
   gem(0xff345b,d*9,3.1,9,3,2.4,7,d*.43)
   gem(0xfffdbc,d*9.9,3.6,10,2,1.45,5,d*.43)
   gem(gold,d*8,6.2,5,3,1.36,11,d*.46)
   for(let j=0;j<6;j++)gem(white,d*(7-j*.57),-2,7+j*2.5,1.1,j%2?2.5:3.55,1.2,-d*.15)
  }
 })
}
function segment(){
 return sculpture((box,gem,tower)=>{
  tower(ink,0,0,0,9,14,9,0,Math.PI*.5)
  tower(scale,0,0,-2,9.6,7.6,9.6,0,Math.PI*.5)
  tower(0x4cdacf,0,0,2,9,.74,9,0,Math.PI*.5)
  gem(ink,0,9,-3,3,8,6,0,-.48)
  gem(mint,0,11,-4,1.4,6,3.1,0,-.48)
  for(const d of [-1,1]){
   gem(0x294568,d*8,1,-3,6,3,9,-d*.56)
   gem(mint,d*10,2,-2,4,.6,6,-d*.56)
   gem(gold,d*6,6,2,3,.7,3,-d*.65)
  }
 })
}
function crystal(core){
 return sculpture((box,gem)=>{
  gem(ink,0,-1,0,7,9,7)
  gem(core?0xff426d:gold,0,0,0,6.9,9.5,6.9)
  for(let d of [-1,1]){
   gem(white,d*4.7,.4,0,2.8,6,2.8)
   gem(white,0,.4,d*4.7,2.8,6,2.8)
  }
 })
}
export function leviathan(scene,p,api){
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 const mesh=(geo,parent=scene)=>{
  const o=new T.Mesh(geo,mat);parent.add(o);return o
 }
 mesh(caldera()).position.set(X,0,Z)
 const beast=new T.Group();scene.add(beast)
 const body=segment(),parts=[mesh(skull(),beast)]
 for(let i=1;i<=19;i++){
  const o=mesh(body,beast)
  o.scale.setScalar(i<11?1.04:1-(i-11)*.091)
  o.scale.z=Math.max(.86,o.scale.z)
  parts.push(o)
 }
 const tail=mesh(sculpture((box,gem)=>{
  for(const k of [-1,1]){
   gem(scale,k*7,0,-6,11,2,7,k*.31)
   gem(mint,k*10,1,-7,8,1,4,k*.31)
  }
 }),parts.at(-1))
 tail.position.z=-5
 const plate=crystal(false),heart=crystal(true),halo=new T.TorusGeometry(8,.31,6,40)
 const warning=new T.Mesh(new T.TorusGeometry(14,.55,6,64),new T.MeshBasicMaterial({color:0xff345e}))
 warning.rotation.x=Math.PI/2;warning.visible=false;scene.add(warning)
 let active=false,phase=0,begin=0,nextWave=0,warningAt=0,restUntil=0,points=[],angle=0
 const danger=warning.position
 function animate(t,dt=0){
  const a=active?angle:t*.104+.61
  for(let i=0;i<parts.length;i++){
   const o=parts[i],u=a-i*.134,r=79+3*Math.sin(t*1.68-i*.67)
   const x=X+Math.sin(u)*r,z=Z+Math.cos(u)*r
   const arch=4.2*Math.sin(t*1.43-i*.58)
   o.position.set(x,7+arch+14*Math.exp(-i*i*.18)-Math.max(0,i-12)*1.22,z)
   o.rotation.set(.14*Math.cos(t*1.43-i*.58),Math.PI*.5+u,.09*Math.sin(t+i*.7),'YXZ')
  }
  for(const e of points){
   const q=e.o.position
   e.velocity.copy(q)
   q.copy(parts[e.index].position);q.y+=e.core?12:13
   e.velocity.sub(q).multiplyScalar(dt?-1/dt:0)
   e.o.rotation.y=2*t
   e.ring.rotation.set(0,Math.atan2(p.x-q.x,p.z-q.z)-2*t,t,'YXZ')
  }
 }
 function target(index,h,core=false){
  const o=new T.Mesh(core?heart:plate,mat)
  const ring=new T.Mesh(halo,new T.MeshBasicMaterial({color:core?0xff859d:0xffdf74}))
  o.add(ring);scene.add(o)
  const e={titan:true,core,kind:core?'Tide heart':'Back plate',index,h,max:h,reach:7.6,heat:0,limit:999,stun:0,velocity:new T.Vector3(),o,ring,animate(){}}
  points.push(e);api.foes().push(e)
 }
 function start(t){
  begin=t;active=true;phase=1;restUntil=0;angle=.61;nextWave=t+.8;warningAt=t+4
  for(const i of [2,6,10])target(i,64)
  animate(t)
  api.message('NERISSA   /   SHATTER THREE PLATES',1.5)
 }
 function reset(){
  if(!active)return
  tideRing.fill(0);active=false;warning.visible=false
  for(const e of points){scene.remove(e.o);e.ring.material.dispose()}
  points=[]
  $('danger').hidden=true
 }
 function step(t,dt){
  // Present the back to the rider while following their orbit of the caldera.
  const desired=Math.atan2(p.x-X,p.z-Z)+.74+.65*Math.sin((t-begin)*.22)
  angle+=T.MathUtils.clamp(Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle)),-.19,.19)*dt
  animate(t,dt)
  if(t>=nextWave){
   const q=parts[6].position
   tideRing.set([q.x,q.z,t,15]);nextWave=t+7.1
   api.fx.pulse(q,22,mint,.78)
  }
  if(t>=warningAt){
   if(!warning.visible){
    danger.copy(p);warning.visible=true;warningAt=t+(phase===2?1.05:1.5)
   }else{
    warning.visible=false;warningAt=t+(phase===2?2.75:4)
    api.fx.link(parts[0].position,danger,0xff5577)
    api.fx.flash(danger,30,0xff4771,.45);api.fx.pulse(danger,15,0xff426d,.44)
    if(Math.hypot(p.x-danger.x,p.z-danger.z)<14&&p.y-danger.y<9)api.hurt(18)
   }
  }
  if(warning.visible)danger.y=sea(danger.x,danger.z,t).h+1.6
 }
 function draw(t){
  beast.visible=t>=restUntil&&Math.hypot(p.x-X,p.z-Z)<2380
  if(!active){if(beast.visible)animate(t);return}
  const remain=points.reduce((n,e)=>n+e.h,phase===1?180:0)
  const percent=Math.ceil(remain*100/372)
  $('bossPanel').hidden=$('crownCue').hidden=false
  $('bossName').textContent='NERISSA'
  $('bossHp').textContent=percent+'%';$('bossFill').style.width=percent+'%'
  $('phase').textContent=phase===1?'I   /   '+points.length+' PLATES':'II   /   HEART'
  const w=sea(p.x,p.z,t)
  $('crownCue').textContent=phase===2?'HEART EXPOSED   /   FIRE':w.surge>=.75||p.y-w.h>=12?'FIRE NOW   /   BACK PLATES':'RIDE THE RING OR FIRE FROM 12 M UP'
  $('danger').hidden=!warning.visible
  if(warning.visible){
   $('danger').style.color='#ffb596'
   $('danger').textContent='TIDE LANCE   /   LEAVE THE CIRCLE   '+Math.max(0,warningAt-t).toFixed(1)
  }
 }
 function breakPlate(e,t){
  points=points.filter(k=>k!==e);e.ring.material.dispose()
  if(e.core)return true
  if(!points.length){
   phase=2;target(0,180,true);animate(t)
   api.message('PLATES BROKEN   /   TARGET THE HEART',1.3)
  }else api.message('PLATE SHATTERED   /   '+points.length+' LEFT',.8)
  return false
 }
 return {draw,start,step,reset,breakPlate,sink(t){restUntil=t+45}}
}
