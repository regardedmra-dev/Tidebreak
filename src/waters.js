import * as T from 'three'
import {horizonTiles} from './horizon.mjs'
import {sea} from './surf.mjs'
import {sceneryMaterial} from './tempest'
import {sculpture} from './fleet'
import {positionAt} from './crossings.mjs'
import {volcano,places,range,region,climate,gates,cargo,isPort,byId} from './voyage.mjs'

import {missions,tideSites} from './tides.mjs'
// A single static draw per approach. The active expedition supplies its own
// interactive version, including the survivors and the submerged rooms.
function landmark(index){
 const {feature,color}=missions[index]
 return sculpture((box,gem,tower)=>{
  if(feature==='deck'){
   const hull=index===4?0x476181:0x6e4039
   box(hull,0,.25,-75,32,10,96)
   box(navy,0,5.4,-75,36,1.2,98)
   box(steel,0,2.65,-17,13,.68,19,0,Math.atan(1/3))
   for(const side of [-1,1]){
    box(gold,side*6,3.1,-17,.24,.1,19,0,Math.atan(1/3))
    box(gold,side*6,6.04,-75,.24,.05,94)
    for(let j=0;j<12;j++)box(j%3?gold:mint,side*17,6.18,-30-j*8,.42,.32,1)
   }
   for(let i=0;i<16;i++)box(white,0,6.04,-28-i*6,.45,.04,3)
   for(let i=0;i<4;i++)box(i===2?navy:steel,12,8+i*3,-88,7+i%2,3,18-i*3)
   box(mint,12,14,-82,6,1,.22)
   box(navy,12,24,-89,.6,13,.6)
   box(steel,12,29,-89,9,.55,1,.22)
   for(let i=0;i<3;i++){
    gem(steel,-11,6.65,-50-29*i,1.2,1.1,6)
    gem(hull,-11,6.65,-50-29*i,5,.35,2.5)
   }
  }else if(feature==='dive'){
   for(const side of [-1,1]){
    tower(0x1b4356,side*14,0,-38,9,32,10)
    gem(0x15627d,side*7,11,-38,14,6,8)
    gem(color,side*9,16,-38,1.4,6,1.4)
   }
  }else if(feature==='storm'){
   for(const [x,z] of [[0,-32],[-40,-74],[28,-104]]){
    tower(navy,x,3,z,2.8,13,2.8)
    box(steel,x,12,z,.65,8,.65)
    gem(gold,x,14,z,1.2,3,1.2)
   }
  }else{
   box(0xe96d33,0,.42,0,6,1.2,5)
   for(const side of [-1,1])box(gold,side*2.6,1,0,.74,1,5)
   box(navy,1.9,2.4,-1.45,.13,3.5,.13)
   box(0xff684b,1.4,3.94,-1.45,1.2,.69,.08)
  }
 })
}
const steel=0x526684,navy=0x162942,white=0xf1f6ff,gold=0xffb737,mint=0x9effff
function carrierHull(){
 return sculpture((box,gem,tower)=>{
  box(navy,0,0,0,58,6,12)
  box(steel,0,2,0,62,4,13)
  box(white,0,3.5,0,64,1.5,16)
  box(0x3e506a,0,4.4,0,67,.7,18)
  for(const i of [-1,1]){
   box(white,0,4.8,i*8.6,66,.1,.23)
   box(gold,4,4.82,2+i*3.9,54,.12,.22)
   gem(steel,29*i,1,0,9,4,6)
   for(let j=-4;j<=4;j++){
    box(mint,7*j,3.8,i*8.35,2.2,.44,.35)
    box(white,j*6,4.83,2,3,.12,.42)
   }
  }
  for(let j=0;j<6;j++)box(white,25+j*1.2,4.84,2,.63,.13,6)
  // Recessed hangars, davits, lifeboats and a stepped bridge.
  for(const d of [-1,1]){
   for(let j=-3;j<=3;j++){
    const u=j*7
    box(navy,u,1.95,d*6.68,6.58,2.22,.25)
    box(0x8696af,u,1.18,d*6.95,6,.32,.64)
    for(let k=-1;k<2;k++)box(0xd8ffff,u+1.3*k,2.53,d*6.9,.55,.27,.15)
    if(j%2===0){
     gem(0xff7536,u,1.79,7.55*d,2.65,.58,.7)
     box(white,u,2.14,d*7.6,2.56,.29,.43)
    }
    box(steel,u,3.45,d*8.39,5.7,.67,.16)
    for(let k=-2;k<=2;k++)box(navy,u+k,5.23,8.6*d,.064,1,.08)
    box(white,u,5.67,d*8.6,6.82,.08,.08)
   }
   box(0xfc7744,0,.28,d*6.05,55,.48,.17)
  }
  box(white,-5,8,-5,10,7,4)
  box(steel,-5,7,-2.91,9.8,3.2,.18)
  for(let k=0;k<4;k++)box(navy,-8+k*2,7.52,-2.78,1.5,.73,.13)
  box(white,-2,13,-5,5,2.1,3)
  box(navy,-2,13.2,-5,5.6,.86,3.6)
  box(gold,-1,14.8,-5,.56,.56,.68)
  tower(steel,-9,14,-5,.19,6,.19)
  box(white,-9,15.2,-5,4,.3,.63)
  box(navy,-4,10,-5,14,1.5,5)
  box(mint,-4,10.4,-2.46,12,.45,.15)
  box(white,-4,11.6,-5,13,1,5)
  tower(steel,-6,16,-5,.4,10,.4)
  box(0xf5614a,-6,21,-5,.8,1,.8)
  box(steel,-6,18,-5,7,.9,1.6)
  for(const j of [-21,-13,4,13,21]){
   gem(white,j,5.6,-4,3.4,.63,.73)
   gem(white,j-.34,5.5,-4,1.42,.24,3.28)
   gem(navy,j+.65,6.05,-4,.98,.42,.44)
   gem(0xff5146,j-2,6.1,-4,.6,1.1,.18)
  }
 })
}
function island(type,variation){
 const basalt=type===1,red=type===2
 const palette=basalt?[0x232143,0x4a537e,0x6e7b9a]:red?[0x633a56,0x965355,0xdf9871]:[0x335477,0x567e8d,0x8fac94]
 return sculpture((box,gem,tower)=>{
  tower(palette[0],0,-2,0,23,9,22)
  for(let j=0;j<16;j++){
   const r=4+(j%4)*4,x=r*Math.cos(j*2.4+variation*r),z=r*Math.sin(j*2.4+variation*r)
   const h=5+(17-r)*(1.7+.7*Math.sin(3.8*j))+(basalt?10:0)
   tower(palette[j%3],x,h/2-2,z,6,h+5,6)
   for(let k=0;k<4;k++){
    const a=j*3+k*1.54
    gem(palette[(j+k)%3],x+Math.sin(a)*5,h*.36,z+Math.cos(a)*5,2.6,h*(.48+.03*k)+5,2.9,.075*Math.sin(a))
   }
   if(basalt){
    if(j%3===1)box(0xff993d,x,h,z,.65,5,.65)
   }else{
    tower(red?0xffb157:0x77b787,x,h+.6,z,5.2,1.3,5.2)
    if(j%3===0){
     tower(navy,x,h+3,z,.44,6,.44)
     gem(red?0xef4b4e:0x208573,x,h+5,z,5,4,4)
     gem(red?0xff8970:0x9fc650,x-1,h+7,z+1,4,3,4)
    }
   }
  }
  if(variation===1){
   tower(navy,0,32,0,4,30,4)
   for(const y of [38,44,49]){
    tower(steel,0,y,0,5,.85,5)
    tower(basalt?gold:mint,0,y+1,0,4,.75,4)
   }
   tower(navy,0,55,0,.36,16,.36)
   box(gold,0,63,0,.75,.75,.75)
   box(navy,0,54,0,8,.6,.55)
  }
  if(variation===2&&!basalt){
   for(const k of [-1,1])tower(0xe9473a,k*8,34,0,1.1,20,1.1)
   box(0xd33834,0,43,0,25,2,1.8)
   box(navy,0,44,0,29,1.2,2.3)
   box(0xe54e3f,0,40,0,21,1,.8)
  }
  if(basalt)for(let i=0;i<4;i++)gem(0x6b5e99,3*i-6,29-i*3,0,2,22,3,.13*i)
 })
}
function beacon(port,color){
 return sculpture((box,gem,tower)=>{
  tower(navy,0,0,0,port?7:3,6,port?7:3)
  tower(white,0,4,0,port?4:1.55,6,port?4:1.55)
  tower(color,0,6,0,port?4.2:1.67,1.4,port?4.2:1.67)
  if(port){
   for(let i=0;i<6;i++)tower(i%2?white:0xe32e48,0,9+i*3.7,0,3.9-i*.24,3.7,3.9-i*.24)
   tower(navy,0,30,0,4.6,1.7,4.6)
   tower(gold,0,33,0,3,5,3)
   gem(navy,0,36,0,5,3.1,5)
   tower(white,0,40,0,.22,7,.22)
   box(0xff593a,2,42,0,4,.9,.3)
  }else gem(color,0,11,0,2.7,4,2.7)
 })
}
export function makeWaters(scene,islands,p,camera){
 const mat=sceneryMaterial(),basic=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const add=(geom,m=basic)=>{
  const o=new T.Mesh(geom,m);scene.add(o);return o
 }
 const carrier=add(carrierHull(),mat)
 carrier.visible=false
 const land=Array.from({length:9},(_,i)=>island(i%3,Math.floor(i/3)))
 const original=[...islands,[volcano.x,volcano.z,64]],cache=[]
 const landmarks=tideSites.flatMap(site=>{
  const raft=missions[site.tide].feature==='rescue',geometry=landmark(site.tide)
  return Array.from({length:raft?(site.tide===6?3:2):1},(_,j)=>{
   const o=add(geometry,mat)
   o.position.set(site.x+(raft?[-14,29,-23][j]:0),0,site.z+(raft?-32-j*37:0))
   return {site,o,raft}
  })
 })
 const markers=places.map(v=>{
  const port=isPort(v.id),color=parseInt(v.color.slice(1),16)
  const buoy=add(beacon(port,color))
  const hoop=add(new T.TorusGeometry(port?13:8,.24,6,48),new T.MeshBasicMaterial({color}))
  const beam=add(new T.CylinderGeometry(.45,2.4,88,10),new T.MeshBasicMaterial({color,transparent:true,opacity:.29,depthWrite:false}))
  return {v,buoy,hoop,beam,port}
 })
 const coin= new T.OctahedronGeometry(1)
 const pearl=new T.MeshBasicMaterial({color:0xffec6e})
 const rings=gates.map(()=>add(new T.TorusGeometry(15,.52,6,48),new T.MeshBasicMaterial({color:gold})))
 const crates=cargo.map(()=>add(sculpture((box,gem)=>{
  box(navy,0,0,0,4,3,4)
  for(const d of [-1,1])box(gold,d,0,0,.4,3.2,4.2)
  gem(gold,0,5,0,1,2,1)
 })))
 // Reduced silhouettes fill the next eight rows of cells. The inner
 // seven-by-seven grid retains the detailed mesh and full collision.
 const outer=new T.InstancedMesh(sculpture((box,gem,tower)=>{
  tower(0x344d68,0,7,0,22,22,20)
  tower(0x4a6575,-5,19,1,13,31,11)
  tower(0x63838a,10,10,3,8,23,8)
  gem(0x35536e,-2,34,0,9,13,8)
 }),new T.MeshBasicMaterial({vertexColors:true}),529)
 scene.add(outer);outer.frustumCulled=false
 const proxy=new T.Object3D()
 let lastX,lastZ,tiles=[]
 function stream(){
  const a=Math.floor(p.x/240),b=Math.floor(p.z/240)
  if(a===lastX&&b===lastZ)return
  lastX=a;lastZ=b
  outer.count=0
  for(const tile of horizonTiles(a,b)){
   proxy.position.set(tile.x,0,tile.z);proxy.scale.y=tile.h/41
   proxy.rotation.y=tile.h;proxy.updateMatrix()
   outer.setMatrixAt(outer.count++,proxy.matrix)
  }
  outer.instanceMatrix.needsUpdate=true
  tiles=region(a,b)
  islands.splice(0,islands.length,...original)
  while(cache.length<tiles.length)cache.push({o:add(land[0],mat),loot:add(coin,pearl)})
  cache.forEach(({o,loot},i)=>{
   const item=tiles[i]
   o.visible=!!item;loot.visible=false
   if(!item)return
   const {x,z,h}=item,{rain,dusk}=climate(item)
   o.geometry=land[3*Math.floor(item.kind*3)+(rain>.4?1:dusk>.45?2:0)]
   o.position.set(x,0,z);o.rotation.y=h;o.scale.y=h/41
   islands.push([x,z,h])
  })
 }
 function sail(age,t,plan){
  const {x,z,vx,vz,yaw}=positionAt(plan,byId.escort,age)
  Object.assign(carrier.userData,{vx,vz,heading:yaw})
  carrier.rotation.y=yaw
  carrier.position.set(x,sea(x,z,t).h*.55,z)
  carrier.rotation.z=.021*Math.sin(t)
 }
 function draw(t,event,save){
  const weather=climate(p)
  // A passing front reaches the open sea between regional weather systems.
  const front=T.MathUtils.smoothstep(Math.sin(t*.052+p.x*.00035-p.z*.00042-1.25),.48,.94)
  if(front>weather.rain){
   weather.rain=front;weather.dusk*=1-front
   if(front>.6)weather.name='Storm front'
  }
  if(event?.plan&&!event.plan.outer){weather.rain=1;weather.dusk=0;weather.name='Squall'}
  scene.fog.color.setHex(0xafe2ff).lerp(new T.Color(0x7384a9),weather.rain).lerp(new T.Color(0xffb897),weather.dusk)
  scene.fog.near=1350-120*weather.rain;scene.fog.far=2580-100*weather.rain
  for(const {site,o,raft} of landmarks){
   o.visible=!event&&range(p,site)<850
   if(o.visible&&raft)o.position.y=sea(o.position.x,o.position.z,t).h
  }
  for(const {v,buoy,hoop,beam,port} of markers){
   const active=range(p,v)<2200&&!event
   buoy.visible=hoop.visible=beam.visible=active
   if(!active)continue
   hoop.material.color.set(save.fronts.fallen.includes(v.id)?'#ff3356':v.color)
   beam.material.color.copy(hoop.material.color)
   const x=v.x+(port?-31:v.tide!=null?-30:0),z=v.z-(v.tide==null?30:12)
   buoy.position.set(x,port?0:sea(x,z,t).h,z)
   hoop.position.set(x,port?32:13+buoy.position.y,z)
   hoop.quaternion.copy(camera.quaternion)
   beam.position.set(x,50,z)
  }
  tiles.forEach(({x,z,shard,id},i)=>{
   const {loot,o}=cache[i]
   o.visible=true
   loot.visible=shard&&Math.hypot(p.x-x,p.z-z)<660&&!save.collected.includes(id)
   if(!loot.visible)return
   loot.position.set(x+39,sea(x+39,z,t).h+5+Math.sin(t*3),z)
   loot.scale.set(1.8,3.4,1.8);loot.rotation.y=t*2
  })
  rings.forEach((o,i)=>{
   o.visible=!event?.operation&&event?.id==='race'&&i>=event.index
   if(!o.visible)return
   const {x,z}=gates[i]
   o.position.set(x,sea(x,z,t).h+7,z)
   o.material.color.setHex(i===event.index?0xffd749:0x80e8ff)
  })
  crates.forEach((o,i)=>{
   o.visible=!event?.operation&&event?.id==='salvage'&&!event.found.has(i)
   if(o.visible)o.position.set(cargo[i].x,sea(cargo[i].x,cargo[i].z,t).h+1,cargo[i].z)
  })
  return weather
 }
 return {stream,draw,sail,carrier,get tiles(){return tiles}}
}
