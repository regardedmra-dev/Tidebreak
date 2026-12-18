import * as T from 'three'
import {sculpture} from './fleet'
import {sea} from './surf.mjs'
import {missions} from './tides.mjs'
import {officers,relics,forts,signals,restore,light,bit,upgrades} from './command.mjs'
import {repel} from './fronts.mjs'
const $=id=>document.getElementById(id),V=(...a)=>new T.Vector3(...a),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const navy=0x193154,metal=0x577593,cyan=0x65ffef,gold=0xffc354
const icons=['✦','◈','☀']
function vessel(type){
 return sculpture((box,gem,tower)=>{
  if(type==='hq'){
   box(navy,0,.3,0,27,9,78);box(metal,0,5,0,30,1,82)
   for(const k of [-1,1]){
    box(cyan,k*13,5.6,0,.34,.18,78);box(gold,k*5,5.6,0,.17,.15,75)
    for(let j=0;j<3;j++){
     gem(0xddebff,k*9,6,j*17-21,1,1,5);gem(navy,k*9,6.1,j*17-21,4,.5,1.4)
    }
   }
   for(let j=0;j<9;j++)box(0xffffff,0,5.6,j*8-32,.35,.1,4)
   box(navy,10,10,-8,7,10,15);box(cyan,10,13,-8,7.3,1,15.3)
   box(metal,10,18,-8,.7,13,.7);box(gold,10,23,-8,6,.8,.8)
  }else if(type==='fort'){
   tower(navy,0,0,0,17,12,17);tower(metal,0,6,0,14,2,14)
   for(const k of [-1,1]){
    tower(navy,k*8,10,0,4,11,4);box(metal,k*8,15,3,2,2,10)
   }
   tower(metal,0,16,0,1.4,26,1.4)
  }else if(type==='monster'){
   for(let i=0;i<6;i++){
    gem(navy,0,1-i*.35,-i*4,7-i,5-i*.51,7)
    gem(0xff4b87,0,6-i*.5,-i*4,1,4,2)
   }
   for(const k of [-1,1]){gem(gold,k*3,2,4,1.6,1,1.8);gem(metal,k*7,0,-2,8,1.3,4)}
  }else if(type==='plane'){
   gem(cyan,0,0,0,1,1,5);gem(metal,0,0,0,6,.5,1.7)
  }else{
   gem(navy,0,0,0,5,3,13);box(metal,0,2,0,7,1,16)
   for(let i=-1;i<=1;i++)box(type==='aid'?cyan:gold,0,3,i*5,5,2,4)
   if(type==='aid'){box(0xffffff,0,8,0,1,10,1);box(0xff5757,0,10,0,6,1,1)}
  }
 })
}
export function fleetCommand(scene,p,save,api,store,storm){
 const state=save.command=restore(save.command,save.done)
 let time=0,sky=light(state.clock),tracking=null,tab=0,next=12,signal=null,previous=-1,ready=0,healAt=0,shotAt=0,skillAt=0,airAt=0
 let destination=null,active=false,pulse=[],crew=null,crewIndex=-1
 const tell=s=>api.message(s,2),mat=new T.MeshBasicMaterial({vertexColors:true})
 function model(type){
  const o=new T.Mesh(vessel(type),mat);scene.add(o);o.visible=false;return o
 }
 const base=model('hq'),events=['aid','cargo','monster'].map(model),jets=[model('plane'),model('plane')]
 const beam=new T.Mesh(new T.ConeGeometry(10,75,20,1,true),new T.MeshBasicMaterial({color:0xbcfaff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide}))
 scene.add(beam);beam.visible=false
 const posts=forts.map((site,i)=>{
  const o=model('fort');o.position.set(site.x,0,site.z)
  const flag=new T.Mesh(new T.OctahedronGeometry(4),new T.MeshBasicMaterial())
  flag.position.y=31;o.add(flag)
  return {o,flag,site,i,plane:model('plane'),fire:0}
 })
 // A saved carrier anchors off the home port until ordered to redeploy.
 base.position.set(state.anchor.x,0,state.anchor.z)
 const hq={name:'Kestrel HQ',get x(){return base.position.x},get z(){return base.position.z}}
 const log=$('fleet51')
 function refresh(){
  const before=state.mask,old=state.weapon
  Object.assign(state,restore(state,save.done))
  if(state.mask!==before)tell('NEW CREW   /   I   HANGAR')
  else if(old!==state.weapon)tell('NEW WEAPON   /   O   FIRE')
  store()
 }
 function track(point){api.clearRoute?.();tracking=point;api.menu('');tell('COURSE   /   '+point.name.toUpperCase())}
 function panel(){
  const el=$('command51'),count=forts.filter((_,i)=>bit(state.captured,i)).length
  const box=(title,desc,action='',key='',disabled=false)=>'<div><span><b>'+title+'</b><small>'+desc+'</small></span>'+(action?'<button data-cmd="'+key+'" '+(disabled?'disabled':'')+'>'+action+'</button>':'')+'</div>'
  let content=''
  if(tab===0){
   content+=signal?box(signal.name,Math.ceil(signal.until-time)+' s remaining · '+Math.round(dist(p,signal))+' m · G to engage','Track','signal',active):box('Radio watch','Waiting for the next sea contact')
   for(const [i,site] of forts.entries()){
    const owned=bit(state.captured,i),on=bit(state.patrol,i)
    content+=box(site.name,(owned?'Allied':'Hostile')+' · '+Math.round(dist(p,site))+' m · '+(owned?'Defends '+(site.lane?'west':'east')+' route':'G within 95 m to attack'),owned?on?'Recall patrol':'Launch patrol':'Track',owned?'patrol'+i:'fort'+i,!owned&&active)
   }
   content+=box('Territory　'+count+' / 3','Defensive flights intercept nearby raids. Hostile bases reinforce Seven Tides bosses.')
  }else if(tab===1){
   content+=box('Kestrel　/　'+(state.hq?'Mobile carrier':'Abandoned'),state.hq?Math.round(dist(p,hq))+' m · G within 55 m to resupply':'Clear Kestrel Anchorage or Frostwake Sound to restore the carrier.',state.hq?'Call carrier':'','call',active)
   if(state.hq)content+=box('Navigation',destination?'Underway · 32 m/s':'At anchor','Track HQ','hq',active)
   upgrades.forEach((name,i)=>content+=box(name,['Restore 5 hull every 4 s within 100 m','Two interceptors attack enemies within 175 m','Reduce boss weapon cooldowns by 25%'][i],bit(state.upgrades,i)?'Installed':'2 shards','build'+i,!state.hq||bit(state.upgrades,i)||save.shards<2))
  }else if(tab===2){
   officers.forEach(([name,role,desc],i)=>content+=box(icons[i]+'　'+name+' · '+role,bit(state.mask,i)?desc:'Clear '+missions[i===2?6:2].site,bit(state.mask,i)?state.crew===i?'On duty':'Deploy':'Locked','crew'+i,!bit(state.mask,i)||state.crew===i))
   content+=box('Flight roster','One rescued pilot flies alongside your usual wingmate. Change assignments here between encounters.')
  }else{
   relics.forEach(([name,desc,cd],i)=>{
    const owned=save.done.includes('tide'+(i+1))
    content+=box(name,owned?desc+' · '+cd+' s':'Defeat '+missions[i].boss,owned?state.weapon===i?'Equipped':'Equip':'Locked','weapon'+i,!owned||state.weapon===i)
   })
  }
  el.innerHTML='<header>'+['Operations','Carrier','Hangar','Boss arms'].map((s,i)=>'<button data-cmd="tab'+i+'" class="'+(tab===i?'on':'')+'">'+s+'</button>').join('')+'</header><article>'+content+'</article><footer>'+save.shards+' SHARDS　 /　 '+state.raids+' SIGNALS CLEARED　 ·　 I TO CLOSE</footer>'
  for(const btn of el.querySelectorAll('button'))btn.onclick=()=>{
   const code=btn.dataset.cmd,i=+code.slice(-1)
   if(code.startsWith('tab'))tab=i
   if(code==='signal')return track(signal)
   if(code.startsWith('fort'))return track(forts[i])
   if(code==='hq')return track(hq)
   if(code==='call'){
    destination=p.clone().add(V(-48,0,0));return track(hq)
   }
   if(code.startsWith('patrol'))state.patrol^=1<<i
   if(code.startsWith('build')){state.upgrades|=1<<i;save.shards-=2}
   if(code.startsWith('crew'))state.crew=i
   if(code.startsWith('weapon'))state.weapon=i
   store();panel()
  }
 }
 function generate(){
  const kind=(previous+1+Math.floor(Math.random()*(previous<0?3:2)))%3
  previous=kind
  let a=Math.random()*Math.PI*2,x,z
  for(let attempt=0;attempt<16;attempt++,a+=2.4){
   x=T.MathUtils.clamp(p.x,-1100,1100)+Math.cos(a)*315
   z=T.MathUtils.clamp(p.z,-1100,350)+Math.sin(a)*315
   if(api.openWater(x,z)&&forts.every(v=>dist(v,{x,z})>110))break
  }
  signal={name:signals[kind],kind,x,z,home:x,until:time+105,phase:a}
  tell('RADIO   /   '+signal.name.toUpperCase()+'   ·   I TO TRACK')
 }
 function available(){
  if(tracking&&dist(p,tracking)<(tracking===hq?55:95))return tracking
  if(signal&&dist(p,signal)<95)return signal
  return forts.find((v,i)=>!bit(state.captured,i)&&dist(p,v)<95)||(state.hq&&dist(p,hq)<55?hq:null)
 }
 function engage(site){
  if(site===hq){api.supply();tell('KESTREL   /   RESUPPLIED');return null}
  const fort=forts.indexOf(site),kind=site.kind
  const group=fort>=0?['Colossus','Harrier','Reaver','Ray','Mender','Skitter','Colossus']:kind===0?['Skitter','Harrier','Reaver']:kind===1?['Ray','Reaver','Mender','Harrier']:['Colossus','Ray','Harrier']
  group.forEach((unit,i)=>storm.unit(api.foes(),p,0,time,{kind:unit,forward:52+12*(i%2),side:(i-(group.length-1)/2)*13,entry:.55}))
  if(kind===2){
   const monster=api.foes()[0];scene.add(events[2])
   monster.kind='Leviathan';monster.swarm=false;monster.large=true;monster.plates=null
   monster.h=monster.max=2800;monster.reach=7;monster.animate=()=>{};monster.beast=true
   monster.o=events[2];monster.o.visible=true;monster.cd=1
  }
  tracking=null
  return {deadline:time+(kind===0?55:kind===1?75:180),id:'haven',operation:'sortie',site,fort,center:V(site.x,0,site.z),begin:time}
 }
 function settle(e,won){
  if(e.fort>=0){
   if(won){state.captured|=1<<e.fort;state.patrol|=1<<e.fort;save.shards+=2}
  }else{
   if(won){state.raids++;save.shards+=[2,4,5][e.site.kind]}
   signal=null;next=time+28
  }
  return won?e.site.name.toUpperCase()+'   /   +'+(e.fort>=0?2:[2,4,5][e.site.kind])+' SHARDS':'WITHDRAWN'
 }
 function fire(t,deep){
  if(t<ready){tell('RECHARGING  '+Math.ceil(ready-t)+' S');return}
  const i=state.weapon
  if(!deep&&i<0){tell('DEFEAT A SEVEN TIDES BOSS FIRST');return}
  const targets=api.targets().filter(e=>e.h>0&&!e.shielded&&!e.titan&&dist(p,e.o.position)<(deep?48:i===4?42:i===6?65:150)).sort((a,b)=>dist(p,a.o.position)-dist(p,b.o.position))
  const first=targets[0]
  if(!first){tell('NO CONTACT IN RANGE');return}
  const color=deep?cyan:missions[i].color
  const hit=(e,n,from=p)=>{api.fx.link(from,e.o.position,color);api.strike(e,n,color)}
  if(deep){api.fx.pulse(p,48,color,.6);for(const e of targets)hit(e,175)}
  else if(i===0)for(const e of targets.slice(0,4))for(const sign of [-1,1])hit(e,120,p.clone().add(V(sign*3,2,0)))
  else if(i===1){
   const q=first.o.position;api.fx.pulse(q,26,color,.55)
   for(const e of targets)if(dist(q,e.o.position)<26){e.slowUntil=t+5;hit(e,180)}
  }else if(i===2){for(let k=0;k<6;k++)api.rocket(targets[k%targets.length],k)}
  else if(i===3){let last=p;for(const e of targets.slice(0,8)){hit(e,195,last);last=e.o.position}}
  else if(i===4){api.fx.pulse(p,42,color,.4);for(const e of targets){e.stun=1.4;hit(e,140)}}
  else if(i===5)pulse=[t,t+.4,t+.8]
  else{api.screen(65);api.fx.pulse(p,65,color,.6);for(const e of targets)hit(e,320)}
  ready=t+(deep?3:relics[i][2]*(bit(state.upgrades,2)?.75:1))
  tell(deep?'DEPTH CHARGE':relics[i][0].toUpperCase())
 }
 const pilots=[]
 function step(t,dt,event,raids){
  time=t;active=!!event
  const deep=event?.tide?.deep||api.diving()
  state.clock=(state.clock+dt)%360;sky=light(state.clock)
  if(!active){
   if(!signal&&t>=next)generate()
   if(signal){
    const x=signal.home+Math.sin(t*.045+signal.phase)*[0,90,135][signal.kind]
    if(api.openWater(x,signal.z))signal.x=x
    if(t>signal.until){if(tracking===signal)tracking=null;signal=null;next=t+18}
   }
  }else if(signal)signal.until+=dt
  for(const [i,o] of events.entries()){
   o.visible=!!signal&&signal.kind===i&&(!active||event.site===signal)
   if(!o.visible)continue
   if(!o.parent)scene.add(o)
   if(!active||i!==2){
    o.position.set(signal.x,sea(signal.x,signal.z,t).h+1,signal.z)
    o.rotation.y=Math.sin(t*.045+signal.phase)*1.4
   }
  }
  if(event?.site===signal&&signal&&signal.kind===1){
   const x=signal.x+Math.cos(signal.phase)*dt*5,z=signal.z+Math.sin(signal.phase)*dt*5
   if(api.openWater(x,z)){signal.x=x;signal.z=z}
   else signal.phase+=Math.PI*.75
   event.center.set(signal.x,0,signal.z)
  }
  if(destination){
   const d=dist(base.position,destination)
   if(d<1){destination=null;tell('KESTREL   /   ON STATION')}
   else{base.position.x+=(destination.x-base.position.x)*Math.min(1,dt*32/d);base.position.z+=(destination.z-base.position.z)*Math.min(1,dt*32/d)}
  }
  state.anchor.x=base.position.x;state.anchor.z=base.position.z
  base.visible=state.hq&&!deep&&dist(p,hq)<850
  base.position.y=sea(hq.x,hq.z,t).h*.36
  const enemies=api.targets()
  const nearest=(q,r)=>enemies.find(e=>e.h>0&&!e.titan&&!e.shielded&&dist(q,e.o.position)<r)
  if(base.visible&&bit(state.upgrades,0)&&dist(p,hq)<100&&t>=healAt){api.heal(5);healAt=t+4}
  for(const [i,o] of jets.entries()){
   o.visible=i<2&&base.visible&&bit(state.upgrades,1)
   if(!o.visible)continue
   if(!o.parent)scene.add(o)
   const a=t*.9+i*Math.PI
   o.position.set(hq.x+Math.sin(a)*55,25+3*Math.sin(t*2),hq.z+Math.cos(a)*55);o.rotation.y=a+Math.PI/2
   if(t>airAt){const e=nearest(hq,175);if(e){api.shoot(o.position,e,24,cyan);airAt=t+.33}}
  }
  for(const post of posts){
   const {o,site,flag,i,plane}=post
   const owned=bit(state.captured,i)
   o.visible=!deep&&dist(site,p)<900;flag.material.color.setHex(owned?cyan:0xff3754);flag.rotation.y=t
   plane.visible=!deep&&bit(state.patrol,i)
   if(!plane.visible)continue
   const raid=raids.find(f=>f.active&&f.index===site.lane)
   const goal=raid||site
   const dx=goal.x+Math.sin(t)*32-plane.position.x,dz=goal.z+Math.cos(t)*32-plane.position.z
   if(!plane.userData.ready){plane.position.set(site.x,26,site.z);plane.userData.ready=true}
   const k=Math.min(1,dt*45/Math.max(1,Math.hypot(dx,dz)))
   plane.position.x+=dx*k;plane.position.z+=dz*k;plane.rotation.y=Math.atan2(dx,dz)
   if(!active&&raid&&dist(plane.position,raid)<47&&save.fronts.lanes[site.lane].elapsed>=0){
    repel(save.fronts,site.lane);tell(site.name.toUpperCase()+'   /   RAID INTERCEPTED');store()
   }
   if(t>post.fire){const e=nearest(plane.position,95);if(e){api.shoot(plane.position,e,28,cyan);post.fire=t+.55}}
  }
  if(crewIndex!==state.crew){
   if(crew)crew.root.visible=false
   crewIndex=state.crew
   crew=pilots[crewIndex]??=api.pilot(crewIndex,officers[crewIndex][3])
  }
  const reserve=crew&&api.id()===officers[state.crew][0].toLowerCase()
  if(reserve&&!pilots[3])pilots[3]=api.pilot(3,0x96efff)
  if(pilots[3]){
   const kai=pilots[3],yaw=api.heading()
   kai.root.visible=reserve&&!deep
   if(kai.root.visible){
    kai.root.position.set(p.x+7*Math.cos(yaw),p.y+.55,p.z-7*Math.sin(yaw))
    kai.root.rotation.y=yaw;kai.animate(t)
    if(t>shotAt){const e=nearest(p,135);if(e)api.shoot(kai.root.position.clone().add(V(0,2,0)),e,16,0x65eaff);shotAt=t+.36}
   }
  }
  if(crew){
   const idx=state.crew,tint=officers[idx][3],q=crew.root.position,yaw=api.heading()
   crew.root.visible=!deep&&api.id()!==officers[crewIndex][0].toLowerCase()
   q.set(p.x+7*Math.cos(yaw),p.y+.55+.3*Math.sin(3*t),p.z-7*Math.sin(yaw))
   crew.root.rotation.y=yaw;crew.animate(t)
   if(crew.root.visible&&t>=shotAt){
    const e=nearest(p,135)
    if(e){
     const origin=q.clone().add(V(0,1.8,0))
     if(idx===1){
      api.fx.link(origin,e.o.position,tint);api.strike(e,42,tint)
      if(!e.boss&&!e.large)e.stun=.65
     }else for(const sign of (idx===2?[-1,1]:[0]))api.shoot(origin.clone().add(V(sign,0,0)),e,idx===2?9:14,tint)
     shotAt=t+[.42,.9,.56][idx]
     if(t>=skillAt&&idx!==1){
      if(idx===0){api.heal(6);api.fx.link(origin,p,tint)}
      else{api.screen(17);api.fx.pulse(p,17,tint,.4)}
      skillAt=t+(idx===0?12:6)
     }
    }else shotAt=t+.22
   }
  }
  if(pulse.length&&t>=pulse[0]){
   pulse.shift();api.fx.pulse(p,98,0xe690ff,.42)
   for(const e of enemies.slice(0,16))if(e.h>0&&dist(p,e.o.position)<98)api.strike(e,105,0xe690ff)
  }
  if(event?.tide&&!event.tide.current&&!event.sent){
   event.sent=true
   const source=event.tide.index%3
   if(!bit(state.captured,source)){
    const f=forts[source],bearing=Math.atan2(p.x-f.x,p.z-f.z)
    for(const side of [-10,10])storm.unit(api.foes(),p,bearing,t,{kind:'Harrier',forward:112,side,entry:.8})
    tell(f.name.toUpperCase()+'   /   REINFORCEMENTS')
   }
  }
  const yaw=api.heading(),scan=yaw+Math.sin(t*.86)*.83
  beam.visible=sky.night>.4&&!deep
  if(beam.visible){
   const start=p.clone().add(V(0,3,0)),dir=V(-Math.sin(scan),.045,-Math.cos(scan)).normalize()
   beam.position.copy(start).addScaledVector(dir,39);beam.quaternion.setFromUnitVectors(V(0,-1,0),dir)
  }
  for(const e of api.contacts())if(e.swarm&&e.fly&&!e.command){
   const q=e.o.position,d=dist(p,q)
   const lit=d<32||e.struck>t-.7||e.cd<t+.5||d<94&&(-(q.x-p.x)*Math.sin(scan)-(q.z-p.z)*Math.cos(scan))>d*.958
   if(lit)e.reveal=t+1.5
   e.cloaked=beam.visible&&e.id%3===0&&!(e.reveal>t)
  }
 }
 function draw(weather){
  weather.night=sky.night;weather.dusk=Math.max(weather.dusk||0,sky.dusk)
  const hour=Math.floor(sky.hour),minute=Math.floor(sky.hour%1*60)
  const word=weather.deep?'Depth charge':relics[state.weapon]?.[0]
  log.textContent=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+'   ·   I  FLEET'+(crew?'   ·   '+officers[state.crew][0].toUpperCase():'')+(word?'\nO  '+word.toUpperCase()+'   '+(ready>time?Math.ceil(ready-time)+' S':'READY'):'')
 }
 function markers(){
  return [...forts.map((f,i)=>({...f,tint:bit(state.captured,i)?'#62ffdd':'#ff5771',glyph:'⚑'})),...(state.hq?[{x:hq.x,z:hq.z,tint:'#6afaff',glyph:'H'}]:[]),...(signal?[{...signal,tint:'#ffde88',glyph:'!'}]:[])]
 }
 return {state,step,refresh,panel,available,engage,settle,draw,fire,markers,base,hq,get tracking(){return tracking},cancel(){tracking=null},reset(){pulse=[]}}
}
