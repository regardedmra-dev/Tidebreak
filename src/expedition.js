import * as T from 'three'
import {sea,sheltered} from './surf.mjs'
import {hostileLimit} from './barrage'
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),tau=2*Math.PI
const $=id=>document.getElementById(id)
import {missions} from './tides.mjs'
export {missions}
function read(){
 try{return Number(localStorage.tideClears49)||0}catch{return 0}
}
export function missionMenu(el,start){
 const log=read()
 el.innerHTML='<section><small>SELECT A LOCATION</small>'+missions.map((m,i)=>'<button><b>0'+(i+1)+'</b>'+m.site+'<em>'+((log>>i)&1?'✓':'›')+'</em></button>').join('')+'</section><article></article>'
 const list=[...el.querySelectorAll('button')],card=el.querySelector('article')
 function show(i){
  list.forEach((b,j)=>b.classList.toggle('chosen',i===j))
  const m=missions[i]
  card.style.setProperty('--signal','#'+m.color.toString(16).padStart(6,'0'))
  card.innerHTML='<small>CONTACT　/　0'+(i+1)+'</small><h2>'+m.boss+'</h2><strong>'+m.moves+'</strong><p>'+m.task+'. Press E at each gold marker.</p><button>Deploy　❯❯</button><button>Practice boss</button>'
  card.children[4].onclick=()=>start(i)
  card.children[5].onclick=()=>start(i,true)
 }
 list.forEach((b,i)=>b.onclick=()=>show(i))
 show(Math.max(0,list.findIndex((_,i)=>!(log>>i&1))))
}
const box=new T.BoxGeometry(),gem=new T.OctahedronGeometry(),rock=new T.DodecahedronGeometry(),pillar=new T.CylinderGeometry(.72,1,1,7)
const metal=0x243045,trim=0x657b90,gold=0xffc651
function shape(root,geo,col,x,y,z,w,h,d,lit=false){
 const o=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:col}):new T.MeshStandardMaterial({color:col,roughness:.65}))
 o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o
}
function block(root,...a){return shape(root,box,...a)}
function ring(root,col,x,y,z,r,width=.12){
 return shape(root,new T.TorusGeometry(r,width,5,40),col,x,y,z,1,1,1,true)
}
function carrier(root,ice){
 const hull=ice?0x476181:0x6e4039
 block(root,hull,0,.25,-75,32,10,96)
 block(root,metal,0,5.4,-75,36,1.2,98)
 for(const sign of [-1,1]){
  block(root,trim,sign*16,3.9,-75,2,2.2,93)
  block(root,0xffdb86,sign*6,6.025,-75,.24,.045,94,true)
  for(let i=0;i<12;i++){
   block(root,i%3?0xffad60:0x80fff2,sign*17,6.18,-30-i*8,.42,.32,1,true)
   block(root,hull,sign*16,1.4,-30-i*8,1,6,.6)
  }
 }
 for(let i=0;i<16;i++)block(root,0xe1e6d9,0,6.03,-28-i*6,.45,.04,3)
 for(let i=0;i<4;i++)block(root,i===2?0x37536a:trim,12,8+i*3,-88,7+i%2,3,18-i*3)
 block(root,0x80eaff,12,14,-82,6,1,.22,true)
 block(root,metal,12,24,-89,.6,13,.6)
 block(root,trim,12,29,-89,9,.55,1).rotation.z=.22
 for(let i=0;i<3;i++){
  const jet=new T.Group();root.add(jet);jet.position.set(-11,6.65,-50-29*i);jet.rotation.y=-.5+i*.35
  shape(jet,gem,trim,0,0,0,1.2,1.1,6)
  shape(jet,gem,hull,0,0,.5,5,.35,2.5)
  block(jet,metal,0,1.2,3,.4,2,1.4).rotation.x=.45
  shape(jet,rock,0x182d4a,0,.72,-1,.7,.6,1.4)
 }
 // Missing panels, scorched arresting wires and a collapsed wing on the flight line.
 for(let i=0;i<5;i++){
  const z=-35-i*3.4
  block(root,0x0d1627,0,6.048,z,16,.05,.13).rotation.y=.02*i
 }
 for(let j=0;j<13;j++){
  const x=11+3*Math.sin(j),z=-54-j*1.15
  shape(root,rock,ice?0xadcce0:0x131826,x,6.01,z,2+j%2,.08,2.4)
  if(j%2===0)block(root,ice?0xc1eeff:hull,x,6.23,z,2,.25,1).rotation.z=Math.sin(j)*.62
 }
 block(root,trim,11,6.65,-62,5,.32,2).rotation.z=.28
 for(const side of [-1,1]){
  for(let j=0;j<5;j++)block(root,0x263343,12+side*(.5+j*.59),14,-81.82,.13,1.15,.22)
  block(root,trim,12+side*2,20,-89,.22,7,.22).rotation.z=side*.28
  for(let j=0;j<7;j++)block(root,ice?0xa8dcf6:0x4c3435,side*(7+j*1.3),3.5,-26.91,.56,2.2+(j%3),.24)
 }
 // Sloped stern ramp meets the sea at z = -8.
 block(root,trim,0,2.65,-17,13,.68,19).rotation.x=Math.atan(1/3)
 for(const side of [-1,1])block(root,gold,side*6,3.1,-17,.24,.1,19,true).rotation.x=Math.atan(1/3)
}
function cavern(root,split,color){
 block(root,0x18728b,0,-21,-70,170,2,190)
 for(let j=0;j<13;j++){
  const z=-29-j*7
  for(const side of [-1,1]){
   const w=split&&j>5?32:16
   shape(root,rock,j%2?0x164464:0x21617a,side*w,-13,z,9,15,9).rotation.z=side*.3
   shape(root,gem,color,side*(w-9),-19,z,1,2+j%5,.95,true).rotation.z=side*.26
   if(j%3===0)shape(root,rock,0x123c56,side*(w-9),-5,z,w*.82,4,6)
  }
  if(split&&j>6&&j<11)shape(root,rock,0x1b4559,0,-14,z,7,12,8)
 }
 shape(root,rock,0x16334d,0,-11,-123,48,20,9)
 const dust=[]
 for(let j=0;j<900;j++)dust.push(Math.sin(44*j)*27,-20+(j*13.1)%18,-18-(j*31.1)%98)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 root.add(new T.Points(g,new T.PointsMaterial({color:0x8bfffa,size:.095})))
}
function guardian(i,scene,p){
 const o=new T.Group(),m=missions[i],tint=m.color
 scene.add(o);o.position.copy(p).add(V(0,8,-65))
 const hub=new T.Group();o.add(hub)
 shape(hub,rock,metal,0,0,0,3.7,3.25,3.6)
 shape(hub,gem,tint,0,0,2.6,2.1,2.1,2,true)
 ring(hub,0xfff9d7,0,0,3.5,1.35)
 const rotor=new T.Group();o.add(rotor)
 const joints=[]
 for(const side of [-1,1]){
  const arm=new T.Group();hub.add(arm);joints.push(arm)
  arm.scale.x=side
  if(i===0||i===2){
   for(let j=0;j<(i?6:3);j++){
    const fin=shape(arm,gem,j%2?trim:metal,5+j,1-j*.55,-j,5,.94,2)
    fin.rotation.y=i?-.95:.38;fin.rotation.z=i?.6:-.16
    shape(arm,gem,tint,6+j,.6-j*.55,1-j,3,.24,1,true).rotation.z=fin.rotation.z
   }
  }else if(i===1||i===5){
   for(let j=0;j<(i===1?4:6);j++){
    const leg=new T.Group();arm.add(leg);leg.rotation.z=(j-2)*.57
    block(leg,trim,5,0,0,6,.85,1).rotation.z=.23
    shape(leg,gem,tint,8,-1,1,.65,2.9,.8,true).rotation.x=-.56
   }
  }else if(i===4){
   block(arm,trim,4,0,0,4.5,5,6)
   for(let j=0;j<3;j++)shape(arm,gem,tint,2+j*2,1,4,1.4,2,6-j).rotation.x=-.27
  }else{
   shape(arm,gem,metal,4,1,0,2,4,2).rotation.z=-.6
  }
 }
 if(i===3||i===6){
  ring(rotor,tint,0,0,0,6,.34)
  for(let j=0;j<(i===3?8:12);j++){
   const blade=new T.Group();rotor.add(blade);blade.rotation.z=j*tau/(i===3?8:12)
   shape(blade,gem,i===3?trim:gold,0,7,0,1.2,3.5,1).rotation.z=i===3?.5:0
   shape(blade,gem,tint,0,9,0,.55,1.6,.7,true)
  }
 }
 const max=3400+i*530
 return {o,h:max,max,kind:m.boss,tint,boss:true,guardian:true,fly:i===2||i===3||i===6,reach:5,x:0,heat:0,stun:0,limit:1650,cd:1.05,serial:0,
  animate(t){rotor.rotation.z=t*.65;for(const a of joints)a.rotation.z=Math.sin(t*(i===2?4:2))*(i===4?.03:.17);hub.rotation.z=.11*Math.sin(t*2)}
 }
}

