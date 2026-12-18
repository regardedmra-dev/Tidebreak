const clamp=n=>Math.max(0,Math.min(1,n))
export const reach=[14,16,21],power=[48,58,98],times=[.39,.42,.67]
export const titles=['SWEEP','RETURN','WHIRL']
export const swing=f=>{f=clamp((f-.16)/.58);return f*f*(3-2*f)}
export function bearing(index,f){
 const u=swing(f)
 return index===2?Math.PI*(2*u-1):(index===0?1:-1)*(1.57-3.14*u)
}
export function contact(index,lo,hi,dx,dy,dz,yaw,r,range=reach[index]){
 const d=Math.sqrt(dx*dx+dz*dz)
 if(d>range+r||Math.abs(dy)>r+(index===2?9:5.2))return false
 const angle=Math.atan2(dx*Math.cos(yaw)-dz*Math.sin(yaw),-dx*Math.sin(yaw)-dz*Math.cos(yaw))
 const a=bearing(index,lo),b=bearing(index,hi),tol=.21+Math.asin(Math.min(1,r/Math.max(d,.001)))
 return angle>=Math.min(a,b)-tol&&angle<=Math.max(a,b)+tol
}
// Input sequence maps to [swing arc, name, duration, power, reach, slope].
export const moves={
 LLRL:[0,'SKY',.48,103,21,-1.25],LRRL:[2,'TORNADO',.78,123,30,0],
 RLLR:[1,'GUILLOTINE',.63,185,21,-1.2],RRLR:[0,'DIMENSION',.61,62,32,.58],
 LRLR:[1,'FLURRY',.27,56,21,-.44],LRLRL:[2,'THOUSAND',.87,52,29,0],
 U:[0,'CRESCENT',.43,56,17,-1.3],P:[0,'RUSH',.53,66,13,0],
 F:[1,'PHANTOM',.39,143,16,-.54],B:[2,'COUNTER',.45,142,20,0],
 L:[0,'SWEEP',.39,48,14,.28],LL:[1,'RETURN',.42,58,16,-.28],
 LLL:[2,'WHIRL',.67,98,21,0],LLLL:[0,'RISE',.33,80,19,.72],
 LLLLL:[1,'BREAKER',.58,151,24,-.85],
 R:[1,'HEW',.46,78,17,-.58],RR:[0,'SPLIT',.5,108,20,.9],
 RRR:[2,'MAELSTROM',.72,172,29,0],
 LR:[1,'HOOK',.38,76,19,-.52],RL:[0,'RIPOSTE',.32,68,18,.45],
 LLR:[0,'CROSS',.57,168,26,.65],RRL:[0,'CROSS',.57,168,26,.65],
 LRL:[2,'CYCLONE',.53,128,26,0],RLR:[1,'CRUSH',.56,185,21,-1],
 LRR:[2,'MAELSTROM',.72,172,29,0],RLL:[0,'RISE',.33,100,22,.72]
}
export class Combo {
 index=-1;start=-10;ready=0;hit=new Set();yaw=0;distance=0;total=0
 pending=[];chain='';move=null;flashUntil=-1
 reset(){this.move=null;this.index=-1;this.start=-10;this.distance=0;this.ready=0;this.flush();this.hit.clear();this.total=0;this.flashUntil=-1}
 flush(){this.pending.length=0;this.chain=''}
 queue(t,key='L'){if(this.pending.length<5)this.pending.push({key,at:t})}
 step(t,held,yaw,p,locked,foes){
  if(t<this.ready)return false
  if(this.pending.length&&t-this.pending[0].at>3)this.flush()
  if(!held&&!this.pending.length)return false
  const key=this.pending.shift()?.key||'L'
  const next=this.chain+key
  this.chain=t-this.ready<.65&&moves[next]?next:key
  this.move=moves[this.chain]
  this.index=this.move[0]
  if(this.chain.length===1)this.total=0
  this.start=t;this.ready=t+this.move[2];this.hit.clear()
  this.yaw=yaw;this.distance=this.index===2?2:4
  this.flash=false
  this.reverse=false
  if(key==='P'){this.distance=0;return true}
  if(t<this.flashUntil&&key==='L'){
   this.flashUntil=-1
   let nearest=35
   for(const e of foes){
    const q=e.o.position,d=q.distanceTo(p)
    if(e.h<=0||d>nearest||Math.abs(q.y-p.y-2)>7)continue
    this.flash=true;nearest=d;this.yaw=Math.atan2(p.x-q.x,p.z-q.z)
    this.distance=Math.max(0,Math.hypot(q.x-p.x,q.z-p.z)-5)
   }
   if(this.flash)return true
  }
  let best=999
  for(const e of foes){
   if(e.h<=0)continue
   const q=e.o.position,x=q.x-p.x,z=q.z-p.z
   const d=Math.hypot(x,z)
   if(d>(key==='F'?32:42)||Math.abs(q.y-p.y-2)>13+(e.reach||2))continue
   const dot=(-x*Math.sin(yaw)-z*Math.cos(yaw))/Math.max(d,.01)
   if(dot<.44&&e!==locked)continue
   const score=e===locked?-1:d+13*(1-dot)
   if(score>=best)continue
   best=score
   this.yaw=Math.atan2(-x,-z)
   this.distance=key==='F'?d+5:Math.max(0,Math.min(this.index===2?15:23,d-7))
  }
  if(key==='F'){
   if(best===999)this.distance=14
   else {this.yaw+=Math.PI;this.reverse=true}
  }
  return true
 }
 pose(t){
  if(this.index<0||t>=this.ready)return null
  const f=clamp((t-this.start)/this.move[2])
  return {f,move:this.move,chain:this.chain,index:this.index,turn:this.chain==='P'?0:bearing(this.index,f),weight:clamp(Math.min(f*8,(1-f)*5)),yaw:this.yaw}
 }
 travel(t,dt,p){
  if(t>=this.start+.17)return
  const k=u=>.5-.5*Math.cos(Math.PI*clamp(u/.15))
  const d=(this.reverse?-1:1)*this.distance*(k(t-this.start+dt)-k(t-this.start))
  p.x-=Math.sin(this.yaw)*d;p.z-=Math.cos(this.yaw)*d
 }
 resolve(t,dt,p,foes,shots,land,cut){
  if(this.index<0||t>=this.ready)return
  const i=this.index,f=(t-this.start)/this.move[2]
  const rush=this.move[1]==='RUSH'
  if(rush?f>.94:f<.16||f>.78)return
  const touches=(q,r)=>{
   const x=q.x-p.x,y=q.y-p.y-2,z=q.z-p.z
   if(!rush)return contact(i,f-dt/this.move[2],f,x,y,z,this.yaw,r,this.move[4])
   const s=Math.sin(this.yaw),c=Math.cos(this.yaw),d=-x*s-z*c
   return d>=-r&&d<=this.move[4]+r&&Math.abs(x*c-z*s)<2+r&&Math.abs(y)<3+r
  }
  for(const e of foes){
   if(e.h<=0||this.hit.has(e)||!touches(e.o.position,e.reach||(e.boss?5:2.6)))continue
   this.hit.add(e);this.total++
   land(e,this.move[3],i)
  }
  if(cut||i===2)for(const b of shots)if(b.enemy&&b.life>0&&touches(b.o.position,1.3)){b.life=0;cut?.(b)}
 }
}
