// Camera offsets are measured in world units and radians, relative to the
// player's chosen orbit. Integrate at the same rate as the pilot.
const ramp=(a,b,x)=>{
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
class Spring{
 value=0;velocity=0
 step(goal,rate,dt){
  const offset=this.value-goal,v=this.velocity+rate*offset,k=Math.exp(-rate*dt)
  this.value=goal+(offset+v*dt)*k
  this.velocity=(this.velocity-rate*v*dt)*k
 }
 clear(){this.value=this.velocity=0}
}
export class Chase{
 boom=new Spring()
 tilt=new Spring()
 manual=0;manualYaw=0
 reset(){
  this.boom.clear();this.tilt.clear();this.manual=this.manualYaw=0
 }
 // Preserve the visible angle when control passes to aim or look input.
 takeOver(pitch){
  const angle=pitch+this.tilt.value
  this.tilt.clear()
  this.manual=1.3
  return angle
 }
 step(dt,height,surf,pitch,speed,enabled,aiming){
  this.manual=Math.max(0,this.manual-dt)
  this.manualYaw=Math.max(0,this.manualYaw-dt)
  const air=enabled&&!surf.grounded
  const rise=air?ramp(1,32,height):0
  const lift=air?ramp(.25,9,height):0
  const down=air?ramp(0,40,-surf.vy):0
  const dive=air&&(surf.diving||surf.pullout>0)
  const skim=enabled?ramp(0,1,surf.skim):0
  // Keep some distance after touchdown so the camera doesn't surge forward.
  const distance=lift*1.45+rise*2.35+down*1.25+(surf.gliding?lift*.75:0)+skim*1.75
  this.boom.step(aiming?0:distance,air?9:6,dt)
  // Look toward the water ahead. A steeper trajectory puts the contact
  // point closer to the pilot, so the camera needs a steeper angle too.
  const approach=Math.atan2(Math.max(0,-surf.vy),Math.max(16,speed))
  const cruise=.26+.16*rise+(surf.gliding?.09:0)
  const slope=Math.min(.98,Math.max(cruise,.21+approach*.78))
  const desired=cruise+(slope-cruise)*(dive?1:down*.72)
  const weight=ramp(0,6,height)*(1-ramp(0,.95,this.manual))
  // Frame the outlet ahead while a stream carries the pilot upward.
 const ride=surf.windName==='Climb'?-.10:surf.windName==='Jet'?.13:null
 const tilt=air&&!aiming?(ride===null?Math.max(0,desired-pitch):ride-pitch)*weight:0
  this.tilt.step(tilt,air?(dive?12:7):8,dt)
 }
}
