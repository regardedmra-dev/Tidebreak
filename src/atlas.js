import * as T from 'three'
import {hunts,colossus} from './colossi'
import {sea} from './surf.mjs'
import {sculpture} from './fleet'
const $=id=>document.getElementById(id),V=(...a)=>new T.Vector3(...a),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const sites=[
 ['Glass Cathedral',-350,320,-24,'Dive with 5 to recover the lens'],
 ['Sunken Forum',965,-160,-24,'Dive with 5 for a rare core'],
 ['Cirrus Garden',380,345,46,'Fly up and land on the terrace'],
 ['Dawn Citadel',-940,-345,54,'Land on the suspended fortress'],
 ['Vault Nine',345,-640,0,'Enter the underground armory'],
 ['East Relay',1220,390,0,'Search the underground bunker'],
 ['Siren Spiral',-745,175,0,'Escape the vortex with boost'],
 ['Ash Peak',555,-1040,0,'Avoid falling magma near the crater']
].map(([name,x,z,y,tip],i)=>({name,x,z,y,tip,i}))
const names=['Kai','Rin','Mira','Aya','Sol'],ults=['Meteor shower','Sanctuary','Healing tide','Railstorm','Solar flare']
const grade=['Standard','Rare','Epic','Legendary'],ships=['Destroyer','Submarine','Fighter squadron']
const gold=0xffc653,navy=0x132540,cyan=0x55ffed,white=0xd9faff,gray=0x4c6a8c
function landmark(i){
 return sculpture((b,g,c)=>{
  if(i===6){for(let j=0;j<56;j++){const a=j*.57,r=7+j*.82;g(j%2?cyan:white,r*Math.sin(a),.4,Math.cos(a)*r,3,.55,2)}return}
  if(i===7){c(0x492f48,0,20,0,36,45,36);c(0xff5a23,0,44,0,19,3,19);return}
  if(i===2||i===3){g(0x65558a,0,-10,0,26,15,26);c(0x408e88,0,-2,0,25,4,25)}
  if(i===4||i===5){b(navy,0,2,-6,24,9,11);b(gold,0,3,.1,7,6,.4);b(gray,0,7,-6,28,1,14);c(cyan,8,12,-5,.4,12,.4);return}
  for(let j=0;j<10;j++){
   const a=j*.6283,x=Math.cos(a)*15,z=Math.sin(a)*15,h=8+4*(j%3)
   c(i%2?gray:white,x,h*.5,z,1.65,h,1.65);b(gold,x,h,z,4,1,4);g(cyan,x,h+2,z,1,3,1)
  }
  for(let k=0;k<4;k++)b(gray,0,k*.42,0,13-k*2,.5,13-k*2)
  g(gold,0,4,0,1.2,2.3,1.2)
 })
}
function room(){
 return sculpture((b,g,c)=>{
  b(navy,0,-.35,0,34,.7,94);b(navy,0,10,0,35,.45,94)
  for(let z=-42;z<=42;z+=6){
   b(gray,0,9.6,z,34,.45,.75)
   b(white,0,9.3,z,6,.2,.5)
   b(gray,0,.012,z,33,.018,.12)
   for(const k of [-1,1])b(gold,k*5,.06,z,.38,.04,2)
  }
  for(const k of [-1,1]){
   b(gray,17*k,4,0,1,8,94);b(cyan,k*4,.03,0,.14,.05,92)
   for(let j=-4;j<=4;j++){b(navy,16*k,5,j*10,2,10,1);b(white,15*k,6,j*10,.35,.4,6)}
   for(const z of [-25,-4,16]){b(gray,k*11,4,z,12,8,1);b(gold,k*5,4,z,.4,8,1)}
   for(let j=0;j<3;j++){
    b(gray,k*11,1,-39+j*4,6,2,2);b(cyan,k*11,2.4,-39+j*4,5,1.4,.2)
    b(navy,k*11,1,1+j*5,7,2,3);b(white,k*11,2,1+j*5,6,.35,2.6)
    b(0x487d99,k*11,2.35,1+j*5,4,.3,2.6)
    c(0xa12d52,k*10,2,-20+j*5,1.8,4,1.8);b(gold,k*10,2,-18+j*5,1,.7,.3)
   }
   g(gray,k*10,2,31,2,2,10);g(white,k*10,2,31,6,1,3)
  }
  for(const z of [-46,46]){b(gray,0,5,z,34,10,1);b(0x309bb8,0,5,z,28,5,1.1)}
  c(gray,0,1.1,-34,3,2.2,3);c(cyan,0,2.3,-34,2.8,.25,2.8)
  for(let j=0;j<7;j++)g(gold,Math.sin(j)*2,2.8,-34+Math.cos(j)*2,.15,.36,.15)
 })
}
function ship(type){
 return sculpture((b,g,c)=>{
  if(type===2){g(white,0,0,0,1,1,5);g(gray,0,0,1,6,.45,2);b(gold,0,.8,1,.4,1,3);return}
  g(navy,0,0,0,4,3,12);b(gray,0,2,0,3,3,5);b(cyan,0,3,2,3,.6,1)
  if(!type){b(gray,0,1,0,6,1,16);for(const k of [-1,1])b(white,k,3,-5,.6,.65,7)}
  else c(cyan,0,5,0,.24,4,.24)
 })
}
export function atlas(scene,p,save,api,store,storm,command,begin){
 const data=save.atlas??={}
 data.stats??={};data.gear??=0;data.fleet??=0;data.hunts??=0;data.loot??=0;data.mod??=0
 const profile=()=>data.stats[api.id()]??={xp:0,bond:0,skills:[0,0,0],look:[0,0,0]}
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 function model(g){const o=new T.Mesh(g,mat);scene.add(o);o.visible=false;return o}
 const places=sites.map(v=>{const o=model(landmark(v.i));o.position.set(v.x,v.y,v.z);return o})
 const deck=model(room()),escorts=[0,1,2,2,2].map(ship).map(model)
 const signs=[]
 for(const [label,z] of [['02   /   QUARTERS',16],['03   /   TRAINING',-4],['04   /   BRIDGE',-25],['04   /   ARMORY',-25]]){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=72
  const ctx=canvas.getContext('2d');ctx.fillStyle='#06152c';ctx.fillRect(0,0,512,72)
  ctx.fillStyle='#78fff0';ctx.fillRect(0,66,512,6);ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.fillText(label,256,46)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(10,1.4),new T.MeshBasicMaterial({map:tex}))
  deck.add(sign);sign.position.set(0,7.4,z+.55);signs.push(sign)
 }
 const shafts=Array.from({length:7},()=>{
  const shaft=new T.Mesh(new T.CylinderGeometry(.6,5,43,8,1,true),new T.MeshBasicMaterial({color:0x63fffa,transparent:true,opacity:.07,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(shaft);shaft.rotation.z=-.32;shaft.visible=false;return shaft
 })
 const bed=model(sculpture((b,g,c)=>{
  b(0x134564,0,-1,0,340,2,340)
  for(let i=1;i<115;i++)g(i%4?0x22778b:0x49c6b4,125*Math.sin(i*31),0,127*Math.cos(i*17),2,1+i%6,2)
 }))
 const whale=model(sculpture((b,g,c)=>{
  g(0x215771,0,0,0,9,7,34);g(0x368ba5,0,-2,0,23,1.2,8)
  g(0x32647f,0,0,-29,13,1.6,5);for(const k of [-1,1])g(cyan,5*k,1,13,1,1,3)
 }))
 const light=new T.PointLight(0x8deeff,420,42);scene.add(light)
 const bolt=model(sculpture((b,g)=>{for(let j=0;j<12;j++)g(white,Math.sin(2*j)*1.6,j*7,0,1.8,9,1.3)}))
 const bombs=Array.from({length:8},()=>model(new T.OctahedronGeometry(1.4)))
 const lava=new T.MeshBasicMaterial({color:0xff572d});for(const b of bombs)b.material=lava
 let descent=0,submerging=false
 let tab=0,point=null,t=0,deep=false,inside=null,hunt=null,od=0,drive=0,ult=0,gearAt=0,training=0,charge=0,alert=125,flash=0,rockAt=0,jetAt=0,ambient=0,roomName='',drop=0
 const note=x=>api.message(x,1.6)
 function pull(q,dt,f){
  function bend(a,v){const d=V(q.x-a.x,0,q.z-a.z),r=d.length();if(r<62&&r>1)v.addScaledVector(d.normalize(),f*dt*(1-r/62))}
  bend(p,api.velocity())
  for(const b of api.bolts())bend(b.o.position,b.v)
 }
 function reset(){
  if(hunt)hunt.cleanup()
  hunt=null
  if(deep||inside){deep=false;submerging=false;descent=0;inside=null;api.move(p.x,p.z)}
  deck.visible=false
 }
 function launch(i){
  if(!begin())return
  point=null
  hunt=colossus(i,scene,p,{...api,pull,minions(){
   if(api.foes().length<8)for(const side of [-12,12])storm.unit(api.foes(),p,api.heading(),t,{kind:'Ray',side,forward:62})
  }},t)
  api.foes().push(hunt)
  return hunt
 }
 function reward(i){
  const fresh=!(data.hunts&1<<i)
  data.hunts|=1<<i;save.shards+=fresh?3:1
  data.gear=Math.min(3,data.gear+Number(fresh))
  profile().bond+=2;profile().xp+=15;store()
 }
 function panel(){
  const el=$('atlas52'),u=profile(),name=api.id().toUpperCase(),level=Math.floor(u.xp/12)+1
  const row=(title,info,key,label,off=false)=>'<div><span><b>'+title+'</b><small>'+info+'</small></span><button data-do="'+key+'" '+(off?'disabled':'')+'>'+label+'</button></div>'
  let html=''
  if(tab===0){
   sites.forEach((v,i)=>html+=row(v.name,v.tip+' · '+Math.round(dist(p,v))+' m','track'+i,data.loot&1<<i?'Revisit':'Track',!api.freeWorld()))
  }else if(tab===1){
   hunts.forEach(([n,d],i)=>html+=row(n,d,'hunt'+i,data.hunts&1<<i?'Rematch':'Hunt',!api.freeWorld()||deep||inside))
  }else if(tab===2){
   const spent=u.skills.reduce((a,b)=>a+b,0)
   html+=row(name+' · LV '+level+' · '+(level-spent)+' points','Ultimate · '+ults[names.findIndex(n=>n.toLowerCase()===api.id())]+' · Bond '+u.bond+' / 5','none','Active',true)
   ;['Gunnery','Swordplay','Drive'].forEach((n,i)=>html+=row(n+'  '+u.skills[i]+'/3',['+10% gun damage','+12% blade damage','+20% overdrive gain'][i],'skill'+i,'Train',spent>=level||u.skills[i]>=3))
   ;['Hair','Uniform','Rig'].forEach((n,i)=>html+=row(n,['Original','Coral','Arctic','Orchid'][u.look[i]],'look'+i,'Change'))
   html+=row('Hairstyle',['Signature','High ponytail','Twin tails','Double buns'][u.hair||0],'hair0','Change')
   html+=row(grade[data.gear]+' armament','+ '+data.gear*5+'% damage · Select weapon modification','mod0',['High impact','Rapid fire','Siphon'][data.mod])
  }else{
   html+=row('Kestrel · Dockyard',command.state.hq?'Call the carrier from I. Board with E within 45 m.':'Complete a carrier mission first.','dock0','Board',!canBoard())
   ships.forEach((n,i)=>html+=row(n,['Heavy shells every 2 seconds','Homing torpedoes from below','Three fighters launch and recover'][i],'ship'+i,data.fleet&1<<i?'Built':'3 shards',!command.state.hq||save.shards<3||data.fleet&1<<i))
   html+=row('Carrier defense','Defend your flagship against incoming bombers','raid0','Scramble',!command.state.hq||!api.freeWorld()||inside||deep)
  }
  el.innerHTML='<header>'+['Explore','Boss hunts','Pilot','Shipyard'].map((n,i)=>'<button class="'+(tab===i?'on':'')+'" data-do="tab'+i+'">'+n+'</button>').join('')+'</header><article>'+html+'</article><footer>'+save.shards+' SHARDS　 ·　 5 DIVE　 6 DRIVE　 7 ULTIMATE　 8 BEAM　 9 CLOSE</footer>'
  for(const btn of el.querySelectorAll('button'))btn.onclick=()=>{
   const code=btn.dataset.do,i=+code.slice(-1),action=code.slice(0,-1)
   if(action==='tab')tab=i
   if(action==='track'){point=sites[i];command.cancel();api.menu('');return}
   if(action==='hunt'){api.menu('');api.hunt(i);return}
   if(action==='raid'){api.menu('');api.defend();return}
   if(action==='dock'){api.menu('');enter('carrier');return}
   if(action==='skill')u.skills[i]++
   if(action==='look'){u.look[i]=(u.look[i]+1)%4;api.dress(u)}
   if(action==='hair'){u.hair=((u.hair||0)+1)%4;api.dress(u)}
   if(action==='mod')data.mod=(data.mod+1)%3
   if(action==='ship'){save.shards-=3;data.fleet|=1<<i}
   store();panel()
  }
 }
 const canBoard=()=>command.state.hq&&dist(p,command.hq)<45&&api.freeWorld()&&!inside&&!deep
 function enter(id){
  inside=id;signs[2].visible=id==='carrier';signs[3].visible=id!=='carrier';deck.position.set(p.x,-60,p.z-34);deck.visible=true
  api.resetHeight(-60);point=null;note('WASD   /   EXPLORE    ·    5 EXIT')
 }
 function collect(i){
  if(data.loot&1<<i){note('CACHE EMPTY');return}
  data.loot|=1<<i;data.gear=Math.min(3,data.gear+1);save.shards+=2;profile().xp+=8;store()
  note(grade[data.gear].toUpperCase()+' GEAR   /   +2 SHARDS')
 }
 function near(){return sites.find(v=>v.i<6&&dist(v,p)<(v.i>=4?19:10)&&Math.abs(v.y-p.y)<9)}
 function key(k){
  if(k==='Digit5'){
   if(!api.freeWorld())return note('FINISH THE ACTIVITY FIRST')
   if(inside){inside=null;deck.visible=false;api.move(deck.position.x,deck.position.z+34);return}
   if(!deep&&p.y>12)return note('RETURN TO THE SURFACE')
   submerging=!submerging;deep=true;api.resetHeight(p.y)
   api.fx.pulse(p,7,cyan,.4);return
  }
  if(k==='Digit6'){
   if(od<100)return note('BUILD DRIVE WITH HITS AND GRAZES')
   od=0;drive=t+10;api.fx.pulse(p,32,cyan,.64);return
  }
  if(k==='Digit7'){
   if(t<ult)return note('ULTIMATE RECHARGING')
   const i=names.findIndex(n=>n.toLowerCase()===api.id())
   ult=t+30;api.fx.pulse(p,72,[gold,cyan,0x77ff88,0xff9944,0xff66ee][i],.8)
   if(i===1||i===2||i===4)api.screen(90)
   if(i===1||i===2)api.heal(i===2?55:30)
   for(const e of api.targets().slice(0,32))if(dist(p,e.o.position)<125){
    if(i===0)api.rocket(e,3)
    if(i===1)e.stun=2
    if(i===3)api.fx.link(p,e.o.position,gold)
    api.strike(e,[135,65,90,340,210][i],gold)
   }
   note(ults[i].toUpperCase());return
  }
  if(k!=='KeyE')return
  const target=api.targets().find(e=>e.boss&&e.h<=e.max*.28&&e.stun>0&&dist(p,e.o.position)<32)
  if(target){
   api.execute(target);return
  }
  if(inside){
   if(roomName==='Bridge')return api.menu('chart')
   if(roomName==='Dormitory'){if(t>=training){api.heal(25);profile().bond++;training=t+30;note('RESTED   /   BOND +1')}else note('RESTING');return}
   if(roomName==='Training hall'){if(t>=training){profile().xp+=6;training=t+25;note('DRILL   /   +6 XP')}else note('DRILL RECHARGING');return}
   if(roomName==='Vault')return collect(inside.i)
   tab=3;return api.menu('atlas52')
  }
  const v=near()
  if(v&&api.freeWorld()){if(v.i>=4)enter(v);else collect(v.i);point=null;return}
  if(canBoard())enter('carrier')
 }
 function floor(w){
  if(inside||deep){
   w.flat=true;w.dx=w.dz=w.surge=0;w.h=inside?-60:T.MathUtils.lerp(sea(p.x,p.z,t).h,-24,T.MathUtils.smootherstep(descent,0,1))
   if(inside){
    const q=deck.position
    p.x=q.x+T.MathUtils.clamp(p.x-q.x,-15,15)
    p.z=q.z+T.MathUtils.clamp(p.z-q.z,-43,43)
    const z=p.z-q.z
    if([-25,-4,16].some(a=>Math.abs(a-z)<1.2))p.x=q.x+T.MathUtils.clamp(p.x-q.x,-4,4)
    roomName=z<-25?(inside==='carrier'?'Bridge':'Vault'):z<-4?'Training hall':z<16?'Dormitory':'Hangar'
   }
   p.y=Math.min(p.y,w.h+(inside?4:17))
  }else for(const v of sites.slice(2,4))if(dist(p,v)<20&&p.y>v.y-3){w.flat=true;w.h=v.y;w.dx=w.dz=w.surge=0}
 }
 function gain(v){if(t>=drive)od=Math.min(100,od+v*(1+profile().skills[2]*.2))}
 function hit(n,melee){
  const u=profile()
  gain(Math.min(6,n*.06));u.xp+=Math.min(.3,n*.003)
  if(data.mod===2&&t>gearAt){api.heal(2);gearAt=t+2}
  return n*(1+u.skills[melee?1:0]*(melee?.12:.1)+data.gear*.05+(data.mod===0?.08:0))*(drive>t?1.65:1)
 }
 function step(now,dt,event){
  t=now
  if(deep){
   descent=T.MathUtils.clamp(descent+dt*(submerging?1.55:-1.55),0,1)
   if(!submerging&&!descent){deep=false;api.resetHeight(sea(p.x,p.z,t).h)}
  }
  const free=!event&&!inside
  if(!free)point=null
  const visible=!deep&&!inside&&!event?.tide?.deep
  for(let i=0;i<places.length;i++){
   const o=places[i],v=sites[i];o.visible=free&&dist(p,v)<560&&(deep===(i<2))
   if(i===6&&o.visible){o.rotation.y=t*.9;o.position.y=sea(v.x,v.z,t).h+1;pull(o.position,dt,48)}
  }
  bed.visible=deep;bed.position.set(Math.floor(p.x/75)*75,-24,Math.floor(p.z/75)*75)
  light.visible=deep||inside;light.position.copy(p).y+=6
  whale.visible=free
  whale.position.set(p.x+Math.sin(t*.19)*44,deep?-12:-7,p.z-56+Math.cos(t*.19)*28)
  whale.rotation.y=t*.19+Math.PI/2
  for(const [j,shaft] of shafts.entries()){
   shaft.visible=deep
   if(deep)shaft.position.set(p.x+Math.sin(j*4+t*.07)*43,-12,p.z-27-j*6)
  }
  if(deep&&t>drop){
   drop=t+.07
   api.fx.streak(p.clone().add(V(Math.random()*12-6,1,Math.random()*12-6)),cyan,V(0,4,0),.22,.1,1.4,0)
  }
  if(t>rockAt&&places[7].visible){
   rockAt=t+.74
   const b=bombs.find(b=>!b.visible)
   if(b){b.visible=true;b.position.copy(places[7].position);b.position.y=50;b.v=V((Math.random()-.5)*58,24,(Math.random()-.5)*58)}
  }
  for(const b of bombs)if(b.visible){
   b.v.y-=20*dt;b.position.addScaledVector(b.v,dt)
   if(b.position.y<2||!visible){
    b.visible=false;api.fx.boom(b.position,1);if(p.distanceTo(b.position)<12)api.hurt(12)
   }
  }
  if(command.state.hq&&free&&!deep&&t>=alert&&dist(p,command.hq)<130){
   alert=t+200;api.defend()
  }
  const enemies=api.targets()
  for(const [j,o] of escorts.entries()){
   const type=Math.min(2,j)
   o.visible=visible&&!!(data.fleet&1<<type)
   if(!o.visible)continue
   const a=t*.65+j*2
   const home=command.base.position
   if(j>1){
    const out=T.MathUtils.smoothstep(Math.sin(t*.18),-.5,.5)
    o.position.set(home.x+(j-3)*7,home.y+7,home.z-8)
    o.position.lerp(V(p.x+Math.cos(a)*34,23,p.z+Math.sin(a)*34),out)
    o.rotation.y=-a
   }else{
    const x=p.x+(j?24:-26),z=p.z+16
    o.position.set(x,sea(x,z,t).h+(j?-1.5:1),z);o.rotation.y=api.heading()
   }
   if(t>(o.next||0)){
    const e=enemies.find(e=>!e.titan&&e.h>0&&dist(o.position,e.o.position)<135)
    if(e){
     if(j===1)api.rocket(e,3,o.position)
     else api.shoot(o.position.clone().add(V(0,3,0)),e,j?13:56,j?cyan:gold)
    }
    o.next=t+[2,3,.65][type]
   }
  }
  if(visible&&t>ambient){
   ambient=t+.8
   const q=V(p.x+310*Math.sin(t*.12),6,p.z-380)
   api.fx.link(q.clone().add(V(85,18,-22)),q,0xff8c48);api.fx.flash(q,23,gold,.38)
  }
 }
 function draw(weather){
  if(hunt?.kind==='Phantom Fleet'){scene.fog.near=24;scene.fog.far=145;scene.fog.color.setHex(0x6682ac)}
  weather.deep=weather.deep||deep||!!inside
  if(deep||inside){scene.fog.near=inside?24:9;scene.fog.far=inside?90:110;scene.fog.color.setHex(0x073954);weather.rain=0}
  if(t>flash&&weather.rain>.72){flash=t+6.5;bolt.position.set(p.x+Math.sin(t)*58,0,p.z-110)}
  bolt.visible=weather.rain>.72&&flash-t>6.25
  weather.lightning=bolt.visible
  const prompt=$('activity')
  let info=''
  if(inside){$('goal').textContent='';$('course').hidden=true;$('missionTask').textContent=inside==='carrier'?'Kestrel':inside.name}
  if(hunt){$('leg').textContent='Boss hunt';$('missionTask').textContent=hunt.kind;$('goal').textContent=Math.ceil(100*hunt.h/hunt.max)+'%'}
  if(inside)info=roomName+'   /   E   USE   ·   5 EXIT'
  else if(deep)info='DIVE   /   5 SURFACE'
  else if(canBoard())info='E   /   BOARD CARRIER'
  if(!hunt&&api.freeWorld()&&near()&&!inside)info='E   /   '+near().name
  if(hunt)info=hunt.kind+'   '+Math.ceil(100*hunt.h/hunt.max)+'%   /   '+(hunt.stun>0&&hunt.h<hunt.max*.28?'E EXECUTE WITHIN 32 M':hunt.parts.filter(v=>v.hp>0).length+' PARTS')
  if(info){prompt.hidden=false;prompt.textContent=info.toUpperCase()}
  const u=profile()
  $('drive52').textContent='9 ATLAS   ·   6 '+(drive>t?'DRIVE '+Math.ceil(drive-t)+'s':Math.floor(od)+'%')+'   ·   7 '+(ult>t?Math.ceil(ult-t)+'s':'READY')+'   ·   LV '+(1+Math.floor(u.xp/12))
 }
 return {step,draw,floor,key,panel,launch,reset,reward,pull,profile,gain,hit,get point(){return point},cancel(){point=null},get deep(){return deep||!!inside},get interior(){return !!inside},get floorY(){return inside?-60:-24},get speed(){return (data.mod===1?.8:1)*(t<drive?.72:1)},get active(){return t<drive}}
}
