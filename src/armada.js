import * as T from 'three'
import {station} from './awareness.mjs'
import {order,flagCount} from './horizon.mjs'
import {sea} from './surf.mjs'
import {arrival} from './torment.mjs'
import {Assault,formation,breeds} from './assault.mjs'
import {fleetRenderer,seaBattle} from './fleet'
const V=(...args)=>new T.Vector3(...args),$=id=>document.getElementById(id)
export function makeArmada(scene,reefs,size,message,open=false,fx){
 const group=new Assault(size),draw=fleetRenderer(scene,open?Math.max(72,size):size),battle=open?()=>{}:seaBattle(scene)
 let nextShot=1,live=0,nextRush=0,nearby=[],ram=null,flags=0,peace=false
 function contacts(list,hit,safe){nearby=list;ram=hit;peace=safe}
 function deploy(foes,p,yaw,t,cruise=false){
  flags=flagCount(size)
  for(let i=0;i<size;i++){
   const slot=order(i,size,cruise)
   unit(foes,p,yaw,t,{...slot,host:true,entry:t===0?0:1.6})
   if(cruise)station(foes.at(-1))
  }
 }
 function down(e){if(e.command)flags=Math.max(0,flags-1)}
 function reset(){flags=0;nextShot=nextRush=0}
 const arrows=Array.from({length:3},()=>{
  const a=document.createElement('i')
  a.className='incoming';a.hidden=true;$('hud').append(a);return a
 })
 function spawn(foes,p,yaw,t,boss,callBoss){
  const phase=group.poll(foes.length,t,boss,flags)
  if(!phase)return
  if(phase.boss)callBoss()
  const stage=group.stage
  if(phase.host)deploy(foes,p,yaw,t)
  else for(let i=0;i<phase.add;i++){
   const loc=formation(i,phase.add,stage,group.massive)
   if(stage!==3&&i%21===1)Object.assign(loc,{kind:'Reaver',height:3.4})
   if(stage!==3&&i%32===7)Object.assign(loc,{kind:'Ray',height:29})
   if(stage!==3&&i%32===11)Object.assign(loc,{kind:'Mender',height:16})
   loc.forward+=stage===1?85:stage===2?175:104
   loc.entry=stage===1&&t===0?0:1.25
   unit(foes,p,yaw,t,loc)
  }
  if(stage===2)message('REINFORCEMENTS   /   SECOND WAVE',1.6)
  if(phase.escort)message('VESPER   /   ESCORTS INBOUND',.96)
  $('leg').textContent=phase.host?'Dreadnought hunt':stage===3?'Storm Crown':'Assault 0'+stage+' / 02'
  $('missionTask').textContent=stage===3?'Vesper':'Hostiles'
 }
 function unit(foes,p,yaw,t,{kind,forward,side,height=breeds[kind].height,carrier,mult=1,host=false,advance=false,entry=0}){
   const far=host||forward>225
   let {x,z}=host?{x:p.x+side*Math.cos(yaw)-forward*Math.sin(yaw),z:p.z-side*Math.sin(yaw)-forward*Math.cos(yaw)}:arrival(p,yaw,side,forward,reefs,open||far)
   // The reef search can return the same gap for neighboring lanes.
   if(group.massive&&!host&&size<=144){
    for(let j=1;j<=18;j++){
     const crowded=foes.some(e=>Math.abs(e.height-height)<6&&(e.o.position.x-x)**2+(e.o.position.z-z)**2<36)
     if(!crowded)break
     const next=arrival(p,yaw+.095*Math.ceil(j/2)*(j%2?1:-1),side,forward+j*.5,reefs,open||far)
     x=next.x;z=next.z
    }
   }
   // Reinforcing flights start out at sea, then cruise toward their
   // assigned lane. Only carrier raiders have a timed arrival.
   if(entry&&!host&&!carrier&&forward>120){
    const stretch=1+225/Math.hypot(x-p.x,z-p.z)
    x=p.x+(x-p.x)*stretch;z=p.z+(z-p.z)*stretch
   }
   const o=new T.Object3D()
   const {hp,limit,reach,speed}=breeds[kind],id=group.serial++
   const large=kind==='Colossus',command=kind==='Dreadnought',fly=['Harrier','Mender','Ray','Dreadnought'].includes(kind)
   const support=kind==='Mender',reaver=kind==='Reaver',ray=kind==='Ray'
   o.position.set(x,sea(x,z,t).h+height,z)
   o.scale.setScalar(large?2.62:command?2.35:support?1.12:ray?1:fly?.9:kind==='Bloom'?1:reaver?.97:.81)
   o.rotation.y=Math.atan2(p.x-x,p.z-z)
   const orbit=id*2.39996
   // Open additional orbits so a large swarm surrounds the player in depth.
   const spread=group.massive?(Math.floor(id/5)%4)*8:0
   const station=320+(id%97)*9+Math.floor(id/180)*19
   foes.push({o,swarm:true,x,z,host,advance,station,wing:id>>5,command,deck:command?78:0,launchAt:t+4,entry,support,reaver,ray,carrier,plates:large?[26,26]:null,kind,reach,limit,height,speed,id,large,fly,orbit,
    h:hp*mult,max:hp*mult,stun:0,heat:0,velocity:V(),born:t,cd:t+(carrier?2.48:.92)+id%9*.21,
    range:command?68:reaver?17+(id%3)*3:ray?22+(id%5)*4:(large?51:fly?38:23)+(id%5)*4+spread})
 }
 function steer(e,p,t,dt,fire,from,rain=0){
  const q=e.o.position,age=t-e.born
  if(peace&&e.host)return
  if(t<e.patrolEnd){
   q.x-=dt*11
   q.y=sea(q.x,q.z,t).h+e.height+Math.sin(2*t+e.id)
   e.o.rotation.y=-Math.PI/2
   return
  }
  if(e.carrier)p=e.carrier.position
  const angle=e.orbit+(e.id%2?1:-1)*age*(e.fly?.44:.28)
  const x=p.x+Math.sin(angle)*e.range,z=p.z+Math.cos(angle)*e.range
  const d2=q.distanceToSquared(p),closing=d2>110**2
  const factor=Math.min(dt*1.9,dt*e.speed*(1+.25*rain)*(d2>224**2?4.2:closing?1.9:1)/Math.max(.1,Math.hypot(x-q.x,z-q.z)))
  if(e.reaver&&e.lost!==2&&e.cd<t&&t>nextRush&&d2<31*31){
   e.warn=t+.58;e.until=e.warn+.59;nextRush=t+.95;e.cd=t+4.9
   e.rush=V(p.x-q.x,0,p.z-q.z).normalize();e.connected=false
  }
  if(t<e.until){
   if(t>=e.warn){
    q.addScaledVector(e.rush,dt*54)
    if(!e.connected&&q.distanceToSquared(from)<5.5**2){e.connected=true;ram(8)}
   }
  }else{q.x+=(x-q.x)*factor;q.z+=(z-q.z)*factor}
  for(const [a,b] of reefs){
   const dx=q.x-a,dz=q.z-b
   if(Math.abs(dx)>24||Math.abs(dz)>24)continue
   const r=Math.hypot(dx,dz)
   if(r<24&&r>.001){q.x=a+24*dx/r;q.z=b+24*dz/r}
  }
  const base=sea(q.x,q.z,t).h
  const ground=e.height+Math.sin(t*2+e.id)+base
  const altitude=e.ray?6+25*(.5+.5*Math.cos(t*1.46+e.id)):Math.min(e.height,38)+4*Math.sin(t*2+e.id)
  q.y=e.fly?T.MathUtils.damp(q.y,Math.max(base+3,altitude*(1-.33*rain)+base*.15),2.6,dt):ground
  if(!e.fly&&!open)battle.avoid(q)

  q.y=Math.max(q.y,1)
  e.o.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
  e.o.rotation.z=Math.sin(t*2.4+e.id)*(e.fly?.35:.13)
  if(e.reaver)return
  if(e.support){
   if(t>=e.cd){
    let friend,nearest=48**2
    for(const ally of nearby){
     if(ally===e||!ally.swarm||ally.command||ally.h<=0||ally.h>=ally.max)continue
     const d=q.distanceToSquared(ally.o.position)
     if(d<nearest){friend=ally;nearest=d}
    }
    if(friend){
     friend.h=Math.min(friend.max,friend.h+12)
     fx.link(q,friend.o.position,0x43ffb6);fx.flash(friend.o.position,6,0x50ffca,.34)
     e.cd=t+2.65
    }else e.cd=t+.42
   }
   return
  }
  if(e.carrier){
   if(t>=e.cd&&q.distanceToSquared(p)<78**2){
    const dtLead=q.distanceTo(p)/27
    fire(q,p.clone().add(V(dtLead*(e.carrier.userData.vx??10),3.5,dtLead*(e.carrier.userData.vz||0))),true,false,e.carrier)
    e.cd=t+3.8
   }
   return
  }
  if(e.kind!=='Bloom'&&e.cd<=t&&nextShot<=t&&d2<(e.command?110:78)**2&&(!e.ray||q.y<34)){
   e.cd=t+(e.command?1.55:e.large?1.4:2.25)*(1-.14*rain)
   nextShot=t+(group.stage===3?.26:group.massive?.13:.18)
   fire(q,from,true,false)
   if(e.command)for(const k of [-1,1])fire(q,from.clone().add(V(7*k,1,0)),true,false)
  }
 }
 const projected=V()
 function render(foes,t,c,p){
  draw(foes,t,c);battle(t)
  $('fleetStatus').hidden=!flags
  $('fleetStatus').textContent=!flags?'':flags+' DREADNOUGHT'+(flags===1?'':'S')+'  /  GOLD RINGS' 
  $('sunk').textContent=group.defeated+' DOWN'
  live=foes.length
  $('goal').textContent=group.stage<3?String(live):'+ '+Math.max(0,live-1)+' escort'+(live===2?'':'s')
  let count=0
  const sectors=new Set()
  for(const e of nearby){
   if(e.angry===false)continue
   if(count===3)break
   if(e.o.position.distanceToSquared(p)>95*95)continue
   projected.copy(e.o.position).applyMatrix4(c.matrixWorldInverse)
   const {x,y,z}=projected
   if(z<0&&Math.abs(x)<-z*c.aspect*.51&&Math.abs(y)<-z*.46)continue
   const angle=Math.atan2(-y,x)
   const sector=Math.round(angle*3)
   if(sectors.has(sector))continue
   sectors.add(sector)
   const a=arrows[count++]
   a.hidden=false
   a.style.transform='rotate('+angle+'rad) translateX(min(31vh,36vw))'
   a.style.background=e.boss?'#ffdd6d':'#ff5276'
  }
  while(count<arrows.length)arrows[count++].hidden=true
 }
 return {spawn,unit,steer,render,group,contacts,deploy,down,reset,avoid:battle.avoid}
}
