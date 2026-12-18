import {windAt} from './currents.mjs'

// Height, local x/z derivatives and crest strength. Shared spectrum for
// collision, spray, camera clearance and the ocean vertex shader.
const trains=[
 // amplitude, kx, kz, frequency, phase
 [1.38,.031,.109,.79,2.42],
 [.29,.062,.218,1.58,4.84],
 [.69,-.089,.049,.64,1.29],
 [.36,.158,-.122,1.12,3.7],
 [.12,.23,.35,1.57,.47],
 // Nearby frequencies build larger sets, then fall out of phase.
 [.61,.042,.125,.90,1.34]
]
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
// Origin, yaw and release time. The trench follows the charged front.
export const trench=new Float32Array([0,0,0,-10])
function splitSea(x,z,t){
 const angle=trench[2],sn=Math.sin(angle),cs=Math.cos(angle)
 const u=(x-trench[0])*cs-(z-trench[1])*sn
 const d=-(x-trench[0])*sn-(z-trench[1])*cs
 const age=t-trench[3]-d/96
 if(d<=0||d>=76||age<0||age>=1.45||Math.abs(u)>19)return 0
 const fade=Math.min(1,d/8,(76-d)/9,age*6,(1.45-age)*1.65)
 const rim=Math.abs(u)-6
 return fade*(-4.4*Math.exp(-u*u/13)+2.9*Math.exp(-rim*rim/6))
}
export const tideRing=new Float32Array(4)
export const wakes=new Float32Array(12*4)
export function wake(slot,x,z,t,strength=1){
 wakes.set([x,z,t,strength],4*slot)
}
// Signed distance along the wave normal. Positive is on the incoming side.
const spacing=720, drift=15, offset=155, width=19, height=8.5, soften=.68
// Enclosed mission basins have local swells and wakes but no offshore breaker.
export const sheltered={value:0}
export function giantDistance(z,t){
 if(sheltered.value)return 1e5
 const d=z+offset-drift*t
 return d-spacing*Math.floor(d/spacing+.5)
}
export function approaching(distance,vz){
 const closing=Math.sign(distance)*(drift-vz)
 return closing>1&&Math.abs(distance)<=clamp(1.65*closing,38,150)
}
export function sea(x,z,t){
 let h=0,dx=0,dz=0,crest=0
 for(let i=0;i<trains.length;i++){
  const [a,k,l,w,b]=trains[i],phase=k*x+l*z+w*t+b
  const c=Math.cos(phase),d=-a*Math.sin(phase)
  h+=a*c;dx+=k*d;dz+=l*d
  if(!i)crest=c
 }
 for(let i=0;i<wakes.length;i+=4){
  const age=t-wakes[i+2]
  if(!wakes[i+3]||age<0||age>=4)continue
  const u=x-wakes[i],v=z-wakes[i+1],r=Math.sqrt(u*u+v*v+.01)
  const d=r-age*8,amp=wakes[i+3]*.72*Math.sin(age*Math.PI/4)*Math.exp(-d*d*.045)
  const g=-.09*d*amp/r
  h+=amp;dx+=g*u;dz+=g*v;crest=Math.max(crest,amp*1.6)
 }
 const distance=giantDistance(z,t)
 // Smooth the short waves near the summit. Differentiate the blend too.
 const g=Math.exp(-distance*distance/(width*width))
 const scale=1-soften*g
 dz=dz*scale-2*distance*g*(height-soften*h)/(width*width)
 let surge=0
 dx*=scale
 const age=t-tideRing[2]
 if(tideRing[3]&&age>=0&&age<7){
  const x0=x-tideRing[0],z0=z-tideRing[1],r=Math.sqrt(x0*x0+z0*z0+.01),s=r-29*age
  surge=Math.exp(-s*s/155)*Math.min(1,age*2,7-age)
  const slope=-2*s*surge*tideRing[3]/(155*r)
  dx+=slope*x0;dz+=slope*z0
 }
 let split=0
 if(t-trench[3]<2.3){
  split=splitSea(x,z,t)
  dx+=(splitSea(x+.15,z,t)-splitSea(x-.15,z,t))/.3
  dz+=(splitSea(x,z+.15,t)-splitSea(x,z-.15,t))/.3
 }
 return {h:h*scale+height*g+surge*tideRing[3]+split,dx,dz,crest:clamp(crest),distance,surge}
}
const f=v=>v.toFixed(7)
export const swellGLSL=`
 uniform float sheltered;
 uniform vec4 trench;
 float divideSea(vec2 p,float time){
   float sn=sin(trench.z),cs=cos(trench.z);
   vec2 q=p-trench.xy;
   float u=dot(q,vec2(cs,-sn)),d=dot(q,vec2(-sn,-cs)),age=time-trench.w-d/96.;
   float fade=clamp(min(min(d/8.,(76.-d)/9.),min(age*6.,(1.45-age)*1.65)),0.,1.);
   float rim=abs(u)-6.;
   return fade*(-4.4*exp(-u*u/13.)+2.9*exp(-rim*rim/6.));
 }
 uniform vec4 tideRing;
 uniform vec4 wakeData[12];
 uniform float ride;
 varying float giant;
 vec4 swells(vec2 p,float time){
   vec4 water=vec4(0.);
   ${trains.map(([a,k,l,w,b],i)=>`
   {
    vec2 k=vec2(${f(k)},${f(l)});
    float phase=dot(p,k)+${f(w)}*time+${f(b)};
    water.xyz+=${f(a)}*vec3(cos(phase),-sin(phase)*k);
    ${i===0?'water.w=cos(phase);':''}
   }`).join('')}
   for(int j=0;j<12;j++){
     vec4 eventData=wakeData[j];
     float age=time-eventData.z;
     if(eventData.w>0. && age>=0. && age<4.){
       vec2 delta=p-eventData.xy;
       float r=sqrt(dot(delta,delta)+.01),d=r-age*8.;
       float amp=eventData.w*.72*sin(age*.78539816)*exp(-d*d*.045);
       water.xyz+=vec3(amp,delta*(-.09*d*amp/r));
       water.w=max(water.w,amp*1.6);
     }
   }
   float d=mod(p.y+${f(offset+spacing/2)}-${f(drift)}*time,${f(spacing)})-${f(spacing/2)};
   float g=(1.-sheltered)*exp(-d*d/${f(width*width)});
   giant=g*ride;
   float scale=1.-${f(soften)}*g;
   water.z=water.z*scale-2.*d*g*(${f(height)}-${f(soften)}*water.x)/${f(width*width)};
   water.xy*=scale;
   water.x+=${f(height)}*g;
   float elapsed=time-tideRing.z;
   if(tideRing.w>0. && elapsed>=0. && elapsed<7.){
    vec2 pos=p-tideRing.xy;
    float r=sqrt(dot(pos,pos)+.01),s=r-29.*elapsed;
    float surge=exp(-s*s/155.)*min(1.,min(elapsed*2.,7.-elapsed));
    water.xyz+=tideRing.w*vec3(surge,pos*(-2.*s*surge/(155.*r)));
    giant=max(giant,surge*ride);
   }
   if(time-trench.w<2.3){
    vec2 a=vec2(.15,0.);
    water.xyz+=vec3(divideSea(p,time),(divideSea(p+a,time)-divideSea(p-a,time))/.3,
      (divideSea(p+a.yx,time)-divideSea(p-a.yx,time))/.3);
   }
   return water*ride;
 }`

