import * as T from 'three'
import {sea,tideRing} from './surf.mjs'
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),tau=Math.PI*2
export const hunts=[
 ['Abyssal Empress','Summoned shoals and tidal rings',0x50ffda],
 ['Seraphim','Clip the wings to ground the fortress',0xffde75],
 ['Kraken Zero','Sever tentacles before they strike',0xff559b],
 ['Black Sun','Gravity wells bend every bullet',0xce79ff],
 ['Phantom Fleet','Find the gold eye in the fog',0x81dfff],
 ['Worldbreaker','Destroy the broadside batteries',0xff7552],
 ['Chronos','Gold flashes reverse incoming fire',0xb7f372]
]
const box=new T.BoxGeometry(),gem=new T.OctahedronGeometry(),rock=new T.DodecahedronGeometry(),steel=0x38507c,iron=0x152341
export function colossus(i,scene,p,api,t){
 const [kind,tip,tint]=hunts[i],o=new T.Group(),hub=new T.Group(),extras=new T.Group(),parts=[]
 scene.add(o,extras);o.add(hub)
 function mesh(root,geo,color,x,y,z,w,h,d,lit=false){
  const a=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true}))
  a.position.set(x,y,z);a.scale.set(w,h,d);root.add(a);return a
 }
 const block=(root,...v)=>mesh(root,box,...v)
 const jewel=(root,...v)=>mesh(root,gem,...v,true)
 const ring=(root,r,col)=>mesh(root,new T.TorusGeometry(r,.13,6,48),col,0,0,0,1,1,1,true)
 const radius=i===5?10:6
 mesh(hub,rock,i===3?0x050413:iron,0,0,0,radius,5,5)
 jewel(hub,0xffe683,0,0,4,2,2,1.7)
 const dial=ring(hub,4,tint);dial.position.z=3
 function part(name,x,y,z,hp){
  const a=new T.Group();a.position.set(x,y,z);hub.add(a);parts.push({name,a,hp});return a
 }
 for(const k of [-1,1]){
  const plate=part('Armor',k*3,0,2,220)
  mesh(plate,rock,steel,0,0,0,2.7,4,2);jewel(plate,tint,0,0,2,.4,3,.3)
  const motor=part('Engine',k*4,-3,-1,230)
  block(motor,iron,0,0,0,3,2,5);jewel(motor,tint,0,-1,-2,1,2,2.5)
  if(i===1||i===4){
   const a=part('Wing',k*7,2,0,370)
   for(let j=0;j<6;j++){
    mesh(a,gem,j%2?steel:0xe1eeff,k*(j+2),j*.94,-j,8,.98,2).rotation.z=k*.32
    jewel(a,tint,k*(j+8),j*.94+2,-j,2,.5,.65)
   }
  }
  for(let j=0;j<(i===5?4:1);j++){
   const a=part('Cannon',k*(i===5?6+j*4:5),1,2,200)
   block(a,steel,0,0,0,3,3,3)
   for(const s of [-1,1]){block(a,iron,s*.67,0,3,.8,1,6);block(a,tint,s*.67,0,6,.83,1,.55,true)}
  }
 }
 if(i===0){
  for(let j=-4;j<=4;j++)jewel(hub,tint,j*1.4,4.7,0,.75,6-Math.abs(j)*.8,1).rotation.z=-j*.12
  for(let j=0;j<3;j++){const hoop=ring(hub,8+j,tint);hoop.rotation.x=1.45;hoop.position.y=-2*j}
 }
 if(i===2)for(let j=0;j<8;j++){
  const a=part('Tentacle',Math.cos(j*tau/8)*9,-2,Math.sin(j*tau/8)*9,160)
  for(let k=0;k<7;k++){
   mesh(a,rock,k%2?0x912d71:steel,Math.sin(k*.55)*2,k*1.6,0,1.85-k*.18,1.8,1.85-k*.18)
   jewel(a,tint,Math.sin(k*.55)*2,k*1.6,1.35-k*.11,.5,.45,.5)
  }
 }
 if(i===3||i===6){
  for(let j=0;j<3;j++)ring(hub,7.5+2*j,tint).rotation.x=i===3?.3+j*.48:0
  for(let j=0;j<12;j++){
   const a=j*tau/12
   jewel(hub,tint,Math.sin(a)*11,Math.cos(a)*11,0,.62,1.7,.72).rotation.z=-a
  }
  if(i===6){block(dial,tint,0,4,0,.4,8,.35,true);block(dial,0xffffff,3,0,0,6,.55,.4,true)}
 }
 if(i===5){
  block(hub,iron,0,-2,0,44,6,11);block(hub,steel,0,1,0,42,1,12)
  for(let j=0;j<4;j++)block(hub,steel,0,4+j*2,-1,13-j*2,2,7)
  block(hub,tint,0,9,3,8,.7,1,true)
 }
 const ghosts=[]
 if(i===4)for(let j=0;j<3;j++){
  const g=hub.clone();g.traverse(m=>{if(m.isMesh)m.material=new T.MeshBasicMaterial({color:0x85ddff,transparent:true,opacity:.38})})
  extras.add(g);ghosts.push(g)
 }
 const wave=ring(extras,1,tint);wave.visible=false;wave.rotation.x=Math.PI/2
 const well=ring(extras,8,tint);well.visible=false;well.rotation.x=Math.PI/2
 const max=4750+520*i
 let seq=0,beam=t+5,windup=0,charged=0,cycle=t+4,rolling=0
 const e={kind,o,tint,boss:true,legend:true,enraged:true,reach:radius+2,fly:i===1,h:max,max,heat:0,stun:0,limit:1080,x:0,cd:1.2,velocity:V(),animate(){},parts,steer,breakPart,cleanup,
  intersects(point){
   if(point.distanceToSquared(o.position)>27**2)return false
   const local=o.worldToLocal(point.clone())
   return parts.some(v=>v.hp>0&&v.a.position.distanceToSquared(local)<(v.name==='Wing'?6:3)**2)
  }}
 o.position.copy(p).add(V(0,10,-84).applyAxisAngle(up,api.heading()))
 const count=name=>parts.filter(v=>v.name===name&&v.hp>0).length
 function breakPart(hit,n){
  const local=hit.point?o.worldToLocal(hit.point.clone()):V()
  const a=parts.filter(v=>v.hp>0).sort((a,b)=>a.a.position.distanceToSquared(local)-b.a.position.distanceToSquared(local))[0]
  if(!a)return n
  a.hp-=n
  if(a.hp<=0){
   a.a.visible=false;api.fx.boom(a.a.getWorldPosition(V()),.65);api.message(a.name.toUpperCase()+' DESTROYED',.8)
   e.heat+=125;if(!count('Wing'))e.fly=false
  }
  return n*(count('Armor')?.77:1.12)
 }
 function steer(t,dt,from){
  const q=o.position,axis=p.clone().sub(q);axis.y=0
  const d=axis.length();axis.normalize()
  const move=count('Engine')*.42+.16
  q.addScaledVector(axis,dt*move*T.MathUtils.clamp(d-(i===2?19:44),-6,15))
  q.addScaledVector(V(axis.z,0,-axis.x),move*dt*Math.sin(t*.78)*(i===5?2:11))
  q.y=sea(q.x,q.z,t).h+(e.fly?22:6)+1.8*Math.sin(t*1.6)
  o.rotation.y=Math.atan2(axis.x,axis.z);dial.rotation.z=t*(i===6?-1.35:.63)
  for(const part of parts)if(part.name==='Tentacle')part.a.rotation.z=Math.sin(t*2+part.a.position.x)*.64
  if(i===4){
   hub.visible=t%5<3.95
   ghosts.forEach((g,j)=>{g.position.copy(q).add(V(Math.cos(t+j*2)*27,0,Math.sin(t+j*2)*27));g.rotation.y=o.rotation.y})
  }
  if(t>=beam&&!windup){windup=t+2;charged=0;api.message('BEAM   /   HOLD 8 TO COUNTER',1.6)}
  if(windup){
   if(api.charge())charged+=dt
   if(t>=windup){
    api.fx.link(q,from,charged>=1?0x7efffb:0xff213b)
    windup=0;beam=t+8
    if(charged>=1){api.message('BEAM RETURN   /   STAGGER');e.stun=2;api.strike(e,225,tint)}
    else if(d<130)api.hurt(14)
   }else if(Math.floor(t*14)!==Math.floor((t-dt)*14))api.fx.link(q,from,charged>=1?0x62ffef:0xff6b70)
  }
  if(t>=cycle){
   cycle=t+6
   if(i===0){api.minions();tideRing.set([q.x,q.z,t,3.8]);rolling=t;wave.position.copy(q);wave.visible=true}
   if(i===2&&count('Tentacle')){wave.position.copy(p);rolling=t;wave.visible=true;api.message('TENTACLE   /   EVADE')}
   if(i===3){well.visible=true;well.position.copy(p).add(V(8,0,-5))}
   if(i===6){api.message('TIME REVERSAL');api.fx.flash(q,22,0xffd566,.5);for(const b of api.bolts())if(b.enemy)b.v.multiplyScalar(-1.4)}
  }
  if(wave.visible){
   const age=t-rolling,r=i===2?11:age*26
   wave.scale.setScalar(r);wave.position.y=sea(wave.position.x,wave.position.z,t).h+.8
   const delta=Math.hypot(p.x-wave.position.x,p.z-wave.position.z)
   if(i===2&&age>1.1){api.fx.boom(wave.position,1.6);if(delta<11)api.hurt(12);wave.visible=false}
   if(i===0){if(Math.abs(delta-r)<1&&p.y<wave.position.y+3)api.hurt(10);if(age>4)wave.visible=false}
  }
  if(well.visible){well.position.y=sea(well.position.x,well.position.z,t).h+1;api.pull(well.position,dt,22)}
  if((e.cd-=dt)>0)return
  e.cd=[1.1,.72,.86,.62,.9,1.2,.56][i]*(e.h<max*.45?.77:1)
  seq++
  function ray(a,speed,start=q){
   const list=api.bolts()
   if(list.length>=460)return
   const v=from.clone().sub(start).normalize().applyAxisAngle(up,a).multiplyScalar(speed)
   list.push({batched:true,enemy:true,o:{position:start.clone()},life:5,v,tint:seq%2?tint:0xff365d,m:false,trail:0})
  }
  for(const part of parts)if(part.name==='Cannon'&&part.hp>0){
   const start=part.a.getWorldPosition(V())
   for(let k=-2;k<=2;k++)ray(.084*k,32,start)
  }
  if(i===4){for(const g of ghosts)ray(0,26,g.position)}
  else if(i===1){for(let j=-5;j<=5;j++)ray(j*.11,24)}
  else if(i===2){for(let j=0;j<count('Tentacle');j++)ray((j-4)*.13,21)}
  else if(i!==5)for(let j=0;j<22;j++)ray(seq*.2+j*tau/22,i===6?(seq%2?12:33):20)
 }
 function cleanup(){
  if(i===0)tideRing[3]=0
  scene.remove(o,extras)
  const mats=new Set(),geos=new Set()
  for(const root of [o,extras])root.traverse(v=>{if(v.isMesh){mats.add(v.material);geos.add(v.geometry)}})
  for(const m of mats)m.dispose()
  for(const g of geos)if(![box,gem,rock].includes(g))g.dispose()
 }
 return e
}
