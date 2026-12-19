import * as T from 'three'
import {sea} from './surf.mjs'
import {intercept} from './gunnery.mjs'
const V=(...a)=>new T.Vector3(...a)
export function makeDirector(){
 const hud=document.getElementById('director')
 let recent=null,until=0
 const slots=Array.from({length:6},(_,i)=>{
  const n=document.createElement('span')
  n.className='track44';n.textContent=i+1;hud.append(n);return n
 })
 const lead=hud.querySelector('i'),readout=hud.querySelector('b')
 function project(node,q,c){
  const v=q.clone().project(c)
  node.hidden=Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1
  node.style.left=(50+50*v.x)+'%';node.style.top=(50-50*v.y)+'%'
 }
 return (guns,t,c,enabled,mark,muzzle,beam,cool,status)=>{
  hud.hidden=!enabled
  if(!enabled){recent=null;return}
  const tracking=guns.right!==null&&!guns.chord&&t-guns.right>=.23
  slots.forEach((slot,i)=>{
   const e=guns.locks[i]
   if(tracking&&e?.h>0)project(slot,e.o.position,c)
   else slot.hidden=true
  })
  if(mark){recent=mark;until=t+.42}
  else if(recent?.h>0&&t<until)mark=recent
  lead.hidden=true
  if(!beam&&mark?.h>0&&mark.velocity?.lengthSq()>1){
   const point=intercept(muzzle,mark.o.position,mark.velocity)
   if(point.distanceToSquared(mark.o.position)>.04)project(lead,point,c)
  }
  const timer=n=>n>t?(n-t).toFixed(1):'OK'
  readout.textContent=tracking?(cool?'RELOAD  '+cool.toFixed(1):status.name==='MISSILES'?'LOCK  '+guns.locks.length+' / 6  ·  RELEASE':status.name+'   '+Math.round(status.charge*100)+'%'):
    'CAP '+Math.floor(status.energy)+'    /    L+R  '+timer(guns.ready.barrage)
  readout.classList.toggle('tracking',tracking)
 }
}

// Torpedoes follow the local water surface. Only their foam trails are above it.
export function navalStep(b,q,t,dt,foes,fx,hit,swell){
 const torp=b.special==='torpedo',flak=b.special==='flak'
 if(torp){
  const h=sea(q.x,q.z,t).h
  q.y=h-.8
  if((b.foam-=dt)<=0){
   b.foam=.055
   for(const side of [-1,1]){
    const drift=V(b.v.z*side*.11,1,-b.v.x*side*.11).addScaledVector(b.v,-.26)
    fx.streak(V(q.x,h+.22,q.z),0xcaffff,drift,2.3,.17,.42,3)
   }
  }
 }
 let victim=null
 for(const e of foes){
  if(e.h<=0||b.passed?.has(e))continue
  const v=e.o.position,r=e.reach||(e.boss?5:2.6)
  if(torp){
   if(v.y-q.y>r+6||Math.hypot(q.x-v.x,q.z-v.z)>r+2)continue
  }else if(q.distanceToSquared(v)>(r+(flak&&(e.fly||e.air||v.y>9)?6:0))**2)continue
  victim=e;break
 }
 if(!victim&&!(torp&&b.life<=dt))return
 const dir=b.v.clone().normalize()
 if(b.special==='pierce'){
  b.passed.add(victim)
  hit(victim,56,b.altitude,false,2,{dir,heavy:true,point:q,color:0xffb446,move:'SABOT',ordnance:true})
  if(b.passed.size>=4)b.life=0
 }else b.life=0
 const radius=torp?25:flak?15:b.special==='cluster'?12:9
 const color=torp?0x6cffff:flak?0xffc46b:0xff8642
 fx.flash(q,radius,color,.25)
 if(torp||b.special==='barrage'||b.special==='cluster')swell?.(q,t,torp?3.3:1.55)
 if(torp){
  const surface=q.clone();surface.y+=1
  fx.pulse(surface,radius,0xbcffff,.72);fx.flash(surface,24,0x8defff,.35)
  for(let i=0;i<30;i++){
   const a=i*2.4,r=4+i%9
   fx.streak(surface,i%2?0xaaffff:0xffffff,V(Math.cos(a)*r,16+i%18,Math.sin(a)*r),4,.26,.86,35)
  }
 }else{
  for(let i=0;i<9;i++)fx.streak(q,color,V(Math.cos(i*2.4)*20,(i-4)*5,Math.sin(i*2.4)*20),2,.12,.23,12)
 }
 for(const e of foes){
  if(e.h<=0||b.passed?.has(e))continue
  const d=q.distanceTo(e.o.position)
  if(d>radius+(e.reach||2))continue
  if(torp&&e.o.position.y>q.y+10+(e.reach||2))continue
  const power=torp?105:flak?(e.fly||e.air||e.o.position.y>9?42:15):b.special==='cluster'?18:24
  hit(e,power*(e===victim?1:1-.65*Math.min(1,d/radius)),b.altitude,false,1.4,
   {dir,heavy:torp,point:q,color,move:b.special,secondary:e!==victim,ordnance:true})
 }
}
