import * as T from 'three'
import {sculpture} from './fleet'
import {sea} from './surf.mjs'
import {positionAt} from './crossings.mjs'

// Build the flagship and two outriders as a single silhouette at chart scale.
function flotilla(friendly){
 const color=friendly?0x54ffed:0xff2858,deck=friendly?0x4590a9:0x603866
 const trim=friendly?0xeafcff:0x302547,iron=0x131d38
 return sculpture((box,gem,tower)=>{
  for(let i=-1;i<=1;i++){
   const x=i*18,z=i?-18:0,s=i?.72:1
   const block=(c,a,b,d,w,h,l)=>box(c,x+a*s,b*s,z+d*s,w*s,h*s,l*s)
   gem(iron,x,0,z,6*s,6*s,24*s)
   block(deck,0,1,0,8,3.7,26);block(trim,0,3.2,0,8.4,1,27)
   for(const k of [-1,1])block(color,k*4,2,0,.45,.73,24)
   block(trim,0,5,-6,6,4,6);block(iron,0,7.3,-6,7,1.3,5)
   block(color,0,7.4,-3.3,5,.6,.3);block(trim,0,8.4,-6,7,.65,6)
   tower(iron,x,10*s,z-8*s,.3,13*s,.3)
   block(color,0,15,-10.5,.5,2.6,6)
   if(friendly){
    for(let j=0;j<3;j++)for(const k of [-1,1]){
     block(j===1?0xf79749:0x4be0db,k*1.9,5,j*5,3.4,3,4.6)
     block(trim,k*1.9,5.1,j*5,.53,3.1,4.76)
    }
   }else{
    for(const k of [-1,1])gem(color,x+k*2.5*s,5*s,z+3*s,1.7*s,6*s,3*s,-k*.28)
    gem(color,x,19*s,z-8*s,2*s,4*s,2*s)
   }
  }
 })
}
export function seaRoutes(scene){
 const mat=new T.MeshBasicMaterial({vertexColors:true}),enemy=flotilla(false)
 const create=g=>{const o=new T.Mesh(g,mat);o.visible=false;scene.add(o);return o}
 const tender=create(flotilla(true))
 tender.scale.setScalar(.64)
 const pad=new T.Mesh(new T.RingGeometry(12,12.7,72),new T.MeshBasicMaterial({color:0x89ffca,side:T.DoubleSide}))
 pad.rotation.x=-Math.PI/2;pad.visible=false;scene.add(pad)
 function service(t,open,flight){
  tender.visible=open
  const x=105*Math.sin(.095*t)
  tender.position.set(x,sea(x,-275,t).h*.55,-275)
  tender.rotation.y=Math.cos(.095*t)>0?Math.PI/2:-Math.PI/2
  pad.visible=!!flight
  if(flight)pad.position.set(flight.x,sea(flight.x,flight.z,t).h+.65,flight.z)
 }
 const groups=[create(enemy),create(enemy)],supply=create(flotilla(true))
 function sail(site,age,t,plan){
  const {x,z,vx,vz,yaw}=positionAt(plan,site,age)
  supply.rotation.y=Math.PI/2+yaw
  Object.assign(supply.userData,{vx,vz,heading:yaw})
  supply.visible=true;supply.position.set(x,sea(x,z,t).h*.55,z)
  supply.rotation.z=.022*Math.sin(t)
 }
 function draw(list,t){
  groups.forEach((o,i)=>{
   const f=list[i]
   o.visible=!!f?.active
   if(!o.visible)return
   o.position.set(f.x,sea(f.x,f.z,t).h*.5,f.z)
   o.rotation.set(.02*Math.sin(t),f.yaw,.015*Math.cos(t))
  })
 }
 return {draw,supply,sail,service,tender,pad}
}
