// Non-repeating input starts one rotation. Completion is resolved in physics
// time, so a slow render frame cannot skip the landing check.
export class AirTricks {
 active=false; name=''; progress=0; cooldown=0; angle=0; pose=0
 axis='z'; sign=1; duration=0; recovery=0; reward=0
 reset(){Object.assign(this,new AirTricks())}
 start(keys,pilot,grounded,height){
  if(this.active||this.cooldown>0||grounded||height<1.5)return false
  const roll=keys.KeyA||keys.KeyD
  this.axis=roll?'z':'x'
  this.sign=(roll?keys.KeyA:keys.KeyS)?1:-1
  this.name=roll?(this.sign>0?'Left roll':'Right roll'):(this.sign>0?'Backflip':'Front flip')
  this.duration=(roll?.68:.81)+(pilot==='kai'?.11:0)
  this.reward=roll?12:16
  this.progress=this.angle=this.pose=0
  this.active=true
  return true
 }
 step(dt,grounded){
  this.cooldown=Math.max(0,this.cooldown-dt)
  if(!this.active){
   if(this.recovery>0){
    const f=Math.max(0,1-dt/this.recovery)
    this.angle*=f*f;this.pose*=f*f
    this.recovery*=f
   }
   return 0
  }
  if(grounded){
   this.active=false
   this.angle=Math.atan2(Math.sin(this.angle),Math.cos(this.angle))
   this.recovery=.18;this.cooldown=.22
   return 0
  }
  const u=this.progress=Math.min(1,this.progress+dt/this.duration)
  this.angle=this.sign*Math.PI*2*u*u*(3-2*u)
  this.pose=Math.sin(Math.PI*u)**2
  if(u<1)return 0
  this.active=false
  this.cooldown=.23
  this.angle=this.pose=0
  return this.reward
 }
}