export class Surfer{
 giantGrace=0; charging=false; grounded=true; vy=0; carry=0; charge=0; queued=false; grace=0; linked=0
 chain=0; best=0; landing=0; empty=false; flight=false; slope=0; crest=0
 powerOverride=false; windName=''; glideTime=0; lift=0; gliding=false; diving=false; momentum=0; skim=0; pullout=0; drop=0
 // Estimate time to contact using the current closing speed. The same
 // window drives both the HUD cue and the release check.
 canSkim(height){
  return this.diving && this.drop>2 && this.vy<-10 && height<=clamp(-this.vy*.34,6,18)
 }
 // A press belongs to the surface or the air, never both. Queue the
 // release so a tap between simulation frames still launches exactly once.
 press(){
  if(this.grounded&&!this.queued)this.charging=true
  // A fresh midair press can leave a current. A button held on entry
  // lets the wind take over without draining boost.
  else if(this.windName)this.powerOverride=true
 }
 release(){
  this.powerOverride=false
  if(this.charging&&this.grounded)this.queued=true
  this.charging=false
 }
 cancel(){
  this.powerOverride=false
  this.queued=this.charging=false
  this.glideTime=0;this.charge=0
  this.diving=this.gliding=false;this.pullout=this.drop=0
 }
 sampleWind(p,dive,dash,energy,clearance){
  if(this.grounded||dive||dash||this.canSkim(clearance)||this.pullout)return null
  const wind=windAt(p)
  if(!wind||energy<1)this.powerOverride=false
  return this.powerOverride?null:wind
 }
 // Update from actual horizontal travel so pushing into a boundary can't build speed.
 step(dt,p,w,vx,vz,dive,space,energy,boosted,wind=null,autoDive=false,skimTap=false){
  const stream=wind?.stream
  const current=wind?.updraft||0
  const speed=Math.hypot(vx,vz)
  this.slope=(vx*w.dx+vz*w.dz)/Math.max(speed,1)
  const moving=speed>12
  this.landing*=Math.exp(-dt*6)
  this.linked=Math.max(0,this.linked-dt)
  if(!this.linked)this.chain=0
  if(!space)this.empty=false
  if(energy<1)this.empty=true
  this.skim=Math.max(0,this.skim-dt)
  this.pullout=Math.max(0,this.pullout-dt)
  this.momentum=Math.max(0,this.momentum-dt*(this.skim>0?3:this.grounded?16:wind||this.gliding?2:6))
  this.windName='';this.lift=0
  this.flight=this.gliding=false
  const near=Math.abs(w.distance)
  this.giantGrace=this.grounded&&w.surge>.56?.15:this.grounded&&moving?(near<=8?.11:Math.max(0,this.giantGrace-dt)):0
  this.crest=w.flat?0:near<32?(moving?clamp(1-(near-8)/22)*.9:0):moving?Math.max(w.crest,clamp((w.h-1.05)/1.4)):0
  let event='',gain=0
  if(this.grounded){
   p.y=w.h
   const downhill=clamp(-this.slope/.23),face=clamp(Math.hypot(w.dx,w.dz)/.19)
   const carve=face*clamp(1-Math.abs(this.slope)/.125)
   this.carry=clamp(this.carry+dt*(moving?downhill*44+carve*13-6-(this.charging?0:3)-.26*this.carry:-46),0,33)
   gain=moving?carve*13:0
   if(this.charging)this.charge=clamp(this.charge+dt/.65)
   this.grace=this.giantGrace>0||this.crest>.94?.105:Math.max(0,this.grace-dt)
   if(this.queued){
    const perfect=(moving||w.surge>.56)&&this.grace>0
    const ramp=clamp(Math.max(this.slope/.25,this.crest)*speed/33)
    const power=perfect?1:Math.min(.78,ramp)
    const giant=(moving||w.surge>.56)&&this.giantGrace>0
    const launch=(giant?16:0)+22+14*this.charge+power*(9+clamp((speed-30)/28)*3+(boosted?2:0))
    this.vy=launch;this.grounded=false;this.queued=false;this.giantGrace=this.grace=this.charge=0
    if(perfect){
     this.chain++;this.linked=3.6;this.best=Math.max(this.best,this.chain)
     this.carry=Math.min(33,this.carry+7);gain+=8/dt
     event=giant?'Giant launch':'Perfect crest'
    }else if(power>.45)event='Wave jump'
   }
  }else{
   if(this.diving&&!dive){
    if((!autoDive||skimTap)&&this.canSkim(p.y-w.h))this.pullout=.56
    this.drop=0
   }
   this.diving=dive
   this.flight=space&&!this.empty&&!dive&&!wind
   this.glideTime=dive||this.flight ? 0 : wind ? .85 : Math.max(0,this.glideTime-dt)
   this.gliding=this.glideTime>0
   if(this.gliding)this.windName=stream?stream.lane.kind:current>.02?'Updraft':''
   this.lift=this.gliding?current:0
   if(this.flight||dive)this.pullout=0
   // Preserve launch momentum when the player switches to powered flight.
   if(this.flight&&this.vy<20)this.vy+=(20-this.vy)*(1-Math.exp(-dt*9))
   else if(dive)this.vy=Math.max(autoDive?-43.4:-62,this.vy-dt*(autoDive?60.9:87))
   else if(this.gliding&&stream){
    const target=-5.5+stream.strength*(wind.vertical+5.5)
    if(this.vy>target+3)this.vy=Math.max(target,this.vy-dt*42)
    else this.vy+=(target-this.vy)*(1-Math.exp(-dt*7))
   }
   else if(this.lift>0){
    // Blend toward the local wind speed without braking a faster jump.
    const target=-5.5+26*this.lift
    if(this.vy>target)this.vy=Math.max(target,this.vy-dt*42)
    else this.vy+=(target-this.vy)*(1-Math.exp(-dt*6))
   }
   else if(this.gliding&&this.vy<0)this.vy+=(-5.5-this.vy)*(1-Math.exp(-dt*7))
   else this.vy=Math.max(-36,this.vy-dt*42)
   const start=p.y
   p.y+=this.vy*dt
   if(dive){
    const fall=Math.max(0,start-Math.max(w.h,p.y))
    this.drop+=fall
    this.momentum=Math.min(39,this.momentum+1.12*fall)
   }
   if(p.y<=w.h){
    p.y=w.h;this.grounded=true;this.powerOverride=false;this.landing=clamp(Math.abs(this.vy)/19)
    this.vy=0;this.flight=false;this.lift=0;this.windName='';this.glideTime=0
    this.diving=this.gliding=false;this.drop=0
    if(moving&&this.pullout>0){
     event='Perfect skim'
     this.skim=1.15;this.landing=.18;this.linked=3.6
     this.momentum=Math.min(42,this.momentum+9)
     this.carry=Math.min(33,this.carry+6)
     gain+=12/dt
    }else if(moving&&this.slope<-.07){
     this.carry=Math.min(33,this.carry+8);this.linked=3.6
     event='Clean landing'
    }else if(this.slope>.13){
     this.carry*=.4;this.momentum*=.4;this.chain=0;event='Heavy landing'
    }else event='Land'
    this.pullout=0
   }
  }
  return {event,refund:gain*dt}
 }
}
