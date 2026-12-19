import * as T from 'three'
import {sculpture} from './fleet'
import {turretRounds} from './rounds.mjs'
import {intercept} from './gunnery.mjs'
import {sea} from './surf.mjs'

const V=(...a)=>new T.Vector3(...a),forward=V(0,0,1),up=V(0,1,0)
const white=0xf7ffff
// Each profile faces local +Z. All rounds of a type share a single draw.
function profile(type,color){
 return sculpture((box,gem,tower)=>{
  switch(type){
   case 'laser':
    box(color,0,0,0,.21,.21,29)
    box(white,0,0,0,.145,.235,29)
    break
   case 'gatling':
    gem(color,0,0,0,.13,.13,1.45)
    gem(white,0,0,.73,.11,.11,.95)
    break
   case 'pulse':
    gem(color,0,0,0,.22,.22,1.12)
    gem(white,0,0,.53,.15,.15,.79)
    break
   case 'pierce':
    gem(color,0,0,0,.24,.24,2.65)
    gem(white,0,0,1.5,.16,.16,1.39)
    for(const k of [-1,1])gem(color,k*.22,0,-1.25,.13,.08,.78)
    break
   case 'burst':
    gem(color,0,0,0,.5,.5,.65)
    box(white,0,0,0,.78,.78,.21)
    gem(0xff491c,0,0,-.93,.31,.31,1.12)
    break
   case 'arc':
    gem(white,0,0,0,.34,.34,.42)
    for(let j=0;j<3;j++)gem(color,0,0,-.18,.67,.13,.64,j*Math.PI/3)
    break
   case 'frost':
    gem(0x99eaff,0,0,0,.36,.34,1.45)
    for(const k of [-1,1])gem(color,k*.31,.09,-.32,.18,.19,.93)
    gem(white,0,.22,.27,.14,.15,.95)
    break
   case 'breaker':
    box(0xff8c19,0,0,0,.47,.47,1.58)
    for(let j=-1;j<=1;j++)box(color,0,0,j*.52,.64,.64,.26)
    gem(white,0,0,.88,.36,.36,.43)
    break
   case 'scatter':
    gem(color,0,0,0,.21,.21,.58)
    gem(white,0,0,.32,.16,.16,.38)
    break
   case 'rockets':
    box(white,0,0,0,.34,.34,1.07)
    gem(color,0,0,.62,.28,.28,.52)
    for(const k of [-1,1])gem(0x294479,.24*k,0,-.42,.19,.12,.42)
    gem(0xff972f,0,0,-1,.17,.17,.72)
    break
  }
 })
}
// Sample an angular cone once per trigger pull; nearby targets fill more of it.
export function spreadAim(dir,speed,type,distance,random=Math.random,spread=1){
 const width=(.04+2.4/Math.max(24,distance)+Math.min(.035,speed*.0015))*
  (type==='gatling'?1.35:type==='pierce'?.82:1)
 const angle=random()*Math.PI*2,r=spread*width*random()**2.15
 const right=V().crossVectors(dir,Math.abs(dir.y)>.97?forward:up).normalize()
 const vertical=V().crossVectors(right,dir)
 return dir.addScaledVector(right,r*Math.cos(angle)).addScaledVector(vertical,r*Math.sin(angle)).normalize()
}
export function makeOrdnance(scene,fx,random=Math.random){
 const results={hits:0,resolved:0}
 const rounds=[],batches=new Map()
 const pose=new T.Object3D(),axis=V(),delta=V(),offset=V(),material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const cap=384,trailColor=new T.Color()
 const halos=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec3 tint;varying vec2 uv0;
   void main(){
    tint=instanceColor;uv0=uv-.5;
    vec4 v=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    v.xy+=position.xy*instanceMatrix[0][0];
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`varying vec3 tint;varying vec2 uv0;
   void main(){
    float r=length(uv0)*2.;
    float a=1.-smoothstep(.06,1.,r);
    vec3 rgb=mix(.23*tint,tint,1.-smoothstep(.19,.67,r));
    gl_FragColor=vec4(rgb,a*.8);
   }`
 }),cap)
 halos.visible=false;halos.frustumCulled=false;scene.add(halos)
 const trails=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending}),cap*9)
 trails.visible=false;trails.frustumCulled=false;scene.add(trails)
 function clear(){
  results.hits=results.resolved=0;rounds.length=0;trails.visible=halos.visible=false
  for(const m of batches.values())m.visible=false
 }
 function launch(type,origin,mark,power,altitude,onBlock,bay=-1,spread=1,tint=null){
  const defend=!!mark.enemy
  if(defend)type='pulse'
  const {speed,color}=turretRounds[type],velocity=defend?292:speed
  const point=intercept(origin,mark.o.position,defend?mark.v:mark.velocity,velocity)
  const count=defend?1:type==='pulse'||type==='rockets'?2:type==='scatter'?5:1
  const factor=defend?0:({laser:2.45,gatling:.28,pulse:.53,pierce:1.18,burst:1.33,arc:1.2,frost:1.1,breaker:1.18,scatter:.44,rockets:1.28}[type])
  const distance=point.distanceTo(origin)
  const dir=point.sub(origin).normalize(),side=V().crossVectors(dir,up).normalize()
  const base=type==='rockets'?dir.clone():null
  if(!defend)spreadAim(dir,mark.velocity?.length()||0,type,distance,random,type==='laser'?spread*.67:spread)
  const bias=base?dir.clone().sub(base).multiplyScalar(distance*.78):null
  for(let i=0;i<count&&rounds.length<cap;i++){
   const j=i-(count-1)*.5
   const q=origin.clone().addScaledVector(side,j*.35)
   const v=dir.clone()
   if(type==='scatter')v.addScaledVector(side,j*.055).addScaledVector(up,Math.sin(j*2)*.027)
   if(type==='rockets')v.addScaledVector(side,j*1.48).addScaledVector(up,.78)
   if(type==='pulse')v.addScaledVector(side,j*.012)
   v.setLength(velocity)
   rounds.push({type,q,v,mark,start:type==='laser'?origin.clone():null,bias,bay,tint,altitude,defend,onBlock,age:0,damage:power*factor,
    smoke:type==='rockets'?[q.clone()]:null,nextPuff:.024,
    passed:type==='pierce'?new Set():null})
  }
  fx.flash(origin,type==='rockets'?2.9:1.56,color,.064)
 }
 function step(dt,t,foes,hit){
  for(let j=rounds.length-1;j>=0;j--){
   const a=rounds[j],{type,q,v,mark,passed}=a
   a.age+=dt
   const guided=type==='rockets'
   let spent=a.age>(guided?2.25:a.defend?.24:1.18)
   if(a.defend&&(!mark.enemy||mark.life<=0))spent=true
   if(guided&&a.age>=a.nextPuff){
    a.nextPuff+=.024
    const point=a.smoke.length<9?V():a.smoke.pop()
    a.smoke.unshift(point.copy(q))
   }
   if(!spent&&guided&&mark.h>0){
    axis.copy(mark.o.position).add(a.bias).sub(q).setLength(114)
    v.lerp(axis,1-Math.exp(-dt*(a.age<.11?3:10)))
   }
   delta.copy(v).multiplyScalar(dt)
   const len=delta.lengthSq()||1
   // Sweep over each substep so fast darts cannot skip small targets.
   const touches=(point,r)=>{
    offset.copy(point).sub(q)
    const f=T.MathUtils.clamp(offset.dot(delta)/len,0,1)
    return offset.addScaledVector(delta,-f).lengthSq()<r*r
   }
   if(!spent&&a.defend){
    if(touches(mark.o.position,2.2)){
     mark.life=0;spent=true;fx.flash(q,5,0x77ffff,.15)
     a.onBlock?.()
    }
   }else if(!spent){
    for(const e of foes){
     if(e.h<=0||e.titan||e.shielded||e.angry===false||passed?.has(e))continue
     if(!touches(e.o.position,(e.reach||2.6)+(guided?.75:.18)))continue
     const dir=v.clone().normalize()
     const point=q.clone().addScaledVector(delta,.5)
     const ammo=guided?'burst':type==='laser'||type==='scatter'||type==='gatling'||passed?'pulse':type
     if(type==='laser')fx.link?.(a.start,point,a.tint?parseInt(a.tint.slice(1),16):turretRounds[type].color)
     a.hit=true
     hit(e,a.damage,a.altitude,true,dir,point,ammo,a.bay)
     // A mission transition during impact may have cleared this projectile list.
     if(!rounds.length)return
     const tint=turretRounds[type].color
     if(type==='frost'||type==='breaker'||guided){
      for(let i=0;i<4;i++)fx.streak(point,tint,V(Math.sin(i*2)*9,2+i*2,Math.cos(i*2)*9),type==='frost'?1.6:.85,.12,.23,14)
     }
     if(!passed){spent=true;break}
     passed.add(e)
     if(passed.size===4){spent=true;break}
     a.damage*=.85
    }
   }
   q.add(delta)
   if(!spent&&q.y<6&&q.y<sea(q.x,q.z,t).h-.12){
    fx.pulse(q,1.7,0xcaffff,.19);spent=true
   }
   if(spent&&!a.defend){results.resolved++;if(a.hit)results.hits++}
   if(spent){rounds[j]=rounds[rounds.length-1];rounds.pop()}
  }
 }
 function draw(){
  for(const m of batches.values())m.count=0
  trails.count=halos.count=0
  for(const {type,q,v,age,smoke,tint} of rounds){
   const color=tint?parseInt(tint.slice(1),16):turretRounds[type].color
   if(!batches.has(type)){
    const m=new T.InstancedMesh(profile(type,color),material,cap)
    m.count=0;m.frustumCulled=false;scene.add(m);batches.set(type,m)
   }
   const m=batches.get(type)
   pose.position.copy(q);axis.copy(v).normalize()
   pose.quaternion.setFromUnitVectors(forward,axis)
   if(type==='arc'||type==='breaker')pose.rotateZ(age*17)
   pose.scale.setScalar(type==='scatter'?1.55:1.32);pose.updateMatrix();m.setMatrixAt(m.count++,pose.matrix)
   pose.quaternion.identity()
   pose.scale.setScalar(type==='scatter'?1.6:type==='rockets'?3.25:2.5)
   pose.updateMatrix()
   halos.setColorAt(halos.count,trailColor.setHex(color).convertLinearToSRGB())
   halos.setMatrixAt(halos.count++,pose.matrix)
   pose.quaternion.setFromUnitVectors(forward,axis)
   const n=smoke?smoke.length:type==='scatter'?1:type==='pulse'?2:3
   for(let k=0;k<n;k++){
    const mist=type==='rockets'
    const r=mist?.36-k*.027:.2-k*.044
    pose.position.copy(q).addScaledVector(axis,-(1.3+k*1.36))
    if(mist)pose.position.copy(smoke[k])
    if(type==='arc')pose.position.y+=Math.sin(age*68+k*2)*.31
    pose.scale.set(r,r,mist?1.32:1.04)
    pose.updateMatrix()
    trails.setColorAt(trails.count,trailColor.setHex(mist?(k<3?0xff8230:0xafaad1):color))
    trails.setMatrixAt(trails.count++,pose.matrix)
   }
  }
  for(const m of batches.values()){
   m.visible=m.count>0
   if(m.visible)m.instanceMatrix.needsUpdate=true
  }
  halos.visible=halos.count>0
  if(halos.visible)halos.instanceMatrix.needsUpdate=halos.instanceColor.needsUpdate=true
  trails.visible=trails.count>0
  if(trails.visible)trails.instanceMatrix.needsUpdate=trails.instanceColor.needsUpdate=true
 }
 return {launch,step,draw,clear,rounds,results}
}
