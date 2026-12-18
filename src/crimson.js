import * as T from 'three'
import {sea} from './surf.mjs'

import {poolRadius} from './slick.mjs'
// A fixed-size world-space mask. The ocean samples it on the displaced surface,
// so a breaking wave can't leave a floating decal behind.
export function crimson(){
 const map=document.createElement('canvas')
 map.width=map.height=768
 const ctx=map.getContext('2d')
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=96
 const brush=stamp.getContext('2d')
 const radial=brush.createRadialGradient(48,48,0,48,48,48)
 radial.addColorStop(0,'#fff');radial.addColorStop(.48,'#fffc');radial.addColorStop(1,'#fff0')
 brush.fillStyle=radial;brush.fillRect(0,0,96,96)
 const texture=new T.CanvasTexture(map)
 texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const uniform={value:0},center={value:new T.Vector2()}
 let wakes=[],last=-1,lastWake=-1,previous=2
 function spill(e,t,level,fx,pool){
  if(!level)return
  const q=e.o.position.clone(),height=Math.max(0,q.y-sea(q.x,q.z,t).h)
  const delay=Math.sqrt(height/40),size=e.boss?30:e.large?18:e.swarm?9:12
  pool.start??=t+delay;pool.size=Math.max(size,pool.size||0)
  fx.pulse(q,size*.53,level===2?0xa3133d:0x74354b,.45)
  if(level===2)for(let i=0;i<7;i++){
   const v=new T.Vector3(3*Math.cos(i),-4,3*Math.sin(i))
   fx.streak(q,0x9b123d,v,1.45,.24,delay+.06,80)
  }
 }
 function draw(t,p,grounded,level,fx,pools){
  if(!level){previous=0;uniform.value=0;return}
  if(t-last<.05&&level===previous)return
  previous=level;last=t
  if(!pools.length){uniform.value=0;return}
  uniform.value=level===2?.89:.33
  if(grounded&&t-lastWake>.056){
   lastWake=t;wakes.push({x:p.x,z:p.z,start:t})
  }
  wakes=wakes.filter(a=>t-a.start<3.4)
  center.value.set(Math.round(p.x),Math.round(p.z))
  ctx.clearRect(0,0,768,768)
  function blot(x,z,r,opacity){
   ctx.globalAlpha=Math.min(1,opacity)
   ctx.drawImage(stamp,384+x-center.value.x-r,384+z-center.value.y-r,r*2,r*2)
  }
  for(const pool of pools){
   const {x,z,amount}=pool
   if(Math.abs(p.x-x)>426||Math.abs(p.z-z)>426)continue
   const age=Math.min(18,Math.max(0,t-(pool.start??-2)))
   const drain=pool.drain==null?0:T.MathUtils.smoothstep(t-pool.drain,0,1)
   const r=(pool.initial??poolRadius(pool,t,level))*(1-drain)
   const alpha=1-drain,u=x,v=z
   blot(u,v,r,alpha)
   for(let i=0;i<5;i++){
    const a=x+i*4.3+age*.07+drain*4.8
    blot(u+Math.cos(a)*r*.65,v+Math.sin(a)*r*.49,r*.58,alpha*.53)
   }
  }
  ctx.globalCompositeOperation='destination-out'
  for(const w of wakes)blot(w.x,w.z,3.5+(t-w.start),.68*(1-(t-w.start)/3.4))
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
  texture.needsUpdate=true
 }
 return {texture,uniform,center,spill,draw,
  refresh(){last=-1;uniform.value=0}
 }
}
