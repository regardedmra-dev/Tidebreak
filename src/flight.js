import * as T from 'three'
import {sculpture} from './fleet'
import {distance} from './patrol.mjs'

export function flights(scene,islands,api){
 const model=sculpture((box,gem)=>{
  for(let i=-1;i<=1;i++){
   const x=i*12,z=i?-9:1
   gem(0x193551,x,0,z,1.6,1.2,6.2)
   gem(0xd6fcff,x,.55,z+1,1.45,.94,5.7)
   gem(0x11898e,x,1.35,z+1,.98,.65,2.5)
   for(const k of [-1,1]){
    gem(0xe0f3ff,x+3.2*k,0,z-1,4.8,.43,2.3,k*.08)
    gem(0x15ebc7,x+6.6*k,.32,z-1,1.6,.47,1.65,k*.08)
    gem(0x115685,x+1.4*k,.86,z-4,.52,1.37,2,-k*.41)
    gem(0x68ffe4,x+k*.79,0,z-6,.51,.46,2.4)
    gem(0x57ffe7,x+k*.79,0,z-13,.16,.14,7.4)
   }
   if(!i)gem(0x63ffca,0,6,1,2.1,3.5,2.1)
  }
 })
 const material=new T.MeshBasicMaterial({vertexColors:true})
 const planes=[]
 function draw(list,t,defense){
  while(planes.length<list.length){
   const o=new T.Mesh(model,material);scene.add(o);planes.push(o)
  }
  planes.forEach((o,i)=>{
   const a=list[i];o.visible=!!a
   if(!a)return
   const theta=t*.6
   const x=defense?defense.x+Math.sin(theta)*43:a.x
   const z=defense?defense.z+Math.cos(theta)*43:a.z
   let alt=22+2*Math.sin(2*t+i)
   for(const [u,v,h] of islands){
    const d=Math.hypot(u-x,v-z)
    if(d<110)alt=Math.max(alt,(h*1.5+15)*(1-T.MathUtils.smoothstep(d,30,110)))
   }
   o.position.set(x,alt,z)
   o.rotation.set(.03*Math.sin(t),defense?theta+Math.PI/2:a.yaw,.12*Math.sin(1.5*t),'YXZ')
  })
 }
 function cover(event,t,p){
  if(t<event.backupAt)return
  const targets=api.foes().filter(e=>e.h>0&&distance(e.o.position,p)<135).slice(0,3)
  if(!targets.length)return
  event.backupAt=t+1.45
  const from=planes[0]?.position.clone()||p.clone()
  targets.forEach((e,i)=>{
   const origin=from.clone();origin.x+=12*(i-1)
   api.fx.link(origin,e.o.position,0x73ffdd)
   api.fx.flash(origin,6,0x94ffed,.24)
   api.assist(e)
  })
  event.volleys++
 }
 return {draw,cover,positions:()=>planes.filter(o=>o.visible).map(o=>o.position)}
}