export function expedition(index,scene,p,getFoes,getShots,fx,message,drill,rin,kai,site=null){
 const origin=V(site?.x||0,0,site?.z||0)
 const m=missions[index],surface=new T.Group(),cave=new T.Group()
 surface.position.copy(origin);cave.position.copy(origin)
 sheltered.value=1;scene.add(surface,cave);cave.visible=false
 const weather={rain:0,dusk:[.27,0,.8,.3,.1,.65,1][index],deep:false}
 const api={rescue:!drill&&m.feature==="rescue",index,weather,dispose,bossName:m.boss,pattern:m.moves,
  get waypoint(){return tasks[stage]?.pos||boss.o.position},
  get percent(){return Math.ceil(100*Math.max(0,boss.h)/boss.max)},
  step,steer,draw,floor,use,reset,win,get deep(){return weather.deep},get current(){return tasks[stage]}}
 const divers=[],tasks=[],floats=[],moves=[],decor=new T.Group();surface.add(decor)
 let stage=0,boss=null,canFire=false,wet=false,clock=0
 const mission=$('mission')
 if(!site)mission.innerHTML='<small>0'+(index+1)+'　/　'+m.site+'</small><div id="order49"></div><span id="goal" hidden></span><span id="aux"></span><div id="wind49"></div>'
 if(!site)$('hint').style.animation='none'
 const beacon=new T.Group()
 scene.add(beacon)
 ring(beacon,gold,0,.24,0,4,.13).rotation.x=Math.PI/2
 const arrow=shape(beacon,gem,gold,0,5,0,.8,1.65,.8,true)
 function mark(label,x,y,z,type='scan',obj=null){tasks.push({label,pos:V(x,y,z),type,obj})}
 for(let j=0;j<28;j++){
  const a=j*tau/28,r=142+36*Math.cos(j*5+index),h=10+((j*17+index*11)%38),x=r*Math.sin(a),z=r*Math.cos(a)-55
  const peak=shape(surface,index===4?gem:pillar,[0x663e41,0x126175,0x633543,0x243856,0x8cadc9,0x573971,0x321d48][index],x,-2,z,10,h,12)
  peak.rotation.z=Math.sin(j)*.27
  const cap=index===4?0xe6fbff:index===1?0x4bbda8:index===2?0xf6b05d:index===3?0x7183a5:index===5?0xaf6ec2:index===6?0xf98956:0xbd7959
  if(index!==4){
   const crown=shape(surface,pillar,cap,x-Math.sin(peak.rotation.z)*h*.47,h*.47,z,8,2.3,9)
   crown.rotation.z=peak.rotation.z
   shape(surface,index===5?gem:rock,cap,x+7,h*.12,z-5,4,5+j%8,5)
   if(j%3===0)shape(surface,gem,m.color,crown.position.x,h*.6+2,z,2,7,2,true)
  }
  if(index===2||index===6)ring(surface,m.color,x,h*.55,z,5,.3).rotation.x=1.57
  if(index===3)block(surface,0xcfffff,x,h*.51,z,.5,9,.5,true)
 }
 if(!drill&&m.feature==='deck'){
  carrier(decor,index===4)
  if(index===4)mark('Restore stern beacon',8,6,-49)
  mark(index===4?'Restore bow beacon':'Take flight recorder',-3,6,-111)
  for(const task of tasks){
   block(decor,trim,task.pos.x,6.65,task.pos.z,2,1.3,1.5)
   block(decor,gold,task.pos.x,7.4,task.pos.z,1.8,.25,1.35,true)
  }
 }else if(!drill&&m.feature==='dive'){
  cavern(cave,index===5,m.color)
  for(const side of [-1,1]){
   shape(decor,rock,0x1b4356,side*14,0,-38,9,16,10)
   shape(decor,rock,0x15627d,side*7,10,-38,11,5,7)
  }
  mark('Dive beneath the arch',0,0,-29,'dive')
  for(const x of index===5?[-16,16]:[0]){
   const chest=new T.Group();cave.add(chest);chest.position.set(x,-20,-98)
   block(chest,0x663341,0,.7,0,3,1.4,1.8)
   for(const side of [-1,1])block(chest,gold,side,1,0,.3,2,2,true)
   shape(chest,gem,m.color,0,2.2,0,.9,1.25,.9,true)
   mark('Claim submerged relic',x,-20,-98,'loot',chest)
  }
  mark('Surface at the air vent',0,-20,-110,'rise')
  ring(cave,0x9affff,0,-19,-110,5).rotation.x=1.57
 }else if(!drill&&m.feature==='rescue'){
  for(let j=0;j<(index===6?3:2);j++){
   const raft=new T.Group(),girl=new T.Group(),x=[-14,29,-23][j],z=-32-j*37
   surface.add(raft);raft.position.set(x,0,z);floats.push(raft)
   block(raft,0xe96d33,0,.42,0,6,1.2,5)
   for(const sign of [-1,1])block(raft,0xffd956,sign*2.6,1,0,.74,1,5)
   raft.add(girl);girl.position.y=1.04;girl.scale.setScalar(1.29)
   const pose=(j%2?kai:rin)(girl)
   moves.push(t=>{if(girl.visible)pose(t,0,0,0,0,0,0,0,{breath:Math.sin(t)*.4})})
   const lifering=ring(raft,0xff7338,-1.6,1.33,.6,.73,.19)
   lifering.rotation.x=1.57
   block(raft,metal,1.9,2.4,-1.45,.13,3.5,.13)
   block(raft,0xff684b,1.4,3.94,-1.45,1.2,.69,.08,true)
   mark('Rescue '+['Mira','Aya','Sol'][j],x,0,z,'save',girl)
  }
 }else if(!drill){
  for(const [x,z] of [[0,-32],[-40,-74],[28,-104]]){
   shape(decor,pillar,metal,x,3,z,2.8,13,2.8)
   const glow=ring(decor,gold,x,10,z,3.1,.3)
   block(decor,trim,x,12,z,.65,8,.65)
   mark('Restore conductor',x,0,z,'power',glow)
  }
 }
 for(const task of tasks)task.pos.add(origin)
 function dispose(){
  sheltered.value=0
  for(const root of [surface,cave,beacon,boss?.o,...divers.map(e=>e.o)]){
   if(!root)continue
   scene.remove(root)
   root.traverse(o=>{
    if(o.geometry&&![box,gem,rock,pillar].includes(o.geometry))o.geometry.dispose()
    if(o.material)for(const mat of [o.material].flat())mat.dispose()
   })
  }
 }
 function summon(){
  boss=guardian(index,scene,p);getFoes().push(boss);beacon.visible=false
  message(m.boss.toUpperCase()+'   /   '+m.moves.toUpperCase(),2.4)
 }
 if(drill)summon()
 function reset(){
  boss.o.position.set(0,8,-65);boss.h=boss.max;boss.cd=1.05;boss.serial=0;boss.stun=boss.heat=0
 }
 function win(){
  try{localStorage.tideClears49=String(read()|(1<<index))}catch{}
 }
 function floor(w){
  p.sub(origin)
  if(weather.deep){
   w.h=-20;w.flat=true;w.dx=w.dz=w.surge=0
   p.z=T.MathUtils.clamp(p.z,-113,-24)
   const width=index===5&&p.z<-67?23:7
   p.x=T.MathUtils.clamp(p.x,-width,width)
   if(index===5&&p.z<-75&&p.z>-104&&Math.abs(p.x)<7)p.x=p.x<0?-7:7
   p.y=Math.min(p.y,-10)
  }else if(m.feature==='deck'&&!drill){
   if(p.z>=-124&&p.z<=-26&&Math.abs(p.x)<=18){
    w.h=6;w.flat=true;w.dx=w.dz=w.surge=0
    if(p.x>8&&p.z<-78&&p.z>-98&&p.y<19)p.x=8
   }else if(Math.abs(p.x)<6.6&&p.z<-8&&p.z>-26)w.h=Math.max(w.h,(-p.z-8)/3)
  }
  p.add(origin)
 }
 function divePatrol(){
  for(let j=0;j<(index===5?4:2);j++){
   const o=new T.Group(),hunter=j%2===1
   scene.add(o)
   o.position.copy(origin).add(V(j%2?4:-4,-17,-56-j*13))
   if(hunter){
    shape(o,rock,0x53367a,0,0,0,2.2,1.9,2)
    for(let k=0;k<6;k++)shape(o,gem,0xff508d,Math.sin(k)*2,-1.6,Math.cos(k)*2,.5,2,.55,true).rotation.z=Math.sin(k)*.5
    shape(o,gem,0xffed85,0,.3,1.8,1,.6,.4,true)
   }else{
    shape(o,rock,metal,0,0,0,1.55,1.6,5)
    block(o,trim,0,1.55,0,1.5,1.7,2)
    block(o,0xff5252,0,1.85,1,1.5,.4,.3,true)
    block(o,trim,0,0,-3,5,.32,1)
   }
   const h=hunter?175:250
   const e={o,h,max:h,submerged:true,kind:hunter?'Abyss squid':'Submarine',x:j,heat:0,stun:0,reach:2.7,cd:1+j*.65,animate(){}}
   divers.push(e);getFoes().push(e)
  }
 }
 function use(repair){
  const task=tasks[stage]
  if(!task)return false
  if(p.distanceTo(task.pos)>8){message('MOVE WITHIN 8 M');return false}
  if(task.type==='rise'&&divers.some(e=>e.h>0)){message('CLEAR THE CAVE   /   O   DEPTH CHARGE');return false}
  if(task.obj){
   if(task.type==='power')task.obj.material.color.setHex(0x54ffbd)
   else task.obj.visible=false
  }
  fx.pulse(task.pos,7,m.color,.55)
  stage++
  const change=task.type==='dive'||task.type==='rise'
  if(change){
   weather.deep=task.type==='dive'
   surface.visible=!weather.deep;cave.visible=weather.deep
   scene.fog=weather.deep?new T.Fog(0x073954,9,89):new T.Fog(0xafe2ff,1350,2580)
   p.set(origin.x,weather.deep?-20:sea(origin.x,origin.z-110,clock).h,origin.z+(weather.deep?-32:-110))
  }
  if(task.type==='dive'){
   if(site)divePatrol()
   message(site?'SUBMERGED   /   O   DEPTH CHARGE':'SUBMERGED   /   FOLLOW THE GOLD MARKER')
  }
  if(task.type==='rise')for(const b of getShots())b.life=0
  if(task.type==='save'&&stage<tasks.length)message('SURVIVOR ABOARD')
  if(task.type==='loot'){repair();message('RELIC RECOVERED  /  +1 REPAIR')}
  if(stage===tasks.length)summon()
  return change
 }
 function step(t,dt,armed){
  clock=t;canFire=armed
  const rain=weather.deep?0:T.MathUtils.smoothstep(Math.sin(t*.23+(index===3?1.45:-1)),-.35,.65)
  weather.rain=rain
  if(wet!==(rain>.56)){
   wet=!wet
   if(!weather.deep)message(wet?'SQUALL   /   FAST FLANKS':'CLEAR   /   NORMAL FIRE',1.4)
  }
  for(const raft of floats)raft.position.y=sea(origin.x+raft.position.x,origin.z+raft.position.z,t).h
  for(const move of moves)move(t)
  const task=tasks[stage]
  if(task){
   beacon.position.copy(task.pos)
   if(task.pos.y===0)beacon.position.y=sea(task.pos.x,task.pos.z,t).h+1
   arrow.rotation.y=t*2;arrow.position.y=6+Math.sin(t*3)*.6
  }
 }
 function draw(t,yaw){
  const task=tasks[stage],q=task?.pos||boss.o.position,d=p.distanceTo(q)
  const angle=Math.atan2(q.x-p.x,p.z-q.z)+yaw
  const deg=Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI)
  const course=(Math.abs(deg)<9?'AHEAD':(deg<0?'LEFT ':'RIGHT ')+Math.abs(deg)+'°')+'　/　'+Math.round(d)+' m'
  $('hint').textContent=task&&d<=8?'[ E ]　'+task.label.toUpperCase():course
  if(drill)return
  $('order49').textContent=task?task.label+'　'+(stage+1)+'/'+tasks.length:m.boss+'　'+Math.ceil(100*Math.max(0,boss.h)/boss.max)+'%'
  $('wind49').textContent=(weather.deep?'SUBMERGED':wet?'SQUALL · FAST FLANKS':'CLEAR')+'　/　'+(task?'E WITHIN 8 M':m.moves.toUpperCase())
 }
 function steer(e,t,dt,from){
  const q=e.o.position,axis=p.clone().sub(q);axis.y=0
  const d=axis.length();axis.normalize()
  const phase=e.h<e.max*.5,serial=e.serial
  const radius=[34,44,25,48,21,40,36][index]
  let drift=[9,5,16,4,2,11,10][index]*Math.sin(t*.72+index)
  if(wet)drift=drift*1.5+8*Math.sin(t*1.8)
  const charge=index===4&&serial%4===3
  q.addScaledVector(axis,dt*(charge?38:T.MathUtils.clamp(d-radius,-9,wet?19:12)))
  q.addScaledVector(V(axis.z,0,-axis.x),dt*drift)
  q.y=sea(q.x,q.z,t).h+(e.fly?(wet?8:14)+(index===2?6:3)*Math.sin(t*1.8):5+Math.sin(t*2))
  e.o.rotation.y=Math.atan2(axis.x,axis.z)
  if(!canFire||d>155||(e.cd-=dt)>0)return
  e.cd=[1.05,.38,.78,.53,1.35,.86,.82][index]*(phase?.75:1)*(wet?.81:1)
  e.serial++
  const shots=getShots()
  let left=hostileLimit-shots.filter(b=>b.enemy).length
  function emit(angle,speed=26,side=0,missile=false){
   if(left--<=0)return
   const start=q.clone().addScaledVector(V(axis.z,0,-axis.x),side)
   const v=from.clone().sub(start).normalize().applyAxisAngle(up,angle).multiplyScalar(speed)
   shots.push({batched:true,enemy:true,o:{position:start},life:5.4,v,tint:missile?gold:serial%2?0xff365d:0xff814d,missile,m:false,trail:0})
  }
  switch(index){
   case 0:for(const s of [-1,1])for(let j=-4;j<=4;j++)emit(j*.093+s*.07,25,s*6);break
   case 1:for(let j=0;j<14;j++)emit(j*tau/14+serial*.15,19);emit(0,31);break
   case 2:for(let j=-3;j<=3;j++){emit(j*.12,34);emit(j*.12+.055,22)}break
   case 3:for(let j=0;j<8;j++)for(let k=0;k<3;k++)emit(j*tau/8+serial*.19,18+k*5);break
   case 4:for(let j=-8;j<=8;j++)emit(j*.085,charge?41:25,j*.8);break
   case 5:for(const s of [-1,1])for(let j=-5;j<=5;j++)emit(j*.062,23+s*3,s*13);break
   case 6:for(let j=0;j<26;j++)emit(j*tau/26+serial*.12,21);for(const s of [-1,1])emit(s*.55,25,s*4,true)
  }
  fx.flash(q,10,m.color,.17)
 }
 return api
}
