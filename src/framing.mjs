// Blend once when changing weapons or acquiring a flyer. Repeated attacks
// never restart the transition. Ignore brief gaps in free-aim tracking.
export class Framing {
 reset(){this.melee=0;this.air=0;this.until=-1;this.depth=60;this.depthGoal=60}
 constructor(){this.reset()}
 step(dt,t,blade,enabled,locked,hover,p,sea){
  const mark=locked||hover
  const q=mark?.o.position
  const airborne=enabled&&!blade&&mark?.h>0&&!mark.titan&&
    (mark.fly||mark.air||q.y-sea(q.x,q.z,t).h>10)
  if(airborne){
   this.until=t+.36
   this.depthGoal=Math.max(4,p.distanceTo(q))
   if(this.air<.01)this.depth=this.depthGoal
  }else if(blade||locked||!enabled)this.until=-1
  this.depth+=(this.depthGoal-this.depth)*(1-Math.exp(-6*dt))
  this.melee+=((blade?1:0)-this.melee)*(1-Math.exp(-6*dt))
  this.air+=((t<this.until?1:0)-this.air)*(1-Math.exp(-6*dt))
 }
}

// Only deliberate shooter input opens the wide view. The short hold bridges bursts.
export class CombatView {
 constructor(){this.reset()}
 reset(){this.mix=0;this.until=-1;this.recovering=false}
 step(t,dt,shooting,close=false){
  if(close)this.until=-1
  else if(shooting)this.until=t+1.05
  const wide=t<this.until
  this.mix+=((wide?1:0)-this.mix)*(1-Math.exp(-(wide?9:6)*dt))
  if(Math.abs(this.mix-Number(wide))<.001)this.mix=Number(wide)
 }
 get distance(){return 9.6+11.9*this.mix}
 get height(){return 3.92+2.68*this.mix}
 limit(angle,grounded,locked,dt){
  if(!grounded){this.recovering=true;return angle}
  const lo=-1.49,hi=locked?Math.atan2(this.height,this.distance+5):.255
  if(locked&&angle>.255)this.recovering=true
  const goal=Math.max(lo,Math.min(hi,angle))
  if(this.recovering&&Math.abs(goal-angle)>.003)return goal+(angle-goal)*Math.exp(-10*dt)
  if(!locked||angle<=.255)this.recovering=false
  return goal
 }
}
