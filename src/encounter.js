import * as T from 'three'
import {makeArmada} from './armada'
import {sea} from './surf.mjs'
import {waves,stats,arrival,hazardHit,nextPattern,breakHeight} from './torment.mjs'
import {creature} from './fauna'

const V=(...a)=>new T.Vector3(...a),$=id=>document.getElementById(id)
export function makeEncounter(scene,reefs,fx,sound,message,size=0,open=false){
 const armada=size?makeArmada(scene,reefs,size,message,open,fx):null
 let active=!open,stage=-1,remaining=0,next=0,boss=null,alarm=null
 const red=0xff376e,orange=0xffc452
 const geom=new T.RingGeometry(.95,1,96).rotateX(-Math.PI/2)
 const pos=geom.attributes.position
 const ring=new T.Mesh(geom,new T.MeshBasicMaterial({color:red,transparent:true,opacity:.88,side:T.DoubleSide,depthWrite:false}))
 ring.frustumCulled=false;ring.visible=false;scene.add(ring)
 const shaft=new T.Mesh(new T.CylinderGeometry(.35,1.2,110,8),new T.MeshBasicMaterial({color:0xc58aff,transparent:true,opacity:.19,depthWrite:false}))
 scene.add(shaft);shaft.visible=false
 // Keep the warning translucent. Only the impact draws the branching bolt.
 const bolt=new T.Group()
 const branch=(points,width,color)=>{
  const path=new T.CurvePath()
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]))
  const g=new T.TubeGeometry(path,60,width,5,false)
  bolt.add(new T.Mesh(g,new T.MeshBasicMaterial({color})))
 }
 const spine=[V(),V(2,5,0),V(-1,9,0),V(4,16,1),V(3,19,0),V(8,28,-1),V(4,36,1),V(14,55,0),V(9,85,0)]
 branch(spine,.27,0xffeeff)
 branch([spine[3],V(-3,18,-1),V(-4,23,-2),V(-11,28,-3)],.1,0xc6aaff)
 branch([spine[5],V(12,25,-1),V(14,20,-2),V(17,19,-2)],.11,0xeaddff)
 scene.add(bolt);bolt.visible=false
 let fadeAt=-1
 function spawn(foes,p,yaw,t){
  if(armada)return armada.spawn(foes,p,yaw,t,boss,()=>{
   stage=1
   classicWave(foes,p,yaw,t)
  })
  classicWave(foes,p,yaw,t)
 }
 function classicWave(foes,p,yaw,t){
  stage++
  remaining=waves[stage].length
  for(const [kind,side,forward] of waves[stage]){
   const {x,z}=arrival(p,yaw,side,forward+105,reefs,true),{hp,reach,delay,heat}=stats[kind]
   const e={...creature(kind),x,z,kind,h:hp,max:hp,heat:0,limit:heat,stun:0,reach,cd:delay,turn:0,born:t,side:side>0?1:-1,velocity:V()}
   e.entry=stage||t>0?1.25:0
   e.originScale=e.o.scale.x
   e.height=e.boss?15:kind==='Razorfin'?4:18
   e.o.position.set(x,e.height+sea(x,z,t).h,z)
   e.o.rotation.y=Math.atan2(p.x-x,p.z-z)
   scene.add(e.o);foes.push(e)
   if(e.boss){boss=e;$('bossPanel').hidden=false}
   if(stage)fx.pulse(e.o.position,10,0xffb453,.68)
  }
  $('leg').textContent=boss?'Final encounter':'Wave 0'+(stage+1)+' / 02'
  $('missionTask').textContent=boss?'Defeat Vesper':'Break the line'
  if(stage)message(boss?'VESPER   /   STORM CROWN':'WAVE 02   /   BELLWRAITH',1.45)
  next=0
 }
 function clearAlarm(){
  ring.visible=shaft.visible=false;alarm=null;$('danger').hidden=true
 }
 function down(e,t){
  if(armada){
   armada.group.defeated++;armada.down(e)
   if(e.boss)clearAlarm()
   return !!e.boss
  }
  remaining--
  if(alarm?.owner===e)clearAlarm()
  if(!remaining&&!boss)next=t+2
  return !remaining&&!!boss
 }
 function tell(owner,p,t){
  const type=nextPattern(owner),surge=type==='Surge',duration=owner.enraged?1.18:1.6
  const center=(surge?owner.o.position:p).clone()
  alarm={owner,center,type,until:t+duration,duration,radius:0,done:false}
  ring.visible=true;ring.material.color.setHex(surge?orange:red)
  shaft.visible=!surge;shaft.position.set(center.x,48,center.z)
  sound(surge?230:515,.28)
 }
 function danger(t,dt,p,hit){
  if(!alarm)return
  const a=alarm,{center:q,owner,type}=a,dist=Math.hypot(p.x-q.x,p.z-q.z)
  const left=a.until-t,surge=type==='Surge'
  if(left<=0){
   const last=a.radius
   a.radius=surge?-left*50:13
   if(!a.done&&hazardHit(type,dist,p.y-sea(p.x,p.z,t).h,last,a.radius)){
    hit(surge?20:16);a.done=true
   }
   if(!surge||a.radius>=145){
    if(!surge){
     q.y=sea(q.x,q.z,t).h+1
     bolt.position.copy(q);bolt.rotation.y=t;fadeAt=t+.32
     fx.flash(q,31,0xca88ff);fx.pulse(q,14,red,.45)
     for(let i=0;i<9;i++)fx.streak(q,0xe3baff,V(Math.sin(i)*8,35,Math.cos(i)*8),18,.36,.35,0)
    }
    clearAlarm();return
   }
  }
  const node=$('danger')
  node.hidden=false
  node.textContent=surge?(left>0?'SURGE   /   JUMP OVER THE RING':'SURGE   /   JUMP OR DASH'):'LIGHTNING   /   LEAVE THE CIRCLE'
  if(left>0)node.textContent+='   '+(Math.ceil(left*10)/10).toFixed(1)+' s'
  if(!surge&&dist>=13)node.textContent='LIGHTNING   /   CLEAR'
  node.style.color=!surge&&dist>=13?'#8bffdf':surge?'#ffe391':'#ffadc7'
 }
 function update(foes,p,yaw,t,dt,hit){
  if(armada&&active)spawn(foes,p,yaw,t)
  if(next&&t>=next)spawn(foes,p,yaw,t)
  if(boss&&!boss.enraged&&boss.h<=boss.max*.5&&boss.h>0){
   boss.enraged=true;boss.shielded=true;boss.turn=0;boss.cd=.65;boss.stun=0;boss.heat=0
   clearAlarm();message('PHASE II   /   TEMPEST',1.35)
   fx.flash(boss.o.position,32,0xe17aff)
  }
  danger(t,dt,p,hit)
 }
 function steer(e,p,t,dt,fire,from,rain=0){
  if(e.swarm)return armada.steer(e,p,t,dt,fire,from,rain)
  const q=e.o.position,age=t-e.born,d=V(p.x-q.x,0,p.z-q.z),r=d.length()
  d.normalize()
  const fast=e.kind==='Razorfin',bell=e.kind==='Bellwraith'
  const height=sea(q.x,q.z,t).h*(fast?1:.36)+e.height+Math.sin(age*(fast?3:1.65))*(fast?.84:3)
  q.y=T.MathUtils.damp(q.y,height,6,dt)
  e.o.rotation.y=Math.atan2(d.x,d.z)
  const ideal=fast?28:bell?52:55
  const speed=T.MathUtils.clamp((r-ideal)*.79,-10,fast?23:15)
  const lateral=fast?15*Math.sin(age*1.7)*e.side:Math.sin(age*.85)*(e.enraged?11:6)
  q.addScaledVector(d,dt*speed);q.x+=d.z*lateral*dt*(1+rain*.38);q.z-=d.x*lateral*dt*(1+rain*.38)
  for(const [x,z] of reefs){
   const a=q.x-x,b=q.z-z,len=Math.hypot(a,b)
   if(len<26&&len>0){q.x=x+26*a/len;q.z=z+26*b/len}
  }
  if(r>110)return
  if(!fast&&!e.boss&&e.lost!==2&&t>=(e.volleyAt||0)){
   e.volleyAt=t+1.1-.18*rain;fire(q,from,true,false)
  }
  e.cd-=dt
  if(e.cd<=0){
   if(!fast&&!alarm&&e.lost!==2){tell(e,p,t);e.cd=e.boss?(e.enraged?3.1:4.5):3.8}
   if(fast){fire(q,from,true,false);e.cd=.88}
  }
  if(e.boss&&t>=(e.burst??e.born+1)){
   for(const side of [-1,0,1])fire(q,from.clone().add(V(d.z,0,-d.x).multiplyScalar(side*(e.enraged?9:6))),true,false)
   e.burst=t+(e.enraged?.76:1.22)
  }
 }
 function draw(t,clearance,auto,foes,c,p){
  bolt.visible=t<fadeAt
  const cue=$('crownCue')
  cue.hidden=!boss?.shielded&&(stage!==0||auto||t>9)
  if(!cue.hidden)cue.textContent=boss?.shielded?
   (clearance>=breakHeight?'FIRE NOW   /   BREAK CROWN':'CROWN SHIELD   /   FIRE FROM 8 M UP'):
   'X OR MIDDLE CLICK   /   LOCK ON'
  if(armada)armada.render(foes,t,c,p)
  else $('goal').textContent=boss?'':next?'Clear':remaining+' left'
  if(boss){
   $('bossFill').style.width=100*Math.max(0,boss.h)/boss.max+'%'
   $('phase').textContent=boss.shielded?'II   SHIELDED':boss.stun>0?'STAGGERED':boss.enraged?'II   TEMPEST':'I   STORM CROWN'
   $('bossHp').textContent=Math.ceil(100*Math.max(0,boss.h)/boss.max)+'%'
  }
  if(!alarm)return
  const {center:q,type,radius,until}=alarm
  const r=type==='Surge'?Math.max(7,radius):13
  for(let i=0;i<=96;i++){
   const a=i*Math.PI/48,x=Math.cos(a),z=-Math.sin(a),inner=r-Math.min(2.7,r*.09)
   for(let j=0;j<2;j++){
    const k=j?r:inner,u=q.x+x*k,v=q.z+z*k
    pos.setXYZ(i+97*j,u,sea(u,v,t).h+.74,v)
   }
  }
  pos.needsUpdate=true
  if(shaft.visible)shaft.scale.x=shaft.scale.z=.35+1.4*Math.max(0,1-(until-t)/alarm.duration)
 }
 function reset(start=false){
  active=start;stage=-1;next=0;fadeAt=-1;clearAlarm()
  if(boss)scene.remove(boss.o)
  boss=null;$('bossPanel').hidden=$('crownCue').hidden=true
  armada.reset()
  armada.group.stage=armada.group.serial=armada.group.defeated=0
 }
 return {spawn,down,update,steer,draw,reset,lightning(p,t){if(!alarm)tell({},p,t)},deploy:armada?.deploy,contacts:armada?.contacts,unit:armada?.unit,avoidShips:armada?.avoid}
}
