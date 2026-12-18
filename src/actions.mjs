export const diveWindow=1.65
export function parryTarget(foes,p,t){
 return foes.find(e=>e.reaver&&e.h>0&&!e.connected&&e.warn!=null&&t>=e.warn-.25&&t<e.warn+.34&&
   e.o.position.distanceToSquared(p)<36**2)
}
export function counter(e,foes,t){
 e.until=0;e.warn=0;e.connected=true;e.stun=2;e.heat=0;e.cd=t+4
 for(const foe of foes){
  if(foe!==e&&foe.h>0&&!foe.titan&&foe.o.position.distanceToSquared(e.o.position)<54**2)foe.slowUntil=t+2.6
 }
}
export function diveAim(p,foes,yaw,lock){
 let best,bestScore=Infinity
 const x=-Math.sin(yaw),z=-Math.cos(yaw)
 for(const e of foes){
  const q=e.o.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
  if(e.h<=0||d>78||q.y>p.y+12)continue
  const facing=(dx*x+dz*z)/Math.max(1,d)
  if(e!==lock&&facing<.2)continue
  const score=e===lock?-1:d+24*(1-facing)
  if(score<bestScore){best=e;bestScore=score}
 }
 const q=best?.o.position
 return {x:q?.x??p.x+x*32,z:q?.z??p.z+z*32}
}
export class Plunge{
 until=0;active=false;skim=false;pressed=false;altitude=0
 reset(){this.until=0;this.active=this.skim=this.pressed=false}
 arm(t){this.until=t+diveWindow}
 begin(t,p,water,foes,yaw,lock){
  if(t>=this.until||p.y-water.h<2.5||this.active)return false
  this.until=0;this.active=this.pressed=true;this.skim=false
  this.altitude=p.y-water.h
  this.trail=t
  this.aim=diveAim(p,foes,yaw,lock)
  return true
 }
 steer(surf,p,h,wanted,held){
  const dx=this.aim.x-p.x,dz=this.aim.z-p.z,r=Math.hypot(dx,dz)
  if(r>6){
   const speed=Math.min(109,Math.max(31,r/Math.max(.13,h/50)))
   wanted.set(dx*speed/r,0,dz*speed/r)
  }else if(wanted.lengthSq())wanted.setLength(24)
  else wanted.set(0,0,-24)
  if(!held&&this.pressed){
   this.pressed=false
   if(surf.canSkim(h))this.skim=true
  }
  return !this.skim
 }
}
export const orders=['Intercept','Escort','Focus','Regroup']
export function assistTarget(mode,foes,p,locked,ship){
 if(mode===4)return null
 if(mode===3&&locked?.h>0&&!locked.titan&&!locked.shielded)return locked
 const center=mode===2&&ship?ship.position:p
 let best,rank=Infinity
 for(const e of foes){
  if(e.h<=0||e.titan||e.shielded)continue
  const d=e.o.position.distanceToSquared(center)
  if(d>(mode===3?250:116)**2)continue
  const score=d-(mode===2&&e.carrier?20000:mode===3&&(e.command||e.boss)?70000:0)
  if(score<rank){best=e;rank=score}
 }
 return best
}

// A fresh press after the opening sweep requests a joint move. Holding
// melee still chains normally and never spends the opportunity by itself.
export class FollowUp{
 until=0
 arm(t){this.until=t+1.6}
 reset(){this.until=0}
 take(t,pilot,p,foes,shots,ship){
  if(t>=this.until)return null
  this.reset()
  const rescue=pilot==='rin'
  const d=q=>Math.min(p.distanceToSquared(q),rescue&&ship?ship.position.distanceToSquared(q):Infinity)
  const targets=foes.filter(e=>e.h>0&&!e.titan&&!e.shielded&&d(e.o.position)<(rescue?48:86)**2)
    .sort((a,b)=>d(a.o.position)-d(b.o.position)).slice(0,rescue?10:6)
  const clear=rescue?shots.filter(b=>b.life>0&&b.enemy&&d(b.o.position)<52**2):[]
  return {name:rescue?'LIFELINE':'CROSSFIRE',power:rescue?36:82,targets,clear,rescue}
 }
}
