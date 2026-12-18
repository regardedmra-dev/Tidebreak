import * as T from 'three'
import {sea,wake,wakes,trench} from './surf.mjs'
import {bearing} from './combo.mjs'

const V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
const ice=0x79ffff
export function cutNormal(yaw,slope){
 return V(-slope,1,0).normalize().applyAxisAngle(up,yaw)
}

// A crescent with a bright leading edge and a tapered, translucent wake.
// The same parabolic front is used for the swept collision test.
function crescent(){
 const root=new T.Group()
 for(const [depth,color,opacity] of [[5,0x15bfff,.24],[1.6,ice,.72],[.45,0xffffff,1]]){
  const g=new T.PlaneGeometry(1,1,48,1),pos=g.attributes.position
  for(let i=0;i<=48;i++){
   const x=i/24-1,w=1-x*x
   for(let j=0;j<2;j++)pos.setXYZ(i+j*49,x,(j-.5)*.65*w,4*x*x+j*depth*w)
  }
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
  m.renderOrder=6;root.add(m)
 }
 return root
}
export function makeBlade(scene,fx,sound){
 const wave=crescent()
 scene.add(wave);wave.visible=false
 let charge=null,attack=null,shot=null,ready=0,slot=4,lastStop=-1,freeze=0
 function cancel(){charge=null}
 function clear(){
  cancel();attack=shot=null;wave.visible=false;ready=freeze=0;lastStop=-1
  wakes.fill(0,16);trench[3]=-10
 }
 function impact(t,ms){
  if(t-lastStop<.18)return
  lastStop=t;freeze=ms/1000
 }
 function consume(dt){
  const n=Math.min(dt,freeze);freeze-=n;return dt-n
 }
 function splash(p,t,force){
  const h=sea(p.x,p.z,t).h
  if(Math.abs(p.y-h)>5)return
  wake(slot,p.x,p.z,t,force);slot=slot===7?4:slot+1
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,d=V(Math.sin(a),0,Math.cos(a))
   const q=V(p.x,h+.1,p.z).addScaledVector(d,1.5)
   d.multiplyScalar(7+force*2);d.y=force*(4+Math.random()*4)
   fx.streak(q,i%2?ice:0xffffff,d,1.3+force,.14,.55,27)
  }
 }
 function busy(t){return charge!==null||!!attack&&t<attack.end}
 function begin(t,start=t){
  if(t<ready||busy(t))return false
  charge=start;sound(390,.14);return true
 }
 function release(t,p,yaw,alt){
  if(charge===null)return
  const power=Math.min(1,(t-charge)/1.05)
  cancel();ready=t+.9
  const dir=V(-Math.sin(yaw),0,-Math.cos(yaw))
  attack={start:t,end:t+.4,yaw,title:'CLEAVE'}
  shot={start:t,origin:p.clone(),dir,yaw,alt,power,hit:new Set(),distance:0,next:0}
  if(power===1&&alt<5)trench.set([p.x,p.z,yaw,t])
  wave.rotation.y=yaw
  sound(290-145*power,.4)
 }
 function dash(t,dir,duration){
  cancel()
  attack={start:t,end:t+duration,yaw:Math.atan2(-dir.x,-dir.z),title:'DASH',hit:new Set(),next:t}
 }
 function pose(t,yaw){
  if(!busy(t))return null
  const charging=charge!==null
  const f=charging?Math.min(1,(t-charge)/1.05):(t-attack.start)/(attack.end-attack.start)
  const rushing=!charging&&attack.hit
  return {index:0,yaw:charging?yaw:attack.yaw,f,turn:charging?1.57:rushing?1.48-.38*f:bearing(0,f),
   weight:charging?.5+.5*f:Math.min(1,(1-f)*6),title:charging?(f===1?'READY':'CHARGE'):attack.title,
   flat:true,charging}
 }
 function step(t,p,lastX,lastZ,foes,land){
  if(attack?.hit&&t<attack.end){
   const dx=p.x-lastX,dz=p.z-lastZ
   for(const e of foes){
    if(e.h<=0||attack.hit.has(e))continue
    const q=e.o.position,x=q.x-lastX,z=q.z-lastZ,r=e.reach||2.6
    const k=T.MathUtils.clamp((x*dx+z*dz)/(dx*dx+dz*dz||1),0,1)
    if(Math.abs(q.y-p.y-2)>4+r||Math.hypot(x-k*dx,z-k*dz)>6+r)continue
    attack.hit.add(e);land(e,92,q.clone().sub(p).normalize(),0,55)
   }
   if(t>=attack.next){splash(p,t,1.7);attack.next=t+.11}
  }
  if(!shot)return
  const {origin,dir,power,alt}=shot
  const d=(t-shot.start)*96,range=30+42*power,width=7+8*power
  if(d>range+5){shot=null;wave.visible=false;return}
  const q=wave.position.copy(origin).addScaledVector(dir,d)
  if(alt<5)q.y=sea(q.x,q.z,t).h
  if(d>=shot.next){splash(q,t,1.4+power);shot.next=d+12}
  q.y+=2
  wave.scale.x=width;wave.visible=true
  for(const e of foes){
   if(e.h<=0||shot.hit.has(e))continue
   const v=e.o.position,x=v.x-origin.x,z=v.z-origin.z,r=e.reach||2.6
   const lateral=Math.abs(x*dir.z-z*dir.x)
   if(lateral>width+r||Math.abs(v.y-q.y)>5+r)continue
   const along=x*dir.x+z*dir.z,front=along+4*Math.min(1,lateral/width)**2
   if(along < -r||front<shot.distance-r||front>d+r)continue
   shot.hit.add(e);land(e,64+136*power,dir,alt,Math.round(40+35*power))
  }
  shot.distance=d
 }
 return {clearAttack(){attack=null;cancel()},begin,release,dash,pose,step,busy,cancel,clear,splash,impact,consume}
}
