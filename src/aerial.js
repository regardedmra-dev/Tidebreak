import * as T from 'three'
import {sea} from './surf.mjs'
const V=(...a)=>new T.Vector3(...a)
const movable=e=>!e.boss&&!e.titan&&!e.large&&!e.command&&!e.shielded
export class Aerial {
 echoes=[]
 reset(){this.echoes.length=0;this.meteor=false;this.carry=null;this.liftUntil=0;this.followUntil=0}
 constructor(){this.reset()}
 beginMeteor(t,surf,p,water){
  this.meteor=true;this.liftUntil=this.followUntil=0
  this.height=Math.max(0,p.y-water.h)
  surf.cancel();surf.vy=-42
 }
 launch(t,surf){
  surf.cancel();surf.grounded=false;surf.vy=29
  this.liftUntil=t+1.35;this.followUntil=t+.32
 }
 strike(e,name,t,surf,p,dir){
  if(e.h<=0)return
  if(name==='DIMENSION'||name==='THOUSAND'){
   const rapid=name==='THOUSAND'
   for(let i=0;i<(rapid?7:4);i++)this.echoes.push({e,at:t+(rapid?.06:.24)+i*(rapid?.075:.13),i,rapid})
  }
  if(!movable(e))return
  if(name==='RUSH'){this.carry=e;return}
  if(name==='SKY'||name==='CRESCENT'){
   this.launch(t,surf)
   e.air={vy:29,until:t+1.35,dir:V()}
  }else if(name==='GUILLOTINE'||(e.air&&name==='BREAKER')){
   e.air={vy:-49,until:t,dir:dir.clone().setY(0).normalize().multiplyScalar(18),slam:true}
  }else if(e.air&&!this.meteor&&!surf.grounded){
   this.liftUntil=e.air.until=Math.min(t+.8,this.followUntil+2.5)
   surf.vy=7;e.air.vy=7
  }
 }
 pilot(t,surf){
  if(this.meteor)surf.vy=-43
  else if(t<this.liftUntil&&surf.vy<0)surf.vy=Math.max(surf.vy,-3)
 }
 enemy(e,t,dt,p,combo,blade,impact){
  const q=e.o.position
  const active=t<combo.ready?combo.move?.[1]:''
  if(active==='TORNADO'&&movable(e)&&q.distanceToSquared(p)<36**2){
   const x=q.x-p.x,z=q.z-p.z,r=Math.hypot(x,z)
   const a=Math.atan2(z,x)+dt*5,d=Math.max(5,r-38*dt)
   q.x=p.x+Math.cos(a)*d;q.z=p.z+Math.sin(a)*d
   e.stun=Math.max(e.stun,.12)
  }
  if(this.carry===e&&active==='RUSH'){
   q.set(p.x-5*Math.sin(combo.yaw),p.y+2,p.z-5*Math.cos(combo.yaw));e.stun=.4
   return true
  }
  if(!e.air)return false
  const a=e.air
  if(this.meteor&&q.distanceToSquared(p)<23**2){a.vy=-50;a.slam=true}
  a.vy-=42*dt
  if(t<a.until&&!a.slam)a.vy=Math.max(-3,a.vy)
  q.y+=a.vy*dt;q.addScaledVector(a.dir,dt)
  e.velocity.copy(a.dir);e.velocity.y=a.vy
  const floor=sea(q.x,q.z,t).h+1
  if(q.y<=floor&&a.vy<0){
   q.y=floor;e.air=null;e.stun=.55
   blade.splash(q,t,a.slam?3:1.5)
   if(a.slam)impact(q.clone(),12,65)
  }
  return true
 }
 tick(t,fx,land){
  for(let k=this.echoes.length-1;k>=0;k--){
   const {e,at,i,rapid}=this.echoes[k]
   if(t<at&&e.h>0)continue
   this.echoes.splice(k,1)
   if(e.h<=0)continue
   const q=e.o.position,a=i*2.4+t*.5,r=5+(e.reach||2)
   const offset=V(Math.cos(a),Math.sin(a),Math.sin(i)*.6).multiplyScalar(r)
   fx.link(q.clone().sub(offset),q.clone().add(offset),rapid?0x72ffff:0xffbd51)
   land(e,rapid?23:46,V(-Math.sin(a),Math.cos(a),0),rapid)
  }
 }
}
